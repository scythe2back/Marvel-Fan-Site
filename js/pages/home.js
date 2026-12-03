// Home page extras: a row of counts that tick up as they scroll into view, and a
// welcome line that knows how far the visitor has got through the watch order.
// (The Doomsday takeover has its own script, js/doomsday/home.js.)

(function () {
    "use strict";

    const collections = window.COLLECTIONS;
    const store = window.Store;
    const hero = document.querySelector(".hero");
    const explore = document.querySelector(".explore");

    if (!collections || !store || !hero || !explore) {
        return;
    }

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function el(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className || "";
        if (text) {
            node.textContent = text;
        }
        return node;
    }

    // ---------- Counts ----------

    const facts = [
        ["Comics", collections.comics.items.length],
        ["Series", collections.series.items.length],
        ["Movies", collections.movies.items.length],
        ["Characters", collections.characters.items.length]
    ];
    const list = el("ul", "stats");
    const numbers = facts.map(function (fact) {
        const number = el("strong", "", String(fact[1]));
        number.dataset.target = String(fact[1]);
        const item = el("li");
        item.append(number, el("span", "", fact[0]));
        list.append(item);
        return number;
    });
    explore.after(list);

    function countUp(number) {
        const target = Number(number.dataset.target);
        const started = performance.now();
        function tick(now) {
            const progress = Math.min(1, (now - started) / 1100);
            number.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
            if (progress < 1) {
                requestAnimationFrame(tick);
            }
        }
        requestAnimationFrame(tick);
    }

    if (!calm && "IntersectionObserver" in window) {
        numbers.forEach(function (number) {
            number.textContent = "0";
        });
        const watcher = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    watcher.unobserve(entry.target);
                    countUp(entry.target);
                }
            });
        }, { threshold: 0.6 });
        numbers.forEach(function (number) {
            watcher.observe(number);
        });
    }

    // ---------- Welcome ----------

    // Everything released so far, oldest first, as on the Watch Order page.
    const released = ["movies", "series"].flatMap(function (name) {
        return collections[name].items.map(function (item) {
            return { key: name + ":" + item.id, title: item.title, date: item.date };
        });
    }).filter(function (entry) {
        return entry.date <= store.today;
    }).sort(function (a, b) {
        return a.date.localeCompare(b.date) || a.title.localeCompare(b.title);
    });

    const watched = released.filter(function (entry) {
        return store.done.has(entry.key);
    }).length;
    const next = released.find(function (entry) {
        return !store.done.has(entry.key);
    });

    const welcome = el("p", "welcome");
    const link = el("a", "", next ? next.title : "");
    link.href = "watch-order.html";

    if (!next) {
        welcome.textContent = "You've watched everything released so far. Excelsior!";
    } else if (watched === 0) {
        welcome.append("New here? Start with ", link, " (" + next.date.slice(0, 4) + ").");
    } else {
        welcome.append("Welcome back! You've watched " + watched + " of " + released.length +
            ". Next up: ", link, ".");
    }
    hero.append(welcome);
})();
