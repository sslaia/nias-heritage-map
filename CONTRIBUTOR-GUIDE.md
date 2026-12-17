# Nias Heritage Map — Contributor Guide

> *Versi Bahasa Indonesia: [PANDUAN-BERKONTRIBUSI.md](./PANDUAN-BERKONTRIBUSI.md)*

Welcome! **Nias Heritage Map** is a community-driven historical map of **Tanö Niha** (Nias Island) built to restore authentic **Li Niha** place names (`ö`, `ŵ`, `'`), document villages (*banua*) and historical journeys, and place colonial or secondary accounts side-by-side with **Nias Wikipedia**, ***hoho*** oral poetry, **Nias Wikibooks**, **Wikimedia Commons**, and **Arsip Ono Niha**.

**You do not need any coding or JSON experience to contribute.** Everything can be written in plain text (`.txt`) using Notepad, TextEdit, Google Docs, Word (saved as plain text), or directly on GitHub.

---

## Table of Contents

1. [Ways You Can Contribute](#1-ways-you-can-contribute)
2. [How the Plain-Text Template System Works](#2-how-the-plain-text-template-system-works)
3. [Step-by-Step: Writing Your First Contribution](#3-step-by-step-writing-your-first-contribution)
4. [Templates & Field Guide](#4-templates--field-guide)
   - [History Layer (`[LAYER]`)](#41-history-layer-layer)
   - [Village or Heritage Site (`[PLACE]`)](#42-village-or-heritage-site-place)
   - [3D Building or Structure (`[BUILDING]`)](#43-3d-building-or-structure-building)
   - [History Timeline Event (`[TIMELINE]`)](#44-history-timeline-event-timeline)
   - [Historical Itinerary (`[ITINERARY]` + `[STOP]`)](#45-historical-itinerary-itinerary--stop)
   - [Personage / Tokoh (`[PERSONAGE]`)](#46-personage--tokoh-personage)
   - [All-in-One Story Bundle](#47-all-in-one-story-bundle)
5. [Writing Tips (Li Niha Spelling, Coordinates, Photos & Sources)](#5-writing-tips-li-niha-spelling-coordinates-photos--sources)
6. [Translating Existing Content into Li Niha (or ID / EN)](#6-translating-existing-content-into-li-niha-or-id--en)
7. [Converting & Previewing Locally (For Maintainers & Contributors with Python)](#7-converting--previewing-locally-for-maintainers--contributors-with-python)
8. [Troubleshooting & FAQ](#8-troubleshooting--faq)

---

## 1. Ways You Can Contribute

You can help grow the map in several ways — pick whichever fits you best:

- **Add historical places or villages (*banua*):** Correct spellings, pronunciations, coordinates, summaries, and critical notes.
- **Add 3D village structures:** Traditional *Omo Sebua*, *Omo Hada*, historical towers, mission stations, or monuments.
- **Create a Historical Itinerary:** Trace a documented journey across Nias stop-by-stop (displayed inside the *Historical Itineraries* item of **History Layers**).
- **Add a Personage (*Tokoh*):** Document historical leaders, cultural figures, scientists, missionaries, and notable names connected to Tanö Niha.
- **Add a new History Layer or Timeline Event:** Group sites around a theme/era or expand the top *Ofanöŵa Ginötö* timeline.
- **Link primary sources & archival photos:** Connect places to `nia.wikipedia.org`, `nia.wikibooks.org`, `arsip.ononiha.org`, *hoho* texts, and Wikimedia Commons photos.
- **Translate into Li Niha (`NIA`), Indonesian (`ID`), or English (`EN`):** Translate existing stories or UI labels.

> **Don't have Python or Git installed?** No problem! Just download or copy one of the `.txt` templates from [`content/templates/`](./content/templates/), fill it in with any text editor, and send it to a project maintainer (or open a GitHub Issue / Pull Request with your `.txt` file). A maintainer can run one command to convert and publish it.

---

## 2. How the Plain-Text Template System Works

Instead of editing technical JSON/GeoJSON files by hand, contributors write simple `Label: Value` text files. A single converter script (`scripts/convert_content.py`) reads your `.txt` file and automatically moves each section into the right file inside `data/`:

```text
Your plain-text file (.txt)                App data files (updated automatically)
───────────────────────────                ──────────────────────────────────────
[LAYER]        ──────────────────────────► data/layers.json
[PLACE]        ──────────────────────────► data/places.geojson
[BUILDING]     ──────────────────────────► data/buildings.geojson
[TIMELINE]     ──────────────────────────► data/timeline.json (auto-sorted by year)
[ITINERARY] + [STOP] ────────────────────► data/itineraries/<id>.json
                                         └─► data/itineraries/index.json
[PERSONAGE]    ──────────────────────────► data/personages.json
```

Key things the converter handles for you automatically:
- **Google Maps coordinates work directly** — no need to swap latitude and longitude!
- **No GeoJSON polygons needed for buildings** — just provide a center point and approximate size in meters.
- **Automatic itinerary wiring** — registers the journey in `index.json`, numbers the stops, draws the route line, and sets sensible 3D camera angles.
- **Safe updates (no duplicates)** — if you fix a typo in your `.txt` file and re-run the converter, it updates the existing entry by `ID`.

---

## 3. Step-by-Step: Writing Your First Contribution

1. **Choose a template** from [`content/templates/`](./content/templates/):
   - `01-history-layer.txt` — Add a History Layer
   - `02-place-village.txt` — Add a Village / Heritage Site
   - `03-building.txt` — Add a 3D Building / Structure
   - `04-timeline-event.txt` — Add a History Timeline Event
   - `05-itinerary.txt` — Add a Historical Itinerary with Stops
   - `06-complete-story-bundle.txt` — Add a complete story (Layer + Places + Buildings + Timeline + Itinerary + Personage) in **one single file**
   - `07-personage.txt` — Add a Personage / *Tokoh* (Historical Leader, Cultural Figure, Scientist, Missionary, or Notable Figure)
2. **Copy the template** into [`content/submissions/`](./content/submissions/) and rename it clearly (for example: `1865-denninger-gunungsitoli.txt` or `hiliamaetaniha.txt`).
3. **Fill in the fields** using any plain-text editor (Notepad, TextEdit, VS Code, etc.).
   - Lines starting with `#` are instructions/comments — you can leave them or delete them.
   - Leave optional fields blank if you don't have the information yet.
   - Write in whichever languages you know (`EN`, `ID`, or `NIA`) — blank languages automatically fall back in the app until translated.
4. **Submit or convert:**
   - **If you are submitting text only:** Share your `.txt` file with a maintainer or upload it to `content/submissions/` via GitHub.
   - **If you have Python 3 installed:** Run the converter script (see [Section 7](#7-converting--previewing-locally-for-maintainers--contributors-with-python)) and preview your work in the browser!

> **Want to see a real completed example?** Open [`content/examples/1900-ewald-krumm-example.txt`](./content/examples/1900-ewald-krumm-example.txt) to see the live 1900 Ewald Krumm journey written in this exact text format.

---

## 4. Templates & Field Guide

A single `.txt` file can hold **one** section or **many** sections (for example, 5 `[PLACE]` blocks in one file, or a `[PLACE]` + `[BUILDING]` + `[ITINERARY]` together).

### 4.1 History Layer (`[LAYER]`)
*Template: `content/templates/01-history-layer.txt` → updates `data/layers.json`*

```text
[LAYER]
ID: dutch-expeditions-1900s
Era: 1900 – 1914
Color: purple
Visible by Default: yes
Name (EN): Dutch Pacification & Local Resistance
Name (ID): Ekspedisi Belanda & Perlawanan Lokal
Name (NIA):
Description (EN): Military expeditions, fortified banua resistance, and forced relocation of hilltop villages during early 20th-century Dutch expansion.
Description (ID): Ekspedisi militer, perlawanan banua berbenteng, dan pemindahan paksa desa puncak bukit pada awal abad ke-20.
Description (NIA):
Sources:
- arsip | Arsip Ono Niha — Colonial Military Reports | https://arsip.ononiha.org/
```

| Field | Required? | Notes |
|---|---|---|
| `ID` | Optional | Lowercase slug with hyphens (auto-generated from Name if omitted). |
| `Era` | Recommended | Short time span displayed under the layer name (e.g. `1865 – 1940`). |
| `Color` | Optional | Color name (`ochre`, `crimson`, `blue`, `teal`, `purple`, `brown`) or hex code (`#6D28D9`). |
| `Visible by Default` | Optional | `yes` (checked on load) or `no` (hidden until user toggles on). Default: `yes`. |
| `Name (EN / ID / NIA)` | Yes (≥1 lang) | Layer title shown in the sidebar. |
| `Description (EN / ID / NIA)` | Yes (≥1 lang) | Short explanation of the layer. Can span multiple lines. |
| `Sources` | Optional | Layer-level archive links (see [Section 5.4](#54-linking-sources)). |

---

### 4.2 Village or Heritage Site (`[PLACE]`)
*Template: `content/templates/02-place-village.txt` → updates `data/places.geojson`*

```text
[PLACE]
ID: hiliamaetaniha
Name (Li Niha): Hiliamaetaniha
Pronunciation: hi-li-a-ma-e-ta-ni-ha
Alternative Names: Hiliamaetaniha (Official ID); Hili Amaetaniha
Type: village
Precision: exact
Coordinates: 0.6258, 97.7685
Layers: ancestral-megaliths, oral-tradition-hoho
Year: 1500
Timeline ID: 1500-megaliths
Nias Wikipedia Title: Hiliamaetaniha
Summary (EN): Historic hilltop banua in South Nias known for its stone-paved courtyard and traditional houses.
Summary (ID): Banua bersejarah di puncak bukit Nias Selatan yang dikenal dengan halaman batu dan rumah adatnya.
Summary (NIA):
Critical Note (EN): Note any common misspelling or colonial misinterpretation here.
Critical Note (ID): Jelaskan kesalahan ejaan atau salah tafsir dalam literatur kolonial di sini.
Critical Note (NIA):
Photos:
- File:Example_Photo.jpg
  Caption (EN): Historical photograph of the village
  Caption (ID): Foto bersejarah desa ini
  Caption (NIA):
Sources:
- wikipedia | Hiliamaetaniha — Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Hiliamaetaniha
- hoho | Original Hoho Text — Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Hoho
```

| Field | Required? | Notes |
|---|---|---|
| `ID` | Optional | Lowercase slug (auto-generated from `Name (Li Niha)` if omitted). |
| `Name (Li Niha)` | **Yes** | Authentic Li Niha spelling (`ö`, `ŵ`, `Ŵ`, `'`). |
| `Pronunciation` | Optional | Syllable or IPA pronunciation (e.g. `lɔ-lɔ-wa-ʔu`). |
| `Alternative Names` | Optional | Official Indonesian & colonial spellings, separated by **semicolons (`;`)** so names with commas like `Lahusa, Sirombu` stay intact. |
| `Type` | Optional | `village`, `town`, `historical_site`, `harbor`, `monument`. Default: `village`. |
| `Precision` | Optional | `exact` (verified), `historical_site` (former hilltop/site), or `approximate` (general area). |
| `Coordinates` | **Yes** | Paste directly from Google Maps (`0.6258, 97.7685`). |
| `Layers` | Recommended | Comma-separated Layer IDs (existing: `ancestral-megaliths`, `slave-trade-fortified`, `missionary-colonial`, `oral-tradition-hoho`). |
| `Year` / `Timeline ID` | Optional | Auto-centers the top History Timeline when the user clicks this place. |
| `Nias Wikipedia Title` | Optional | Exact page title or full `nia.wikipedia.org` URL to fetch live summary & thumbnail. |
| `Summary (EN / ID / NIA)` | **Yes** (≥1 lang) | Concise historical overview. Can span multiple lines. |
| `Critical Note (EN / ID / NIA)` | Optional | Shown in the highlighted **"Amending the Literature"** box. |
| `Photos` / `Sources` | Optional | See Sections [5.3](#53-adding-wikimedia-commons-photos) and [5.4](#54-linking-sources). |

---

### 4.3 3D Building or Structure (`[BUILDING]`)
*Template: `content/templates/03-building.txt` → updates `data/buildings.geojson`*

```text
[BUILDING]
ID: bldg-hiliamaetaniha-omo-sebua
Place ID: hiliamaetaniha
Name (Li Niha): Omo Sebua Hiliamaetaniha
Type: omo_sebua
Status: extant
Height: 20
Color: ochre
Coordinates: 0.6258, 97.7685
Size: 32 x 26
Description (EN): Traditional chief's house overlooking the stone courtyard. Footprint is illustrative pending GPS survey.
Description (ID): Rumah adat bangsawan yang menghadap halaman batu. Denah bersifat ilustratif menunggu survei GPS.
Description (NIA):
```

| Field | Required? | Notes |
|---|---|---|
| `ID` | Optional | Auto-generated as `bldg-<name>` if omitted. |
| `Place ID` | **Yes** | Must match a place `ID` (in `data/places.geojson` or in the same `.txt` file). |
| `Name (Li Niha)` | **Yes** | Label shown in 3D view and in the village detail drawer. |
| `Type` | Optional | `omo_sebua`, `omo_hada`, `tower`, `mission_station`, `church`, `fort`, `monument`. |
| `Status` | Optional | `extant` (standing — green badge) or `historical` (no longer standing — red badge). |
| `Height` | Optional | 3D extrusion height in meters (`10–15` for houses, `20–28` for *Omo Sebua* or towers). |
| `Color` | Optional | Color name (`ochre`, `crimson`, `dark-red`, `blue`, `teal`) or hex code. |
| `Coordinates` + `Size` | Easy option | One center point + `width x depth` in meters (e.g. `32 x 26`). Generates a valid 3D rectangle automatically! *(Or omit `Coordinates` to place an illustrative footprint at the parent Place's location.)* |
| `Footprint` | Advanced option | List of 3+ corner coordinates (one `- lat, lng` per line) if you traced the exact shape on geojson.io. |
| `Description (EN / ID / NIA)` | **Yes** (≥1 lang) | Mention whether the footprint is exact or illustrative. |

---

### 4.4 History Timeline Event (`[TIMELINE]`)
*Template: `content/templates/04-timeline-event.txt` → updates `data/timeline.json`*

```text
[TIMELINE]
ID: 1865-denninger-mission
Year: 1865
Year Label: 1865
Color: blue
Place ID: gunungsitoli
Title (EN): Early Mission Station in Gunungsitoli
Title (ID): Pos Misi Awal di Gunungsitoli
Title (NIA):
Wiki URL: https://nia.wikipedia.org/wiki/Ofan%C3%B6%C5%B5a_Gin%C3%B6t%C3%B6_Nono_Niha
```

- **Automatic chronological sorting:** You don't need to worry about order — the converter sorts `data/timeline.json` by `Year`.
- **BCE dates supported:** Write `Year: -12000` or `Year: 12000 BCE`, and set `Year Label: ~12,000 BCE`.
- **Map linking:** Set either `Place ID:` or `Itinerary ID:` so clicking the timeline card jumps straight to that village or journey on the map.
- **Language-specific links:** Use `Wiki URL:` for one shared link, or `Wiki URL (EN):`, `Wiki URL (ID):`, `Wiki URL (NIA):` for separate links per language.

---

### 4.5 Historical Itinerary (`[ITINERARY]` + `[STOP]`)
*Template: `content/templates/05-itinerary.txt` → creates `data/itineraries/<id>.json` and updates `data/itineraries/index.json`*

Write one `[ITINERARY]` header followed by as many `[STOP]` blocks as the journey has:

```text
[ITINERARY]
ID: 1865-denninger-gunungsitoli
Year: 1865
Timeline ID: 1865-denninger
Color: blue
Layers: missionary-colonial
Title (EN): 1865: Early Mission Arrival in Gunungsitoli
Title (ID): 1865: Kedatangan Misi Awal di Gunungsitoli
Title (NIA):
Summary (EN): Overview of the journey shown at the top of the itinerary player.
Summary (ID): Ringkasan perjalanan yang ditampilkan di bagian atas pemutar perjalanan.
Summary (NIA):
Route Note (EN): Route path is illustrative based on 19th-century accounts.
Route Note (ID): Jalur perjalanan bersifat ilustratif berdasarkan catatan abad ke-19.
Route Note (NIA):

[STOP]
Short Label: Gunungsitoli
Place ID: gunungsitoli
Date Label: 1865 · Arrival
Title (EN): Arrival at Gunungsitoli
Title (ID): Tiba di Gunungsitoli
Title (NIA):
Narrative (EN): What happened at this stop.
Narrative (ID): Apa yang terjadi di perhentian ini.
Narrative (NIA):
Critical Reading (EN): Compare missionary narratives with local Nias perspectives.
Critical Reading (ID): Bandingkan catatan misi dengan sudut pandang masyarakat Nias.
Critical Reading (NIA):
Sources:
- wikipedia | Kota Gunungsitoli — Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Kota_Gunungsitoli

[STOP]
Short Label: Ombölata
Coordinates: 1.2100, 97.6500
Date Label: 1865 · Inland Visit
Title (EN): Visit to Ombölata
Title (ID): Kunjungan ke Ombölata
Title (NIA):
Narrative (EN): Narrative for the second stop.
Narrative (ID): Narasi untuk perhentian kedua.
Narrative (NIA):
```

Smart defaults for itineraries:
- **`Subtitle`:** Auto-generated as `Stop 1 → Stop 2 → Stop 3` if left blank.
- **`Route`:** Auto-connects all stops in order unless you add a custom `Route:` list of intermediate coordinates.
- **Stop `Coordinates`:** Automatically inherited from `Place ID` if left blank!
- **Stop `Camera`:** Automatically framed in 3D (closer if `Building ID` is set). To fine-tune a stop's view, add `Camera: zoom=16.2, pitch=62, bearing=25`.

---

### 4.6 Personage / Tokoh (`[PERSONAGE]`)
*Template: `content/templates/07-personage.txt` → updates `data/personages.json`*

Entries added here appear in the **Personage** (*Tokoh*) tab on the left sidebar, filterable by category and cross-linked to places, itineraries, timeline events, photos, and primary sources:

```text
[PERSONAGE]
ID: w-l-steinhart
Name: W. L. Steinhart
Alternative Names: Willem Leonard Steinhart
Lifespan: 1898 – 1973
Category: scientist
Role (EN): Missionary-Scholar & Recorder of Li Niha Hoho
Role (ID): Peneliti & Perekam Hoho Li Niha
Role (NIA):
Places: gomo, bawomataluo
Itineraries:
Year: 1937
Nias Wikipedia Title:
Bio (EN): Recorded and published extensive Li Niha hoho oral poetry from South Nias and the Batu Islands.
Bio (ID): Merekam dan menerbitkan kumpulan puisi lisan hoho Li Niha dari Nias Selatan dan Kepulauan Batu.
Bio (NIA):
Critical Note (EN): Provides primary Li Niha oral literature for comparing against colonial accounts.
Critical Note (ID): Menyediakan sastra lisan primer Li Niha untuk dibandingkan dengan catatan kolonial.
Critical Note (NIA):
Sources:
- hoho | Hoho — Oral Poetry on Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Hoho
- arsip | Arsip Ono Niha — Steinhart Hoho Collections | https://arsip.ononiha.org/
```

Standard `Category` values: `historical-leader`, `cultural-figure`, `scientist`, `missionary`, `notable`.

---

### 4.7 All-in-One Story Bundle
*Template: `content/templates/06-complete-story-bundle.txt`*

When researching a historical event or journey, it is often easiest to write **everything in a single text file**: a new `[LAYER]` (if needed), the `[PLACE]` entries, any `[BUILDING]` entries, a `[TIMELINE]` event, the `[ITINERARY]` with its `[STOP]`s, and related `[PERSONAGE]` profiles. The converter processes them in dependency order (`LAYER` → `PLACE` → `BUILDING` → `TIMELINE` → `ITINERARY` → `PERSONAGE`), so buildings, stops, and personages can reference new places and itineraries defined right above them in the same file!

---

## 5. Writing Tips (Li Niha Spelling, Coordinates, Photos & Sources)

### 5.1 Authentic Li Niha Orthography
- Always use proper Li Niha characters in `Name (Li Niha)` and `NIA` fields:
  - **`ö` / `Ö`** (e.g., `Lölöwa'u`, `Bawömataluo`, `Börönadu`, `Tanö Niha`)
  - **`ŵ` / `Ŵ`** (e.g., `Siŵahumola`, `Ofanöŵa`)
  - **Glottal stop `'`** (e.g., `Lölöwa'u`, `Ni'amoni'ö`)
- Include official Indonesian government spellings and older Dutch/German colonial spellings inside `Alternative Names:` (separated by `;`) so anyone searching those spellings still finds the authentic Li Niha entry.

### 5.2 Getting Coordinates Easily
1. Open [Google Maps](https://maps.google.com) or [OpenStreetMap](https://www.openstreetmap.org) and zoom to the village or site on Nias.
2. **Right-click** the location and click the coordinates (e.g. `0.918591, 97.514732`) to copy them.
3. Paste them directly after `Coordinates:`.
   - You do **not** need to flip the numbers! Because Nias sits around latitude `0.5–1.5` and longitude `97.1–97.9`, the converter automatically recognizes Google Maps `(lat, lng)` vs. GeoJSON `(lng, lat)` and writes valid GeoJSON `[longitude, latitude]`.

### 5.3 Adding Wikimedia Commons Photos
Any `[PLACE]`, `[BUILDING]`, or `[STOP]` can include archival photos from Wikimedia Commons (the app fetches thumbnails, full-screen lightbox views, and license credits live).

Paste either `File:...` or the full Wikimedia Commons page URL under `Photos:`:

```text
Photos:
- File:Ewald Krumm's Mission House in Lahusa, West Nias.png
  Caption (EN): Ewald Krumm's mission house in Lahusa (Sirombu, West Nias), c. 1900
  Caption (ID): Rumah misi Ewald Krumm di Lahusa (Sirombu, Nias Barat), sekitar 1900
  Caption (NIA): Omo misi Ewald Krumm ba Lahusa (Sirombu, Nias Barat), ambö töra 1900
```

Or use the compact one-line format:
```text
Photos:
- File:Ewald Krumm's Mission House in Lahusa, West Nias.png | Ewald Krumm's mission house in Lahusa, c. 1900
```

### 5.4 Linking Sources
Under `Sources:`, add one item per line using `type | Label | URL`:

```text
Sources:
- wikipedia | Bawömataluo — Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Baw%C3%B6mataluo
- commons | Bawömataluo Photos — Wikimedia Commons | https://commons.wikimedia.org/wiki/Category:Baw%C3%B6mataluo
- hoho | Hoho — Oral Poetry on Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Hoho
- wikibooks | Raw Primary Texts — Wikibuku Li Niha | https://nia.wikibooks.org/
- arsip | Arsip Ono Niha — Architecture & Ethnography | https://arsip.ononiha.org/
```

| `type` | Badge Color | Best Used For |
|---|---|---|
| `wikipedia` | Blue | Articles on **Nias Wikipedia** (`nia.wikipedia.org`) |
| `commons` | Green | Photos or categories on **Wikimedia Commons** (shows a mini-thumbnail for `File:` URLs) |
| `hoho` | Teal | Original ***hoho*** oral poetry texts on Nias Wikipedia |
| `wikibooks` | Purple | Raw primary texts & transcripts on **Nias Wikibooks** (`nia.wikibooks.org`) |
| `arsip` | Ochre / Gold | Books, colonial reports, and articles on **Arsip Ono Niha** (`arsip.ononiha.org`) |

*(Tip: If you leave out the `type`, the script automatically guesses it from the URL!)*

---

## 6. Translating Existing Content into Li Niha (or ID / EN)

You can export existing app data into the exact same plain-text format, fill in the `NIA` (or `EN` / `ID`) lines, and re-import it — without ever touching JSON!

```bash
# Export all places so a translator can fill in Li Niha (NIA) fields
python3 scripts/convert_content.py export --only places -o content/submissions/translate-places.txt

# Export all history layers
python3 scripts/convert_content.py export --only layers -o content/submissions/translate-layers.txt

# Export a specific itinerary
python3 scripts/convert_content.py export --only itinerary:1900-ewald-krumm -o content/submissions/translate-krumm.txt

# Export all personages (Tokoh)
python3 scripts/convert_content.py export --only personages -o content/submissions/translate-personages.txt

# Export everything into one text file
python3 scripts/convert_content.py export --only all -o content/submissions/translate-all.txt
```

Once translated, re-import the file:
```bash
python3 scripts/convert_content.py import content/submissions/translate-places.txt
```

*(For translating interface buttons and menus — like "Search", "History Layers", "Close" — edit [`i18n/nia.json`](./i18n/nia.json); see [GUIDE.md Section 7](./GUIDE.md#7-translating-the-ui-into-li-niha-i18nniajson).)*

---

## 7. Converting & Previewing Locally (For Maintainers & Contributors with Python)

Requirements: **Python 3** only (no Node.js, no `npm`, no `pip install`).

### Step 1 — Dry-Run Check (Preview Without Modifying Files)
```bash
python3 scripts/convert_content.py import content/submissions/my-story.txt --dry-run
```
Review the printed list of additions, updates, and any warnings (such as typos in field names or unknown Layer/Place IDs).

### Step 2 — Convert & Move Into `data/`
```bash
# Import a single text file
python3 scripts/convert_content.py import content/submissions/my-story.txt

# Or import every .txt/.md file inside content/submissions/ at once
python3 scripts/convert_content.py import content/submissions/
```

### Step 3 — Validate the Entire Dataset
```bash
python3 scripts/convert_content.py validate
```
This checks JSON syntax, Nias coordinate bounds, closed building polygons, and every cross-reference between layers, places, buildings, timeline events, and itineraries.

### Step 4 — Preview in Your Browser
```bash
python3 -m http.server 8080
```
Open **http://localhost:8080** and hard-refresh (`Ctrl+Shift+R`) to verify your markers, 3D buildings, timeline events, photos, and itinerary playback.

### Step 5 — Commit & Publish
Commit both the readable `.txt` file in `content/submissions/` (optional, helpful for review history) and the updated JSON/GeoJSON files in `data/`, then push to `main` (or open a Pull Request). GitHub Pages automatically updates the live site.

---

## 8. Troubleshooting & FAQ

- **I accidentally ran the converter twice — will it create duplicates?**
  No! Every section is matched by its `ID`. Re-running updates the existing entry in place.

- **Can I write paragraphs that contain colons (`:`), quotes (`"`), or apostrophes (`'`)?**
  Yes! Unlike JSON, you never need to escape quotes or apostrophes (like `Lölöwa'u` or `"Sun Hill"`), and colons inside sentences are handled safely.

- **What if I only know Indonesian (or only English, or only Li Niha)?**
  Just fill in the language(s) you know and leave the others blank (e.g. `Summary (ID): ...`). The app automatically displays your text in all languages until another contributor adds translations.

- **Why did the validator warn `Place 'xyz' references unknown layer '...'`?**
  Check that the layer ID in `Layers:` matches an existing layer `ID` in [`data/layers.json`](./data/layers.json) (or define a new `[LAYER]` block in your `.txt` file).

- **My building didn't appear on the map — where is it?**
  3D buildings appear when zoomed in (`zoom >= 12`), and floating building labels appear at `zoom >= 14.3`. Click the village marker and press **Zoom 3D** on the building card in the right-hand drawer.

- **Want to edit JSON/GeoJSON directly instead?**
  See the technical reference in [GUIDE.md](./GUIDE.md).
