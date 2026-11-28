// Builds the Comics, Series, Movies and Characters pages from the data file
// loaded before this script: cards, search, filters, sorting, favorites and
// the details pop-up.

(function () {
    "use strict";

    const collection = window.COLLECTION;
    const root = document.getElementById("gallery-root");
    const STORAGE_KEY = "marvel-favorites";
    const today = new Date().toISOString().slice(0, 10);

    // Small helper to create an element with properties and children.
    function el(tag, props, ...children) {
        const node = document.createElement(tag);
        Object.assign(node, props);
        node.append(...children.filter(Boolean));
        return node;
    }

    // ---------- Favorites (saved in this browser) ----------

    function loadFavorites() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            return new Set(Array.isArray(saved) ? saved : []);
        } catch (error) {
            return new Set();
        }
    }

    const favorites = loadFavorites();

    function favoriteKey(item) {
        return collection.name + ":" + item.id;
    }

    function toggleFavorite(item) {
        const key = favoriteKey(item);

        // Re-read first so changes made in another tab are not overwritten.
        loadFavorites().forEach(function (saved) {
            favorites.add(saved);
        });

        if (favorites.has(key)) {
            favorites.delete(key);
        } else {
            favorites.add(key);
        }

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(favorites)));
        } catch (error) {
            // Storage can be blocked; favorites then last until the page closes.
        }

        paintStar(item.star, item);
        if (dialog.open && current === item) {
            paintDialogFavorite();
        }
        update();
    }

    function paintStar(button, item) {
        const saved = favorites.has(favoriteKey(item));
        button.textContent = saved ? "★" : "☆";
        button.setAttribute("aria-pressed", String(saved));
        button.setAttribute("aria-label", "Favorite " + item.title);
        button.title = saved ? "Remove from favorites" : "Add to favorites";
    }

    // ---------- Pictures ----------

    function picture(item) {
        if (!item.image) {
            return initials(item);
        }

        const image = el("img", {
            className: "card-image",
            src: item.image,
            alt: "",
            loading: "lazy"
        });
        image.addEventListener("error", function () {
            image.replaceWith(initials(item));
        });
        return image;
    }

    // Stands in for a missing picture.
    function initials(item) {
        const letters = item.title
            .replace(/^(The|Doctor) /, "")
            .split(/[\s-]+/)
            .slice(0, 2)
            .map(function (word) { return word.charAt(0); })
            .join("")
            .toUpperCase();
        const badge = el("span", {
            className: "initials is-" + (item.group || "").toLowerCase(),
            textContent: letters
        });
        badge.setAttribute("aria-hidden", "true");
        return badge;
    }

    // ---------- Toolbar ----------

    const search = el("input", { type: "search", placeholder: collection.searchHint });
    search.setAttribute("aria-label", collection.searchHint);

    const sort = el("select", {}, ...collection.sorts.map(function (option) {
        return el("option", { value: option.value, textContent: option.label });
    }));
    sort.setAttribute("aria-label", "Sort");

    let activeGroup = "";
    const groups = collection.groups || [];

    function chip(label, pressed) {
        const button = el("button", { type: "button", className: "chip", textContent: label });
        button.setAttribute("aria-pressed", String(pressed));
        return button;
    }

    const groupChips = groups.length ? ["All"].concat(groups).map(function (name) {
        const value = name === "All" ? "" : name;
        const button = chip(name, value === activeGroup);
        button.addEventListener("click", function () {
            activeGroup = value;
            groupChips.forEach(function (other) {
                other.setAttribute("aria-pressed", String(other === button));
            });
            update();
        });
        return button;
    }) : [];

    const onlyFavorites = chip("★ Favorites", false);
    onlyFavorites.addEventListener("click", function () {
        const pressed = onlyFavorites.getAttribute("aria-pressed") !== "true";
        onlyFavorites.setAttribute("aria-pressed", String(pressed));
        update();
    });

    const count = el("p", { className: "result-count" });
    count.setAttribute("role", "status");
    const emptyMessage = el("p", { className: "panel empty-message", hidden: true });
    const grid = el("ul", { className: "gallery " + collection.layout });

    // ---------- Cards ----------

    collection.items.forEach(function (item, index) {
        item.order = index;
        item.searchText = [item.title, item.subtitle, item.meta, item.group, item.description]
            .join(" ")
            .toLowerCase();

        const open = el("button", { type: "button", className: "card-open" },
            picture(item),
            el("span", { className: "card-body" },
                el("span", { className: "card-title", textContent: item.title }),
                el("span", { className: "card-subtitle", textContent: item.subtitle }),
                item.date > today && el("span", { className: "badge", textContent: "Coming soon" })
            )
        );
        open.addEventListener("click", function () {
            show(item);
            dialog.showModal();
        });

        item.star = el("button", { type: "button", className: "favorite" });
        item.star.addEventListener("click", function () {
            toggleFavorite(item);
        });
        paintStar(item.star, item);

        item.card = el("li", { className: "card" }, open, item.star);
    });

    // ---------- Search, filter and sort ----------

    const comparers = {
        default: function (a, b) { return a.order - b.order; },
        title: function (a, b) { return a.title.localeCompare(b.title); },
        oldest: function (a, b) { return a.date.localeCompare(b.date); },
        newest: function (a, b) { return b.date.localeCompare(a.date); }
    };

    let visible = [];

    function update() {
        const query = search.value.trim().toLowerCase();
        const favoritesOnly = onlyFavorites.getAttribute("aria-pressed") === "true";
        const sorted = collection.items.slice().sort(comparers[sort.value]);

        visible = sorted.filter(function (item) {
            return item.searchText.includes(query) &&
                (!activeGroup || item.group === activeGroup) &&
                (!favoritesOnly || favorites.has(favoriteKey(item)));
        });

        // Only move cards when the order changes, so keyboard focus is kept.
        sorted.forEach(function (item, index) {
            if (grid.children[index] !== item.card) {
                grid.insertBefore(item.card, grid.children[index] || null);
            }
            item.card.hidden = !visible.includes(item);
        });

        count.textContent = "Showing " + visible.length + " of " + collection.items.length;
        emptyMessage.hidden = visible.length > 0;
        emptyMessage.textContent = favoritesOnly && !query && !activeGroup
            ? "No favorites yet. Select the ☆ on a card to save it."
            : "Nothing matches. Try a different search or filter.";
    }

    // ---------- Details pop-up ----------

    const media = el("div", { className: "details-media" });
    const heading = el("h2", { id: "details-title" });
    const meta = el("p", { className: "details-meta" });
    const text = el("p", {});
    const link = el("a", { className: "button", target: "_blank", rel: "noopener" });
    const favoriteButton = el("button", { type: "button", className: "button secondary" });
    const body = el("div", { className: "details-body" },
        media,
        el("div", {}, heading, meta, text,
            el("div", { className: "details-actions" }, link, favoriteButton))
    );

    function navButton(label, action) {
        const button = el("button", { type: "button", className: "button secondary", textContent: label });
        button.addEventListener("click", action);
        return button;
    }

    const previous = navButton("← Previous", function () { step(-1); });
    const next = navButton("Next →", function () { step(1); });
    const dialog = el("dialog", { className: "details" },
        body,
        el("div", { className: "details-nav" },
            previous,
            navButton("Close", function () { dialog.close(); }),
            next)
    );
    dialog.setAttribute("aria-labelledby", "details-title");

    let current = null;

    function paintDialogFavorite() {
        const saved = favorites.has(favoriteKey(current));
        favoriteButton.textContent = saved ? "★ Saved" : "☆ Add to favorites";
        favoriteButton.setAttribute("aria-pressed", String(saved));
    }

    function trailerFrame(item) {
        const frame = el("iframe", {
            className: "media",
            src: "https://www.youtube.com/embed/" + item.trailer,
            title: item.title + " trailer",
            allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
            allowFullscreen: true
        });
        // YouTube refuses to play without a referrer.
        frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        return frame;
    }

    function show(item) {
        current = item;
        body.classList.toggle("stacked", Boolean(item.trailer));
        media.replaceChildren(item.trailer ? trailerFrame(item) : picture(item));
        if (!item.trailer && media.firstChild.tagName === "IMG") {
            media.firstChild.alt = (collection.name === "comics" ? "Cover of " : "Artwork of ") + item.title;
        }

        heading.textContent = item.title;
        meta.textContent = [item.subtitle, item.meta].filter(Boolean).join(" · ");
        text.textContent = item.description;

        const target = item.trailer
            ? { url: "https://www.youtube.com/watch?v=" + item.trailer, label: "Watch on YouTube" }
            : item.link;
        link.hidden = !target;
        if (target) {
            link.href = target.url;
            link.textContent = target.label;
        }

        paintDialogFavorite();
        previous.disabled = next.disabled = visible.length < 2;
    }

    // Move to the previous (-1) or next (+1) card currently on screen.
    function step(direction) {
        if (!visible.length) {
            return;
        }
        let index = visible.indexOf(current);
        if (index === -1) {
            index = direction > 0 ? -1 : 0;
        }
        show(visible[(index + direction + visible.length) % visible.length]);
    }

    favoriteButton.addEventListener("click", function () {
        toggleFavorite(current);
    });

    dialog.addEventListener("keydown", function (event) {
        if (event.key === "ArrowLeft") {
            step(-1);
        } else if (event.key === "ArrowRight") {
            step(1);
        }
    });

    // Clicking the dark area around the pop-up closes it.
    dialog.addEventListener("click", function (event) {
        if (event.target !== dialog) {
            return;
        }
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) {
            dialog.close();
        }
    });

    // Removing the player stops any trailer that is still playing.
    dialog.addEventListener("close", function () {
        media.replaceChildren();
    });

    // ---------- Put the page together ----------

    search.addEventListener("input", update);
    sort.addEventListener("change", update);

    root.replaceChildren(
        el("div", { className: "toolbar" }, search, sort, onlyFavorites),
        groupChips.length ? el("div", { className: "toolbar" }, ...groupChips) : "",
        count,
        emptyMessage,
        grid,
        dialog
    );
    update();
})();
