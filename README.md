# Marvel Universe Fan Site

A fan-made guide to Marvel comics, series, movies and characters, built with plain HTML, CSS and JavaScript. No frameworks and no build step.

**Live site:** https://scythe-marvel-fansite.vercel.app/

![Home page](docs/screenshot.jpg)

## Features

- Responsive layout with a mobile menu
- Search, sorting and filters on the Comics, Series, Movies and Characters pages
- Details pop-up with previous and next navigation
- Character pop-ups that link to the movies and series they appear in
- Trailers for series and movies
- Favorites and a read/watched tracker with progress bars, saved in the visitor's browser
- Watch order timeline in release or story order, filtered by saga
- Doomsday Clock countdown that plays by itself on the Home page, with sound at once where the browser allows it, otherwise from the first click, tap or key press
- Avengers: Doomsday takeover from December 18, 2026 to January 1, 2027: site-wide theme, full-screen reveal that starts by itself with a scene from the official trailer, trailer and the cast featured first, led by Doctor Doom (preview: add `?preview=doomsday` to any page)
- Home: a character of the day, with "Show another"
- Characters: a "Which hero are you?" quiz banner, and in each pop-up an "Often seen with" row and a "Compare with" box that lists the titles two characters share
- Movie and series pop-ups list the characters in them, each linking to their profile
- Doom's emblem (`assets/images/brand/doom-emblem.webp`) is used on the Doomsday passport: its cover, pages and stamps
- Sanctum Sanctorum: a hidden page (not in the menu) for Doctor Strange fans, opened by typing the address of the Sanctum into any search box (hinted at in Doctor Strange's character pop-up). Three trials (a hard quiz, devotion shown by watched films and saved characters, and five runes hidden in pop-ups), then a library, relics, the Mirror Dimension and the Time Stone loop, which earns a Sorcerer Supreme page and three stamps in the passport. It has a green Doomsday variant
- Passport rank: 10 ranks from XP earned across the whole Fan Zone (watching, reading, rating, games, cameos, visits, stamps and the passport itself), a Service record page showing where the XP comes from, a rank-up ceremony and a gold cover edge for the top ranks
- Doomsday edition: while the takeover runs the passport becomes Doctor Doom's Latverian diplomatic pass (gunmetal cover with rivets, dark steel pages, Latverian ranks, a royal decree page and a limited "Doomsday Day-One" stamp that is kept for good, plus green share pictures)
- Fan Zone: a passport booklet (a cover that swings open, pages that turn, a data page, hand-stamped visa pages, a records page, twenty-four stamps that thump in when earned, and each page can be saved as a picture or all pages as a .zip, with a credit line; a share picture for Instagram Stories, X (Twitter) and square posts; the place of issue is the holder's own country), a tier list, "Who would win?", "Guess the hero" and a marathon builder with one-tap groups
- Star ratings in each comic, movie and series pop-up
- A Stan Lee cameo hidden on each of eight pages
- Watch order: the full story or release order with progress and a "Jump to it" button for the next title. (The marathon planner now lives in Fan Zone → Marathon: start date, days, any number of titles per day, calendar file.)
- Small touches: a celebration when you finish a whole list, loading shimmer, a pop-up entrance, press `/` to search and friendly empty states (all switched off for reduced motion)
- Custom 404 page
- Compressed WebP images and a video poster
- Keyboard-friendly controls and reduced-motion support

## Run it locally

```bash
python -m http.server 8000
```

Then open http://localhost:8000. Opening the files directly also works, except that YouTube trailers will not play (error 153).

After changing a file in `css/` or `js/`, raise the `?v=` number on its links in the HTML pages so browsers load the new copy.

## Publishing

The site is hosted on Vercel. Push to the `main` branch to publish it.

## Project structure

```
index.html, comics.html, series.html, movies.html, characters.html, watch-order.html,
fan-zone.html, credits.html, 404.html
css/
  style.css         shared styles
  doomsday.css      Doomsday takeover theme and reveal
js/
  core/
    main.js         menu, scroll effects, footer (every page)
    delight.js      notices and sparks for finished lists, "/" search shortcut
    extras.js       Stan Lee cameos (every page)
  vendor/
    html2canvas.min.js   turns the passport pages into the downloadable image (MIT license)
    store.js        saved favorites, progress and ratings
  pages/
    gallery.js      cards, search, filters, favorites, pop-up
    timeline.js     watch order page
    quiz.js         the "Which hero are you?" quiz
    daily.js        home page character of the day
    fanzone.js      the Fan Zone page
  data/             one data file per list, plus the story order
  doomsday/
    theme.js        switches the Doomsday theme on and off by date (every page)
    home.js         home page countdown, banner and reveal
assets/             images and video
docs/               README screenshot
```

## Add content

Add one entry to the matching file in `js/data/`. The comments at the top of each file list the fields.

## Credits

This is a non-commercial fan project, not affiliated with or endorsed by Marvel. See [credits.html](credits.html) for sources.
