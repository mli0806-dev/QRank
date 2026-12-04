const express = require('express');
const { publicReadLimiter, apillionGuessLimiter } = require('../middleware/rateLimiters');
const apillion = require('../services/apillion');

const router = express.Router();

router.get("/api/apillion/daily", publicReadLimiter, (req, res) => {
    const dateKey = apillion.todayKey();
    const prompts = apillion.pickDailyPrompts(dateKey).map((prompt, index) => apillion.publicPrompt(prompt, index));

    res.json({ dateKey, prompts });
});

router.post("/api/apillion/guess", apillionGuessLimiter, (req, res) => {
    const { dateKey, promptId, guess } = req.body || {};

    if (typeof dateKey !== "string" || typeof promptId !== "string" || typeof guess !== "string") {
        return res.status(400).json({ message: "Invalid request." });
    }

    if (dateKey !== apillion.todayKey()) {
        return res.status(409).json({ message: "Today's Dive has changed. Refresh to play today's puzzle." });
    }

    const prompt = apillion.findPrompt(dateKey, promptId);

    if (!prompt) {
        return res.status(404).json({ message: "Prompt not found in today's Dive." });
    }

    const result = apillion.scoreGuess(prompt, guess);
    res.json(result);
});

router.get("/api/apillion/prompts/:promptId/answers", publicReadLimiter, (req, res) => {
    const prompt = apillion.getPromptById(req.params.promptId);

    if (!prompt) {
        return res.status(404).json({ message: "Prompt not found." });
    }

    res.json({ answers: apillion.publicAnswers(prompt) });
});

router.get("/api/apillion/infinite/next", publicReadLimiter, (req, res) => {
    const excludePromptId = typeof req.query.exclude === "string" ? req.query.exclude : null;
    const prompt = apillion.getRandomPrompt(excludePromptId);

    res.json({ prompt: apillion.publicPrompt(prompt) });
});

router.post("/api/apillion/infinite/guess", apillionGuessLimiter, (req, res) => {
    const { promptId, guess } = req.body || {};

    if (typeof promptId !== "string" || typeof guess !== "string") {
        return res.status(400).json({ message: "Invalid request." });
    }

    const prompt = apillion.getPromptById(promptId);

    if (!prompt) {
        return res.status(404).json({ message: "Prompt not found." });
    }

    const result = apillion.scoreGuess(prompt, guess);
    res.json(result);
});

module.exports = router;
