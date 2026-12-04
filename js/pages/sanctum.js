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
    // Small counters for the record room, kept in this browser.
    function stat(key) {
        return Number(store.read("marvel-sanctum-stats", {})[key]) || 0;
    }
    function bumpStat(key, amount) {
        const all = store.read("marvel-sanctum-stats", {});
        all[key] = (Number(all[key]) || 0) + amount;
        store.write("marvel-sanctum-stats", all);
    }
    function bestStat(key, value) {
        const all = store.read("marvel-sanctum-stats", {});
        if (value > (Number(all[key]) || 0)) {
            all[key] = value;
            store.write("marvel-sanctum-stats", all);
        }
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
        const passed = [state.quiz, dev.done, eyeDone];
        const count = passed.filter(Boolean).length;
        const ready = count === 3;

        const centre = el("div", { className: "sx-portal-centre" });
        if (ready) {
            const open = el("button", { type: "button", className: "sx-button sx-big", textContent: "Open the portal" });
            open.addEventListener("click", function () {
                state.opened = true;
                saveState();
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
            if (passed) {
                state.quiz = true;
                saveState();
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
            room.replaceChildren(...corners);
            room.classList.remove("is-entering");
            void room.offsetWidth;
            room.classList.add("is-entering");
            const made = rooms[i][2](room);
            stopRoom = typeof made === "function" ? made : null;
        }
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
            DOOM ? ["Doom and Strange", "Victor von Doom studied magic as well as science, and in the comics he and Strange have been both rivals and, when the stakes were high enough, allies. Doom does not give out compliments. Take this one as a warning."] : null
        ]]
    ];
    function library(body) {
        const readKey = "marvel-sanctum-books";
        const read = store.read(readKey, []);
        const all = [];
        SHELVES.forEach(function (row) { row[1].filter(Boolean).forEach(function (book) { all.push(book); }); });
        let index = -1;

        const search = el("input", { type: "search", className: "sx-search", placeholder: "Search the library…" });
        search.setAttribute("aria-label", "Search the library");
        const progress = el("p", { className: "sx-progress" });
        const tome = el("div", { className: "sx-tome", "aria-live": "polite" });

        function paintProgress() {
            progress.replaceChildren(el("span", { textContent: "Books read: " + read.length + " of " + all.length }));
            if (read.length === all.length) {
                progress.append(el("b", { textContent: "Scholar of the Sanctum" }));
            }
        }
        function emptyTome() {
            tome.replaceChildren(el("p", { className: "sx-lore-empty", textContent: "Select a book to read what it holds." }));
            tome.classList.remove("is-open");
        }
        function openBook(i) {
            index = (i + all.length) % all.length;
            const book = all[index];
            if (read.indexOf(book[0]) === -1) {
                read.push(book[0]);
                store.write(readKey, read);
                paintProgress();
                if (read.length === all.length) {
                    say("Every book read. Scholar of the Sanctum.", true);
                }
            }
            buttons.forEach(function (button, n) {
                button.classList.toggle("is-out", n === index);
                button.classList.toggle("is-read", read.indexOf(all[n][0]) !== -1);
            });
            const prev = el("button", { type: "button", className: "sx-turn", textContent: "← Previous", "aria-label": "Previous book" });
            const next = el("button", { type: "button", className: "sx-turn", textContent: "Next →", "aria-label": "Next book" });
            prev.addEventListener("click", function () { openBook(index - 1); });
            next.addEventListener("click", function () { openBook(index + 1); });
            const left = el("div", { className: "sx-page sx-page-left" },
                book[2] ? el("img", { className: "sx-lore-img", src: book[2], alt: book[0] + ", as seen on screen", loading: "lazy" })
                    : el("span", { className: "sx-drop", "aria-hidden": "true", textContent: /[A-Za-z]/.test(book[0].charAt(0)) ? book[0].charAt(0) : "✦" }),
                el("small", { textContent: "No. " + (index + 1) }));
            const right = el("div", { className: "sx-page sx-page-right" },
                el("h3", { textContent: book[0] }),
                el("p", { textContent: book[1] }),
                el("div", { className: "sx-turns" }, prev, next));
            tome.replaceChildren(left, right);
            tome.classList.remove("is-open");
            void tome.offsetWidth;
            tome.classList.add("is-open");
        }

        const buttons = [];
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
        emptyTome();
        body.append(el("h2", { className: "sx-room-title", textContent: "The Library" }),
            el("p", { className: "sx-room-lead", textContent: "Sixty years of Doctor Strange, shelved. Take a book down." }),
            el("div", { className: "sx-toolbar" }, search, progress), ...shelves, tome);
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
        const grid = el("div", { className: "sx-circle" }, ...PEOPLE.map(function (row, n) {
            const card = el("article", { className: "sx-person", style: "--n:" + n });
            card.dataset.group = GROUPS[row[1]] || "ally";
            if (row[0]) {
                const picture = el("img", { src: row[0].indexOf("/") === -1 ? "assets/images/characters/" + row[0] + ".webp" : row[0], alt: "", loading: "lazy" });
                card.append(el("span", { className: "sx-portrait" }, picture));
            } else {
                card.append(el("span", { className: "sx-portrait sx-portrait-empty", "aria-hidden": "true", textContent: "✦" }));
            }
            card.append(el("div", {}, el("small", { textContent: row[2] }), el("h3", { textContent: row[1] }), el("p", { textContent: row[3] })));
            return card;
        }));
        const filter = chips([["all", "Everyone"], ["ally", "Friends and allies"], ["foe", "Enemies"]], function (which) {
            grid.querySelectorAll(".sx-person").forEach(function (card) { card.hidden = which !== "all" && card.dataset.group !== which; });
        });
        body.append(el("h2", { className: "sx-room-title", textContent: "The Circle" }),
            el("p", { className: "sx-room-lead", textContent: "The friends, teachers and enemies who shaped the Sorcerer Supreme." }), filter, grid);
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
    function chronicle(body) {
        const list = el("ol", { className: "sx-chronicle" }, ...CHRONICLE.map(function (row, i) {
            const item = el("li", { style: "--n:" + i }, el("time", { textContent: row[0] }), el("div", {}, el("h3", { textContent: row[1] }), el("p", { textContent: row[2] })));
            item.dataset.kind = SCREEN.indexOf(row[0]) !== -1 ? "screen" : "comics";
            return item;
        }));
        const filter = chips([["all", "Everything"], ["comics", "In the comics"], ["screen", "On screen"]], function (which) {
            list.querySelectorAll("li").forEach(function (item) {
                item.hidden = which !== "all" && item.dataset.kind !== which;
            });
        });
        body.append(el("h2", { className: "sx-room-title", textContent: "The Chronicle" }),
            el("p", { className: "sx-room-lead", textContent: "From the first page in 1963 to the present, the moments that made the Sorcerer Supreme." }), filter, list);
    }

    // The relics: pictures from the films, each with something to do
    function relics(body) {
        const picture = function (name, alt) {
            return el("span", { className: "sx-art sx-photo-art" }, el("img", { src: "assets/images/sanctum/" + name + ".webp", alt: alt, loading: "lazy" }));
        };
        const note = el("div", { className: "sx-relic-note", "aria-live": "polite" }, el("p", { className: "sx-lore-empty", textContent: "Select a relic to wake it and read its story." }));
        const make = function (cls, pic, alt, name, hint, story, action) {
            const button = el("button", { type: "button", className: "sx-relic " + cls },
                picture(pic, alt), el("b", { textContent: name }), el("small", { textContent: hint }));
            button.addEventListener("click", function () {
                action(button);
                note.replaceChildren(el("h3", { textContent: name }), el("p", { textContent: story }));
                note.classList.remove("is-open");
                void note.offsetWidth;
                note.classList.add("is-open");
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
        const eye = make("sx-eye", "eye-of-agamotto", "The Eye of Agamotto", "Eye of Agamotto", "Select to turn back time.",
            "In the films, the Eye of Agamotto houses the Time Stone. Strange first proves he can use it by rewinding a bitten apple, and later uses it to trap Dormammu in a loop.",
            function (button) {
                button.classList.remove("is-rewinding");
                void button.offsetWidth;
                button.classList.add("is-rewinding");
            });
        body.append(el("h2", { className: "sx-room-title", textContent: "The Relics" }),
            el("p", { className: "sx-room-lead", textContent: "Three relics of the Sorcerer Supreme. Each one does something when you touch it." }),
            el("div", { className: "sx-relics" }, cloak, ring, eye), note);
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

    // The Time Stone: repeat the loop
    function timeStone(body) {
        const GOAL = 7;
        const glyphs = ["◇", "△", "○", "☆"];
        let sequence = [];
        let step = 0;
        let round = 0;
        let deaths = 0;
        let locked = true;
        let alive = true;
        const timers = [];

        const status = el("p", { className: "sx-room-lead", "aria-live": "polite" });
        const quote = el("p", { className: "sx-quote", textContent: "" });
        const pad = el("div", { className: "sx-pad" });
        const orb = el("div", { className: "sx-orb", "aria-hidden": "true" }, el("b", { textContent: "0" }), el("span", { textContent: "of " + GOAL }));
        const pips = el("div", { className: "sx-pips", "aria-hidden": "true" }, ...Array.from({ length: GOAL }, function () { return el("i", {}); }));
        function paintRound() {
            orb.firstChild.textContent = String(round);
            pips.childNodes.forEach(function (pip, n) { pip.classList.toggle("is-on", n < round); });
        }
        const start = el("button", { type: "button", className: "sx-button", textContent: state.supreme ? "Run the loop again" : "Begin the loop" });
        const keys = glyphs.map(function (glyph, i) {
            const key = el("button", { type: "button", className: "sx-key", textContent: glyph });
            key.setAttribute("aria-label", "Rune " + (i + 1));
            key.disabled = true;
            key.addEventListener("click", function () { press(i); });
            return key;
        });
        keys.forEach(function (key, i) { key.style.gridArea = "k" + i; });
        pad.append(keys[0], keys[1], orb, keys[2], keys[3]);
        orb.style.gridArea = "orb";

        function flash(i, long) {
            keys[i].classList.add("is-lit");
            timers.push(setTimeout(function () { keys[i].classList.remove("is-lit"); }, long ? 500 : 380));
        }
        function setKeys(on) {
            keys.forEach(function (key) { key.disabled = !on; });
        }
        function play() {
            locked = true;
            setKeys(false);
            status.textContent = "Round " + round + " of " + GOAL + ". Watch the loop.";
            sequence.forEach(function (value, n) {
                timers.push(setTimeout(function () { flash(value, true); }, 700 + n * 700));
            });
            timers.push(setTimeout(function () {
                locked = false;
                step = 0;
                setKeys(true);
                status.textContent = "Round " + round + " of " + GOAL + ". Repeat it.";
            }, 700 + sequence.length * 700));
        }
        function nextRound() {
            round += 1;
            sequence.push(Math.floor(Math.random() * glyphs.length));
            paintRound();
            play();
        }
        function press(i) {
            if (locked || !alive) {
                return;
            }
            flash(i, false);
            if (i !== sequence[step]) {
                deaths += 1;
                bumpStat("deaths", 1);
                bestStat("best", round - 1);
                locked = true;
                setKeys(false);
                sequence = [];
                round = 0;
                paintRound();
                quote.textContent = deaths >= 2 ? "“Dormammu, I've come to bargain.”" : "The loop resets.";
                status.textContent = "You fell. The loop begins again.";
                timers.push(setTimeout(nextRound, 1400));
                return;
            }
            step += 1;
            if (step === sequence.length) {
                if (round >= GOAL) {
                    win();
                } else {
                    locked = true;
                    setKeys(false);
                    timers.push(setTimeout(nextRound, 900));
                }
            }
        }
        function win() {
            bumpStat("wins", 1);
            bestStat("best", GOAL);
            locked = true;
            setKeys(false);
            quote.textContent = "";
            if (!state.supreme) {
                state.supreme = true;
                saveState();
                say("Sorcerer Supreme. A new page waits in your passport.", true);
                if (window.Burst) {
                    window.Burst(pad, 30);
                }
                status.textContent = DOOM
                    ? "The loop breaks. Dormammu bargains, and even Doom nods. You are the Sorcerer Supreme."
                    : "The loop breaks. Dormammu bargains, and the Time Stone is yours. You are the Sorcerer Supreme.";
                body.append(el("div", { className: "sx-center sx-win" },
                    el("p", { className: "sx-lead", textContent: "A new page has been added to your passport." }),
                    el("a", { className: "sx-button", href: "fan-zone.html", textContent: "Open the Fan Zone" })));
            } else {
                status.textContent = "The loop breaks again. You are the Sorcerer Supreme already.";
            }
        }
        start.addEventListener("click", function () {
            alive = true;
            sequence = [];
            round = 0;
            quote.textContent = "";
            start.hidden = true;
            nextRound();
        });

        status.textContent = state.supreme
            ? "You are the Sorcerer Supreme. Run the loop again whenever you like."
            : "Dormammu will not stop until the loop breaks. Repeat the pattern the Eye shows you, seven rounds in a row. One mistake and it starts again.";
        body.append(el("h2", { className: "sx-room-title", textContent: "The Time Stone" }), status, quote, pad, pips, el("div", { className: "sx-center" }, start));
        return function () {
            alive = false;
            timers.forEach(clearTimeout);
        };
    }

    // The record: what you have done in the Sanctum, and a certificate once you are the Sorcerer Supreme.
    function record(body) {
        const dev = devotion();
        const have = runes();
        const tiles = [
            [String(store.read("marvel-sanctum-books", []).length), "books read"],
            [String(stat("spells")), "spells cast"],
            [String(stat("pictures")), "pictures saved"],
            [String(stat("best")) + "/7", "best loop round"],
            [String(stat("wins")), "loops broken"],
            [String(stat("deaths")), "falls in the loop"]
        ];
        const trials = [
            [state.quiz, "Trial of Knowledge"], [dev.done, "Trial of Devotion"], [have.length >= RUNE_HINTS.length, "Trial of the Eye"], [state.supreme, "The Time Stone loop"]
        ];
        body.append(el("h2", { className: "sx-room-title", textContent: "Your Record" }),
            el("p", { className: "sx-room-lead", textContent: state.supreme ? "You are the Sorcerer Supreme. This is what it took." : "Everything you have done in the Sanctum so far." }),
            el("ul", { className: "sx-record-trials" }, ...trials.map(function (row) {
                return el("li", { className: row[0] ? "is-ok" : "" }, el("span", { "aria-hidden": "true", textContent: row[0] ? "✦" : "◌" }), document.createTextNode(row[1]));
            })),
            el("div", { className: "sx-tiles" }, ...tiles.map(function (row) {
                return el("div", { className: "sx-tile" }, el("b", { textContent: row[0] }), el("span", { textContent: row[1] }));
            })));
        if (!state.supreme) {
            body.append(el("p", { className: "sx-small sx-center", textContent: "Break the Time Stone loop to unlock your certificate." }));
            return;
        }
        const name = String(store.read("marvel-passport", {}).name || "").trim() || "A true fan";
        const preview = el("canvas", { className: "sx-cert", width: 1400, height: 990 });
        preview.setAttribute("aria-label", "Your Sorcerer Supreme certificate");
        const save = el("button", { type: "button", className: "sx-button", textContent: "Save certificate" });
        body.append(el("h3", { className: "sx-cert-title", textContent: "Certificate" }), el("div", { className: "sx-cert-wrap" }, preview), el("div", { className: "sx-center" }, save));

        async function paint() {
            try {
                if (document.fonts && document.fonts.load) {
                    await document.fonts.load('700 80px Cinzel');
                    await document.fonts.load('500 30px Cinzel');
                }
            } catch (error) {
                // Falls back to a serif font.
            }
            const c = preview.getContext("2d");
            const W = 1400;
            const H = 990;
            const gold = DOOM ? "#3de673" : "#e0a030";
            const ink = DOOM ? "#dcefe3" : "#3a2208";
            const bg = c.createLinearGradient(0, 0, W, H);
            if (DOOM) {
                bg.addColorStop(0, "#0e2a1a");
                bg.addColorStop(1, "#050f09");
            } else {
                bg.addColorStop(0, "#f7e7c4");
                bg.addColorStop(1, "#e3c68a");
            }
            c.fillStyle = bg;
            c.fillRect(0, 0, W, H);
            for (let i = 0; i < 9000; i += 1) {
                c.fillStyle = DOOM ? "rgba(61,230,115," + (Math.random() * 0.05) + ")" : "rgba(90,50,10," + (Math.random() * 0.07) + ")";
                c.fillRect(Math.random() * W, Math.random() * H, 2, 2);
            }
            c.strokeStyle = gold;
            c.lineWidth = 8;
            c.strokeRect(36, 36, W - 72, H - 72);
            c.lineWidth = 2;
            c.strokeRect(56, 56, W - 112, H - 112);
            c.save();
            c.translate(W / 2, 400);
            c.globalAlpha = DOOM ? 0.2 : 0.18;
            c.strokeStyle = gold;
            c.lineWidth = 2;
            for (const r of [330, 300, 250, 190]) {
                c.beginPath();
                c.arc(0, 0, r, 0, Math.PI * 2);
                c.stroke();
            }
            for (let s = 0; s < 24; s += 1) {
                c.rotate(Math.PI / 12);
                c.beginPath();
                c.moveTo(190, 0);
                c.lineTo(330, 0);
                c.stroke();
            }
            c.restore();
            const emblem = new Image();
            emblem.src = "assets/images/sanctum/doctor-strange-emblem.webp";
            try {
                await emblem.decode();
                c.drawImage(emblem, W / 2 - 70, 100, 140, 140);
            } catch (error) {
                // The certificate is still fine without the symbol.
            }
            c.textAlign = "center";
            c.fillStyle = gold;
            c.font = '500 30px Cinzel, "Times New Roman", serif';
            c.fillText("THE SANCTUM SANCTORUM · 177A BLEECKER STREET", W / 2, 300);
            c.fillStyle = ink;
            c.font = '700 96px Cinzel, "Times New Roman", serif';
            c.fillText("SORCERER SUPREME", W / 2, 420);
            c.font = '500 34px Cinzel, "Times New Roman", serif';
            c.fillText("This certifies that", W / 2, 510);
            c.fillStyle = gold;
            c.font = '700 84px Cinzel, "Times New Roman", serif';
            c.fillText(name.toUpperCase().slice(0, 28), W / 2, 620);
            c.fillStyle = ink;
            c.font = '500 30px Cinzel, "Times New Roman", serif';
            c.fillText("passed the trials of Knowledge, Devotion and the Eye,", W / 2, 700);
            c.fillText("and broke the Time Stone loop.", W / 2, 745);
            c.font = '500 26px Cinzel, "Times New Roman", serif';
            const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
            c.fillText(DOOM ? "By leave of Doctor Doom · " + today : today, W / 2, 840);
            c.font = '500 20px Inter, Arial, sans-serif';
            c.globalAlpha = 0.7;
            c.fillText("A fan-made keepsake. Not an official document.", W / 2, 910);
        }
        paint();
        save.addEventListener("click", function () {
            preview.toBlob(function (blob) {
                if (!blob) {
                    return;
                }
                const link = el("a", { href: URL.createObjectURL(blob), download: "sorcerer-supreme-certificate.png" });
                document.body.append(link);
                link.click();
                link.remove();
                say("Certificate saved.");
            });
        });
    }

    if (state.opened) {
        inner();
    } else {
        gate();
    }
})();
