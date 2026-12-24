# Nina's Magic Printer

A web app for drawing, writing, puzzles, songs, poems, recipes and posable figures,
printed on a NETUM thermal printer.

## Files

| Path | What it is |
|---|---|
| `index.html` | **The app**, bundled into one file. This is what GitHub Pages and the Pi serve. |
| `pi/server.py` | Home print server for a Raspberry Pi (prints over USB). |
| `pi/install.sh` | One-line installer/updater for the Pi. |
| `source/` | The same app split into readable files. Edit these, then run `python3 build.py` in `source/` to rebuild `index.html`. |

Inside `source/`: `js/` has one file per tab plus `core.js` (shared helpers), `printer.js`
(Bluetooth and print server) and `figures.js` (posable dolls). `data/` holds the songs,
game rules and riddles. `style.css` holds all three looks (Galaxy, Enchanted, Cereal box).

## Ways to print

- **Bluetooth:** open the GitHub Pages address in Chrome (Android, Chromebook, computer) or in Bluefy (iPhone/iPad).
- **Home print server:** open `http://printer.local` (the Raspberry Pi) in any browser.

## Updating

1. Upload the new `index.html` (and anything changed in `source/` or `pi/`) to this repository.
2. On the Pi, re-run:

```
curl -fsSL https://YOURNAME.github.io/little-printer/pi/install.sh | sudo bash -s https://YOURNAME.github.io/little-printer
```
