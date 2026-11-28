// To add a movie, add one entry to the list.
// Fields: id, title, date (US release, YYYY-MM-DD), phase, trailer (YouTube video ID), description.
// Movies dated in the future are labelled "Coming soon" automatically.

(function () {
    "use strict";

    const movies = [
        { id: "iron-man", title: "Iron Man", date: "2008-05-02", phase: 1, trailer: "8ugaeA-nMTc",
            description: "Captured by terrorists, weapons maker Tony Stark builds a suit of armor to escape and becomes Iron Man." },
        { id: "incredible-hulk", title: "The Incredible Hulk", date: "2008-06-13", phase: 1, trailer: "dz6eBeW19Lg",
            description: "Bruce Banner searches for a cure while hunted by the military and faced with the monstrous Abomination." },
        { id: "iron-man-2", title: "Iron Man 2", date: "2010-05-07", phase: 1, trailer: "BoohRoVA9WQ",
            description: "With his identity public, Tony Stark faces government pressure, failing health and a vengeful Ivan Vanko." },
        { id: "thor", title: "Thor", date: "2011-05-06", phase: 1, trailer: "JOddp-nlNvQ",
            description: "Banished to Earth for his arrogance, Thor must prove himself worthy while Loki schemes in Asgard." },
        { id: "first-avenger", title: "Captain America: The First Avenger", date: "2011-07-22", phase: 1, trailer: "JerVrbLldXw",
            description: "During the Second World War, Steve Rogers becomes a super soldier and takes on the Red Skull and Hydra." },
        { id: "the-avengers", title: "The Avengers", date: "2012-05-04", phase: 1, trailer: "eOrNdBpGMv8",
            description: "Nick Fury brings Earth's mightiest heroes together to stop Loki and an alien invasion." },
        { id: "iron-man-3", title: "Iron Man 3", date: "2013-05-03", phase: 2, trailer: "f_h95mEd4TI",
            description: "After his world is torn apart, Tony Stark hunts the people behind the Mandarin attacks." },
        { id: "dark-world", title: "Thor: The Dark World", date: "2013-11-08", phase: 2, trailer: "npvJ9FTgZbM",
            description: "Thor turns to Loki for help when the Dark Elf Malekith threatens the Nine Realms." },
        { id: "winter-soldier", title: "Captain America: The Winter Soldier", date: "2014-04-04", phase: 2, trailer: "7SlILk2WMTI",
            description: "Steve Rogers uncovers a conspiracy inside S.H.I.E.L.D. and faces a deadly assassin from his past." },
        { id: "guardians", title: "Guardians of the Galaxy", date: "2014-08-01", phase: 2, trailer: "d96cjJhvlMA",
            description: "A band of misfits unites to keep a powerful orb away from Ronan the Accuser." },
        { id: "age-of-ultron", title: "Avengers: Age of Ultron", date: "2015-05-01", phase: 2, trailer: "tmeOjFno6Do",
            description: "The Avengers must stop Ultron, an artificial intelligence bent on wiping out humanity." },
        { id: "ant-man", title: "Ant-Man", date: "2015-07-17", phase: 2, trailer: "pWdKf3MneyI",
            description: "Thief Scott Lang takes up a shrinking suit and pulls off a heist to protect its secret." },
        { id: "civil-war", title: "Captain America: Civil War", date: "2016-05-06", phase: 3, trailer: "dKrVegVI0Us",
            description: "Government oversight splits the Avengers into sides led by Captain America and Iron Man." },
        { id: "doctor-strange", title: "Doctor Strange", date: "2016-11-04", phase: 3, trailer: "HSzx-zryEgM",
            description: "A surgeon with injured hands discovers the mystic arts and defends reality from dark forces." },
        { id: "guardians-2", title: "Guardians of the Galaxy Vol. 2", date: "2017-05-05", phase: 3, trailer: "wUn05hdkhjM",
            description: "The Guardians uncover the mystery of Peter Quill's parentage while keeping their new family together." },
        { id: "homecoming", title: "Spider-Man: Homecoming", date: "2017-07-07", phase: 3, trailer: "rk-dF1lIbIg",
            description: "Peter Parker balances high school with hero work as he goes after the Vulture." },
        { id: "ragnarok", title: "Thor: Ragnarok", date: "2017-11-03", phase: 3, trailer: "ue80QwXMRHg",
            description: "Stranded far from home, Thor races to save Asgard from Hela with help from the Hulk." },
        { id: "black-panther", title: "Black Panther", date: "2018-02-16", phase: 3, trailer: "xjDjIWPwcPU",
            description: "T'Challa returns to Wakanda as king and is challenged for the throne by Killmonger." },
        { id: "infinity-war", title: "Avengers: Infinity War", date: "2018-04-27", phase: 3, trailer: "6ZfuNTqbHE8",
            description: "The Avengers and their allies try to stop Thanos from gathering all the Infinity Stones." },
        { id: "ant-man-and-the-wasp", title: "Ant-Man and the Wasp", date: "2018-07-06", phase: 3, trailer: "UUkn-enk2RU",
            description: "Scott Lang teams up with Hope van Dyne on a mission to rescue Janet from the Quantum Realm." },
        { id: "captain-marvel", title: "Captain Marvel", date: "2019-03-08", phase: 3, trailer: "Z1BCujX3pw8",
            description: "In the 1990s, Carol Danvers uncovers her past as Earth is caught in an alien war." },
        { id: "endgame", title: "Avengers: Endgame", date: "2019-04-26", phase: 3, trailer: "TcMBFSGVi1c",
            description: "The surviving Avengers make a final stand to undo what Thanos did." },
        { id: "far-from-home", title: "Spider-Man: Far From Home", date: "2019-07-02", phase: 3, trailer: "Nt9L1jCKGnE",
            description: "Peter Parker's school trip to Europe is interrupted by elemental creatures and a new ally, Mysterio." },
        { id: "black-widow", title: "Black Widow", date: "2021-07-09", phase: 4, trailer: "ybji16u608U",
            description: "Natasha Romanoff confronts her past and the Red Room in a story set after Captain America: Civil War." },
        { id: "shang-chi", title: "Shang-Chi and the Legend of the Ten Rings", date: "2021-09-03", phase: 4, trailer: "8YjFbMbfXaQ",
            description: "Shang-Chi must face the past he left behind when he is drawn back to the Ten Rings organization." },
        { id: "eternals", title: "Eternals", date: "2021-11-05", phase: 4, trailer: "x_me3xsvDgk",
            description: "Immortal beings who have lived secretly on Earth for thousands of years reunite to face the Deviants." },
        { id: "no-way-home", title: "Spider-Man: No Way Home", date: "2021-12-17", phase: 4, trailer: "JfVOs4VSpmA",
            description: "With his identity revealed, Peter Parker asks Doctor Strange for help, and the spell opens the door to other universes." },
        { id: "multiverse-of-madness", title: "Doctor Strange in the Multiverse of Madness", date: "2022-05-06", phase: 4, trailer: "aWzlQ2N6qqg",
            description: "Doctor Strange travels across the multiverse to protect America Chavez from a powerful threat." },
        { id: "love-and-thunder", title: "Thor: Love and Thunder", date: "2022-07-08", phase: 4, trailer: "Go8nTmfrQd8",
            description: "Thor joins Valkyrie, Korg and Jane Foster, now the Mighty Thor, to stop Gorr the God Butcher." },
        { id: "wakanda-forever", title: "Black Panther: Wakanda Forever", date: "2022-11-11", phase: 4, trailer: "_Z3QKkl1WyM",
            description: "Wakanda mourns King T'Challa while facing Namor and the underwater nation of Talokan." },
        { id: "quantumania", title: "Ant-Man and the Wasp: Quantumania", date: "2023-02-17", phase: 5, trailer: "ZlNFpri-Y40",
            description: "Scott Lang and his family are pulled into the Quantum Realm, where they come up against Kang the Conqueror." },
        { id: "guardians-3", title: "Guardians of the Galaxy Vol. 3", date: "2023-05-05", phase: 5, trailer: "u3V5KDHRQvk",
            description: "Still reeling from the loss of Gamora, Peter Quill (Chris Pratt) must rally his team to defend the universe while protecting one of their own. The film concludes the Guardians of the Galaxy trilogy." },
        { id: "the-marvels", title: "The Marvels", date: "2023-11-10", phase: 5, trailer: "wS_qbDztgVY",
            description: "Carol Danvers, Kamala Khan and Monica Rambeau start swapping places and have to work as a team." },
        { id: "deadpool-wolverine", title: "Deadpool & Wolverine", date: "2024-07-26", phase: 5, trailer: "73_1biulkYk",
            description: "The Time Variance Authority pulls Deadpool into a new mission, and he recruits a reluctant Wolverine." },
        { id: "brave-new-world", title: "Captain America: Brave New World", date: "2025-02-14", phase: 5, trailer: "1pHDWnXmK7Y",
            description: "Sam Wilson, now Captain America, is caught in an international incident after meeting President Thaddeus Ross." },
        { id: "thunderbolts", title: "Thunderbolts*", date: "2025-05-02", phase: 5, trailer: "-sAOWhvheK8",
            description: "A group of antiheroes, including Yelena Belova and Bucky Barnes, is caught in a trap and forced to work together." },
        { id: "first-steps", title: "The Fantastic Four: First Steps", date: "2025-07-25", phase: 6, trailer: "pAsmrKyMqaA",
            description: "Marvel's First Family defends a retro-futuristic Earth from Galactus and his herald, the Silver Surfer." },
        { id: "brand-new-day", title: "Spider-Man: Brand New Day", date: "2026-07-31", phase: 6, trailer: "62bIsvRcPv0",
            description: "Peter Parker begins a new chapter in a world that no longer remembers who he is." },
        { id: "doomsday", title: "Avengers: Doomsday", date: "2026-12-18", phase: 6, trailer: "Wb8Tq_HD4E8",
            description: "The Avengers and heroes from across the multiverse come together against Doctor Doom." }
    ];

    window.COLLECTIONS = window.COLLECTIONS || {};
    window.COLLECTIONS.movies = {
        name: "movies",
        doneLabel: "Watched",
        layout: "wide",
        searchHint: "Search movies or characters",
        sorts: [
            { value: "newest", label: "Newest first" },
            { value: "oldest", label: "Oldest first" },
            { value: "title", label: "Title A–Z" }
        ],
        groups: ["Infinity Saga", "Multiverse Saga", "Phase 1", "Phase 2", "Phase 3", "Phase 4", "Phase 5", "Phase 6"],
        items: movies.map(function (movie) {
            const released = new Date(movie.date + "T00:00:00").toLocaleDateString("en-US", {
                year: "numeric", month: "short", day: "numeric"
            });
            // Phases 1-3 form the Infinity Saga; Phase 4 onward, the Multiverse Saga.
            const saga = movie.phase <= 3 ? "Infinity Saga" : "Multiverse Saga";
            const phase = "Phase " + movie.phase;
            return Object.assign({}, movie, {
                image: "https://i.ytimg.com/vi/" + movie.trailer + "/hqdefault.jpg",
                subtitle: released,
                saga: saga,
                tags: [saga, phase], // Filter buttons that include this movie.
                meta: saga + " · " + phase
            });
        })
    };
})();
