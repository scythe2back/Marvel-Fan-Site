// To add a series, add one entry to the list.
// Fields: id, title, date (premiere, YYYY-MM-DD), image (optional), trailer (YouTube video ID), description.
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
        }
    ];

    // Every year that has a series gets its own filter button.
    const years = Array.from(new Set(series.map(function (show) {
        return show.date.slice(0, 4);
    }))).sort();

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
        groups: years,
        items: series.map(function (show) {
            const year = show.date.slice(0, 4);
            return Object.assign({}, show, {
                image: show.image
                    ? posters + show.image
                    : "https://i.ytimg.com/vi/" + show.trailer + "/hqdefault.jpg",
                subtitle: year + " · Disney+",
                group: year
            });
        })
    };
})();
