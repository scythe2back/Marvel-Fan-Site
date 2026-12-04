// Home page: a character of the day. Everyone sees the same character on the
// same day; "Show another" picks a different one at random.

(function () {
    "use strict";

    const everyone = window.COLLECTIONS && window.COLLECTIONS.characters;
    const section = document.getElementById("daily");

    if (!everyone || !section) {
        return;
    }

    const people = everyone.items.filter(function (person) {
        return person.image;
    });
    const body = section.querySelector(".daily-body");
    const heading = section.querySelector("h2");

    function el(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className || "";
        if (text) {
            node.textContent = text;
        }
        return node;
    }

    // The same character all day, in every browser.
    const days = Math.floor(Date.now() / 86400000);
    let index = (days * 7) % people.length;

    function paint() {
        const person = people[index];
        const image = el("img");
        image.src = person.image;
        image.alt = "";
        image.loading = "lazy";

        const link = el("a", "button", "Meet " + person.title);
        link.href = "characters.html#" + person.id;
        const another = el("button", "button secondary", "Show another");
        another.type = "button";
        another.addEventListener("click", function () {
            let next = index;
            while (next === index && people.length > 1) {
                next = Math.floor(Math.random() * people.length);
            }
            index = next;
            heading.textContent = "Random pick";
            paint();
        });

        const actions = el("div", "daily-actions");
        actions.append(link, another);
        const head = el("div", "daily-head");
        head.append(el("h3", "", person.title), el("p", "daily-meta", person.meta));
        body.replaceChildren(image, head, el("p", "daily-text", person.description), actions);
    }

    paint();
    section.hidden = false;
})();
