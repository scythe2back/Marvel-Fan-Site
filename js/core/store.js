// Favorites and watch/read progress, saved in this browser and shared by pages.
// Keys look like "movies:doomsday".

(function () {
    "use strict";

    function createList(storageKey) {
        let items = new Set();
        let canSave = true;

        // Re-read each time so changes made in another tab are picked up.
        function read() {
            if (canSave) {
                try {
                    const saved = JSON.parse(localStorage.getItem(storageKey));
                    items = new Set(Array.isArray(saved) ? saved : []);
                } catch (error) {
                    // Unreadable or blocked storage: keep what is in memory.
                }
            }
            return items;
        }

        return {
            has: function (key) {
                return read().has(key);
            },
            toggle: function (key) {
                const set = read();
                if (!set.delete(key)) {
                    set.add(key);
                }
                try {
                    localStorage.setItem(storageKey, JSON.stringify(Array.from(set)));
                } catch (error) {
                    // Changes then last only until the page closes.
                    canSave = false;
                }
            }
        };
    }

    // Shows how many of the given keys are in the "done" list.
    function createProgress(verb) {
        const label = document.createElement("p");
        const bar = document.createElement("progress");
        const box = document.createElement("div");
        box.className = "progress";
        box.append(label, bar);
        label.setAttribute("role", "status");
        bar.setAttribute("aria-label", verb + " progress");

        return {
            element: box,
            update: function (keys) {
                const count = keys.filter(window.Store.done.has).length;
                const percent = keys.length ? Math.round(count / keys.length * 100) : 0;
                label.textContent = verb + " " + count + " of " + keys.length + " (" + percent + "%)";
                bar.max = keys.length || 1;
                bar.value = count;
            }
        };
    }

    // Today's date as YYYY-MM-DD in the visitor's time zone.
    const now = new Date();
    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");

    // Small saved values (JSON) for the extras: ratings, tiers, passport and so on.
    function read(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value === null || value === undefined ? fallback : value;
        } catch (error) {
            return fallback;
        }
    }

    function write(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            // The change then lasts only until the page closes.
        }
    }

    // Star ratings from 1 to 5, kept as { "movies:iron-man": 4 }.
    const ratings = {
        get: function (key) {
            return Number(read("marvel-ratings", {})[key]) || 0;
        },
        set: function (key, stars) {
            const all = read("marvel-ratings", {});
            if (stars) {
                all[key] = stars;
            } else {
                delete all[key];
            }
            write("marvel-ratings", all);
        },
        all: function () {
            return read("marvel-ratings", {});
        }
    };

    window.Store = {
        favorites: createList("marvel-favorites"),
        done: createList("marvel-done"),
        read: read,
        write: write,
        ratings: ratings,
        createProgress: createProgress,
        // The Doomsday preview treats the film as released (see js/doomsday/theme.js).
        today: window.DOOMSDAY && window.DOOMSDAY.preview && today < "2026-12-18" ? "2026-12-18" : today
    };
})();
