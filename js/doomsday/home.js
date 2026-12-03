// Home page. The countdown livestream plays in its section on normal days, with
// sound at once if the browser allows it, otherwise from the first click. While
// the site wears the Doomsday theme (see js/doomsday/theme.js), that section shows
// the trailer instead, and the page gets a large banner, the cast and a
// full-screen reveal. The reveal runs by itself once per visitor: part of the
// official trailer, then the animated title. The clip has sound at once if the
// browser allows it, otherwise from the first click or key press.

(function () {
    "use strict";

    const doomsday = window.DOOMSDAY;
    const section = document.getElementById("doomsday-clock");

    if (!doomsday || !section) {
        return;
    }

    // Whether the browser accepts this click or key press as a reason to allow
    // sound. Escape and keys such as Shift do not count.
    function countsForSound(event) {
        if (event.key === "Escape") {
            return false;
        }
        return !navigator.userActivation || navigator.userActivation.isActive;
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
    // The part of the trailer that opens the reveal, in seconds: the heroes
    // assemble, then the title card.
    const clipStart = 150;
    const clipEnd = 170;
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

    // ---------- The trailer clip ----------

    // Shown in YouTube's own player, so the picture and sound are the official ones.
    const clip = el("dialog", "premiere premiere-clip");
    clip.setAttribute("aria-label", "A scene from the Avengers: Doomsday trailer");
    let screen = null; // The player, present only while the clip is open.
    let sound; // Whether the clip should be heard.
    let tried; // Whether the player has been asked to unmute yet.
    let muted;
    let playerState;

    let loaded = false; // Whether the clip's player is ready to receive messages.

    function command(name) {
        if (loaded) {
            screen.contentWindow.postMessage(JSON.stringify({ event: "command", func: name, args: [] }),
                "https://www.youtube.com");
        }
    }

    // Browsers only promise to start a muted video, so the clip starts that way
    // and is unmuted at once. If the browser stops it for that, it carries on muted.
    function trySound() {
        const player = screen;
        tried = true;
        command("unMute");
        setTimeout(function () {
            if (screen !== player || sound) {
                return;
            }
            if (playerState !== 1 || muted !== false) {
                command("mute");
                command("playVideo");
            }
        }, 1500);
    }

    // The first click or key press turns the sound on.
    function allowSound(event) {
        // Pressing "Skip" is leaving the clip, not asking to hear it.
        const skipping = event.target === clipSkip &&
            (event.type === "click" || event.key === "Enter" || event.key === " ");
        if (!screen || sound || skipping || !countsForSound(event)) {
            return;
        }
        sound = true;
        command("unMute");
        command("playVideo");
    }
    document.addEventListener("click", allowSound);
    document.addEventListener("keydown", allowSound);

    function finishClip() {
        if (screen) {
            closeClip();
            play();
        }
    }

    function closeClip() {
        if (screen) {
            screen.remove(); // Removing the player also stops its sound.
            screen = null;
        }
        if (clip.open) {
            clip.close();
        }
    }

    const clipSkip = button("premiere-skip", "Skip", finishClip);
    clip.append(clipSkip);
    document.body.append(clip);

    // The Escape key leaves for the site.
    clip.addEventListener("cancel", closeClip);

    function playClip() {
        screen = el("iframe", "premiere-screen");
        screen.title = "Avengers: Doomsday trailer clip";
        screen.allow = "autoplay; encrypted-media; picture-in-picture";
        screen.referrerPolicy = "strict-origin-when-cross-origin";
        screen.src = trailer + "?enablejsapi=1&autoplay=1&mute=1&playsinline=1&rel=0&start=" +
            clipStart + "&end=" + clipEnd;
        // Asks the player to report its progress.
        screen.addEventListener("load", function () {
            loaded = true;
            this.contentWindow.postMessage(JSON.stringify({ event: "listening" }),
                "https://www.youtube.com");
        });
        loaded = false;
        sound = false;
        tried = false;
        muted = undefined;
        playerState = undefined;
        clip.append(screen);
        clip.showModal();
        clipSkip.focus();
    }

    // Moves on to the title when the clip ends, or if the video cannot be played.
    window.addEventListener("message", function (event) {
        if (!screen || event.source !== screen.contentWindow) {
            return;
        }
        let data;
        try {
            data = JSON.parse(event.data);
        } catch (error) {
            return;
        }
        if (!data) {
            return;
        }
        const info = data.info || {};
        if (typeof info.playerState === "number") {
            playerState = info.playerState;
        }
        if (typeof info.muted === "boolean") {
            muted = info.muted;
            if (!tried) {
                if (sound) {
                    tried = true; // Clicked before the player was ready.
                    command("unMute");
                } else {
                    trySound();
                }
            }
        }
        const ended = info.playerState === 0 || info.currentTime >= clipEnd - 0.2 ||
            (data.event === "onStateChange" && data.info === 0);
        if (ended || data.event === "onError") {
            finishClip();
        }
    });

    section.append(button("button secondary premiere-replay", "Replay the reveal", playClip));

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
        // A video that starts by itself is motion, so those who ask for less of it
        // go straight to the title.
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            play();
        } else {
            playClip();
        }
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

        let loaded = false; // Whether the livestream's player can receive messages.

        function send(message) {
            if (loaded) {
                stream.contentWindow.postMessage(JSON.stringify(message), "https://www.youtube.com");
            }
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
            // The intro video has its own sound.
            if (!countsForSound(event) || event.target === intro) {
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

        stream.addEventListener("load", function () {
            loaded = true;
            connect();
        });
    }
})();
