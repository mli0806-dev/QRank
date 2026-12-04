import { escapeHtml } from './core/dom.js';

const PROMPT_SECONDS = 25;
const DAILY_STORAGE_KEY = "apillion-progress";
const INFINITE_BEST_STORAGE_KEY = "apillion-infinite-best";
const TIER_LABELS = {
    common: "Common",
    known: "Known",
    rare: "Rare",
    deepcut: "Deep Cut",
    perfect: "Perfect",
    miss: "Miss"
};
const RANK_THRESHOLDS = [
    { minScore: 0, name: "AP Score: 1" },
    { minScore: 140, name: "AP Score: 2" },
    { minScore: 280, name: "AP Score: 3" },
    { minScore: 420, name: "AP Score: 4" },
    { minScore: 560, name: "AP Score: 5" }
];

function rankForScore(totalScore) {
    let rank = RANK_THRESHOLDS[0].name;

    for (const tier of RANK_THRESHOLDS) {
        if (totalScore >= tier.minScore) {
            rank = tier.name;
        }
    }

    return rank;
}

function readJson(key) {
    try {
        return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
        return null;
    }
}

function writeJson(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        return;
    }
}

function tierRow(answer) {
    return `
        <li class="apillionanswerrow">
            <span>${escapeHtml(answer.canonical)}</span>
            <span class="apillionanswertier">${TIER_LABELS[answer.tier] || answer.tier} · ${answer.points}</span>
        </li>
    `;
}

function wireRevealButton(button, list) {
    button.addEventListener("click", async () => {
        if (!list.classList.contains("hidden")) {
            list.classList.add("hidden");
            return;
        }

        if (!list.dataset.loaded) {
            try {
                const response = await fetch(`/api/apillion/prompts/${encodeURIComponent(button.dataset.promptId)}/answers`);

                if (!response.ok) {
                    throw new Error(`API error ${response.status}`);
                }

                const data = await response.json();
                list.innerHTML = data.answers.map(tierRow).join("");
                list.dataset.loaded = "true";
            } catch (error) {
                console.error("Failed to load accepted answers:", error);
                list.innerHTML = "<li>Unable to load answers right now.</li>";
            }
        }

        list.classList.remove("hidden");
    });
}

function renderModeTabs(mount, activeMode, onSwitch) {
    mount.innerHTML = `
        <div class="apillionmodetabs">
            <button type="button" class="apillionmodetab${activeMode === "daily" ? " apillionmodetabactive" : ""}" data-mode="daily">Daily Dive</button>
            <button type="button" class="apillionmodetab${activeMode === "infinite" ? " apillionmodetabactive" : ""}" data-mode="infinite">Infinite Mode</button>
        </div>
        <div class="apillioncontent"></div>
    `;

    mount.querySelectorAll(".apillionmodetab").forEach((button) => {
        button.addEventListener("click", () => onSwitch(button.dataset.mode));
    });

    return mount.querySelector(".apillioncontent");
}

function renderIntro(container, { bodyText, buttonLabel, onStart }) {
    container.innerHTML = `
        <div class="apillionintro">
            <p class="apillionintrotext">${bodyText}</p>
            <button type="button" class="authsubmit apillionstart">${escapeHtml(buttonLabel)}</button>
        </div>
    `;

    container.querySelector(".apillionstart").addEventListener("click", onStart);
}

function renderQuestion(container, { prompt, headerLeft, headerRight }, handlers) {
    container.innerHTML = `
        <div class="apillionquestion">
            <div class="apillionquestionheader">
                <span class="apillionprogress">${escapeHtml(headerLeft)}</span>
                <span class="apillionscore">${escapeHtml(headerRight)}</span>
            </div>
            <div class="apilliontimerbar"><div class="apilliontimerfill"></div></div>
            <p class="apillioncategory">${escapeHtml(prompt.category)}</p>
            <p class="apillionprompttext">${escapeHtml(prompt.text)}</p>
            <form class="apillionform">
                <input type="text" class="inputs apillioninput" autocomplete="off" placeholder="Your answer" maxlength="80" autofocus>
                <button type="submit" class="authsubmit">Submit</button>
            </form>
            <p class="apillionfeedback hidden" role="alert"></p>
        </div>
    `;

    const timerFill = container.querySelector(".apilliontimerfill");
    const form = container.querySelector(".apillionform");
    const input = container.querySelector(".apillioninput");
    const feedback = container.querySelector(".apillionfeedback");

    let remaining = PROMPT_SECONDS;
    let finished = false;
    timerFill.style.width = "100%";

    const interval = setInterval(() => {
        remaining -= 1;
        timerFill.style.width = `${Math.max(0, (remaining / PROMPT_SECONDS) * 100)}%`;

        if (remaining <= 0) {
            clearInterval(interval);

            if (finished) {
                return;
            }

            finished = true;
            input.disabled = true;
            form.querySelector("button").disabled = true;
            handlers.onTimeout();
        }
    }, 1000);

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (finished) {
            return;
        }

        const guess = input.value.trim();

        if (!guess) {
            return;
        }

        feedback.classList.add("hidden");
        input.disabled = true;

        const result = await handlers.onGuess(guess);

        if (finished) {
            return;
        }

        if (!result || !result.valid) {
            input.disabled = false;
            input.value = "";
            input.focus();
            feedback.textContent = "Not a recognized answer — keep trying before time runs out.";
            feedback.classList.remove("hidden");
            return;
        }

        finished = true;
        clearInterval(interval);
        feedback.textContent = `${escapeHtml(result.canonicalAnswer)} — ${TIER_LABELS[result.tier] || result.tier} (+${result.points})`;
        feedback.classList.remove("hidden");
        form.querySelector("button").disabled = true;
        handlers.onLocked(result);
    });

    return () => {
        finished = true;
        clearInterval(interval);
    };
}

