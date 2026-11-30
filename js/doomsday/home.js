// Home page. The countdown livestream plays in its section on normal days. While
// the site wears the Doomsday theme (see js/doomsday/theme.js), that section shows
// the trailer instead, and the page gets a large banner, the cast and a
// full-screen reveal that plays once per visitor.

(function () {
    "use strict";

    const doomsday = window.DOOMSDAY;
    const section = document.getElementById("doomsday-clock");

    if (!doomsday || !section) {
        return;
    }

    if (!doomsday.themed) {
        // After the film's release, the countdown keeps playing with new wording.
        if (doomsday.released) {
            section.querySelector("p").textContent =
                "Released in theaters on December 18, 2026. Here is Marvel’s official countdown livestream.";
        }
        return;
    }

    const trailer = "https://www.youtube.com/embed/Wb8Tq_HD4E8";
    const artwork = "https://i.ytimg.com/vi/Wb8Tq_HD4E8/maxresdefault.jpg";
    const player = section.querySelector("iframe");

    section.querySelector("h2").textContent = "Avengers: Doomsday";
    section.querySelector("p").textContent = "Watch the final trailer.";
    player.title = "Avengers: Doomsday trailer";
    player.src = trailer;

    // While the film is new, its section leads the page.
    section.classList.add("is-premiere");
    document.querySelector(".explore").before(section);

    function playTrailer() {
        player.src = trailer + "?autoplay=1";
        section.scrollIntoView({ block: "start" });
    }

    function el(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className;
        if (text) {
            node.textContent = text;
        }
        return node;
    }

    function button(className, text, action) {
        const node = el("button", className, text);
        node.type = "button";
        node.addEventListener("click", action);
        return node;
    }

    // ---------- Full-screen reveal ----------

    const reveal = el("dialog", "premiere");
    reveal.setAttribute("aria-label", "Avengers: Doomsday is now in theaters");

    const art = el("img", "premiere-art");
    art.alt = "";
    art.src = artwork;

    const embers = el("canvas", "premiere-embers");
    embers.setAttribute("aria-hidden", "true");

    const title = el("h2", "premiere-title");
    title.append(el("span", "premiere-small", "Avengers"), el("span", "premiere-big", "Doomsday"));

    const watch = button("button premiere-watch", "Watch the trailer", function () {
        reveal.close();
        playTrailer();
    });
    const enter = button("button secondary", "Enter the site", function () {
        reveal.close();
    });
    const actions = el("div", "premiere-actions");
    actions.append(watch, enter);

    const content = el("div", "premiere-content");
    content.append(title, el("p", "premiere-tag", "Now in theaters"), actions);

    const skip = button("premiere-skip", "Skip", function () {
        reveal.close();
    });

    reveal.append(art, embers, el("p", "premiere-lead", "The wait is over"),
        el("div", "premiere-flash"), content, skip);
    document.body.append(reveal);

    let stopEmbers = function () {};
    reveal.addEventListener("close", function () {
        stopEmbers();
    });

    function play() {
        reveal.showModal(); // Showing it again restarts the animations.
        skip.focus();
        stopEmbers = doomsday.embers(embers, 110);
    }

    section.append(button("button secondary premiere-replay", "Replay the reveal", play));

    // ---------- The top of the page ----------

    const hero = document.querySelector(".hero");
    hero.classList.add("doom-hero");

    const heroArt = el("img", "doom-hero-art");
    heroArt.alt = "";
    heroArt.src = artwork;

    const heroTitle = hero.querySelector("h1");
    heroTitle.className = "premiere-title";
    heroTitle.replaceChildren(el("span", "premiere-small", "Avengers"), " ",
        el("span", "premiere-big", "Doomsday"));
    hero.querySelector("p").textContent = "Now in theaters";
    hero.prepend(heroArt);

    const actionsRow = hero.querySelector(".hero-actions");
    actionsRow.querySelector("a").classList.add("secondary");
    actionsRow.prepend(button("button", "Watch the trailer", playTrailer));

    // ---------- The cast ----------

    const characters = window.COLLECTIONS.characters;
    const castList = el("ul", "doom-cast-list");
    characters.doomsdayCast.forEach(function (id) {
        const person = characters.items.find(function (item) {
            return item.id === id;
        });
        const picture = el("img", "");
        picture.src = person.image;
        picture.alt = "";
        picture.loading = "lazy";
        const link = el("a", "");
        link.href = "characters.html#" + person.id; // Opens that character's pop-up.
        link.append(picture, el("span", "", person.title));
        const entry = el("li", "");
        entry.append(link);
        castList.append(entry);
    });
    const cast = el("section", "panel doom-cast");
    cast.append(el("h2", "", "The cast of Doomsday"), castList);
    section.after(cast);

    // ---------- Play it once for each visitor ----------

    const seenKey = "marvel-doomsday-seen";
    let seen = false;
    try {
        seen = localStorage.getItem(seenKey) === "yes";
        if (!doomsday.preview) {
            localStorage.setItem(seenKey, "yes");
        }
    } catch (error) {
        // Storage is blocked, so the reveal plays on every visit.
    }

    // A preview plays it when asked for in the address. A link straight to the
    // trailer (from another page's announcement) skips it.
    if (location.hash === "#doomsday-clock") {
        section.scrollIntoView({ block: "start" });
    } else if (doomsday.asked || (!doomsday.preview && !seen)) {
        play();
    }
})();
