// To add a series or special, add one entry to the list.
// Fields: id, title, date (premiere, YYYY-MM-DD), image (optional), trailer (YouTube video ID), description.
// network (optional) defaults to Disney+. kind (optional) is "Special" or "Animated ...".
// Without an image, the trailer's YouTube thumbnail is shown.

(function () {
    "use strict";

    const posters = "assets/images/series/";

    const series = [
        {
            id: "wandavision", title: "WandaVision", date: "2021-01-15",
            image: "wandavision.webp", trailer: "sj9J2ecsSpo",
            description: "WandaVision follows Wanda and Vision living an idyllic suburban life after the events of Avengers: Endgame. Their picture-perfect life, which eerily resembles decades of TV sitcoms, is soon disrupted when they realize that not all is what it seems."
        },
        {
            id: "falcon-winter-soldier", title: "The Falcon and the Winter Soldier", date: "2021-03-19",
            image: "falcon-and-winter-soldier.webp", trailer: "IWBsDaFWyTE",
            description: "Following the events of Avengers: Endgame, Sam Wilson/Falcon and Bucky Barnes/Winter Soldier team up in a global adventure that tests their abilities, and their patience."
        },
        {
            id: "loki", title: "Loki", date: "2021-06-09",
            image: "loki.webp", trailer: "nW948Va-l10",
            description: "Loki follows the mischievous villain after he escapes the clutches of the Avengers and is caught by the Time Variance Authority, which sends him on a mission to catch a different antagonist who has been troubling the timelines."
        },
        {
            id: "hawkeye", title: "Hawkeye", date: "2021-11-24",
            image: "hawkeye.webp", trailer: "5VYb3B1ETlk",
            description: "Former Avenger Clint Barton has a seemingly simple mission: get back to his family for Christmas. Possible? Maybe with the help of Kate Bishop, a 22-year-old archer with dreams of becoming a Super Hero. The two are forced to work together when a presence from Barton's past threatens to derail far more than the festive spirit."
        },
        {
            id: "ms-marvel", title: "Ms. Marvel", date: "2022-06-08",
            image: "ms-marvel.webp", trailer: "m9EX0f6V11Y",
            description: "Kamala Khan is a Muslim American teenager growing up in Jersey City. An avid gamer and a voracious fan-fiction scribe, Kamala is a Super Hero mega fan with an oversized imagination, particularly when it comes to Captain Marvel. Yet Kamala feels like she doesn't fit in at school and sometimes even at home, until she gets super powers like the heroes she's always looked up to."
        },
        {
            id: "moon-knight", title: "Moon Knight", date: "2022-03-30",
            image: "moon-knight.webp", trailer: "x7Krla_UxRg",
            description: "Steven Grant, a mild-mannered gift-shop employee, is plagued with blackouts and memories of another life. Steven discovers he has dissociative identity disorder and shares a body with mercenary Marc Spector. As their enemies converge upon them, they must navigate their complex identities while thrust into a deadly mystery among the powerful gods of Egypt."
        },
        {
            id: "she-hulk", title: "She-Hulk: Attorney at Law", date: "2022-08-18",
            image: "she-hulk.webp", trailer: "u7JsKhI2An0",
            description: "Jennifer Walters navigates the complicated life of a single, 30-something attorney who also happens to be a green 6-foot-7-inch superpowered hulk."
        },
        {
            id: "secret-invasion", title: "Secret Invasion", date: "2023-06-21",
            trailer: "qZVTkn2NjS0",
            description: "Nick Fury returns to Earth to stop a faction of shape-shifting Skrulls who have infiltrated humanity."
        },
        {
            id: "echo", title: "Echo", date: "2024-01-09",
            trailer: "AFUKnherhuw",
            description: "Pursued by Wilson Fisk's criminal empire, Maya Lopez returns to her hometown and confronts her family and her Choctaw heritage."
        },
        {
            id: "agatha-all-along", title: "Agatha All Along", date: "2024-09-18",
            trailer: "R9pXbNz6Vbw",
            description: "Stripped of her powers, Agatha Harkness gathers a coven to take on the trials of the Witches' Road."
        },
        {
            id: "daredevil-born-again", title: "Daredevil: Born Again", date: "2025-03-04",
            trailer: "7xALolZzhSM",
            description: "Lawyer Matt Murdock and former crime boss Wilson Fisk, now pursuing politics, find themselves on a collision course. A second season followed in 2026."
        },
        {
            id: "ironheart", title: "Ironheart", date: "2025-06-24",
            trailer: "WpW36ldAqnM",
            description: "Young inventor Riri Williams returns to Chicago, where her drive to build a suit of armor pulls her into a world where technology meets magic."
        },
        {
            id: "wonder-man", title: "Wonder Man", date: "2026-01-27",
            trailer: "lgoxHC7WF9w",
            description: "Struggling actor Simon Williams chases the lead role in a remake of the superhero film Wonder Man."
        },
        {
            id: "visionquest", title: "VisionQuest", date: "2026-10-13",
            trailer: "sXKnmgmbkoE",
            description: "The rebuilt white Vision sets out to make sense of his memories and who he is now."
        },
        {
            id: "agents-of-shield", title: "Agents of S.H.I.E.L.D.", date: "2013-09-24",
            network: "ABC", trailer: "T3T-evQZiQo",
            description: "Agent Phil Coulson leads a small team that investigates strange and superhuman cases."
        },
        {
            id: "agent-carter", title: "Agent Carter", date: "2015-01-06",
            network: "ABC", trailer: "5XkkRVeyVnw",
            description: "In 1946, Peggy Carter takes on secret missions for Howard Stark while working as a government agent."
        },
        {
            id: "daredevil", title: "Daredevil", date: "2015-04-10",
            network: "Netflix", trailer: "jAy6NJ_D5vU",
            description: "Blind lawyer Matt Murdock fights crime in Hell's Kitchen by night as Wilson Fisk rises to power."
        },
        {
            id: "jessica-jones", title: "Jessica Jones", date: "2015-11-20",
            network: "Netflix", trailer: "nWHUjuJ8zxE",
            description: "A private investigator with super strength confronts the man who once controlled her mind."
        },
        {
            id: "luke-cage", title: "Luke Cage", date: "2016-09-30",
            network: "Netflix", trailer: "ORa4hPhGrpo",
            description: "A man with unbreakable skin is drawn into the fight to protect Harlem."
        },
        {
            id: "iron-fist", title: "Iron Fist", date: "2017-03-17",
            network: "Netflix", trailer: "f9OKL5no-S0",
            description: "Danny Rand returns to New York after years away, trained in martial arts and the power of the Iron Fist."
        },
        {
            id: "the-defenders", title: "The Defenders", date: "2017-08-18",
            network: "Netflix", trailer: "jYvHxEEgrPA",
            description: "Daredevil, Jessica Jones, Luke Cage and Iron Fist join forces against the Hand."
        },
        {
            id: "inhumans", title: "Inhumans", date: "2017-09-29",
            network: "ABC", trailer: "1sYF1SXcWqQ",
            description: "The royal family of the Inhumans escapes a military coup and ends up in Hawaii."
        },
        {
            id: "the-punisher", title: "The Punisher", date: "2017-11-17",
            network: "Netflix", trailer: "s4QV6OZdmWY",
            description: "Frank Castle uncovers a conspiracy tied to the murder of his family."
        },
        {
            id: "runaways", title: "Runaways", date: "2017-11-21",
            network: "Hulu", trailer: "jwgUGF_pqMk",
            description: "Six teenagers discover their parents belong to a criminal group and unite against them."
        },
        {
            id: "cloak-and-dagger", title: "Cloak & Dagger", date: "2018-06-07",
            network: "Freeform", trailer: "uXjeo8ORDXo",
            description: "Two teenagers in New Orleans with linked powers find they are stronger together."
        },
        {
            id: "what-if", title: "What If...?", date: "2021-08-11",
            network: "Disney+", kind: "Animated series", trailer: "x9D0uUKJ5KI",
            description: "The Watcher explores how familiar events could have gone differently across the multiverse."
        },
        {
            id: "i-am-groot", title: "I Am Groot", date: "2022-08-10",
            network: "Disney+", kind: "Animated shorts", trailer: "D7eFpRf4tac",
            description: "A series of shorts following Baby Groot's adventures."
        },
        {
            id: "werewolf-by-night", title: "Werewolf by Night", date: "2022-10-07",
            network: "Disney+", kind: "Special", trailer: "bLEFqhS5WmI",
            description: "Monster hunters gather for a deadly competition on a dark night."
        },
        {
            id: "holiday-special", title: "The Guardians of the Galaxy Holiday Special", date: "2022-11-25",
            network: "Disney+", kind: "Special", trailer: "OYhFFQl4fLs",
            description: "Mantis and Drax head to Earth to find Peter Quill the perfect holiday present."
        },
        {
            id: "eyes-of-wakanda", title: "Eyes of Wakanda", date: "2025-08-01",
            network: "Disney+", kind: "Animated series", trailer: "ODHh6oe4MlE",
            description: "Wakandan warriors travel through history to recover dangerous vibranium artifacts."
        },
        {
            id: "marvel-zombies", title: "Marvel Zombies", date: "2025-09-24",
            network: "Disney+", kind: "Animated series", trailer: "twHYF506-9Y",
            description: "A new generation of heroes fights to survive in a world overrun by zombies."
        },
        {
            id: "one-last-kill", title: "The Punisher: One Last Kill", date: "2026-05-12",
            network: "Disney+", kind: "Special", trailer: "oSeqs_xeqv4",
            description: "Frank Castle searches for meaning beyond revenge until a new fight pulls him back in."
        }
    ];

    // Which filter button a title belongs under.
    function groupOf(show) {
        if (show.kind) {
            return show.kind === "Special" ? "Specials" : "Animated";
        }
        return show.network ? "Network & Netflix" : "Disney+";
    }

    window.COLLECTIONS = window.COLLECTIONS || {};
    window.COLLECTIONS.series = {
        name: "series",
        doneLabel: "Watched",
        layout: "wide",
        searchHint: "Search series or characters",
        sorts: [
            { value: "newest", label: "Newest first" },
            { value: "oldest", label: "Oldest first" },
            { value: "title", label: "Title A–Z" }
        ],
        groups: ["Disney+", "Network & Netflix", "Animated", "Specials"],
        items: series.map(function (show) {
            const year = show.date.slice(0, 4);
            return Object.assign({}, show, {
                image: show.image
                    ? posters + show.image
                    : "https://i.ytimg.com/vi/" + show.trailer + "/hqdefault.jpg",
                subtitle: year + " · " + (show.network || "Disney+"),
                meta: show.kind || "Series",
                group: groupOf(show),
                // Marvel Studios' Disney+ titles belong to the Multiverse Saga.
                // The older network and Netflix shows are in neither saga.
                saga: !show.network || show.network === "Disney+" ? "Multiverse Saga" : ""
            });
        })
    };
})();