function renderDailyRecap(container, { results, totalScore }) {
    const rank = rankForScore(totalScore);

    const rows = results.map((result, index) => `
        <li class="apillionrecapitem">
            <div class="apillionrecapitemheader">
                <span class="apillionrecapcategory">${escapeHtml(result.category)}</span>
                <span class="apillionrecapresult">${result.valid ? `${escapeHtml(result.canonicalAnswer)} · ${TIER_LABELS[result.tier] || result.tier} (+${result.points})` : "Miss (0)"}</span>
            </div>
            <p class="apillionrecapprompttext">${escapeHtml(result.text)}</p>
            <button type="button" class="apillionrevealbutton" data-prompt-id="${escapeHtml(result.promptId)}">See all accepted answers</button>
            <ul class="apillionanswerlist hidden" data-reveal-list="${index}"></ul>
        </li>
    `).join("");

    container.innerHTML = `
        <div class="apillionrecap">
            <p class="apillionrecaptotal">Total score: ${totalScore} — ${escapeHtml(rank)}</p>
            <p class="apillionrecapnote">Come back tomorrow for a new Dive.</p>
            <ul class="apillionrecaplist">${rows}</ul>
        </div>
    `;

    container.querySelectorAll(".apillionrevealbutton").forEach((button, index) => {
        wireRevealButton(button, container.querySelector(`[data-reveal-list="${index}"]`));
    });
}

async function submitGuess(endpoint, body) {
    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            return { valid: false };
        }

        return await response.json();
    } catch (error) {
        console.error("Failed to submit guess:", error);
        return { valid: false };
    }
}

async function renderDailyMode(container) {
    container.innerHTML = "<p class=\"apillionloading\">Loading today's Dive...</p>";

    let daily;

    try {
        const response = await fetch("/api/apillion/daily");

        if (!response.ok) {
            throw new Error(`API error ${response.status}`);
        }

        daily = await response.json();
    } catch (error) {
        console.error("Failed to load today's Dive:", error);
        container.innerHTML = "<p class=\"apillionloading\">Unable to load today's Dive right now.</p>";
        return;
    }

    const { dateKey, prompts } = daily;
    const saved = readJson(DAILY_STORAGE_KEY);

    if (saved && saved.dateKey === dateKey && saved.completed) {
        renderDailyRecap(container, saved);
        return;
    }

    const results = [];
    let scoreSoFar = 0;

    const playPrompt = (promptIndex) => {
        if (promptIndex >= prompts.length) {
            const progress = { dateKey, completed: true, results, totalScore: scoreSoFar };
            writeJson(DAILY_STORAGE_KEY, progress);
            renderDailyRecap(container, progress);
            return;
        }

        const prompt = prompts[promptIndex];

        renderQuestion(container, {
            prompt,
            headerLeft: `Prompt ${promptIndex + 1} of ${prompts.length}`,
            headerRight: `Score: ${scoreSoFar}`
        }, {
            onGuess: (guess) => submitGuess("/api/apillion/guess", { dateKey, promptId: prompt.id, guess }),
            onLocked: (result) => {
                results.push({
                    promptId: prompt.id,
                    category: prompt.category,
                    text: prompt.text,
                    valid: true,
                    tier: result.tier,
                    points: result.points,
                    canonicalAnswer: result.canonicalAnswer
                });
                scoreSoFar += result.points;
                setTimeout(() => playPrompt(promptIndex + 1), 1400);
            },
            onTimeout: () => {
                results.push({
                    promptId: prompt.id,
                    category: prompt.category,
                    text: prompt.text,
                    valid: false,
                    tier: "miss",
                    points: 0,
                    canonicalAnswer: null
                });
                setTimeout(() => playPrompt(promptIndex + 1), 1000);
            }
        });
    };

    renderIntro(container, {
        bodyText: `Today's Dive (${escapeHtml(dateKey)}) has ${prompts.length} prompts. For each one, name any valid answer — the less obvious your answer, the more points it's worth.`,
        buttonLabel: "Play today's Dive",
        onStart: () => playPrompt(0)
    });
}

