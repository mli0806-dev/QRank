const test = require('node:test');
const assert = require('node:assert/strict');
const apillion = require('../backend/services/apillion');
const app = require('../backend/app');

test('prompt pool is internally consistent (valid tiers, enough answers, no duplicate ids or in-prompt collisions)', () => {
    const pool = apillion.getAllPrompts();
    const validTiers = new Set(Object.keys(apillion.TIER_POINTS));

    assert.ok(pool.length >= apillion.PROMPTS_PER_DAY * 2, 'pool should comfortably exceed one day\'s prompt count');

    const seenIds = new Set();

    for (const prompt of pool) {
        assert.equal(typeof prompt.id, 'string');
        assert.ok(!seenIds.has(prompt.id), `duplicate prompt id: ${prompt.id}`);
        seenIds.add(prompt.id);

        assert.ok(prompt.category.length > 0, `${prompt.id} is missing a category`);
        assert.ok(prompt.text.length > 0, `${prompt.id} is missing prompt text`);
        assert.ok(prompt.answers.length >= 3, `${prompt.id} has too few answers (${prompt.answers.length})`);

        const ownerByNormalized = new Map();

        prompt.answers.forEach((answer, answerIndex) => {
            assert.ok(validTiers.has(answer.tier), `${prompt.id} has an invalid tier: ${answer.tier}`);
            assert.ok(answer.canonical.length > 0, `${prompt.id} has an empty canonical answer`);

            const normalizedCandidates = new Set([answer.canonical, ...(answer.aliases || [])].map((candidate) => apillion.normalize(candidate)));

            for (const normalizedCandidate of normalizedCandidates) {
                const owner = ownerByNormalized.get(normalizedCandidate);
                assert.ok(owner === undefined || owner === answerIndex, `${prompt.id} has two different answers colliding on "${normalizedCandidate}"`);
                ownerByNormalized.set(normalizedCandidate, answerIndex);
            }
        });
    }
});

test('pickDailyPrompts is deterministic for a given date and returns the configured count', () => {
    const first = apillion.pickDailyPrompts('2026-12-04');
    const second = apillion.pickDailyPrompts('2026-12-04');

    assert.equal(first.length, apillion.PROMPTS_PER_DAY);
    assert.deepEqual(first.map((prompt) => prompt.id), second.map((prompt) => prompt.id));
});

test('pickDailyPrompts varies across different dates', () => {
    const dayOne = apillion.pickDailyPrompts('2026-12-04').map((prompt) => prompt.id);
    const dayTwo = apillion.pickDailyPrompts('2026-12-05').map((prompt) => prompt.id);

    assert.notDeepEqual(dayOne, dayTwo);
});

test('findPrompt only resolves prompts that belong to that date\'s set', () => {
    const dateKey = '2026-12-04';
    const prompts = apillion.pickDailyPrompts(dateKey);

    assert.ok(apillion.findPrompt(dateKey, prompts[0].id));
    assert.equal(apillion.findPrompt(dateKey, 'not-a-real-prompt-id'), null);
});

test('scoreGuess matches canonical answers and aliases case-and-punctuation-insensitively', () => {
    const nobleGases = apillion.getPromptById('noble-gases');

    assert.ok(nobleGases);

    const exact = apillion.scoreGuess(nobleGases, 'Helium');
    assert.equal(exact.valid, true);
    assert.equal(exact.tier, 'common');
    assert.equal(exact.points, 10);

    const messyCase = apillion.scoreGuess(nobleGases, '  HELIUM.  ');
    assert.equal(messyCase.valid, true);
    assert.equal(messyCase.canonicalAnswer, 'Helium');

    const alias = apillion.scoreGuess(nobleGases, 'xe');
    assert.equal(alias.valid, true);
    assert.equal(alias.canonicalAnswer, 'Xenon');

    const invalid = apillion.scoreGuess(nobleGases, 'carbon dioxide');
    assert.equal(invalid.valid, false);

    const empty = apillion.scoreGuess(nobleGases, '   ');
    assert.equal(empty.valid, false);
});

test('scoreGuess tolerates small typos but not short abbreviations or unrelated words', () => {
    const nobleGases = apillion.getPromptById('noble-gases');
    const civilWarBattles = apillion.getPromptById('civil-war-battles');

    const oneLetterOff = apillion.scoreGuess(nobleGases, 'Helum');
    assert.equal(oneLetterOff.valid, true);
    assert.equal(oneLetterOff.canonicalAnswer, 'Helium');

    const transposed = apillion.scoreGuess(civilWarBattles, 'Gettysberg');
    assert.equal(transposed.valid, true);
    assert.equal(transposed.canonicalAnswer, 'Gettysburg');

    const tooFarOff = apillion.scoreGuess(nobleGases, 'Helicopter');
    assert.equal(tooFarOff.valid, false);

    const shortAliasTypo = apillion.scoreGuess(nobleGases, 'hw');
    assert.equal(shortAliasTypo.valid, false);
});

