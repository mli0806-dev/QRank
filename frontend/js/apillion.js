import { escapeHtml } from './core/dom.js';

const PROMPT_SECONDS = 25;
const DAILY_KEY = "apillion-progress";
const BEST_KEY = "apillion-infinite-best";
const LOADING = '<p class="apillionloading">Loading...</p>';
const LOAD_ERROR = '<p class="apillionloading">Unable to load APillion right now.</p>';
const TIER_LABELS = { common: "Common", known: "Known", rare: "Rare", deepcut: "Deep Cut", perfect: "Perfect" };

let activeRun = null;

function readJson(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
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

async function getJson(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`API error ${response.status}`);
    }

    return response.json();
}

function cached(load) {
    let request = null;

    return () => (request ??= load().catch((error) => {
        request = null;
        throw error;
    }));
}

const loadDaily = cached(() => getJson("/api/apillion/daily"));
const loadPool = cached(() => getJson("/api/apillion/prompts"));

function startRun() {
    activeRun?.cancel();

    const timers = new Set();
    const run = {
        alive: true,
        after(ms, callback) {
            const id = setTimeout(() => {
                timers.delete(id);
                callback();
            }, ms);
            timers.add(id);
            return id;
        },
        clear(id) {
            clearTimeout(id);
            timers.delete(id);
        },
        cancel() {
            run.alive = false;
            timers.forEach(clearTimeout);
            timers.clear();
        }
    };

    activeRun = run;
    return run;
}

function shuffle(items) {
    const copy = items.slice();

    for (let index = copy.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
    }

    return copy;
}

function resultLabel(result) {
    return `${escapeHtml(result.canonicalAnswer)} · ${TIER_LABELS[result.tier]} (+${result.points})`;
}

function recapItem(entry) {
    return `
        <li class="apillionrecapitem">
            <div class="apillionrecapitemheader">
                <span class="apillioncategory">${escapeHtml(entry.category)}</span>
                <span>${entry.valid ? resultLabel(entry) : "Miss (0)"}</span>
            </div>
            <p class="apillionrecapprompttext">${escapeHtml(entry.text)}</p>
            <button type="button" class="resetlink apillionrevealbutton" data-prompt-id="${escapeHtml(entry.promptId)}">See all accepted answers</button>
            <ul class="apillionanswerlist" hidden></ul>
        </li>
    `;
}

async function toggleAnswers(button) {
    const list = button.nextElementSibling;

    if (!list.hidden) {
        list.hidden = true;
        return;
    }

    if (!list.dataset.loaded) {
        try {
            const { answers } = await getJson(`/api/apillion/prompts/${encodeURIComponent(button.dataset.promptId)}/answers`);
            list.innerHTML = answers.map((answer) => `
                <li class="apillionanswerrow">
                    <span>${escapeHtml(answer.canonical)}</span>
                    <span class="apillionanswertier">${TIER_LABELS[answer.tier]} · ${answer.points}</span>
                </li>
            `).join("");
            list.dataset.loaded = "true";
        } catch {
            list.innerHTML = "<li>Unable to load answers right now.</li>";
        }
    }

    list.hidden = false;
}

function renderIntro(container, text, label, onStart) {
    container.innerHTML = `
        <div class="apillionintro">
            <p class="apillionintrotext">${text}</p>
            <button type="button" class="authsubmit">${label}</button>
        </div>
    `;
    container.querySelector("button").addEventListener("click", onStart, { once: true });
}

async function submitGuess(promptId, guess) {
    try {
        const response = await fetch("/api/apillion/guess", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ promptId, guess })
        });
        const data = await response.json();
        return response.ok ? data : { valid: false, message: data.message };
    } catch {
        return { valid: false, message: "Connection problem. Try again." };
    }
}

function renderQuestion(container, run, { prompt, left, right, onDone }) {
    container.innerHTML = `
        <div class="apillionquestionheader"><span>${escapeHtml(left)}</span><span>${escapeHtml(right)}</span></div>
        <div class="apilliontimerbar"><div class="apilliontimerfill" style="animation-duration: ${PROMPT_SECONDS}s"></div></div>
        <p class="apillioncategory">${escapeHtml(prompt.category)}</p>
        <p class="apillionprompttext">${escapeHtml(prompt.text)}</p>
        <form class="apillionform">
            <input type="text" class="inputs apillioninput" autocomplete="off" placeholder="Your answer" maxlength="80" aria-label="Your answer">
            <button type="submit" class="authsubmit">Submit</button>
        </form>
        <p class="apillionfeedback" role="alert" hidden></p>
    `;

    const fill = container.querySelector(".apilliontimerfill");
    const form = container.querySelector("form");
    const input = form.querySelector("input");
    const submit = form.querySelector("button");
    const feedback = container.querySelector(".apillionfeedback");
    let done = false;

    const finish = () => {
        done = true;
        run.clear(timer);
        input.disabled = true;
        submit.disabled = true;
        fill.style.animationPlayState = "paused";
    };

    const timer = run.after(PROMPT_SECONDS * 1000, () => {
        finish();
        onDone(null);
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const guess = input.value.trim();

        if (done || !guess) {
            return;
        }

        input.disabled = true;
        feedback.hidden = true;
        const result = await submitGuess(prompt.id, guess);

        if (done || !run.alive) {
            return;
        }

        feedback.hidden = false;

        if (!result.valid) {
            feedback.textContent = result.message || "Not a recognized answer. Keep trying before time runs out.";
            input.disabled = false;
            input.value = "";
            input.focus();
            return;
        }

        finish();
        feedback.textContent = `${result.canonicalAnswer} — ${TIER_LABELS[result.tier]} (+${result.points})`;
        onDone(result);
    });

    input.focus();
}

