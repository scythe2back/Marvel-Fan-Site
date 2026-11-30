// Behaviour shared by every page: mobile menu, scroll reveal,
// back-to-top button and footer year.

(function () {
    "use strict";

    // Mobile menu
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.querySelector(".site-nav");

    function setMenu(open) {
        nav.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
    }

    toggle.addEventListener("click", function () {
        setMenu(!nav.classList.contains("is-open"));
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && nav.classList.contains("is-open")) {
            setMenu(false);
            toggle.focus();
        }
    });

    // Fade sections in as they scroll into view
    const targets = document.querySelectorAll("[data-reveal]");

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        });

        targets.forEach(function (target) {
            target.classList.add("reveal");
            observer.observe(target);
        });
    }

    // Back-to-top button
    const topButton = document.createElement("button");
    topButton.type = "button";
    topButton.className = "button back-to-top";
    topButton.textContent = "↑ Top";
    topButton.hidden = true;
    document.body.appendChild(topButton);

    topButton.addEventListener("click", function () {
        window.scrollTo({ top: 0 });
    });

    window.addEventListener("scroll", function () {
        topButton.hidden = window.scrollY < 400;
    }, { passive: true });

    // From its release day, the countdown section shows the film's trailer instead.
    const countdown = document.getElementById("doomsday-clock");
    if (countdown) {
        const released = new Date(2026, 11, 18); // Months count from 0.
        const days = (Date.now() - released) / 86400000;
        if (days >= 0) {
            const player = countdown.querySelector("iframe");
            countdown.querySelector("h2").textContent = "Avengers: Doomsday";
            countdown.querySelector("p").textContent = days < 60
                ? "Now in theaters. Watch the trailer."
                : "Released in theaters on December 18, 2026. Watch the trailer.";
            player.title = "Avengers: Doomsday trailer";
            player.src = "https://www.youtube.com/embed/Wb8Tq_HD4E8";
        }
    }

    // Footer year
    const year = document.getElementById("year");
    if (year) {
        year.textContent = new Date().getFullYear();
    }
})();
