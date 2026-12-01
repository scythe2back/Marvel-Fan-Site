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

    // Browsers usually only autoplay a video that is muted, so the livestream
    // starts that way and the page then tries to unmute it. If the browser stops
    // the video for that, it goes back to muted until the first click. Muting it
    // with the button is remembered.
    function addCountdownSound() {
        const stream = section.querySelector("iframe");
        const intro = document.querySelector("video");
        const choiceKey = "marvel-countdown-sound";
        let soundOn = false;
        let reportedMuted; // The player's own state, once it has sent it.

        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "button secondary countdown-sound";
        stream.parentElement.after(toggle);

        const overlay = document.createElement("button");
        overlay.type = "button";
        overlay.className = "countdown-overlay";
        overlay.tabIndex = -1; // Keyboard users have the button below.
        overlay.setAttribute("aria-hidden", "true");
        const badge = document.createElement("span");
        badge.className = "button";
        badge.textContent = "\uD83D\uDD0A Tap for sound";
        overlay.append(badge);
        stream.after(overlay);

        let trying = false; // Unmuted without a click, not yet known to be allowed.
        let tried = false;
        let playerState;

        function send(message) {
            stream.contentWindow.postMessage(JSON.stringify(message), "https://www.youtube.com");
        }

        function command(name) {
            send({ event: "command", func: name, args: [] });
        }

        function label() {
            toggle.textContent = soundOn ? "Mute countdown" : "Turn sound on";
            if (soundOn) {
                overlay.hidden = true;
            }
        }

        function setSound(on) {
            trying = false;
            soundOn = on;
            command(on ? "unMute" : "mute");
            if (on) {
                command("playVideo");
            }
            label();
        }

        function trySound() {
            tried = true;
            trying = true;
            command("unMute");
            setTimeout(function () {
                if (!trying) {
                    return; // The visitor clicked in the meantime.
                }
                trying = false;
                if (playerState === 1 && reportedMuted === false) {
                    soundOn = true;
                } else {
                    command("mute");
                    command("playVideo");
                }
                label();
            }, 1500);
        }

        // Asks the player to report changes, including its own volume control.
        function connect() {
            send({ event: "listening" });
            if (soundOn) {
                setSound(true); // Clicked before the player was ready.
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
            if (typeof data.info.muted !== "boolean") {
                return;
            }
            const changed = reportedMuted !== undefined && reportedMuted !== data.info.muted;
            reportedMuted = data.info.muted;
            if (changed && !trying) {
                soundOn = !reportedMuted;
                label();
            }
            if (!tried && !turnedOff && !soundOn) {
                trySound();
            }
        });

        toggle.addEventListener("click", function () {
            setSound(!soundOn);
            try {
                localStorage.setItem(choiceKey, soundOn ? "on" : "off");
            } catch (error) {
                // Storage is blocked, so the choice lasts for this visit only.
            }
        });

        overlay.addEventListener("click", function () {
            setSound(true);
        });

        let turnedOff = false;
        try {
            turnedOff = localStorage.getItem(choiceKey) === "off";
        } catch (error) {
            // Storage is blocked.
        }

        if (!turnedOff) {
            document.addEventListener("click", function (event) {
                if (event.target !== toggle && event.target !== intro) {
                    setSound(true);
                }
            }, { once: true });
        }

        // The two videos on this page should not talk over each other.
        intro.addEventListener("play", function () {
            setSound(false);
        });

        overlay.hidden = turnedOff;
        stream.addEventListener("load", connect);
        label();
        connect();
    }
})();
