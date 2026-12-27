const test = require('node:test');
const assert = require('node:assert/strict');
const apillion = require('../backend/services/apillion');
const app = require('../backend/app');

test('prompt pool is internally consistent (valid tiers, enough answers, no duplicate ids or in-prompt collisions)', () => {
    const validTiers = new Set(Object.keys(apillion.TIER_POINTS));
    const seenIds = new Set();

    assert.ok(apillion.PROMPT_POOL.length >= apillion.PROMPTS_PER_DAY * 2, 'pool should comfortably exceed one day\'s prompt count');

    for (const prompt of apillion.PROMPT_POOL) {
        assert.ok(!seenIds.has(prompt.id), `duplicate prompt id: ${prompt.id}`);
        seenIds.add(prompt.id);

        assert.ok(prompt.category.length > 0, `${prompt.id} is missing a category`);
        assert.ok(prompt.text.length > 0, `${prompt.id} is missing prompt text`);
        assert.ok(prompt.answers.length >= 3, `${prompt.id} has too few answers (${prompt.answers.length})`);

        const ownerByNormalized = new Map();
        const ownerBySquashed = new Map();

        prompt.answers.forEach((answer, answerIndex) => {
            assert.ok(validTiers.has(answer.tier), `${prompt.id} has an invalid tier: ${answer.tier}`);
            assert.ok(Array.isArray(answer.aliases), `${prompt.id} / ${answer.canonical} is missing an aliases array`);

            for (const key of new Set([answer.canonical, ...answer.aliases].map(apillion.normalize))) {
                assert.ok(key.length > 0, `${prompt.id} / ${answer.canonical} has an alias that normalizes to nothing`);
                const owner = ownerByNormalized.get(key);
                assert.ok(owner === undefined || owner === answerIndex, `${prompt.id} has two different answers colliding on "${key}"`);
                ownerByNormalized.set(key, answerIndex);

                const squashed = key.replace(/ /g, '');
                const squashedOwner = ownerBySquashed.get(squashed);
                assert.ok(squashedOwner === undefined || squashedOwner === answerIndex, `${prompt.id} has two different answers colliding on "${squashed}" once spaces are removed`);
                ownerBySquashed.set(squashed, answerIndex);
            }
        });
    }
});

test('prompt data file only uses known fields and tier names', () => {
    const allowed = new Set(['id', 'category', 'text', ...Object.keys(apillion.TIER_POINTS)]);
    const raw = require('../backend/data/apillion-prompts.json');

    assert.equal(raw.length, apillion.PROMPT_POOL.length);

    for (const entry of raw) {
        for (const field of Object.keys(entry)) {
            assert.ok(allowed.has(field), `${entry.id} has an unknown field: ${field}`);
        }

        for (const tier of Object.keys(apillion.TIER_POINTS)) {
            assert.ok(entry[tier] === undefined || (Array.isArray(entry[tier]) && entry[tier].every((answer) => typeof answer === 'string' && answer.split('|').every((part) => part.trim()))), `${entry.id} has a malformed ${tier} list`);
        }
    }
});

test('pickDailyPrompts is deterministic per date, survives cache turnover, and never exposes answers', () => {
    const first = apillion.pickDailyPrompts('2026-12-04').map((prompt) => prompt.id);
    const other = apillion.pickDailyPrompts('2026-12-05').map((prompt) => prompt.id);
    const again = apillion.pickDailyPrompts('2026-12-04');

    assert.equal(first.length, apillion.PROMPTS_PER_DAY);
    assert.deepEqual(again.map((prompt) => prompt.id), first);
    assert.notDeepEqual(other, first);
    assert.ok(again.every((prompt) => !('answers' in prompt)));
});

test('scoreGuess matches canonical answers and aliases case-and-punctuation-insensitively', () => {
    const exact = apillion.scoreGuess('noble-gases', 'Helium');
    assert.deepEqual(exact, { valid: true, tier: 'common', points: 10, canonicalAnswer: 'Helium' });

    assert.equal(apillion.scoreGuess('noble-gases', '  HELIUM.  ').canonicalAnswer, 'Helium');
    assert.equal(apillion.scoreGuess('noble-gases', 'xe').canonicalAnswer, 'Xenon');
    assert.equal(apillion.scoreGuess('noble-gases', 'carbon dioxide').valid, false);
    assert.equal(apillion.scoreGuess('noble-gases', '   ').valid, false);
    assert.equal(apillion.scoreGuess('not-a-real-prompt', 'helium'), null);
});

test('scoreGuess tolerates small typos but not short abbreviations or unrelated words', () => {
    assert.equal(apillion.scoreGuess('noble-gases', 'Helum').canonicalAnswer, 'Helium');
    assert.equal(apillion.scoreGuess('civil-war-battles', 'Gettysberg').canonicalAnswer, 'Gettysburg');
    assert.equal(apillion.scoreGuess('noble-gases', 'Helicopter').valid, false);
    assert.equal(apillion.scoreGuess('noble-gases', 'hw').valid, false);
});

