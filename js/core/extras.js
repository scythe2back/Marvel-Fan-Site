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

    // Where the cameo hides on each page (percent across and down the main area).
    const SPOTS = {
        index: [88, 62],
        comics: [4, 88],
        series: [92, 45],
        movies: [50, 97],
        characters: [95, 20],
        "watch-order": [3, 55],
        credits: [60, 80],
        "fan-zone": [10, 96]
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

    const main = document.querySelector("main");
    if (SPOTS[page] && main && found().indexOf(page) === -1) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cameo";
        button.setAttribute("aria-label", "A hidden cameo. Select it to collect it.");
        // Near the right edge it is placed from the right, so it never pushes the page wider.
        if (SPOTS[page][0] > 75) {
            button.style.right = 100 - SPOTS[page][0] + "%";
        } else {
            button.style.left = SPOTS[page][0] + "%";
        }
        button.style.top = SPOTS[page][1] + "%";
        // A cropped photo of Stan Lee, same size as the button.
        button.style.backgroundImage = 'url("assets/images/founders/stan-lee.webp")';
        button.addEventListener("click", function () {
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
            setTimeout(function () {
                button.remove();
            }, 700);
        });
        main.append(button);
    }
})();
