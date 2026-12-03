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
- Characters: a preview slides up when you hover a card, "Surprise me" opens someone at random, each pop-up lists who the character is often seen with, and a "Which hero are you?" quiz picks a match
- Movie and series pop-ups list the characters in them, each linking to their profile
- Interactive touches: reading-progress line, sparks and notices when saving favorites or finishing a list, cards that tilt and shine, loading shimmer, a pop-up entrance, press `/` to search and friendly empty states (all switched off for reduced motion)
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
credits.html, 404.html
css/
  style.css         shared styles
  doomsday.css      Doomsday takeover theme and reveal
js/
  core/
    main.js         menu, scroll effects, footer (every page)
    delight.js      reading progress, notices, sparks, card tilt, "/" search shortcut
    store.js        saved favorites and progress
  pages/
    gallery.js      cards, search, filters, favorites, pop-up
    timeline.js     watch order page
    quiz.js         the "Which hero are you?" quiz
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