function renderDailyRecap(container, { results, totalScore }) {
    container.innerHTML = `
        <p class="apillionrecaptotal">Total score: ${totalScore} — AP Score: ${Math.min(5, Math.floor(totalScore / 140) + 1)}</p>
        <p class="apillionrecapnote">Come back tomorrow for a new Dive.</p>
        <ul class="apillionrecaplist">${results.map(recapItem).join("")}</ul>
    `;
}

async function renderDaily(container, run) {
    let daily;

    try {
        daily = await loadDaily();
    } catch {
        if (run.alive) {
            container.innerHTML = LOAD_ERROR;
        }
        return;
    }

    if (!run.alive) {
        return;
    }

    const { dateKey, prompts } = daily;
    const saved = readJson(DAILY_KEY);

    if (saved?.dateKey === dateKey) {
        renderDailyRecap(container, saved);
        return;
    }

    const results = [];
    let totalScore = 0;

    const play = (index) => {
        if (index === prompts.length) {
            const record = { dateKey, results, totalScore };
            writeJson(DAILY_KEY, record);
            renderDailyRecap(container, record);
            return;
        }

        const prompt = prompts[index];

        renderQuestion(container, run, {
            prompt,
            left: `Prompt ${index + 1} of ${prompts.length}`,
            right: `Score: ${totalScore}`,
            onDone: (result) => {
                results.push({ promptId: prompt.id, category: prompt.category, text: prompt.text, valid: false, ...result });
                totalScore += result?.points || 0;
                run.after(result ? 1400 : 1000, () => play(index + 1));
            }
        });
    };

    renderIntro(
        container,
        `Today's Dive (${escapeHtml(dateKey)}) has ${prompts.length} prompts. For each one, name any valid answer — the less obvious your answer, the more points it's worth.`,
        "Play today's Dive",
        () => play(0)
    );
}

function renderGameOver(container, { score, streak, best, isNewBest, prompt, onPlayAgain }) {
    container.innerHTML = `
        <p class="apillionrecaptotal">Final score: ${score}${isNewBest ? " — new best!" : ""}</p>
        <p class="apillionrecapnote">Streak: ${streak} correct in a row · Best score: ${best}</p>
        <ul class="apillionrecaplist">${recapItem({ promptId: prompt.id, category: prompt.category, text: prompt.text, valid: false })}</ul>
        <div class="apillionactions"><button type="button" class="authsubmit">Play again</button></div>
    `;
    container.querySelector(".apillionactions button").addEventListener("click", onPlayAgain, { once: true });
}

async function renderInfinite(container, run) {
    let pool;

    try {
        ({ prompts: pool } = await loadPool());
    } catch {
        if (run.alive) {
            container.innerHTML = LOAD_ERROR;
        }
        return;
    }

    if (!run.alive) {
        return;
    }

    const start = () => {
        let score = 0;
        let streak = 0;
        let deck = [];
        let previous = null;

        const next = () => {
            if (deck.length === 0) {
                deck = shuffle(pool);

                if (deck.at(-1) === previous) {
                    [deck[0], deck[deck.length - 1]] = [deck[deck.length - 1], deck[0]];
                }
            }

            const prompt = deck.pop();
            previous = prompt;

            renderQuestion(container, run, {
                prompt,
                left: `Round ${streak + 1}`,
                right: `Score: ${score}`,
                onDone: (result) => {
                    if (result) {
                        score += result.points;
                        streak += 1;
                        run.after(1400, next);
                        return;
                    }

                    const previousBest = Number(readJson(BEST_KEY)) || 0;
                    const isNewBest = score > previousBest;

                    if (isNewBest) {
                        writeJson(BEST_KEY, score);
                    }

                    run.after(1000, () => renderGameOver(container, {
                        score,
                        streak,
                        best: Math.max(score, previousBest),
                        isNewBest,
                        prompt,
                        onPlayAgain: start
                    }));
                }
            });
        };

        next();
    };

    renderIntro(
        container,
        `Keep answering one prompt after another — the run ends the moment you miss one. Best score so far: ${Number(readJson(BEST_KEY)) || 0}.`,
        "Start infinite run",
        start
    );
}

function initApillion() {
    const mount = document.getElementById("apilliongame");

    if (!mount) {
        return;
    }

    mount.innerHTML = `
        <div class="apillionmodetabs">
            <button type="button" class="apillionmodetab" data-mode="daily">Daily Dive</button>
            <button type="button" class="apillionmodetab" data-mode="infinite">Infinite Mode</button>
        </div>
        <div class="apillioncontent"></div>
    `;

    const tabs = mount.querySelectorAll("[data-mode]");
    const content = mount.querySelector(".apillioncontent");
    let mode = null;

    const show = (nextMode) => {
        if (nextMode === mode) {
            return;
        }

        mode = nextMode;
        tabs.forEach((tab) => tab.classList.toggle("apillionmodetabactive", tab.dataset.mode === mode));
        content.innerHTML = LOADING;
        (mode === "daily" ? renderDaily : renderInfinite)(content, startRun());
    };

    mount.addEventListener("click", (event) => {
        const target = event.target.closest("[data-mode], .apillionrevealbutton");

        if (target?.dataset.mode) {
            show(target.dataset.mode);
        } else if (target) {
            toggleAnswers(target);
        }
    });

    show("daily");
}

export { initApillion };
