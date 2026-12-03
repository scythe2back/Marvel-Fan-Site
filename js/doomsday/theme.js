// Avengers: Doomsday takeover. From December 18, 2026 to the end of January 1,
// 2027 every page wears the film's theme (css/doomsday.css); afterwards the site
// returns to normal by itself.
//
// Preview it at any time by adding ?preview=doomsday to any page. The preview
// lasts until the tab is closed, or until ?preview=off is opened.
//
// This script loads in <head> without "defer", so the theme is there from the
// first moment the page appears.

(function () {
    "use strict";

    const PREVIEW_KEY = "marvel-doomsday-preview";
    const asked = new URLSearchParams(location.search).get("preview");
    let preview = asked === "doomsday";

    try {
        if (preview) {
            sessionStorage.setItem(PREVIEW_KEY, "yes");
        } else if (asked === "off") {
            sessionStorage.removeItem(PREVIEW_KEY);
        } else {
            preview = sessionStorage.getItem(PREVIEW_KEY) === "yes";
        }
    } catch (error) {
        // Storage is blocked, so the preview only covers this one page.
    }

    // Months count from 0. These are midnight on the visitor's own clock.
    const start = new Date(2026, 11, 18);
    const end = new Date(2027, 0, 2);
    const now = Date.now();

    const doomsday = {
        preview: preview,
        asked: asked === "doomsday",
        released: preview || now >= start,
        themed: preview || (now >= start && now < end),
        embers: embers
    };
    window.DOOMSDAY = doomsday;

    // Green sparks rising on a full-screen canvas. Returns a function that stops them.
    function embers(canvas, count) {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return function () {};
        }
        const context = canvas.getContext("2d");
        let frame = 0;

        function spark(anywhere) {
            return {
                x: Math.random() * innerWidth,
                y: anywhere ? Math.random() * innerHeight : innerHeight + 10,
                size: 0.6 + Math.random() * 2.2,
                speed: 0.4 + Math.random() * 1.4,
                sway: Math.random() * Math.PI * 2
            };
        }

        const sparks = Array.from({ length: count }, function () { return spark(true); });

        function draw() {
            if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
                canvas.width = innerWidth;
                canvas.height = innerHeight;
            }
            context.clearRect(0, 0, canvas.width, canvas.height);
            context.shadowColor = "#5dff8a";
            context.shadowBlur = 10;
            context.fillStyle = "#c8ffd5";
            sparks.forEach(function (item, index) {
                item.y -= item.speed;
                item.sway += 0.02;
                item.x += Math.sin(item.sway) * 0.4;
                // Brightest near the bottom, fading as they rise.
                context.globalAlpha = Math.max(0, Math.min(1, item.y / innerHeight));
                context.beginPath();
                context.arc(item.x, item.y, item.size, 0, Math.PI * 2);
                context.fill();
                if (item.y < -10) {
                    sparks[index] = spark(false);
                }
            });
            frame = requestAnimationFrame(draw);
        }

        draw();
        return function () {
            cancelAnimationFrame(frame);
        };
    }

    if (!doomsday.themed) {
        return;
    }

    document.documentElement.classList.add("doom");

    // The page stays invisible until the scripts have built its Doomsday version
    // (the Home page is rearranged, the other pages get their banner). Otherwise
    // the ordinary page would show for a moment first. The timer is a safety net.
    const html = document.documentElement;
    html.classList.add("doom-wait");
    function show() {
        html.classList.remove("doom-wait");
    }
    setTimeout(show, 4000);

    // The green logo and tab icon replace the red ones as soon as the page has
    // them, before anything is painted. Waiting for the page to finish loading let
    // the red logo flash first.
    function dress() {
        const logo = document.querySelector(".logo img");
        if (logo && !logo.dataset.doom) {
            logo.src = logo.getAttribute("src").replace("marvel-logo.webp", "marvel-logo-doom.webp");
            logo.dataset.doom = "yes"; // Until then the stylesheet keeps the logo hidden.
        }
        const icon = document.querySelector('link[rel="icon"]');
        if (icon && !icon.dataset.doom) {
            icon.href = icon.getAttribute("href").replace("favicon.png", "favicon-doom.png");
            icon.dataset.doom = "yes";
        }
        return Boolean(logo && icon);
    }

    if (!dress()) {
        const watcher = new MutationObserver(function () {
            if (dress()) {
                watcher.disconnect();
            }
        });
        watcher.observe(document.documentElement, { childList: true, subtree: true });
    }

    document.addEventListener("DOMContentLoaded", function () {
        const color = document.querySelector('meta[name="theme-color"]');
        if (color) {
            color.content = "#17a34a";
        }

        dress();

        const canvas = document.createElement("canvas");
        canvas.className = "doom-embers";
        canvas.setAttribute("aria-hidden", "true");
        document.body.append(canvas);
        embers(canvas, 45);

        // Every page but Home (which has its own large version) gets an announcement.
        if (!document.getElementById("doomsday-clock")) {
            const banner = document.createElement("a");
            banner.className = "doom-banner";
            banner.href = "index.html#doomsday-clock";
            banner.innerHTML = "<strong>Avengers: Doomsday</strong> " +
                "<span>Now in theaters</span> <span class=\"doom-banner-link\">Watch the trailer &rarr;</span>";
            document.querySelector("main").before(banner);
        }

        if (preview) {
            const leave = document.createElement("a");
            leave.className = "doom-preview";
            leave.href = "?preview=off";
            leave.textContent = "Preview · Exit";
            document.body.append(leave);
        }

        // The page scripts are deferred, so they have all run by now.
        show();
    });
})();
