// To add a movie, add one entry to the list.
// Fields: id, title, date (US release, YYYY-MM-DD), phase, trailer (YouTube video ID), description.
// Movies dated in the future are labelled "Coming soon" automatically.

(function () {
    "use strict";

    const movies = [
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
        groups: ["Phase 4", "Phase 5", "Phase 6"],
        items: movies.map(function (movie) {
            const released = new Date(movie.date + "T00:00:00").toLocaleDateString("en-US", {
                year: "numeric", month: "short", day: "numeric"
            });
            return Object.assign({}, movie, {
                image: "https://i.ytimg.com/vi/" + movie.trailer + "/hqdefault.jpg",
                subtitle: released,
                group: "Phase " + movie.phase,
                meta: "Phase " + movie.phase
            });
        })
    };
})();
