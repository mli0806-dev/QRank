const RAW_PROMPTS = require("../data/apillion-prompts.json");

const TIER_POINTS = {
    common: 10,
    known: 30,
    rare: 60,
    deepcut: 85,
    perfect: 100
};

const PROMPTS_PER_DAY = 7;
const INVALID = Object.freeze({ valid: false });

const PROMPT_POOL = RAW_PROMPTS.map(({ id, category, text, ...tiers }) => ({
    id,
    category,
    text,
    answers: Object.keys(TIER_POINTS).flatMap((tier) => (tiers[tier] || []).map((entry) => {
        const [canonical, ...aliases] = entry.split("|");
        return { canonical, aliases, tier };
    }))
}));

const PUBLIC_PROMPTS = PROMPT_POOL.map(({ id, category, text }) => Object.freeze({ id, category, text }));

const PUBLIC_ANSWERS = new Map(PROMPT_POOL.map((prompt) => [
    prompt.id,
    prompt.answers.map(({ canonical, tier }) => Object.freeze({ canonical, tier, points: TIER_POINTS[tier] }))
]));

function normalize(value) {
    return String(value ?? "")
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/!+\s*$/, "")
        .replace(/!/g, " factorial ")
        .replace(/\+\+/g, "pp")
        .replace(/#/g, " sharp")
        .replace(/['".]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .replace(/^(the|a|an) /, "");
}

function compact(key) {
    return key.replace(/ /g, "");
}

function initials(key) {
    return key.split(" ").map((word) => word[0]).join("");
}

const NUMBER_WORDS = new Set([
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
    "twenty", "thirty", "forty", "fifty", "hundred", "thousand",
    "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth",
    "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth"
]);

function numberSignature(key) {
    return key.split(" ").filter((word) => /\d/.test(word) || /^[ivx]+$/.test(word) || NUMBER_WORDS.has(word)).join(" ");
}

function fuzzyThreshold(length) {
    if (length <= 3) {
        return 0;
    }

    if (length <= 6) {
        return 1;
    }

    return length <= 11 ? 2 : 3;
}

const VOCABULARY = new Set();

const SCORING = new Map(PROMPT_POOL.map((prompt) => {
    const exact = new Map();
    const squashed = new Map();
    const fuzzy = [];

    for (const answer of prompt.answers) {
        const result = Object.freeze({
            valid: true,
            tier: answer.tier,
            points: TIER_POINTS[answer.tier],
            canonicalAnswer: answer.canonical
        });

        for (const key of new Set([answer.canonical, ...answer.aliases].map(normalize))) {
            const squashedKey = compact(key);
            exact.set(key, result);
            squashed.set(squashedKey, squashed.has(squashedKey) && squashed.get(squashedKey) !== result ? null : result);
            VOCABULARY.add(key);
            VOCABULARY.add(squashedKey);
            const threshold = fuzzyThreshold(key.length);

            if (threshold > 0) {
                fuzzy.push({ key, threshold, initials: initials(key), signature: numberSignature(key), result });
            }
        }
    }

    return [prompt.id, { exact, squashed, fuzzy }];
}));

function boundedDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) {
        return max + 1;
    }

    let previous = Array.from({ length: b.length + 1 }, (_, index) => index);

    for (let i = 1; i <= a.length; i += 1) {
        const current = [i];
        let rowMin = i;

        for (let j = 1; j <= b.length; j += 1) {
            current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            rowMin = Math.min(rowMin, current[j]);
        }

        if (rowMin > max) {
            return max + 1;
        }

        previous = current;
    }

    return previous[b.length];
}

function scoreGuess(promptId, rawGuess) {
    const scoring = SCORING.get(promptId);

    if (!scoring) {
        return null;
    }

    const guess = normalize(rawGuess);

    if (!guess) {
        return INVALID;
    }

    const directHit = scoring.exact.get(guess) || scoring.squashed.get(compact(guess));

    if (directHit) {
        return directHit;
    }

    if (VOCABULARY.has(guess)) {
        return INVALID;
    }

    const guessInitials = initials(guess);
    const guessSignature = numberSignature(guess);
    let best = null;
    let bestDistance = Infinity;
    let ambiguous = false;

    for (const { key, threshold, initials: keyInitials, signature, result } of scoring.fuzzy) {
        if (key[0] !== guess[0] || signature !== guessSignature) {
            continue;
        }

        const distance = boundedDistance(guess, key, threshold);

        if (distance > threshold || (distance > 1 && keyInitials !== guessInitials)) {
            continue;
        }

        if (distance < bestDistance) {
            best = result;
            bestDistance = distance;
            ambiguous = false;
        } else if (distance === bestDistance && result !== best) {
            ambiguous = true;
        }
    }

    return best && !ambiguous ? best : INVALID;
}

function hashString(value) {
    let hash = 0;

    for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
    }

    return hash;
}

function mulberry32(seed) {
    let state = seed >>> 0;

    return function next() {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function todayKey() {
    return new Date().toISOString().slice(0, 10);
}

let dailyCache = { dateKey: null, prompts: [] };

function pickDailyPrompts(dateKey) {
    if (dailyCache.dateKey !== dateKey) {
        const random = mulberry32(hashString(String(dateKey)));
        const shuffled = PUBLIC_PROMPTS.slice();

        for (let index = shuffled.length - 1; index > 0; index -= 1) {
            const swapIndex = Math.floor(random() * (index + 1));
            [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
        }

        dailyCache = { dateKey, prompts: shuffled.slice(0, PROMPTS_PER_DAY) };
    }

    return dailyCache.prompts;
}

function publicAnswers(promptId) {
    return PUBLIC_ANSWERS.get(promptId) || null;
}

module.exports = {
    TIER_POINTS,
    PROMPTS_PER_DAY,
    PROMPT_POOL,
    PUBLIC_PROMPTS,
    normalize,
    todayKey,
    pickDailyPrompts,
    publicAnswers,
    scoreGuess
};
