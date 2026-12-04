// Watch Order page: movies and series in release order or story order,
// filtered by saga and type.

(function () {
    "use strict";

    const root = document.getElementById("timeline-root");
    const store = window.Store;
    const ORDER_KEY = "marvel-watch-order";

    function el(tag, props, ...children) {
        const node = document.createElement(tag);
        Object.assign(node, props);
        node.append(...children.filter(Boolean));
        return node;
    }

    function formatDate(date) {
        return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
            year: "numeric", month: "short", day: "numeric"
        });
    }

    // Position of each title in story order; "~" marks an estimated position.
    const story = new Map(window.STORY_ORDER.map(function (line, position) {
        const estimated = line.endsWith("~");
        return [estimated ? line.slice(0, -1) : line, { position: position, estimated: estimated }];
    }));

    const entries = ["movies", "series"].flatMap(function (name) {
        return window.COLLECTIONS[name].items.map(function (item) {
            const key = name + ":" + item.id;
            const place = story.get(key);
            return {
                key: key,
                // category drives the filter buttons; type is what the row shows.
                category: name === "movies" ? "Movie" : "Series",
                type: name === "movies" ? "Movie" : item.meta,
                saga: item.saga || "",
                title: item.title,
                date: item.date,
                trailer: item.trailer,
                // Movie thumbnails have a sharper, wider version for these rows.
                image: item.image.replace("/hqdefault.jpg", "/maxresdefault.jpg"),
                fallback: item.image,
                released: item.date <= store.today,
                storyPosition: place ? place.position : window.STORY_ORDER.length,
                estimated: !place || place.estimated
            };
        });
    });

    function byRelease(a, b) {
        return a.date.localeCompare(b.date) || a.title.localeCompare(b.title);
    }

    const orders = {
        release: {
            label: "Release order",
            note: "The order audiences first saw them. Best for a first watch, since later titles assume you know earlier ones.",
            compare: byRelease
        },
        story: {
            label: "Story order",
            note: "Chronological order of events, following the Disney+ timeline. Titles marked “Estimated place” are not on that timeline.",
            compare: function (a, b) {
                return a.storyPosition - b.storyPosition || byRelease(a, b);
            }
        }
    };

    // ---------- Row backgrounds ----------

    // YouTube answers a missing still with an error or a tiny grey placeholder.
    function useFallback(image, fallback) {
        function check() {
            if (image.naturalWidth > 120) {
                return;
            }
            if (fallback && image.getAttribute("src") !== fallback) {
                image.src = fallback;
            } else {
                image.hidden = true;
            }
        }
        image.addEventListener("load", check);
        image.addEventListener("error", check);
    }

    // The title's picture sits behind its row. On hover or keyboard focus, two
    // stills from its trailer fade in over it. They load only when first needed.
    function addBackground(entry) {
        const picture = el("img", { alt: "", loading: "lazy" });
        useFallback(picture, entry.fallback);
        picture.src = entry.image;
        const art = el("span", { className: "timeline-art" }, picture);
        art.setAttribute("aria-hidden", "true");
        entry.row.prepend(art);

        let loaded = false;

        function setActive(active) {
            if (active && !loaded) {
                loaded = true;
                const base = "https://i.ytimg.com/vi/" + entry.trailer + "/";
                ["1", "2"].forEach(function (number) {
                    const still = el("img", { alt: "" });
                    useFallback(still, base + "hq" + number + ".jpg");
                    still.src = base + "maxres" + number + ".jpg";
                    art.append(still);
                });
            }
            entry.row.classList.toggle("is-active", active);
        }

        entry.row.addEventListener("pointerenter", function (event) {
            if (event.pointerType === "mouse") {
                setActive(true);
            }
        });
        entry.row.addEventListener("pointerleave", function () {
            setActive(false);
        });
        entry.row.addEventListener("focusin", function (event) {
            if (event.target.matches(":focus-visible")) {
                setActive(true);
            }
        });
        entry.row.addEventListener("focusout", function (event) {
            if (!entry.row.contains(event.relatedTarget)) {
                setActive(false);
            }
        });
    }

    // ---------- Controls ----------

    function chip(label, pressed) {
        const button = el("button", { type: "button", className: "chip", textContent: label });
        button.setAttribute("aria-pressed", String(pressed));
        return button;
    }

    // A row of buttons where exactly one is selected.
    function choices(label, options, selected, onChange) {
        const buttons = options.map(function (option) {
            const button = chip(option[0], option[1] === selected);
            button.addEventListener("click", function () {
                buttons.forEach(function (other) {
                    other.setAttribute("aria-pressed", String(other === button));
                });
                onChange(option[1]);
            });
            return button;
        });
        const row = el("div", { className: "toolbar" }, ...buttons);
        row.setAttribute("role", "group");
        row.setAttribute("aria-label", label);
        return row;
    }

    let activeOrder = "release";
    try {
        if (localStorage.getItem(ORDER_KEY) === "story") {
            activeOrder = "story";
        }
    } catch (error) {
        // Storage can be blocked; release order is used.
    }
    let activeSaga = "";
    let activeType = "";

    const orderRow = choices("Order", [
        [orders.release.label, "release"],
        [orders.story.label, "story"]
    ], activeOrder, function (value) {
        activeOrder = value;
        try {
            localStorage.setItem(ORDER_KEY, value);
        } catch (error) {
            // The choice then lasts only until the page closes.
        }
        arrange();
        update();
    });

    const sagaRow = choices("Saga", [
        ["All sagas", ""],
        ["Infinity Saga", "Infinity Saga"],
        ["Multiverse Saga", "Multiverse Saga"]
    ], activeSaga, function (value) {
        activeSaga = value;
        update();
    });

    const typeRow = choices("Type", [
        ["Everything", ""],
        ["Movies", "Movie"],
        ["Series & specials", "Series"]
    ], activeType, function (value) {
        activeType = value;
        update();
    });

    const hideWatched = chip("Hide watched", false);
    hideWatched.addEventListener("click", function () {
        const pressed = hideWatched.getAttribute("aria-pressed") !== "true";
        hideWatched.setAttribute("aria-pressed", String(pressed));
        update();
    });
    typeRow.append(hideWatched);

    function everythingWatched() {
        return entries.filter(function (entry) {
            return entry.released;
        }).every(function (entry) {
            return store.done.has(entry.key);
        });
    }

    const orderNote = el("p", { className: "order-note" });
    const progress = store.createProgress("Watched");
    const nextUp = el("p", { className: "next-up" });

    // Marathon planner: pick a start date, the days you watch and how many titles
    // per day, and get a dated schedule you can add to your calendar.
    const PLAN_KEY = "marvel-plan";
    const DAYS = [["Mon", 1], ["Tue", 2], ["Wed", 3], ["Thu", 4], ["Fri", 5], ["Sat", 6], ["Sun", 0]];
    let plan = { days: [6, 0], per: 1, source: "page" };
    try {
        plan = Object.assign(plan, JSON.parse(localStorage.getItem(PLAN_KEY)) || {});
    } catch (error) {
        // The defaults are used.
    }
    let showAllSessions = false;

    function savePlan() {
        try {
            localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
        } catch (error) {
            // The plan just isn't remembered.
        }
    }

    function isoDate(date) {
        return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    }

    function prettyDay(date) {
        return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    }

    const startInput = el("input", { type: "date", id: "plan-start", value: isoDate(new Date()), min: isoDate(new Date()) });
    const perSelect = el("select", { id: "plan-per" },
        ...[1, 2, 3].map(function (n) {
            return el("option", { value: String(n), textContent: n + (n === 1 ? " title" : " titles") });
        }));
    perSelect.value = String(plan.per);
    const sourceSelect = el("select", { id: "plan-source" });
    const dayButtons = DAYS.map(function (day) {
        const button = chip(day[0], plan.days.indexOf(day[1]) !== -1);
        button.addEventListener("click", function () {
            const at = plan.days.indexOf(day[1]);
            if (at === -1) {
                plan.days.push(day[1]);
            } else {
                plan.days.splice(at, 1);
            }
            savePlan();
            button.setAttribute("aria-pressed", String(at === -1));
            paintPlanner();
        });
        return button;
    });
    const paceText = el("p", { className: "plan-summary" });
    paceText.setAttribute("aria-live", "polite");
    const sessionList = el("ol", { className: "sessions" });
    const moreButton = el("button", { type: "button", className: "button secondary", textContent: "Show every day" });
    const calendarButton = el("button", { type: "button", className: "button", textContent: "Add to calendar (.ics)" });
    const copyButton = el("button", { type: "button", className: "button secondary", textContent: "Copy schedule" });
    const planNote = el("p", { className: "hint" });
    planNote.setAttribute("aria-live", "polite");
    let lastSessions = [];

    function field(label, control, id) {
        return el("div", { className: "field" }, el("label", { htmlFor: id, textContent: label }), control);
    }

    const planner = el("div", { className: "planner" },
        el("h3", { textContent: "Plan a marathon" }),
        el("div", { className: "planner-fields" },
            field("Start on", startInput, "plan-start"),
            field("Titles per day", perSelect, "plan-per"),
            field("Plan for", sourceSelect, "plan-source")),
        el("div", { className: "field" }, el("span", { textContent: "Watch on" }),
            el("div", { className: "planner-days", role: "group" }, ...dayButtons)),
        paceText, sessionList,
        el("div", { className: "planner-buttons" }, moreButton, calendarButton, copyButton), planNote);

    function planList() {
        let list;
        const mine = store.read("marvel-marathon", []);
        if (plan.source === "marathon" && mine.length) {
            list = mine.map(function (key) {
                return entries.find(function (entry) { return entry.key === key; });
            }).filter(Boolean);
        } else {
            list = ordered.filter(matches);
        }
        return list.filter(function (entry) {
            return entry.released && !store.done.has(entry.key);
        });
    }

    function makeSessions(list) {
        const out = [];
        const day = new Date(startInput.value + "T00:00:00");
        if (isNaN(day.getTime()) || !plan.days.length) {
            return out;
        }
        let used = 0;
        for (let guard = 0; used < list.length && guard < 3000; guard += 1) {
            if (plan.days.indexOf(day.getDay()) !== -1) {
                out.push({ date: new Date(day), titles: list.slice(used, used + plan.per) });
                used += plan.per;
            }
            day.setDate(day.getDate() + 1);
        }
        return out;
    }

    function paintPlanner() {
        const mine = store.read("marvel-marathon", []);
        sourceSelect.replaceChildren(
            el("option", { value: "page", textContent: "The list on this page" }),
            el("option", { value: "marathon", textContent: "My Fan Zone marathon (" + mine.length + ")", disabled: !mine.length }));
        sourceSelect.value = plan.source === "marathon" && mine.length ? "marathon" : "page";

        const list = planList();
        lastSessions = makeSessions(list);
        const todayText = isoDate(new Date());

        if (!list.length) {
            paceText.textContent = "Nothing left to plan. Everything in this list that is out is marked as watched.";
        } else if (!plan.days.length) {
            paceText.textContent = "Choose at least one day to watch on.";
        } else if (!lastSessions.length) {
            paceText.textContent = "Pick a valid start date.";
        } else {
            const last = lastSessions[lastSessions.length - 1].date;
            const span = Math.round((last - lastSessions[0].date) / 86400000) + 1;
            paceText.textContent = list.length + (list.length === 1 ? " title" : " titles") + " over " + lastSessions.length +
                (lastSessions.length === 1 ? " day" : " days") + ". You'd finish on " +
                last.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) +
                " (" + (span > 13 ? Math.round(span / 7) + " weeks" : span + (span === 1 ? " day" : " days")) + ").";
        }

        const shown = showAllSessions ? lastSessions : lastSessions.slice(0, 5);
        sessionList.replaceChildren(...shown.map(function (session) {
            const today = isoDate(session.date) === todayText;
            const titles = el("span", { className: "session-titles" }, ...session.titles.map(function (entry) {
                const button = el("button", { type: "button", className: "session-title", textContent: entry.title });
                button.addEventListener("click", function () {
                    entry.row.scrollIntoView({ block: "center" });
                    entry.row.classList.remove("is-flash");
                    void entry.row.offsetWidth; // Lets the animation start again.
                    entry.row.classList.add("is-flash");
                });
                return button;
            }));
            return el("li", { className: today ? "is-today" : "" },
                el("time", { textContent: today ? "Today" : prettyDay(session.date) }), titles);
        }));
        moreButton.hidden = lastSessions.length <= 5;
        moreButton.textContent = showAllSessions ? "Show fewer" : "Show all " + lastSessions.length + " days";
        calendarButton.disabled = copyButton.disabled = !lastSessions.length;
    }

    function scheduleText() {
        return lastSessions.map(function (session) {
            return prettyDay(session.date) + ": " + session.titles.map(function (entry) { return entry.title; }).join(", ");
        }).join("\n");
    }

    startInput.addEventListener("change", paintPlanner);
    perSelect.addEventListener("change", function () {
        plan.per = Number(perSelect.value) || 1;
        savePlan();
        paintPlanner();
    });
    sourceSelect.addEventListener("change", function () {
        plan.source = sourceSelect.value;
        savePlan();
        paintPlanner();
    });
    moreButton.addEventListener("click", function () {
        showAllSessions = !showAllSessions;
        paintPlanner();
    });
    copyButton.addEventListener("click", function () {
        const text = scheduleText();
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(function () {
                planNote.textContent = "Schedule copied.";
            }, function () {
                planNote.textContent = text;
            });
        } else {
            planNote.textContent = text;
        }
    });
    calendarButton.addEventListener("click", function () {
        const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Marvel fan marathon//EN"];
        lastSessions.forEach(function (session, index) {
            const next = new Date(session.date);
            next.setDate(next.getDate() + 1);
            lines.push("BEGIN:VEVENT", "UID:marvel-marathon-" + isoDate(session.date) + "-" + index + "@fan-site",
                "DTSTAMP:" + isoDate(new Date()).replace(/-/g, "") + "T000000Z",
                "DTSTART;VALUE=DATE:" + isoDate(session.date).replace(/-/g, ""),
                "DTEND;VALUE=DATE:" + isoDate(next).replace(/-/g, ""),
                "SUMMARY:Marvel marathon: " + session.titles.map(function (entry) { return entry.title; }).join(", ").replace(/[,;]/g, " "),
                "END:VEVENT");
        });
        lines.push("END:VCALENDAR");
        const link = el("a", {
            href: URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" })),
            download: "marvel-marathon.ics"
        });
        document.body.append(link);
        link.click();
        link.remove();
        store.write("marvel-ics", true);
        planNote.textContent = "Calendar file saved. Open it to add every day to your calendar.";
    });

    // "Jump to it" scrolls to the next title and lights its row up for a moment.
    let jumpTarget = null;
    const jump = el("button", { type: "button", textContent: "Jump to it" });
    jump.addEventListener("click", function () {
        if (!jumpTarget) {
            return;
        }
        const row = jumpTarget.row;
        row.scrollIntoView({ block: "center" });
        row.classList.remove("is-flash");
        void row.offsetWidth; // Lets the animation start again.
        row.classList.add("is-flash");
        setTimeout(function () {
            row.classList.remove("is-flash");
        }, 1500);
    });
    const emptyMessage = el("p", { className: "panel empty-message", hidden: true });
    const timeline = el("div", {});

    // ---------- Rows ----------

    entries.forEach(function (entry, index) {
        entry.toggle = el("button", { type: "button", className: "done-toggle" });
        entry.toggle.disabled = !entry.released;
        entry.toggle.addEventListener("click", function () {
            const wasFinished = everythingWatched();
            store.done.toggle(entry.key);
            update();
            if (store.done.has(entry.key)) {
                entry.toggle.classList.remove("is-popping");
                void entry.toggle.offsetWidth; // Lets the animation start again.
                entry.toggle.classList.add("is-popping");
            }
            if (!wasFinished && everythingWatched()) {
                window.Toast.show("You've watched everything. Avengers, assemble!", { big: true });
                window.Burst(progress.element, 30);
            }
        });

        const trailer = el("a", {
            href: "https://www.youtube.com/watch?v=" + entry.trailer,
            target: "_blank",
            rel: "noopener",
            textContent: "Trailer"
        });
        trailer.setAttribute("aria-label", entry.title + " trailer on YouTube");

        entry.number = el("span", { className: "timeline-number" });
        entry.estimate = el("span", { className: "badge", textContent: "Estimated place" });

        const details = [entry.type, formatDate(entry.date), entry.saga].filter(Boolean).join(" · ");
        entry.row = el("li", { className: "timeline-item" },
            entry.number,
            el("div", { className: "timeline-info" },
                el("h3", { id: "entry-" + index, textContent: entry.title }),
                el("p", { textContent: details }),
                trailer,
                entry.estimate),
            entry.toggle
        );
        entry.toggle.setAttribute("aria-describedby", "entry-" + index);
        entry.row.dataset.key = entry.key;
        addBackground(entry);
    });

    // ---------- Order and grouping ----------

    let ordered = [];
    let groups = [];

    // Release order gets a heading per year; story order is one continuous list.
    function arrange() {
        ordered = entries.slice().sort(orders[activeOrder].compare);
        groups = [];

        ordered.forEach(function (entry, index) {
            const heading = activeOrder === "release" ? entry.date.slice(0, 4) : "From the beginning";
            let group = groups[groups.length - 1];
            if (!group || group.heading !== heading) {
                const list = el("ol", { className: "timeline" });
                group = {
                    heading: heading,
                    list: list,
                    entries: [],
                    section: el("section", {}, el("h2", { textContent: heading }), list)
                };
                groups.push(group);
            }
            entry.number.textContent = index + 1;
            entry.estimate.hidden = !(activeOrder === "story" && entry.estimated);
            group.entries.push(entry);
            group.list.append(entry.row);
        });

        timeline.replaceChildren(...groups.map(function (group) { return group.section; }));
        orderNote.textContent = orders[activeOrder].note;
    }

    // ---------- Refresh ----------

    function matches(entry) {
        return (!activeType || entry.category === activeType) &&
            (!activeSaga || entry.saga === activeSaga);
    }

    function update() {
        const hide = hideWatched.getAttribute("aria-pressed") === "true";
        let next = null;
        let shown = 0;

        ordered.forEach(function (entry) {
            const watched = entry.released && store.done.has(entry.key);
            const match = matches(entry);

            entry.toggle.textContent = !entry.released ? "Coming soon" : watched ? "✓ Watched" : "Mark watched";
            entry.toggle.setAttribute("aria-pressed", String(watched));
            entry.row.classList.toggle("is-done", watched);
            entry.row.classList.remove("is-next");
            entry.row.hidden = !match || (hide && watched);

            if (!entry.row.hidden) {
                shown += 1;
            }
            if (!next && match && entry.released && !watched) {
                next = entry;
            }
        });

        groups.forEach(function (group) {
            group.section.hidden = group.entries.every(function (entry) {
                return entry.row.hidden;
            });
        });

        const counted = ordered.filter(function (entry) {
            return entry.released && matches(entry);
        });
        progress.update(counted.map(function (entry) {
            return entry.key;
        }));

        jumpTarget = next;
        if (next) {
            next.row.classList.add("is-next");
            nextUp.replaceChildren("Next up: " + next.title, jump);
        } else {
            nextUp.replaceChildren(counted.length ? "You're all caught up." : "");
        }
        progress.element.classList.toggle("is-complete", counted.length > 0 && counted.every(function (entry) {
            return store.done.has(entry.key);
        }));

        paintPlanner();
        emptyMessage.hidden = shown > 0;
        emptyMessage.textContent = counted.length
            ? "Everything here is marked as watched."
            : "Nothing matches these filters.";
    }

    root.replaceChildren(
        orderRow, orderNote, sagaRow, typeRow,
        progress.element, nextUp, planner, emptyMessage, timeline
    );
    arrange();
    update();

    // Stay current after changes in another tab or after using "back".
    window.addEventListener("storage", update);
    window.addEventListener("pageshow", update);
})();
