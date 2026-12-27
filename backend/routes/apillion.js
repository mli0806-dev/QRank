const express = require('express');
const { publicReadLimiter, apillionGuessLimiter } = require('../middleware/rateLimiters');
const apillion = require('../services/apillion');

const router = express.Router();
const MAX_GUESS_LENGTH = 100;
const DAY_MS = 24 * 60 * 60 * 1000;
const STATIC_CACHE = "public, max-age=3600";
const POOL_BODY = { prompts: apillion.PUBLIC_PROMPTS };

router.get("/api/apillion/daily", publicReadLimiter, (req, res) => {
    const dateKey = apillion.todayKey();
    const secondsLeftToday = Math.ceil((DAY_MS - (Date.now() % DAY_MS)) / 1000);

    res.set("Cache-Control", `public, max-age=${secondsLeftToday}`);
    res.json({ dateKey, prompts: apillion.pickDailyPrompts(dateKey) });
});

router.get("/api/apillion/prompts", publicReadLimiter, (req, res) => {
    res.set("Cache-Control", STATIC_CACHE);
    res.json(POOL_BODY);
});

router.get("/api/apillion/prompts/:promptId/answers", publicReadLimiter, (req, res) => {
    const answers = apillion.publicAnswers(req.params.promptId);

    if (!answers) {
        return res.status(404).json({ message: "Prompt not found." });
    }

    res.set("Cache-Control", STATIC_CACHE);
    res.json({ answers });
});

router.post("/api/apillion/guess", apillionGuessLimiter, (req, res) => {
    const { promptId, guess } = req.body || {};

    if (typeof promptId !== "string" || typeof guess !== "string" || guess.length > MAX_GUESS_LENGTH) {
        return res.status(400).json({ message: "Invalid request." });
    }

    const result = apillion.scoreGuess(promptId, guess);

    if (!result) {
        return res.status(404).json({ message: "Prompt not found." });
    }

    res.json(result);
});

module.exports = router;
