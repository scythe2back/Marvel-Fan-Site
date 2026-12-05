// The Sanctum Sanctorum: a hidden place for Doctor Strange fans.
// Three trials open the gate (a hard quiz, devotion shown by what you have watched and saved,
// and five runes hidden in Doctor Strange's pop-ups). Inside: a library, relics, the Mirror Dimension
// and the Time Stone loop, which earns the Sorcerer Supreme page of the passport.

(function () {
    "use strict";

    const root = document.getElementById("sanctum-root");
    if (!root || !window.Store) {
        return;
    }
    const store = window.Store;
    const DOOM = Boolean(window.DOOMSDAY && window.DOOMSDAY.themed);

    function el(tag, props) {
        const node = document.createElement(tag);
        Object.keys(props || {}).forEach(function (key) {
            if (key === "className" || key === "textContent" || key === "innerHTML" || key === "type" || key === "hidden" || key === "href") {
                node[key] = props[key];
            } else {
                node.setAttribute(key, props[key]);
            }
        });
        for (let i = 2; i < arguments.length; i += 1) {
            if (arguments[i]) {
                node.append(arguments[i]);
            }
        }
        return node;
    }

    const state = Object.assign({ quiz: false, opened: false, supreme: false }, store.read("marvel-sanctum", {}));
    function saveState() {
        store.write("marvel-sanctum", state);
    }
    // Rooms can send you to another room: the Chronicle opens a book in the Library.
    let goRoom = null;
    let pendingBook = null;
    function pause(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    // Small counters for the record room, kept in this browser.
    function stat(key) {
        return Number(store.read("marvel-sanctum-stats", {})[key]) || 0;
    }
    function bumpStat(key, amount) {
        const all = store.read("marvel-sanctum-stats", {});
        all[key] = (Number(all[key]) || 0) + amount;
        store.write("marvel-sanctum-stats", all);
        checkBadges();
    }
    function bestStat(key, value) {
        const all = store.read("marvel-sanctum-stats", {});
        if (value > (Number(all[key]) || 0)) {
            all[key] = value;
            store.write("marvel-sanctum-stats", all);
            checkBadges();
        }
    }
    // A list of things seen or done once (rooms visited, events seen, spells tried...).
    function trackSet(key, value) {
        const list = store.read(key, []);
        if (list.indexOf(value) === -1) {
            list.push(value);
            store.write(key, list);
            checkBadges();
            return true;
        }
        return false;
    }
    // The journal: each first is written down once, with the day it happened.
    function journal(key, text) {
        const log = store.read("marvel-sanctum-journal", []);
        if (log.some(function (row) { return row.k === key; })) {
            return;
        }
        log.push({ k: key, t: Date.now(), x: text });
        store.write("marvel-sanctum-journal", log);
    }
    function booksRead() {
        return Math.min(store.read("marvel-sanctum-books", []).length, bookTotal());
    }
    function bookTotal() {
        return SHELVES.reduce(function (sum, row) { return sum + row[1].filter(Boolean).length; }, 0);
    }
    const BADGES = [
        { id: "scholar", name: "Scholar of the Sanctum", text: "Read every book in the Library.", glyph: "✦", progress: function () { return [booksRead(), bookTotal()]; } },
        { id: "traveller", name: "Time Traveller", text: "See every moment in the Chronicle.", glyph: "⌛", progress: function () { return [store.read("marvel-sanctum-seen", []).length, CHRONICLE.length]; } },
        { id: "keeper", name: "Eye Keeper", text: "Find all five runes of the Vishanti.", glyph: "◉", progress: function () { return [store.read("marvel-runes", []).length, 5]; } },
        { id: "ace", name: "Quiz Ace", text: "Answer all 8 questions of the Trial of Knowledge correctly.", glyph: "✧", progress: function () { return [stat("quiz"), 8]; } },
        { id: "caster", name: "Spellcaster", text: "Cast 50 spells.", glyph: "☄", progress: function () { return [stat("spells"), 50]; } },
        { id: "artist", name: "Mirror Artist", text: "Save 3 pictures from the Mirror Dimension.", glyph: "❂", progress: function () { return [stat("pictures"), 3]; } },
        { id: "supreme", name: "Sorcerer Supreme", text: "Break the Time Stone loop at the Sorcerer level or above.", glyph: "★", progress: function () { return [state.supreme ? 1 : 0, 1]; } },
        { id: "perfect", name: "Perfect Loop", text: "Break the Sorcerer Supreme loop with three stars.", glyph: "✪", progress: function () { return [stat("stars_supreme") >= 3 ? 1 : 0, 1]; } },
        { id: "master", name: "Master of Time", text: "Break the loop at every level.", glyph: "♾", secret: true, progress: function () { return [["initiate", "sorcerer", "supreme"].filter(function (k) { return stat("wins_" + k) > 0; }).length, 3]; } },
        { id: "prisoner", name: "Dormammu's Prisoner", text: "Fall in the loop 25 times.", glyph: "☠", secret: true, progress: function () { return [stat("deaths"), 25]; } },
        { id: "regular", name: "Regular at the Sanctum", text: "Visit the Sanctum on three different days.", glyph: "☾", secret: true, progress: function () { return [store.read("marvel-sanctum-days", []).length, 3]; } },
        { id: "bearer", name: "Relic Bearer", text: "Wake all three relics.", glyph: "❖", secret: true, progress: function () { return [store.read("marvel-sanctum-relics", []).length, 3]; } }
    ];
    let checking = false;
    function checkBadges() {
        if (checking) {
            return;
        }
        checking = true;
        const got = store.read("marvel-sanctum-badges", {});
        let changed = false;
        BADGES.forEach(function (badge) {
            if (!got[badge.id]) {
                const p = badge.progress();
                if (p[0] >= p[1]) {
                    got[badge.id] = Date.now();
                    changed = true;
                    say("Badge earned: " + badge.name, true);
                    journal("badge-" + badge.id, "Earned the badge “" + badge.name + "”");
                }
            }
        });
        if (changed) {
            store.write("marvel-sanctum-badges", got);
        }
        checking = false;
    }
    function runes() {
        return store.read("marvel-runes", []);
    }
    function say(text, big) {
        if (window.Toast) {
            window.Toast.show(text, { big: Boolean(big) });
        }
    }
    function shuffle(list) {
        const copy = list.slice();
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = copy[i];
            copy[i] = copy[j];
            copy[j] = t;
        }
        return copy;
    }

    // ---------- The quiz: the correct answer is always listed first here, and shuffled when asked ----------
    const QUESTIONS = [
        ["In the 2016 film, which object does Strange first rewind with the Eye of Agamotto?", ["A bitten apple", "A teacup", "A broken watch", "A cracked mirror"]],
        ["What does Strange say to Dormammu, again and again?", ["Dormammu, I've come to bargain.", "Dormammu, your time is up.", "Dormammu, I will not yield.", "Dormammu, the Vishanti command you."]],
        ["Where in the world is Kamar-Taj?", ["Kathmandu, Nepal", "Hong Kong", "Lhasa, Tibet", "Varanasi, India"]],
        ["In Avengers: Infinity War, how many futures does Strange look through?", ["14,000,605", "14,605", "1,400,605", "14,000,065"]],
        ["After the credits of Doctor Strange (2016), whose magic does Mordo take?", ["Jonathan Pangborn's", "Daniel Drumm's", "Christine Palmer's", "Jericho Drumm's"]],
        ["In Multiverse of Madness, which book does Wanda use to hunt for America Chavez?", ["The Darkhold", "The Book of the Vishanti", "The Book of Cagliostro", "The Necronomicon"]],
        ["Which Earth is the Illuminati's home in Multiverse of Madness?", ["Earth-838", "Earth-616", "Earth-199999", "Earth-1218"]],
        ["In Spider-Man: No Way Home, what is Strange's spell meant to do?", ["Make everyone forget Peter Parker is Spider-Man", "Erase Peter's memory of the Avengers", "Send Spider-Man to the Mirror Dimension", "Bring back the Time Stone"]],
        ["Who co-created Doctor Strange with Stan Lee?", ["Steve Ditko", "Jack Kirby", "John Romita Sr.", "Gene Colan"]],
        ["What is Doctor Strange's full name in the comics?", ["Stephen Vincent Strange", "Stephen Victor Strange", "Stephen Vincent Strand", "Steven Vincent Strange"]],
        ["Who is Dormammu's niece, and Strange's love in the comics?", ["Clea", "Umar", "Topaz", "Satana"]],
        ["Which of these is one of the three Vishanti?", ["Oshtur", "Cyttorak", "Ikonn", "Satannish"]],
        ["Which hero was NOT among the founding Defenders?", ["Thor", "The Hulk", "Namor", "Doctor Strange"]],
        ["Which 2015 storyline sees magic itself attacked by the Empirikul?", ["The Last Days of Magic", "The Oath", "The Flight of Bones", "Triumph and Torment"]],
        ["In which MCU film do Thor and Loki visit Strange at the Sanctum Sanctorum?", ["Thor: Ragnarok", "Thor: The Dark World", "Avengers: Infinity War", "Thor: Love and Thunder"]],
        ["In the 2016 film, how does the Ancient One cheat death?", ["With power drawn from the Dark Dimension", "With the Time Stone", "With a deal with Dormammu's niece", "With the Cloak of Levitation"]],
        ["At which hospital does Strange work before his accident in the 2016 film?", ["Metro-General Hospital", "Mount Sinai", "Bellevue", "New York Presbyterian"]],
        ["In which issue did Doctor Strange first appear?", ["Strange Tales #110", "Strange Tales #115", "Strange Tales #126", "Doctor Strange #169"]],
        ["Which two writers shared an apartment at 177A Bleecker Street in the 1960s?", ["Roy Thomas and Gary Friedrich", "Stan Lee and Steve Ditko", "Steve Englehart and Marv Wolfman", "Jack Kirby and John Romita Sr."]],
        ["In which issue does Baron Mordo first appear?", ["Strange Tales #111", "Strange Tales #110", "Strange Tales #115", "Strange Tales #126"]],
        ["Which creative team launched the 2015 Doctor Strange series?", ["Jason Aaron and Chris Bachalo", "Brian K. Vaughan and Marcos Martin", "Steve Englehart and Frank Brunner", "Roger Stern and Mike Mignola"]],
        ["Who played Doctor Strange in the failed 1978 TV pilot?", ["Peter Hooten", "Richard Hatch", "Lou Ferrigno", "Lee Majors"]],
        ["Who directed Doctor Strange in the Multiverse of Madness?", ["Sam Raimi", "Scott Derrickson", "Jon Watts", "Taika Waititi"]],
        ["Which Sanctum do Kaecilius's zealots destroy first in the 2016 film?", ["London", "Hong Kong", "New York", "Kathmandu"]],
        ["Where did principal photography for Doctor Strange (2016) begin?", ["Nepal", "Hong Kong", "New York City", "London"]],
        ["Which graphic novel pairs Doctor Strange with Doctor Doom?", ["Triumph and Torment", "The Oath", "The Last Days of Magic", "The Search for Eternity"]]
    ];
    const ASKED = 8;
    const NEEDED = 7;

    // ---------- Trial of Devotion ----------
    const FILMS = [
        ["doctor-strange", "Doctor Strange"], ["ragnarok", "Thor: Ragnarok"], ["infinity-war", "Avengers: Infinity War"],
        ["endgame", "Avengers: Endgame"], ["no-way-home", "Spider-Man: No Way Home"], ["multiverse-of-madness", "Doctor Strange in the Multiverse of Madness"]
    ];
    const CIRCLE = [["mordo", "Mordo"], ["dormammu", "Dormammu"], ["kaecilius", "Kaecilius"], ["america-chavez", "America Chavez"], ["scarlet-witch", "Scarlet Witch"]];

    function devotion() {
        const films = FILMS.filter(function (row) { return store.done.has("movies:" + row[0]); }).length;
        const strange = store.favorites.has("characters:doctor-strange");
        const wong = store.favorites.has("characters:wong");
        const circle = CIRCLE.filter(function (row) { return store.favorites.has("characters:" + row[0]); }).length;
        return {
            films: films, strange: strange, wong: wong, circle: circle,
            done: films === FILMS.length && strange && wong && circle >= 2
        };
    }

    // ---------- Trial of the Eye ----------
    const RUNE_HINTS = [
        ["kamar-taj", "Where a surgeon first learned that time can be bent."],
        ["mirror", "Where grief cracked the multiverse."],
        ["spell", "Where a spell was spoiled by a friendly neighbourhood interruption."],
        ["sanctum", "Where a god came asking after his father."],
        ["sorcerer", "On the sorcerer's own page, near the address he never leaves."]
    ];

    // ---------- The page ----------
    function arc(radius, from, to) {
        const point = function (deg) {
            const rad = (deg - 90) * Math.PI / 180;
            return (200 + radius * Math.cos(rad)).toFixed(1) + " " + (200 + radius * Math.sin(rad)).toFixed(1);
        };
        return "M" + point(from) + " A" + radius + " " + radius + " 0 0 1 " + point(to);
    }

    // The portal: rings of runes that turn, and three arcs that light up as the trials are passed.
    function portal(lit, mini) {
        let marks = "";
        for (let i = 0; i < 24; i += 1) {
            const shape = ["M0 -158v10", "M0 -158v6M-4 -152h8", "M0 -158l4 10M0 -158l-4 10", "M-3 -158h6v8h-6z"][(i * 7) % 4];
            marks += '<path d="' + shape + '" transform="rotate(' + i * 15 + ' 0 0)"/>';
        }
        const arcs = [0, 1, 2].map(function (i) {
            return '<path class="sx-arc' + (lit[i] ? " is-lit" : "") + '" d="' + arc(128, i * 120 + 8, i * 120 + 112) + '"/>';
        }).join("");
        return el("div", { className: "sx-portal" + (mini ? " is-mini" : ""), "aria-hidden": "true", innerHTML:
            '<svg viewBox="0 0 400 400" fill="none" stroke="currentColor">' +
            '<defs><radialGradient id="sxg' + (mini ? "m" : "") + '"><stop offset="0" stop-color="currentColor" stop-opacity=".55"/><stop offset=".6" stop-color="currentColor" stop-opacity=".12"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>' +
            '<circle cx="200" cy="200" r="120" fill="url(#sxg' + (mini ? "m" : "") + ')" stroke="none" class="sx-glow"/>' +
            '<g class="sx-r1"><circle cx="200" cy="200" r="190" stroke-width="2"/><circle cx="200" cy="200" r="182" stroke-dasharray="2 6" stroke-width="1.4"/></g>' +
            '<g class="sx-r2" transform="translate(200 200)" stroke-width="1.8">' + marks + '<circle r="164" stroke-width="1"/><circle r="146" stroke-width="1.4"/></g>' +
            '<g stroke-width="7" stroke-linecap="round">' + arcs + "</g></svg>" });
    }

    // Slow embers drifting up behind the page.
    function embers() {
        if (document.querySelector(".sx-embers")) {
            return;
        }
        const box = el("div", { className: "sx-embers", "aria-hidden": "true" });
        for (let i = 0; i < 26; i += 1) {
            const spark = el("span", {});
            spark.style.cssText = "left:" + Math.round(Math.random() * 100) + "%;--s:" + (2 + Math.random() * 4).toFixed(1) + "px;--d:" + (9 + Math.random() * 12).toFixed(1) + "s;--t:-" + (Math.random() * 20).toFixed(1) + "s;--x:" + Math.round(Math.random() * 120 - 60) + "px";
            box.append(spark);
        }
        document.body.prepend(box);
    }

    // A faint trail of sparks follows the pointer, like a spell being cast.
    function sparkTrail() {
        if (window.__sxTrail || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover)").matches) {
            return;
        }
        window.__sxTrail = true;
        let last = 0;
        document.addEventListener("pointermove", function (event) {
            const now = performance.now();
            if (now - last < 45 || event.pointerType === "touch") {
                return;
            }
            last = now;
            const spark = el("span", { className: "sx-trail" });
            spark.style.left = event.clientX + "px";
            spark.style.top = event.clientY + "px";
            spark.style.setProperty("--dx", Math.round(Math.random() * 30 - 15) + "px");
            document.body.append(spark);
            setTimeout(function () { spark.remove(); }, 900);
        }, { passive: true });
    }

    // The portal leans gently toward the pointer.
    function tiltPortal(view) {
        const stage = view.querySelector(".sx-stage");
        if (!stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }
        document.addEventListener("pointermove", function (event) {
            if (!stage.isConnected) {
                return;
            }
            const box = stage.getBoundingClientRect();
            const x = (event.clientX - (box.left + box.width / 2)) / window.innerWidth;
            const y = (event.clientY - (box.top + box.height / 2)) / window.innerHeight;
            stage.style.transform = "perspective(900px) rotateY(" + (x * 14).toFixed(2) + "deg) rotateX(" + (-y * 14).toFixed(2) + "deg)";
        }, { passive: true });
    }

    function show(view) {
        embers();
        sparkTrail();
        root.replaceChildren(el("div", { className: "sx-wrap" }, view));
        tiltPortal(view);
    }

    function icon(name) {
        const paths = {
            book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5z"/><path d="M12 6.5v12"/>',
            ring: '<circle cx="12" cy="13" r="6"/><path d="M9 4h6l1.5 3h-9z"/>',
            mirror: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',
            eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
            spell: '<path d="M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
            record: '<path d="M7 3h10v6a5 5 0 0 1-10 0z"/><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8M10 18h4"/>',
            people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c3 .2 5 2.2 5 5.2"/>',
            clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'
        };
        return el("span", { className: "sx-icon", "aria-hidden": "true", innerHTML: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + "</svg>" });
    }

    // ----- The gate -----
    function trial(numeral, title, text, done) {
        const status = el("span", { className: "sx-pill", textContent: done ? "Passed" : "Sealed" });
        const box = el("section", { className: "sx-trial" + (done ? " is-done" : "") },
            el("div", { className: "sx-trial-head" },
                el("span", { className: "sx-numeral", textContent: numeral }),
                el("h2", { textContent: title })),
            el("p", { className: "sx-trial-text", textContent: text }));
        box.status = status;
        return box;
    }

    function gate() {
        const dev = devotion();
        const have = runes();
        const eyeDone = have.length >= RUNE_HINTS.length;
        if (dev.done) {
            journal("devotion", "Passed the Trial of Devotion");
        }
        if (eyeDone) {
            journal("eye", "Gathered all five runes of the Vishanti");
        }
        const passed = [state.quiz, dev.done, eyeDone];
        const count = passed.filter(Boolean).length;
        const ready = count === 3;

        const centre = el("div", { className: "sx-portal-centre" });
        if (ready) {
            const open = el("button", { type: "button", className: "sx-button sx-big", textContent: "Open the portal" });
            open.addEventListener("click", function () {
                state.opened = true;
                saveState();
                journal("portal", "Opened the portal to the inner Sanctum");
                view.classList.add("is-opening");
                say("The portal opens.", true);
                setTimeout(inner, 1500);
            });
            centre.append(open);
        } else {
            centre.append(el("b", { textContent: String(count) }), el("span", { textContent: "of 3 trials passed" }));
        }
        const view = el("div", { className: "sx-gate" },
            el("div", { className: "sx-photo", "aria-hidden": "true", style: "background-image:url('assets/images/sanctum/sanctum-sanctorum.webp')" }),
            el("img", { className: "sx-logo", src: "assets/images/sanctum/doctor-strange-emblem.webp", width: 1024, height: 1024, alt: "The symbol of Doctor Strange" }),
            el("p", { className: "sx-kicker", textContent: "177A Bleecker Street" }),
            el("h1", { textContent: DOOM ? "The Sanctum of Doom" : "The Sanctum Sanctorum" }),
            el("p", { className: "sx-lead", textContent: DOOM
                ? "Doom has taken the Sanctum for the length of his event. He lets only true fans pass."
                : "The door opened for you. The Sanctum asks one thing of those who would go further: prove you are a true fan." }),
            el("div", { className: "sx-stage" }, portal(passed, false), centre));

        const trials = el("div", { className: "sx-trials" });

        // I. Knowledge
        const knowledge = trial("I", "Trial of Knowledge", "Eight questions about the films and the comics. Seven right answers, no hints, and no answers shown until the end.", state.quiz);
        if (!state.quiz) {
            const begin = el("button", { type: "button", className: "sx-button", textContent: "Begin the trial" });
            begin.addEventListener("click", startQuiz);
            knowledge.append(begin);
        } else {
            knowledge.append(el("p", { className: "sx-done-note", textContent: "The wards recognise your knowledge." }));
        }
        knowledge.append(knowledge.status);

        // II. Devotion
        const checks = [
            [dev.films === FILMS.length, dev.films + " of " + FILMS.length + " of his films watched"],
            [dev.strange, "Doctor Strange saved as a favorite"],
            [dev.wong, "Wong saved as a favorite"],
            [dev.circle >= 2, "Two of his circle saved (" + Math.min(dev.circle, 2) + " of 2)"]
        ];
        const devotionBox = trial("II", "Trial of Devotion", "A fan shows it in what they watch and what they keep.", dev.done);
        devotionBox.append(
            el("ul", { className: "sx-checks" }, ...checks.map(function (row) {
                return el("li", { className: row[0] ? "is-ok" : "" }, el("span", { "aria-hidden": "true", textContent: row[0] ? "✦" : "◌" }), document.createTextNode(row[1]));
            })),
            el("p", { className: "sx-small", textContent: "Films: Doctor Strange, Ragnarok, Infinity War, Endgame, No Way Home, Multiverse of Madness. Circle: Mordo, Dormammu, Kaecilius, America Chavez or Scarlet Witch." }),
            devotionBox.status);

        // III. The Eye
        const eye = trial("III", "Trial of the Eye", "Five runes of the Vishanti hide in places that mean something to Strange. They glow only for those who come close.", eyeDone);
        eye.append(
            el("ul", { className: "sx-runes" }, ...RUNE_HINTS.map(function (row) {
                const got = have.indexOf(row[0]) !== -1;
                return el("li", { className: got ? "is-ok" : "" },
                    el("span", { className: "sx-rune", "aria-hidden": "true", textContent: got ? "✦" : "◌" }),
                    document.createTextNode(got ? "Found" : row[1]));
            })),
            eye.status);

        trials.append(knowledge, devotionBox, eye);
        view.append(trials);
        if (DOOM) {
            view.append(plaque());
        }
        show(view);
    }

    // Doomsday only: whose house this is for now.
    function plaque() {
        return DOOM ? el("p", { className: "sx-plaque", textContent: "Property of Victor von Doom · Doom is watching" }) : null;
    }

    // ----- The quiz -----
    function startQuiz() {
        const picked = shuffle(QUESTIONS).slice(0, ASKED).map(function (row) {
            return { q: row[0], correct: row[1][0], options: shuffle(row[1]) };
        });
        let index = 0;
        let right = 0;
        const view = el("div", { className: "sx-gate sx-quiz" });
        const status = el("p", { className: "sx-kicker" });
        const title = el("h2", { className: "sx-question" });
        const answers = el("div", { className: "sx-answers" });
        status.setAttribute("aria-live", "polite");
        view.append(status, title, answers);

        function ask() {
            const item = picked[index];
            status.textContent = "Trial of Knowledge · question " + (index + 1) + " of " + ASKED;
            title.textContent = item.q;
            answers.replaceChildren(...item.options.map(function (text) {
                const button = el("button", { type: "button", className: "sx-option", textContent: text });
                button.addEventListener("click", function () {
                    if (text === item.correct) {
                        right += 1;
                    }
                    index += 1;
                    if (index < ASKED) {
                        ask();
                    } else {
                        finish();
                    }
                });
                return button;
            }));
        }

        function finish() {
            const passed = right >= NEEDED;
            bestStat("quiz", right);
            if (passed) {
                state.quiz = true;
                saveState();
                journal("quiz", "Passed the Trial of Knowledge (" + right + " of " + ASKED + ")");
            }
            status.textContent = "Trial of Knowledge";
            title.textContent = passed ? "The wards hold. You know him well." : "The wards do not answer.";
            const next = el("button", { type: "button", className: "sx-button", textContent: passed ? "Return to the gate" : "Try again" });
            next.addEventListener("click", passed ? gate : startQuiz);
            const back = el("button", { type: "button", className: "sx-button sx-ghost", textContent: "Back to the gate" });
            back.addEventListener("click", gate);
            answers.replaceChildren(
                el("p", { className: "sx-lead", textContent: "You answered " + right + " of " + ASKED + " correctly. " + (passed ? "" : "Seven are needed. The questions change each time.") }),
                next, passed ? null : back);
            if (passed) {
                say("Trial of Knowledge passed.", true);
            }
        }

        ask();
        show(view);
    }

    // ----- Inside -----
    function flame() {
        return el("span", { className: "sx-candle", "aria-hidden": "true" }, el("i", {}), el("b", {}));
    }

    function inner() {
        const view = el("div", { className: "sx-inner" },
            el("div", { className: "sx-hall" },
                flame(),
                el("div", { className: "sx-window" },
                    el("div", { className: "sx-mini" },
                        portal([true, true, true], true),
                        el("img", { className: "sx-mini-logo", src: "assets/images/sanctum/doctor-strange-emblem.webp", width: 1024, height: 1024, alt: "" }))),
                flame(),
                el("div", { className: "sx-hall-title" },
                    el("p", { className: "sx-kicker", textContent: "177A Bleecker Street" }),
                    el("h1", { textContent: DOOM ? "Inside Doom's Sanctum" : "Inside the Sanctum" }))));
        const tabs = el("div", { className: "sx-tabs", role: "tablist" });
        const room = el("div", { className: "sx-room" });
        const corners = [1, 2, 3, 4].map(function (n) {
            return el("span", { className: "sx-corner c" + n, "aria-hidden": "true", innerHTML: '<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 56V18C4 10 10 4 18 4h38"/><path d="M12 56V24c0-6 6-12 12-12h32" opacity=".5"/><circle cx="18" cy="18" r="3.5" fill="currentColor"/><path d="M26 26c6 0 8-6 14-6M26 26c0 6-6 8-6 14" opacity=".8"/></svg>' });
        });
        const rooms = [
            ["Library", "book", library], ["The Circle", "people", circle], ["Chronicle", "clock", chronicle], ["Relics", "ring", relics],
            ["Spells", "spell", spells], ["Mirror", "mirror", mirror], ["Time Stone", "eye", timeStone], ["Record", "record", record]
        ];
        const buttons = rooms.map(function (row, i) {
            const button = el("button", { type: "button", className: "sx-tab", role: "tab" }, icon(row[1]), document.createTextNode(row[0]));
            button.addEventListener("click", function () { open(i); });
            return button;
        });
        tabs.append(...buttons);
        view.append(tabs, room);
        if (DOOM) {
            view.append(plaque());
        }

        let stopRoom = null;
        function open(i) {
            if (stopRoom) {
                stopRoom();
                stopRoom = null;
            }
            buttons.forEach(function (b, k) { b.setAttribute("aria-selected", String(k === i)); });
            trackSet("marvel-sanctum-rooms", rooms[i][0]);
            room.replaceChildren(...corners);
            room.classList.remove("is-entering");
            void room.offsetWidth;
            room.classList.add("is-entering");
            const made = rooms[i][2](room);
            stopRoom = typeof made === "function" ? made : null;
        }
        goRoom = open;
        show(view);
        open(0);
    }

    // The library: three shelves of real history. Every fact here was checked against several sources.
    const SHELVES = [
        ["The Early Years", [
            ["Strange Tales #110", "July 1963. Steve Ditko and Stan Lee introduce Doctor Stephen Strange as a back-up feature. Lee admitted the idea came mostly from Ditko. Strange is a proud surgeon whose hands are ruined in a car crash, and he searches the world for a cure.", "assets/images/sanctum/books/strange-tales-110.jpg"],
            ["Strange Tales #115", "December 1963. Strange's eight-page origin story is told in full: how the surgeon found the Ancient One and chose to become his student.", "assets/images/sanctum/books/strange-tales-115.jpg"],
            ["177A Bleecker Street", "The Sanctum's address came from real life. Roy Thomas and Gary Friedrich shared an apartment at 177A Bleecker Street in the 1960s, and the address found its way into the comics. The Sanctum is a three-story townhouse in Greenwich Village.", "assets/images/sanctum/books/sanctum-facade.webp"],
            ["The Search for Eternity", "Lee and Ditko's run reached one of Marvel's first multi-issue storylines, The Search for Eternity. Ditko left Marvel in 1966, and the feature carried on with other artists.", "assets/images/sanctum/books/strange-tales-146.jpg"],
            ["Doctor Strange #169", "June 1968. The feature gets its own title, continuing the numbering from Strange Tales.", "assets/images/sanctum/books/doctor-strange-169.webp"]
        ]],
        ["Great Stories", [
            ["Marvel Feature #1", "December 1971. Doctor Strange, Namor and the Hulk team up against the techno-wizard Yandroth. Marvel called them a non-team. The Silver Surfer joined soon after.", "assets/images/sanctum/books/marvel-feature-1.webp"],
            ["Englehart and Brunner", "In the 1970s, writer Steve Englehart and artist Frank Brunner gave Strange his most imaginative run: the strange, cosmic one fans remember. Englehart's run ended with issue #18.", "assets/images/sanctum/books/doctor-strange-1-1974.jpg"],
            ["Triumph and Torment", "A 1989 graphic novel that pairs Strange with Doctor Doom. It treats magic as dangerous and costly, and is as good a Doom story as a Strange one.", "assets/images/sanctum/books/triumph-and-torment.webp"],
            ["The Oath", "A miniseries from the mid-2000s about Strange's medical background and his bond with Wong. Many fans call it the best place to start with the modern Strange.", "assets/images/sanctum/books/the-oath.jpg"],
            ["The Last Days of Magic", "From the 2015 relaunch by Jason Aaron and Chris Bachalo. The Empirikul attack magic itself, and Strange is stripped of almost every spell and relic, forced to rebuild from scratch.", "assets/images/sanctum/books/last-days-of-magic.jpg"]
        ]],
        ["Lore and Screen", [
            ["The Book of the Vishanti", "The greatest book of white magic, kept by the Sorcerer Supreme. It is named for the Vishanti: Agamotto, Oshtur and Hoggoth, the three benevolent powers Strange calls on.", "assets/images/sanctum/books/book-of-the-vishanti.jpg"],
            ["The Darkhold", "The Book of the Damned. Whoever reads it is changed by it. In Multiverse of Madness, it is the book Wanda Maximoff uses to hunt for America Chavez.", "assets/images/sanctum/darkhold.webp"],
            ["The Dark Dimension", "Dormammu's realm, where time does not pass. Strange beat him in the 2016 film without a fight: he looped time with the Eye of Agamotto and kept dying until Dormammu bargained.", "assets/images/sanctum/books/dark-dimension.webp"],
            ["Infinity War Journal", "Strange looks through 14,000,605 futures and sees exactly one where Thanos loses. When the time comes, he gives up the Time Stone to save Tony Stark.", "assets/images/sanctum/books/infinity-war-strange.jpg"],
            ["Multiverse Notes", "In Multiverse of Madness, the Illuminati of Earth-838 includes Mordo, Captain Carter, Black Bolt, Captain Marvel, Reed Richards and Charles Xavier. The main comics universe is called Earth-616.", "assets/images/sanctum/books/multiverse-illuminati.png"],
            ["Before the MCU", "Strange's first screen outing was a failed 1978 TV pilot starring Peter Hooten, with no series following. A direct-to-video animated film, Doctor Strange: The Sorcerer Supreme, came in 2007. The 2016 film began shooting in Nepal.", "assets/images/sanctum/books/before-the-mcu-1978.jpg"],
            DOOM ? ["Doom and Strange", "Victor von Doom studied magic as well as science, and in the comics he and Strange have been both rivals and, when the stakes were high enough, allies. Doom does not give out compliments. Take this one as a warning.", "assets/images/sanctum/books/doom-and-strange.png"] : null
        ]]
    ];
    function library(body) {
        const readKey = "marvel-sanctum-books";
        const read = store.read(readKey, []);
        const all = [];
        SHELVES.forEach(function (row) { row[1].filter(Boolean).forEach(function (book) { all.push(book); }); });
        let current = -1;
        let busy = false;
        let alive = true;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const search = el("input", { type: "search", className: "sx-search", placeholder: "Search the library…" });
        search.setAttribute("aria-label", "Search the library");
        const progress = el("p", { className: "sx-progress" });
        const buttons = [];

        // The book opens in a pop-up, as an open spread: the picture on the left, the story on the right.
        const spread = el("div", { className: "sx-tome sx-tome-pop" });
        const pop = el("dialog", { className: "sx-book-pop" }, spread);
        pop.addEventListener("click", function (event) {
            if (event.target === pop) {
                closeBook();
            }
        });
        // Escape closes the book the same way the Close button does.
        pop.addEventListener("cancel", function (event) {
            event.preventDefault();
            closeBook();
        });
        pop.addEventListener("close", function () {
            current = -1;
            busy = false;
            pop.classList.remove("is-flying", "is-plain");
            spread.style.visibility = "";
            spread.style.clipPath = "";
            buttons.forEach(function (button) { button.classList.remove("is-away"); });
        });

        function wait(ms) {
            return new Promise(function (resolve) { setTimeout(resolve, ms); });
        }
        function twoPage() {
            return getComputedStyle(spread).gridTemplateColumns.split(" ").length > 1;
        }
        function box(node) {
            const r = node.getBoundingClientRect();
            return { left: r.left, top: r.top, width: r.width, height: r.height };
        }
        function px(r) {
            return { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" };
        }
        // Where the closed book rests while it opens: the right page of the spread (the whole spread on narrow screens).
        function resting() {
            const r = box(spread);
            return twoPage() ? { left: r.left + r.width / 2, top: r.top, width: r.width / 2, height: r.height } : r;
        }
        // The book that travels: a spine first, then a cover with a hinge that swings open.
        function makeFlyer(index, place) {
            const book = all[index];
            const root = el("div", { className: "sx-flyer", style: "--i:" + index });
            const front = el("div", { className: "sx-fly-front" },
                el("img", { src: "assets/images/sanctum/doctor-strange-emblem.webp", alt: "", width: 120, height: 120 }),
                el("h4", { textContent: book[0] }),
                el("small", { textContent: "No. " + (index + 1) }));
            const back = el("div", { className: "sx-fly-back" });
            const hinge = el("div", { className: "sx-fly-hinge" }, front, back);
            const spine = el("div", { className: "sx-fly-spine sx-spine" }, el("span", { textContent: book[0] }));
            root.append(hinge, spine);
            Object.assign(root.style, px(place));
            pop.append(root);
            return { root: root, hinge: hinge, spine: spine };
        }

        function paintProgress() {
            progress.replaceChildren(el("span", { textContent: "Books read: " + read.length + " of " + all.length }));
            if (read.length === all.length) {
                progress.append(el("b", { textContent: "Scholar of the Sanctum" }));
            }
        }
        function renderSpread(index) {
            const book = all[index];
            const prev = el("button", { type: "button", className: "sx-turn", textContent: "← Previous", "aria-label": "Previous book" });
            const next = el("button", { type: "button", className: "sx-turn", textContent: "Next →", "aria-label": "Next book" });
            const shut = el("button", { type: "button", className: "sx-turn sx-turn-close", textContent: "Close" });
            prev.addEventListener("click", function () { openBook((index + all.length - 1) % all.length); });
            next.addEventListener("click", function () { openBook((index + 1) % all.length); });
            shut.addEventListener("click", function () { closeBook(); });
            const left = el("div", { className: "sx-page sx-page-left" },
                book[2] ? el("img", { className: "sx-lore-img", src: book[2], alt: book[0] + ", as seen on screen" })
                    : el("span", { className: "sx-drop", "aria-hidden": "true", textContent: /[A-Za-z]/.test(book[0].charAt(0)) ? book[0].charAt(0) : "✦" }),
                el("small", { textContent: "No. " + (index + 1) }));
            const right = el("div", { className: "sx-page sx-page-right" },
                el("h3", { textContent: book[0] }),
                el("p", { textContent: book[1] }),
                el("div", { className: "sx-turns" }, prev, next, shut));
            spread.replaceChildren(left, right);
            spread.classList.remove("is-open");
            void spread.offsetWidth;
            spread.classList.add("is-open");
            pop.setAttribute("aria-label", book[0]);
        }
        function markRead(index) {
            const book = all[index];
            if (read.indexOf(book[0]) === -1) {
                read.push(book[0]);
                store.write(readKey, read);
                paintProgress();
                journal("book-first", "Took the first book down from the shelf");
                if (read.length === all.length) {
                    say("Every book read. Scholar of the Sanctum.", true);
                    journal("books-all", "Read every book in the Library");
                }
                checkBadges();
            }
            buttons.forEach(function (button, n) { button.classList.toggle("is-read", read.indexOf(all[n][0]) !== -1); });
        }
        async function openBook(index) {
            if (busy || !alive) {
                return;
            }
            // Already open: Previous and Next just turn to the neighbouring book.
            if (pop.open) {
                buttons[current] && buttons[current].classList.remove("is-away");
                current = index;
                buttons[index].classList.add("is-away");
                markRead(index);
                renderSpread(index);
                return;
            }
            busy = true;
            current = index;
            markRead(index);
            renderSpread(index);
            const button = buttons[index];
            if (reduce) {
                pop.classList.add("is-plain");
                button.classList.add("is-away");
                pop.showModal();
                busy = false;
                return;
            }
            button.scrollIntoView({ block: "center", behavior: "smooth" });
            await wait(450);
            if (!alive) {
                return;
            }
            const start = box(button.querySelector(".sx-spine"));
            pop.classList.add("is-flying");
            spread.style.visibility = "hidden";
            pop.showModal();
            button.classList.add("is-away");
            const two = twoPage();
            const place = resting();
            const f = makeFlyer(index, start);
            // 1. Off the shelf, turning from its spine to its cover, and across to the table.
            await Promise.all([
                f.root.animate([
                    Object.assign(px(start), { transform: "perspective(900px) rotateY(-78deg)" }),
                    Object.assign(px(place), { transform: "perspective(900px) rotateY(0deg)" })
                ], { duration: 750, easing: "cubic-bezier(.25,.75,.2,1)", fill: "forwards" }).finished,
                f.spine.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 750, fill: "forwards" }).finished
            ]);
            await wait(150);
            if (!alive) {
                return;
            }
            // 2. The cover swings open by itself and the pages appear.
            spread.style.visibility = "visible";
            if (two) {
                spread.animate([{ clipPath: "inset(0 0 0 50%)" }, { clipPath: "inset(0 0 0 50%)", offset: 0.55 }, { clipPath: "inset(0 0 0 0)" }], { duration: 900 });
            }
            f.root.animate([{ opacity: 1 }, { opacity: 1, offset: two ? 0.93 : 0.8 }, { opacity: 0 }], { duration: 900, fill: "forwards" });
            await f.hinge.animate(two
                ? [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }]
                : [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-110deg)" }],
            { duration: 900, easing: "ease-in-out", fill: "forwards" }).finished;
            f.root.remove();
            busy = false;
        }
        // Closing is the same journey backwards: the cover shuts, the book flies home and slides into its slot.
        async function closeBook() {
            if (busy || !pop.open || current === -1) {
                return;
            }
            busy = true;
            const index = current;
            const button = buttons[index];
            if (reduce || !alive) {
                pop.close();
                return;
            }
            const two = twoPage();
            const place = resting();
            const f = makeFlyer(index, place);
            f.spine.style.opacity = "0";
            if (two) {
                spread.style.clipPath = "inset(0 0 0 50%)";
            }
            f.root.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1 }], { duration: 800, fill: "forwards" });
            await f.hinge.animate(two
                ? [{ transform: "rotateY(-180deg)" }, { transform: "rotateY(0deg)" }]
                : [{ transform: "rotateY(-110deg)" }, { transform: "rotateY(0deg)" }],
            { duration: 800, easing: "ease-in-out", fill: "forwards" }).finished;
            spread.style.visibility = "hidden";
            if (!alive) {
                return;
            }
            button.scrollIntoView({ block: "center", behavior: "smooth" });
            await wait(450);
            const home = box(button.querySelector(".sx-spine"));
            await Promise.all([
                f.root.animate([
                    Object.assign(px(place), { transform: "perspective(900px) rotateY(0deg)" }),
                    Object.assign(px(home), { transform: "perspective(900px) rotateY(-78deg)" })
                ], { duration: 700, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" }).finished,
                f.spine.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: 700, fill: "forwards" }).finished
            ]);
            f.root.remove();
            pop.close();
        }

        let count = 0;
        const shelves = SHELVES.map(function (row) {
            const shelf = el("div", { className: "sx-shelf" });
            row[1].filter(Boolean).forEach(function (book) {
                const i = count;
                count += 1;
                const button = el("button", { type: "button", className: "sx-book" + (read.indexOf(book[0]) !== -1 ? " is-read" : ""), style: "--i:" + i + ";--h:" + (128 + (i * 37) % 46) + "px" });
                button.dataset.search = (book[0] + " " + book[1]).toLowerCase();
                button.append(el("span", { className: "sx-spine" }, el("span", { textContent: book[0] })));
                button.addEventListener("click", function () { openBook(i); });
                buttons.push(button);
                shelf.append(button);
            });
            return el("div", { className: "sx-shelf-block" }, el("h3", { className: "sx-shelf-name", textContent: row[0] }), shelf);
        });
        search.addEventListener("input", function () {
            const q = search.value.trim().toLowerCase();
            buttons.forEach(function (button) { button.classList.toggle("is-dim", Boolean(q) && button.dataset.search.indexOf(q) === -1); });
        });
        paintProgress();
        body.append(el("h2", { className: "sx-room-title", textContent: "The Library" }),
            el("p", { className: "sx-room-lead", textContent: "Sixty years of Doctor Strange, shelved. Select a book to open it." }),
            el("div", { className: "sx-toolbar" }, search, progress), ...shelves, pop);
        // Sent here from the Chronicle: open that book.
        if (pendingBook) {
            const wanted = all.findIndex(function (book) { return book[0] === pendingBook; });
            pendingBook = null;
            if (wanted !== -1) {
                setTimeout(function () { openBook(wanted); }, 400);
            }
        }
        return function () {
            alive = false;
            if (pop.open) {
                pop.close();
            }
        };
    }

    // The circle: allies and enemies, with the portraits the site already has
    const PEOPLE = [
        ["doctor-strange", "Doctor Strange", "Sorcerer Supreme", "Stephen Strange, a brilliant surgeon whose hands were ruined in a car crash. He found the Ancient One and became the Sorcerer Supreme."],
        ["wong", "Wong", "Ally", "Strange's loyal manservant and partner in the comics. In the films, the librarian of Kamar-Taj."],
        ["assets/images/sanctum/ancient-one.webp", "The Ancient One", "Mentor", "The Sorcerer Supreme who trains Strange. In the 2016 film, she draws power from the Dark Dimension to cheat death."],
        ["assets/images/sanctum/clea.webp", "Clea", "Love and ally", "Dormammu's niece, who becomes Strange's long-time love in the comics. She first appears in Strange Tales #126."],
        ["assets/images/sanctum/christine-palmer.webp", "Christine Palmer", "Friend", "A fellow surgeon who stays in Strange's life after his accident, and returns in Multiverse of Madness."],
        ["mordo", "Baron Mordo", "Foe", "The Ancient One's apprentice, who plotted to kill his teacher until Strange exposed him. In the films, he drains Jonathan Pangborn's magic after the credits."],
        ["dormammu", "Dormammu", "Foe", "Ruler of the Dark Dimension, always trying to add Earth to his realms. He bargains with Strange to end a time loop."],
        ["kaecilius", "Kaecilius", "Foe", "Leader of the zealots in the 2016 film. His followers destroy the London Sanctum first."],
        ["america-chavez", "America Chavez", "Ally", "A teenager who can travel the multiverse. Strange protects her in Multiverse of Madness."],
        ["scarlet-witch", "Scarlet Witch", "Foe in 2022", "Wanda Maximoff, who uses the Darkhold and sends demons to hunt America Chavez."]
    ];
    const GROUPS = { "Doctor Strange": "ally", "Wong": "ally", "The Ancient One": "ally", "Clea": "ally", "Christine Palmer": "ally", "America Chavez": "ally", "Baron Mordo": "foe", "Dormammu": "foe", "Kaecilius": "foe", "Scarlet Witch": "foe" };
    function chips(labels, onPick) {
        const row = el("div", { className: "sx-chips", role: "group" });
        const list = labels.map(function (item, n) {
            const chip = el("button", { type: "button", className: "sx-chip", textContent: item[1] });
            chip.setAttribute("aria-pressed", String(n === 0));
            chip.addEventListener("click", function () {
                list.forEach(function (c, k) { c.setAttribute("aria-pressed", String(k === n)); });
                onPick(item[0]);
            });
            return chip;
        });
        row.append(...list);
        return row;
    }

    function circle(body) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let which = "all";
        let list = [];
        let current = -1;
        let busy = false;
        let alive = true;
        let observer = null;
        const pic = function (row) {
            return row[0] ? (row[0].indexOf("/") === -1 ? "assets/images/characters/" + row[0] + ".webp" : row[0]) : "assets/images/sanctum/doctor-strange-emblem.webp";
        };

        const deck = el("div", { className: "sx-deck", role: "list" });
        const cards = PEOPLE.map(function (row, n) {
            const group = GROUPS[row[1]] || "ally";
            const card = el("button", { type: "button", className: "sx-card is-" + group, role: "listitem" },
                el("span", { className: "sx-card-art" }, el("img", { src: pic(row), alt: "", loading: "lazy", draggable: "false" })),
                el("span", { className: "sx-card-name" }, el("small", { textContent: row[2] }), el("b", { textContent: row[1] })));
            card.dataset.i = String(n);
            card.dataset.group = group;
            card.setAttribute("aria-label", row[1] + ", " + row[2] + ". Select to read about them.");
            card.addEventListener("click", function () { openCard(card); });
            return card;
        });
        deck.append(...cards);

        // Lay the visible cards out in a fan: spread across the width, tilted, with the middle ones lowered a little.
        function fan(dealt) {
            const W = deck.clientWidth || 600;
            const cw = Math.max(92, Math.min(170, W * 0.2));
            const ch = cw * 1.5;
            const n = list.length;
            let step = n > 1 ? Math.min(cw * 0.8, (W - cw - cw * 0.9) / (n - 1)) : 0;
            let tilt = n > 1 ? Math.min(6, 62 / n) : 0;
            if (W < 600 && n > 1) {
                // On a phone the tilted outer cards swing past the edge, so use a gentler tilt and keep every card inside.
                tilt *= Math.max(0.4, W / 600);
                const swing = ch * 1.1 * Math.sin((n - 1) / 2 * tilt * Math.PI / 180);
                step = Math.min(step, Math.max(6, (W / 2 - cw / 2 - swing - 4) / ((n - 1) / 2)));
            }
            deck.style.setProperty("--cw", cw + "px");
            deck.style.height = Math.round(ch + 120) + "px";
            cards.forEach(function (card) {
                const at = list.indexOf(card);
                if (at === -1) {
                    card.hidden = true;
                    return;
                }
                card.hidden = false;
                const mid = (n - 1) / 2;
                const x = W / 2 - cw / 2 + (at - mid) * step;
                const t = mid ? (at - mid) / mid : 0;
                card.style.setProperty("--x", (dealt ? x : W / 2 - cw / 2) + "px");
                card.style.setProperty("--y", (dealt ? 70 - (1 - t * t) * 42 : 30) + "px");
                card.style.setProperty("--r", (dealt ? (at - mid) * tilt : 0) + "deg");
                card.style.zIndex = String(10 + at);
                card.style.transitionDelay = dealt && !reduce ? at * 45 + "ms" : "0ms";
            });
        }
        function layout() {
            list = cards.filter(function (card) { return which === "all" || card.dataset.group === which; });
            fan(true);
        }

        // ----- the pop-up -----
        const portrait = el("div", { className: "sx-cpop-card" });
        const text = el("div", { className: "sx-cpop-text" });
        const pop = el("dialog", { className: "sx-card-pop" }, el("div", { className: "sx-cpop-inner" }, portrait, text));
        pop.addEventListener("click", function (event) {
            if (event.target === pop) {
                closeCard();
            }
        });
        pop.addEventListener("cancel", function (event) {
            event.preventDefault();
            closeCard();
        });
        pop.addEventListener("close", function () {
            busy = false;
            current = -1;
            cards.forEach(function (card) { card.classList.remove("is-away"); });
        });
        function paintPop(card) {
            const row = PEOPLE[Number(card.dataset.i)];
            const at = list.indexOf(card);
            const prev = el("button", { type: "button", className: "sx-turn", textContent: "← Previous", "aria-label": "Previous card" });
            const next = el("button", { type: "button", className: "sx-turn", textContent: "Next →", "aria-label": "Next card" });
            const shut = el("button", { type: "button", className: "sx-turn sx-turn-close", textContent: "Close" });
            prev.disabled = at <= 0;
            next.disabled = at >= list.length - 1;
            prev.addEventListener("click", function () { turn(list[at - 1]); });
            next.addEventListener("click", function () { turn(list[at + 1]); });
            shut.addEventListener("click", function () { closeCard(); });
            portrait.className = "sx-cpop-card is-" + card.dataset.group;
            portrait.replaceChildren(el("img", { src: pic(row), alt: row[1] }), el("span", { className: "sx-card-name" }, el("small", { textContent: row[2] }), el("b", { textContent: row[1] })));
            text.replaceChildren(
                el("small", { textContent: (card.dataset.group === "foe" ? "Enemy" : "Friend and ally") + " · " + (at + 1) + " of " + list.length }),
                el("h3", { textContent: row[1] }),
                el("p", { textContent: row[3] }),
                el("div", { className: "sx-turns" }, prev, next, shut));
            pop.setAttribute("aria-label", row[1]);
        }
        // Turning to a neighbour swaps the content without leaving the pop-up.
        function turn(card) {
            if (!card || busy) {
                return;
            }
            cards[current] && cards[current].classList.remove("is-away");
            current = Number(card.dataset.i);
            card.classList.add("is-away");
            paintPop(card);
            if (!reduce) {
                portrait.animate([{ opacity: 0, transform: "translateX(24px) rotate(4deg)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "ease-out" });
                text.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360 });
            }
        }
        function flipFrom(card, from) {
            // The portrait starts where the card lay in the fan, with its tilt, and settles into the pop-up.
            const to = portrait.getBoundingClientRect();
            const r = parseFloat(card.style.getPropertyValue("--r")) || 0;
            const dx = from.left + from.width / 2 - (to.left + to.width / 2);
            const dy = from.top + from.height / 2 - (to.top + to.height / 2);
            const s = from.width / to.width;
            return [{ transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ") rotate(" + r + "deg)" }, { transform: "none" }];
        }
        async function openCard(card) {
            if (busy || pop.open) {
                return;
            }
            busy = true;
            current = Number(card.dataset.i);
            paintPop(card);
            const from = card.getBoundingClientRect();
            card.classList.add("is-away");
            pop.showModal();
            if (reduce) {
                busy = false;
                return;
            }
            text.style.opacity = "0";
            await portrait.animate(flipFrom(card, from), { duration: 560, easing: "cubic-bezier(.2,.9,.25,1.05)" }).finished;
            text.style.opacity = "";
            text.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "ease-out" });
            busy = false;
        }
        async function closeCard() {
            if (busy || !pop.open) {
                return;
            }
            busy = true;
            const card = cards[current];
            if (reduce || !alive || !card) {
                pop.close();
                return;
            }
            const from = card.getBoundingClientRect();
            text.style.opacity = "0";
            const frames = flipFrom(card, from);
            await portrait.animate([frames[1], frames[0]], { duration: 460, easing: "cubic-bezier(.5,0,.7,.4)", fill: "forwards" }).finished;
            pop.close();
            portrait.getAnimations().forEach(function (a) { a.cancel(); });
            text.style.opacity = "";
        }

        const filter = chips([["all", "Everyone"], ["ally", "Friends and allies"], ["foe", "Enemies"]], function (pick) {
            which = pick;
            layout();
        });
        body.append(el("h2", { className: "sx-room-title", textContent: "The Circle" }),
            el("p", { className: "sx-room-lead", textContent: "The friends, teachers and enemies who shaped the Sorcerer Supreme. Select a card to read about them." }), filter, deck, pop);

        // Deal the cards from a pile, then fan them out; keep the fan right if the width changes.
        list = cards.slice();
        fan(false);
        requestAnimationFrame(function () {
            requestAnimationFrame(function () { layout(); });
        });
        if (window.ResizeObserver) {
            observer = new ResizeObserver(function () { if (alive) { layout(); } });
            observer.observe(deck);
        }
        return function () {
            alive = false;
            if (observer) {
                observer.disconnect();
            }
            if (pop.open) {
                pop.close();
            }
        };
    }

    // The chronicle: key dates, from the first page to now
    const CHRONICLE = [
        ["1963", "Strange Tales #110", "Doctor Strange debuts, created by Steve Ditko and Stan Lee, as a back-up feature."],
        ["1963", "The origin", "Strange Tales #115 tells his eight-page origin in full."],
        ["1964", "Clea", "Dormammu's niece appears for the first time, in Strange Tales #126."],
        ["1965", "The Search for Eternity", "The Lee and Ditko run reaches one of Marvel's first multi-issue stories. Ditko leaves Marvel the following year."],
        ["1968", "Doctor Strange #169", "The feature gets its own title."],
        ["1971", "The Defenders", "Marvel Feature #1 teams Strange, Namor and the Hulk, the first non-team."],
        ["1970s", "Englehart and Brunner", "Steve Englehart and Frank Brunner define the cosmic, mystical Strange."],
        ["1978", "The TV pilot", "Peter Hooten stars in a CBS pilot that never became a series."],
        ["1989", "Triumph and Torment", "Strange and Doom, together, in a graphic novel."],
        ["2000s", "The Oath", "A miniseries about Strange, Wong and the cost of caring for others."],
        ["2007", "Animated film", "Doctor Strange: The Sorcerer Supreme, released direct to video."],
        ["2015", "The Last Days of Magic", "Jason Aaron and Chris Bachalo relaunch the series and strip Strange of his magic."],
        ["2016", "Doctor Strange", "Scott Derrickson directs Benedict Cumberbatch in the MCU debut, shot first in Nepal."],
        ["2018", "Infinity War", "Strange sees 14,000,605 futures and trades the Time Stone for Tony Stark."],
        ["2021", "No Way Home", "A spell to hide Peter Parker's secret opens the door to other universes."],
        ["2022", "Multiverse of Madness", "Sam Raimi directs. Strange protects America Chavez from the Scarlet Witch."],
        ["Dec 18, 2026", "Avengers: Doomsday", "The next great team-up arrives. Reports about Strange's part have been contradictory, so watch this space."]
    ];
    const SCREEN = ["1978", "2007", "2016", "2018", "2021", "2022", "Dec 18, 2026"];
    // For each event: a year to place it on the dial, a picture, and the library book it belongs to.
    const BOOKS_DIR = "assets/images/sanctum/books/";
    const CHRONO = {
        "Strange Tales #110": [1963.5, "strange-tales-110.jpg", "Strange Tales #110"],
        "The origin": [1963.95, "strange-tales-115.jpg", "Strange Tales #115"],
        "Clea": [1964.85, "clea-art.webp", null],
        "The Search for Eternity": [1965.5, "strange-tales-146.jpg", "The Search for Eternity"],
        "Doctor Strange #169": [1968.45, "doctor-strange-169.webp", "Doctor Strange #169"],
        "The Defenders": [1971.95, "marvel-feature-1.webp", "Marvel Feature #1"],
        "Englehart and Brunner": [1974, "doctor-strange-1-1974.jpg", "Englehart and Brunner"],
        "The TV pilot": [1978, "before-the-mcu-1978.jpg", "Before the MCU"],
        "Triumph and Torment": [1989, "triumph-and-torment.webp", "Triumph and Torment"],
        "The Oath": [2006, "the-oath.jpg", "The Oath"],
        "Animated film": [2007, "animated-film-2007.png", "Before the MCU"],
        "The Last Days of Magic": [2015, "last-days-of-magic.jpg", "The Last Days of Magic"],
        "Doctor Strange": [2016.85, "sanctum-facade.webp", null],
        "Infinity War": [2018.3, "infinity-war-strange.jpg", "Infinity War Journal"],
        "No Way Home": [2021.95, "no-way-home.webp", null],
        "Multiverse of Madness": [2022.35, "multiverse-of-madness-film.jpg", "Multiverse Notes"],
        "Avengers: Doomsday": [2026.96, "avengers-doomsday-figure.jpg", null]
    };
    function eraOf(year) {
        return year < 1970 ? "silver" : year < 1985 ? "bronze" : year < 2016 ? "modern" : "mcu";
    }
    const ERA_NAMES = { silver: "The Silver Age", bronze: "The Bronze Age", modern: "The Modern Age", mcu: "The MCU years" };

    // The Chronicle: drag the Eye of Agamotto along the line of time. The mood of the room changes with the era.
    function chronicle(body) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const all = CHRONICLE.map(function (row) {
            const extra = CHRONO[row[1]] || [2000, null, null];
            return { label: row[0], title: row[1], text: row[2], year: extra[0], img: extra[1] ? BOOKS_DIR + extra[1] : null, book: extra[2],
                kind: SCREEN.indexOf(row[0]) !== -1 ? "screen" : "comics" };
        });
        let list = all.slice();
        let pos = 0;
        let shown = -1;
        let raf = 0;
        let dragging = false;
        let alive = true;

        const wrap = el("div", { className: "sx-time", "data-era": "silver" },
            ...["silver", "bronze", "modern", "mcu"].map(function (era) { return el("span", { className: "sx-era " + era, "aria-hidden": "true" }); }));
        const yearEl = el("div", { className: "sx-time-year", "aria-hidden": "true" });
        const eraEl = el("p", { className: "sx-time-era", "aria-hidden": "true" });
        const inner2 = el("div", { className: "sx-rail-inner" });
        const rail = el("div", { className: "sx-rail", role: "slider", tabindex: "0" }, inner2);
        // The Eye sleeps until you first touch it: its lids close, the glowing Eye replaces the dark one, and the lids open.
        const iris = el("span", { className: "sx-eye-iris" },
            el("img", { src: "assets/images/sanctum/eye-of-agamotto.webp", alt: "", draggable: "false" }),
            el("img", { className: "sx-iris-lit", src: "assets/images/sanctum/eye-of-agamotto-active.webp", alt: "", draggable: "false" }),
            el("span", { className: "sx-lid top" }), el("span", { className: "sx-lid bottom" }));
        const knob = el("span", { className: "sx-eye-knob", "aria-hidden": "true" }, iris);
        const hint = el("p", { className: "sx-time-hint", textContent: "Drag the Eye to wake it. It closes again when you stop. You can also use the arrow keys." });
        // The lids are shut while the Eye rests. Touch it and they open on the glowing Eye; stop for a moment and they close again.
        const lidTop = iris.querySelector(".sx-lid.top");
        const lidBottom = iris.querySelector(".sx-lid.bottom");
        lidTop.style.transform = "translateY(0)";
        lidBottom.style.transform = "translateY(0)";
        let eyeOpen = false;
        let eyeTarget = false;
        let eyeBusy = false;
        let idleTimer = 0;
        let gliding = false;

        function moveLids(open, ms, easing) {
            const topFrames = open ? ["translateY(0)", "translateY(-105%)"] : ["translateY(-105%)", "translateY(0)"];
            const bottomFrames = open ? ["translateY(0)", "translateY(105%)"] : ["translateY(105%)", "translateY(0)"];
            const options = { duration: ms, easing: easing, fill: "forwards" };
            const a = lidTop.animate([{ transform: topFrames[0] }, { transform: topFrames[1] }], options);
            const b = lidBottom.animate([{ transform: bottomFrames[0] }, { transform: bottomFrames[1] }], options);
            return Promise.all([a.finished, b.finished]).then(function () {
                lidTop.style.transform = topFrames[1];
                lidBottom.style.transform = bottomFrames[1];
                a.cancel();
                b.cancel();
            });
        }
        async function settleEye() {
            if (eyeBusy) {
                return;
            }
            eyeBusy = true;
            while (alive && eyeOpen !== eyeTarget) {
                if (eyeTarget) {
                    iris.classList.add("is-lit");
                    knob.classList.add("is-lit");
                    iris.classList.remove("is-flash");
                    void iris.offsetWidth;
                    iris.classList.add("is-flash");
                    if (reduce) {
                        lidTop.style.transform = "translateY(-105%)";
                        lidBottom.style.transform = "translateY(105%)";
                    } else {
                        await moveLids(true, 650, "cubic-bezier(.2,.8,.2,1)");
                    }
                    eyeOpen = true;
                } else {
                    if (reduce) {
                        lidTop.style.transform = "translateY(0)";
                        lidBottom.style.transform = "translateY(0)";
                    } else {
                        await moveLids(false, 420, "ease-in");
                    }
                    iris.classList.remove("is-lit");
                    knob.classList.remove("is-lit");
                    eyeOpen = false;
                }
            }
            eyeBusy = false;
        }
        function restEye() {
            if (dragging || gliding) {
                idleTimer = setTimeout(restEye, 700);
                return;
            }
            eyeTarget = false;
            settleEye();
        }
        // Any movement wakes the Eye; two quiet seconds put it back to sleep.
        function touchEye() {
            eyeTarget = true;
            settleEye();
            clearTimeout(idleTimer);
            idleTimer = setTimeout(restEye, 2000);
        }
        const card = el("article", { className: "sx-time-card", "aria-live": "polite" });
        let dots = [];

        function clamp(v) {
            return Math.max(0, Math.min(list.length - 1, v));
        }
        function yearAt(p) {
            const a = Math.floor(p);
            const b = Math.min(list.length - 1, a + 1);
            return list[a].year + (list[b].year - list[a].year) * (p - a);
        }

        function build() {
            const decades = [];
            // Decade names are skipped when they would crowd the one before.
            const gap = window.matchMedia("(max-width: 800px)").matches ? 3 : 2;
            let lastLabel = -99;
            dots = list.map(function (item, i) {
                const left = list.length > 1 ? i / (list.length - 1) * 100 : 0;
                const dot = el("span", { className: "sx-dot", "aria-hidden": "true" });
                dot.style.left = left + "%";
                const dec = Math.floor(item.year / 10) * 10;
                if (decades.indexOf(dec) === -1) {
                    decades.push(dec);
                }
                if (decades.indexOf(dec) !== -1 && !dot.label && (item === list.filter(function (x) { return Math.floor(x.year / 10) * 10 === dec; })[0]) && i - lastLabel >= gap) {
                    lastLabel = i;
                    const label = el("span", { className: "sx-dec", "aria-hidden": "true", textContent: dec + "s" });
                    label.style.left = left + "%";
                    dot.label = label;
                }
                return dot;
            });
            inner2.replaceChildren(el("span", { className: "sx-rail-line", "aria-hidden": "true" }),
                ...dots, ...dots.filter(function (dot) { return dot.label; }).map(function (dot) { return dot.label; }), knob);
        }

        function paintCard(item, index, direction) {
            const read = item.book ? el("button", { type: "button", className: "sx-button", textContent: "Read the book" }) : null;
            if (read) {
                read.addEventListener("click", function () {
                    pendingBook = item.book;
                    if (goRoom) {
                        goRoom(0);
                    }
                });
            }
            const prev = el("button", { type: "button", className: "sx-turn", textContent: "← Earlier", "aria-label": "Earlier event" });
            const next = el("button", { type: "button", className: "sx-turn", textContent: "Later →", "aria-label": "Later event" });
            prev.disabled = index === 0;
            next.disabled = index === list.length - 1;
            prev.addEventListener("click", function () { go(index - 1); });
            next.addEventListener("click", function () { go(index + 1); });
            const picture = item.img
                ? el("img", { className: "sx-time-img", src: item.img, alt: item.title + ", as seen on screen or in print", loading: "lazy" })
                : el("span", { className: "sx-time-img sx-time-noimg", "aria-hidden": "true" }, el("img", { src: "assets/images/sanctum/doctor-strange-emblem.webp", alt: "" }));
            card.dataset.dir = direction;
            card.replaceChildren(
                el("div", { className: "sx-time-pic" }, picture),
                el("div", { className: "sx-time-text" },
                    el("small", { textContent: item.label + " · " + (item.kind === "screen" ? "On screen" : "In the comics") }),
                    el("h3", { textContent: item.title }),
                    el("p", { textContent: item.text }),
                    el("div", { className: "sx-time-actions" }, read, prev, next)));
            card.classList.remove("is-new");
            void card.offsetWidth;
            card.classList.add("is-new");
            trackSet("marvel-sanctum-seen", item.title);
            if (store.read("marvel-sanctum-seen", []).length >= CHRONICLE.length) {
                journal("chron-all", "Saw every moment in the Chronicle");
            }
        }

        function ripple(direction) {
            const wave = el("span", { className: "sx-ripple is-" + direction, "aria-hidden": "true" });
            wave.style.left = (list.length > 1 ? pos / (list.length - 1) * 100 : 0) + "%";
            inner2.append(wave);
            setTimeout(function () { wave.remove(); }, 900);
        }

        function setPos(p) {
            pos = clamp(p);
            const index = Math.round(pos);
            const year = yearAt(pos);
            knob.style.left = (list.length > 1 ? pos / (list.length - 1) * 100 : 0) + "%";
            const snapped = Math.abs(pos - index) < 0.02;
            yearEl.textContent = snapped && /s$/.test(list[index].label) ? list[index].label : String(Math.floor(year));
            const era = eraOf(year);
            wrap.dataset.era = era;
            eraEl.textContent = ERA_NAMES[era];
            dots.forEach(function (dot, n) {
                dot.classList.toggle("is-on", n === index);
                dot.classList.toggle("is-past", n < index);
            });
            rail.setAttribute("aria-valuemin", "1");
            rail.setAttribute("aria-valuemax", String(list.length));
            rail.setAttribute("aria-valuenow", String(index + 1));
            rail.setAttribute("aria-valuetext", list[index].label + ": " + list[index].title);
            if (index !== shown) {
                const direction = shown === -1 || index > shown ? "forward" : "back";
                shown = index;
                paintCard(list[index], index, direction);
                if (!reduce) {
                    ripple(direction);
                }
            }
        }

        // After a drag, the Eye glides to the nearest event.
        function tweenTo(target) {
            cancelAnimationFrame(raf);
            if (reduce) {
                setPos(target);
                return;
            }
            gliding = true;
            const from = pos;
            const start = performance.now();
            function step(now) {
                if (!alive) {
                    return;
                }
                const t = Math.min(1, (now - start) / 320);
                const eased = 1 - Math.pow(1 - t, 3);
                setPos(from + (target - from) * eased);
                if (t < 1) {
                    raf = requestAnimationFrame(step);
                } else {
                    gliding = false;
                }
            }
            raf = requestAnimationFrame(step);
        }
        function go(index) {
            touchEye();
            tweenTo(clamp(index));
        }
        function fromPointer(event) {
            const box = inner2.getBoundingClientRect();
            return (event.clientX - box.left) / box.width * (list.length - 1);
        }

        rail.addEventListener("pointerdown", function (event) {
            touchEye();
            dragging = true;
            cancelAnimationFrame(raf);
            rail.setPointerCapture(event.pointerId);
            rail.classList.add("is-dragging");
            hint.classList.add("is-gone");
            setPos(fromPointer(event));
        });
        rail.addEventListener("pointermove", function (event) {
            if (dragging) {
                setPos(fromPointer(event));
            }
        });
        function release() {
            if (dragging) {
                dragging = false;
                rail.classList.remove("is-dragging");
                touchEye();
                tweenTo(Math.round(pos));
            }
        }
        rail.addEventListener("pointerup", release);
        rail.addEventListener("pointercancel", release);
        rail.addEventListener("keydown", function (event) {
            touchEye();
            const index = Math.round(pos);
            let target = null;
            if (event.key === "ArrowRight" || event.key === "ArrowUp") {
                target = index + 1;
            } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
                target = index - 1;
            } else if (event.key === "Home") {
                target = 0;
            } else if (event.key === "End") {
                target = list.length - 1;
            } else if (event.key === "PageDown" || event.key === "PageUp") {
                // Jump to the first event of the next (or previous) decade.
                const dir = event.key === "PageDown" ? 1 : -1;
                const here = Math.floor(list[index].year / 10);
                target = index;
                while (target + dir >= 0 && target + dir < list.length && Math.floor(list[target + dir].year / 10) === here) {
                    target += dir;
                }
                target = clamp(target + dir);
            }
            if (target !== null) {
                event.preventDefault();
                go(target);
            }
        });

        const filter = chips([["all", "Everything"], ["comics", "In the comics"], ["screen", "On screen"]], function (which) {
            list = all.filter(function (item) { return which === "all" || item.kind === which; });
            shown = -1;
            build();
            setPos(0);
        });
        wrap.append(el("div", { className: "sx-time-head" }, yearEl, eraEl), rail, hint, card);
        body.append(el("h2", { className: "sx-room-title", textContent: "The Chronicle" }),
            el("p", { className: "sx-room-lead", textContent: "Take hold of the Eye of Agamotto and move through sixty years of Doctor Strange." }), filter, wrap);
        build();
        setPos(0);
        return function () {
            alive = false;
            cancelAnimationFrame(raf);
            clearTimeout(idleTimer);
        };
    }

    // The relics: pictures from the films, each with something to do
    function relics(body) {
        const picture = function (name, alt) {
            return el("span", { className: "sx-art sx-photo-art" }, el("img", { src: "assets/images/sanctum/" + name + ".webp", alt: alt, loading: "lazy" }));
        };
        // The story pops up over the room once the relic has woken.
        const noteBody = el("div", { className: "sx-rpop-body" });
        const pop = el("dialog", { className: "sx-relic-pop" }, noteBody);
        pop.addEventListener("click", function (event) { if (event.target === pop) { pop.close(); } });
        let popTimer = 0;
        const make = function (cls, pic, alt, name, hint, story, action) {
            const button = el("button", { type: "button", className: "sx-relic " + cls },
                el("span", { className: "sx-spot", "aria-hidden": "true" }),
                picture(pic, alt),
                el("span", { className: "sx-pedestal", "aria-hidden": "true" }),
                el("span", { className: "sx-glass", "aria-hidden": "true" }),
                el("b", { textContent: name }), el("small", { textContent: hint }));
            // The relic tilts toward the pointer inside its case.
            const artEl = button.querySelector(".sx-photo-art");
            button.addEventListener("pointermove", function (event) {
                if (event.pointerType === "touch") {
                    return;
                }
                const r = button.getBoundingClientRect();
                const x = (event.clientX - (r.left + r.width / 2)) / (r.width / 2);
                const y = (event.clientY - (r.top + r.height / 2)) / (r.height / 2);
                artEl.style.rotate = "0 1 0 " + (x * 22).toFixed(1) + "deg";
                artEl.style.translate = (x * 6).toFixed(1) + "px " + (y * 5).toFixed(1) + "px";
            });
            button.addEventListener("pointerleave", function () {
                artEl.style.rotate = "";
                artEl.style.translate = "";
            });
            button.addEventListener("click", function () {
                // The glass lifts and light spills out.
                button.classList.remove("is-opening");
                void button.offsetWidth;
                button.classList.add("is-opening");
                action(button);
                trackSet("marvel-sanctum-relics", name);
                journal("relic-" + name, "Woke the " + name);
                const shut = el("button", { type: "button", className: "sx-button sx-ghost", textContent: "Close" });
                shut.addEventListener("click", function () { pop.close(); });
                noteBody.replaceChildren(
                    el("div", { className: "sx-rpop-art" }, el("img", { src: "assets/images/sanctum/" + pic + ".webp", alt: alt })),
                    el("small", { textContent: "Relic of the Sorcerer Supreme" }),
                    el("h3", { textContent: name }),
                    el("p", { textContent: story }),
                    shut);
                pop.setAttribute("aria-label", name);
                clearTimeout(popTimer);
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                // Wait a moment so the case opening can be seen first.
                popTimer = setTimeout(function () { if (body.isConnected && !pop.open) { pop.showModal(); } }, reduce ? 0 : 900);
            });
            return button;
        };
        const cloak = make("sx-cloak", "cloak-of-levitation", "The Cloak of Levitation", "Cloak of Levitation", "Select to let it float.",
            "In the 2016 film, the Cloak of Levitation chooses Strange, pulling itself onto his shoulders. In the comics it is one of the oldest relics in his collection.",
            function (button) { button.classList.toggle("is-floating"); });
        const ring = make("sx-ring", "sling-ring", "A sling ring", "Sling Ring", "Select to cast a portal.",
            "Sorcerers at Kamar-Taj open portals with sling rings. Strange needs time and practice before he can make one work.",
            function (button) {
                button.classList.remove("is-casting");
                void button.offsetWidth;
                button.classList.add("is-casting");
                if (window.Burst) {
                    window.Burst(button, 18);
                }
            });
        // The Eye: its lids close, the glowing Eye replaces the dark one, and the lids open again.
        let eyeLit = false;
        let eyeBusy = false;
        let eyeArt = null;
        const pause = function (ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); };
        async function toggleEye(button) {
            if (eyeBusy || !eyeArt) {
                return;
            }
            eyeBusy = true;
            const top = eyeArt.querySelector(".sx-lid.top");
            const bottom = eyeArt.querySelector(".sx-lid.bottom");
            const swap = function () {
                eyeLit = !eyeLit;
                eyeArt.classList.toggle("is-lit", eyeLit);
                button.setAttribute("aria-pressed", String(eyeLit));
            };
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                swap();
                eyeBusy = false;
                return;
            }
            const shut = { duration: 380, easing: "ease-in", fill: "forwards" };
            top.animate([{ transform: "translateY(-105%)" }, { transform: "translateY(0)" }], shut);
            await bottom.animate([{ transform: "translateY(105%)" }, { transform: "translateY(0)" }], shut).finished;
            swap();
            await pause(260);
            eyeArt.classList.remove("is-flash");
            void eyeArt.offsetWidth;
            eyeArt.classList.add("is-flash");
            const opening = { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" };
            top.animate([{ transform: "translateY(0)" }, { transform: "translateY(-105%)" }], opening);
            await bottom.animate([{ transform: "translateY(0)" }, { transform: "translateY(105%)" }], opening).finished;
            eyeBusy = false;
        }
        const eye = make("sx-eye", "eye-of-agamotto", "The Eye of Agamotto", "Eye of Agamotto", "Select to open the Eye.",
            "In the films, the Eye of Agamotto houses the Time Stone. Strange first proves he can use it by rewinding a bitten apple, and later uses it to trap Dormammu in a loop.",
            toggleEye);
        eye.setAttribute("aria-pressed", "false");
        eyeArt = eye.querySelector(".sx-photo-art");
        eyeArt.append(
            el("img", { className: "sx-eye-lit", src: "assets/images/sanctum/eye-of-agamotto-active.webp", alt: "The Eye of Agamotto, glowing green", loading: "lazy" }),
            el("span", { className: "sx-lid top", "aria-hidden": "true" }),
            el("span", { className: "sx-lid bottom", "aria-hidden": "true" }));
        body.append(el("h2", { className: "sx-room-title", textContent: "The Relics" }),
            el("p", { className: "sx-room-lead", textContent: "Three relics of the Sorcerer Supreme. Each one does something when you touch it." }),
            el("div", { className: "sx-alcove" },
                ...Array.from({ length: 14 }, function (unused, n) {
                    const mote = el("span", { className: "sx-mote", "aria-hidden": "true" });
                    mote.style.cssText = "left:" + (4 + n * 7 % 92) + "%;--s:" + (2 + n % 3) + "px;--d:" + (9 + n % 5 * 2) + "s;--t:-" + (n * 1.3).toFixed(1) + "s";
                    return mote;
                }),
                el("div", { className: "sx-relics" }, cloak, ring, eye),
                el("div", { className: "sx-floor", "aria-hidden": "true" })), pop);
        return function () {
            clearTimeout(popTimer);
            if (pop.open) {
                pop.close();
            }
        };
    }

    // The spell room: cast spells on a dark canvas
    function spells(body) {
        const canvas = el("canvas", { className: "sx-spellcanvas", width: 900, height: 480 });
        canvas.setAttribute("aria-label", "A dark space for casting spells. Select anywhere to cast the chosen spell.");
        const ctx = canvas.getContext("2d");
        const casts = el("p", { className: "sx-progress" });
        const tone = DOOM ? "61,230,115" : "255,179,71";
        let current = "mandala";
        const effects = [];
        let raf = 0;
        let alive = true;
        let last = performance.now();

        const SPELLS = [
            ["mandala", "Mandala Shield", "A turning shield of light, like the one Strange raises against his enemies."],
            ["bands", "Crimson Bands", "Bands of power that wrap around whatever they catch, named for the entity Cyttorak."],
            ["portal", "Portal", "A sling ring portal: a ring of sparks that opens a doorway."],
            ["time", "Eye of Agamotto", "Green rings that pull time back on itself."]
        ];
        const describe = el("p", { className: "sx-room-lead sx-spell-note", textContent: SPELLS[0][2] });
        const picker = chips(SPELLS.map(function (s) { return [s[0], s[1]]; }), function (which) {
            current = which;
            describe.textContent = SPELLS.filter(function (s) { return s[0] === which; })[0][2];
        });

        function paintCasts() {
            casts.textContent = "Spells cast: " + stat("spells");
        }
        function point(event) {
            const box = canvas.getBoundingClientRect();
            return [(event.clientX - box.left) / box.width * 900, (event.clientY - box.top) / box.height * 480];
        }
        canvas.addEventListener("pointerdown", function (event) {
            const at = point(event);
            const fx = { type: current, x: at[0], y: at[1], t: 0, seeds: [] };
            for (let k = 0; k < 8; k += 1) {
                const side = Math.floor(Math.random() * 4);
                fx.seeds.push(side < 2 ? [Math.random() * 900, side ? 480 : 0, Math.random()] : [side === 2 ? 0 : 900, Math.random() * 480, Math.random()]);
            }
            effects.push(fx);
            trackSet("marvel-sanctum-spelltypes", current);
            journal("spell-first", "Cast the first spell");
            bumpStat("spells", 1);
            paintCasts();
        });

        const DURATION = { mandala: 2.8, bands: 2.4, portal: 2.6, time: 2.8 };
        function draw(fx) {
            const dur = DURATION[fx.type];
            const k = fx.t / dur;
            const fade = Math.max(0, 1 - k);
            ctx.save();
            ctx.translate(fx.x, fx.y);
            ctx.lineCap = "round";
            if (fx.type === "mandala") {
                const r = Math.min(120, 30 + fx.t * 120);
                ctx.shadowColor = "rgba(" + tone + ",0.9)";
                ctx.shadowBlur = 14;
                for (let ring = 0; ring < 3; ring += 1) {
                    ctx.beginPath();
                    ctx.setLineDash([5 + ring * 3, 9]);
                    ctx.lineDashOffset = (ring % 2 ? -1 : 1) * fx.t * 70;
                    ctx.strokeStyle = "rgba(" + tone + "," + (fade * 0.9) + ")";
                    ctx.lineWidth = 2;
                    ctx.arc(0, 0, r * (0.5 + ring * 0.25), 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.setLineDash([]);
                ctx.rotate(fx.t * 0.9);
                for (let s = 0; s < 12; s += 1) {
                    ctx.rotate(Math.PI / 6);
                    ctx.beginPath();
                    ctx.moveTo(r * 0.3, 0);
                    ctx.lineTo(r, 0);
                    ctx.strokeStyle = "rgba(" + tone + "," + (fade * 0.7) + ")";
                    ctx.lineWidth = 1.4;
                    ctx.stroke();
                }
            } else if (fx.type === "bands") {
                const grow = Math.min(1, fx.t / 0.7);
                ctx.shadowColor = "rgba(255,40,40,0.8)";
                ctx.shadowBlur = 12;
                fx.seeds.forEach(function (seed, n) {
                    const sx = seed[0] - fx.x;
                    const sy = seed[1] - fx.y;
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    const steps = 30;
                    for (let st = 1; st <= steps * grow; st += 1) {
                        const u = st / steps;
                        const swirl = Math.sin(u * 6 + n) * 40 * (1 - u);
                        ctx.lineTo(sx * (1 - u) + swirl, sy * (1 - u) + swirl * 0.6);
                    }
                    ctx.strokeStyle = "rgba(230,40,50," + (fade * 0.95) + ")";
                    ctx.lineWidth = 7 - n * 0.4;
                    ctx.stroke();
                });
                if (grow >= 1) {
                    ctx.beginPath();
                    ctx.arc(0, 0, 22 + Math.sin(fx.t * 8) * 3, 0, Math.PI * 2);
                    ctx.strokeStyle = "rgba(255,90,90," + fade + ")";
                    ctx.lineWidth = 4;
                    ctx.stroke();
                }
            } else if (fx.type === "portal") {
                const r = k < 0.5 ? 20 + k * 2 * 70 : 90 - (k - 0.5) * 2 * 50;
                const hole = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
                hole.addColorStop(0, "rgba(10,6,20," + fade + ")");
                hole.addColorStop(1, "rgba(10,6,20,0)");
                ctx.fillStyle = hole;
                ctx.beginPath();
                ctx.arc(0, 0, r, 0, Math.PI * 2);
                ctx.fill();
                for (let s = 0; s < 46; s += 1) {
                    const a = s / 46 * Math.PI * 2 + fx.t * 2.4;
                    const jitter = Math.sin(s * 12.9 + fx.t * 9) * 6;
                    ctx.beginPath();
                    ctx.arc(Math.cos(a) * (r + jitter), Math.sin(a) * (r + jitter), 2.2, 0, Math.PI * 2);
                    ctx.fillStyle = "rgba(" + tone + "," + fade + ")";
                    ctx.shadowColor = "rgba(" + tone + ",1)";
                    ctx.shadowBlur = 10;
                    ctx.fill();
                }
            } else {
                ctx.shadowColor = "rgba(120,255,160,0.9)";
                ctx.shadowBlur = 16;
                for (let ring = 0; ring < 4; ring += 1) {
                    const phase = ((fx.t * 0.7 + ring * 0.25) % 1);
                    ctx.beginPath();
                    ctx.arc(0, 0, 110 * (1 - phase), 0, Math.PI * 2);
                    ctx.strokeStyle = "rgba(120,255,160," + (fade * (1 - phase) * 0.9) + ")";
                    ctx.lineWidth = 2.5;
                    ctx.stroke();
                }
                ctx.rotate(-fx.t * 7);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(0, -46);
                ctx.strokeStyle = "rgba(200,255,220," + fade + ")";
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            ctx.restore();
        }
        function frame(now) {
            if (!alive) {
                return;
            }
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            ctx.fillStyle = "rgba(8,5,16,0.3)";
            ctx.fillRect(0, 0, 900, 480);
            for (let i = effects.length - 1; i >= 0; i -= 1) {
                effects[i].t += dt;
                if (effects[i].t >= DURATION[effects[i].type]) {
                    effects.splice(i, 1);
                } else {
                    draw(effects[i]);
                }
            }
            raf = requestAnimationFrame(frame);
        }
        ctx.fillStyle = "#080510";
        ctx.fillRect(0, 0, 900, 480);
        paintCasts();
        raf = requestAnimationFrame(frame);
        body.append(el("h2", { className: "sx-room-title", textContent: "The Spell Room" }), describe, picker,
            el("div", { className: "sx-spell-wrap" }, canvas), el("div", { className: "sx-center" }, casts));
        return function () {
            alive = false;
            cancelAnimationFrame(raf);
        };
    }

    // The Mirror Dimension: a kaleidoscope you draw in
    function mirror(body) {
        const canvas = el("canvas", { className: "sx-mirror", width: 640, height: 640 });
        canvas.setAttribute("aria-label", "The Mirror Dimension. Move or drag over it to draw in mirrors.");
        const ctx = canvas.getContext("2d");
        let segments = 12;
        let palette = DOOM ? "emerald" : "gold";
        let last = null;
        let hue = 30;
        let drawing = false;
        const PALETTES = { gold: [22, 26], crimson: [350, 25], emerald: [110, 50], aurora: [0, 360] };
        function paintBase() {
            ctx.fillStyle = "#0a0614";
            ctx.fillRect(0, 0, 640, 640);
            ctx.strokeStyle = DOOM ? "rgba(61,230,115,0.2)" : "rgba(255,179,71,0.18)";
            ctx.lineWidth = 1;
            for (let r = 80; r <= 300; r += 55) {
                ctx.beginPath();
                ctx.arc(320, 320, r, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
        function point(event) {
            const box = canvas.getBoundingClientRect();
            return [(event.clientX - box.left) / box.width * 640 - 320, (event.clientY - box.top) / box.height * 640 - 320];
        }
        function stroke(from, to) {
            hue = (hue + 2) % 360;
            const range = PALETTES[palette];
            const colour = "hsl(" + (range[0] + hue % range[1]) + ",100%,62%)";
            ctx.save();
            ctx.translate(320, 320);
            ctx.lineCap = "round";
            ctx.lineWidth = 3;
            ctx.strokeStyle = colour;
            ctx.shadowColor = colour;
            ctx.shadowBlur = 10;
            for (let k = 0; k < segments; k += 1) {
                ctx.rotate(Math.PI * 2 / segments);
                for (const flip of [1, -1]) {
                    ctx.save();
                    ctx.scale(flip, 1);
                    ctx.beginPath();
                    ctx.moveTo(from[0], from[1]);
                    ctx.lineTo(to[0], to[1]);
                    ctx.stroke();
                    ctx.restore();
                }
            }
            ctx.restore();
        }
        canvas.addEventListener("pointerdown", function (event) {
            drawing = true;
            last = point(event);
            canvas.setPointerCapture(event.pointerId);
        });
        canvas.addEventListener("pointermove", function (event) {
            if (!drawing && event.pointerType === "touch") {
                return;
            }
            const now = point(event);
            if (last && (drawing || event.pointerType === "mouse")) {
                stroke(last, now);
            }
            last = now;
        });
        canvas.addEventListener("pointerup", function () { drawing = false; });
        canvas.addEventListener("pointerleave", function () { last = null; });

        const clear = el("button", { type: "button", className: "sx-button sx-ghost", textContent: "Clear" });
        clear.addEventListener("click", paintBase);
        const save = el("button", { type: "button", className: "sx-button", textContent: "Save picture" });
        save.addEventListener("click", function () {
            canvas.toBlob(function (blob) {
                if (!blob) {
                    return;
                }
                const link = el("a", { href: URL.createObjectURL(blob), download: "mirror-dimension.png" });
                document.body.append(link);
                link.click();
                link.remove();
                journal("picture-first", "Saved a picture from the Mirror Dimension");
                bumpStat("pictures", 1);
                say("Picture saved.");
            });
        });
        const how = chips([["6", "6 mirrors"], ["8", "8 mirrors"], ["12", "12 mirrors"], ["16", "16 mirrors"]], function (which) { segments = Number(which); });
        how.children[2].click();
        const colours = chips([["gold", "Gold"], ["crimson", "Crimson"], ["emerald", "Emerald"], ["aurora", "Aurora"]], function (which) { palette = which; });
        colours.children[["gold", "crimson", "emerald", "aurora"].indexOf(palette)].click();
        paintBase();
        body.append(el("h2", { className: "sx-room-title", textContent: "The Mirror Dimension" }),
            el("p", { className: "sx-room-lead", textContent: "The Mirror Dimension bends the world. Move your pointer, or drag a finger, and every stroke is mirrored. Choose how many mirrors and the colour of the light." }),
            el("div", { className: "sx-controls" }, how, colours),
            el("div", { className: "sx-mirror-wrap" }, canvas), el("div", { className: "sx-center sx-actions" }, clear, save));
    }

    // The Time Stone: Dormammu's loop. The pattern stays the same inside a loop, so every fall teaches you something.
    const MODES = {
        initiate: { name: "Initiate", goal: 5, show: 640, gap: 260, limit: 0, supreme: false },
        sorcerer: { name: "Sorcerer", goal: 7, show: 480, gap: 220, limit: 0, supreme: true },
        supreme: { name: "Sorcerer Supreme", goal: 10, show: 330, gap: 160, limit: 6000, supreme: true }
    };
    // Four rune keys: a glyph, a colour and a tone each.
    const RUNE_KEYS = [
        ["#ffc766", '<circle cx="12" cy="12" r="8.5"/><path d="M12 6l5.2 9H6.8z"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>', 262],
        ["#ff7b7b", '<path d="M12 3l2.4 5.6L20 9l-4.3 3.9L17 19l-5-3-5 3 1.3-6.1L4 9l5.6-.4z"/>', 330],
        ["#74c8ff", '<path d="M16.5 4.5a8 8 0 1 0 0 15 6.5 6.5 0 1 1 0-15z"/><path d="M12 8v8"/>', 392],
        ["#7dffb0", '<path d="M12 3v18M3 12h18M6 6l12 12M18 6L6 18"/><circle cx="12" cy="12" r="3.2"/>', 523]
    ];

    function starText(count) {
        return "★".repeat(count) + "☆".repeat(3 - count);
    }

    function timeStone(body) {
        let modeKey = store.read("marvel-sanctum-mode", "sorcerer");
        if (!MODES[modeKey]) {
            modeKey = "sorcerer";
        }
        let mode = MODES[modeKey];
        let pattern = [];
        let round = 0;
        let step = 0;
        let falls = 0;
        let hintsLeft = 2;
        let hintsUsed = 0;
        let locked = true;
        let running = false;
        let alive = true;
        let limitTimer = 0;
        let audio = null;
        let soundOn = store.read("marvel-sanctum-sound", false) === true;
        const timers = [];
        const later = function (fn, ms) {
            timers.push(setTimeout(function () { if (alive) { fn(); } }, ms));
        };

        // ----- sound: short tones made in the browser, off until you turn it on -----
        function tone(freq, ms, type, gain) {
            if (!soundOn) {
                return;
            }
            try {
                audio = audio || new (window.AudioContext || window.webkitAudioContext)();
                const osc = audio.createOscillator();
                const amp = audio.createGain();
                const t = audio.currentTime;
                osc.type = type || "sine";
                osc.frequency.value = freq;
                amp.gain.setValueAtTime(gain || 0.07, t);
                amp.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
                osc.connect(amp);
                amp.connect(audio.destination);
                osc.start(t);
                osc.stop(t + ms / 1000 + 0.03);
            } catch (error) {
                // No sound; the game works without it.
            }
        }

        // ----- the stage -----
        const dormImg = el("img", { src: "assets/images/characters/dormammu.webp", alt: "Dormammu", width: 120, height: 150 });
        const dormSay = el("p", { className: "sx-dorm-say", "aria-live": "polite" });
        const status = el("p", { className: "sx-room-lead", "aria-live": "polite" });
        const loopEl = el("span", { className: "sx-loop-count" });
        const pad = el("div", { className: "sx-pad" });
        const orb = el("div", { className: "sx-orb", "aria-hidden": "true" }, el("b", { textContent: "0" }), el("span", {}));
        const pips = el("div", { className: "sx-pips", "aria-hidden": "true" });
        const timerBar = el("div", { className: "sx-limit", "aria-hidden": "true" }, el("i", {}));
        const stage = el("div", { className: "sx-ts-stage" },
            el("div", { className: "sx-dorm" }, dormImg, dormSay),
            el("div", { className: "sx-rewind", "aria-hidden": "true" }),
            pad, pips, timerBar);
        const result = el("div", { className: "sx-ts-result", hidden: true });
        const startButton = el("button", { type: "button", className: "sx-button", textContent: "Begin the loop" });
        const hintButton = el("button", { type: "button", className: "sx-button sx-ghost", textContent: "Ask the Eye" });
        const soundButton = el("button", { type: "button", className: "sx-button sx-ghost" });
        hintButton.disabled = true;

        const keys = RUNE_KEYS.map(function (rune, i) {
            const key = el("button", { type: "button", className: "sx-key", style: "--k:" + rune[0] + ";grid-area:k" + i },
                el("span", { className: "sx-glyph", innerHTML: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + rune[1] + "</svg>" }),
                el("i", { "aria-hidden": "true", textContent: String(i + 1) }));
            key.setAttribute("aria-label", "Rune " + (i + 1));
            key.disabled = true;
            key.addEventListener("click", function () { press(i); });
            return key;
        });
        pad.append(keys[0], keys[1], orb, keys[2], keys[3]);
        orb.style.gridArea = "orb";

        function paintPips() {
            pips.replaceChildren(...Array.from({ length: mode.goal }, function (unused, n) {
                return el("i", { className: n < round - 1 || (n === round - 1 && step === round) ? "is-on" : "" });
            }));
        }
        function paintOrb() {
            orb.firstChild.textContent = String(Math.max(round, 0));
            orb.lastChild.textContent = "of " + mode.goal;
            paintPips();
            // Dormammu grows angrier the closer you get.
            const rage = running ? Math.max(0, round - 1) / mode.goal : 0;
            stage.style.setProperty("--rage", (8 + rage * 34).toFixed(0) + "px");
            stage.style.setProperty("--grow", (1 + rage * 0.14).toFixed(3));
        }
        function setKeys(on) {
            keys.forEach(function (key) { key.disabled = !on; });
        }
        function sayDorm(text) {
            dormSay.textContent = text;
        }
        function dormLine() {
            const ratio = round / mode.goal;
            sayDorm(ratio < 0.4 ? "“You cannot win. I have all the time there is.”" : ratio < 0.8 ? "“Stop this. Stop this at once.”" : "“ENOUGH!”");
        }
        function flash(i, ms) {
            keys[i].classList.add("is-lit");
            tone(RUNE_KEYS[i][2], Math.max(220, ms), "sine");
            later(function () { keys[i].classList.remove("is-lit"); }, ms);
        }

        // ----- the limit timer of the hardest level -----
        function stopLimit() {
            clearTimeout(limitTimer);
            timerBar.classList.remove("is-running");
            timerBar.firstChild.style.transitionDuration = "0s";
            timerBar.firstChild.style.transform = "scaleX(1)";
        }
        function startLimit() {
            stopLimit();
            if (!mode.limit) {
                return;
            }
            void timerBar.offsetWidth;
            timerBar.classList.add("is-running");
            timerBar.firstChild.style.transitionDuration = mode.limit + "ms";
            timerBar.firstChild.style.transform = "scaleX(0)";
            limitTimer = setTimeout(function () { if (alive && !locked) { fall(); } }, mode.limit);
        }

        // ----- one round: the Eye shows the pattern, then you repeat it -----
        function play(fast) {
            locked = true;
            setKeys(false);
            stopLimit();
            const speed = fast ? 0.7 : 1;
            const show = mode.show * speed;
            const gap = mode.gap * speed;
            status.textContent = "Round " + round + " of " + mode.goal + ". Watch the loop.";
            hintButton.disabled = true;
            pattern.slice(0, round).forEach(function (value, n) {
                later(function () { flash(value, show); }, 600 + n * (show + gap));
            });
            later(function () {
                locked = false;
                step = 0;
                setKeys(true);
                hintButton.disabled = hintsLeft === 0;
                status.textContent = "Round " + round + " of " + mode.goal + ". Repeat it.";
                paintPips();
                startLimit();
            }, 600 + round * (show + gap));
        }
        function nextRound() {
            round += 1;
            dormLine();
            paintOrb();
            play(false);
        }
        function press(i) {
            if (locked || !running) {
                return;
            }
            flash(i, 260);
            if (i !== pattern[step]) {
                fall();
                return;
            }
            step += 1;
            paintPips();
            if (step === round) {
                stopLimit();
                if (round >= mode.goal) {
                    win();
                } else {
                    locked = true;
                    setKeys(false);
                    status.textContent = "Good. The loop grows.";
                    later(nextRound, 900);
                }
            } else {
                startLimit();
            }
        }

        // ----- a fall: time rewinds, the same loop begins again -----
        function fall() {
            locked = true;
            setKeys(false);
            stopLimit();
            falls += 1;
            journal("fall-first", "Fell in Dormammu's loop for the first time");
            bumpStat("deaths", 1);
            bestStat("best", round - 1);
            bestStat("round_" + modeKey, round - 1);
            tone(110, 420, "sawtooth", 0.06);
            if (navigator.vibrate) {
                navigator.vibrate(120);
            }
            stage.classList.remove("is-shake", "is-rewinding");
            void stage.offsetWidth;
            stage.classList.add("is-shake", "is-rewinding");
            later(function () { stage.classList.remove("is-shake", "is-rewinding"); }, 1100);
            round = 0;
            step = 0;
            paintOrb();
            loopEl.textContent = "Loop " + (falls + 1);
            sayDorm(falls >= 2 ? "“Dormammu, I've come to bargain.”  — you" : "“Again. You cannot end this.”");
            status.textContent = falls >= 3
                ? "You fell. The loop begins again. The pattern never changes inside a loop, so use it."
                : "You fell. The loop begins again, and so does the same pattern.";
            later(nextRound, 1700);
        }

        // ----- winning breaks the loop -----
        function win() {
            locked = true;
            running = false;
            setKeys(false);
            stopLimit();
            hintButton.disabled = true;
            const stars = falls === 0 && hintsUsed === 0 ? 3 : falls <= 2 ? 2 : 1;
            const capped = hintsUsed > 0 ? Math.min(stars, 2) : stars;
            bumpStat("wins", 1);
            bumpStat("wins_" + modeKey, 1);
            bestStat("best", mode.goal);
            bestStat("round_" + modeKey, mode.goal);
            bestStat("stars_" + modeKey, capped);
            journal("loop-" + modeKey, "Broke Dormammu's loop at the " + mode.name + " level (" + starText(capped) + ")");
            if (falls === 0 && modeKey === "supreme") {
                bestStat("perfect", 1);
            }
            tone(392, 260, "sine");
            later(function () { tone(523, 260, "sine"); }, 180);
            later(function () { tone(659, 420, "sine"); }, 360);
            sayDorm("“Enough! I will leave your world, and take the zealots with me.”");
            status.textContent = "The loop breaks.";
            refreshChips();
            const lines = [];
            const first = mode.supreme && !state.supreme;
            if (first) {
                state.supreme = true;
                saveState();
                say("Sorcerer Supreme. A new page waits in your passport.", true);
                if (window.Burst) {
                    window.Burst(pad, 30);
                }
                lines.push(DOOM ? "Dormammu bargains, and even Doom nods. You are the Sorcerer Supreme." : "Dormammu bargains, and the Time Stone is yours. You are the Sorcerer Supreme.");
            } else if (!mode.supreme) {
                lines.push("You broke the loop at the Initiate level. Try the Sorcerer level to become the Sorcerer Supreme.");
            } else {
                lines.push("The loop breaks again. You are the Sorcerer Supreme already.");
            }
            if (capped === 3 && modeKey === "supreme") {
                lines.push("A perfect run: no falls, and no help from the Eye.");
            }
            const again = el("button", { type: "button", className: "sx-button", textContent: "Run it again" });
            again.addEventListener("click", function () { reset(); begin(); });
            result.replaceChildren(
                el("p", { className: "sx-stars", textContent: starText(capped) }),
                el("p", { className: "sx-lead", textContent: mode.name + ": " + falls + (falls === 1 ? " fall" : " falls") + (hintsUsed ? ", " + hintsUsed + " from the Eye" : "") + ". " + lines.join(" ") }),
                el("div", { className: "sx-actions" }, again, first ? el("a", { className: "sx-button sx-ghost", href: "fan-zone.html", textContent: "Open the Fan Zone" }) : null));
            result.hidden = false;
        }

        // ----- starting, resetting, the Eye's help -----
        function reset() {
            stopLimit();
            timers.forEach(clearTimeout);
            timers.length = 0;
            running = false;
            locked = true;
            round = 0;
            step = 0;
            falls = 0;
            hintsLeft = 2;
            hintsUsed = 0;
            setKeys(false);
            hintButton.disabled = true;
            hintButton.textContent = "Ask the Eye (2)";
            result.hidden = true;
            loopEl.textContent = "";
            stage.classList.remove("is-shake", "is-rewinding");
            sayDorm("“Come, then. I have waited since before time.”");
            status.textContent = mode.name + ": repeat the pattern the Eye shows you, " + mode.goal + " rounds in a row."
                + (mode.limit ? " Each rune must come within " + mode.limit / 1000 + " seconds." : "")
                + " A fall starts the same loop again, so learn it.";
            startButton.hidden = false;
            paintOrb();
        }
        function begin() {
            pattern = Array.from({ length: mode.goal }, function () { return Math.floor(Math.random() * 4); });
            running = true;
            falls = 0;
            hintsLeft = 2;
            hintsUsed = 0;
            result.hidden = true;
            startButton.hidden = true;
            hintButton.textContent = "Ask the Eye (2)";
            loopEl.textContent = "Loop 1";
            nextRound();
        }
        function askEye() {
            if (locked || !running || hintsLeft === 0) {
                return;
            }
            hintsLeft -= 1;
            hintsUsed += 1;
            hintButton.textContent = "Ask the Eye (" + hintsLeft + ")";
            step = 0;
            stopLimit();
            play(true);
        }

        startButton.addEventListener("click", begin);
        hintButton.addEventListener("click", askEye);
        function paintSound() {
            soundButton.textContent = "Sound: " + (soundOn ? "on" : "off");
            soundButton.setAttribute("aria-pressed", String(soundOn));
        }
        soundButton.addEventListener("click", function () {
            soundOn = !soundOn;
            store.write("marvel-sanctum-sound", soundOn);
            paintSound();
            tone(392, 200, "sine");
        });
        paintSound();

        function onKey(event) {
            if (event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) {
                return;
            }
            if (/^[1-4]$/.test(event.key)) {
                press(Number(event.key) - 1);
            }
        }
        document.addEventListener("keydown", onKey);

        // ----- the level picker -----
        const order = ["initiate", "sorcerer", "supreme"];
        const picker = chips(order.map(function (key) { return [key, MODES[key].name]; }), function (which) {
            modeKey = which;
            mode = MODES[which];
            store.write("marvel-sanctum-mode", which);
            reset();
        });
        function refreshChips() {
            order.forEach(function (key, n) {
                const best = stat("stars_" + key);
                picker.children[n].textContent = MODES[key].name + " · " + MODES[key].goal + (best ? " " + starText(best) : "");
            });
        }

        body.append(el("h2", { className: "sx-room-title", textContent: "The Time Stone" }),
            el("p", { className: "sx-room-lead", textContent: "Strange beat Dormammu by dying again and again, until the loop broke. Learn the pattern, one fall at a time." }),
            picker, el("div", { className: "sx-loop-line" }, loopEl), stage, status,
            el("div", { className: "sx-actions" }, startButton, hintButton, soundButton), result);
        refreshChips();
        picker.children[order.indexOf(modeKey)].click();

        return function () {
            alive = false;
            stopLimit();
            timers.forEach(clearTimeout);
            document.removeEventListener("keydown", onKey);
        };
    }

    // ---------- Badge design: a tier (metal), an emblem and a tip for each badge ----------
    const BADGE_TIER = { caster: "bronze", artist: "bronze", regular: "bronze", prisoner: "bronze",
        scholar: "silver", traveller: "silver", keeper: "silver", bearer: "silver",
        ace: "gold", supreme: "gold", perfect: "gold", master: "mythic" };
    const BADGE_TIPS = {
        scholar: "Open the Library and take every shelf's books down. Next and Previous count too.",
        traveller: "Move the Eye of Agamotto along the Chronicle until you have stopped at every date.",
        keeper: "Five runes hide in the pop-ups of Doctor Strange's films and his character page. They only glow when you come close.",
        ace: "Retake the Trial of Knowledge. The questions change each time, so learn the lore in the Library first.",
        caster: "Go to the Spells room and cast anywhere on the dark canvas. Every cast counts.",
        artist: "Draw in the Mirror Dimension and use Save picture three times.",
        supreme: "Break the loop in the Time Stone room, at the Sorcerer level or higher.",
        perfect: "Break the Sorcerer Supreme loop without a single fall and without asking the Eye.",
        master: "Break the loop once at each of the three levels.",
        prisoner: "Dormammu is patient. Keep falling in the loop.",
        regular: "Come back to the Sanctum on different days.",
        bearer: "Wake the Cloak, the Ring and the Eye in the Relics room."
    };
    // Each emblem is drawn on a 24 by 24 grid with a line.
    const BADGE_ICON = {
        scholar: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5z"/><path d="M12 6.5v12M6 8.5c1.3 0 2.6.2 4 .7M6 11.5c1.3 0 2.6.2 4 .7M14 9.2c1.4-.5 2.7-.7 4-.7M14 12.2c1.4-.5 2.7-.7 4-.7"/>',
        traveller: '<path d="M6 3h12M6 21h12M7 3c0 5 4 6 5 9-1 3-5 4-5 9M17 3c0 5-4 6-5 9 1 3 5 4 5 9"/><path d="M9.5 18.5c1-1.4 2.5-2 2.5-2s1.5.6 2.5 2z"/>',
        keeper: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><path d="M12 1.8v2.4M4.5 4.5l1.7 1.7M19.5 4.5l-1.7 1.7"/>',
        ace: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>',
        caster: '<path d="M4 20L15 9"/><path d="M15 4l1.2 3.3L19.5 8.5 16.2 9.7 15 13l-1.2-3.3L10.5 8.5l3.3-1.2zM19.5 14l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
        artist: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/><circle cx="12" cy="12" r="3.6"/>',
        supreme: '<path d="M3 17.5L2 7l5.2 4L12 4l4.8 7L22 7l-1 10.5z"/><path d="M4 20.5h16"/><circle cx="12" cy="13.5" r="1.4" fill="currentColor"/>',
        perfect: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/><path d="M5 3.5c-2 2-2.5 5-1 8M19 3.5c2 2 2.5 5 1 8"/>',
        master: '<path d="M12 12c-1.7-2.6-3.3-4-5.2-4a4 4 0 0 0 0 8c1.9 0 3.5-1.4 5.2-4zm0 0c1.7 2.6 3.3 4 5.2 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.4-5.2 4z"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
        prisoner: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.5 3.5v4.4h-4.4"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 7.6V12l3 1.8"/>',
        regular: '<path d="M16.5 4.5a8 8 0 1 0 0 15 6.5 6.5 0 1 1 0-15z"/><path d="M19 4v3M17.5 5.5h3M20.5 10v2M19.5 11h2"/>',
        bearer: '<path d="M12 3l2.4 4.2L12 11 9.6 7.2zM5.5 11.5l3 2.2-1 3.8-3.8-1.2zM18.5 11.5l-3 2.2 1 3.8 3.8-1.2z"/><circle cx="12" cy="16.5" r="2.6"/>'
    };
    // Metals: highlight, body, shadow, rim and glow.
    const METALS = {
        bronze: ["#f0b48a", "#b0703a", "#5c3414", "#7a4a22", "255,160,90"],
        silver: ["#ffffff", "#c6ccd6", "#6b7280", "#8c94a3", "190,210,255"],
        gold: ["#fff3c4", "#e0a030", "#7a4f12", "#b9801f", "255,200,90"],
        mythic: ["#f7e6ff", "#a67cff", "#3d1a78", "#7b4be0", "190,140,255"]
    };
    const DOOM_METALS = {
        bronze: ["#bfffd6", "#1fa655", "#073d20", "#16824a", "61,230,115"],
        silver: ["#ffffff", "#b8e6cc", "#3d6b53", "#7fb89a", "170,255,205"],
        gold: ["#e8fff1", "#35d672", "#0b4a28", "#1fa655", "61,230,115"],
        mythic: ["#f2fff7", "#7dffb0", "#064d2a", "#35d672", "120,255,180"]
    };
    function polygon(points, radius, inner, cx, cy, rotate) {
        const out = [];
        for (let i = 0; i < points * 2; i += 1) {
            const a = i / (points * 2) * Math.PI * 2 + (rotate || -Math.PI / 2);
            const r = i % 2 ? inner : radius;
            out.push((cx + Math.cos(a) * r).toFixed(1) + "," + (cy + Math.sin(a) * r).toFixed(1));
        }
        return out.join(" ");
    }
    // The medal: ribbon, a tier-shaped plate, rim, glossy shine, the emblem, and a ring that fills with progress.
    function medalSvg(badge, earned, hidden, ratio) {
        const tier = BADGE_TIER[badge.id] || "bronze";
        const m = (DOOM ? DOOM_METALS : METALS)[tier];
        const id = "bm" + badge.id;
        const shape = tier === "bronze" ? '<circle cx="66" cy="66" r="42"/>'
            : tier === "silver" ? '<polygon points="' + polygon(6, 46, 46, 66, 66, -Math.PI / 2) + '"/>'
            : tier === "gold" ? '<polygon points="' + polygon(16, 46, 41, 66, 66) + '"/>'
            : '<polygon points="' + polygon(8, 50, 37, 66, 66) + '"/>';
        const inner = tier === "bronze" ? '<circle cx="66" cy="66" r="33"/>'
            : tier === "silver" ? '<polygon points="' + polygon(6, 36, 36, 66, 66, -Math.PI / 2) + '"/>'
            : tier === "gold" ? '<circle cx="66" cy="66" r="31"/>'
            : '<circle cx="66" cy="66" r="29"/>';
        const circ = 2 * Math.PI * 60;
        const dim = earned ? "" : ' style="filter:grayscale(1) brightness(.55)"';
        let svg = '<svg viewBox="0 0 132 156" role="img" aria-label="' + (hidden ? "A secret badge" : badge.name + (earned ? ", earned" : ", not earned yet")) + '">' +
            "<defs>" +
            '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + m[0] + '"/><stop offset=".45" stop-color="' + m[1] + '"/><stop offset="1" stop-color="' + m[2] + '"/></linearGradient>' +
            '<linearGradient id="' + id + 'f" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + m[0] + '" stop-opacity=".9"/><stop offset=".5" stop-color="' + m[1] + '"/><stop offset="1" stop-color="' + m[2] + '"/></linearGradient>' +
            '<radialGradient id="' + id + 's" cx=".3" cy=".25" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
            "</defs>";
        // ribbon tails
        svg += '<g class="bm-ribbon"' + dim + '><path d="M42 92l-12 56 20-11 12 14 6-50z" fill="' + (DOOM ? "#0e5a30" : "#9c1d24") + '"/><path d="M90 92l12 56-20-11-12 14-6-50z" fill="' + (DOOM ? "#127a41" : "#c0272f") + '"/><path d="M42 92l-12 56 20-11 4 4" fill="none" stroke="rgba(0,0,0,.25)"/></g>';
        // progress ring
        svg += '<circle cx="66" cy="66" r="60" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="4"/>';
        if (ratio > 0 && !earned && !hidden) {
            svg += '<circle class="bm-prog" cx="66" cy="66" r="60" fill="none" stroke="rgb(' + m[4] + ')" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (circ * Math.min(1, ratio)).toFixed(1) + " " + circ.toFixed(1) + '" transform="rotate(-90 66 66)"/>';
        }
        // plate
        svg += '<g' + dim + ">" +
            '<g fill="url(#' + id + 'g)" stroke="' + m[3] + '" stroke-width="3" stroke-linejoin="round">' + shape + "</g>" +
            '<g fill="url(#' + id + 'f)" stroke="rgba(0,0,0,.35)" stroke-width="1.5" stroke-linejoin="round">' + inner + "</g>" +
            '<g fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1" stroke-dasharray="2 3"><circle cx="66" cy="66" r="26"/></g>';
        if (hidden) {
            svg += '<text x="66" y="80" text-anchor="middle" font-size="42" font-weight="700" fill="rgba(0,0,0,.55)" font-family="Cinzel, serif">?</text>';
        } else {
            svg += '<g transform="translate(42.5 42.5) scale(1.96)" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" color="rgba(0,0,0,.6)">' + BADGE_ICON[badge.id] + "</g>" +
                '<g transform="translate(42.5 41.2) scale(1.96)" fill="none" stroke="#fff6dc" stroke-opacity=".95" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" color="#fff6dc">' + BADGE_ICON[badge.id] + "</g>";
        }
        svg += '<circle cx="66" cy="66" r="44" fill="url(#' + id + 's)"/></g>';
        if (earned) {
            svg += '<g class="bm-glint"><path d="M92 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/></g>';
        }
        return svg + "</svg>";
    }
    const TIER_NAMES = { bronze: "Bronze", silver: "Silver", gold: "Gold", mythic: "Mythic" };

    // The record: what you have done in the Sanctum, in four views.
    function roomProgress() {
        const dev = devotion();
        const stars = ["initiate", "sorcerer", "supreme"].reduce(function (sum, key) { return sum + stat("stars_" + key); }, 0);
        const trials = [state.quiz, dev.done, runes().length >= RUNE_HINTS.length, state.supreme].filter(Boolean).length;
        return [
            ["Library", booksRead(), bookTotal()],
            ["The Circle", store.read("marvel-sanctum-rooms", []).indexOf("The Circle") !== -1 ? 1 : 0, 1],
            ["Chronicle", store.read("marvel-sanctum-seen", []).length, CHRONICLE.length],
            ["Relics", store.read("marvel-sanctum-relics", []).length, 3],
            ["Spells", store.read("marvel-sanctum-spelltypes", []).length, 4],
            ["Mirror", Math.min(stat("pictures"), 3), 3],
            ["Time Stone", stars, 9],
            ["Record", trials, 4]
        ];
    }
    function badgeCount() {
        return Object.keys(store.read("marvel-sanctum-badges", {})).length;
    }
    function allStars() {
        return ["initiate", "sorcerer", "supreme"].reduce(function (sum, key) { return sum + stat("stars_" + key); }, 0);
    }
    function dateText(ms) {
        return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }

    // The wheel: one segment for each room, filling as you complete it.
    function wheel(rows) {
        let svg = '<svg viewBox="-80 -4 560 408" role="group" aria-label="Your progress in each room of the Sanctum">';
        let sum = 0;
        rows.forEach(function (row, i) {
            const ratio = Math.min(1, row[1] / row[2]);
            sum += ratio;
            const a0 = i * 45 + 3;
            const mid = ((a0 + a0 + 39) / 2 - 90) * Math.PI / 180;
            // Labels on the sides start or end just outside the ring, so they never sit on top of it.
            const side = Math.cos(mid) > 0.6 ? "start" : Math.cos(mid) < -0.6 ? "end" : "middle";
            const reach = side === "middle" ? 183 : 172;
            const tx = (200 + reach * Math.cos(mid)).toFixed(1);
            const ty = (200 + reach * Math.sin(mid) + 4).toFixed(1);
            svg += '<g class="sx-seg" data-i="' + i + '" tabindex="0" role="button" aria-label="' + row[0] + ": " + row[1] + " of " + row[2] + '. Open this room.">' +
                "<title>" + row[0] + ": " + row[1] + " of " + row[2] + "</title>" +
                '<path class="sx-seg-track" d="' + arc(146, a0, a0 + 39) + '"/>' +
                (ratio > 0 ? '<path class="sx-seg-fill' + (ratio >= 1 ? " is-full" : "") + '" d="' + arc(146, a0, a0 + 39 * ratio) + '"/>' : "") +
                '<path class="sx-seg-hit" d="' + arc(146, a0, a0 + 39) + '"/>' +
                '<text x="' + tx + '" y="' + ty + '" text-anchor="' + side + '">' + row[0] + "</text></g>";
        });
        const percent = Math.round(sum / rows.length * 100);
        svg += '<text class="sx-wheel-pct" x="200" y="210" text-anchor="middle">' + percent + '%</text><text class="sx-wheel-sub" x="200" y="236" text-anchor="middle">of the Sanctum</text></svg>';
        const box = el("div", { className: "sx-wheel", innerHTML: svg });
        box.querySelectorAll(".sx-seg").forEach(function (seg) {
            const go = function () { if (goRoom) { goRoom(Number(seg.dataset.i)); } };
            seg.addEventListener("click", go);
            seg.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    go();
                }
            });
        });
        return box;
    }

    // Paints the certificate (wide) or the phone picture (tall) in one of three looks.
    const CERT_LOOKS = {
        parchment: { name: "Parchment", bg: ["#f8ebc8", "#e2c487"], gold: "#c98a2c", ink: "#3a2208", soft: "#6b4a1f", grain: "90,50,10", fibre: "120,80,30", vignette: 0.16,
            metal: ["#7a4f12", "#e9b45a", "#fff3c4", "#c98a2c", "#6e4410", "#d9a040"], ribbon: "#9c1d24", titleFoil: false },
        midnight: { name: "Midnight", bg: ["#1d1340", "#07040f"], gold: "#ffc766", ink: "#f4ead2", soft: "#cdbf9c", grain: "255,200,100", fibre: "255,210,140", vignette: 0.4,
            metal: ["#7a4f12", "#e9b45a", "#fff3c4", "#c98a2c", "#6e4410", "#ffc766"], ribbon: "#5b2b9c", titleFoil: true },
        doom: { name: "Doom", bg: ["#0e2a1a", "#050f09"], gold: "#3de673", ink: "#dcefe3", soft: "#9dc7ae", grain: "61,230,115", fibre: "120,255,170", vignette: 0.4,
            metal: ["#0b4a28", "#35d672", "#d8ffe6", "#1fa655", "#0b4a28", "#3de673"], ribbon: "#0e5a30", titleFoil: true }
    };

    // Loads a picture; resolves to null if it cannot be loaded.
    function loadPicture(src) {
        return new Promise(function (resolve) {
            const img = new Image();
            img.onload = function () { resolve(img); };
            img.onerror = function () { resolve(null); };
            img.src = src;
        });
    }
    // The medals from the Badges view, painted onto a canvas (earned ones lit, the rest dimmed).
    async function drawMedalRow(c, cx, y, W) {
        const got = store.read("marvel-sanctum-badges", {});
        const each = Math.min(78, (W * 0.88) / BADGES.length);
        const imgs = await Promise.all(BADGES.map(function (badge) {
            const earned = Boolean(got[badge.id]);
            const svg = medalSvg(badge, earned, Boolean(badge.secret) && !earned, 0).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="264" height="312" ');
            return loadPicture("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
        }));
        const h = each * 156 / 132;
        let x = cx - each * BADGES.length / 2;
        BADGES.forEach(function (badge, n) {
            const earned = Boolean(got[badge.id]);
            if (imgs[n]) {
                c.save();
                c.globalAlpha = earned ? 1 : 0.4;
                if (earned) {
                    c.shadowColor = "rgba(255,200,90,0.55)";
                    c.shadowBlur = 14;
                }
                c.drawImage(imgs[n], x, y - h / 2, each, h);
                c.restore();
            }
            x += each;
        });
    }

    const BEBAS = function (px) { return "400 " + px + 'px "Bebas Neue", Impact, "Arial Narrow", sans-serif'; };

    // ---------- Throne of Doom: Doom himself looms out of the dark, with the words set beside him ----------
    const THRONE_BG = "#070d0a";
    // The hooded figure, cropped to fill a box, lit green and melting into the dark on the chosen sides.
    function throneBackground(c, W, H) {
        c.fillStyle = THRONE_BG;
        c.fillRect(0, 0, W, H);
        for (let n = 0; n < W * H / 900; n += 1) {
            c.fillStyle = "rgba(125,255,176," + (Math.random() * 0.035) + ")";
            c.fillRect(Math.random() * W, Math.random() * H, 2, 2);
        }
    }
    // Doom's silhouette: his emblem, drawn large and glowing, with rays behind it, fading into the dark.
    function doomFigure(c, img, x, y, w, h, fade) {
        c.save();
        c.beginPath();
        c.rect(x, y, w, h);
        c.clip();
        const size = Math.min(w, h) * (fade === "bottom" ? 0.78 : 0.86);
        const cx = x + w / 2;
        const cy = fade === "bottom" ? y + h * 0.46 : y + h * 0.5;
        const glow = c.createRadialGradient(cx, cy, size * 0.1, cx, cy, size * 1.1);
        glow.addColorStop(0, "rgba(61,230,115,0.4)");
        glow.addColorStop(1, "rgba(61,230,115,0)");
        c.fillStyle = glow;
        c.fillRect(x, y, w, h);
        c.save();
        c.translate(cx, cy);
        c.globalCompositeOperation = "lighter";
        for (let s = 0; s < 24; s += 1) {
            const a = s / 24 * Math.PI * 2;
            const width = 0.05 + (s % 3) * 0.02;
            const g = c.createLinearGradient(0, 0, Math.cos(a) * size, Math.sin(a) * size);
            g.addColorStop(0, "rgba(61,230,115,0.18)");
            g.addColorStop(1, "rgba(61,230,115,0)");
            c.fillStyle = g;
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(Math.cos(a - width) * size, Math.sin(a - width) * size);
            c.lineTo(Math.cos(a + width) * size, Math.sin(a + width) * size);
            c.closePath();
            c.fill();
        }
        c.restore();
        if (img) {
            c.shadowColor = "rgba(61,230,115,0.9)";
            c.shadowBlur = size * 0.12;
            c.drawImage(img, cx - size / 2, cy - size / 2, size, size);
            c.shadowBlur = 0;
        }
        const fadeEdge = function (x0, y0, x1, y1, from) {
            const g = c.createLinearGradient(x0, y0, x1, y1);
            g.addColorStop(from, "rgba(7,13,10,0)");
            g.addColorStop(1, "rgba(7,13,10,1)");
            c.fillStyle = g;
            c.fillRect(x, y, w, h);
        };
        if (fade === "right") {
            fadeEdge(x, y, x + w, y, 0.7);
        } else if (fade === "bottom") {
            fadeEdge(x, y, x, y + h, 0.78);
        }
        c.restore();
    }
    function throneFrame(c, W, H, m) {
        c.strokeStyle = "rgba(61,230,115,0.35)";
        c.lineWidth = 1.5;
        c.strokeRect(m, m, W - m * 2, H - m * 2);
        c.strokeStyle = "#3de673";
        c.lineWidth = 4;
        c.shadowColor = "rgba(61,230,115,0.7)";
        c.shadowBlur = 12;
        const len = Math.min(70, Math.min(W, H) * 0.07);
        [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(function (k) {
            c.beginPath();
            c.moveTo(k[0], k[1] + k[3] * len);
            c.lineTo(k[0], k[1]);
            c.lineTo(k[0] + k[2] * len, k[1]);
            c.stroke();
        });
        c.shadowBlur = 0;
    }
    function throneTitle(c, y1, y2, x, size, maxW) {
        let s = size;
        c.font = BEBAS(s);
        c.letterSpacing = "6px";
        while (c.measureText("SORCERER").width > maxW && s > 30) {
            s -= 4;
            c.font = BEBAS(s);
        }
        c.textAlign = "center";
        [["SORCERER", y1], ["SUPREME", y2]].forEach(function (row, n) {
            const g = c.createLinearGradient(0, row[1] - s, 0, row[1] + s * 0.1);
            (n ? ["#bfffd6", "#35d672", "#1fa655"] : ["#ffffff", "#bfffd6", "#5fe08c"]).forEach(function (col, k) { g.addColorStop(k / 2, col); });
            c.shadowColor = "rgba(61,230,115,0.55)";
            c.shadowBlur = 28;
            c.fillStyle = g;
            c.fillText(row[0], x, row[1]);
            c.shadowBlur = 0;
        });
        c.letterSpacing = "0px";
        return s;
    }
    function throneStats(c, items, x, y, spread, px) {
        c.textAlign = "center";
        items.forEach(function (it, n) {
            const cx = x + (n - (items.length - 1) / 2) * spread;
            c.font = BEBAS(px);
            c.fillStyle = "#eafff2";
            c.fillText(it[0], cx, y);
            c.fillStyle = "#6fb88c";
            c.font = "700 " + Math.max(12, Math.round(px * 0.27)) + "px Inter, Arial, sans-serif";
            c.letterSpacing = "2.5px";
            c.fillText(it[1].toUpperCase(), cx, y + px * 0.42);
            c.letterSpacing = "0px";
            if (n) {
                c.strokeStyle = "rgba(61,230,115,0.35)";
                c.lineWidth = 1;
                c.beginPath();
                c.moveTo(cx - spread / 2, y - px * 0.6);
                c.lineTo(cx - spread / 2, y + px * 0.5);
                c.stroke();
            }
        });
    }
    function throneName(c, name, x, y, px, maxW) {
        let s = px;
        c.font = BEBAS(s);
        c.letterSpacing = "7px";
        while (c.measureText(name).width > maxW && s > 24) {
            s -= 3;
            c.font = BEBAS(s);
        }
        c.textAlign = "center";
        c.fillStyle = "#ffffff";
        c.fillText(name, x, y);
        const w = c.measureText(name).width;
        c.letterSpacing = "0px";
        c.fillStyle = "#3de673";
        c.fillRect(x - Math.min(w / 2, 150), y + s * 0.2, Math.min(w, 300), 3);
    }
    function throneKicker(c, x, y, px, text) {
        c.textAlign = "center";
        c.font = "700 " + px + "px Inter, Arial, sans-serif";
        c.letterSpacing = Math.round(px * 0.28) + "px";
        c.fillStyle = "#6fb88c";
        c.fillText(text, x, y);
        c.letterSpacing = "0px";
    }
    function throneCta(c, text, x, y, px) {
        c.font = BEBAS(px);
        c.letterSpacing = "5px";
        const w = c.measureText(text).width + px * 2.4;
        const h = px * 1.9;
        c.fillStyle = "#3de673";
        c.shadowColor = "rgba(61,230,115,0.75)";
        c.shadowBlur = 24;
        c.beginPath();
        c.roundRect ? c.roundRect(x - w / 2, y - h * 0.68, w, h, 8) : c.rect(x - w / 2, y - h * 0.68, w, h);
        c.fill();
        c.shadowBlur = 0;
        c.fillStyle = "#03140a";
        c.textAlign = "center";
        c.fillText(text, x, y);
        c.letterSpacing = "0px";
    }

    async function drawThroneCertificate(canvas, name) {
        try {
            if (document.fonts && document.fonts.load) {
                await document.fonts.load('400 80px "Bebas Neue"');
                await document.fonts.load("500 30px Cinzel");
            }
        } catch (error) {
            // Falls back to a heavy sans-serif.
        }
        const c = canvas.getContext("2d");
        const W = canvas.width;
        const H = canvas.height;
        const img = await loadPicture("assets/images/brand/doom-emblem.webp");
        throneBackground(c, W, H);
        doomFigure(c, img, 0, 0, 640, H, "right");
        throneFrame(c, W, H, 34);
        const tx = 990;
        throneKicker(c, tx, 112, 17, "BY DECREE OF DOCTOR DOOM");
        throneTitle(c, 282, 424, tx, 172, 720);
        c.fillStyle = "#8fb8a0";
        c.font = '500 22px Cinzel, "Times New Roman", serif';
        c.textAlign = "center";
        c.fillText("This certifies that", tx, 500);
        throneName(c, name.toUpperCase().slice(0, 22), tx, 586, 88, 640);
        c.fillStyle = "#dcefe3";
        c.font = '500 23px Cinzel, "Times New Roman", serif';
        c.fillText("passed the trials of Knowledge, Devotion and the Eye,", tx, 660);
        c.fillText("and broke the Time Stone loop.", tx, 696);
        throneStats(c, [[badgeCount() + "/" + BADGES.length, "badges"], [allStars() + "/9", "loop stars"], [booksRead() + "/" + bookTotal(), "books"]], tx, 790, 210, 54);
        // signature and date
        const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
        c.strokeStyle = "rgba(125,255,176,0.5)";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(tx - 300, 884);
        c.lineTo(tx - 40, 884);
        c.moveTo(tx + 40, 884);
        c.lineTo(tx + 300, 884);
        c.stroke();
        c.font = 'italic 46px "Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive';
        c.fillStyle = "#9fffc4";
        c.fillText("Victor von Doom", tx - 170, 872);
        c.font = '500 21px Cinzel, "Times New Roman", serif';
        c.fillStyle = "#dcefe3";
        c.fillText(today, tx + 170, 872);
        c.fillStyle = "#6fb88c";
        c.font = "700 13px Inter, Arial, sans-serif";
        c.letterSpacing = "3px";
        c.fillText("RULER OF LATVERIA", tx - 170, 912);
        c.fillText("DAY OF THE TRIALS", tx + 170, 912);
        c.letterSpacing = "0px";
        c.globalAlpha = 0.55;
        c.fillStyle = "#cfd9d2";
        c.font = "500 12px Inter, Arial, sans-serif";
        c.fillText("A fan-made keepsake. Not an official document.", tx, 944);
        c.globalAlpha = 1;
    }

    const THRONE = {
        story: { fig: [0, 0, 1080, 1100, "bottom"], kicker: [960, 21], title: [1135, 1275, 190], name: [1375, 80], stats: [1490, 64, 270], medals: 1600, cta: 1745, url: 1812, text: 0.5 },
        portrait: { fig: [0, 0, 1080, 690, "bottom"], kicker: [610, 19], title: [752, 862, 132], name: [940, 60], stats: [1030, 50, 250], medals: 1135, cta: 1233, url: 1275, text: 0.5 },
        post: { fig: [0, 0, 500, 1080, "right"], kicker: [150, 18], title: [320, 436, 124], name: [528, 56], stats: [640, 50, 170], medals: 0, cta: 790, url: 850, text: 0.72 },
        x: { fig: [0, 0, 640, 900, "right"], kicker: [135, 19], title: [300, 430, 140], name: [530, 62], stats: [650, 54, 200], medals: 0, cta: 770, url: 830, text: 0.7 }
    };

    async function drawThroneShare(canvas, key, name) {
        const f = SHARE_FORMATS[key];
        canvas.width = f.w;
        canvas.height = f.h;
        try {
            if (document.fonts && document.fonts.load) {
                await document.fonts.load('400 80px "Bebas Neue"');
                await document.fonts.load("700 30px Cinzel");
            }
        } catch (error) {
            // Falls back to a heavy sans-serif.
        }
        const c = canvas.getContext("2d");
        const W = f.w;
        const H = f.h;
        const L = THRONE[key];
        const img = await loadPicture("assets/images/brand/doom-emblem.webp");
        throneBackground(c, W, H);
        doomFigure(c, img, L.fig[0], L.fig[1], L.fig[2], L.fig[3], L.fig[4]);
        throneFrame(c, W, H, Math.round(Math.min(W, H) * 0.035));
        const tx = W * L.text;
        const maxText = key === "post" ? W * 0.5 : key === "x" ? W * 0.45 : W * 0.84;
        throneKicker(c, tx, L.kicker[0], L.kicker[1], "BY DECREE OF DOCTOR DOOM");
        throneTitle(c, L.title[0], L.title[1], tx, L.title[2], maxText);
        throneName(c, name.toUpperCase().slice(0, 24), tx, L.name[0], L.name[1], maxText);
        throneStats(c, [[badgeCount() + "/" + BADGES.length, "badges"], [allStars() + "/9", "loop stars"], [booksRead() + "/" + bookTotal(), "books"]], tx, L.stats[0], L.stats[2], L.stats[1]);
        if (L.medals) {
            await drawMedalRow(c, tx, L.medals, W);
        }
        const cs = Math.round(L.title[2] * 0.24);
        throneCta(c, "FIND DOOM'S SANCTUM", tx, L.cta, cs);
        c.globalAlpha = 0.8;
        c.fillStyle = "#eafff2";
        c.textAlign = "center";
        c.font = "500 " + Math.round(cs * 0.55) + "px Inter, Arial, sans-serif";
        c.fillText(SHARE_URL, tx, L.url);
        c.globalAlpha = 1;
    }

    function drawDoomCertificate(canvas, name) {
        return drawThroneCertificate(canvas, name);
    }
    function drawDoomShare(canvas, key, name) {
        return drawThroneShare(canvas, key, name);
    }

    // The certificate is painted in code: a metal frame, a guilloche band, foil lettering, a signature and a seal.
    async function drawCertificate(canvas, look, tall, name) {
        try {
            if (document.fonts && document.fonts.load) {
                await document.fonts.load("700 80px Cinzel");
                await document.fonts.load("500 30px Cinzel");
            }
        } catch (error) {
            // Falls back to a serif font.
        }
        const c = canvas.getContext("2d");
        const W = canvas.width;
        const H = canvas.height;
        if (look === "doom") {
            return drawDoomCertificate(canvas, name);
        }
        const pal = CERT_LOOKS[look];
        const serif = function (weight, px) { return weight + " " + px + 'px Cinzel, "Times New Roman", serif'; };
        const script = function (px) { return "italic " + px + 'px "Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive'; };
        const metal = function (x0, y0, x1, y1) {
            const g = c.createLinearGradient(x0, y0, x1, y1);
            pal.metal.forEach(function (colour, n) { g.addColorStop(n / (pal.metal.length - 1), colour); });
            return g;
        };

        // paper: base, fibres, grain, and a soft dark edge
        const bg = c.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, pal.bg[0]);
        bg.addColorStop(1, pal.bg[1]);
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.lineWidth = 1;
        for (let n = 0; n < W * H / 3000; n += 1) {
            const x = Math.random() * W;
            const yy = Math.random() * H;
            const len = 10 + Math.random() * 40;
            const ang = Math.random() * Math.PI;
            c.strokeStyle = "rgba(" + pal.fibre + "," + (0.03 + Math.random() * 0.07) + ")";
            c.beginPath();
            c.moveTo(x, yy);
            c.lineTo(x + Math.cos(ang) * len, yy + Math.sin(ang) * len);
            c.stroke();
        }
        for (let n = 0; n < W * H / 120; n += 1) {
            c.fillStyle = "rgba(" + pal.grain + "," + (Math.random() * 0.07) + ")";
            c.fillRect(Math.random() * W, Math.random() * H, 2, 2);
        }
        const vig = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, "rgba(0,0,0," + pal.vignette + ")");
        c.fillStyle = vig;
        c.fillRect(0, 0, W, H);

        // the big mandala behind the writing
        const cy = tall ? H * 0.42 : H * 0.45;
        const scale = tall ? 1.05 : 1;
        c.save();
        c.translate(W / 2, cy);
        c.globalAlpha = 0.13;
        c.strokeStyle = pal.gold;
        c.lineWidth = 2;
        [340, 312, 262, 200, 150].forEach(function (r) {
            c.beginPath();
            c.arc(0, 0, r * scale, 0, Math.PI * 2);
            c.stroke();
        });
        for (let s = 0; s < 36; s += 1) {
            c.rotate(Math.PI / 18);
            c.beginPath();
            c.moveTo(150 * scale, 0);
            c.lineTo(340 * scale, 0);
            c.stroke();
        }
        c.beginPath();
        for (let s = 0; s < 10; s += 1) {
            const a = s / 10 * Math.PI * 2;
            const r = (s % 2 ? 120 : 250) * scale;
            c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.closePath();
        c.stroke();
        c.restore();

        // frame: a metal border, a thin inner line and ornate corners
        c.strokeStyle = metal(0, 0, W, H);
        c.lineWidth = 12;
        c.strokeRect(34, 34, W - 68, H - 68);
        c.lineWidth = 2;
        c.strokeStyle = pal.gold;
        c.strokeRect(58, 58, W - 116, H - 116);
        const corner = function (x, yc, fx, fy) {
            c.save();
            c.translate(x, yc);
            c.scale(fx, fy);
            c.strokeStyle = metal(0, 0, 90, 90);
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(0, 96);
            c.lineTo(0, 34);
            c.quadraticCurveTo(0, 0, 34, 0);
            c.lineTo(96, 0);
            c.stroke();
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(14, 70);
            c.lineTo(14, 40);
            c.quadraticCurveTo(14, 14, 40, 14);
            c.lineTo(70, 14);
            c.stroke();
            c.beginPath();
            c.moveTo(40, 40);
            c.bezierCurveTo(60, 38, 62, 62, 82, 58);
            c.moveTo(40, 40);
            c.bezierCurveTo(38, 60, 62, 62, 58, 82);
            c.stroke();
            c.fillStyle = metal(0, 0, 40, 40);
            c.beginPath();
            c.arc(40, 40, 7, 0, Math.PI * 2);
            c.fill();
            c.restore();
        };
        corner(58, 58, 1, 1);
        corner(W - 58, 58, -1, 1);
        corner(58, H - 58, 1, -1);
        corner(W - 58, H - 58, -1, -1);

        // guilloche: three woven waves along the top and bottom
        const band = function (yc) {
            c.lineWidth = 1.2;
            for (let k = 0; k < 3; k += 1) {
                c.strokeStyle = "rgba(" + (look === "parchment" ? "150,100,30" : look === "doom" ? "61,230,115" : "255,199,102") + ",0.4)";
                c.beginPath();
                for (let x = 190; x <= W - 190; x += 4) {
                    const t = (x - 190) / 46;
                    c.lineTo(x, yc + Math.sin(t + k * 2.1) * 9);
                }
                c.stroke();
            }
        };
        band(H * 0.062);

        // emblem
        const emblem = new Image();
        emblem.src = "assets/images/sanctum/doctor-strange-emblem.webp";
        const size = tall ? 250 : 128;
        const emblemTop = tall ? H * 0.1 : 96;
        try {
            await emblem.decode();
            c.drawImage(emblem, W / 2 - size / 2, emblemTop, size, size);
        } catch (error) {
            // The certificate is still fine without the symbol.
        }

        c.textAlign = "center";
        const L = tall
            ? { kicker: 590, title: 706, rule: 758, certifies: 838, name: 948, under: 988, body1: 1070, body2: 1116, panel: 1186, panelH: 112, seal: 1468, sig: 1640, sigLabel: 1678, fine: 1790, sigX: [290, 790] }
            : { kicker: 262, title: 350, rule: 388, certifies: 448, name: 542, under: 574, body1: 630, body2: 672, panel: 686, panelH: 56, seal: 808, sig: 852, sigLabel: 880, fine: 924, sigX: [330, 1070] };
        const fit = function (value, weight, px, maxWidth) {
            let s = px;
            c.font = serif(weight, s);
            while (c.measureText(value).width > maxWidth && s > 20) {
                s -= 2;
                c.font = serif(weight, s);
            }
            return s;
        };
        const foil = function (value, x, baseline, weight, px) {
            const s = fit(value, weight, px, W * 0.78);
            c.font = serif(weight, s);
            const g = c.createLinearGradient(0, baseline - s, 0, baseline + s * 0.25);
            pal.metal.forEach(function (colour, n) { g.addColorStop(n / (pal.metal.length - 1), colour); });
            c.shadowColor = "rgba(0,0,0,0.35)";
            c.shadowBlur = 4;
            c.shadowOffsetY = 2;
            c.fillStyle = g;
            c.fillText(value, x, baseline);
            c.shadowColor = "transparent";
        };
        const line = function (value, baseline, font, colour) {
            c.font = font;
            c.fillStyle = colour;
            c.fillText(value, W / 2, baseline);
        };
        const diamondRule = function (yc, half) {
            c.strokeStyle = pal.gold;
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(W / 2 - half, yc);
            c.lineTo(W / 2 - 16, yc);
            c.moveTo(W / 2 + 16, yc);
            c.lineTo(W / 2 + half, yc);
            c.stroke();
            c.fillStyle = metal(W / 2 - 8, yc - 8, W / 2 + 8, yc + 8);
            c.beginPath();
            c.moveTo(W / 2, yc - 8);
            c.lineTo(W / 2 + 8, yc);
            c.lineTo(W / 2, yc + 8);
            c.lineTo(W / 2 - 8, yc);
            c.closePath();
            c.fill();
        };

        line("THE SANCTUM SANCTORUM  ·  177A BLEECKER STREET", L.kicker, serif(500, tall ? 24 : 26), pal.gold);
        if (pal.titleFoil) {
            foil("SORCERER SUPREME", W / 2, L.title, 700, tall ? 82 : 96);
        } else {
            c.shadowColor = "rgba(255,240,190,0.7)";
            c.shadowOffsetY = 2;
            line("SORCERER SUPREME", L.title, serif(700, fit("SORCERER SUPREME", 700, tall ? 82 : 96, W * 0.78)), pal.ink);
            c.shadowColor = "transparent";
        }
        diamondRule(L.rule, tall ? 330 : 360);
        line("This certifies that", L.certifies, serif(500, tall ? 30 : 32), pal.soft);
        foil(name.toUpperCase().slice(0, 24), W / 2, L.name, 700, tall ? 74 : 84);
        c.strokeStyle = metal(W / 2 - 260, 0, W / 2 + 260, 0);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(W / 2 - 260, L.under);
        c.quadraticCurveTo(W / 2, L.under + 14, W / 2 + 260, L.under);
        c.stroke();
        line("passed the trials of Knowledge, Devotion and the Eye,", L.body1, serif(500, tall ? 26 : 28), pal.ink);
        line("and broke the Time Stone loop.", L.body2, serif(500, tall ? 26 : 28), pal.ink);

        // a small framed panel with the numbers
        const panelW = tall ? W - 260 : 880;
        const px0 = W / 2 - panelW / 2;
        c.fillStyle = look === "parchment" ? "rgba(255,248,224,0.45)" : "rgba(255,255,255,0.06)";
        c.strokeStyle = pal.gold;
        c.lineWidth = 1.5;
        c.beginPath();
        c.roundRect ? c.roundRect(px0, L.panel, panelW, L.panelH, 10) : c.rect(px0, L.panel, panelW, L.panelH);
        c.fill();
        c.stroke();
        const stats = "Badges " + badgeCount() + " of " + BADGES.length + "   ·   Loop stars " + allStars() + " of 9   ·   Books " + booksRead() + " of " + bookTotal() + "   ·   Spells " + stat("spells");
        if (tall) {
            line("Badges " + badgeCount() + " of " + BADGES.length + "   ·   Loop stars " + allStars() + " of 9", L.panel + 44, serif(500, 24), pal.gold);
            line("Books " + booksRead() + " of " + bookTotal() + "   ·   Spells " + stat("spells"), L.panel + 86, serif(500, 24), pal.gold);
        } else {
            line(stats, L.panel + 36, serif(500, 22), pal.gold);
        }

        // signatures
        const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
        c.strokeStyle = pal.soft;
        c.lineWidth = 1.5;
        L.sigX.forEach(function (x) {
            c.beginPath();
            c.moveTo(x - 150, L.sig);
            c.lineTo(x + 150, L.sig);
            c.stroke();
        });
        c.fillStyle = pal.ink;
        c.font = script(tall ? 44 : 46);
        c.fillText("Stephen Strange", L.sigX[0], L.sig - 10);
        c.font = serif(500, tall ? 24 : 26);
        c.fillText(DOOM ? "By leave of Doom" : today, L.sigX[1], L.sig - 12);
        c.fillStyle = pal.soft;
        c.font = serif(500, 16);
        c.fillText("MASTER OF THE MYSTIC ARTS", L.sigX[0], L.sigLabel);
        c.fillText(DOOM ? today.toUpperCase() : "DAY OF THE TRIALS", L.sigX[1], L.sigLabel);

        // the seal: two ribbons, a scalloped gold disc, writing round the rim and the symbol in the middle
        const sx = W / 2;
        const sy = L.seal;
        const R = tall ? 78 : 62;
        c.fillStyle = pal.ribbon;
        [[-1, -0.35], [1, 0.35]].forEach(function (s) {
            c.beginPath();
            c.moveTo(sx + s[0] * 8, sy + R * 0.5);
            c.lineTo(sx + s[0] * 8 + s[1] * 60 - 22, sy + R * 1.65);
            c.lineTo(sx + s[0] * 8 + s[1] * 60, sy + R * 1.4);
            c.lineTo(sx + s[0] * 8 + s[1] * 60 + 22, sy + R * 1.65);
            c.lineTo(sx + s[0] * 8 + 26, sy + R * 0.5);
            c.closePath();
            c.fill();
        });
        c.beginPath();
        for (let s = 0; s < 36; s += 1) {
            const a = s / 36 * Math.PI * 2;
            const r = s % 2 ? R : R * 0.92;
            c.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        }
        c.closePath();
        c.fillStyle = metal(sx - R, sy - R, sx + R, sy + R);
        c.shadowColor = "rgba(0,0,0,0.45)";
        c.shadowBlur = 12;
        c.shadowOffsetY = 4;
        c.fill();
        c.shadowColor = "transparent";
        c.strokeStyle = "rgba(0,0,0,0.35)";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(sx, sy, R * 0.8, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.arc(sx, sy, R * 0.58, 0, Math.PI * 2);
        c.stroke();
        const ring = "SANCTUM SANCTORUM ✦ SORCERER SUPREME ✦ ";
        c.save();
        c.translate(sx, sy);
        c.font = serif(700, tall ? 11 : 10);
        c.fillStyle = "rgba(40,20,0,0.75)";
        for (let s = 0; s < ring.length; s += 1) {
            c.save();
            c.rotate(s / ring.length * Math.PI * 2 - Math.PI / 2);
            c.fillText(ring.charAt(s), 0, -R * 0.68);
            c.restore();
        }
        c.restore();
        try {
            c.drawImage(emblem, sx - R * 0.42, sy - R * 0.42, R * 0.84, R * 0.84);
        } catch (error) {
            // The seal is still fine without the symbol.
        }
        c.globalAlpha = 0.65;
        line("A fan-made keepsake. Not an official document.", L.fine, "500 15px Inter, Arial, sans-serif", pal.soft);
        c.globalAlpha = 1;
    }
    // Pictures for social media: a bold, dark design in four shapes.
    const SHARE_FORMATS = {
        story: { label: "Instagram Story", w: 1080, h: 1920 },
        post: { label: "Instagram or Facebook post", w: 1080, h: 1080 },
        portrait: { label: "Portrait post", w: 1080, h: 1350 },
        x: { label: "X post", w: 1600, h: 900 }
    };
    const SHARE_LOOKS = {
        parchment: { bg: ["#341a07", "#0b0503"], glow: "255,179,71", hot: "#ffd98a", text: "#fff3d6" },
        midnight: { bg: ["#2f1d70", "#07040f"], glow: "168,130,255", hot: "#ffc766", text: "#f4ead2" },
        doom: { bg: ["#0f3b23", "#020a05"], glow: "61,230,115", hot: "#bfffd6", text: "#eafff2" }
    };
    const SHARE_LAYOUT = {
        story: { cx: 0.5, cy: 0.255, R: 270, tx: 0.5, head: 0.53, head2: 0.605, sub: 0.662, name: 0.708, chips: 0.762, badges: 0.815, cta: 0.89, tags: 0.958, hs: 150 },
        post: { cx: 0.5, cy: 0.25, R: 150, tx: 0.5, head: 0.54, head2: 0.64, sub: 0.7, name: 0.76, chips: 0.82, badges: 0, cta: 0.885, tags: 0, hs: 104 },
        portrait: { cx: 0.5, cy: 0.26, R: 200, tx: 0.5, head: 0.55, head2: 0.62, sub: 0.665, name: 0.713, chips: 0.768, badges: 0.826, cta: 0.915, tags: 0, hs: 122 },
        x: { cx: 0.21, cy: 0.5, R: 250, tx: 0.65, head: 0.3, head2: 0.46, sub: 0.575, name: 0.665, chips: 0.75, badges: 0, cta: 0.84, tags: 0, hs: 108 }
    };
    const SHARE_URL = "scythe-marvel-fansite.vercel.app";

    function shareCaption() {
        return "I broke Dormammu's loop and became the Sorcerer Supreme in the Sanctum Sanctorum. Think you can find the way in? #SanctumSanctorum #DoctorStrange #Marvel https://" + SHARE_URL;
    }

    async function drawShare(canvas, key, look, name) {
        if (look === "doom") {
            return drawDoomShare(canvas, key, name);
        }
        const f = SHARE_FORMATS[key];
        canvas.width = f.w;
        canvas.height = f.h;
        try {
            if (document.fonts && document.fonts.load) {
                await document.fonts.load("700 80px Cinzel");
                await document.fonts.load("500 30px Cinzel");
            }
        } catch (error) {
            // Falls back to a serif font.
        }
        const c = canvas.getContext("2d");
        const W = f.w;
        const H = f.h;
        const pal = SHARE_LOOKS[look] || SHARE_LOOKS.parchment;
        const L = SHARE_LAYOUT[key];
        const cx = W * L.cx;
        const cy = H * L.cy;
        const R = L.R;
        const tx = W * L.tx;
        const ext = key === "x" ? 1 : 0.88;
        const serif = function (weight, px) { return weight + " " + px + 'px Cinzel, "Times New Roman", serif'; };
        const glow = function (a) { return "rgba(" + pal.glow + "," + a + ")"; };

        // background: deep gradient, a glow behind the portal, a halftone fade at the bottom
        const bg = c.createLinearGradient(0, 0, W * 0.3, H);
        bg.addColorStop(0, pal.bg[0]);
        bg.addColorStop(1, pal.bg[1]);
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        const halo = c.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 2.6);
        halo.addColorStop(0, glow(0.5));
        halo.addColorStop(1, glow(0));
        c.fillStyle = halo;
        c.fillRect(0, 0, W, H);
        const dot = Math.max(14, Math.round(W / 60));
        for (let yy = H * 0.72; yy < H; yy += dot) {
            for (let xx = 0; xx < W + dot; xx += dot) {
                const t = (yy - H * 0.72) / (H * 0.28);
                c.fillStyle = glow(0.05 + 0.1 * t);
                c.beginPath();
                c.arc(xx + ((Math.round(yy / dot) % 2) ? dot / 2 : 0), yy, 1.2 + 3.2 * t, 0, Math.PI * 2);
                c.fill();
            }
        }

        // the kaleidoscope: rings and spokes that look like a loop of time
        c.save();
        c.translate(cx, cy);
        c.globalCompositeOperation = "lighter";
        c.lineCap = "round";
        [1.62 * ext, 1.42 * ext, 1.22 * ext].forEach(function (k, n) {
            c.strokeStyle = glow(0.3 - n * 0.06);
            c.lineWidth = 3;
            c.setLineDash(n === 1 ? [4, 14] : []);
            c.beginPath();
            c.arc(0, 0, R * k, 0, Math.PI * 2);
            c.stroke();
        });
        c.setLineDash([]);
        for (let s = 0; s < 60; s += 1) {
            const a = s / 60 * Math.PI * 2;
            const long = s % 5 === 0;
            c.strokeStyle = glow(long ? 0.5 : 0.22);
            c.lineWidth = long ? 4 : 2;
            c.beginPath();
            c.moveTo(Math.cos(a) * R * 1.06, Math.sin(a) * R * 1.06);
            c.lineTo(Math.cos(a) * R * (long ? 1.62 : 1.42) * ext, Math.sin(a) * R * (long ? 1.62 : 1.42) * ext);
            c.stroke();
        }
        c.beginPath();
        for (let s = 0; s < 16; s += 1) {
            const a = s / 16 * Math.PI * 2 - Math.PI / 2;
            const r = s % 2 ? R * 0.72 : R * 1.22;
            c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.closePath();
        c.strokeStyle = glow(0.35);
        c.lineWidth = 3;
        c.stroke();
        c.restore();

        // sparks
        for (let s = 0; s < 120; s += 1) {
            const sx = Math.random() * W;
            const sy = Math.random() * H;
            const r = 1 + Math.random() * 3.2;
            const g = c.createRadialGradient(sx, sy, 0, sx, sy, r * 4);
            g.addColorStop(0, glow(0.8));
            g.addColorStop(1, glow(0));
            c.fillStyle = g;
            c.fillRect(sx - r * 4, sy - r * 4, r * 8, r * 8);
        }

        // the portal: a dark disc, a metal ring, and the symbol
        const disc = c.createRadialGradient(cx, cy, 0, cx, cy, R);
        disc.addColorStop(0, "rgba(0,0,0,0.9)");
        disc.addColorStop(0.7, "rgba(0,0,0,0.75)");
        disc.addColorStop(1, glow(0.35));
        c.fillStyle = disc;
        c.beginPath();
        c.arc(cx, cy, R, 0, Math.PI * 2);
        c.fill();
        const ring = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
        const ringColours = look === "doom"
            ? ["#0b4a28", "#35d672", "#d8ffe6", "#1fa655", "#0b4a28", "#35d672"]
            : ["#7a4f12", "#e9b45a", "#fff3c4", "#c98a2c", "#6e4410", "#e9b45a"];
        ringColours.forEach(function (col, n) { ring.addColorStop(n / 5, col); });
        c.strokeStyle = ring;
        c.lineWidth = Math.max(12, R * 0.06);
        c.shadowColor = glow(0.9);
        c.shadowBlur = 40;
        c.beginPath();
        c.arc(cx, cy, R, 0, Math.PI * 2);
        c.stroke();
        c.shadowBlur = 0;
        const emblem = new Image();
        emblem.src = "assets/images/sanctum/doctor-strange-emblem.webp";
        try {
            await emblem.decode();
            c.save();
            c.shadowColor = look === "doom" ? "rgba(61,230,115,0.9)" : "rgba(255,110,90,0.9)";
            c.shadowBlur = 50;
            if (look === "doom") {
                c.filter = "hue-rotate(150deg) saturate(1.3)";
            }
            c.drawImage(emblem, cx - R * 0.62, cy - R * 0.62, R * 1.24, R * 1.24);
            c.restore();
        } catch (error) {
            // The picture is still fine without the symbol.
        }

        // text
        c.textAlign = "center";
        const fit = function (value, weight, px, maxWidth) {
            let s = px;
            c.font = serif(weight, s);
            while (c.measureText(value).width > maxWidth && s > 18) {
                s -= 2;
                c.font = serif(weight, s);
            }
            return s;
        };
        const maxText = key === "x" ? W * 0.62 : W * 0.86;
        const foilGradient = function (yy, size) {
            const g = c.createLinearGradient(0, yy - size, 0, yy + size * 0.2);
            const stops = look === "doom" ? ["#d8ffe6", "#35d672", "#1fa655", "#d8ffe6"] : ["#fff3c4", "#e9b45a", "#c98a2c", "#fff3c4"];
            stops.forEach(function (col, n) { g.addColorStop(n / 3, col); });
            return g;
        };
        // the headline repeats and fades upward, like a loop of time
        const echo = function (value, yy) {
            const size = fit(value, 700, L.hs, maxText);
            c.font = serif(700, size);
            for (let n = 3; n >= 1; n -= 1) {
                c.fillStyle = glow(0.34 - n * 0.09);
                c.fillText(value, tx, yy - n * size * 0.13);
            }
            c.shadowColor = glow(0.8);
            c.shadowBlur = 36;
            c.fillStyle = foilGradient(yy, size);
            c.fillText(value, tx, yy);
            c.shadowBlur = 0;
        };
        echo("I BROKE", H * L.head);
        echo("THE LOOP.", H * L.head2);
        c.font = serif(700, fit("SORCERER SUPREME", 700, Math.round(L.hs * 0.42), maxText));
        c.fillStyle = pal.hot;
        c.fillText("SORCERER SUPREME", tx, H * L.sub);
        c.fillStyle = pal.text;
        c.font = serif(500, fit(name.toUpperCase().slice(0, 26), 500, Math.round(L.hs * 0.36), maxText));
        c.fillText(name.toUpperCase().slice(0, 26), tx, H * L.name);

        // stat pills
        const pills = ["BADGES " + badgeCount() + "/" + BADGES.length, "★ " + allStars() + "/9", "BOOKS " + booksRead() + "/" + bookTotal()];
        const ps = Math.round(L.hs * 0.2);
        c.font = serif(700, ps);
        const widths = pills.map(function (t) { return c.measureText(t).width + ps * 1.6; });
        const gap = ps * 0.7;
        let px0 = tx - (widths.reduce(function (a, b) { return a + b; }, 0) + gap * (pills.length - 1)) / 2;
        pills.forEach(function (t, n) {
            const w = widths[n];
            const h = ps * 2;
            const y0 = H * L.chips - h * 0.65;
            c.fillStyle = glow(0.12);
            c.strokeStyle = glow(0.7);
            c.lineWidth = 2;
            c.beginPath();
            if (c.roundRect) {
                c.roundRect(px0, y0, w, h, h / 2);
            } else {
                c.rect(px0, y0, w, h);
            }
            c.fill();
            c.stroke();
            c.fillStyle = pal.text;
            c.font = serif(700, ps);
            c.fillText(t, px0 + w / 2, y0 + h * 0.66);
            px0 += w + gap;
        });

        // the medals earned, drawn as the real tiered badges
        if (L.badges) {
            await drawMedalRow(c, tx, H * L.badges, W);
        }

        // the call to action: it teases, and does not give the way in away
        const ctaText = "FIND THE SANCTUM";
        const cs = Math.round(L.hs * 0.27);
        c.font = serif(700, cs);
        const cw = c.measureText(ctaText).width + cs * 2.4;
        const ch = cs * 2.3;
        const cy0 = H * L.cta - ch * 0.62;
        const cg = c.createLinearGradient(tx - cw / 2, 0, tx + cw / 2, 0);
        (look === "doom" ? ["#35d672", "#d8ffe6", "#1fa655"] : ["#e9b45a", "#fff3c4", "#c98a2c"]).forEach(function (col, n) { cg.addColorStop(n / 2, col); });
        c.fillStyle = cg;
        c.shadowColor = glow(0.8);
        c.shadowBlur = 26;
        c.beginPath();
        if (c.roundRect) {
            c.roundRect(tx - cw / 2, cy0, cw, ch, ch / 2);
        } else {
            c.rect(tx - cw / 2, cy0, cw, ch);
        }
        c.fill();
        c.shadowBlur = 0;
        c.fillStyle = "#1a0e05";
        c.font = serif(700, cs);
        c.fillText(ctaText, tx, cy0 + ch * 0.66);
        c.fillStyle = pal.text;
        c.globalAlpha = 0.75;
        c.font = "500 " + Math.round(cs * 0.62) + "px Inter, Arial, sans-serif";
        c.fillText(SHARE_URL, tx, cy0 + ch + cs * 0.95);
        if (L.tags) {
            c.font = "500 " + Math.round(cs * 0.6) + "px Inter, Arial, sans-serif";
            c.fillText("#SanctumSanctorum   #DoctorStrange   #Marvel", tx, H * L.tags);
        }
        c.globalAlpha = 1;

        // a thin frame
        c.strokeStyle = glow(0.55);
        c.lineWidth = 3;
        const m = Math.round(W * 0.03);
        c.beginPath();
        if (c.roundRect) {
            c.roundRect(m, m, W - m * 2, H - m * 2, 28);
        } else {
            c.rect(m, m, W - m * 2, H - m * 2);
        }
        c.stroke();
    }

    function saveCanvas(canvas, file) {
        canvas.toBlob(function (blob) {
            if (!blob) {
                return;
            }
            const link = el("a", { href: URL.createObjectURL(blob), download: file });
            document.body.append(link);
            link.click();
            link.remove();
            say("Saved.");
        });
    }

    function record(body) {
        const holder = el("div", { className: "sx-rec-view" });

        function overview() {
            const dev = devotion();
            const trials = [
                [state.quiz, "Trial of Knowledge"], [dev.done, "Trial of Devotion"], [runes().length >= RUNE_HINTS.length, "Trial of the Eye"], [state.supreme, "The Time Stone loop"]
            ];
            const rows = roomProgress();
            const tiles = [
                [String(booksRead()), "books read"],
                [String(stat("spells")), "spells cast"],
                [String(stat("pictures")), "pictures saved"],
                [String(stat("best")), "best loop round"],
                [String(stat("wins")), "loops broken"],
                [String(stat("deaths")), "falls in the loop"]
            ];
            return el("div", {},
                el("p", { className: "sx-room-lead", textContent: "Each segment fills as you finish a room. Select one to go there." }),
                wheel(rows),
                el("ul", { className: "sx-legend" }, ...rows.map(function (row, i) {
                    return el("li", {}, el("span", { textContent: row[0] }), el("b", { textContent: row[1] + "/" + row[2] }));
                })),
                el("h3", { className: "sx-cert-title", textContent: "The trials" }),
                el("ul", { className: "sx-record-trials" }, ...trials.map(function (row) {
                    return el("li", { className: row[0] ? "is-ok" : "" }, el("span", { "aria-hidden": "true", textContent: row[0] ? "✦" : "◌" }), document.createTextNode(row[1]));
                })),
                el("div", { className: "sx-tiles" }, ...tiles.map(function (row) {
                    return el("div", { className: "sx-tile" }, el("b", { textContent: row[0] }), el("span", { textContent: row[1] }));
                })),
                el("h3", { className: "sx-cert-title", textContent: "The Time Stone loop" }),
                el("div", { className: "sx-tiles" }, ...["initiate", "sorcerer", "supreme"].map(function (key) {
                    const stars = stat("stars_" + key);
                    return el("div", { className: "sx-tile" }, el("b", { className: "sx-tile-stars", textContent: stars ? starText(stars) : "—" }),
                        el("span", { textContent: MODES[key].name + " · best round " + stat("round_" + key) + " of " + MODES[key].goal }));
                })));
        }

        function badges() {
            const got = store.read("marvel-sanctum-badges", {});
            let filter = "all";
            const grid = el("div", { className: "sx-badges" });
            const lead = el("p", { className: "sx-room-lead" });
            const tiers = el("div", { className: "sx-tiers" });

            function paintHead() {
                lead.textContent = badgeCount() + " of " + BADGES.length + " badges earned. A few are secret until you find them.";
                tiers.replaceChildren(...["bronze", "silver", "gold", "mythic"].map(function (tier) {
                    const all = BADGES.filter(function (b) { return BADGE_TIER[b.id] === tier; });
                    const have = all.filter(function (b) { return got[b.id]; }).length;
                    return el("span", { className: "sx-tier is-" + tier }, el("i", {}), document.createTextNode(TIER_NAMES[tier] + " " + have + "/" + all.length));
                }));
            }
            // A small pop-up: the medal, its name and what it asks for.
            const pop = el("dialog", { className: "sx-badge-pop" });
            pop.addEventListener("click", function (event) {
                if (event.target === pop) {
                    pop.close();
                }
            });
            function open(badge) {
                const earned = Boolean(got[badge.id]);
                const hidden = badge.secret && !earned;
                const p = badge.progress();
                const close = el("button", { type: "button", className: "sx-button sx-ghost", textContent: "Close" });
                close.addEventListener("click", function () { pop.close(); });
                pop.setAttribute("aria-label", hidden ? "A secret badge" : badge.name);
                pop.replaceChildren(
                    el("div", { className: "sx-medal is-big is-" + BADGE_TIER[badge.id] + (earned ? " is-earned" : ""), innerHTML: medalSvg(badge, earned, hidden, p[0] / p[1]) }),
                    el("small", { textContent: TIER_NAMES[BADGE_TIER[badge.id]] + " badge" }),
                    el("h4", { textContent: hidden ? "A secret badge" : badge.name }),
                    el("p", { textContent: hidden ? "Keep exploring the Sanctum to find out what this one asks of you." : badge.text }),
                    el("p", { className: "sx-badge-status", textContent: earned ? "Earned " + dateText(got[badge.id]) : hidden ? "Hidden" : "Progress: " + Math.min(p[0], p[1]) + " of " + p[1] }),
                    close);
                if (!pop.open) {
                    pop.showModal();
                }
            }
            function paint() {
                grid.replaceChildren(...BADGES.filter(function (badge) {
                    return filter === "all" || (filter === "earned") === Boolean(got[badge.id]);
                }).map(function (badge) {
                    const earned = Boolean(got[badge.id]);
                    const p = badge.progress();
                    const hidden = badge.secret && !earned;
                    const tier = BADGE_TIER[badge.id];
                    const card = el("button", { type: "button", className: "sx-badge is-" + tier + (earned ? " is-earned" : "") + (hidden ? " is-secret" : "") },
                        el("span", { className: "sx-medal", innerHTML: medalSvg(badge, earned, hidden, p[0] / p[1]) }),
                        el("h4", { textContent: hidden ? "Secret badge" : badge.name }),
                        el("span", { className: "sx-badge-line", textContent: earned ? "Earned " + dateText(got[badge.id]) : hidden ? "???" : Math.min(p[0], p[1]) + " of " + p[1] }));
                    card.setAttribute("aria-label", (hidden ? "A secret badge" : badge.name) + ". " + (earned ? "Earned." : "Not earned yet.") + " Select for details.");
                    card.addEventListener("click", function () { open(badge); });
                    return card;
                }));
            }
            const filters = chips([["all", "All"], ["earned", "Earned"], ["locked", "Not yet"]], function (which) {
                filter = which;
                paint();
            });
            paintHead();
            paint();
            return el("div", {}, lead, tiers, filters, grid, pop);
        }

        function journalView() {
            const log = store.read("marvel-sanctum-journal", []).slice().sort(function (a, b) { return b.t - a.t; });
            return el("div", {},
                el("p", { className: "sx-room-lead", textContent: "A page for every first, written the day it happened. It is kept in this browser only." }),
                log.length ? el("ol", { className: "sx-journal" }, ...log.map(function (row) {
                    return el("li", {}, el("time", { textContent: dateText(row.t) }), el("p", { textContent: row.x }));
                })) : el("p", { className: "sx-lore-empty", textContent: "The journal is empty. Open a book, cast a spell or break a loop, and it will be written here." }));
        }

        function certificate() {
            if (!state.supreme) {
                return el("p", { className: "sx-small sx-center", textContent: "Break the Time Stone loop at the Sorcerer level or above to unlock your certificate." });
            }
            const name = String(store.read("marvel-passport", {}).name || "").trim() || "A true fan";
            let look = DOOM ? "doom" : "parchment";
            const preview = el("canvas", { className: "sx-cert", width: 1400, height: 990 });
            preview.setAttribute("aria-label", "Your Sorcerer Supreme certificate");
            const paint = function () { drawCertificate(preview, look, false, name); };
            // The Doom look only exists while the Doomsday edition is on.
            const keys = Object.keys(CERT_LOOKS).filter(function (key) { return key !== "doom" || DOOM; });
            let refreshLook = paint;
            const looks = chips(keys.map(function (key) { return [key, CERT_LOOKS[key].name]; }), function (which) {
                look = which;
                refreshLook();
            });
            looks.children[keys.indexOf(look)].click();
            const save = el("button", { type: "button", className: "sx-button", textContent: "Save certificate" });
            const shareToggle = el("button", { type: "button", className: "sx-button sx-ghost", textContent: "Share to social media" });
            shareToggle.setAttribute("aria-expanded", "false");
            save.addEventListener("click", function () { saveCanvas(preview, "sorcerer-supreme-certificate.png"); });

            // ----- the share panel: pick a shape, preview, then share or save -----
            let shareKey = "story";
            const shareCanvas = el("canvas", { className: "sx-share-canvas" });
            shareCanvas.setAttribute("aria-label", "Preview of your picture for social media");
            const shareNote = el("p", { className: "sx-small sx-center", textContent: "Pick the app you are posting to." });
            const refreshShare = function () {
                shareNote.textContent = "Making your picture…";
                drawShare(shareCanvas, shareKey, look, name).then(function () {
                    shareNote.textContent = SHARE_FORMATS[shareKey].label + ", " + SHARE_FORMATS[shareKey].w + " by " + SHARE_FORMATS[shareKey].h + " pixels.";
                });
            };
            const formats = chips(Object.keys(SHARE_FORMATS).map(function (key) { return [key, SHARE_FORMATS[key].label]; }), function (which) {
                shareKey = which;
                refreshShare();
            });
            const blobOf = function () {
                return new Promise(function (resolve) { shareCanvas.toBlob(resolve, "image/png"); });
            };
            const shareNow = el("button", { type: "button", className: "sx-button", textContent: "Share…" });
            const saveShare = el("button", { type: "button", className: "sx-button sx-ghost", textContent: "Save picture" });
            const copyCaption = el("button", { type: "button", className: "sx-button sx-ghost", textContent: "Copy caption" });
            shareNow.addEventListener("click", async function () {
                const blob = await blobOf();
                if (!blob) {
                    return;
                }
                const file = new File([blob], "sanctum-" + shareKey + ".png", { type: "image/png" });
                const data = { files: [file], title: "Sorcerer Supreme", text: shareCaption() };
                if (navigator.canShare && navigator.canShare(data)) {
                    try {
                        await navigator.share(data);
                    } catch (error) {
                        // The share sheet was closed.
                    }
                } else {
                    saveCanvas(shareCanvas, "sanctum-" + shareKey + ".png");
                    say("This browser cannot open a share sheet, so the picture was saved. Post it from your files.");
                }
            });
            saveShare.addEventListener("click", function () { saveCanvas(shareCanvas, "sanctum-" + shareKey + ".png"); });
            copyCaption.addEventListener("click", function () {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(shareCaption()).then(function () { say("Caption copied."); }, function () { say("Could not copy."); });
                } else {
                    say("This browser cannot copy.");
                }
            });
            const panel = el("div", { className: "sx-share", hidden: true },
                el("h3", { className: "sx-cert-title", textContent: "Share your title" }),
                formats, el("div", { className: "sx-share-wrap" }, shareCanvas), shareNote,
                el("div", { className: "sx-center sx-actions" }, shareNow, saveShare, copyCaption));
            shareToggle.addEventListener("click", function () {
                panel.hidden = !panel.hidden;
                shareToggle.setAttribute("aria-expanded", String(!panel.hidden));
                if (!panel.hidden) {
                    refreshShare();
                    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
                }
            });
            refreshLook = function () {
                paint();
                if (!panel.hidden) {
                    refreshShare();
                }
            };
            return el("div", {},
                el("p", { className: "sx-room-lead", textContent: "Pick a look. The certificate shows your badges, stars and books." }),
                looks, el("div", { className: "sx-cert-wrap" }, preview), el("div", { className: "sx-center sx-actions" }, save, shareToggle), panel);
        }

        const views = { overview: overview, badges: badges, journal: journalView, cert: certificate };
        const tabs = chips([["overview", "Overview"], ["badges", "Badges"], ["journal", "Journal"], ["cert", "Certificate"]], function (which) {
            holder.replaceChildren(views[which]());
        });
        body.append(el("h2", { className: "sx-room-title", textContent: "Your Record" }), tabs, holder);
        holder.replaceChildren(overview());
        checkBadges();
    }

    trackSet("marvel-sanctum-days", new Date().toISOString().slice(0, 10));
    if (state.opened) {
        inner();
    } else {
        gate();
    }
})();