test('getRandomPrompt avoids repeating the excluded prompt when alternatives exist', () => {
    for (let attempt = 0; attempt < 25; attempt += 1) {
        const prompt = apillion.getRandomPrompt('noble-gases');
        assert.notEqual(prompt.id, 'noble-gases');
    }
});

test('rankForScore maps totals to the expected AP score band', () => {
    assert.equal(apillion.rankForScore(0), 'AP Score: 1');
    assert.equal(apillion.rankForScore(139), 'AP Score: 1');
    assert.equal(apillion.rankForScore(140), 'AP Score: 2');
    assert.equal(apillion.rankForScore(560), 'AP Score: 5');
    assert.equal(apillion.rankForScore(700), 'AP Score: 5');
});

test('apillion routes', async (t) => {
    let server;
    let baseUrl;

    t.before(async () => {
        server = app.listen(0);
        await new Promise((resolve) => server.once('listening', resolve));
        baseUrl = `http://localhost:${server.address().port}`;
    });

    t.after(async () => {
        await new Promise((resolve) => server.close(resolve));
    });

    await t.test('GET /api/apillion/daily returns today\'s prompts without exposing answers', async () => {
        const response = await fetch(`${baseUrl}/api/apillion/daily`);
        assert.equal(response.status, 200);

        const data = await response.json();
        assert.equal(data.dateKey, apillion.todayKey());
        assert.equal(data.prompts.length, apillion.PROMPTS_PER_DAY);
        assert.ok(!('answers' in data.prompts[0]));
    });

    await t.test('POST /api/apillion/guess scores a correct guess and rejects a bad prompt id', async () => {
        const dateKey = apillion.todayKey();
        const prompts = apillion.pickDailyPrompts(dateKey);
        const todaysPrompt = apillion.getPromptById(prompts[0].id);
        const knownAnswer = todaysPrompt.answers[0];

        const response = await fetch(`${baseUrl}/api/apillion/guess`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dateKey, promptId: todaysPrompt.id, guess: knownAnswer.canonical })
        });
        const data = await response.json();
        assert.equal(response.status, 200);
        assert.equal(data.valid, true);
        assert.equal(data.canonicalAnswer, knownAnswer.canonical);

        const badPrompt = await fetch(`${baseUrl}/api/apillion/guess`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dateKey, promptId: 'not-a-real-prompt', guess: 'anything' })
        });
        assert.equal(badPrompt.status, 404);

        const staleDate = await fetch(`${baseUrl}/api/apillion/guess`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dateKey: '2000-01-01', promptId: 'noble-gases', guess: 'helium' })
        });
        assert.equal(staleDate.status, 409);
    });

    await t.test('GET /api/apillion/prompts/:promptId/answers reveals the full answer list regardless of today\'s date set', async () => {
        const response = await fetch(`${baseUrl}/api/apillion/prompts/noble-gases/answers`);
        assert.equal(response.status, 200);

        const data = await response.json();
        assert.ok(data.answers.length > 0);
        assert.ok(data.answers.some((answer) => answer.canonical === 'Helium'));

        const missing = await fetch(`${baseUrl}/api/apillion/prompts/not-a-real-prompt/answers`);
        assert.equal(missing.status, 404);
    });

    await t.test('GET /api/apillion/infinite/next returns a prompt, honoring exclude', async () => {
        const response = await fetch(`${baseUrl}/api/apillion/infinite/next?exclude=noble-gases`);
        assert.equal(response.status, 200);

        const data = await response.json();
        assert.ok(data.prompt.id);
        assert.notEqual(data.prompt.id, 'noble-gases');
        assert.ok(!('answers' in data.prompt));
    });

    await t.test('POST /api/apillion/infinite/guess scores without requiring a dateKey and rejects a bad prompt id', async () => {
        const nobleGases = apillion.getPromptById('noble-gases');

        const response = await fetch(`${baseUrl}/api/apillion/infinite/guess`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ promptId: 'noble-gases', guess: nobleGases.answers[0].canonical })
        });
        const data = await response.json();
        assert.equal(response.status, 200);
        assert.equal(data.valid, true);
        assert.equal(data.canonicalAnswer, nobleGases.answers[0].canonical);

        const badPrompt = await fetch(`${baseUrl}/api/apillion/infinite/guess`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ promptId: 'not-a-real-prompt', guess: 'anything' })
        });
        assert.equal(badPrompt.status, 404);
    });
});
