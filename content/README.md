# Contributing Content Using Plain Text Templates

You do **not** need to know JSON, GeoJSON, or coding to add history layers, villages, 3D buildings, timeline events, historical itineraries, or personages (*Tokoh*) to **Nias Heritage Map**.

Just fill out a plain `.txt` template in Notepad, TextEdit, Google Docs, or any text editor — then run one command to convert and move your entries into the right files under `data/`.

---

## Quick Start (3 Steps)

### 1. Pick a Template
Copy any template from [`content/templates/`](./templates/) into [`content/submissions/`](./submissions/) and give it a descriptive name (e.g. `1865-denninger.txt` or `hiliamaetaniha.txt`):

| What you want to add | Template to copy | Target JSON / GeoJSON file(s) |
|---|---|---|
| **History Layer** | `01-history-layer.txt` | `data/layers.json` |
| **Village / Heritage Site** | `02-place-village.txt` | `data/places.geojson` |
| **3D Building / Structure** | `03-building.txt` | `data/buildings.geojson` |
| **Timeline Event** | `04-timeline-event.txt` | `data/timeline.json` |
| **Historical Itinerary** | `05-itinerary.txt` | `data/itineraries/<id>.json` + `data/itineraries/index.json` |
| **All-in-One Story Bundle** | `06-complete-story-bundle.txt` | Updates all matching files at once! |
| **Personage (Tokoh)** | `07-personage.txt` | `data/personages.json` |

Want to see a real completed example? Check out [`content/examples/1900-ewald-krumm-example.txt`](./examples/1900-ewald-krumm-example.txt).

### 2. Fill In the Text File
- Lines starting with `#` are instructions/comments — you can leave them or delete them.
- **Languages (`EN`, `ID`, `NIA`):** Fill in whichever languages you know. Blank languages automatically fall back in the app until translated.
- **Google Maps Coordinates work directly!** Just right-click on Google Maps, copy the two numbers (e.g. `0.6258, 97.7685`), and paste them after `Coordinates:`. The script automatically flips them into GeoJSON `[longitude, latitude]` order for Nias.
- **No GeoJSON polygons needed for buildings!** Just give one center point (`Coordinates:`) and an approximate `Size: 32 x 26` (in meters).
- **Friendly colors:** Use simple names (`ochre`, `crimson`, `dark-red`, `blue`, `teal`, `purple`, `brown`) or a hex code like `#B45309`.
- **Safe to edit & re-run:** If you fix a typo and run the converter again, it updates your existing entry by `ID` instead of creating duplicates.

### 3. Convert Into the App's JSON Files
From the project root folder (requires only Python 3, no extra packages):

```bash
# Preview changes first without touching data/
python3 scripts/convert_content.py import content/submissions/my-story.txt --dry-run

# Apply changes into data/*.json and data/*.geojson
python3 scripts/convert_content.py import content/submissions/my-story.txt

# Or import every .txt file inside content/submissions/ at once
python3 scripts/convert_content.py import content/submissions/
```

Then preview your changes locally:
```bash
python3 -m http.server 8080
```
Open **http://localhost:8080** and hard-refresh (`Ctrl+Shift+R`).

---

## Handy Extra Commands (for Maintainers & Translators)

### Validate All Data Files & Links
Checks JSON syntax, coordinate ranges, closed building polygons, and every cross-reference (`place_id`, `layers`, `timeline_id`, `itinerary_id`):
```bash
python3 scripts/convert_content.py validate
```

### Export Existing Content to Text (Great for Li Niha Translation!)
Want to translate or edit existing content without touching JSON? Export any part of `data/` into the same easy text format, edit it, and re-import it:

```bash
# Export everything into one editable text file
python3 scripts/convert_content.py export -o content/submissions/all-content.txt

# Export only places (e.g., to add Li Niha translations)
python3 scripts/convert_content.py export --only places -o content/submissions/places.txt

# Export a single itinerary
python3 scripts/convert_content.py export --only itinerary:1900-ewald-krumm -o content/submissions/krumm.txt

# Export all personages (Tokoh)
python3 scripts/convert_content.py export --only personages -o content/submissions/personages.txt
```

---

## Syntax Cheat Sheet

### Section Headers
A single `.txt` file can contain one section or many sections in any order:
- `[LAYER]` — History Layer
- `[PLACE]` — Village / Town / Heritage Site
- `[BUILDING]` — 3D Building / Structure
- `[TIMELINE]` — Top History Timeline Event (automatically sorted chronologically by year)
- `[ITINERARY]` — Historical Journey (shown inside the *Historical Itineraries* layer), followed by one or more `[STOP]` sections
- `[PERSONAGE]` — Historical leader, cultural figure, scientist, missionary, or notable figure (*Tokoh*)

### Sources Format
One source per line under `Sources:`, separated by `|`:
```text
Sources:
- wikipedia | Bawömataluo — Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Baw%C3%B6mataluo
- commons | Mission House Photo | https://commons.wikimedia.org/wiki/File:Ewald_Krumm%27s_Mission_House_in_Lahusa,_West_Nias.png
- hoho | Hoho — Oral Poetry | https://nia.wikipedia.org/wiki/Hoho
- wikibooks | Raw Primary Texts — Wikibuku Li Niha | https://nia.wikibooks.org/
- arsip | Arsip Ono Niha — Related Monograph | https://arsip.ononiha.org/
```
*(You can even omit the type — the converter automatically detects `wikipedia`, `commons`, `wikibooks`, and `arsip` from the URL!)*

### Wikimedia Commons Photos Format
Under `Photos:`, paste either `File:...` or a full Wikimedia Commons `File:` URL:
```text
Photos:
- File:Ewald Krumm's Mission House in Lahusa, West Nias.png
  Caption (EN): Ewald Krumm's mission house in Lahusa, c. 1900
  Caption (ID): Rumah misi Ewald Krumm di Lahusa, sekitar 1900
  Caption (NIA): Omo misi Ewald Krumm ba Lahusa, ambö töra 1900
```
Or short single-line style:
```text
Photos:
- File:Ewald Krumm's Mission House in Lahusa, West Nias.png | Ewald Krumm's mission house, c. 1900
```
