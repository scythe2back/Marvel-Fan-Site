// To add a comic, add one entry to the list. The order here is the ranking.
// Fields: id, title, date (YYYY), creators, image, link (optional), description.

(function () {
    "use strict";

    const covers = "assets/images/comics/";
    const reader = "https://readcomiconline.li/Comic/";

    function read(slug) {
        return { url: reader + slug, label: "Read online" };
    }

    function wiki(page) {
        return { url: "https://en.wikipedia.org/wiki/" + page, label: "Read about it" };
    }

    const comics = [
        {
            id: "days-of-future-past", title: "X-Men: Days of Future Past", date: "1981",
            creators: "Chris Claremont and John Byrne", image: "days-of-future-past.webp",
            link: read("X-Men-Days-of-Future-Past"),
            description: "Kitty Pryde's mind travels back from a grim future to stop an assassination that would doom mutantkind."
        },
        {
            id: "annihilation", title: "Annihilation", date: "2006",
            creators: "Keith Giffen and others", image: "annihilation.webp",
            link: read("Annihilation-Nova"),
            description: "A cosmic war breaks out as Annihilus leads an invasion from the Negative Zone, and Nova steps up to resist it."
        },
        {
            id: "galactus-trilogy", title: "Fantastic Four: The Galactus Trilogy", date: "1966",
            creators: "Stan Lee and Jack Kirby", image: "fantastic-four.webp",
            link: wiki("The_Galactus_Trilogy"),
            description: "The Fantastic Four face Galactus, the devourer of worlds, and his herald the Silver Surfer."
        },
        {
            id: "born-again", title: "Daredevil: Born Again", date: "1986",
            creators: "Frank Miller and David Mazzucchelli", image: "daredevil-born-again.webp",
            link: read("Daredevil-Born-Again"),
            description: "The Kingpin learns Daredevil's secret identity and sets out to destroy Matt Murdock's life."
        },
        {
            id: "secret-wars", title: "Marvel Super Heroes Secret Wars", date: "1984",
            creators: "Jim Shooter, Mike Zeck and Bob Layton", image: "secret-wars.webp",
            link: read("Secret-Wars-1985"),
            description: "The Beyonder transports heroes and villains to Battleworld and pits them against each other."
        },
        {
            id: "age-of-apocalypse", title: "X-Men: Age of Apocalypse", date: "1995",
            creators: "Scott Lobdell and others", image: "age-of-apocalypse.webp",
            link: read("Age-of-Apocalypse-2005"),
            description: "In an altered timeline where Charles Xavier died too soon, Apocalypse rules and Magneto leads the X-Men."
        },
        {
            id: "civil-war", title: "Civil War", date: "2006",
            creators: "Mark Millar and Steve McNiven", image: "civil-war.webp",
            link: read("Civil-War-2015"),
            description: "A superhero registration law splits the heroes into camps led by Iron Man and Captain America."
        },
        {
            id: "night-gwen-stacy-died", title: "The Night Gwen Stacy Died", date: "1973",
            creators: "Gerry Conway and Gil Kane", image: "amazing-spider-man.webp",
            link: wiki("The_Night_Gwen_Stacy_Died"),
            description: "In The Amazing Spider-Man, the battle with the Green Goblin costs Gwen Stacy her life, a turning point for the series."
        },
        {
            id: "dark-phoenix", title: "X-Men: The Dark Phoenix Saga", date: "1980",
            creators: "Chris Claremont and John Byrne", image: "dark-phoenix-saga.webp",
            link: read("X-Men-The-Dark-Phoenix-Saga"),
            description: "Jean Grey's immense Phoenix power is corrupted, forcing the X-Men to confront one of their own."
        },
        {
            id: "infinity-gauntlet", title: "The Infinity Gauntlet", date: "1991",
            creators: "Jim Starlin, George Pérez and Ron Lim", image: "infinity-gauntlet.webp",
            link: read("Infinity-Gauntlet-1991"),
            description: "Armed with all six Infinity Gems, Thanos wipes out half of all life in the universe."
        }
    ];

    window.COLLECTIONS = window.COLLECTIONS || {};
    window.COLLECTIONS.comics = {
        name: "comics",
        doneLabel: "Read",
        layout: "poster",
        searchHint: "Search by title, year or creator",
        sorts: [
            { value: "default", label: "Sort by rank" },
            { value: "oldest", label: "Oldest first" },
            { value: "newest", label: "Newest first" },
            { value: "title", label: "Title A–Z" }
        ],
        items: comics.map(function (comic, index) {
            return Object.assign({}, comic, {
                image: covers + comic.image,
                subtitle: "#" + (index + 1) + " · " + comic.date,
                meta: comic.creators
            });
        })
    };
})();
