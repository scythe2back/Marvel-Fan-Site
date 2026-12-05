// A small extra on every page: the Stan Lee cameo hunt (one cameo hides on each
// of eight pages).

(function () {
    "use strict";

    function load(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value === null || value === undefined ? fallback : value;
        } catch (error) {
            return fallback;
        }
    }

    function save(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            // The change lasts only until the page closes.
        }
    }

    const footer = document.querySelector(".site-footer");

    // ---------- Stan Lee cameos ----------

    // Where the cameo hides on each page. Four pages hide it inside a pop-up
    // (only while that pop-up is open); the others tuck it next to something small.
    const SPOTS = {
        index: { host: ".founders figure:nth-child(2)", css: "right:6px;bottom:6px" },
        comics: { popup: "#secret-wars" },
        series: { popup: "#agents-of-shield" },
        movies: { popup: "#iron-man" },
        characters: { popup: "#spider-man" },
        "watch-order": { host: '[data-key="movies:the-avengers"]', css: "right:10px;top:50%;margin-top:-10px" },
        credits: { host: "li:has(a[href*='Stan_Lee'])", css: "right:0;top:0" },
        "fan-zone": { host: "#tab-marathon", css: "right:-12px;top:-12px" }
    };
    const TOTAL = Object.keys(SPOTS).length;
    const page = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") || "index";

    // The Globetrotter stamp needs every page of the site to have been visited.
    if (SPOTS[page]) {
        const visited = load("marvel-visited", []);
        if (visited.indexOf(page) === -1) {
            visited.push(page);
            save("marvel-visited", visited);
        }
    }

    function found() {
        return load("marvel-cameos", []);
    }

    const counter = document.createElement("p");
    counter.className = "cameo-count";
    counter.hidden = true;

    function paintCounter() {
        const n = found().length;
        counter.hidden = n === 0;
        counter.textContent = n === TOTAL ? "All " + TOTAL + " Stan Lee cameos found. Excelsior!"
            : "Stan Lee cameos found: " + n + " of " + TOTAL;
    }

    if (footer) {
        (footer.querySelector(".footer-note") || footer.firstElementChild).after(counter);
        paintCounter();
    }

    window.Cameos = { total: TOTAL, count: function () { return found().length; } };

    // A cameo is tiny and nearly invisible; it only shows when the pointer is close.
    // On touch screens, where there is no pointer, it stays faintly visible instead.
    function makeCameo(host, css) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cameo";
        button.setAttribute("aria-label", "A hidden cameo. Select it to collect it.");
        button.style.cssText = css;
        button.style.backgroundImage = 'url("assets/images/founders/stan-lee.webp")';
        if (getComputedStyle(host).position === "static") {
            host.style.position = "relative";
        }
        button.addEventListener("click", function (event) {
            event.stopPropagation();
            const list = found();
            if (list.indexOf(page) === -1) {
                list.push(page);
                save("marvel-cameos", list);
            }
            button.classList.add("is-found");
            if (window.Burst) {
                window.Burst(button, 14);
            }
            if (window.Toast) {
                window.Toast.show(list.length === TOTAL
                    ? "All " + TOTAL + " cameos found. Excelsior!"
                    : "Stan Lee cameo found! " + list.length + " of " + TOTAL, { big: list.length === TOTAL });
            }
            paintCounter();
            setTimeout(function () { button.remove(); }, 700);
        });
        host.append(button);
        return button;
    }

    document.addEventListener("pointermove", function (event) {
        if (event.pointerType === "touch") {
            return;
        }
        document.querySelectorAll(".cameo:not(.is-found)").forEach(function (cameo) {
            const box = cameo.getBoundingClientRect();
            const dx = event.clientX - (box.left + box.width / 2);
            const dy = event.clientY - (box.top + box.height / 2);
            cameo.classList.toggle("is-near", dx * dx + dy * dy < 70 * 70);
        });
    }, { passive: true });

    const spot = SPOTS[page];
    if (spot && found().indexOf(page) === -1) {
        if (spot.popup) {
            // Appears inside the pop-up for one particular title, and only while it is open.
            setInterval(function () {
                const dialog = document.querySelector("dialog.details");
                const here = Boolean(dialog && dialog.open && "#" + dialog.dataset.id === spot.popup);
                const existing = dialog && dialog.querySelector(".cameo");
                if (here && !existing && found().indexOf(page) === -1) {
                    makeCameo(dialog, "right:14px;top:62%");
                } else if (!here && existing) {
                    existing.remove();
                }
            }, 500);
        } else {
            // The host may be built by a script, so keep looking for a few seconds.
            let tries = 0;
            const timer = setInterval(function () {
                const host = document.querySelector(spot.host);
                tries += 1;
                if (host) {
                    clearInterval(timer);
                    makeCameo(host, spot.css);
                } else if (tries > 20) {
                    clearInterval(timer);
                }
            }, 400);
        }
    }
    // ---------- The Sanctum: runes and the way in ----------
    // Five runes of the Vishanti hide inside the pop-ups of Doctor Strange's films and his character page,
    // the same way the cameos do. Finding them is one of the trials of the Sanctum.
    const RUNES = [
        { id: "kamar-taj", page: "movies", hash: "#doctor-strange", css: "left:12px;bottom:16%" },
        { id: "mirror", page: "movies", hash: "#multiverse-of-madness", css: "right:16px;top:30%" },
        { id: "spell", page: "movies", hash: "#no-way-home", css: "left:10px;top:56%" },
        { id: "sanctum", page: "movies", hash: "#ragnarok", css: "right:12px;bottom:12%" },
        { id: "sorcerer", page: "characters", hash: "#doctor-strange", css: "left:14px;top:42%" }
    ];
    const RUNE_GOLD = !(window.DOOMSDAY && window.DOOMSDAY.themed);
    const RUNE_IMAGE = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><circle cx='12' cy='12' r='11.5' fill='%23160d02'/><circle cx='12' cy='12' r='10' fill='none' stroke='%23ffb347' stroke-width='1.2'/><path d='M12 5v14M7 9l5 3 5-3M7 15l5-3 5 3' fill='none' stroke='%23ffb347' stroke-width='1.4' stroke-linecap='round'/></svg>\")";
    const RUNE_IMAGE_USED = RUNE_GOLD ? RUNE_IMAGE : RUNE_IMAGE.replace(/%23ffb347/g, "%233de673").replace("%23160d02", "%23031208");
    const pageRunes = RUNES.filter(function (rune) { return rune.page === page; });

    function foundRunes() {
        return load("marvel-runes", []);
    }

    if (pageRunes.length) {
        setInterval(function () {
            const dialog = document.querySelector("dialog.details");
            const open = Boolean(dialog && dialog.open);
            pageRunes.forEach(function (rune) {
                const existing = open && dialog.querySelector('.rune[data-rune="' + rune.id + '"]');
                const here = open && "#" + dialog.dataset.id === rune.hash && foundRunes().indexOf(rune.id) === -1;
                if (here && !existing) {
                    const button = makeCameo(dialog, rune.css);
                    button.className = "cameo rune";
                    button.dataset.rune = rune.id;
                    button.style.backgroundImage = RUNE_IMAGE_USED;
                    button.setAttribute("aria-label", "A glowing rune. Select it to collect it.");
                    button.replaceWith(button.cloneNode(true));
                    const fresh = dialog.querySelector('.rune[data-rune="' + rune.id + '"]');
                    fresh.addEventListener("click", function (event) {
                        event.stopPropagation();
                        const list = foundRunes();
                        if (list.indexOf(rune.id) === -1) {
                            list.push(rune.id);
                            save("marvel-runes", list);
                            const log = load("marvel-sanctum-journal", []);
                            if (!log.some(function (row) { return row.k === "rune-" + rune.id; })) {
                                log.push({ k: "rune-" + rune.id, t: Date.now(), x: "Found a rune of the Vishanti (" + list.length + " of " + RUNES.length + ")" });
                                save("marvel-sanctum-journal", log);
                            }
                        }
                        fresh.classList.add("is-found");
                        if (window.Burst) {
                            window.Burst(fresh, 16);
                        }
                        if (window.Toast) {
                            window.Toast.show(list.length >= RUNES.length
                                ? "The fifth rune. The Eye of Agamotto is yours."
                                : "A rune of the Vishanti. " + list.length + " of " + RUNES.length, { big: list.length >= RUNES.length });
                        }
                        setTimeout(function () { fresh.remove(); }, 700);
                    });
                } else if (!here && existing) {
                    existing.remove();
                }
            });
            // A line in Doctor Strange's own pop-up for anyone who knows where he lives.
            if (page === "characters" && open && dialog.dataset.id === "doctor-strange" && !dialog.querySelector(".sanctum-hint")) {
                const hint = document.createElement("p");
                hint.className = "sanctum-hint";
                hint.textContent = "Residence: 177A ________ Street, Greenwich Village, New York.";
                (dialog.querySelector(".details-body") || dialog).append(hint);
            }
        }, 500);
    }

    // Typing the address of the Sanctum into any search box opens the door.
    document.addEventListener("input", function (event) {
        const field = event.target;
        if (!field || field.tagName !== "INPUT" || page === "sanctum") {
            return;
        }
        if (/177a?bleecker/.test(String(field.value).toLowerCase().replace(/[^a-z0-9]/g, ""))) {
            field.value = "";
            if (window.Toast) {
                window.Toast.show("The wards recognise you…", { big: true });
            }
            setTimeout(function () { location.href = "sanctum.html"; }, 1300);
        }
    });
})();
