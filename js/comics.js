// Comics page: search, sorting and a details pop-up.

(function () {
    "use strict";

    const grid = document.getElementById("comic-grid");
    const items = Array.from(grid.children);
    const search = document.getElementById("comic-search");
    const sort = document.getElementById("comic-sort");
    const emptyMessage = document.getElementById("comic-empty");

    const dialog = document.getElementById("comic-dialog");
    const dialogImage = document.getElementById("dialog-image");
    const dialogTitle = document.getElementById("dialog-title");
    const dialogMeta = document.getElementById("dialog-meta");
    const dialogText = document.getElementById("dialog-text");
    const dialogLink = document.getElementById("dialog-link");

    let current = null;

    function card(item) {
        return item.querySelector(".comic-card");
    }

    function visibleItems() {
        return Array.from(grid.children).filter(function (item) {
            return !item.hidden;
        });
    }

    function filterComics() {
        const query = search.value.trim().toLowerCase();

        items.forEach(function (item) {
            const data = card(item).dataset;
            const text = [data.title, data.year, data.creators].join(" ").toLowerCase();
            item.hidden = !text.includes(query);
        });

        emptyMessage.hidden = visibleItems().length > 0;
    }

    function sortComics() {
        const sorted = items.slice().sort(function (a, b) {
            const first = card(a).dataset;
            const second = card(b).dataset;

            if (sort.value === "title") {
                return first.title.localeCompare(second.title);
            }
            if (sort.value === "year") {
                return Number(first.year) - Number(second.year);
            }
            return Number(first.rank) - Number(second.rank);
        });

        sorted.forEach(function (item) {
            grid.appendChild(item);
        });
    }

    function showComic(item) {
        current = item;
        const button = card(item);
        const data = button.dataset;
        const cover = button.querySelector("img");

        dialogImage.src = cover.src;
        dialogImage.alt = cover.alt;
        dialogTitle.textContent = data.title;
        dialogMeta.textContent = "#" + data.rank + " · " + data.year + " · " + data.creators;
        dialogText.textContent = data.description;

        // Not every comic has a link, so hide the button when it is missing.
        dialogLink.hidden = !data.link;
        if (data.link) {
            dialogLink.href = data.link;
        } else {
            dialogLink.removeAttribute("href");
        }
    }

    // Move to the previous (-1) or next (+1) comic currently on screen.
    function step(direction) {
        const list = visibleItems();
        const index = list.indexOf(current);
        showComic(list[(index + direction + list.length) % list.length]);
    }

    search.addEventListener("input", filterComics);
    sort.addEventListener("change", sortComics);

    grid.addEventListener("click", function (event) {
        const button = event.target.closest(".comic-card");
        if (button) {
            showComic(button.parentElement);
            dialog.showModal();
        }
    });

    document.getElementById("dialog-prev").addEventListener("click", function () {
        step(-1);
    });
    document.getElementById("dialog-next").addEventListener("click", function () {
        step(1);
    });
    document.getElementById("dialog-close").addEventListener("click", function () {
        dialog.close();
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
        const outside = event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom;
        if (outside) {
            dialog.close();
        }
    });

    // The browser may restore field values after a reload or "back".
    sortComics();
    filterComics();
})();
