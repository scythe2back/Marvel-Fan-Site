// "Which Marvel character are you?" A short quiz on the Characters page. Each
// answer adds points to six traits; the character whose traits fit best wins.

(function () {
    "use strict";

    const everyone = window.COLLECTIONS && window.COLLECTIONS.characters;
    const gallery = document.getElementById("gallery-root");

    if (!everyone || !gallery) {
        return;
    }

    const TRAITS = {
        brains: "Brains",
        brawn: "Brawn",
        heart: "Heart",
        mischief: "Mischief",
        cosmic: "Cosmic power",
        stealth: "Stealth"
    };

    // How strongly each character shows each trait (0 to 3).
    const PEOPLE = {
        "iron-man": { brains: 3, mischief: 2, brawn: 1 },
        "captain-america": { heart: 3, brawn: 2, stealth: 1 },
        "thor": { cosmic: 3, brawn: 3, heart: 1 },
        "black-widow": { stealth: 3, brains: 2, heart: 1 },
        "spider-man": { heart: 3, mischief: 3, brains: 2 },
        "doctor-strange": { brains: 3, cosmic: 3 },
        "black-panther": { brains: 2, stealth: 2, brawn: 2, heart: 1 },
        "loki": { mischief: 3, brains: 3, cosmic: 1 },
        "hulk": { brawn: 3, heart: 2, brains: 1 },
        "captain-marvel": { cosmic: 3, brawn: 3, heart: 1 },
        "scarlet-witch": { cosmic: 3, heart: 3 },
        "deadpool": { mischief: 3, stealth: 1, brawn: 2 },
        "daredevil": { stealth: 3, heart: 2, brawn: 1 },
        "star-lord": { mischief: 3, cosmic: 2, heart: 1 },
        "shuri": { brains: 3, heart: 2, mischief: 1 },
        "wolverine": { brawn: 3, stealth: 2, heart: 1 }
    };

    const QUESTIONS = [
        {
            ask: "Your perfect Saturday?",
            options: [
                ["Building something clever in the workshop", { brains: 2, mischief: 1 }],
                ["Training until the sun comes up", { brawn: 2, heart: 1 }],
                ["Exploring somewhere nobody has been", { cosmic: 2, mischief: 1 }],
                ["Slipping out unnoticed to follow a lead", { stealth: 2, brains: 1 }]
            ]
        },
        {
            ask: "A friend is in trouble. You…",
            options: [
                ["Run in first and ask questions later", { heart: 2, brawn: 1 }],
                ["Work out a plan that cannot fail", { brains: 2 }],
                ["Call in favours from the shadows", { stealth: 2 }],
                ["Crack a joke to keep them calm", { mischief: 2, heart: 1 }]
            ]
        },
        {
            ask: "Pick a superpower.",
            options: [
                ["Super strength", { brawn: 2 }],
                ["A genius mind", { brains: 2 }],
                ["Bending reality itself", { cosmic: 2 }],
                ["Going unseen", { stealth: 2 }]
            ]
        },
        {
            ask: "Your friends would say you are…",
            options: [
                ["Loyal to a fault", { heart: 2 }],
                ["The funniest one in the room", { mischief: 2 }],
                ["The smartest one in the room", { brains: 2 }],
                ["Quietly dangerous", { stealth: 1, brawn: 1 }]
            ]
        },
        {
            ask: "Choose a hideout.",
            options: [
                ["A high-tech tower", { brains: 2, mischief: 1 }],
                ["A hidden temple", { cosmic: 1, heart: 1, brains: 1 }],
                ["A rooftop above the city", { stealth: 1, heart: 1, mischief: 1 }],
                ["A spaceship", { cosmic: 2, mischief: 1 }]
            ]
        },
        {
            ask: "What drives you?",
            options: [
                ["Protecting the people I love", { heart: 2 }],
                ["Proving everyone wrong", { mischief: 1, brains: 1 }],
                ["A duty older than me", { cosmic: 2 }],
                ["Justice, whatever it costs", { stealth: 1, brawn: 1, heart: 1 }]
            ]
        }
    ];

    // Only people who are really on the Characters page can be a result.
    const candidates = Object.keys(PEOPLE).filter(function (id) {
        return everyone.items.some(function (item) {
            return item.id === id;
        });
    });

    function el(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className || "";
        if (text) {
            node.textContent = text;
        }
        return node;
    }

    // ---------- The dialog ----------

    const dialog = el("dialog", "quiz");
    dialog.setAttribute("aria-labelledby", "quiz-title");
    const title = el("h2", "", "Which Marvel character are you?");
    title.id = "quiz-title";
    const content = el("div", "quiz-content");
    dialog.append(title, content);
    document.body.append(dialog);

    let step = 0;
    let scores = {};
    const picked = []; // The option chosen for each question, so "Back" can undo it.

    function addScores(points, sign) {
        Object.keys(points).forEach(function (trait) {
            scores[trait] = (scores[trait] || 0) + sign * points[trait];
        });
    }

    function button(className, text, action) {
        const node = el("button", className, text);
        node.type = "button";
        node.addEventListener("click", action);
        return node;
    }

    function close() {
        dialog.close();
    }

    function showQuestion() {
        const question = QUESTIONS[step];
        const bar = el("span", "quiz-bar");
        const fill = el("span");
        fill.style.width = (step / QUESTIONS.length) * 100 + "%";
        bar.append(fill);
        bar.setAttribute("aria-hidden", "true");

        const options = el("ul", "quiz-options");
        question.options.forEach(function (option, index) {
            const choice = button("quiz-option", "", function () {
                picked[step] = index;
                addScores(option[1], 1);
                step += 1;
                if (step === QUESTIONS.length) {
                    showResult();
                } else {
                    showQuestion();
                }
            });
            choice.append(el("kbd", "", String(index + 1)), el("span", "", option[0]));
            const item = el("li");
            item.append(choice);
            options.append(item);
        });

        const actions = el("div", "quiz-actions");
        const back = button("button secondary", "← Back", function () {
            step -= 1;
            addScores(QUESTIONS[step].options[picked[step]][1], -1);
            showQuestion();
        });
        back.disabled = step === 0;
        actions.append(back, button("button secondary", "Close", close));

        const heading = el("h3", "quiz-question", question.ask);
        heading.tabIndex = -1;
        content.replaceChildren(
            el("p", "quiz-step", "Question " + (step + 1) + " of " + QUESTIONS.length),
            bar, heading, options, actions);
        heading.focus();
    }

    // The character whose traits are closest to the visitor's answers.
    function bestMatch() {
        let best = null;
        let bestScore = -1;
        candidates.forEach(function (id) {
            let total = 0;
            Object.keys(TRAITS).forEach(function (trait) {
                total += (scores[trait] || 0) * (PEOPLE[id][trait] || 0);
            });
            if (total > bestScore) {
                best = id;
                bestScore = total;
            }
        });
        return best;
    }

    function showResult() {
        const id = bestMatch();
        const person = everyone.items.find(function (item) {
            return item.id === id;
        });

        try {
            localStorage.setItem("marvel-quiz", JSON.stringify({ id: person.id, title: person.title }));
            const seen = JSON.parse(localStorage.getItem("marvel-quiz-seen") || "[]");
            if (seen.indexOf(person.id) === -1) {
                seen.push(person.id);
            }
            localStorage.setItem("marvel-quiz-seen", JSON.stringify(seen));
        } catch (error) {
            // The passport then shows no quiz result.
        }

        const ranked = Object.keys(TRAITS).sort(function (a, b) {
            return (scores[b] || 0) - (scores[a] || 0);
        });
        const top = Math.max(1, scores[ranked[0]] || 1);

        const portrait = el("img");
        portrait.src = person.image;
        portrait.alt = "";

        const traits = el("ul", "quiz-traits");
        const fills = [];
        ranked.forEach(function (trait) {
            const row = el("li");
            const track = el("span");
            const fill = el("i");
            fill.dataset.width = Math.round(((scores[trait] || 0) / top) * 100) + "%";
            fills.push(fill);
            track.append(fill);
            row.append(el("span", "", TRAITS[trait]), track);
            traits.append(row);
        });

        const meet = button("button", "Meet " + person.title, function () {
            dialog.close();
            // Opens the character's pop-up (see js/pages/gallery.js).
            history.replaceState(null, "", location.pathname + location.search);
            location.hash = "#" + person.id;
        });
        const actions = el("div", "details-actions");
        actions.append(meet, button("button secondary", "Take it again", start));

        const heading = el("h3", "", "You are " + person.title + "!");
        heading.tabIndex = -1;
        const why = el("p", "quiz-why",
            "You scored highest in " + TRAITS[ranked[0]].toLowerCase() + " and " + TRAITS[ranked[1]].toLowerCase() + ".");
        const text = el("div");
        text.append(heading, why, traits, el("p", "", person.description), actions);
        const result = el("div", "quiz-result");
        result.append(portrait, text);

        const actionsRow = el("div", "quiz-actions");
        actionsRow.append(button("button secondary", "Close", close));
        content.replaceChildren(el("p", "quiz-step", "Your result"), result, actionsRow);
        heading.focus();

        // The bars fill once they are on screen.
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                fills.forEach(function (fill) {
                    fill.style.width = fill.dataset.width;
                });
            });
        });
        if (window.Burst) {
            window.Burst(portrait, 22);
        }
    }

    function start() {
        step = 0;
        scores = {};
        picked.length = 0;
        showQuestion();
    }

    // Number keys pick an answer.
    dialog.addEventListener("keydown", function (event) {
        const options = dialog.querySelectorAll(".quiz-option");
        const index = Number(event.key) - 1;
        if (options[index] && !event.ctrlKey && !event.metaKey && !event.altKey) {
            options[index].click();
        }
    });

    dialog.addEventListener("click", function (event) {
        if (event.target === dialog) {
            const box = dialog.getBoundingClientRect();
            if (event.clientX < box.left || event.clientX > box.right ||
                event.clientY < box.top || event.clientY > box.bottom) {
                dialog.close();
            }
        }
    });

    // ---------- The button on the page ----------

    const open = button("button", "Take the quiz", function () {
        start();
        dialog.showModal();
    });
    const banner = el("section", "match-banner");
    const bannerText = el("div");
    bannerText.append(el("h2", "", "Which hero are you?"),
        el("p", "", "Six quick questions match you with a Marvel character."));
    banner.append(bannerText, open);
    gallery.before(banner);
})();
