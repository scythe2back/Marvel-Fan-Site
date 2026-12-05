// Builds the Comics, Series, Movies and Characters pages from the data file
// loaded before this script: cards, search, filters, sorting, favorites,
// read/watched tracking and the details pop-up.

(function () {
    "use strict";

    const root = document.getElementById("gallery-root");
    const collection = window.COLLECTIONS[root.dataset.collection];
    const store = window.Store;
    const doneLabel = collection.doneLabel; // Not set for characters.

    // Small helper to create an element with properties and children.
    function el(tag, props, ...children) {
        const node = document.createElement(tag);
        Object.assign(node, props);
        node.append(...children.filter(Boolean));
        return node;
    }

    // ---------- Favorites and progress (saved in this browser) ----------

    function itemKey(item) {
        return collection.name + ":" + item.id;
    }

    function isReleased(item) {
        return !(item.date > store.today);
    }

    function isDone(item) {
        return Boolean(doneLabel) && isReleased(item) && store.done.has(itemKey(item));
    }

    // Updates every control after something is saved.
    function refresh() {
        collection.items.forEach(paintCard);
        if (dialog.open) {
            paintDialogButtons();
        }
        update();
    }

    // A little jump on a button that has just been used.
    function pop(button) {
        button.classList.remove("is-popping");
        void button.offsetWidth; // Lets the animation start again.
        button.classList.add("is-popping");
        button.addEventListener("animationend", function () {
            button.classList.remove("is-popping");
        }, { once: true });
    }

    function everythingDone() {
        return collection.items.filter(isReleased).every(function (item) {
            return store.done.has(itemKey(item));
        });
    }

    const finished = {
        comics: "You've read every landmark story. Excelsior!",
        movies: "You've watched every released movie. Avengers, assemble!",
        series: "You've watched every series. What a multiverse marathon!"
    };

    function toggleFavorite(item, origin) {
        store.favorites.toggle(itemKey(item));
        refresh();
        const saved = store.favorites.has(itemKey(item));
        if (saved) {
            pop(origin);
        }
    }

    function toggleDone(item, origin) {
        const wasFinished = everythingDone();
        store.done.toggle(itemKey(item));
        refresh();
        if (isDone(item)) {
            pop(origin);
        }
        if (!wasFinished && everythingDone()) {
            window.Toast.show(finished[collection.name] || "All done. Excelsior!", { big: true });
            window.Burst(progress.element, 30);
        }
    }

    function paintCard(item) {
        paintStar(item.star, item);
        if (item.doneButton) {
            paintDone(item.doneButton, item);
            item.card.classList.toggle("is-done", isDone(item));
        }
    }

    function paintDone(button, item) {
        const done = isDone(item);
        button.disabled = !isReleased(item);
        button.textContent = !isReleased(item) ? "Coming soon"
            : done ? "✓ " + doneLabel : "Mark " + doneLabel.toLowerCase();
        button.setAttribute("aria-pressed", String(done));
    }

    function paintStar(button, item) {
        const saved = store.favorites.has(itemKey(item));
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
        image.addEventListener("load", function () {
            image.classList.add("is-loaded");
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

    let hideDone = null;
    const progress = doneLabel ? store.createProgress(doneLabel) : null;
    if (doneLabel) {
        hideDone = chip("Hide " + doneLabel.toLowerCase(), false);
        hideDone.addEventListener("click", function () {
            const pressed = hideDone.getAttribute("aria-pressed") !== "true";
            hideDone.setAttribute("aria-pressed", String(pressed));
            update();
        });
    }

    const count = el("p", { className: "result-count" });
    count.setAttribute("role", "status");
    // Shown when nothing matches: a picture, what happened and a way out.
    const emptyIcon = el("span", { className: "empty-icon" });
    emptyIcon.setAttribute("aria-hidden", "true");
    emptyIcon.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" ' +
        'stroke-linecap="round" stroke-linejoin="round"><path d="M24 4l16 6v12c0 10-7 18-16 22-9-4-16-12-16-22V10z"/>' +
        '<path d="M19 19a5 5 0 1 1 7 4.5c-1.5.8-2 1.7-2 3"/><circle cx="24" cy="33" r="0.8" fill="currentColor"/></svg>';
    const emptyText = el("p", {});
    const clearButton = el("button", { type: "button", className: "button secondary", textContent: "Clear search and filters" });
    clearButton.addEventListener("click", function () {
        search.value = "";
        activeGroup = "";
        groupChips.forEach(function (other, index) {
            other.setAttribute("aria-pressed", String(index === 0));
        });
        onlyFavorites.setAttribute("aria-pressed", "false");
        if (hideDone) {
            hideDone.setAttribute("aria-pressed", "false");
        }
        update();
        search.focus();
    });
    const emptyMessage = el("div", { className: "panel empty-message", hidden: true }, emptyIcon, emptyText, clearButton);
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
                !isReleased(item) && el("span", { className: "badge", textContent: "Coming soon" })
            )
        );
        open.addEventListener("click", function () {
            show(item);
            openDetails();
        });

        item.star = el("button", { type: "button", className: "favorite" });
        item.star.addEventListener("click", function () {
            toggleFavorite(item, item.star);
        });
        if (doneLabel) {
            item.doneButton = el("button", { type: "button", className: "done-toggle" });
            item.doneButton.setAttribute("aria-description", item.title);
            item.doneButton.addEventListener("click", function () {
                toggleDone(item, item.doneButton);
            });
        }

        item.card = el("li", { className: "card" }, open, item.doneButton, item.star);
        // Lets the stylesheet pick out particular titles and their characters.
        item.card.dataset.key = itemKey(item);
        if ((item.appearances || []).includes("movies:doomsday")) {
            item.card.dataset.doomsday = "";
        }
        paintCard(item);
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
                (!activeGroup || (item.tags || [item.group]).includes(activeGroup)) &&
                (!favoritesOnly || store.favorites.has(itemKey(item))) &&
                !(hideDone && hideDone.getAttribute("aria-pressed") === "true" && isDone(item));
        });

        // Only move cards when the order changes, so keyboard focus is kept.
        sorted.forEach(function (item, index) {
            if (grid.children[index] !== item.card) {
                grid.insertBefore(item.card, grid.children[index] || null);
            }
            item.card.hidden = !visible.includes(item);
        });

        if (progress) {
            progress.update(collection.items.filter(isReleased).map(itemKey));
            progress.element.classList.toggle("is-complete", everythingDone());
        }

        const soon = visible.filter(function (item) { return !isReleased(item); }).length;
        count.textContent = "Showing " + visible.length + " of " + collection.items.length +
            (soon ? " · " + soon + " coming soon" : "");
        emptyMessage.hidden = visible.length > 0;
        const hiding = hideDone && hideDone.getAttribute("aria-pressed") === "true";
        clearButton.hidden = !(query || activeGroup || favoritesOnly || hiding);
        emptyText.textContent = favoritesOnly && !query && !activeGroup &&
            !collection.items.some(function (item) { return store.favorites.has(itemKey(item)); })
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
    const doneButton = el("button", { type: "button", className: "button secondary" });
    const appearanceList = el("ul", {});
    const appearances = el("div", { className: "details-appearances" },
        el("h3", { textContent: "Appears in" }), appearanceList);
    const costarHeading = el("h3", {});
    const costarList = el("ul", {});
    const costars = el("div", { className: "details-costars" }, costarHeading, costarList);

    // Comics, movies and series: your own star rating.
    const ratingText = el("span", { className: "rating-text" });
    const ratingStars = [1, 2, 3, 4, 5].map(function (stars) {
        const star = el("button", { type: "button", textContent: "★" });
        star.setAttribute("aria-label", stars + (stars === 1 ? " star" : " stars"));
        star.addEventListener("click", function () {
            const same = store.ratings.get(itemKey(current)) === stars;
            store.ratings.set(itemKey(current), same ? 0 : stars);
            paintRating();
        });
        return star;
    });
    const rating = el("div", { className: "details-rating" },
        el("h3", { textContent: "Your rating" }),
        el("div", { className: "rating-row" }, el("div", { className: "stars" }, ...ratingStars), ratingText));

    function paintRating() {
        const value = store.ratings.get(itemKey(current));
        ratingStars.forEach(function (star, index) {
            star.classList.toggle("on", index < value);
            star.setAttribute("aria-pressed", String(index < value));
        });
        ratingText.textContent = value ? value + " of 5. Select the same star again to clear it." : "Not rated yet";
    }

    // Characters only: pick someone else and see which titles they share.
    const compareSelect = el("select", {});
    compareSelect.setAttribute("aria-label", "Compare with another character");
    const compareResult = el("div", { className: "compare-result" });
    compareResult.setAttribute("aria-live", "polite");
    const compare = el("details", { className: "details-compare" },
        el("summary", { textContent: "Compare with another character" }), compareSelect, compareResult);
    if (collection.name === "characters") {
        compareSelect.append(el("option", { value: "", textContent: "Choose a character…" }));
        collection.items.slice().sort(function (a, b) {
            return a.title.localeCompare(b.title);
        }).forEach(function (person) {
            compareSelect.append(el("option", { value: person.id, textContent: person.title }));
        });
    }
    const body = el("div", { className: "details-body" },
        media,
        el("div", {}, heading, meta, text, appearances, costars, compare, rating,
            el("div", { className: "details-actions" }, link, doneLabel && doneButton, favoriteButton))
    );

    function navButton(label, action) {
        const button = el("button", { type: "button", className: "button secondary", textContent: label });
        button.addEventListener("click", action);
        return button;
    }

    const previous = navButton("← Previous", function () { step(-1); });
    const next = navButton("Next →", function () { step(1); });
    const close = navButton("Close", function () { dialog.close(); });
    // The pop-up opens with this button focused. Otherwise focus lands inside the
    // trailer, where the arrow keys and Escape cannot reach the pop-up.
    close.autofocus = true; // Focus is moved without scrolling (see openDetails), so a phone opens at the top.
    const dialog = el("dialog", { className: "details" },
        body,
        el("div", { className: "details-nav" }, previous, close, next)
    );
    dialog.setAttribute("aria-labelledby", "details-title");

    let current = null;

    // Open the pop-up at its top. The Close button is at the bottom, so focusing it normally
    // scrolls a phone's pop-up to the end.
    function openDetails() {
        dialog.showModal();
        close.focus({ preventScroll: true });
        dialog.scrollTop = 0;
        requestAnimationFrame(function () { dialog.scrollTop = 0; });
    }

    function paintDialogButtons() {
        const saved = store.favorites.has(itemKey(current));
        favoriteButton.textContent = saved ? "★ Saved" : "☆ Add to favorites";
        favoriteButton.setAttribute("aria-pressed", String(saved));
        if (doneLabel) {
            paintDone(doneButton, current);
        }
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

    // Links to the movies and series a character is in, oldest first.
    function showAppearances(item) {
        const entries = (item.appearances || []).map(function (key) {
            const parts = key.split(":");
            const found = window.COLLECTIONS[parts[0]].items.find(function (other) {
                return other.id === parts[1];
            });
            return found && { page: parts[0], item: found };
        }).filter(Boolean).sort(function (a, b) {
            return a.item.date.localeCompare(b.item.date);
        });

        appearances.hidden = !entries.length;
        appearanceList.replaceChildren(...entries.map(function (entry) {
            const note = entry.item.date.slice(0, 4) +
                (entry.page === "series" ? " series" : "") +
                (isReleased(entry.item) ? "" : ", coming soon");
            return el("li", {},
                el("a", { href: entry.page + ".html#" + entry.item.id },
                    entry.item.title + " ",
                    el("span", { textContent: "(" + note + ")" })));
        }));
    }

    // Characters that share the most titles with this one.
    function costarsOf(item) {
        const mine = new Set(item.appearances || []);
        return collection.items.filter(function (other) {
            return other !== item;
        }).map(function (other) {
            const shared = (other.appearances || []).filter(function (key) { return mine.has(key); }).length;
            return { item: other, shared: shared };
        }).filter(function (entry) {
            return entry.shared >= 2;
        }).sort(function (a, b) {
            return b.shared - a.shared || a.item.order - b.item.order;
        }).slice(0, 6);
    }

    function portrait(person) {
        const image = el("img", { src: person.image, alt: "", loading: "lazy" });
        image.addEventListener("error", function () {
            image.hidden = true;
        });
        return image;
    }

    // On a character: who they are often seen with. On a movie or series: who is in it.
    function showCostars(item) {
        const everyone = window.COLLECTIONS.characters;
        const rows = [];
        let title = "";
        let more = 0;

        if (collection.name === "characters") {
            title = "Often seen with";
            costarsOf(item).forEach(function (entry) {
                const button = el("button", { type: "button", className: "costar", title: "Together in " + entry.shared + " titles" },
                    portrait(entry.item), el("span", { textContent: entry.item.title }));
                button.addEventListener("click", function () {
                    show(entry.item);
                    dialog.scrollTop = 0;
                    heading.tabIndex = -1;
                    heading.focus();
                });
                rows.push(el("li", {}, button));
            });
        } else if (everyone && (collection.name === "movies" || collection.name === "series")) {
            title = "Characters";
            const key = collection.name + ":" + item.id;
            const cast = everyone.items.filter(function (person) {
                return person.appearances.includes(key);
            });
            more = Math.max(0, cast.length - 14);
            cast.slice(0, 14).forEach(function (person) {
                rows.push(el("li", {}, el("a", { className: "costar", href: "characters.html#" + person.id },
                    portrait(person), el("span", { textContent: person.title }))));
            });
        }

        if (more) {
            rows.push(el("li", { className: "costar-more" },
                el("a", { href: "characters.html", textContent: "+" + more + " more" })));
        }
        costars.hidden = !rows.length;
        costarHeading.textContent = title;
        costarList.replaceChildren(...rows);
    }

    function findTitle(key) {
        const parts = key.split(":");
        return window.COLLECTIONS[parts[0]].items.find(function (other) {
            return other.id === parts[1];
        });
    }

    function showComparison() {
        const other = collection.items.find(function (person) {
            return person.id === compareSelect.value;
        });
        if (!other) {
            compareResult.replaceChildren();
            return;
        }
        const mine = new Set(current.appearances || []);
        const shared = (other.appearances || []).filter(function (key) {
            return mine.has(key);
        }).map(findTitle).filter(Boolean).sort(function (a, b) {
            return a.date.localeCompare(b.date);
        });

        const faces = el("div", { className: "compare-faces" },
            portrait(current), el("span", { textContent: shared.length }), portrait(other));
        faces.setAttribute("aria-hidden", "true");
        const summary = el("p", {}, shared.length
            ? current.title + " and " + other.title + " are together in " + shared.length +
                (shared.length === 1 ? " title:" : " titles:")
            : current.title + " and " + other.title + " have not shared a title yet.");
        const open = el("button", { type: "button", className: "button secondary", textContent: "Open " + other.title });
        open.addEventListener("click", function () {
            show(other);
            dialog.scrollTop = 0;
            heading.tabIndex = -1;
            heading.focus();
        });
        const parts = [faces, summary];
        if (shared.length) {
            const list = el("ul", {}, ...shared.slice(0, 8).map(function (title) {
                return el("li", { textContent: title.title });
            }));
            if (shared.length > 8) {
                list.append(el("li", { textContent: "and " + (shared.length - 8) + " more" }));
            }
            parts.push(list);
        }
        parts.push(open);
        compareResult.replaceChildren(...parts);
    }

    compareSelect.addEventListener("change", showComparison);

    // The pop-up picture: a framed card with a glow, a few facts and a shine that
    // follows the pointer.
    function portraitCard(item) {
        const art = el("div", { className: "portrait-art" }, picture(item));
        const caption = el("div", { className: "portrait-caption" });
        const tag = (item.subtitle || "").split(" · ")[0];
        if (tag) {
            caption.append(el("span", { className: "portrait-tag", textContent: tag }));
        }
        if (collection.name === "characters") {
            const years = (item.appearances || []).map(findTitle).filter(Boolean).map(function (title) {
                return title.date.slice(0, 4);
            }).sort();
            const stats = el("ul", { className: "portrait-stats" });
            if (years.length) {
                stats.append(
                    el("li", {}, el("strong", { textContent: String(years.length) }), " titles"),
                    el("li", {}, "since ", el("strong", { textContent: years[0] })));
                caption.append(stats);
            }
        }
        if (caption.children.length) {
            art.append(caption);
        }

        const card = el("div", { className: "portrait-card" }, art);
        if (item.image) {
            const glow = el("span", { className: "portrait-glow" });
            glow.style.backgroundImage = 'url("' + item.image + '")';
            card.prepend(glow);
        }
        if (window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
            card.addEventListener("pointermove", function (event) {
                const box = card.getBoundingClientRect();
                const x = (event.clientX - box.left) / box.width;
                const y = (event.clientY - box.top) / box.height;
                card.style.setProperty("--ry", ((x - 0.5) * 14).toFixed(1) + "deg");
                card.style.setProperty("--rx", ((0.5 - y) * 14).toFixed(1) + "deg");
                card.style.setProperty("--gx", (x * 100).toFixed(0) + "%");
                card.style.setProperty("--gy", (y * 100).toFixed(0) + "%");
            });
            card.addEventListener("pointerleave", function () {
                ["--rx", "--ry", "--gx", "--gy"].forEach(function (name) {
                    card.style.removeProperty(name);
                });
            });
        }
        return card;
    }

    function show(item) {
        current = item;
        // Lets other scripts know which title the pop-up is showing, however it was opened.
        dialog.dataset.id = item.id;
        compare.hidden = collection.name !== "characters";
        rating.hidden = collection.name === "characters" || !isReleased(item);
        paintRating();
        compare.open = false;
        compareSelect.value = "";
        compareResult.replaceChildren();
        Array.from(compareSelect.options).forEach(function (option) {
            option.disabled = option.value === item.id;
        });
        body.classList.toggle("stacked", Boolean(item.trailer));
        media.replaceChildren(item.trailer ? trailerFrame(item) : portraitCard(item));
        if (!item.trailer && media.firstChild.tagName === "IMG") {
            media.firstChild.alt = (collection.name === "comics" ? "Cover of " : "Artwork of ") + item.title;
        }

        heading.textContent = item.title;
        meta.textContent = [item.subtitle, item.meta].filter(Boolean).join(" · ");
        text.textContent = item.description;
        showAppearances(item);
        showCostars(item);

        // Only comics have a link; trailers play in the pop-up itself.
        link.hidden = !item.link;
        if (item.link) {
            link.href = item.link.url;
            link.textContent = item.link.label;
        }

        paintDialogButtons();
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
        toggleFavorite(current, favoriteButton);
    });
    doneButton.addEventListener("click", function () {
        toggleDone(current, doneButton);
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
        // Otherwise reloading the page would open the same title again.
        if (location.hash) {
            history.replaceState(null, "", location.pathname + location.search);
        }
    });

    // An address such as movies.html#endgame opens that title's pop-up.
    function openFromAddress() {
        const item = collection.items.find(function (other) {
            return "#" + other.id === location.hash;
        });
        if (item) {
            show(item);
            if (!dialog.open) {
                openDetails();
            }
        }
    }

    // ---------- Put the page together ----------

    search.addEventListener("input", update);
    sort.addEventListener("change", update);

    root.replaceChildren(
        el("div", { className: "toolbar" }, search, sort, onlyFavorites, hideDone || ""),
        groupChips.length ? el("div", { className: "toolbar" }, ...groupChips) : "",
        progress ? progress.element : "",
        count,
        emptyMessage,
        grid,
        dialog
    );
    update();
    openFromAddress();
    window.addEventListener("hashchange", openFromAddress);

    // Stay current after changes in another tab or after using "back".
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
})();