function renderInfiniteGameOver(container, { finalScore, streak, bestScore, lastPrompt, onPlayAgain }) {
    const isNewBest = finalScore >= bestScore && finalScore > 0;

    container.innerHTML = `
        <div class="apillionrecap">
            <p class="apillionrecaptotal">Final score: ${finalScore}${isNewBest ? " — new best!" : ""}</p>
            <p class="apillionrecapnote">Streak: ${streak} correct in a row · Best score: ${Math.max(finalScore, bestScore)}</p>
            ${lastPrompt ? `
                <div class="apillionrecapitem">
                    <div class="apillionrecapitemheader">
                        <span class="apillionrecapcategory">${escapeHtml(lastPrompt.category)}</span>
                        <span class="apillionrecapresult">Miss (0)</span>
                    </div>
                    <p class="apillionrecapprompttext">${escapeHtml(lastPrompt.text)}</p>
                    <button type="button" class="apillionrevealbutton" data-prompt-id="${escapeHtml(lastPrompt.id)}">See all accepted answers</button>
                    <ul class="apillionanswerlist hidden" data-reveal-list="0"></ul>
                </div>
            ` : ""}
            <button type="button" class="authsubmit apillionstart">Play again</button>
        </div>
    `;

    const revealButton = container.querySelector(".apillionrevealbutton");

    if (revealButton) {
        wireRevealButton(revealButton, container.querySelector('[data-reveal-list="0"]'));
    }

    container.querySelector(".apillionstart").addEventListener("click", onPlayAgain);
}

function renderInfiniteMode(container) {
    const bestScore = Number(readJson(INFINITE_BEST_STORAGE_KEY)) || 0;

    const startRun = () => {
        let score = 0;
        let streak = 0;
        let previousPromptId = null;

        const playNext = async () => {
            let prompt;

            try {
                const response = await fetch(`/api/apillion/infinite/next${previousPromptId ? `?exclude=${encodeURIComponent(previousPromptId)}` : ""}`);

                if (!response.ok) {
                    throw new Error(`API error ${response.status}`);
                }

                prompt = (await response.json()).prompt;
            } catch (error) {
                console.error("Failed to load the next infinite-mode prompt:", error);
                container.innerHTML = "<p class=\"apillionloading\">Unable to load the next prompt right now.</p>";
                return;
            }

            previousPromptId = prompt.id;

            renderQuestion(container, {
                prompt,
                headerLeft: `Round ${streak + 1}`,
                headerRight: `Score: ${score}`
            }, {
                onGuess: (guess) => submitGuess("/api/apillion/infinite/guess", { promptId: prompt.id, guess }),
                onLocked: (result) => {
                    score += result.points;
                    streak += 1;
                    setTimeout(playNext, 1400);
                },
                onTimeout: () => {
                    if (score > bestScore) {
                        writeJson(INFINITE_BEST_STORAGE_KEY, score);
                    }

                    setTimeout(() => {
                        renderInfiniteGameOver(container, {
                            finalScore: score,
                            streak,
                            bestScore,
                            lastPrompt: prompt,
                            onPlayAgain: startRun
                        });
                    }, 1000);
                }
            });
        };

        playNext();
    };

    renderIntro(container, {
        bodyText: `Keep answering one prompt after another — the run ends the moment you miss one. Best score so far: ${bestScore}.`,
        buttonLabel: "Start infinite run",
        onStart: startRun
    });
}

function initApillion() {
    const mount = document.getElementById("apilliongame");

    if (!mount) {
        return;
    }

    let activeMode = "daily";

    const renderActiveMode = (contentContainer) => {
        if (activeMode === "daily") {
            renderDailyMode(contentContainer);
        } else {
            renderInfiniteMode(contentContainer);
        }
    };

    const switchMode = (mode) => {
        if (mode === activeMode) {
            return;
        }

        activeMode = mode;
        const contentContainer = renderModeTabs(mount, activeMode, switchMode);
        renderActiveMode(contentContainer);
    };

    const contentContainer = renderModeTabs(mount, activeMode, switchMode);
    renderActiveMode(contentContainer);
}

export { initApillion };
