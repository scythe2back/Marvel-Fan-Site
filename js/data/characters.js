// To add a character, add one row: [name, type, affiliation or role, description].
// Type must be "Hero", "Villain" or "Antihero".
// Picture: assets/images/characters/<name-in-lowercase-with-hyphens>.webp
// Initials are shown when there is no picture.
// latestFilm lists the most recent released MCU film each character appears in.

(function () {
    "use strict";

    const characters = [
        ["Spider-Man", "Hero", "Avengers", "Peter Parker gained spider powers and learned that with great power comes great responsibility."],
        ["Captain America", "Hero", "Avengers", "Steve Rogers, a super soldier of the Second World War who carries a shield."],
        ["Iron Man", "Hero", "Avengers", "Tony Stark, an inventor who fights in powered armor of his own design."],
        ["Thor", "Hero", "Avengers", "The Asgardian god of thunder, wielder of the hammer Mjolnir."],
        ["Hulk", "Hero", "Avengers", "Scientist Bruce Banner turns into a green giant whose strength grows with anger."],
        ["Ant-Man", "Hero", "Avengers", "A hero who can shrink to insect size and command ants."],
        ["Wasp", "Hero", "Avengers", "Janet van Dyne, a founding Avenger who shrinks, flies and fires energy stings."],
        ["Wolverine", "Hero", "X-Men", "A mutant with a rapid healing factor and claws bonded with adamantium."],
        ["Black Panther", "Hero", "Avengers", "T'Challa, king and protector of the nation of Wakanda."],
        ["Doctor Strange", "Hero", "Master of the mystic arts", "A former surgeon who defends reality against magical threats."],
        ["Daredevil", "Hero", "Hell's Kitchen", "Matt Murdock, a blind lawyer with heightened senses who protects his neighborhood."],
        ["Captain Marvel", "Hero", "Avengers", "Carol Danvers, a pilot who gained cosmic powers."],
        ["Blade", "Hero", "Vampire hunter", "A part-vampire warrior who hunts the creatures of the night."],
        ["Black Widow", "Hero", "Avengers", "Natasha Romanoff, a former spy and master of combat and espionage."],
        ["Hawkeye", "Hero", "Avengers", "Clint Barton, an archer whose aim rarely misses."],
        ["Doctor Doom", "Villain", "Latveria", "Victor Von Doom, ruler of Latveria, who combines science and sorcery."],
        ["Magneto", "Villain", "Mutants", "A mutant who controls magnetism and fights for mutantkind by any means."],
        ["Ultron", "Villain", "Artificial intelligence", "A robot created by Hank Pym that turned against humanity."],
        ["Thanos", "Villain", "Titan", "A warlord from Titan who sought the power of the Infinity Gems."],
        ["Loki", "Villain", "Asgard", "Thor's adopted brother, the god of mischief."],
        ["Green Goblin", "Villain", "Spider-Man foe", "Norman Osborn, a businessman turned glider-riding enemy of Spider-Man."],
        ["Kang the Conqueror", "Villain", "Time traveler", "A conqueror from the future who wages war across time."],
        ["Red Skull", "Villain", "Hydra", "Captain America's wartime nemesis."],
        ["Kingpin", "Villain", "Crime lord", "Wilson Fisk, who rules New York's underworld."],
        ["Doctor Octopus", "Villain", "Spider-Man foe", "Otto Octavius, a scientist with four powerful mechanical arms."],
        ["Carnage", "Villain", "Symbiote", "The violent symbiote bonded with killer Cletus Kasady."],
        ["Apocalypse", "Villain", "Mutants", "An ancient mutant who believes only the fittest should survive."],
        ["Dormammu", "Villain", "Dark Dimension", "A mystical ruler who is one of Doctor Strange's greatest enemies."],
        ["Mysterio", "Villain", "Spider-Man foe", "A special effects expert who fights with illusions."],
        ["Electro", "Villain", "Spider-Man foe", "Max Dillon, who can generate and control electricity."],
        ["Vulture", "Villain", "Spider-Man foe", "Adrian Toomes, an engineer who flies with mechanical wings."],
        ["Venom", "Antihero", "Symbiote", "An alien symbiote and its host, best known as Eddie Brock."],
        ["Namor", "Antihero", "Atlantis", "The Sub-Mariner, a proud ruler of the undersea kingdom of Atlantis."],
        ["Deadpool", "Antihero", "Mercenary", "A wisecracking mercenary with a healing factor who often talks to the audience."],
        ["Silver Sable", "Antihero", "Mercenary", "The leader of a skilled team of mercenaries from Symkaria."],
        ["Ghost Rider", "Antihero", "Spirit of Vengeance", "A flaming-skulled rider who punishes the guilty."],
        ["Punisher", "Antihero", "Vigilante", "Frank Castle, who wages a lethal war on crime after losing his family."],
        ["Black Cat", "Antihero", "Thief", "Felicia Hardy, a cat burglar with a complicated bond with Spider-Man."]
    ];

    const latestFilm = {
        "spider-man": "Spider-Man: Brand New Day",
        "captain-america": "Avengers: Endgame",
        "iron-man": "Avengers: Endgame",
        "thor": "Thor: Love and Thunder",
        "hulk": "Spider-Man: Brand New Day",
        "ant-man": "Ant-Man and the Wasp: Quantumania",
        "wasp": "Ant-Man and the Wasp: Quantumania",
        "wolverine": "Deadpool & Wolverine",
        "black-panther": "Avengers: Endgame",
        "doctor-strange": "Doctor Strange in the Multiverse of Madness",
        "daredevil": "Spider-Man: No Way Home",
        "captain-marvel": "The Marvels",
        "blade": "Deadpool & Wolverine",
        "black-widow": "Black Widow",
        "hawkeye": "Avengers: Endgame",
        "doctor-doom": "Avengers: Endgame (Encore re-release)",
        "ultron": "Avengers: Age of Ultron",
        "thanos": "Avengers: Endgame",
        "loki": "Avengers: Endgame",
        "green-goblin": "Spider-Man: No Way Home",
        "kang-the-conqueror": "Ant-Man and the Wasp: Quantumania",
        "red-skull": "Avengers: Infinity War",
        "doctor-octopus": "Spider-Man: No Way Home",
        "dormammu": "Doctor Strange",
        "mysterio": "Spider-Man: Far From Home",
        "electro": "Spider-Man: No Way Home",
        "vulture": "Spider-Man: Homecoming",
        "venom": "Spider-Man: No Way Home",
        "namor": "Black Panther: Wakanda Forever",
        "deadpool": "Deadpool & Wolverine",
        "punisher": "Spider-Man: Brand New Day"
    };

    window.COLLECTIONS = window.COLLECTIONS || {};
    window.COLLECTIONS.characters = {
        name: "characters",
        layout: "avatar",
        searchHint: "Search characters or teams",
        sorts: [
            { value: "default", label: "Featured order" },
            { value: "title", label: "Name A–Z" }
        ],
        groups: ["Hero", "Villain", "Antihero"],
        items: characters.map(function (row) {
            const id = row[0].toLowerCase().replace(/\s+/g, "-");
            return {
                id: id,
                image: "assets/images/characters/" + id + ".webp",
                title: row[0],
                group: row[1],
                subtitle: row[1],
                meta: row[2] + (latestFilm[id] ? " · Latest film: " + latestFilm[id] : ""),
                description: row[3]
            };
        })
    };
})();
