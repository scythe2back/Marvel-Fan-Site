// Fan Zone: a passport, a tier list, matchups, a guessing game and a marathon builder, all made from the site's own lists.
// Everything is saved in the visitor's browser (see js/core/store.js).

(function () {
    "use strict";

    const root = document.getElementById("fan-root");
    const lists = window.COLLECTIONS;
    const store = window.Store;

    if (!root || !lists || !store) {
        return;
    }

    const people = lists.characters.items;

    function el(tag, props, ...children) {
        const node = document.createElement(tag);
        Object.assign(node, props);
        node.append(...children.filter(function (child) { return child !== null && child !== undefined && child !== false; }));
        return node;
    }

    function pickOne(items) {
        return items[Math.floor(Math.random() * items.length)];
    }

    function shuffled(items) {
        const copy = items.slice();
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            const swap = copy[i];
            copy[i] = copy[j];
            copy[j] = swap;
        }
        return copy;
    }

    function byId(collection, id) {
        return lists[collection].items.find(function (item) { return item.id === id; });
    }

    function face(person, className) {
        const image = el("img", { src: person.image, alt: "", loading: "lazy", className: className || "" });
        image.addEventListener("error", function () { image.style.visibility = "hidden"; });
        return image;
    }

    function loadImage(src) {
        return new Promise(function (resolve) {
            const image = new Image();
            image.onload = function () { resolve(image); };
            image.onerror = function () { resolve(null); };
            image.src = src;
        });
    }

    // Draws a picture to fill a box, cropped from the top like the portraits on the site.
    function drawCover(ctx, image, x, y, w, h) {
        if (!image) {
            return;
        }
        const scale = Math.max(w / image.width, h / image.height);
        const sw = w / scale;
        const sh = h / scale;
        ctx.drawImage(image, (image.width - sw) / 2, 0, sw, sh, x, y, w, h);
    }

    function saveBlob(canvas, name) {
        canvas.toBlob(function (blob) {
            if (!blob) {
                window.Toast.show("Sorry, the image could not be saved.");
                return;
            }
            const link = el("a", { href: URL.createObjectURL(blob), download: name });
            document.body.append(link);
            link.click();
            link.remove();
        });
    }

    // ================= Passport =================

    // During the Doomsday event the passport becomes Doctor Doom's Latverian diplomatic pass (see css/style.css, ".is-doom").
    const DOOM = Boolean(window.DOOMSDAY && window.DOOMSDAY.themed);
    // Doom's own emblem: on the passport's cover and pages and in the Doomsday stamps.
    const DOOM_MARK = "assets/images/brand/doom-emblem.webp";
    const DOOM_STAMP_URI = "data:image/png;base64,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";
    // Rank comes from XP, points earned for everything you do on the site (see gather). The number is the XP needed.
    const RANKS = DOOM
        ? [["Subject", 0], ["Servant", 40], ["Envoy", 120], ["Courtier", 250], ["Enforcer", 420], ["Royal Guard", 650],
            ["Commander", 950], ["Marshal", 1300], ["Doom's Chosen", 1800], ["Heir of Doom", 2400]]
        : [["Recruit", 0], ["Rookie", 40], ["Agent", 120], ["Operative", 250], ["Defender", 420], ["Avenger", 650],
            ["Champion", 950], ["Sentinel", 1300], ["Cosmic Guardian", 1800], ["Living Legend", 2400]];
    // The higher ranks give the cover a gold edge.
    function coverTier(rank) {
        return rank >= 9 ? "top" : rank >= 6 ? "high" : "";
    }
    const COLOURS = [["Red", "#b3121a"], ["Blue", "#1d4aa6"], ["Green", "#1a5c27"], ["Purple", "#5b2c96"], ["Gold", "#7a4f06"]];

    // One drawing for each badge (24 by 24, drawn with a line).
    const ICONS = {
        cameo: '<circle cx="7" cy="12" r="3.2"/><circle cx="17" cy="12" r="3.2"/><path d="M10.2 12h3.6M3.8 11L2.5 8M20.2 11l1.3-3"/>',
        critic: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
        collector: '<path d="M12 20s-7.5-4.6-7.5-10a4.2 4.2 0 0 1 7.5-2.5A4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
        marathoner: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 6l3 4M12 6l3 4M17 6l3 4"/>',
        bookworm: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5z"/><path d="M12 6.5v12"/>',
        match: '<path d="M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M12 8l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z"/>',
        eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
        tier: '<path d="M3 20h18M5 20v-7h4v7M10 20V8h4v12M15 20v-5h4v5"/>',
        fighter: '<path d="M5 4l8 8M19 4l-8 8M11.5 12.5L8 16M12.5 12.5L16 16M6.5 17.5l-2 2M17.5 17.5l2 2"/>',
        planner: '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8 3.5v4M16 3.5v4"/>',
        builder: '<path d="M5 7h14M5 12h14M5 17h9"/><path d="M18 15v4M16 17h4"/>',
        infinity: '<path d="M12 12c-1.7-2.6-3.3-4-5.2-4a4 4 0 0 0 0 8c1.9 0 3.5-1.4 5.2-4zm0 0c1.7 2.6 3.3 4 5.2 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.4-5.2 4z"/>',
        photo: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>',
        scholar: '<path d="M2.5 9L12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11.5v4.5c0 1 2.5 2.5 5.5 2.5s5.5-1.5 5.5-2.5v-4.5M21.5 9v6"/>',
        avenger: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7l1.3 3 3.2.3-2.4 2.1.7 3.1-2.8-1.7-2.8 1.7.7-3.1-2.4-2.1 3.2-.3z"/>',
        doom: '<path d="M12 3.5c-4 0-6.5 3-6.5 7 0 2 .7 3.6 1.5 4.6V20h10v-4.9c.8-1 1.5-2.6 1.5-4.6 0-4-2.5-7-6.5-7z"/><path d="M8.5 11.5h2.6M13 11.5h2.5M10.5 15.5h3"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
        pen: '<path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16z"/><path d="M14 7l3 3"/>',
        tv: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M9 21h6M12 18v3M10.5 10l4 2-4 2z"/>',
        flag: '<path d="M6 21V4"/><path d="M6 5h11l-2 4 2 4H6"/>',
        medal: '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5L7 21l5-3 5 3-1.5-7.5"/>',
        share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 10.8l7.4-3.6M8.3 13.2l7.4 3.6"/>',
        archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
        crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
        initiate: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',
        keeper: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M12 1.8v2.4M12 19.8v2.4M4.5 4.5l1.7 1.7M17.8 17.8l1.7 1.7"/>',
        supreme: '<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.6-4.9-2.6-4.9 2.6.9-5.6-4-3.9 5.6-.8z"/><circle cx="12" cy="12" r="2"/>'
    };

    function iconSvg(id) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[id] + "</svg>";
    }

    // Each stamp has its own shape, ink colour and wording, like stamps from different border posts.
    const STAMPS = {
        cameo: { shape: "circle", ink: "#5b2c91", top: "STAN LEE CAMEO", bottom: "EXCELSIOR", sub: "CAMEO HUNTER" },
        critic: { shape: "rect", ink: "#1f4fa3", top: "APPROVED", sub: "CRITIC" },
        collector: { shape: "oval", ink: "#b3121a", top: "VERIFIED", sub: "COLLECTOR" },
        marathoner: { shape: "hex", ink: "#1b7a3a", top: "ADMITTED", sub: "MARATHONER" },
        bookworm: { shape: "arrival", ink: "#0f7d86", top: "ARRIVAL", sub: "BOOKWORM" },
        match: { shape: "seal", ink: "#8a5a00", top: "HERO MATCHED", sub: "HERO MATCH" },
        eye: { shape: "octagon", ink: "#c25a00", top: "5 IN A ROW", sub: "SHARP EYE" },
        tier: { shape: "banner", ink: "#1d2a5c", top: "RANKED", sub: "TIER MASTER" },
        doomsday: { shape: "seal", ink: "#12803c", ring: "DOOMSDAY ★ DAY ONE ★ LATVERIA ★ ", top: "DAY ONE", sub: "DOOMSDAY" },
        fighter: { shape: "shield", ink: "#7a1d6b", top: "FACE-OFF", sub: "FIGHTER" },
        planner: { shape: "ticket", ink: "#0b6b4f", top: "SCHEDULED", sub: "PLANNER" },
        builder: { shape: "circle", ink: "#3b3b8f", top: "MY MARATHON", bottom: "ORDER KEPT", sub: "BUILDER" },
        infinity: { shape: "seal", ink: "#6a2fb0", ring: "INFINITY SAGA ★ COMPLETE ★ ", top: "COMPLETE", sub: "INFINITY" },
        photo: { shape: "rect", ink: "#8a1f4d", top: "ID CHECKED", sub: "PHOTO ID" },
        scholar: { shape: "arrival", ink: "#5a3d0a", top: "ENROLLED", sub: "SCHOLAR" },
        avenger: { shape: "octagon", ink: "#1f6fb3", top: "60 TITLES", sub: "MASTER" },
        doom: { shape: "oval", ink: "#1b6b3a", top: "CLEARED", sub: "DOOM FAN" },
        globe: { shape: "circle", ink: "#0b5f8a", top: "EVERY PAGE", bottom: "WELL TRAVELLED", sub: "GLOBETROTTER" },
        pen: { shape: "ticket", ink: "#5b3aa0", top: "7 DAYS", sub: "REGULAR" },
        series: { shape: "hex", ink: "#a0366b", top: "EPISODES", sub: "SERIES FAN" },
        phase: { shape: "shield", ink: "#1f6f5a", top: "FOUNDING", sub: "PHASES 1-2" },
        pro: { shape: "rect", ink: "#3a3a8f", top: "PRO CRITIC", sub: "CONNOISSEUR" },
        influencer: { shape: "octagon", ink: "#d6246e", top: "SHARED", sub: "INFLUENCER" },
        archivist: { shape: "arrival", ink: "#6b4a2f", top: "FILED", sub: "ARCHIVIST" },
        grand: { shape: "seal", ink: "#9a7a0a", ring: "GRAND MASTER ★ EVERY STAMP ★ ", top: "COMPLETE", sub: "GRAND MASTER" },
        initiate: { shape: "hex", ink: "#b45f06", top: "WARDS HOLD", sub: "INITIATE" },
        keeper: { shape: "circle", ink: "#b45f06", top: "FIVE RUNES", bottom: "VISHANTI", sub: "EYE KEEPER" },
        supreme: { shape: "seal", ink: "#b45f06", ring: "SORCERER SUPREME ✦ SANCTUM SANCTORUM ✦ ", top: "BY THE EYE", sub: "SORCERER SUPREME" }
    };

    function polygonPoints(sides, radius, offset) {
        const points = [];
        for (let i = 0; i < sides; i += 1) {
            const angle = offset + (i / sides) * Math.PI * 2;
            points.push((80 + radius * Math.cos(angle)).toFixed(1) + "," + (80 + radius * Math.sin(angle)).toFixed(1));
        }
        return points.join(" ");
    }

    function shortDate(iso) {
        return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
            .toUpperCase().replace(",", "");
    }

    // How hard each stamp is to earn: 1 common, 2 rare, 3 legendary. Rarer stamps carry more detail.
    const STAMP_TIER = {
        grand: 3, doomsday: 3, supreme: 3, infinity: 3, avenger: 3,
        cameo: 2, eye: 2, tier: 2, fighter: 2, builder: 2, pro: 2, keeper: 2, series: 2, phase: 2, scholar: 2, archivist: 2, initiate: 2, influencer: 2
    };

    let stampCounter = 0;

    // A stamp as an image (SVG text). A stamp that is not earned yet is a dashed outline.
    function stampSvg(id, earned, iso) {
        const spec = STAMPS[id];
        stampCounter += 1;
        const n = stampCounter;
        const glow = function (hex) {
            return "#" + hex.replace("#", "").match(/../g).map(function (part) {
                return Math.round(parseInt(part, 16) + (255 - parseInt(part, 16)) * 0.5).toString(16).padStart(2, "0");
            }).join("");
        };
        const ink = earned ? (DOOM ? glow(spec.ink) : spec.ink) : (DOOM ? "#8fa89a" : "#5f5843");
        const dash = earned ? "" : ' stroke-dasharray="7 6"';
        const line = function (width) {
            return ' fill="none" stroke="' + ink + '" stroke-width="' + width + '"' + (width > 2 ? dash : "") + ' stroke-linejoin="round"';
        };
        const text = function (x, y, size, words, spacing) {
            return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="' +
                size + '" letter-spacing="' + (spacing === undefined ? 1.2 : spacing) + '" fill="' + ink + '">' + words + "</text>";
        };
        const drawing = { pro: "medal", influencer: "share", phase: "flag", series: "tv", grand: "crown", archivist: "archive", pen: "planner" }[id] || id;
        const icon = function (x, y, scale) {
            if (id === "doomsday" || id === "doom") {
                const side = 26 * scale;
                return '<image href="' + DOOM_STAMP_URI + '" x="' + (x - side / 2) + '" y="' + (y - side / 2) + '" width="' + side + '" height="' + side + '"' +
                    (earned ? "" : ' filter="url(#gray' + n + ')" opacity="0.55"') + "/>";
            }
            const back = '<circle cx="' + x + '" cy="' + y + '" r="' + (13.4 * scale).toFixed(1) + '" fill="' + ink + '" fill-opacity="0.09" stroke="' + ink + '" stroke-opacity="0.55" stroke-width="1"/>' +
                '<circle cx="' + x + '" cy="' + y + '" r="' + (11.4 * scale).toFixed(1) + '" fill="none" stroke="' + ink + '" stroke-opacity="0.3" stroke-width="0.7" stroke-dasharray="1 2.2"/>';
            return back + '<g transform="translate(' + (x - 12 * scale) + " " + (y - 12 * scale) + ") scale(" + scale +
                ')" fill="' + ink + '" fill-opacity="0.16" stroke="' + ink + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICONS[drawing] + "</g>";
        };
        const date = earned ? shortDate(iso) : "";
        let body = "";

        if (spec.shape === "circle") {
            body = '<circle cx="80" cy="80" r="76"' + line(4) + '/><circle cx="80" cy="80" r="67"' + line(1.5) + "/>" +
                '<defs><path id="t' + n + '" d="M 22 80 A 58 58 0 0 1 138 80"/><path id="b' + n + '" d="M 16 80 A 64 64 0 0 0 144 80"/></defs>' +
                '<text font-family="Inter, Arial, sans-serif" font-weight="800" font-size="10" letter-spacing="1.8" fill="' + ink + '"><textPath href="#t' + n + '" startOffset="50%" text-anchor="middle">' +
                (earned ? spec.top : "NOT YET STAMPED") + "</textPath></text>" +
                '<text font-family="Inter, Arial, sans-serif" font-weight="800" font-size="10" letter-spacing="3" fill="' + ink + '"><textPath href="#b' + n + '" startOffset="50%" text-anchor="middle">' +
                (earned ? "★ " + spec.bottom + " ★" : "★ ★ ★") + "</textPath></text>" + icon(80, 66, 1.5) +
                (earned ? '<rect x="36" y="90" width="88" height="20" rx="2"' + line(2) + "/>" + text(80, 104, 10.2, date, 0.8) : "");
        } else if (spec.shape === "oval") {
            body = '<ellipse cx="80" cy="80" rx="76" ry="56"' + line(4) + '/><ellipse cx="80" cy="80" rx="68" ry="48"' + line(1.5) + "/>" +
                text(80, 47, 9.5, earned ? spec.top : "NOT YET") + icon(80, 70, 1.25) +
                text(80, 99, 13, spec.sub) + (earned ? text(80, 113, 9.5, date, 1.5) : "");
        } else if (spec.shape === "hex") {
            body = '<polygon points="' + polygonPoints(6, 76, 0) + '"' + line(4) + '/><polygon points="' + polygonPoints(6, 67, 0) + '"' + line(1.5) + "/>" +
                text(80, 44, 9.5, earned ? spec.top : "NOT YET") + icon(80, 70, 1.25) + text(80, 101, 13, spec.sub) +
                (earned ? text(80, 117, 9.5, date, 1.5) : "");
        } else if (spec.shape === "octagon") {
            body = '<polygon points="' + polygonPoints(8, 76, Math.PI / 8) + '"' + line(4) + '/><polygon points="' + polygonPoints(8, 67, Math.PI / 8) + '"' + line(1.5) + "/>" +
                text(80, 46, 9.5, earned ? spec.top : "NOT YET") + icon(80, 72, 1.25) + text(80, 102, 13, spec.sub) +
                (earned ? text(80, 118, 9.5, date, 1.5) : "");
        } else if (spec.shape === "rect") {
            body = '<rect x="8" y="26" width="144" height="108" rx="8"' + line(4) + '/><rect x="15" y="33" width="130" height="94" rx="4"' + line(1.5) + "/>" +
                text(80, 55, 14, earned ? spec.top : "NOT YET", 3) + icon(80, 80, 1.2) + text(80, 108, 13, spec.sub) +
                (earned ? text(80, 121, 9.5, date, 1.5) : "");
        } else if (spec.shape === "arrival") {
            body = '<rect x="8" y="34" width="144" height="92" rx="16"' + line(4) + '/><rect x="15" y="41" width="130" height="78" rx="10"' + line(1.5) + "/>" +
                icon(40, 80, 1.6) + '<path d="M62 48V112"' + line(1.5) + "/>" +
                text(107, 62, 11.5, earned ? spec.top : "NOT YET", 1.5) + text(107, 82, 10.5, spec.sub, 0.6) +
                (earned ? '<rect x="66" y="92" width="82" height="17" rx="2"' + line(1.8) + "/>" + text(107, 104, 8.4, date, 0.6) : text(107, 100, 9.5, "STAMPED"));
        } else if (spec.shape === "banner") {
            body = '<polygon points="4,46 156,46 142,80 156,114 4,114 18,80"' + line(4) + '/><polygon points="12,54 148,54 135,80 148,106 12,106 25,80"' + line(1.5) + "/>" +
                icon(40, 80, 1.2) + text(100, 72, 10.5, spec.sub, 0.4) + text(100, 86, 9, earned ? spec.top : "NOT YET") +
                (earned ? text(100, 99, 9, date, 1.2) : "");
        } else if (spec.shape === "shield") {
            body = '<path d="M80 8L146 30V84C146 118 116 142 80 154C44 142 14 118 14 84V30Z"' + line(4) + '/><path d="M80 19L136 37V84C136 112 110 133 80 144C50 133 24 112 24 84V37Z"' + line(1.5) + "/>" +
                text(80, 48, 9.5, earned ? spec.top : "NOT YET") + icon(80, 72, 1.25) + text(80, 99, 12.5, spec.sub) +
                (earned ? text(80, 113, 9.5, date, 1.5) : "");
        } else if (spec.shape === "ticket") {
            body = '<path d="M10 40H150V68A12 12 0 0 0 150 92V120H10V92A12 12 0 0 0 10 68Z"' + line(4) + '/><path d="M22 48H138V112H22Z"' + line(1.5) + "/>" +
                icon(46, 80, 1.3) + text(100, 66, 9.5, earned ? spec.top : "NOT YET") + text(100, 84, 12, spec.sub, 0.8) +
                (earned ? text(100, 102, 9.5, date, 1.2) : text(100, 100, 9, "STAMPED"));
        } else {
            // seal: a scalloped edge with words running round it
            const points = [];
            for (let i = 0; i < 120; i += 1) {
                const angle = (i / 120) * Math.PI * 2;
                const radius = 74 + 3 * Math.sin(angle * 24);
                points.push((80 + radius * Math.cos(angle)).toFixed(1) + "," + (80 + radius * Math.sin(angle)).toFixed(1));
            }
            body = '<polygon points="' + points.join(" ") + '"' + line(3.5) + '/><circle cx="80" cy="80" r="62"' + line(1.5) + "/>" +
                '<defs><path id="c' + n + '" d="M 80 28 A 52 52 0 1 1 79.9 28"/></defs>' +
                '<text font-family="Inter, Arial, sans-serif" font-weight="800" font-size="8.5" fill="' + ink + '"><textPath href="#c' + n +
                '" textLength="318" lengthAdjust="spacing">' + (earned ? (spec.ring || "HERO MATCHED ★ HERO MATCHED ★ ") : "NOT YET STAMPED ★ NOT YET ★ ") + "</textPath></text>" +
                '<circle cx="80" cy="80" r="38"' + line(1) + "/>" + icon(80, 67, 1.62) + (earned ? text(80, 104, 9, date, 1.2) : "");
        }

        // Extra detail: a dotted inner line, small corner or cardinal marks, and more for the rarer stamps.
        const tier = STAMP_TIER[id] || 1;
        const dotted = function (shape) {
            return '<g fill="none" stroke="' + ink + '" stroke-opacity="0.5" stroke-width="1.1" stroke-dasharray="1 3.6" stroke-linecap="round">' + shape + "</g>";
        };
        const diamond = function (x, y, r) {
            return '<path d="M' + x + " " + (y - r) + "L" + (x + r) + " " + y + "L" + x + " " + (y + r) + "L" + (x - r) + " " + y + 'Z" fill="' + ink + '"/>';
        };
        const dotsAt = function (list) {
            return list.map(function (pt) { return '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="2" fill="' + ink + '"/>'; }).join("");
        };
        let extra = "";
        if (spec.shape === "circle") {
            let ticks = "";
            for (let i = 0; i < 72; i += 1) {
                const a = i / 72 * Math.PI * 2;
                ticks += "M" + (80 + 69 * Math.cos(a)).toFixed(1) + " " + (80 + 69 * Math.sin(a)).toFixed(1) + "L" + (80 + (i % 6 ? 71.5 : 73.5) * Math.cos(a)).toFixed(1) + " " + (80 + (i % 6 ? 71.5 : 73.5) * Math.sin(a)).toFixed(1);
            }
            extra = '<path d="' + ticks + '" fill="none" stroke="' + ink + '" stroke-width="1" stroke-opacity="0.8"/>' + dotted('<circle cx="80" cy="80" r="58"/>');
            if (tier > 1) { extra += diamond(14, 80, 3.6) + diamond(146, 80, 3.6); }
        } else if (spec.shape === "oval") {
            extra = dotted('<ellipse cx="80" cy="80" rx="61" ry="41"/>') + (tier > 1 ? diamond(12, 80, 3.6) + diamond(148, 80, 3.6) : "");
        } else if (spec.shape === "hex") {
            extra = dotted('<polygon points="' + polygonPoints(6, 60, 0) + '"/>') + (tier > 1 ? dotsAt([[80, 12], [80, 148]]) : "");
        } else if (spec.shape === "octagon") {
            extra = dotted('<polygon points="' + polygonPoints(8, 60, Math.PI / 8) + '"/>') + (tier > 1 ? dotsAt([[80, 12], [80, 148], [12, 80], [148, 80]]) : "");
        } else if (spec.shape === "rect") {
            extra = dotted('<rect x="21" y="39" width="118" height="82" rx="3"/>') + dotsAt([[15, 33], [145, 33], [15, 127], [145, 127]]);
        } else if (spec.shape === "arrival") {
            extra = dotted('<rect x="21" y="47" width="118" height="66" rx="7"/>') + (tier > 1 ? dotsAt([[15, 41], [145, 41], [15, 119], [145, 119]]) : "");
        } else if (spec.shape === "banner") {
            extra = dotted('<polygon points="19,61 141,61 130,80 141,99 19,99 30,80"/>');
        } else if (spec.shape === "shield") {
            extra = dotted('<path d="M80 30L127 45V84C127 106 107 122 80 132C53 122 33 106 33 84V45Z"/>') + (tier > 1 ? diamond(80, 160 - 12, 3.4) : "");
        } else if (spec.shape === "ticket") {
            extra = dotted('<path d="M30 56H130V104H30Z"/>') + dotsAt([[16, 46], [144, 46], [16, 114], [144, 114]]);
        } else {
            extra = dotted('<circle cx="80" cy="80" r="46"/>') + diamond(80, 20, 3.6) + diamond(80, 140, 3.6) + diamond(20, 80, 3.6) + diamond(140, 80, 3.6);
        }
        body += earned ? extra : dotted("") ;
        const grayscale = earned ? "" : '<defs><filter id="gray' + n + '"><feColorMatrix type="saturate" values="0"/></filter></defs>';
        const filter = earned
            ? '<defs><filter id="ink' + n + '" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="turbulence" baseFrequency="0.05" numOctaves="1" seed="' + (n % 7 + 2) + '" result="warp"/>' +
                '<feDisplacementMap in="SourceGraphic" in2="warp" scale="1.1" xChannelSelector="R" yChannelSelector="G" result="wob"/>' +
                '<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="' +
                (n % 9 + 1) + '" result="noise"/><feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.5" result="mask"/>' +
                '<feComposite in="wob" in2="mask" operator="in"/></filter></defs>'
            : "";
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="' + spec.sub + (earned ? " stamp" : " stamp, not earned yet") + '">' +
            filter + grayscale + "<g" + (earned ? ' filter="url(#ink' + n + ')" opacity="0.92"' : ' opacity="0.9"') + ">" +
            (earned ? '<g opacity="0.14" transform="translate(0.7 0.6)">' + body + "</g>" : "") + body + "</g></svg>";
    }

    function isoToday() {
        const now = new Date();
        return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    }

    function prettyDate(iso) {
        return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    }

    function gather() {
        const released = [];
        ["movies", "series"].forEach(function (name) {
            lists[name].items.forEach(function (item) {
                if (item.date <= store.today) {
                    released.push(name + ":" + item.id);
                }
            });
        });
        const watched = released.filter(store.done.has).length;
        const read = lists.comics.items.filter(function (item) { return store.done.has("comics:" + item.id); }).length;
        let favourites = 0;
        const rated = [];
        Object.keys(lists).forEach(function (name) {
            lists[name].items.forEach(function (item) {
                if (store.favorites.has(name + ":" + item.id)) {
                    favourites += 1;
                }
                const stars = store.ratings.get(name + ":" + item.id);
                if (stars) {
                    rated.push({ title: item.title, stars: stars });
                }
            });
        });
        rated.sort(function (a, b) { return b.stars - a.stars || a.title.localeCompare(b.title); });
        const quiz = store.read("marvel-quiz", null);
        const tiers = Object.keys(store.read("marvel-tiers", {})).length;
        const guess = store.read("marvel-guess", { best: 0 });
        const versus = store.read("marvel-versus", {});
        const picks = Object.keys(versus).reduce(function (sum, key) { return sum + versus[key]; }, 0);
        const marathon = store.read("marvel-marathon", []).length;
        const cameos = window.Cameos ? window.Cameos.count() : 0;
        const total = window.Cameos ? window.Cameos.total : 8;
        const plan = store.read("marvel-plan", null);
        const hasPhoto = Boolean(store.read("marvel-passport", {}).photo);
        const infinityFilms = lists.movies.items.filter(function (item) { return item.saga === "Infinity Saga" && item.date <= store.today; });
        const infinityDone = infinityFilms.filter(function (item) { return store.done.has("movies:" + item.id); }).length;
        const saved = store.read("marvel-passport", {});
        const seriesWatched = lists.series.items.filter(function (item) { return item.date <= store.today && store.done.has("series:" + item.id); }).length;
        const earlyFilms = lists.movies.items.filter(function (item) { return item.phase === 1 || item.phase === 2; });
        const earlyDone = earlyFilms.filter(function (item) { return store.done.has("movies:" + item.id); }).length;
        const seen = store.read("marvel-quiz-seen", []);
        const heroesMatched = Math.max(seen.length, quiz ? 1 : 0);
        const visitedPages = store.read("marvel-visited", []).length;
        const siteTotal = 8;
        const days = store.read("marvel-days", []).length;
        const shared = store.read("marvel-shared", {});
        const sharedFormats = typeof shared === "object" ? ["story", "x", "square"].filter(function (key) { return shared[key]; }).length : 1;
        const doomCast = (lists.characters.doomsdayCast || []).filter(function (id) { return store.favorites.has("characters:" + id); }).length;
        const stamps = [
            { id: "cameo", name: "Cameo hunter", done: cameos >= total, how: "Find every Stan Lee cameo. They are tiny, and only show when you move close. Some hide inside pop-ups (" + cameos + " of " + total + " so far)." },
            { id: "critic", name: "Critic", done: rated.length >= 25, how: "Rate 25 titles with stars (" + rated.length + " so far)." },
            { id: "collector", name: "Collector", done: favourites >= 30, how: "Save 30 favorites (" + favourites + " so far)." },
            { id: "marathoner", name: "Marathoner", done: watched >= 45, how: "Mark 45 titles as watched (" + watched + " so far)." },
            { id: "bookworm", name: "Bookworm", done: read >= 8, how: "Mark 8 landmark comics as read (" + read + " so far)." },
            { id: "match", name: "Hero match", done: heroesMatched >= 4, how: "Get 4 different heroes from the \"Which hero are you?\" quiz on the Characters page (" + heroesMatched + " so far)." },
            { id: "eye", name: "Sharp eye", done: guess.best >= 12, how: "Guess 12 heroes in a row in Guess the hero (best " + guess.best + ")." },
            { id: "tier", name: "Tier master", done: tiers >= 50, how: "Place 50 characters in the Tier list (" + tiers + " so far)." },
            { id: "fighter", name: "Fighter", done: picks >= 60, how: "Decide 60 matchups in Who would win? (" + picks + " so far)." },
            { id: "planner", name: "Planner", done: Boolean(store.read("marvel-ics", false)), how: "Plan a marathon on the Watch Order page and save the calendar file." },
            { id: "builder", name: "Builder", done: marathon >= 20, how: "Put 20 titles in your marathon in the Fan Zone (" + marathon + " so far)." },
            { id: "infinity", name: "Infinity fan", done: infinityFilms.length > 0 && infinityDone === infinityFilms.length, how: "Watch every Infinity Saga film (" + infinityDone + " of " + infinityFilms.length + " so far)." },
            { id: "photo", name: "Photo ID", done: hasPhoto, how: "Add your own photo to the passport by selecting the picture on the data page." },
            { id: "scholar", name: "Scholar", done: read >= lists.comics.items.length, how: "Mark every landmark comic as read (" + read + " of " + lists.comics.items.length + " so far)." },
            { id: "avenger", name: "Watch master", done: watched >= 60, how: "Watch 60 titles (" + watched + " so far)." },
            { id: "doom", name: "Doom fan", done: doomCast >= 15, how: "Save 15 of the Doomsday cast as favorites on the Characters page (" + doomCast + " so far)." },
            { id: "globe", name: "Globetrotter", done: visitedPages >= siteTotal, how: "Visit every page of the site (" + visitedPages + " of " + siteTotal + " so far)." },
            { id: "pen", name: "Regular", done: days >= 7, how: "Open your passport on 7 different days (" + days + " so far)." },
            { id: "series", name: "Series fan", done: seriesWatched >= 25, how: "Mark 25 series as watched (" + seriesWatched + " so far)." },
            { id: "phase", name: "Early days", done: earlyFilms.length > 0 && earlyDone === earlyFilms.length, how: "Watch every Phase 1 and Phase 2 film (" + earlyDone + " of " + earlyFilms.length + " so far)." },
            { id: "pro", name: "Connoisseur", done: rated.length >= 40, how: "Rate 40 titles with stars (" + rated.length + " so far)." },
            { id: "influencer", name: "Influencer", done: sharedFormats >= 3, how: "Make a share picture in all three formats: Story, X and square (" + sharedFormats + " of 3 so far)." },
            { id: "archivist", name: "Archivist", done: Boolean(store.read("marvel-saved", false)), how: "Save all the pages of your passport at once with \"Download all pages (.zip)\"." }
        ];
        // The last stamp: every other one.
        stamps.push({
            id: "grand", name: "Grand Master",
            done: stamps.every(function (stamp) { return stamp.done; }),
            how: "Earn every other stamp (" + stamps.filter(function (stamp) { return stamp.done; }).length + " of " + stamps.length + " so far)."
        });
        // A stamp that can only be earned while Doomsday is on. Once earned it stays for good.
        const doomEarned = Boolean(store.read("marvel-stamps", {}).doomsday);
        const doomStamp = DOOM || doomEarned ? {
            id: "doomsday", name: "Doomsday Day-One", done: doomEarned,
            how: "Open your passport during the Doomsday event, December 18 to January 1. Once you have it, it is yours to keep."
        } : null;
        // The Sanctum: three stamps that live on their own page of the passport.
        const sanctum = Object.assign({ quiz: false, opened: false, supreme: false }, store.read("marvel-sanctum", {}));
        const runes = store.read("marvel-runes", []).length;
        const sanctumStamps = [
            { id: "initiate", name: "Initiate", done: Boolean(sanctum.quiz), how: "Pass the Trial of Knowledge in the Sanctum Sanctorum." },
            { id: "keeper", name: "Eye Keeper", done: runes >= 5, how: "Find all five runes of the Vishanti (" + runes + " of 5 so far)." },
            { id: "supreme", name: "Sorcerer Supreme", done: Boolean(sanctum.supreme), how: "Break the Time Stone loop inside the Sanctum." }
        ];
        const sanctumXp = (sanctumStamps[0].done ? 40 : 0) + (sanctumStamps[1].done ? 40 : 0) + (sanctumStamps[2].done ? 120 : 0);
        // XP: each area has its own value, and some are capped so no single activity can carry the whole rank.
        const stampXp = stamps.reduce(function (sum, stamp) { return sum + (stamp.done ? (stamp.id === "grand" ? 200 : 30) : 0); }, 0) + (doomEarned ? 30 : 0);
        const everShared = typeof shared === "object" ? Object.keys(shared).some(function (key) { return shared[key]; }) : Boolean(shared);
        const xpRows = [
            ["Watching", watched * 10, released.length * 10],
            ["Reading", read * 15, lists.comics.items.length * 15],
            ["Rating and saving", rated.length * 3 + favourites * 2, 250],
            ["Games and quiz", Math.min(tiers, 100) + Math.min(picks, 60) + Math.min(guess.best * 3, 60) + heroesMatched * 10, 320],
            ["Marathon", Math.min(marathon, 40), 40],
            ["Cameos", cameos * 25, total * 25],
            ["Regular visits", Math.min(days * 5, 100), 100],
            ["Stamps", stampXp, (stamps.length - 1) * 30 + 230],
            ["Sanctum", sanctumXp, 200],
            ["Passport", (saved.name ? 10 : 0) + (saved.photo ? 10 : 0) + (saved.country ? 10 : 0) + (everShared ? 20 : 0) + (store.read("marvel-saved", false) ? 20 : 0), 70]
        ];
        const xp = xpRows.reduce(function (sum, row) { return sum + row[1]; }, 0);
        let rank = 0;
        RANKS.forEach(function (row, index) { if (xp >= row[1]) { rank = index; } });
        return {
            doomStamp: doomStamp, xp: xp, xpRows: xpRows, sanctumStamps: sanctumStamps, sorcerer: sanctumStamps[2].done,
            watched: watched, read: read, favourites: favourites, rated: rated, quiz: quiz, stamps: stamps, rank: rank,
            cameos: cameos, cameoTotal: total, tiers: tiers, guessBest: guess.best, picks: picks, marathon: marathon
        };
    }

    // How many stamps are earned, counting the limited Doomsday one when there is one.
    function stampCounts(stats) {
        const all = stats.doomStamp ? stats.stamps.concat([stats.doomStamp]) : stats.stamps;
        return { earned: all.filter(function (s) { return s.done; }).length, total: all.length };
    }

    // The two machine-readable lines at the bottom of the identity page. The second starts with the passport number.
    function readableLines(name, rankName, stats, issued, number, expiry) {
        const clean = function (text) { return text.toUpperCase().replace(/[^A-Z0-9]+/g, "<"); };
        const pad = function (text) { return (text + "<".repeat(44)).slice(0, 44); };
        const ymd = function (iso) { return iso.slice(2).replace(/-/g, ""); };
        const earned = stampCounts(stats).earned;
        const code = DOOM ? "LAT" : "MRV";
        return [
            pad("P<" + code + clean(name || "FAN") + "<<" + clean(rankName)),
            pad(number + "<" + code + ymd(issued) + "<" + ymd(expiry) + "<S" + earned + "<<")
        ];
    }

    // A made-up but steady passport number for a name.
    function passportNumber(name, issued) {
        let hash = 7;
        (name + issued).split("").forEach(function (letter) { hash = (hash * 31 + letter.charCodeAt(0)) % 900000; });
        return (DOOM ? "LV" : "MV") + String(hash + 100000);
    }

    // ---- Textures: small SVG pictures give the paper a grain and the cover a leather feel ----
    function svgUrl(svg) {
        return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    }

    const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" ';
    const PAPER_GRAIN = svgUrl(SVG_OPEN + 'width="240" height="240"><filter id="n" x="0" y="0" width="100%" height="100%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" stitchTiles="stitch"/>' +
        '<feColorMatrix type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.28  0 0 0 0 0.16  0 0 0 0.7 -0.2"/></filter>' +
        '<rect width="240" height="240" filter="url(#n)"/></svg>');
    const PAPER_FIBRES = svgUrl(SVG_OPEN + 'width="360" height="360"><filter id="f" x="0" y="0" width="100%" height="100%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.01 0.6" numOctaves="2" seed="11" stitchTiles="stitch"/>' +
        '<feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.4  0 0 0 0 0.25  0 0 0 0.85 -0.4"/></filter>' +
        '<rect width="360" height="360" filter="url(#f)"/></svg>');
    const LEATHER = svgUrl(SVG_OPEN + 'width="220" height="220"><filter id="l" x="0" y="0" width="100%" height="100%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="2" seed="9" result="n"/>' +
        '<feDiffuseLighting in="n" lighting-color="#fff" surfaceScale="2.4" result="d"><feDistantLight azimuth="45" elevation="62"/></feDiffuseLighting>' +
        '<feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.2 0 0 0 0.9"/></filter>' +
        '<rect width="220" height="220" filter="url(#l)"/></svg>');

    // Security printing: wavy bands and rosettes, thin and faint, in the passport's colour.
    const printCache = {};

    function wavesUrl(ink) {
        const key = "w" + ink;
        if (!printCache[key]) {
            let lines = "";
            for (let k = 0; k < 30; k += 1) {
                const y = 14 + k * 18.5;
                const amp = 8 + 5 * Math.sin(k * 0.7);
                const freq = 0.038 + 0.004 * (k % 5);
                const phase = k * 0.5;
                const points = [];
                for (let x = 0; x <= 400; x += 5) {
                    points.push(x + "," + (y + amp * Math.sin(x * freq + phase)).toFixed(1));
                }
                lines += '<polyline points="' + points.join(" ") + '"/>';
            }
            printCache[key] = svgUrl(SVG_OPEN + 'viewBox="0 0 400 560" preserveAspectRatio="none"><g fill="none" stroke="' + ink +
                '" stroke-width="0.5" opacity="0.2">' + lines + "</g></svg>");
        }
        return printCache[key];
    }

    function rosetteUrl(ink) {
        const key = "r" + ink;
        if (!printCache[key]) {
            const points = [];
            for (let t = 0; t < Math.PI * 2; t += 0.07) {
                const r = 62 * (0.55 + 0.45 * Math.cos(7 * t));
                points.push((r * Math.cos(t)).toFixed(1) + "," + (r * Math.sin(t)).toFixed(1));
            }
            let uses = "";
            for (let j = 0; j < 12; j += 1) {
                uses += '<use href="#c" transform="rotate(' + j * 15 + ')"/>';
            }
            const rosette = function (x, y, scale) {
                return '<g transform="translate(' + x + " " + y + ") scale(" + scale + ')">' + uses + "</g>";
            };
            printCache[key] = svgUrl(SVG_OPEN + 'viewBox="0 0 400 560" preserveAspectRatio="none"><defs><polygon id="c" points="' + points.join(" ") +
                '"/></defs><g fill="none" stroke="' + ink + '" stroke-width="0.4" opacity="0.13">' +
                rosette(86, 118, 0.9) + rosette(316, 456, 1) + rosette(322, 96, 0.45) + "</g></svg>");
        }
        return printCache[key];
    }

    // The saved pictures are drawn by a tool that cannot do every effect, so they get a lighter grain and no leather.
    function texturise(node, forPicture) {
        const none = "linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0))";
        node.style.setProperty("--paper-grain", PAPER_GRAIN);
        node.style.setProperty("--paper-fibres", forPicture ? none : PAPER_FIBRES);
        node.style.setProperty("--leather", forPicture ? none : LEATHER);
    }

    const COUNTRIES = "Afghanistan,Albania,Algeria,Andorra,Angola,Argentina,Armenia,Australia,Austria,Azerbaijan,Bahamas,Bahrain,Bangladesh,Barbados,Belarus,Belgium,Belize,Benin,Bhutan,Bolivia,Bosnia and Herzegovina,Botswana,Brazil,Brunei,Bulgaria,Burkina Faso,Burundi,Cambodia,Cameroon,Canada,Cape Verde,Chad,Chile,China,Colombia,Costa Rica,Croatia,Cuba,Cyprus,Czech Republic,Denmark,Dominican Republic,Ecuador,Egypt,El Salvador,Estonia,Ethiopia,Fiji,Finland,France,Gabon,Georgia,Germany,Ghana,Greece,Guatemala,Guyana,Haiti,Honduras,Hong Kong,Hungary,Iceland,India,Indonesia,Iran,Iraq,Ireland,Israel,Italy,Jamaica,Japan,Jordan,Kazakhstan,Kenya,Kuwait,Kyrgyzstan,Laos,Latvia,Lebanon,Libya,Lithuania,Luxembourg,Macau,Madagascar,Malaysia,Maldives,Mali,Malta,Mauritius,Mexico,Moldova,Monaco,Mongolia,Morocco,Mozambique,Myanmar,Namibia,Nepal,Netherlands,New Zealand,Nicaragua,Nigeria,North Korea,North Macedonia,Norway,Oman,Pakistan,Palestine,Panama,Papua New Guinea,Paraguay,Peru,Philippines,Poland,Portugal,Puerto Rico,Qatar,Romania,Russia,Rwanda,Saudi Arabia,Senegal,Serbia,Singapore,Slovakia,Slovenia,Somalia,South Africa,South Korea,Spain,Sri Lanka,Sudan,Sweden,Switzerland,Syria,Taiwan,Tajikistan,Tanzania,Thailand,Trinidad and Tobago,Tunisia,Turkey,Uganda,Ukraine,United Arab Emirates,United Kingdom,United States,Uruguay,Uzbekistan,Venezuela,Vietnam,Yemen,Zambia,Zimbabwe";

    function guilloche(className, ink) {
        const node = el("span", { className: "pp-guilloche " + className });
        node.style.backgroundImage = className === "g1" ? wavesUrl(ink) : rosetteUrl(ink);
        return node;
    }

    const CHIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="3.2"/><path d="M3 12h5.8M15.2 12H21"/></svg>';

    // A small zip writer (no compression) so every page can be saved in one file.
    const CRC_TABLE = (function () {
        const table = [];
        for (let n = 0; n < 256; n += 1) {
            let c = n;
            for (let k = 0; k < 8; k += 1) {
                c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
            }
            table[n] = c >>> 0;
        }
        return table;
    })();

    function crc32(bytes) {
        let c = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i += 1) {
            c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
        }
        return (c ^ 0xFFFFFFFF) >>> 0;
    }

    function makeZip(files) {
        const encoder = new TextEncoder();
        const chunks = [];
        const central = [];
        let offset = 0;
        files.forEach(function (file) {
            const name = encoder.encode(file.name);
            const crc = crc32(file.bytes);
            const size = file.bytes.length;
            const header = new DataView(new ArrayBuffer(30));
            header.setUint32(0, 0x04034b50, true);
            header.setUint16(4, 20, true);
            header.setUint16(12, 0x21, true);
            header.setUint32(14, crc, true);
            header.setUint32(18, size, true);
            header.setUint32(22, size, true);
            header.setUint16(26, name.length, true);
            chunks.push(new Uint8Array(header.buffer), name, file.bytes);
            const entry = new DataView(new ArrayBuffer(46));
            entry.setUint32(0, 0x02014b50, true);
            entry.setUint16(4, 20, true);
            entry.setUint16(6, 20, true);
            entry.setUint16(14, 0x21, true);
            entry.setUint32(16, crc, true);
            entry.setUint32(20, size, true);
            entry.setUint32(24, size, true);
            entry.setUint16(28, name.length, true);
            entry.setUint32(42, offset, true);
            central.push(new Uint8Array(entry.buffer), name);
            offset += 30 + name.length + size;
        });
        let centralSize = 0;
        central.forEach(function (part) { centralSize += part.length; });
        const end = new DataView(new ArrayBuffer(22));
        end.setUint32(0, 0x06054b50, true);
        end.setUint16(8, files.length, true);
        end.setUint16(10, files.length, true);
        end.setUint32(12, centralSize, true);
        end.setUint32(16, offset, true);
        return new Blob(chunks.concat(central, [new Uint8Array(end.buffer)]), { type: "application/zip" });
    }

    function saveFile(blob, name) {
        const link = el("a", { href: URL.createObjectURL(blob), download: name });
        document.body.append(link);
        link.click();
        link.remove();
    }

    function buildPassport(panel) {
        const profile = Object.assign({ name: "", hero: "", colour: 0, issued: "", photo: "", country: "" }, store.read("marvel-passport", {}));
        const earnedOn = store.read("marvel-stamps", {});
        const wide = window.matchMedia("(min-width: 761px)");
        // Four stamps to a visa page. The Doomsday page is added while the event runs (or once its stamp is earned),
        // and a notes page keeps the pages in pairs, two to a leaf.
        const VISA_PAGES = Math.ceil(gather().stamps.length / 4);
        const HAS_DOOM_PAGE = DOOM || Boolean(earnedOn.doomsday);
        const PLAN = [{ name: "Data page", make: function (s, h, i) { return identityPage(s, h, i); } }];
        for (let k = 0; k < VISA_PAGES; k += 1) {
            PLAN.push({ name: "Visas, page " + (k + 1), make: function (s, h, i) { return visaPage(s, k, i); } });
        }
        if (HAS_DOOM_PAGE) {
            PLAN.push({ name: "Doomsday page", make: function (s, h, i) { return doomPage(s, i); } });
        }
        // The Sanctum page appears once the first of its stamps is earned.
        const HAS_SANCTUM_PAGE = gather().sanctumStamps.some(function (stamp) { return stamp.done; });
        if (HAS_SANCTUM_PAGE) {
            PLAN.push({ name: "Sanctum page", make: function (s, h, i) { return sanctumPage(s, i); } });
        }
        PLAN.push({ name: "Service record", make: function (s) { return servicePage(s); } });
        PLAN.push({ name: "Records", make: function (s) { return recordsPage(s); } });
        if (PLAN.length % 2 === 1) {
            PLAN.push({ name: "Notes", make: function () { return notesPage(); } });
        }
        const LEAVES = Math.ceil(PLAN.length / 2);
        const pageNo = function (name) { return PLAN.findIndex(function (page) { return page.name === name; }) + 1; };
        let pos = 0; // Where we are in the booklet; see states().
        let celebrate = [];
        let closing = 0;
        const note = el("p", { className: "hint" });
        note.setAttribute("aria-live", "polite");

        function save() {
            store.write("marvel-passport", profile);
        }
        if (!profile.issued) {
            profile.issued = isoToday();
            save();
        }

        const inkColour = function () { return DOOM ? "#12803c" : COLOURS[profile.colour][1]; };
        // The colour of the fine printed patterns: bright on Doom's dark pages.
        const printInk = function () { return DOOM ? "#46f08a" : inkColour(); };

        // Each state says how many leaves are turned (s from -1, closed, to 2) and, on a phone, which half is in view.
        function states() {
            const list = [{ s: -1, side: "R" }, { s: 0, side: "R" }];
            for (let k = 1; k <= LEAVES; k += 1) {
                if (wide.matches) {
                    list.push({ s: k, side: "R" });
                } else {
                    list.push({ s: k, side: "L" });
                    if (k < LEAVES) {
                        list.push({ s: k, side: "R" });
                    }
                }
            }
            return list;
        }

        // ----- Covers and pages -----

        function makeCover(flat) {
            const cover = el("div", { className: "pp-cover" + (flat ? " is-flat" : "") },
                el("span", { className: "pp-cover-spine" }),
                DOOM ? el("span", { className: "pp-rivets" }) : null,
                el("span", { className: "pp-cover-country pp-foil", textContent: DOOM ? "Kingdom of Latveria" : "Earth-616" }),
                el("span", { className: "pp-emblem", innerHTML: DOOM ? '<img src="' + DOOM_MARK + '" alt="">' : iconSvg("match") }),
                el("span", { className: "pp-cover-sub pp-foil", textContent: "Passport" }),
                el("span", { className: "pp-cover-title pp-foil", textContent: DOOM ? "Doom" : "Marvel" }),
                el("span", { className: "pp-chip", innerHTML: CHIP }),
                el("span", { className: "pp-cover-small pp-foil", textContent: DOOM ? "Doomsday edition" : "Fan-made edition" }));
            cover.style.setProperty("--ink", inkColour());
            setTier(cover, gather().rank);
            return cover;
        }

        function setTier(cover, rank) {
            const tier = coverTier(rank);
            if (tier) {
                cover.dataset.tier = tier;
            } else {
                delete cover.dataset.tier;
            }
        }

        // A large, faint emblem behind the printing on a page.
        function watermark() {
            return el("span", { className: "pp-watermark", innerHTML: DOOM ? '<img src="' + DOOM_MARK + '" alt="">' : iconSvg("match") });
        }

        // The royal decree page: it holds the limited Day-One stamp.
        function doomPage(stats, interactive) {
            const stamp = stats.doomStamp;
            const earned = Boolean(stamp && stamp.done);
            const page = el("div", { className: "pp-page pp-doom-page" },
                guilloche("g1", printInk()), guilloche("g2", printInk()), watermark(),
                el("div", { className: "pp-top" },
                    el("span", { className: "pp-word", textContent: "Royal decree" }),
                    el("span", { className: "pp-meta", textContent: "Page " + pageNo("Doomsday page") })),
                el("div", { className: "pp-decree" },
                    el("p", { textContent: "By order of Doctor Victor von Doom, ruler of Latveria." }),
                    el("p", { textContent: earned
                        ? "The bearer of this pass stood witness on the first day of Doomsday, and is recorded in the annals of Castle Doom."
                        : "Open this pass while Doomsday is on, and the royal seal will be pressed here. It is yours to keep." })));
            const seal = el(interactive ? "button" : "div", { className: "pp-stamp pp-seal-big" + (earned ? " is-earned" : "") });
            seal.dataset.stamp = "doomsday";
            seal.dataset.name = "Doomsday Day-One";
            seal.style.setProperty("--tilt", "-6deg");
            seal.innerHTML = stampSvg("doomsday", earned, earnedOn.doomsday || isoToday());
            if (interactive) {
                seal.type = "button";
                seal.setAttribute("aria-label", "Doomsday Day-One stamp" + (earned ? ", earned. It is yours to keep." : ", not earned yet. " + stamp.how));
                seal.addEventListener("click", function () {
                    note.textContent = "Doomsday Day-One: " + (earned ? "earned. It is yours to keep." : stamp.how);
                });
            }
            page.append(seal, el("p", { className: "pp-decree-sign", textContent: "— Doom" }));
            return page;
        }

        // A last page with ruled lines, as in a real passport.
        function notesPage() {
            return el("div", { className: "pp-page pp-notes" },
                guilloche("g1", printInk()), watermark(),
                el("div", { className: "pp-top" },
                    el("span", { className: "pp-word", textContent: "Observations" }),
                    el("span", { className: "pp-meta", textContent: "Page " + pageNo("Notes") })),
                el("p", { className: "pp-empty", textContent: DOOM
                    ? "This pass is a fan-made keepsake for the Doomsday event. It is not an official document."
                    : "This passport is a fan-made keepsake. It is not an official document." }),
                el("ul", { className: "pp-lines" }, ...Array.from({ length: 11 }, function () { return el("li"); })));
        }

        function backCover() {
            const back = el("div", { className: "pp-cover is-flat pp-back" },
                el("span", { className: "pp-cover-spine" }),
                el("span", { className: "pp-chip", innerHTML: CHIP }),
                el("span", { className: "pp-cover-small", textContent: "Fan-made keepsake" }),
                el("span", { className: "pp-back-text", textContent: "This passport is not an official document. It is a fan-made keepsake and is not affiliated with or endorsed by Marvel." }));
            back.style.setProperty("--ink", inkColour());
            return back;
        }

        // The inside of the covers
        function endpaper(text) {
            return el("div", { className: "pp-endpaper" },
                text ? el("span", { className: "pp-endpaper-title", textContent: text[0] }) : null,
                text ? el("span", { className: "pp-endpaper-text", textContent: text[1] }) : null);
        }

        function field(label, value) {
            return el("div", { className: "pp-field" }, el("small", { textContent: label }), el("b", { textContent: value }));
        }

        function expiryIso() {
            const date = new Date(profile.issued + "T00:00:00");
            date.setFullYear(date.getFullYear() + 10);
            return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
        }

        function heroFor(stats) {
            const chosen = profile.hero && byId("characters", profile.hero);
            if (chosen) {
                return chosen;
            }
            const loved = people.find(function (person) { return store.favorites.has("characters:" + person.id); });
            return loved || (stats.quiz && byId("characters", stats.quiz.id)) || people[0];
        }

        // The holder's own photo if there is one, otherwise the chosen hero.
        function portraitImage(hero) {
            if (profile.photo) {
                return el("img", { src: profile.photo, alt: "Your photo", loading: "eager" });
            }
            return face(hero);
        }

        // On the passport on screen the photo is a button: select it to choose your own picture.
        function photoBlock(hero, interactive) {
            if (!interactive) {
                return el("div", { className: "pp-photos" },
                    el("div", { className: "pp-photo" }, portraitImage(hero), el("span", { className: "pp-holo" })));
            }
            const box = el("button", { type: "button", className: "pp-photo is-button" },
                portraitImage(hero), el("span", { className: "pp-holo" }),
                el("span", { className: "pp-photo-hint", textContent: profile.photo ? "Change photo" : "Add your photo" }),
                el("span", { className: "pp-photo-badge", innerHTML: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>' }));
            box.setAttribute("aria-label", profile.photo ? "Change your passport photo" : "Add your own passport photo");
            box.addEventListener("click", function () { photoInput.click(); });
            const holder = el("div", { className: "pp-photos" }, box);
            if (profile.photo) {
                const remove = el("button", { type: "button", className: "pp-photo-x", textContent: "✕" });
                remove.setAttribute("aria-label", "Remove your photo");
                remove.addEventListener("click", function () {
                    profile.photo = "";
                    save();
                    note.textContent = "Photo removed.";
                    paint(false);
                });
                holder.append(remove);
            }
            return holder;
        }

        // Selecting the rank shows the whole ladder.
        function rankField(name, stats, interactive) {
            const box = field(stats.sorcerer ? "Rank · Sorcerer Supreme" : "Rank", name);
            box.dataset.rank = "1";
            if (interactive) {
                const show = function () {
                    note.textContent = "Ranks, by XP: " + RANKS.map(function (row, index) {
                        return (index === stats.rank ? "[" + row[0] + "]" : row[0]) + " " + row[1];
                    }).join(", ") + ". You have " + stats.xp + " XP.";
                };
                box.classList.add("is-tappable");
                box.setAttribute("role", "button");
                box.tabIndex = 0;
                box.addEventListener("click", show);
                box.addEventListener("keydown", function (event) {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        show();
                    }
                });
            }
            return box;
        }

        function identityPage(stats, hero, interactive) {
            const rank = RANKS[stats.rank];
            const next = RANKS[stats.rank + 1];
            const into = next ? (stats.xp - rank[1]) / (next[1] - rank[1]) : 1;
            const meter = el("div", { className: "pp-meter" }, el("i", {}));
            meter.firstChild.style.width = Math.round(into * 100) + "%";
            const number = passportNumber(profile.name, profile.issued);
            return el("div", { className: "pp-page pp-identity" },
                guilloche("g1", printInk()), guilloche("g2", printInk()),
                el("div", { className: "pp-top" },
                    el("span", { className: "pp-word", textContent: DOOM ? "Diplomatic pass" : "Passport" }),
                    el("span", { className: "pp-meta", textContent: DOOM ? "Type D · Code LAT" : "Type P · Code MRV" })),
                el("div", { className: "pp-micro" }),
                el("span", { className: "pp-laminate" }),
                el("div", { className: "pp-body" },
                    photoBlock(hero, interactive),
                    el("div", { className: "pp-ghost" }, portraitImage(hero)),
                    el("div", { className: "pp-fields" },
                        field("Surname / Name", profile.name || "Fan"),
                        field("Nationality", DOOM ? "Latveria" : "Earth-616"),
                        rankField(rank[0], stats, interactive),
                        field("Favorite hero", hero.title))),
                el("div", { className: "pp-row3" },
                    field("Date of issue", prettyDate(profile.issued)),
                    field("Date of expiry", prettyDate(expiryIso())),
                    field("Passport no.", number)),
                el("div", { className: "pp-row2" },
                    field("Place of issue", profile.country || "Not set yet"),
                    field("Authority", DOOM ? "Castle Doom" : "Fan Club Office")),
                el("div", { className: "pp-numbers" },
                    el("div", {}, el("b", { textContent: String(stats.watched) }), el("span", { textContent: "titles watched" })),
                    el("div", {}, el("b", { textContent: String(stats.read) }), el("span", { textContent: "comics read" })),
                    el("div", {}, el("b", { textContent: String(stats.favourites) }), el("span", { textContent: "favorites" }))),
                meter,
                el("p", { className: "pp-next", textContent: next
                    ? stats.xp + " XP · " + (next[1] - stats.xp) + " more for " + next[0]
                    : "Top rank reached · " + stats.xp + " XP" }),
                el("div", { className: "pp-sign" },
                    el("span", { className: "pp-signature", textContent: profile.name || "Fan" }),
                    el("small", { textContent: "Holder's signature" })),
                el("div", { className: "pp-readable" }, ...readableLines(profile.name, rank[0], stats, profile.issued, number, expiryIso()).map(function (line) {
                    return el("span", { textContent: line });
                })));
        }

        // Where each stamp sits on a visa page (left, top, width in percent of the page, turn in degrees).
        const SPOTS = [
            [[5, 9, 50, -9], [47, 24, 46, 8], [7, 47, 49, 6], [46, 60, 47, -8]],
            [[46, 8, 47, 7], [4, 26, 48, -7], [44, 50, 50, -5], [6, 66, 44, 10]],
            [[4, 12, 46, 6], [48, 14, 46, -8], [10, 50, 46, -6], [48, 56, 46, 9]],
            [[44, 6, 50, -6], [6, 22, 44, 9], [42, 48, 48, 7], [8, 62, 48, -9]]
        ];

        function visaPage(stats, pageIndex, interactive) {
            const page = el("div", { className: "pp-page pp-visa" },
                guilloche("g1", printInk()), guilloche("g2", printInk()),
                watermark(),
                el("div", { className: "pp-top" },
                    el("span", { className: "pp-word", textContent: "Visas" }),
                    el("span", { className: "pp-meta", textContent: "Page " + (pageIndex + 2) })),
                el("span", { className: "pp-rule r1" }), el("span", { className: "pp-rule r2" }), el("span", { className: "pp-rule r3" }));
            stats.stamps.slice(pageIndex * 4, pageIndex * 4 + 4).forEach(function (stamp, index) {
                const spot = SPOTS[pageIndex % SPOTS.length][index];
                const wrap = el(interactive ? "button" : "div", { className: "pp-stamp" + (stamp.done ? " is-earned" : "") });
                wrap.style.left = spot[0] + "%";
                wrap.style.top = spot[1] + "%";
                wrap.style.width = spot[2] + "%";
                wrap.style.setProperty("--tilt", spot[3] + "deg");
                wrap.dataset.stamp = stamp.id;
                wrap.dataset.name = stamp.name;
                wrap.innerHTML = stampSvg(stamp.id, stamp.done, earnedOn[stamp.id] || isoToday());
                if (interactive) {
                    wrap.type = "button";
                    wrap.setAttribute("aria-label", stamp.name + (stamp.done ? ", earned. " : ", not earned yet. ") + stamp.how);
                    wrap.addEventListener("click", function () {
                        note.textContent = stamp.name + ": " + (stamp.done ? "earned. " : "") + stamp.how;
                    });
                }
                page.append(wrap);
            });
            return page;
        }

        // The Sorcerer Supreme page: the stamps of the Sanctum.
        function sanctumPage(stats, interactive) {
            const page = el("div", { className: "pp-page pp-sanctum" },
                guilloche("g1", printInk()), guilloche("g2", printInk()), watermark(),
                el("span", { className: "pp-mandala", innerHTML: '<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="86" stroke-dasharray="3 5"/><circle cx="100" cy="100" r="70"/><path d="M100 14l22 56 58 6-44 38 14 58-50-32-50 32 14-58-44-38 58-6z"/><circle cx="100" cy="100" r="22"/></svg>' }),
                el("div", { className: "pp-top" },
                    el("span", { className: "pp-word", textContent: DOOM ? "Sanctum of Doom" : "Sanctum Sanctorum" }),
                    el("span", { className: "pp-meta", textContent: "Page " + pageNo("Sanctum page") })),
                el("p", { className: "pp-sanctum-line", textContent: DOOM
                    ? (stats.sorcerer ? "Sorcerer Supreme, by Doom's leave." : "Doom lets you walk where the Sorcerer Supreme walked.")
                    : (stats.sorcerer ? "Master of the Mystic Arts. Sorcerer Supreme." : "177A Bleecker Street. The path to Sorcerer Supreme is open.") }));
            const spots = [[8, 22, 44, -6], [48, 31, 44, 7], [26, 62, 46, -4]];
            stats.sanctumStamps.forEach(function (stamp, index) {
                const spot = spots[index];
                const wrap = el(interactive ? "button" : "div", { className: "pp-stamp" + (stamp.done ? " is-earned" : "") });
                wrap.style.left = spot[0] + "%";
                wrap.style.top = spot[1] + "%";
                wrap.style.width = spot[2] + "%";
                wrap.style.setProperty("--tilt", spot[3] + "deg");
                wrap.dataset.stamp = stamp.id;
                wrap.dataset.name = stamp.name;
                wrap.innerHTML = stampSvg(stamp.id, stamp.done, earnedOn[stamp.id] || isoToday());
                if (interactive) {
                    wrap.type = "button";
                    wrap.setAttribute("aria-label", stamp.name + (stamp.done ? ", earned. " : ", not earned yet. ") + stamp.how);
                    wrap.addEventListener("click", function () {
                        note.textContent = stamp.name + ": " + (stamp.done ? "earned. " : "") + stamp.how;
                    });
                }
                page.append(wrap);
            });
            return page;
        }

        // Where your rank comes from, area by area.
        function servicePage(stats) {
            const rank = RANKS[stats.rank];
            const next = RANKS[stats.rank + 1];
            const meter = el("div", { className: "pp-meter" }, el("i", {}));
            meter.firstChild.style.width = Math.round((next ? (stats.xp - rank[1]) / (next[1] - rank[1]) : 1) * 100) + "%";
            return el("div", { className: "pp-page pp-service" },
                guilloche("g1", printInk()), guilloche("g2", printInk()), watermark(),
                el("div", { className: "pp-top" },
                    el("span", { className: "pp-word", textContent: "Service record" }),
                    el("span", { className: "pp-meta", textContent: "Page " + pageNo("Service record") })),
                el("div", { className: "pp-bignum" },
                    el("b", { textContent: String(stats.xp) }),
                    el("span", { textContent: "XP · " + rank[0] + " · rank " + (stats.rank + 1) + " of " + RANKS.length })),
                meter,
                el("p", { className: "pp-next", textContent: next ? (next[1] - stats.xp) + " XP to " + next[0] : "You have reached the top rank." }),
                el("h5", { textContent: "Where it comes from" }),
                el("ul", { className: "pp-xp" }, ...stats.xpRows.map(function (row) {
                    const bar = el("i", {});
                    bar.style.width = Math.min(100, Math.round(row[1] / Math.max(1, row[2]) * 100)) + "%";
                    return el("li", {}, el("span", { textContent: row[0] }), el("div", { className: "pp-xpbar" }, bar), el("b", { textContent: String(row[1]) }));
                })));
        }

        function recordsPage(stats) {
            const top = stats.rated.slice(0, 5);
            const loved = people.filter(function (person) { return store.favorites.has("characters:" + person.id); }).slice(0, 12);
            const log = [
                ["Stan Lee cameos", stats.cameos + " of " + stats.cameoTotal],
                ["Characters ranked", String(stats.tiers)],
                ["Matchups decided", String(stats.picks)],
                ["Best guessing streak", String(stats.guessBest)],
                ["Titles in my marathon", String(stats.marathon)]
            ];
            const kids = [
                guilloche("g1", printInk()), guilloche("g2", printInk()),
                el("div", { className: "pp-top" }, el("span", { className: "pp-word", textContent: "Records" }), el("span", { className: "pp-meta", textContent: "Page " + pageNo("Records") })),
                el("h5", { textContent: "Top rated" }),
                top.length ? el("ol", { className: "pp-top5" }, ...top.map(function (row) {
                    return el("li", {}, el("span", { textContent: row.title }), el("em", { textContent: "★".repeat(row.stars) + "☆".repeat(5 - row.stars) }));
                })) : el("p", { className: "pp-empty", textContent: "Rate a movie, series or comic with stars in its pop-up and it appears here." }),
                el("h5", { textContent: "Favorite characters" }),
                loved.length ? el("div", { className: "pp-faces" }, ...loved.map(function (person) { return face(person); }))
                    : el("p", { className: "pp-empty", textContent: "Select the star on a character card to add them here." }),
                el("h5", { textContent: "Activity" }),
                el("ul", { className: "pp-log" }, ...log.map(function (row) {
                    return el("li", {}, el("span", { textContent: row[0] }), el("b", { textContent: row[1] }));
                })),
                stats.quiz ? el("p", { className: "pp-quiz", textContent: "Hero match: " + stats.quiz.title }) : null
            ];
            return el("div", { className: "pp-page pp-records" }, ...kids.filter(Boolean));
        }

        // ----- The booklet: a cover and two leaves, each with a front and a back -----

        const cover = makeCover(false);
        const newRibbon = el("span", { className: "pp-ribbon", hidden: true });
        cover.append(newRibbon);
        cover.setAttribute("role", "button");
        cover.tabIndex = 0;
        const faces = {};
        function leaf(index, name) {
            const front = el("div", { className: "pp-face front" });
            const back = el("div", { className: "pp-face back" });
            const node = el("div", { className: "pp-leaf" }, front, back);
            node.style.setProperty("--n", index);
            if (index === 0) {
                node.classList.add("is-cover");
            }
            faces[name] = { leaf: node, front: front, back: back };
            return node;
        }
        const leafNodes = [leaf(0, "cover")];
        for (let i = 0; i < LEAVES; i += 1) {
            leafNodes.push(leaf(i + 1, "l" + i));
        }
        const baseRight = el("div", { className: "pp-base" });
        const book = el("div", { className: "pp-book" + (DOOM ? " is-doom" : "") }, el("div", { className: "pp-block left" }), el("div", { className: "pp-block right" }),
            baseRight, ...leafNodes.slice().reverse());
        texturise(book);
        const slider = el("div", { className: "pp-slider" }, book);
        const wrap = el("div", { className: "passport-wrap" }, slider);

        const nameInput = el("input", { type: "text", id: "pp-name", maxLength: 24, placeholder: "Your name", value: profile.name });
        // The place of issue on the data page is the holder's own country.
        const countryInput = el("input", { type: "text", id: "pp-country", maxLength: 28, placeholder: "Start typing your country", value: profile.country });
        countryInput.autocomplete = "off";
        countryInput.setAttribute("role", "combobox");
        countryInput.setAttribute("aria-autocomplete", "list");
        countryInput.setAttribute("aria-expanded", "false");
        countryInput.setAttribute("aria-controls", "pp-country-list");
        const countryMenu = el("ul", { id: "pp-country-list", className: "combo-list", hidden: true });
        countryMenu.setAttribute("role", "listbox");
        const countryBox = el("div", { className: "combo" }, countryInput, countryMenu);
        const COUNTRY_NAMES = COUNTRIES.split(",");
        let countryActive = -1;

        function closeCountries() {
            countryMenu.hidden = true;
            countryActive = -1;
            countryInput.setAttribute("aria-expanded", "false");
            countryInput.removeAttribute("aria-activedescendant");
        }

        function chooseCountry(name) {
            countryInput.value = name;
            profile.country = name;
            save();
            closeCountries();
            paint(false);
        }

        function showCountries() {
            const query = countryInput.value.trim().toLowerCase();
            const starts = COUNTRY_NAMES.filter(function (name) { return name.toLowerCase().startsWith(query); });
            const inside = COUNTRY_NAMES.filter(function (name) { return !name.toLowerCase().startsWith(query) && name.toLowerCase().includes(query); });
            const matches = (query ? starts.concat(inside) : COUNTRY_NAMES).slice(0, 8);
            countryActive = -1;
            if (!matches.length || (matches.length === 1 && matches[0].toLowerCase() === query)) {
                closeCountries();
                return;
            }
            countryMenu.replaceChildren(...matches.map(function (name, index) {
                const item = el("li", { id: "pp-country-" + index, textContent: name });
                item.setAttribute("role", "option");
                // Pressing (not clicking) keeps the input from losing focus before the choice is made.
                item.addEventListener("mousedown", function (event) {
                    event.preventDefault();
                    chooseCountry(name);
                });
                return item;
            }));
            countryMenu.hidden = false;
            countryInput.setAttribute("aria-expanded", "true");
        }

        function moveCountry(step) {
            const items = Array.from(countryMenu.children);
            if (!items.length || countryMenu.hidden) {
                showCountries();
                return;
            }
            countryActive = (countryActive + step + items.length) % items.length;
            items.forEach(function (item, index) {
                item.classList.toggle("is-active", index === countryActive);
                item.setAttribute("aria-selected", String(index === countryActive));
            });
            items[countryActive].scrollIntoView({ block: "nearest" });
            countryInput.setAttribute("aria-activedescendant", items[countryActive].id);
        }

        countryInput.addEventListener("focus", showCountries);
        countryInput.addEventListener("blur", closeCountries);
        countryInput.addEventListener("keydown", function (event) {
            if (event.key === "ArrowDown") {
                event.preventDefault();
                moveCountry(1);
            } else if (event.key === "ArrowUp") {
                event.preventDefault();
                moveCountry(-1);
            } else if (event.key === "Enter" && countryActive >= 0) {
                event.preventDefault();
                chooseCountry(countryMenu.children[countryActive].textContent);
            } else if (event.key === "Escape" && !countryMenu.hidden) {
                event.stopPropagation();
                closeCountries();
            }
        });
        const heroSelect = el("select", { id: "pp-hero" }, el("option", { value: "", textContent: "Pick for me" }));
        people.slice().sort(function (a, b) { return a.title.localeCompare(b.title); }).forEach(function (person) {
            heroSelect.append(el("option", { value: person.id, textContent: person.title }));
        });
        heroSelect.value = profile.hero;
        const swatches = COLOURS.map(function (colour, index) {
            const button = el("button", { type: "button", className: "swatch", title: colour[0] });
            button.style.setProperty("--dot", colour[1]);
            button.setAttribute("aria-label", colour[0] + " cover");
            button.addEventListener("click", function () {
                profile.colour = index;
                save();
                paint();
            });
            return button;
        });
        // Upload: the picture is cropped to the photo shape and kept only in this browser.
        const photoInput = el("input", { type: "file", id: "pp-photo", accept: "image/*", hidden: true });

        function readPhoto(file) {
            return new Promise(function (resolve, reject) {
                const url = URL.createObjectURL(file);
                const image = new Image();
                image.onload = function () {
                    const width = 360;
                    const height = 480;
                    const canvas = el("canvas", { width: width, height: height });
                    const ctx = canvas.getContext("2d");
                    const scale = Math.max(width / image.width, height / image.height);
                    const sw = width / scale;
                    const sh = height / scale;
                    // Centred across, and a little above the middle down, where faces usually are.
                    ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) * 0.3, sw, sh, 0, 0, width, height);
                    URL.revokeObjectURL(url);
                    resolve(canvas.toDataURL("image/jpeg", 0.85));
                };
                image.onerror = function () {
                    URL.revokeObjectURL(url);
                    reject(new Error("not an image"));
                };
                image.src = url;
            });
        }

        photoInput.addEventListener("change", async function () {
            const file = photoInput.files && photoInput.files[0];
            photoInput.value = "";
            if (!file) {
                return;
            }
            if (!/^image\//.test(file.type)) {
                note.textContent = "That file is not a picture. Choose a JPG, PNG or WebP image.";
                return;
            }
            try {
                profile.photo = await readPhoto(file);
                save();
                const kept = store.read("marvel-passport", {}).photo === profile.photo;
                note.textContent = kept ? "Photo added. It stays in this browser and is not uploaded anywhere."
                    : "Photo added, but this browser could not keep it, so it will be gone when you leave the page.";
                paint(false);
            } catch (error) {
                note.textContent = "Sorry, that picture could not be read. Try another one.";
            }
        });

        const PAGE_NAMES = ["Cover"].concat(PLAN.map(function (page) { return page.name; }), ["Back cover"]);
        const pageSelect = el("select", { id: "pp-page" }, ...PAGE_NAMES.map(function (name, index) {
            return el("option", { value: String(index), textContent: name });
        }));
        const downloadButton = el("button", { type: "button", className: "button secondary", textContent: "Download this page" });
        const zipButton = el("button", { type: "button", className: "button secondary", textContent: "Download all pages (.zip)" });

        // Which pages can be seen in each state, so the others cannot be reached by keyboard.

        // The Day-One stamp is pressed the first time the passport is opened while Doomsday is on.
        function pressDoomStamp() {
            if (DOOM && pos >= 1 && !earnedOn.doomsday) {
                earnedOn.doomsday = isoToday();
                store.write("marvel-stamps", earnedOn);
                celebrate.push("doomsday");
                return true;
            }
            return false;
        }

        // The pages are built only when something they show has changed. Turning a page just moves them,
        // which keeps the animation smooth, because nothing is rebuilt or redrawn while it runs.
        function renderContent(keepShare) {
            const stats = gather();
            const hero = heroFor(stats);

            // A new rank is celebrated once. The first visit just records where you stand.
            const reached = store.read("marvel-rank", null);
            if (reached === null) {
                store.write("marvel-rank", stats.rank);
            } else if (stats.rank > reached) {
                store.write("marvel-rank", stats.rank);
                celebrate.push("rank:" + stats.rank);
            }
            setTier(cover, stats.rank);

            // Remember when each stamp was earned; new ones are celebrated once.
            stats.stamps.concat(stats.sanctumStamps).forEach(function (stamp) {
                if (stamp.done && !earnedOn[stamp.id]) {
                    earnedOn[stamp.id] = isoToday();
                    store.write("marvel-stamps", earnedOn);
                    celebrate.push(stamp.id);
                }
            });

            faces.cover.front.replaceChildren(cover);
            faces.cover.back.replaceChildren(endpaper(DOOM
                ? ["This pass belongs to", (profile.name || "Fan") + ", loyal subject of Latveria. If found, return it to Castle Doom. Doom is watching."]
                : ["This passport belongs to", (profile.name || "Fan") + ", citizen of Earth-616. If found, please return it to the nearest comic shop."]));
            // The pages in order, two to a leaf.
            const sides = PLAN.map(function (page) { return page.make(stats, hero, true); });
            for (let i = 0; i < LEAVES; i += 1) {
                faces["l" + i].front.replaceChildren(sides[i * 2]);
                faces["l" + i].back.replaceChildren(sides[i * 2 + 1] || "");
            }
            baseRight.replaceChildren(endpaper([DOOM ? "Doomsday edition" : "Fan-made keepsake", "Not affiliated with or endorsed by Marvel."]));
            if (!keepShare && shareCanvas && typeof shareImage !== "undefined") {
                shareCanvas = null;
                shareOut.hidden = true;
                shareState.textContent = "Your passport changed. Pick a format to make a fresh picture.";
            }
            swatches.forEach(function (button, index) { button.setAttribute("aria-pressed", String(index === profile.colour)); });
            book.style.setProperty("--ink", inkColour());
            wrap.style.setProperty("--ink", inkColour());
        }

        let movingTimer = 0;
        let lastShift = "";

        function layout(turned) {
            if (pressDoomStamp()) {
                renderContent();
            }
            const list = states();
            pos = Math.max(0, Math.min(list.length - 1, pos));
            const state = list[pos];
            let moved = false;

            ["cover"].concat(Array.from({ length: LEAVES }, function (_, i) { return "l" + i; })).forEach(function (name, index) {
                const flipped = state.s >= index;
                const was = faces[name].leaf.classList.contains("is-flipped");
                faces[name].leaf.classList.toggle("is-flipped", flipped);
                if (was !== flipped) {
                    moved = true;
                    if (turned !== false) {
                        const node = faces[name].leaf;
                        node.classList.add("is-turning");
                        setTimeout(function () { node.classList.remove("is-turning"); }, 1200);
                    }
                }
            });
            // Only the pages in view can be reached by keyboard.
            faces.cover.front.inert = state.s !== -1;
            faces.cover.back.inert = state.s !== 0;
            for (let i = 0; i < LEAVES; i += 1) {
                faces["l" + i].front.inert = state.s !== i;
                faces["l" + i].back.inert = state.s !== i + 1;
            }

            // The booklet slides so that what is open stays in the middle (or in view, on a phone).
            let shift = 0;
            if (wide.matches) {
                shift = state.s === -1 ? -25 : 0;
            } else {
                shift = state.side === "L" ? 0 : -50;
            }
            const shiftText = "translateX(" + shift + "%)";
            if (shiftText !== lastShift) {
                moved = true;
                lastShift = shiftText;
            }
            slider.style.transform = shiftText;

            // While things move, the slow decorative animations pause and the browser is told what will change.
            if (moved && turned !== false) {
                wrap.classList.add("is-moving");
                clearTimeout(movingTimer);
                movingTimer = setTimeout(function () { wrap.classList.remove("is-moving"); }, 1300);
            }

            book.classList.toggle("is-open", state.s >= 0);
            baseRight.classList.toggle("is-shown", state.s === LEAVES);
            const newStamps = celebrate.filter(function (id) { return id.indexOf("rank:") !== 0; }).length;
            newRibbon.hidden = !celebrate.length || state.s !== -1;
            newRibbon.textContent = newStamps ? newStamps + " new stamp" + (newStamps === 1 ? "" : "s") + "!" : celebrate.length ? "New rank!" : "";
            // The booklet can be reached with the keyboard once it is open (arrow keys turn the pages).
            wrap.tabIndex = state.s >= 0 ? 0 : -1;
            if (state.s >= 0) {
                wrap.setAttribute("role", "group");
                wrap.setAttribute("aria-label", "Your passport. Use the left and right arrow keys to turn the pages, and Escape to close it.");
            } else {
                wrap.removeAttribute("role");
                wrap.removeAttribute("aria-label");
            }
            if (state.s !== -1 && celebrate.length) {
                setTimeout(celebrateNew, 0);
            }
        }

        // Everything: used when what the pages show has changed.
        function paint(turned) {
            pressDoomStamp();
            renderContent();
            layout(turned);
        }

        // Doomsday: opening the cover sends up a pulse of green light and a few embers.
        const embers = el("div", { className: "pp-embers" });
        wrap.append(embers);

        function ignite() {
            if (!DOOM || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                return;
            }
            book.classList.remove("is-igniting");
            void book.offsetWidth; // Lets the animation start again.
            book.classList.add("is-igniting");
            for (let i = 0; i < 26; i += 1) {
                const spark = el("span", { className: "pp-ember" });
                spark.style.left = 8 + Math.random() * 84 + "%";
                spark.style.setProperty("--dx", (Math.random() - 0.5) * 120 + "px");
                spark.style.setProperty("--rise", 120 + Math.random() * 260 + "px");
                spark.style.setProperty("--d", 1.4 + Math.random() * 1.6 + "s");
                spark.style.setProperty("--t", Math.random() * 0.7 + "s");
                embers.append(spark);
                setTimeout(function () { spark.remove(); }, 3600);
            }
            setTimeout(function () { book.classList.remove("is-igniting"); }, 2000);
        }

        // The Regular stamp counts the different days the passport has been opened.
        function noteDay() {
            const days = store.read("marvel-days", []);
            const today = isoToday();
            if (days.indexOf(today) === -1) {
                days.push(today);
                store.write("marvel-days", days);
                renderContent(true);
            }
        }

        function goTo(target) {
            if (pos === 0 && target === 1) {
                ignite();
                noteDay();
            }
            pos = target;
            layout(true);
        }

        function closeBook() {
            clearInterval(closing);
            closing = setInterval(function () {
                if (pos <= 0) {
                    clearInterval(closing);
                    return;
                }
                const list = states();
                // Step back one leaf at a time, so each page turns over in its turn.
                const here = list[pos].s;
                while (pos > 0 && list[pos].s === here) {
                    pos -= 1;
                }
                layout(true);
            }, 520);
        }

        // Newly earned stamps thump onto the page, with a notice and sparks.
        function celebrateNew() {
            if (!celebrate.length) {
                return;
            }
            const all = celebrate.slice();
            celebrate = [];
            const promo = all.filter(function (id) { return id.indexOf("rank:") === 0; }).map(function (id) { return Number(id.slice(5)); }).pop();
            const names = all.filter(function (id) { return id.indexOf("rank:") !== 0; });
            if (!names.length) {
                promote(promo, 0);
                return;
            }
            const first = gather().stamps.findIndex(function (s) { return s.id === names[0]; });
            const sanctumFirst = first === -1 && names[0] !== "doomsday";
            const list = states();
            // Page number j in the booklet (0 is the data page) sits on the front of leaf j/2 when j is even, else on the back of the leaf before.
            const page = names[0] === "doomsday" ? pageNo("Doomsday page") - 1
                : sanctumFirst ? pageNo("Sanctum page") - 1 : Math.floor(first / 4) + 1;
            const wanted = page % 2 === 0 ? { s: page / 2, side: "R" } : { s: (page + 1) / 2, side: "L" };
            const target = list.findIndex(function (state) {
                return state.s === wanted.s && (wide.matches || state.side === wanted.side);
            });
            const delay = target !== -1 && target !== pos ? 1200 : 0;
            if (target !== -1 && target !== pos) {
                goTo(target);
            }
            names.forEach(function (id, index) {
                setTimeout(function () {
                    const stamp = book.querySelector('[data-stamp="' + id + '"]');
                    if (stamp) {
                        stamp.classList.remove("is-new");
                        void stamp.offsetWidth; // Lets the animation start again.
                        stamp.classList.add("is-new");
                        window.Burst(stamp, 18);
                        window.Toast.show("New stamp: " + stamp.dataset.name, { big: true });
                    }
                }, delay + 300 + index * 1100);
            });
            if (promo !== undefined) {
                promote(promo, delay + 300 + names.length * 1100 + 400);
            }
        }

        // A new rank: back to the data page, where the rank is stamped with a flash and a notice.
        function promote(index, wait) {
            const target = states().findIndex(function (state) { return state.s === 0 && (wide.matches || state.side === "R"); });
            setTimeout(function () {
                const moved = target !== -1 && target !== pos;
                if (moved) {
                    goTo(target);
                }
                setTimeout(function () {
                    const field = book.querySelector(".pp-field[data-rank]");
                    if (field) {
                        field.classList.remove("is-promoted");
                        void field.offsetWidth;
                        field.classList.add("is-promoted");
                        window.Burst(field, 22);
                    }
                    window.Toast.show(DOOM ? "By decree of Doom: you are now " + RANKS[index][0] : "Promoted to " + RANKS[index][0] + "!", { big: true });
                }, moved ? 1200 : 200);
            }, wait);
        }

        const instructions = el("p", { className: "hint" });
        function setInstructions() {
            instructions.textContent = wide.matches
                ? "Select the cover to open the passport. Select the right page to turn forward and the left page to go back, or use the arrow keys. Select a stamp to see how to earn it, or the photo to use your own. Your rank grows with XP from everything you do: watching, reading, rating, games, cameos and stamps. Select the rank to see the ladder."
                : "Tap the cover to open the passport. Tap a page or swipe left to turn forward, and tap the left edge or swipe right to go back. Tap a stamp to see how to earn it, or the photo to use your own. Your rank grows with XP from everything you do: watching, reading, rating, games, cameos and stamps. Select the rank to see the ladder.";
        }
        setInstructions();

        // Everything inside is sized from the width of one page.
        function size() {
            book.style.setProperty("--u", book.clientWidth / 200 + "px");
        }
        if (window.ResizeObserver) {
            new ResizeObserver(size).observe(book);
        }
        wide.addEventListener("change", function () {
            pos = Math.min(pos, states().length - 1);
            size();
            setInstructions();
            layout(false);
        });

        cover.addEventListener("click", function () { goTo(1); });
        cover.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                goTo(1);
            }
        });

        // Turning pages: click the right page to go forward and the left page to go back (a phone: tap the page,
        // or the left edge of it to go back). Going back from the first page, or forward from the last, closes it.
        let lastTurn = 0;
        function turn(direction) {
            const now = Date.now();
            if (now - lastTurn < 450) {
                return;
            }
            lastTurn = now;
            const list = states();
            if (direction > 0) {
                if (pos >= list.length - 1) {
                    closeBook();
                } else {
                    goTo(pos + 1);
                }
            } else if (pos <= 1) {
                closeBook();
            } else {
                goTo(pos - 1);
            }
        }

        book.addEventListener("click", function (event) {
            const state = states()[pos];
            // Stamps, the photo and its remove button do their own thing; the cover has its own handler.
            if (Date.now() - swipedAt < 500 || state.s === -1 || event.target.closest("button, a, input, select, .pp-cover")) {
                return;
            }
            const box = book.getBoundingClientRect();
            if (wide.matches) {
                turn((event.clientX - box.left) / box.width < 0.5 ? -1 : 1);
            } else {
                const left = state.side === "L" ? box.left : box.left + box.width / 2;
                turn((event.clientX - left) / (box.width / 2) < 0.3 ? -1 : 1);
            }
        });

        // Swipe sideways to turn a page (phones and tablets).
        let touchX = null;
        let touchY = 0;
        let swipedAt = 0;
        book.addEventListener("touchstart", function (event) {
            if (event.touches.length === 1) {
                touchX = event.touches[0].clientX;
                touchY = event.touches[0].clientY;
            }
        }, { passive: true });
        book.addEventListener("touchend", function (event) {
            if (touchX === null) {
                return;
            }
            const touch = event.changedTouches[0];
            const dx = touch.clientX - touchX;
            const dy = touch.clientY - touchY;
            touchX = null;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5 && states()[pos].s !== -1) {
                swipedAt = Date.now();
                turn(dx < 0 ? 1 : -1);
            }
        }, { passive: true });

        wrap.addEventListener("keydown", function (event) {
            if (pos === 0 || event.target.closest("input, select, textarea")) {
                return;
            }
            if (event.key === "ArrowRight") {
                event.preventDefault();
                turn(1);
            } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                turn(-1);
            } else if (event.key === "Escape") {
                closeBook();
            }
        });
        nameInput.addEventListener("input", function () { profile.name = nameInput.value.trim(); save(); paint(false); });
        countryInput.addEventListener("input", function () {
            profile.country = countryInput.value.trim();
            save();
            paint(false);
            showCountries();
        });
        heroSelect.addEventListener("change", function () { profile.hero = heroSelect.value; save(); paint(false); });
        // ----- Saving pages as pictures: one picture per page, each with a line crediting the site -----

        function loadScript(src) {
            return new Promise(function (resolve, reject) {
                if (window.html2canvas) {
                    resolve();
                    return;
                }
                const script = el("script", { src: src });
                script.onload = resolve;
                script.onerror = reject;
                document.head.append(script);
            });
        }

        async function renderPage(index) {
            const stats = gather();
            const hero = heroFor(stats);
            const builders = [function () { return makeCover(true); }]
                .concat(PLAN.map(function (page) { return function () { return page.make(stats, hero, false); }; }), [backCover]);
            const box = el("div", { className: "pp-export" + (DOOM ? " is-doom" : "") }, builders[index](),
                el("p", { className: "pp-credit", textContent: "Made with the Marvel Universe fan site · scythe-marvel-fansite.vercel.app" }));
            box.style.setProperty("--ink", inkColour());
            texturise(box, true);
            document.body.append(box);
            try {
                if (document.fonts && document.fonts.ready) {
                    await document.fonts.ready;
                }
                await Promise.all(Array.from(box.querySelectorAll("img")).map(function (image) {
                    return image.complete ? null : new Promise(function (done) { image.onload = image.onerror = done; });
                }));
                return await window.html2canvas(box, { scale: 2, backgroundColor: "#07070d", useCORS: true, logging: false });
            } finally {
                box.remove();
            }
        }

        function canvasBytes(canvas) {
            return new Promise(function (resolve) {
                canvas.toBlob(function (blob) { resolve(blob); });
            });
        }

        function fileName(index) {
            return "marvel-passport-" + (index + 1) + "-" + PAGE_NAMES[index].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "") + ".png";
        }

        async function download(all) {
            const buttons = [downloadButton, zipButton];
            buttons.forEach(function (button) { button.disabled = true; });
            window.Toast.show(all ? "Preparing all pages…" : "Preparing the page…");
            try {
                await loadScript("js/vendor/html2canvas.min.js");
                if (!all) {
                    const index = Number(pageSelect.value);
                    saveFile(await canvasBytes(await renderPage(index)), fileName(index));
                } else {
                    const files = [];
                    for (let i = 0; i < PAGE_NAMES.length; i += 1) {
                        const blob = await canvasBytes(await renderPage(i));
                        files.push({ name: fileName(i), bytes: new Uint8Array(await blob.arrayBuffer()) });
                    }
                    saveFile(makeZip(files), "marvel-passport.zip");
                }
                window.Toast.show("Saved");
                if (all) {
                    store.write("marvel-saved", true);
                    renderContent(true);
                    layout(false);
                }
            } catch (error) {
                console.error("Passport image failed:", error && (error.stack || error.message || error));
                window.Toast.show("Sorry, the picture could not be made.");
            } finally {
                buttons.forEach(function (button) { button.disabled = false; });
            }
        }
        downloadButton.addEventListener("click", function () { download(false); });
        zipButton.addEventListener("click", function () { download(true); });

        // ----- Sharing: a picture made for Instagram Stories, X (Twitter) or a square post -----

        const SHARE = {
            story: { label: "Instagram Story", w: 1080, h: 1920, file: "story", maxTitle: 960, stamps: 5 },
            x: { label: "X (Twitter) post", w: 1600, h: 900, file: "x-post", maxTitle: 730, stamps: 6 },
            square: { label: "Instagram post (square)", w: 1080, h: 1080, file: "square-post", maxTitle: 380, stamps: 4 }
        };
        const SHARE_URL = "scythe-marvel-fansite.vercel.app";
        let shareFormat = "";
        let shareCanvas = null;

        // The picture's backdrop is drawn, not just a gradient: a sunburst behind the passport, nebula glow,
        // stars, comic halftone dots, a gold frame, a vignette and a little film grain.
        function backdrop(format, ink) {
            const spec = SHARE[format];
            const w = spec.w;
            const h = spec.h;
            const canvas = el("canvas", { className: "sh-bg", width: w, height: h });
            const ctx = canvas.getContext("2d");
            let seed = 20261204;
            const rand = function () {
                seed = (seed + 0x6D2B79F5) | 0;
                let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
            const rgb = ink.replace("#", "").match(/../g).map(function (x) { return parseInt(x, 16); });
            const lighter = function (amount) { return rgb.map(function (v) { return Math.round(v + (255 - v) * amount); }); };
            const point = format === "story" ? [w * 0.5, h * 0.56] : format === "x" ? [w * 0.24, h * 0.5] : [w * 0.3, h * 0.5];

            const base = ctx.createLinearGradient(0, 0, w * 0.6, h);
            base.addColorStop(0, "rgb(" + lighter(0.12) + ")");
            base.addColorStop(0.5, "rgb(" + rgb.map(function (v) { return Math.round(v * 0.45); }) + ")");
            base.addColorStop(1, "#07070d");
            ctx.fillStyle = base;
            ctx.fillRect(0, 0, w, h);

            // Comic sunburst
            const rays = 40;
            const reach = Math.hypot(w, h);
            for (let i = 0; i < rays; i += 1) {
                const a0 = (i / rays) * Math.PI * 2 + 0.1;
                const a1 = a0 + Math.PI / rays;
                ctx.beginPath();
                ctx.moveTo(point[0], point[1]);
                ctx.lineTo(point[0] + Math.cos(a0) * reach, point[1] + Math.sin(a0) * reach);
                ctx.lineTo(point[0] + Math.cos(a1) * reach, point[1] + Math.sin(a1) * reach);
                ctx.closePath();
                ctx.fillStyle = "rgba(255,255,255,0.05)";
                ctx.fill();
            }

            // Nebula clouds
            ctx.globalCompositeOperation = "screen";
            [[0.12, 0.1, 0.6, lighter(0.35), 0.4], [0.92, 0.88, 0.62, DOOM ? [40, 200, 110] : [255, 210, 63], 0.16],
                [0.9, 0.18, 0.5, [120, 90, 255], 0.18], [0.08, 0.92, 0.55, lighter(0.2), 0.24]].forEach(function (cloud) {
                const x = cloud[0] * w;
                const y = cloud[1] * h;
                const radius = cloud[2] * Math.max(w, h);
                const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
                glow.addColorStop(0, "rgba(" + cloud[3] + "," + cloud[4] + ")");
                glow.addColorStop(1, "rgba(" + cloud[3] + ",0)");
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, w, h);
            });
            ctx.globalCompositeOperation = "source-over";

            // Doomsday: the great hood of Doom, glowing green, looms behind the passport.
            if (DOOM) {
                const size = Math.min(w, h) * 0.62;
                ctx.save();
                ctx.translate(point[0], point[1] - size * 0.08);
                ctx.scale(size / 200, size / 200);
                ctx.beginPath();
                ctx.moveTo(0, -190);
                ctx.bezierCurveTo(70, -190, 125, -120, 128, -30);
                ctx.bezierCurveTo(132, 50, 160, 95, 196, 140);
                ctx.lineTo(196, 900);
                ctx.lineTo(-196, 900);
                ctx.lineTo(-196, 140);
                ctx.bezierCurveTo(-160, 95, -132, 50, -128, -30);
                ctx.bezierCurveTo(-125, -120, -70, -190, 0, -190);
                ctx.closePath();
                ctx.fillStyle = "rgba(0,0,0,0.5)";
                ctx.fill();
                ctx.lineWidth = 5;
                ctx.strokeStyle = "rgba(61,230,115,0.55)";
                ctx.shadowColor = "rgba(61,230,115,0.9)";
                ctx.shadowBlur = 28;
                ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.beginPath();
                ctx.moveTo(-60, -104);
                ctx.bezierCurveTo(-60, -118, 60, -118, 60, -104);
                ctx.lineTo(62, 44);
                ctx.bezierCurveTo(60, 84, 30, 104, 0, 112);
                ctx.bezierCurveTo(-30, 104, -60, 84, -62, 44);
                ctx.closePath();
                ctx.fillStyle = "rgba(2,8,5,0.8)";
                ctx.fill();
                ctx.shadowColor = "rgba(125,255,176,1)";
                ctx.shadowBlur = 22;
                ctx.fillStyle = "#9dffc2";
                [-1, 1].forEach(function (side) {
                    ctx.beginPath();
                    ctx.moveTo(side * 14, -34);
                    ctx.lineTo(side * 44, -42);
                    ctx.lineTo(side * 40, -26);
                    ctx.lineTo(side * 18, -22);
                    ctx.closePath();
                    ctx.fill();
                });
                ctx.restore();
            }

            // Stars, with a few bright glints
            for (let i = 0; i < 280; i += 1) {
                ctx.fillStyle = "rgba(255,255,255," + (0.25 + rand() * 0.6).toFixed(2) + ")";
                ctx.beginPath();
                ctx.arc(rand() * w, rand() * h, 0.5 + Math.pow(rand(), 3) * 2.2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.strokeStyle = "rgba(255,244,200,0.8)";
            ctx.lineWidth = 2;
            for (let i = 0; i < 10; i += 1) {
                // Glints stay near the edges, away from the words and the passport.
                const alongTop = rand() < 0.5;
                const x = alongTop ? rand() * w : (rand() < 0.5 ? 0.03 : 0.97) * w;
                const y = alongTop ? 0.04 * h : rand() * h * 0.9;
                const size = 8 + rand() * 12;
                ctx.beginPath();
                ctx.moveTo(x - size, y);
                ctx.lineTo(x + size, y);
                ctx.moveTo(x, y - size);
                ctx.lineTo(x, y + size);
                ctx.stroke();
            }

            // Comic halftone dots fading away from two corners
            const dots = function (cornerX, cornerY, colour, size) {
                const step = 28;
                for (let gx = 0; gx < w + step; gx += step) {
                    for (let gy = 0; gy < h + step; gy += step) {
                        const offset = (Math.round(gy / step) % 2) * (step / 2);
                        const x = gx + offset;
                        const distance = Math.hypot(x - cornerX, gy - cornerY);
                        const radius = size * (1 - distance / (Math.min(w, h) * 0.62));
                        if (radius > 0.8) {
                            ctx.fillStyle = colour;
                            ctx.beginPath();
                            ctx.arc(x, gy, radius, 0, Math.PI * 2);
                            ctx.fill();
                        }
                    }
                }
            };
            dots(0, 0, "rgba(" + lighter(0.45) + ",0.3)", 11);
            dots(w, h, DOOM ? "rgba(61,230,115,0.22)" : "rgba(255,210,63,0.2)", 10);

            // Vignette and a thin gold frame
            const dark = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, reach * 0.62);
            dark.addColorStop(0, "rgba(0,0,0,0)");
            dark.addColorStop(1, "rgba(0,0,0,0.62)");
            ctx.fillStyle = dark;
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = DOOM ? "rgba(61,230,115,0.6)" : "rgba(243,211,122,0.5)";
            ctx.lineWidth = 3;
            ctx.strokeRect(26, 26, w - 52, h - 52);
            ctx.strokeStyle = DOOM ? "rgba(61,230,115,0.28)" : "rgba(243,211,122,0.22)";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(38, 38, w - 76, h - 76);

            // Film grain
            const pixels = ctx.getImageData(0, 0, w, h);
            const data = pixels.data;
            for (let i = 0; i < data.length; i += 4) {
                const noise = (rand() - 0.5) * 22;
                data[i] += noise;
                data[i + 1] += noise;
                data[i + 2] += noise;
            }
            ctx.putImageData(pixels, 0, 0);
            return canvas;
        }

        function shareCard(format, stats, hero) {
            const spec = SHARE[format];
            const rank = RANKS[stats.rank][0];
            const lead = "I'M" + (/^Doom/.test(rank) ? "" : /^[AEIOU]/i.test(rank) ? " AN" : " A");
            const big = rank.toUpperCase();
            const counts = stampCounts(stats);
            const allStamps = (stats.doomStamp && stats.doomStamp.done ? [stats.doomStamp] : []).concat(stats.stamps);
            const picks = allStamps.filter(function (s) { return s.done; }).concat(allStamps.filter(function (s) { return !s.done; })).slice(0, spec.stamps);
            const bigSize = Math.min(format === "story" ? 230 : format === "x" ? 190 : 120, spec.maxTitle / (big.length * 0.44));

            const strip = el("div", { className: "sh-strip" }, ...picks.map(function (stamp, index) {
                const piece = el("div", { className: "sh-stamp" });
                piece.style.setProperty("--tilt", (index % 2 ? 5 : -6) + "deg");
                piece.innerHTML = stampSvg(stamp.id, stamp.done, earnedOn[stamp.id] || isoToday());
                return piece;
            }));
            // The headline is drawn on a small canvas, so the big letters sit exactly where they should in every browser.
            const leadSize = format === "story" ? 84 : format === "x" ? 62 : 46;
            const titleWidth = format === "story" ? 1000 : spec.maxTitle;
            const title = el("canvas", { className: "sh-title", width: titleWidth, height: Math.round(leadSize * 1.25 + bigSize * 0.92) });
            const ctx = title.getContext("2d");
            ctx.fillStyle = "#fff";
            ctx.textBaseline = "alphabetic";
            const line = function (text, size, baseline, gap) {
                ctx.font = size + 'px "Bebas Neue", Impact, sans-serif';
                ctx.letterSpacing = size * gap + "px";
                const width = ctx.measureText(text).width - size * gap;
                const x = format === "story" ? (titleWidth - width) / 2 : 0;
                ctx.fillText(text, x, baseline);
            };
            line(lead, leadSize, leadSize * 0.95, 0.12);
            line(big, bigSize, leadSize * 1.25 + bigSize * 0.82, 0.04);
            // The yellow button is drawn on a canvas too, so its words are centred exactly.
            const ctaSize = format === "story" ? 34 : format === "x" ? 26 : 21;
            const ctaPad = format === "story" ? [50, 20] : format === "x" ? [36, 15] : [24, 12];
            const ctaText = DOOM ? "Claim your Doomsday passport" : "Get your own Marvel passport";
            const ctaFont = '800 ' + ctaSize + 'px Inter, Arial, sans-serif';
            const measure = el("canvas").getContext("2d");
            measure.font = ctaFont;
            const ctaWidth = Math.ceil(measure.measureText(ctaText).width + ctaPad[0] * 2);
            const ctaHeight = Math.round(ctaSize * 1.2 + ctaPad[1] * 2);
            const cta = el("canvas", { className: "sh-cta", width: ctaWidth, height: ctaHeight });
            const ctaCtx = cta.getContext("2d");
            ctaCtx.fillStyle = DOOM ? "#3de673" : "#ffd23f";
            ctaCtx.beginPath();
            ctaCtx.moveTo(ctaHeight / 2, 0);
            ctaCtx.arcTo(ctaWidth, 0, ctaWidth, ctaHeight, ctaHeight / 2);
            ctaCtx.arcTo(ctaWidth, ctaHeight, 0, ctaHeight, ctaHeight / 2);
            ctaCtx.arcTo(0, ctaHeight, 0, 0, ctaHeight / 2);
            ctaCtx.arcTo(0, 0, ctaWidth, 0, ctaHeight / 2);
            ctaCtx.closePath();
            ctaCtx.fill();
            ctaCtx.font = ctaFont;
            ctaCtx.fillStyle = DOOM ? "#04140b" : "#1a1300";
            ctaCtx.textAlign = "center";
            ctaCtx.textBaseline = "alphabetic";
            const box = ctaCtx.measureText(ctaText);
            ctaCtx.fillText(ctaText, ctaWidth / 2, ctaHeight / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
            if (format === "story") {
                cta.style.left = (spec.w - ctaWidth) / 2 + "px";
            }
            const country = profile.country ? " · " + profile.country : "";
            const root = el("div", { className: "pp-share is-" + format + (DOOM ? " is-doom" : "") },
                backdrop(format, inkColour()),
                el("div", { className: "sh-cover" }, makeCover(true)),
                el("div", { className: "sh-page" }, identityPage(stats, hero, false)),
                el("p", { className: "sh-top", textContent: DOOM ? (format === "square" ? "DOOMSDAY EDITION" : "KINGDOM OF LATVERIA · DOOMSDAY EDITION") : (format === "square" ? "MARVEL FAN PASSPORT" : "MARVEL FAN PASSPORT · EARTH-616") }),
                title,
                el("p", { className: "sh-sub", textContent: "Rank " + (stats.rank + 1) + " of " + RANKS.length + " · " + stats.xp + " XP · " + counts.earned + " of " + counts.total + " stamps" + (format === "square" ? "" : country) }),
                strip,
                cta,
                el("p", { className: "sh-tags", textContent: DOOM ? "#DoomsdayPassport  #MarvelPassport" : "#MarvelPassport  #MyMarvelPassport" }),
                el("p", { className: "sh-credit", textContent: "Made with the Marvel Universe fan site · " + SHARE_URL }));
            root.style.setProperty("--ink", inkColour());
            texturise(root, true);
            return root;
        }

        const shareImage = el("img", { className: "share-image", alt: "Preview of your passport picture" });
        const shareState = el("p", { className: "hint share-status", textContent: "Pick a format to make a picture." });
        shareState.setAttribute("aria-live", "polite");
        const shareInfo = el("p", { className: "share-info" });
        const shareTip = el("p", { className: "hint", textContent: DOOM ? "Post it and tag #DoomsdayPassport. The Day-One stamp is only here for the event." : "Post it and tag #MarvelPassport so friends can find their own." });
        const shareSave = el("button", { type: "button", className: "button", textContent: "Save the picture" });
        const shareSend = el("button", { type: "button", className: "button secondary", textContent: "Share…" });
        const shareActions = el("div", { className: "passport-buttons" }, shareSave, shareSend);
        const shareOut = el("div", { className: "share-out", hidden: true }, shareImage,
            el("div", { className: "share-side" }, shareInfo, shareActions, shareTip));
        const shareChips = Object.keys(SHARE).map(function (key) {
            const chip = el("button", { type: "button", className: "chip", textContent: SHARE[key].label });
            chip.setAttribute("aria-pressed", "false");
            chip.addEventListener("click", function () { makeShare(key); });
            return chip;
        });

        async function makeShare(format) {
            shareFormat = format;
            shareChips.forEach(function (chip, index) { chip.setAttribute("aria-pressed", String(Object.keys(SHARE)[index] === format)); });
            shareOut.hidden = true;
            shareState.textContent = "Making your " + SHARE[format].label + " picture…";
            try {
                await loadScript("js/vendor/html2canvas.min.js");
                if (document.fonts && document.fonts.load) {
                    await document.fonts.load('100px "Bebas Neue"');
                    await document.fonts.load('800 30px Inter');
                }
                const stats = gather();
                const root = shareCard(format, stats, heroFor(stats));
                document.body.append(root);
                try {
                    if (document.fonts && document.fonts.ready) {
                        await document.fonts.ready;
                    }
                    await Promise.all(Array.from(root.querySelectorAll("img")).map(function (image) {
                        return image.complete ? null : new Promise(function (done) { image.onload = image.onerror = done; });
                    }));
                    shareCanvas = await window.html2canvas(root, {
                        scale: 1, width: SHARE[format].w, height: SHARE[format].h, backgroundColor: "#07070d", useCORS: true, logging: false
                    });
                } finally {
                    root.remove();
                }
                shareImage.src = shareCanvas.toDataURL("image/jpeg", 0.9);
                shareOut.dataset.format = format;
                shareOut.hidden = false;
                shareSend.hidden = !(navigator.share && navigator.canShare);
                shareState.textContent = "";
                shareInfo.textContent = SHARE[format].label + ", " + SHARE[format].w + " by " + SHARE[format].h + " pixels.";
                const made = store.read("marvel-shared", {});
                const formats = typeof made === "object" ? made : { story: true };
                formats[format] = true;
                store.write("marvel-shared", formats);
                renderContent(true);
                layout(false);
            } catch (error) {
                console.error("Share picture failed:", error && (error.stack || error.message || error));
                shareState.textContent = "Sorry, the picture could not be made.";
            }
        }

        shareSave.addEventListener("click", async function () {
            if (shareCanvas) {
                saveFile(await canvasBytes(shareCanvas), "marvel-passport-" + SHARE[shareFormat].file + ".png");
            }
        });
        shareSend.addEventListener("click", async function () {
            if (!shareCanvas) {
                return;
            }
            const file = new File([await canvasBytes(shareCanvas)], "marvel-passport-" + SHARE[shareFormat].file + ".png", { type: "image/png" });
            const stats = gather();
            const data = {
                files: [file], title: "My Marvel passport",
text: "I'm " + (/^Doom/.test(RANKS[stats.rank][0]) ? "" : /^[AEIOU]/i.test(RANKS[stats.rank][0]) ? "an " : "a ") + RANKS[stats.rank][0] + " with " +
                    stampCounts(stats).earned + " stamps in my " + (DOOM ? "Doomsday" : "Marvel fan") + " passport. " +
                    (DOOM ? "#DoomsdayPassport #MarvelPassport " : "#MarvelPassport #MyMarvelPassport ") + SHARE_URL
            };
            try {
                if (navigator.canShare(data)) {
                    await navigator.share(data);
                } else {
                    shareState.textContent = "Your browser cannot share pictures from here. Use Save the picture instead.";
                }
            } catch (error) {
                // Closing the share sheet is not an error.
            }
        });

        const shareSection = el("div", { className: "share" },
            el("h3", { textContent: "Share your passport" }),
            el("p", { className: "hint", textContent: "Make a picture for Instagram Stories, X (Twitter) or a square post. It shows your rank, your passport and your stamps, with #MarvelPassport on it." }),
            el("div", { className: "share-formats", role: "group" }, ...shareChips),
            shareState, shareOut);

        panel.append(
            wrap,
            note,
            instructions,
            el("div", { className: "pp-section" },
                el("h3", { textContent: "Your details" }),
                el("div", { className: "passport-controls" },
                    el("div", { className: "field" }, el("label", { htmlFor: "pp-name", textContent: "Name" }), nameInput),
                    el("div", { className: "field" }, el("label", { htmlFor: "pp-country", textContent: "Country (place of issue)" }), countryBox),
                    el("div", { className: "field" }, el("label", { htmlFor: "pp-hero", textContent: "Hero on the passport" }), heroSelect),
                    DOOM ? null : el("div", { className: "field" }, el("span", { textContent: "Cover colour" }), el("div", { className: "swatches" }, ...swatches)),
                    photoInput)),
            el("div", { className: "pp-section" },
                el("h3", { textContent: "Save your passport" }),
                el("div", { className: "save-row" },
                    el("div", { className: "field" }, el("label", { htmlFor: "pp-page", textContent: "Page to save" }), pageSelect),
                    downloadButton, zipButton)),
            shareSection);
        size();
        paint(false);
        window.addEventListener("storage", function () { paint(false); });
        window.addEventListener("pageshow", function () { paint(false); });
    }

    // ================= Tier list =================

    function buildTiers(panel) {
        const TIERS = [["S", "#ff6b6b"], ["A", "#ffb347"], ["B", "#ffe066"], ["C", "#9be28c"], ["D", "#6bb6ff"]];
        const placed = store.read("marvel-tiers", {});
        let selected = "";

        const faces = {};
        const hint = el("p", { className: "hint", textContent: "Drag a character into a tier, or select one and then select a tier. Select a tier row's label to move them there." });
        const poolBox = el("div", { className: "tier-drop tier-pool" });
        poolBox.dataset.tier = "";
        const filter = el("input", { type: "search", placeholder: "Find a character" });
        filter.setAttribute("aria-label", "Find a character");
        const rows = TIERS.map(function (tier) {
            const drop = el("div", { className: "tier-drop" });
            drop.dataset.tier = tier[0];
            const label = el("button", { type: "button", className: "tier-label", textContent: tier[0] });
            label.style.background = tier[1];
            label.setAttribute("aria-label", "Move the selected character to tier " + tier[0]);
            label.addEventListener("click", function () { move(selected, tier[0]); });
            return { tier: tier, node: el("div", { className: "tier-row" }, label, drop), drop: drop };
        });

        function move(id, tier) {
            if (!id) {
                return;
            }
            if (tier) {
                placed[id] = tier;
            } else {
                delete placed[id];
            }
            store.write("marvel-tiers", placed);
            selected = "";
            paint();
        }

        people.forEach(function (person) {
            const button = el("button", { type: "button", className: "tier-face", draggable: true, title: person.title });
            button.append(face(person));
            button.addEventListener("click", function () {
                selected = selected === person.id ? "" : person.id;
                paint();
            });
            button.addEventListener("dragstart", function (event) {
                event.dataTransfer.setData("text/plain", person.id);
                event.dataTransfer.effectAllowed = "move";
            });
            faces[person.id] = button;
        });

        [poolBox].concat(rows.map(function (row) { return row.drop; })).forEach(function (drop) {
            drop.addEventListener("dragover", function (event) {
                event.preventDefault();
                drop.classList.add("is-over");
            });
            drop.addEventListener("dragleave", function () { drop.classList.remove("is-over"); });
            drop.addEventListener("drop", function (event) {
                event.preventDefault();
                drop.classList.remove("is-over");
                move(event.dataTransfer.getData("text/plain"), drop.dataset.tier);
            });
            drop.addEventListener("click", function (event) {
                if (event.target === drop) {
                    move(selected, drop.dataset.tier);
                }
            });
        });

        function paint() {
            const query = filter.value.trim().toLowerCase();
            rows.forEach(function (row) { row.drop.replaceChildren(); });
            poolBox.replaceChildren();
            people.forEach(function (person) {
                const tier = placed[person.id];
                const button = faces[person.id];
                button.classList.toggle("is-selected", selected === person.id);
                button.setAttribute("aria-pressed", String(selected === person.id));
                const target = rows.find(function (row) { return row.tier[0] === tier; });
                if (target) {
                    target.drop.append(button);
                } else if (!query || person.title.toLowerCase().includes(query)) {
                    poolBox.append(button);
                }
            });
            hint.textContent = selected ? byId("characters", selected).title + " is selected. Choose a tier." :
                "Drag a character into a tier, or select one and then select a tier. Select a face in a tier to pick it up again.";
        }

        const reset = el("button", { type: "button", className: "button secondary", textContent: "Start over" });
        reset.addEventListener("click", function () {
            Object.keys(placed).forEach(function (key) { delete placed[key]; });
            store.write("marvel-tiers", placed);
            selected = "";
            paint();
        });
        const download = el("button", { type: "button", className: "button", textContent: "Download image" });
        download.addEventListener("click", async function () {
            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }
            const size = 76;
            const perRow = 11;
            const heights = TIERS.map(function (tier) {
                const count = people.filter(function (p) { return placed[p.id] === tier[0]; }).length;
                return Math.max(1, Math.ceil(count / perRow)) * size + 8;
            });
            const canvas = el("canvas", { width: 1000, height: heights.reduce(function (a, b) { return a + b; }, 0) + 70 });
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#0b0b12";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = "#fff";
            ctx.font = '400 38px "Bebas Neue", Impact, sans-serif';
            ctx.fillText("MY MARVEL TIER LIST", 20, 46);
            let y = 70;
            for (let t = 0; t < TIERS.length; t += 1) {
                ctx.fillStyle = TIERS[t][1];
                ctx.fillRect(0, y, 90, heights[t]);
                ctx.fillStyle = "#111";
                ctx.font = '400 56px "Bebas Neue", Impact, sans-serif';
                ctx.textAlign = "center";
                ctx.fillText(TIERS[t][0], 45, y + heights[t] / 2 + 18);
                ctx.textAlign = "left";
                ctx.fillStyle = "#16161f";
                ctx.fillRect(90, y, 910, heights[t]);
                const members = people.filter(function (p) { return placed[p.id] === TIERS[t][0]; });
                const images = await Promise.all(members.map(function (p) { return loadImage(p.image); }));
                images.forEach(function (image, index) {
                    drawCover(ctx, image, 100 + (index % perRow) * size, y + 4 + Math.floor(index / perRow) * size, size - 4, size - 4);
                });
                y += heights[t];
            }
            saveBlob(canvas, "marvel-tier-list.png");
        });
        filter.addEventListener("input", paint);

        panel.append(
            el("div", { className: "tier-board" }, ...rows.map(function (row) { return row.node; })),
            el("div", { className: "tier-tools" }, filter, reset, download),
            poolBox, hint);
        paint();
    }

    // ================= Who would win =================

    function buildVersus(panel) {
        const wins = store.read("marvel-versus", {});
        const stage = el("div", { className: "vs" });
        const top = el("p", { className: "hint" });
        top.setAttribute("aria-live", "polite");
        let pair = [];
        let locked = false;

        function paintTop() {
            const ranked = Object.keys(wins).sort(function (a, b) { return wins[b] - wins[a]; }).slice(0, 5);
            top.textContent = ranked.length ? "Your top picks: " + ranked.map(function (id) {
                return byId("characters", id).title + " (" + wins[id] + ")";
            }).join(", ") : "Pick a winner. Your most chosen characters will appear here.";
        }

        function round() {
            locked = false;
            const first = pickOne(people);
            let second = pickOne(people);
            while (second === first) {
                second = pickOne(people);
            }
            pair = [first, second];
            const fighters = pair.map(function (person, index) {
                const button = el("button", { type: "button", className: "button", textContent: "Pick" });
                button.setAttribute("aria-label", "Pick " + person.title);
                button.addEventListener("click", function () {
                    if (locked) {
                        return;
                    }
                    locked = true;
                    wins[person.id] = (wins[person.id] || 0) + 1;
                    store.write("marvel-versus", wins);
                    fighterNodes[index].classList.add("is-winner");
                    fighterNodes[1 - index].classList.add("is-loser");
                    paintTop();
                    setTimeout(round, 800);
                });
                return el("div", { className: "fighter" }, face(person), el("b", { textContent: person.title }),
                    el("small", { textContent: person.subtitle || "" }), button);
            });
            const fighterNodes = fighters;
            stage.replaceChildren(fighters[0], el("div", { className: "vs-mid", textContent: "VS" }), fighters[1]);
        }

        const skip = el("button", { type: "button", className: "button secondary", textContent: "New matchup" });
        skip.addEventListener("click", round);
        panel.append(stage, el("div", { className: "passport-buttons" }, skip), top);
        paintTop();
        round();
    }

    // ================= Guess the hero =================

    function buildGuess(panel) {
        const saved = store.read("marvel-guess", { best: 0 });
        let score = 0;
        let streak = 0;
        let timer = 0;
        let startedAt = 0;
        let answer = null;
        let locked = true;
        const LIMIT = 20;

        const picture = el("img", { className: "guess-photo", alt: "" });
        const choices = el("div", { className: "guess-choices" });
        const status = el("p", { className: "guess-status" });
        status.setAttribute("aria-live", "polite");
        const scoreLine = el("p", { className: "hint" });
        const next = el("button", { type: "button", className: "button", textContent: "Next hero" });
        next.hidden = true;
        next.addEventListener("click", round);

        function paintScore() {
            scoreLine.textContent = "Score " + score + " · Streak " + streak + " · Best streak " + saved.best;
        }

        function reveal(message) {
            locked = true;
            clearInterval(timer);
            picture.style.filter = "none";
            status.textContent = message;
            next.hidden = false;
            next.focus();
            paintScore();
        }

        function tick() {
            if (panel.hidden) {
                startedAt += 200;
                return;
            }
            const seconds = (Date.now() - startedAt) / 1000;
            picture.style.filter = "blur(" + Math.max(0, 26 - seconds * 1.3).toFixed(1) + "px)";
            if (seconds >= LIMIT) {
                streak = 0;
                reveal("Time is up. It was " + answer.title + ".");
            }
        }

        function round() {
            clearInterval(timer);
            answer = pickOne(people);
            const options = shuffled([answer].concat(shuffled(people.filter(function (p) { return p !== answer; })).slice(0, 3)));
            picture.src = answer.image;
            picture.style.filter = "blur(26px)";
            status.textContent = "Who is this? The picture sharpens as time passes. Guess early for more points.";
            next.hidden = true;
            locked = false;
            choices.replaceChildren(...options.map(function (person) {
                const button = el("button", { type: "button", className: "button secondary", textContent: person.title });
                button.addEventListener("click", function () {
                    if (locked) {
                        return;
                    }
                    const seconds = (Date.now() - startedAt) / 1000;
                    if (person === answer) {
                        const points = Math.max(10, Math.round((LIMIT - seconds) * 5));
                        score += points;
                        streak += 1;
                        if (streak > saved.best) {
                            saved.best = streak;
                            store.write("marvel-guess", saved);
                        }
                        button.classList.add("is-right");
                        reveal("Correct! +" + points + " points.");
                    } else {
                        streak = 0;
                        button.classList.add("is-wrong");
                        reveal("Not quite. It was " + answer.title + ".");
                    }
                });
                return button;
            }));
            startedAt = Date.now();
            timer = setInterval(tick, 200);
            paintScore();
        }

        panel.append(el("div", { className: "guess" }, el("div", { className: "guess-frame" }, picture),
            el("div", {}, status, choices, el("div", { className: "passport-buttons" }, next), scoreLine)));
        round();
    }

    // ================= Marathon =================

    function buildMarathon(panel) {
        const PRESETS = [
            ["Infinity Saga", function () { return sagaKeys("Infinity Saga"); }],
            ["Multiverse Saga", function () { return sagaKeys("Multiverse Saga"); }],
            ["Iron Man", function () { return heroKeys("iron-man"); }],
            ["Captain America", function () { return heroKeys("captain-america"); }],
            ["Thor", function () { return heroKeys("thor"); }],
            ["Spider-Man", function () { return heroKeys("spider-man"); }],
            ["Black Panther", function () { return heroKeys("black-panther"); }],
            ["Doctor Strange", function () { return heroKeys("doctor-strange"); }],
            ["Avengers films", function () {
                return lists.movies.items.filter(function (item) { return /Avengers/.test(item.title); })
                    .map(function (item) { return "movies:" + item.id; });
            }]
        ];

        // Story order, as used on the Watch Order page ("~" marks an estimated place).
        const story = new Map((window.STORY_ORDER || []).map(function (line, position) {
            return [line.endsWith("~") ? line.slice(0, -1) : line, position];
        }));

        let order = store.read("marvel-marathon", []);
        const lookup = function (key) {
            const parts = key.split(":");
            const item = (parts[0] === "movies" || parts[0] === "series") && byId(parts[0], parts[1]);
            return item ? { key: key, item: item, page: parts[0] } : null;
        };
        order = order.filter(lookup);

        function sagaKeys(saga) {
            return ["movies", "series"].flatMap(function (name) {
                return lists[name].items.filter(function (item) { return item.saga === saga; })
                    .map(function (item) { return name + ":" + item.id; });
            });
        }

        function heroKeys(id) {
            const hero = byId("characters", id);
            return hero ? (hero.appearances || []).filter(lookup) : [];
        }

        function isOut(key) {
            return lookup(key).item.date <= store.today;
        }

        function byRelease(a, b) {
            return lookup(a).item.date.localeCompare(lookup(b).item.date);
        }

        function byStory(a, b) {
            const pa = story.has(a) ? story.get(a) : 999;
            const pb = story.has(b) ? story.get(b) : 999;
            return pa - pb || byRelease(a, b);
        }

        const list = el("ol", { className: "plan" });
        const progress = store.createProgress("Watched");
        const summary = el("p", { className: "hint" });
        summary.setAttribute("aria-live", "polite");
        const datalist = el("datalist", { id: "mr-titles" });
        const search = el("input", { type: "text", id: "mr-search", placeholder: "Type a movie or series" });
        search.setAttribute("list", "mr-titles");
        search.setAttribute("aria-label", "Add a title by name");
        const message = el("p", { className: "hint" });
        message.setAttribute("aria-live", "polite");

        function persist() {
            store.write("marvel-marathon", order);
            paint();
        }

        function addKeys(keys) {
            let added = 0;
            keys.filter(isOut).forEach(function (key) {
                if (order.indexOf(key) === -1) {
                    order.push(key);
                    added += 1;
                }
            });
            message.textContent = added ? added + (added === 1 ? " title added." : " titles added.") : "Those are already in your marathon, or not out yet.";
            persist();
        }

        function allReleased() {
            return ["movies", "series"].flatMap(function (name) {
                return lists[name].items.filter(function (item) { return item.date <= store.today; })
                    .map(function (item) { return { name: name, item: item }; });
            });
        }

        function paint() {
            datalist.replaceChildren(...allReleased().filter(function (row) {
                return order.indexOf(row.name + ":" + row.item.id) === -1;
            }).map(function (row) {
                return el("option", { value: row.item.title });
            }));

            let upNext = order.find(function (key) { return !store.done.has(key) && isOut(key); });
            list.replaceChildren(...order.map(function (key, index) {
                const row = lookup(key);
                const done = el("input", { type: "checkbox", checked: store.done.has(key) });
                done.setAttribute("aria-label", "Watched " + row.item.title);
                done.addEventListener("change", function () { store.done.toggle(key); paint(); });
                const up = el("button", { type: "button", className: "mini", textContent: "↑", disabled: index === 0 });
                up.setAttribute("aria-label", "Move up");
                up.addEventListener("click", function () { order.splice(index - 1, 0, order.splice(index, 1)[0]); persist(); });
                const down = el("button", { type: "button", className: "mini", textContent: "↓", disabled: index === order.length - 1 });
                down.setAttribute("aria-label", "Move down");
                down.addEventListener("click", function () { order.splice(index + 1, 0, order.splice(index, 1)[0]); persist(); });
                const remove = el("button", { type: "button", className: "mini", textContent: "✕" });
                remove.setAttribute("aria-label", "Remove " + row.item.title);
                remove.addEventListener("click", function () { order.splice(index, 1); persist(); });
                const thumb = el("img", { src: row.item.image, alt: "", loading: "lazy", className: "plan-thumb" });
                thumb.addEventListener("error", function () { thumb.style.visibility = "hidden"; });
                const item = el("li", { draggable: true, className: (store.done.has(key) ? "is-done " : "") + (key === upNext ? "is-next" : "") },
                    done, thumb,
                    el("span", { className: "plan-info" },
                        el("a", { href: row.page + ".html#" + row.item.id, textContent: row.item.title }),
                        el("small", { textContent: (row.page === "movies" ? "Movie" : "Series") + " · " + row.item.date.slice(0, 4) +
                            (key === upNext ? " · Up next" : "") })),
                    up, down, remove);
                item.dataset.key = key;
                return item;
            }));
            progress.element.hidden = !order.length;
            progress.update(order.filter(isOut));
            summary.textContent = order.length ? order.length + (order.length === 1 ? " title" : " titles") + " in your marathon." :
                "Your marathon is empty. Add a group below, search for a title, or add the next unwatched ones.";
            tools.hidden = !order.length;
        }

        let dragging = null;
        list.addEventListener("dragstart", function (event) {
            dragging = event.target.closest("li");
            if (dragging) {
                dragging.classList.add("is-dragging");
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", dragging.dataset.key);
            }
        });
        list.addEventListener("dragover", function (event) {
            event.preventDefault();
            const over = event.target.closest("li");
            if (dragging && over && over !== dragging) {
                const after = event.clientY > over.getBoundingClientRect().top + over.offsetHeight / 2;
                list.insertBefore(dragging, after ? over.nextSibling : over);
            }
        });
        list.addEventListener("dragend", function () {
            if (dragging) {
                order = Array.from(list.children).map(function (node) { return node.dataset.key; });
                dragging = null;
                persist();
            }
        });

        const add = el("button", { type: "button", className: "button", textContent: "Add" });
        add.addEventListener("click", function () {
            const wanted = search.value.trim().toLowerCase();
            const row = allReleased().find(function (entry) { return entry.item.title.toLowerCase() === wanted; });
            if (!row) {
                message.textContent = "Choose a title from the suggestions.";
                return;
            }
            search.value = "";
            addKeys([row.name + ":" + row.item.id]);
        });
        search.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                add.click();
            }
        });

        const presets = el("div", { className: "presets", role: "group" }, ...PRESETS.map(function (preset) {
            const button = el("button", { type: "button", className: "chip", textContent: "+ " + preset[0] });
            button.addEventListener("click", function () { addKeys(preset[1]()); });
            return button;
        }));
        presets.setAttribute("aria-label", "Add a group of titles");

        function sortBy(compare, label) {
            order = order.slice().sort(compare);
            message.textContent = "Sorted by " + label + ".";
            persist();
        }

        const releaseSort = el("button", { type: "button", className: "button secondary", textContent: "Release order" });
        releaseSort.addEventListener("click", function () { sortBy(byRelease, "release date"); });
        const storySort = el("button", { type: "button", className: "button secondary", textContent: "Story order" });
        storySort.addEventListener("click", function () { sortBy(byStory, "story order"); });
        const shuffle = el("button", { type: "button", className: "button secondary", textContent: "Shuffle" });
        shuffle.addEventListener("click", function () { order = shuffled(order); message.textContent = "Shuffled."; persist(); });
        const copy = el("button", { type: "button", className: "button secondary", textContent: "Copy list" });
        copy.addEventListener("click", function () {
            const text = order.map(function (key, index) { return (index + 1) + ". " + lookup(key).item.title; }).join("\n");
            if (navigator.clipboard) {
                navigator.clipboard.writeText(text).then(function () { message.textContent = "List copied."; }, function () { message.textContent = text; });
            } else {
                message.textContent = text;
            }
        });
        const planLink = el("a", { className: "button", href: "watch-order.html", textContent: "Schedule it" });
        planLink.addEventListener("click", function () {
            const plan = store.read("marvel-plan", {});
            plan.source = "marathon";
            store.write("marvel-plan", plan);
        });
        const clear = el("button", { type: "button", className: "button secondary", textContent: "Clear" });
        clear.addEventListener("click", function () { order = []; message.textContent = "Marathon cleared."; persist(); });
        const tools = el("div", { className: "tier-tools" }, releaseSort, storySort, shuffle, copy, planLink, clear);

        panel.append(
            el("h3", { className: "mr-heading", textContent: "Build your own marathon" }),
            el("p", { className: "hint", textContent: "Add whole groups with one tap, search for single titles, then drag to reorder. \"Schedule it\" turns the list into dated days on the Watch Order page." }),
            presets,
            el("div", { className: "tier-tools" }, search, datalist, add),
            message, progress.element, tools, list, summary);
        paint();
        window.addEventListener("storage", paint);
    }

    // ================= Tabs =================

    const TABS = [
        ["passport", "Passport", buildPassport],
        ["tier-list", "Tier list", buildTiers],
        ["who-would-win", "Who would win?", buildVersus],
        ["guess", "Guess the hero", buildGuess],
        ["marathon", "Marathon", buildMarathon]
    ];

    const tablist = el("div", { className: "fz-tabs" });
    tablist.setAttribute("role", "tablist");
    const panels = {};
    const buttons = {};

    function open(name, focus) {
        TABS.forEach(function (tab) {
            const active = tab[0] === name;
            buttons[tab[0]].setAttribute("aria-selected", String(active));
            buttons[tab[0]].tabIndex = active ? 0 : -1;
            panels[tab[0]].hidden = !active;
            if (active && !panels[tab[0]].dataset.built) {
                panels[tab[0]].dataset.built = "yes";
                tab[2](panels[tab[0]]);
            }
        });
        if (focus) {
            buttons[name].focus();
        }
        history.replaceState(null, "", "#" + name);
        if (buttons[name].scrollIntoView) {
            buttons[name].scrollIntoView({ inline: "center", block: "nearest" });
        }
    }

    TABS.forEach(function (tab, index) {
        const button = el("button", { type: "button", role: "tab", id: "tab-" + tab[0], className: "chip", textContent: tab[1] });
        button.setAttribute("aria-controls", "panel-" + tab[0]);
        button.addEventListener("click", function () { open(tab[0]); });
        button.addEventListener("keydown", function (event) {
            const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
            if (step) {
                event.preventDefault();
                open(TABS[(index + step + TABS.length) % TABS.length][0], true);
            }
        });
        buttons[tab[0]] = button;
        tablist.append(button);
        const panel = el("section", { id: "panel-" + tab[0], className: "fz-panel panel", hidden: true });
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", "tab-" + tab[0]);
        panels[tab[0]] = panel;
    });

    root.replaceChildren(tablist, ...TABS.map(function (tab) { return panels[tab[0]]; }));
    const wanted = location.hash.slice(1);
    open(TABS.some(function (tab) { return tab[0] === wanted; }) ? wanted : "passport");
})();
