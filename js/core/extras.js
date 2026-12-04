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
                const here = Boolean(dialog && dialog.open && location.hash === spot.popup);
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
})();
