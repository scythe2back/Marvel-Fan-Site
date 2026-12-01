// Home page. The countdown livestream plays in its section on normal days, with
// sound at once if the browser allows it, otherwise from the first click. While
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
        addCountdownSound();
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

    // ---------- Countdown sound ----------

    // The livestream should play with sound by itself. Browsers only guarantee
    // that a muted video starts on its own, so it starts that way and the page
    // unmutes it at once. If the browser stops the video for that (usual on a
    // first visit), it goes back to muted until the visitor's first click, tap or
    // key press anywhere on the page.
    function addCountdownSound() {
        const stream = section.querySelector("iframe");
        const intro = document.querySelector("video");
        let tried = false;
        let done = false; // Sound has been turned on, or must stay off.
        let muted;
        let playerState;

        // An invisible layer over the livestream, because the page cannot see a
        // click made inside the player. It goes away once there is sound.
        const overlay = document.createElement("div");
        overlay.className = "countdown-overlay";
        overlay.setAttribute("aria-hidden", "true");
        stream.after(overlay);

        function send(message) {
            stream.contentWindow.postMessage(JSON.stringify(message), "https://www.youtube.com");
        }

        function command(name) {
            send({ event: "command", func: name, args: [] });
        }

        function finish() {
            done = true;
            overlay.remove();
            document.removeEventListener("click", firstAction);
            document.removeEventListener("keydown", firstAction);
        }

        function firstAction(event) {
            // Escape does not count for browsers, and the intro video has its own sound.
            if (event.key === "Escape" || event.target === intro) {
                return;
            }
            command("unMute");
            command("playVideo");
            finish();
        }

        function trySound() {
            tried = true;
            command("unMute");
            setTimeout(function () {
                if (done) {
                    return; // The visitor acted in the meantime.
                }
                if (playerState === 1 && muted === false) {
                    finish();
                } else {
                    command("mute");
                    command("playVideo");
                }
            }, 1500);
        }

        // Asks the player to report its state.
        function connect() {
            send({ event: "listening" });
            if (done && intro.paused) {
                command("unMute"); // Clicked before the player was ready.
            }
        }

        window.addEventListener("message", function (event) {
            if (event.source !== stream.contentWindow) {
                return;
            }
            let data;
            try {
                data = JSON.parse(event.data);
            } catch (error) {
                return;
            }
            if (!data || !data.info) {
                return;
            }
            if (typeof data.info.playerState === "number") {
                playerState = data.info.playerState;
            }
            if (typeof data.info.muted === "boolean") {
                muted = data.info.muted;
                if (!tried && !done) {
                    trySound();
                }
            }
        });

        document.addEventListener("click", firstAction);
        document.addEventListener("keydown", firstAction);

        // The two videos on this page should not talk over each other.
        intro.addEventListener("play", function () {
            finish();
            command("mute");
        });

        stream.addEventListener("load", connect);
        connect();
    }
})();