test('scoreGuess allows up to three edits on long answers and ignores missing spaces', () => {
    assert.equal(apillion.scoreGuess('cabinet-departments', 'Departmnt of Homland Secrity').canonicalAnswer, 'Department of Homeland Security');
    assert.equal(apillion.scoreGuess('fundamental-forces', 'Elctromagntsm').canonicalAnswer, 'Electromagnetism');
    assert.equal(apillion.scoreGuess('data-structures', 'doublylinkedlist').canonicalAnswer, 'Doubly Linked List');
    assert.equal(apillion.scoreGuess('shakespeare-plays', 'RomeoAndJuliet').canonicalAnswer, 'Romeo and Juliet');
    assert.equal(apillion.scoreGuess('gas-laws', 'Hess law').valid, false);
});

test('scoreGuess keeps fuzzy matching away from different real answers', () => {
    assert.equal(apillion.scoreGuess('continents', 'Austria').valid, false);
    assert.equal(apillion.scoreGuess('countries-over-100-million', 'Niger').valid, false);
    assert.equal(apillion.scoreGuess('comp-gov-countries', 'Iraq').valid, false);
    assert.equal(apillion.scoreGuess('art-movements', 'Neorealism').valid, false);
    assert.equal(apillion.scoreGuess('music-intervals', 'major fifth').valid, false);
    assert.equal(apillion.scoreGuess('noble-gases', 'Xelium').valid, false);
});

test('scoreGuess requires numbers, numerals, and formulas to match exactly', () => {
    assert.equal(apillion.scoreGuess('bill-of-rights', '11th amendmnt').valid, false);
    assert.equal(apillion.scoreGuess('bill-of-rights', 'twelfth amendmnt').valid, false);
    assert.equal(apillion.scoreGuess('bill-of-rights', '10th amendmnt').canonicalAnswer, '10th Amendment');
    assert.equal(apillion.scoreGuess('strong-acids', 'hno2').valid, false);
    assert.equal(apillion.scoreGuess('tudor-monarchs', 'Henri VI').valid, false);
    assert.equal(apillion.scoreGuess('tudor-monarchs', 'Henry VIII').canonicalAnswer, 'Henry VIII');
});

test('scoreGuess distinguishes symbol-heavy answers', () => {
    assert.equal(apillion.scoreGuess('big-o-classes', 'O(n!)').canonicalAnswer, 'O(n!)');
    assert.equal(apillion.scoreGuess('big-o-classes', 'O(n)').canonicalAnswer, 'O(n)');
    assert.equal(apillion.scoreGuess('programming-languages', 'C++').canonicalAnswer, 'C++');
    assert.equal(apillion.scoreGuess('programming-languages', 'C#').canonicalAnswer, 'C#');
    assert.equal(apillion.scoreGuess('programming-languages', 'C').canonicalAnswer, 'C');
    assert.equal(apillion.scoreGuess('noble-gases', 'Helium!').canonicalAnswer, 'Helium');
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

    const guess = (body) => fetch(`${baseUrl}/api/apillion/guess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });

    await t.test('GET /api/apillion/daily returns today\'s prompts without answers, cached until the day rolls over', async () => {
        const response = await fetch(`${baseUrl}/api/apillion/daily`);
        assert.equal(response.status, 200);

        const maxAge = Number(/max-age=(\d+)/.exec(response.headers.get('cache-control'))?.[1]);
        assert.ok(maxAge > 0 && maxAge <= 86400);

        const data = await response.json();
        assert.equal(data.dateKey, apillion.todayKey());
        assert.equal(data.prompts.length, apillion.PROMPTS_PER_DAY);
        assert.ok(data.prompts.every((prompt) => !('answers' in prompt)));
    });

    await t.test('GET /api/apillion/prompts returns the whole pool without answers', async () => {
        const response = await fetch(`${baseUrl}/api/apillion/prompts`);
        assert.equal(response.status, 200);

        const data = await response.json();
        assert.equal(data.prompts.length, apillion.PROMPT_POOL.length);
        assert.ok(data.prompts.every((prompt) => !('answers' in prompt)));
    });

    await t.test('GET /api/apillion/prompts/:promptId/answers reveals the full answer list', async () => {
        const response = await fetch(`${baseUrl}/api/apillion/prompts/noble-gases/answers`);
        assert.equal(response.status, 200);

        const data = await response.json();
        assert.ok(data.answers.some((answer) => answer.canonical === 'Helium' && answer.points === 10));

        const missing = await fetch(`${baseUrl}/api/apillion/prompts/not-a-real-prompt/answers`);
        assert.equal(missing.status, 404);
    });

    await t.test('POST /api/apillion/guess scores any pool prompt and rejects bad input', async () => {
        const correct = await guess({ promptId: 'noble-gases', guess: 'helium' });
        assert.equal(correct.status, 200);
        assert.equal((await correct.json()).canonicalAnswer, 'Helium');

        const wrong = await guess({ promptId: 'noble-gases', guess: 'carbon' });
        assert.deepEqual(await wrong.json(), { valid: false });

        assert.equal((await guess({ promptId: 'not-a-real-prompt', guess: 'anything' })).status, 404);
        assert.equal((await guess({ promptId: 'noble-gases', guess: 'x'.repeat(101) })).status, 400);
        assert.equal((await guess({ promptId: 'noble-gases' })).status, 400);
    });
});
