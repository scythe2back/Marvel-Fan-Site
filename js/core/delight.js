// Shared helpers: short notices (window.Toast) and spark bursts (window.Burst),
// both used only to celebrate finishing a whole list, plus the "/" shortcut for
// search. Sparks stay off for visitors who ask for reduced motion.

(function () {
    "use strict";

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    // ---------- Notices ----------

    // A popover is drawn above everything, including an open pop-up.
    const region = document.createElement("div");
    region.className = "toasts";
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    region.setAttribute("popover", "manual");
    document.body.append(region);

    function raise() {
        if (region.showPopover) {
            try {
                region.hidePopover();
                region.showPopover();
            } catch (error) {
                // Without popover support the notices sit under any open pop-up.
            }
        }
    }

    window.Toast = {
        show: function (message, options) {
            const big = Boolean(options && options.big);
            const note = document.createElement("p");
            note.className = "toast" + (big ? " is-big" : "");
            note.textContent = message;
            region.append(note);
            while (region.children.length > 3) {
                region.firstElementChild.remove();
            }
            raise();
            setTimeout(function () {
                note.classList.add("is-leaving");
                setTimeout(function () {
                    note.remove();
                }, 300);
            }, big ? 4500 : 2200);
        }
    };

    // ---------- Sparks ----------

    // Sparks fly out from the middle of an element.
    window.Burst = function (origin, count) {
        if (calm.matches || !origin) {
            return;
        }
        const box = origin.getBoundingClientRect();
        const host = origin.closest("dialog") || document.body;
        const total = count || 14;
        for (let i = 0; i < total; i += 1) {
            const angle = (Math.PI * 2 * i) / total + Math.random() * 0.5;
            const distance = 28 + Math.random() * 38;
            const spark = document.createElement("span");
            spark.className = "spark";
            spark.style.left = box.left + box.width / 2 + "px";
            spark.style.top = box.top + box.height / 2 + "px";
            spark.style.setProperty("--dx", Math.cos(angle) * distance + "px");
            spark.style.setProperty("--dy", Math.sin(angle) * distance + "px");
            spark.addEventListener("animationend", function () {
                spark.remove();
            });
            host.append(spark);
        }
    };

    // ---------- Press "/" to search ----------

    document.addEventListener("keydown", function (event) {
        if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) {
            return;
        }
        if (event.target.closest && event.target.closest("input, textarea, select, [contenteditable], dialog[open]")) {
            return;
        }
        const search = document.querySelector(".toolbar input[type=search]");
        if (search) {
            event.preventDefault();
            search.focus();
            search.select();
        }
    });

})();
