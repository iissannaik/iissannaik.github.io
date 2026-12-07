# Mornye Neo website

Source of `iissannaik.github.io`, the website for [Mornye Neo](https://github.com/iissannaik/Mornye-Neo).

Plain HTML, CSS and JavaScript. There is no framework, no bundler and no build step: the files in this folder are exactly what GitHub Pages deploys from the `master` branch.

## Pages

| File | Page |
|---|---|
| `index.html` | Home |
| `downloads.html` | Downloads (reads releases from GitHub) |
| `docs.html` | Extension API docs |
| `partners.html` | Partners and API credits |

Styles are in `assets/site.css` (all pages) and `assets/docs.css` (docs only). Scripts are `assets/site.js`, `assets/downloads.js` and `assets/docs.js`. `sw.js` serves `offline.html` when a navigation cannot reach the network.

## Run it locally

Any static file server works:

    python3 -m http.server 8000

Then open <http://localhost:8000>.

## Design

The site follows Material 3 Expressive with hand-written tokens, not a component library.

- Color: tonal-spot scheme generated from the Mornye Neo teal seed `#1E4E4F`
  with `material-color-utilities` (`SchemeTonalSpot`, light and dark). The roles
  are written into `:root` in `assets/site.css`.
- Type and icons: Google Sans Flex, Roboto Flex and Material Symbols Rounded from Google Fonts.
- Shape: the M3 corner scale as CSS variables and the M3 Expressive shapes.
  Shape license: `assets/licenses/material_new_shapes.txt`.
- Motion: spring-like `cubic-bezier` curves.
- Theme: follows the system setting, with a manual light and dark switch stored in `localStorage`.

## Release updates

`tools/releases.py .` fetches releases from `iissannaik/Mornye-Neo`, writes
`assets/releases.json` and updates the home page download block. It handles a
repository with no releases by showing "No releases yet".

`.github/workflows/sync-releases.yml` runs that tool:

- every 6 hours (fallback), and
- when the app repository publishes a release and sends a `repository_dispatch`
  event with type `release`.

The app repository keeps a `WEBSITE_TOKEN` secret with access to this repository
so it can send that dispatch. No release is published by this repository itself.

## Credits

Originally based on the [mornye.com](https://github.com/mornyeapp/Website) site by zarzet.
Mornye Neo is maintained by Issan Naik. Released under the [MIT License](LICENSE).

The Material 3 Expressive shapes come from `material_new_shapes`, under the
license in `assets/licenses/material_new_shapes.txt`.
