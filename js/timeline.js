// Watch Order page: movies and series in one release-order list.

(function () {
    "use strict";

    const root = document.getElementById("timeline-root");
    const store = window.Store;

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

    const entries = ["movies", "series"].flatMap(function (name) {
        return window.COLLECTIONS[name].items.map(function (item) {
            return {
                key: name + ":" + item.id,
                // category drives the filter buttons; type is what the row shows.
                category: name === "movies" ? "Movie" : "Series",
                type: name === "movies" ? "Movie" : item.meta,
                title: item.title,
                date: item.date,
                trailer: item.trailer,
                // Movie thumbnails have a sharper, wider version for these rows.
                image: item.image.replace("/hqdefault.jpg", "/maxresdefault.jpg"),
                fallback: item.image,
                released: item.date <= store.today
            };
        });
    }).sort(function (a, b) {
        return a.date.localeCompare(b.date) || a.title.localeCompare(b.title);
    });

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

    let activeType = "";
    const typeChips = [["Everything", ""], ["Movies", "Movie"], ["Series & specials", "Series"]].map(function (pair) {
        const button = chip(pair[0], pair[1] === activeType);
        button.addEventListener("click", function () {
            activeType = pair[1];
            typeChips.forEach(function (other) {
                other.setAttribute("aria-pressed", String(other === button));
            });
            update();
        });
        return button;
    });

    const hideWatched = chip("Hide watched", false);
    hideWatched.addEventListener("click", function () {
        const pressed = hideWatched.getAttribute("aria-pressed") !== "true";
        hideWatched.setAttribute("aria-pressed", String(pressed));
        update();
    });

    const progress = store.createProgress("Watched");
    const nextUp = el("p", { className: "next-up" });
    const emptyMessage = el("p", { className: "panel empty-message", hidden: true });

    // ---------- Timeline, grouped by year ----------

    const years = [];

    entries.forEach(function (entry, index) {
        const year = entry.date.slice(0, 4);
        let group = years[years.length - 1];
        if (!group || group.year !== year) {
            const list = el("ol", { className: "timeline" });
            group = {
                year: year,
                list: list,
                entries: [],
                section: el("section", {}, el("h2", { textContent: year }), list)
            };
            years.push(group);
        }

        entry.toggle = el("button", { type: "button", className: "done-toggle" });
        entry.toggle.disabled = !entry.released;
        entry.toggle.addEventListener("click", function () {
            store.done.toggle(entry.key);
            update();
        });

        const trailer = el("a", {
            href: "https://www.youtube.com/watch?v=" + entry.trailer,
            target: "_blank",
            rel: "noopener",
            textContent: "Trailer"
        });
        trailer.setAttribute("aria-label", entry.title + " trailer on YouTube");

        entry.row = el("li", { className: "timeline-item" },
            el("span", { className: "timeline-number", textContent: index + 1 }),
            el("div", { className: "timeline-info" },
                el("h3", { id: "entry-" + index, textContent: entry.title }),
                el("p", { textContent: entry.type + " · " + formatDate(entry.date) }),
                trailer),
            entry.toggle
        );
        entry.toggle.setAttribute("aria-describedby", "entry-" + index);
        addBackground(entry);

        group.entries.push(entry);
        group.list.append(entry.row);
    });

    // ---------- Refresh ----------

    function update() {
        const hide = hideWatched.getAttribute("aria-pressed") === "true";
        let next = null;
        let shown = 0;

        entries.forEach(function (entry) {
            const watched = entry.released && store.done.has(entry.key);
            const matches = !activeType || entry.category === activeType;

            entry.toggle.textContent = !entry.released ? "Coming soon" : watched ? "✓ Watched" : "Mark watched";
            entry.toggle.setAttribute("aria-pressed", String(watched));
            entry.row.classList.toggle("is-done", watched);
            entry.row.classList.remove("is-next");
            entry.row.hidden = !matches || (hide && watched);

            if (!entry.row.hidden) {
                shown += 1;
            }
            if (!next && matches && entry.released && !watched) {
                next = entry;
            }
        });

        years.forEach(function (group) {
            group.section.hidden = group.entries.every(function (entry) {
                return entry.row.hidden;
            });
        });

        progress.update(entries.filter(function (entry) {
            return entry.released && (!activeType || entry.category === activeType);
        }).map(function (entry) {
            return entry.key;
        }));

        if (next) {
            next.row.classList.add("is-next");
            nextUp.textContent = "Next up: " + next.title;
        } else {
            nextUp.textContent = "You're all caught up.";
        }

        emptyMessage.hidden = shown > 0;
        emptyMessage.textContent = "Everything here is marked as watched.";
    }

    root.replaceChildren(
        el("div", { className: "toolbar" }, ...typeChips, hideWatched),
        progress.element,
        nextUp,
        emptyMessage,
        ...years.map(function (group) { return group.section; })
    );
    update();

    // Stay current after changes in another tab or after using "back".
    window.addEventListener("storage", update);
    window.addEventListener("pageshow", update);
})();
