# erd-dojo

A static web page for practising ER diagrams in crow's foot notation. Each level gives a schema and a set of business rules. You drag the tables onto a canvas and write the connections yourself in [D2](https://d2lang.com). The canvas draws them live, and **Check** grades every relationship.

Six levels, from a single one-to-many up to an airline schema with self-references and parallel relationships. Each level has exactly one correct set of markers.

## Run locally

No build step or dependencies. Open `site/index.html` in a browser, or serve it:

```sh
python3 -m http.server -d site 8000
```

## Deploy

`.github/workflows/deploy.yml` publishes the `site/` folder to GitHub Pages on every push to `main`. In the repository, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.

## Layout

- `site/levels.js`: level data (tables, rules, expected relationships), in English and Swedish
- `site/i18n.js`: UI and error text in English and Swedish
- `site/d2.js`: a small parser for D2 connection syntax
- `site/app.js`: the UI (drag and drop, canvas rendering, grading)
- `site/style.css`: styles, light and dark
