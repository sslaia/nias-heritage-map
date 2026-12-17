# Nias Heritage Map — Content & Data Contributor Guide

> **Prefer plain text over JSON?** You don't have to edit JSON by hand! See **[content/README.md](./content/README.md)** and the ready-to-fill templates in [`content/templates/`](./content/templates/), then run `python3 scripts/convert_content.py import <your-file.txt>` to automatically convert and update all JSON/GeoJSON files below.

This guide explains how to expand **Nias Heritage Map** without writing any JavaScript or CSS. Every history layer, village, building, historical itinerary, source link, and UI translation lives in plain text **JSON / GeoJSON** files inside `data/` and `i18n/`.

---

## 1. How the Data Files Connect

```text
data/
├── layers.json                ← Defines History Layers (including the Historical Itineraries layer)
├── places.geojson             ← Villages & sites (linked to layers via "layers": ["..."])
├── buildings.geojson          ← 3D village structures (linked to a place via "place_id")
├── timeline.json              ← Top collapsible History Timeline linked to Nias Wikipedia
├── personages.json            ← Personage (Tokoh) directory & categories (links to places & itineraries)
└── itineraries/
    ├── index.json             ← Registry listing every itinerary shown inside the Historical Itineraries layer
    └── 1900-ewald-krumm.json  ← One file per historical journey (links to "place_id" & "layers")

i18n/
├── en.json                    ← English UI labels
├── id.json                    ← Indonesian UI labels
└── nia.json                   ← Li Niha UI labels (currently Indonesian placeholders)
```

### Golden Rule of GeoJSON Coordinates: `[longitude, latitude]`
> **Important:** GeoJSON always puts **longitude first, latitude second** — the *reverse* of Google Maps!
>
> For **Tanö Niha (Nias Island)**:
> - **Longitude** is roughly `97.1` to `97.9` (always starts with `97.`)
> - **Latitude** is roughly `0.5` to `1.5` (starts with `0.` in South/Central Nias, `1.` in North Nias)
>
> Example for **Lölöwa'u**: `[97.5830, 0.8995]` ✅ (not `[0.8995, 97.5830]` ❌).

### Easy Ways to Get Coordinates, Polygons & Routes
- **Single point (village / site):** Right-click a spot on OpenStreetMap or Google Maps, copy the numbers, and flip them to `[97.xxxx, 0.xxxx]`.
- **Building footprints (`Polygon`) & itinerary routes (`LineString`):** Open [geojson.io](https://geojson.io), zoom to Nias, draw a polygon or line with the toolbar, and copy the `"coordinates"` array directly from the right-hand panel — it is already in `[longitude, latitude]` order.

---

## 2. How to Add a History Layer (`data/layers.json`)

History layers are the backbone of Nias Heritage Map and can grow indefinitely. Each layer appears in the **History Layers** sidebar tab with its own toggle, color dot, era label, description, and expandable archive links.

> **Special Itineraries Layer:** `historical-itineraries` in `data/layers.json` carries `"kind": "itineraries"`. When toggled on, it displays every journey registered in `data/itineraries/index.json` right inside the layer card; clicking **Explore Journey** opens the interactive stop-by-stop player inside the **History Layers** tab.

Open `data/layers.json` and append a new object inside the `"layers": [ ... ]` array:

```json
{
  "id": "dutch-expeditions-1900s",
  "color": "#6D28D9",
  "era": "1900 – 1914",
  "defaultVisible": true,
  "name": {
    "en": "Dutch Pacification & Local Resistance",
    "id": "Ekspedisi Belanda & Perlawanan Lokal",
    "nia": "Ekspedisi Belanda & Perlawanan Lokal"
  },
  "description": {
    "en": "Military expeditions, fortified banua resistance, and forced relocation of hilltop villages during early 20th-century Dutch expansion.",
    "id": "Ekspedisi militer, perlawanan banua berbenteng, dan pemindahan paksa desa puncak bukit pada awal abad ke-20.",
    "nia": "Ekspedisi militer, perlawanan banua berbenteng, dan pemindahan paksa desa puncak bukit pada awal abad ke-20."
  },
  "sources": [
    {
      "type": "arsip",
      "label": "Arsip Ono Niha — Colonial Military & Administrative Reports",
      "url": "https://arsip.ononiha.org/"
    },
    {
      "type": "wikipedia",
      "label": "Tanö Niha — Wikipedia Li Niha",
      "url": "https://nia.wikipedia.org/wiki/Tan%C3%B6_Niha"
    }
  ]
}
```

### Field Reference
| Field | Required | Notes |
|---|---|---|
| `id` | Yes | Unique lowercase slug (no spaces), e.g., `"megalithic-gomo"`. Used inside `places.geojson` and itineraries. |
| `kind` | No | Leave omitted for normal place layers; set `"itineraries"` on the built-in Historical Itineraries layer (`historical-itineraries`). |
| `color` | Yes | Hex color code (e.g., `"#B45309"`, `"#991B1B"`, `"#1D4ED8"`, `"#0F766E"`, `"#6D28D9"`). Places inherit the color of their first active layer. |
| `era` | Yes | Short time range displayed under the layer title (e.g., `"1865 – 1940"`). |
| `defaultVisible` | No | `true` (checked on load) or `false` (unchecked until toggled on — useful once you have many layers!). |
| `name` / `description` | Yes | Localized objects with `"en"`, `"id"`, and `"nia"` keys. |
| `sources` | No | Layer-level links to Nias Wikipedia, Arsip Ono Niha, *hoho*, and Nias Wikibooks (see Section 6). |

---

## 3. How to Add a Place / Village (`data/places.geojson`)

Each village or heritage site is a GeoJSON `Feature` inside `"features": [ ... ]` in `data/places.geojson`.

### Copy-Paste Template
```json
{
  "type": "Feature",
  "id": "hiliamaetaniha",
  "geometry": {
    "type": "Point",
    "coordinates": [97.7685, 0.6258]
  },
  "properties": {
    "id": "hiliamaetaniha",
    "name_nia": "Hiliamaetaniha",
    "pronunciation": "hi-li-a-ma-e-ta-ni-ha",
    "alt_names": ["Hiliamaetaniha (Official ID)", "Hili Amaetaniha"],
    "place_type": "village",
    "precision": "exact",
    "layers": ["ancestral-megaliths", "oral-tradition-hoho"],
    "nia_wiki_title": "Hiliamaetaniha",
    "summary": {
      "en": "Historic hilltop banua in South Nias known for its stone-paved courtyard and traditional houses.",
      "id": "Banua bersejarah di puncak bukit Nias Selatan yang dikenal dengan halaman batu dan rumah adatnya.",
      "nia": "Banua bersejarah di puncak bukit Nias Selatan yang dikenal dengan halaman batu dan rumah adatnya."
    },
    "critical_note": {
      "en": "Explain any common misspelling, mispronunciation, or colonial misinterpretation found in literature, and direct readers to Nias primary texts below.",
      "id": "Jelaskan kesalahan ejaan, pelafalan, atau salah tafsir dalam literatur kolonial, dan arahkan pembaca ke sumber primer Nias di bawah.",
      "nia": "Jelaskan kesalahan ejaan, pelafalan, atau salah tafsir dalam literatur kolonial, dan arahkan pembaca ke sumber primer Nias di bawah."
    },
    "sources": [
      {
        "type": "wikipedia",
        "label": "Hiliamaetaniha — Wikipedia Li Niha",
        "url": "https://nia.wikipedia.org/wiki/Hiliamaetaniha"
      },
      {
        "type": "hoho",
        "label": "Original Hoho Text — Wikipedia Li Niha",
        "url": "https://nia.wikipedia.org/wiki/Hoho"
      },
      {
        "type": "wikibooks",
        "label": "Raw Primary Text — Wikibuku Li Niha",
        "url": "https://nia.wikibooks.org/"
      },
      {
        "type": "arsip",
        "label": "Arsip Ono Niha — Related Monograph / Article",
        "url": "https://arsip.ononiha.org/"
      }
    ]
  }
}
```

### Key Field Tips
- **`id`**: Must match on both the outer Feature (`"id"`) and inside `"properties"`. Keep lowercase with no spaces.
- **`name_nia`**: Always use proper Li Niha orthography (`ö`, `ŵ`, `Ŵ`, `'`). The search bar automatically matches queries without diacritics (`Lolowau` finds `Lölöwa'u`, `Siwahumola` finds `Siŵahumola`).
- **`alt_names`**: Include official Indonesian government spellings and older colonial German/Dutch spellings so researchers searching those variants find the canonical Li Niha entry.
- **`precision`**: Controls the top badge in the detail drawer:
  - `"exact"` — Verified village/site coordinates
  - `"historical_site"` — Historic location (e.g., an older hilltop *banua* or vanished tower)
  - `"approximate"` — General area / subdistrict center pending local GPS survey
- **`layers`**: Array of one or more layer `id`s from `data/layers.json`. A place appears on the map whenever at least one of its layers is toggled on.
- **`nia_wiki_title`**: The exact page title on `nia.wikipedia.org` (for example, `"Bawömataluo"` or `"Kecamatan Lölöwa'u"`). The map automatically fetches the live summary and thumbnail from Nias Wikipedia when clicked! Leave as `""` if no article exists yet.
- **`critical_note`**: Appears in the highlighted **"Amending the Literature"** box — ideal for contrasting colonial/missionary framing with Nias *hoho* and primary texts.

---

## 4. How to Add Main Buildings / 3D Village Structures (`data/buildings.geojson`)

Buildings appear as **3D extrusions** on the map when zoomed in (`zoom >= 12`), with floating labels at `zoom >= 14.3`, and are listed under their village in the right detail drawer with a **Zoom 3D** button.

Add a new `Polygon` feature to `"features": [ ... ]` in `data/buildings.geojson`:

```json
{
  "type": "Feature",
  "id": "bldg-example-omo-hada",
  "geometry": {
    "type": "Polygon",
    "coordinates": [[
      [97.77015, 0.61452],
      [97.77055, 0.61452],
      [97.77055, 0.61420],
      [97.77015, 0.61420],
      [97.77015, 0.61452]
    ]]
  },
  "properties": {
    "id": "bldg-example-omo-hada",
    "place_id": "bawomataluo",
    "name_nia": "Omo Sebua Bawömataluo",
    "building_type": "omo_sebua",
    "status": "extant",
    "height": 22,
    "base_height": 0,
    "color": "#B45309",
    "description": {
      "en": "Short description of the building and whether the footprint is exact or illustrative.",
      "id": "Deskripsi singkat bangunan dan catatan apakah denahnya pasti atau ilustratif.",
      "nia": "Deskripsi singkat bangunan dan catatan apakah denahnya pasti atau ilustratif."
    }
  }
}
```

### Building Tips
- **Closed polygon:** Notice the **last coordinate repeats the first coordinate** to close the shape.
- **`place_id`**: Must match a place `id` in `data/places.geojson` so clicking the 3D building opens that village's detail drawer (and lists the building inside it).
- **`status`**: `"extant"` (green *Standing* badge) or `"historical"` (crimson *Historical / No Longer Standing* badge).
- **`height`**: Height in meters for the 3D extrusion (e.g., `10–15` for houses, `20–28` for monumental *Omo Sebua* or towers).

---

## 5. How to Create a Historical Itinerary

Historical itineraries appear inside the **Historical Itineraries** item of the **History Layers** tab (and can also be launched from linked **Personage** profiles, search results, or the top **History Timeline**). Creating a new historical journey takes **two steps**:

### Step A — Create the Itinerary File (`data/itineraries/<slug>.json`)
Create a new file such as `data/itineraries/1865-denninger-gunungsitoli.json`:

```json
{
  "id": "1865-denninger-gunungsitoli",
  "year": "1865",
  "color": "#1D4ED8",
  "layers": ["missionary-colonial"],
  "title": {
    "en": "1865: Early Mission Arrival in Gunungsitoli",
    "id": "1865: Kedatangan Misi Awal di Gunungsitoli",
    "nia": "1865: Kedatangan Misi Awal di Gunungsitoli"
  },
  "summary": {
    "en": "Overview paragraph shown at the top of the itinerary player.",
    "id": "Paragraf ringkasan yang ditampilkan di bagian atas pemutar perjalanan.",
    "nia": "Paragraf ringkasan yang ditampilkan di bagian atas pemutar perjalanan."
  },
  "route_note": {
    "en": "Optional note explaining whether the route line is exact or reconstructed from historical sources.",
    "id": "Catatan opsional apakah jalur rute pasti atau direkonstruksi dari sumber sejarah.",
    "nia": "Catatan opsional apakah jalur rute pasti atau direkonstruksi dari sumber sejarah."
  },
  "route": {
    "type": "LineString",
    "coordinates": [
      [97.6170, 1.2833],
      [97.6500, 1.2100]
    ]
  },
  "stops": [
    {
      "step": 1,
      "short_label": "Gunungsitoli",
      "place_id": "gunungsitoli",
      "coordinates": [97.6170, 1.2833],
      "camera": {
        "center": [97.6170, 1.2833],
        "zoom": 13.5,
        "pitch": 45,
        "bearing": -20
      },
      "date_label": "1865 · Arrival",
      "title": {
        "en": "Arrival at Gunungsitoli",
        "id": "Tiba di Gunungsitoli",
        "nia": "Tiba di Gunungsitoli"
      },
      "narrative": {
        "en": "Narrative account of what happened at this stop.",
        "id": "Kisah peristiwa yang terjadi di perhentian ini.",
        "nia": "Kisah peristiwa yang terjadi di perhentian ini."
      },
      "critical_reading": {
        "en": "Critical historiographical note comparing outside accounts with Nias perspectives or raw texts.",
        "id": "Catatan pembacaan kritis yang membandingkan catatan luar dengan sudut pandang Nias atau teks primer.",
        "nia": "Catatan pembacaan kritis yang membandingkan catatan luar dengan sudut pandang Nias atau teks primer."
      },
      "sources": [
        {
          "type": "wikipedia",
          "label": "Kota Gunungsitoli — Wikipedia Li Niha",
          "url": "https://nia.wikipedia.org/wiki/Kota_Gunungsitoli"
        },
        {
          "type": "arsip",
          "label": "Arsip Ono Niha — 1865 Records",
          "url": "https://arsip.ononiha.org/"
        }
      ]
    }
  ]
}
```

### Step B — Register It in `data/itineraries/index.json`
Add a matching entry to `"itineraries": [ ... ]` in `data/itineraries/index.json`:

```json
{
  "id": "1865-denninger-gunungsitoli",
  "file": "data/itineraries/1865-denninger-gunungsitoli.json",
  "year": "1865",
  "color": "#1D4ED8",
  "title": {
    "en": "1865: Early Mission Arrival in Gunungsitoli",
    "id": "1865: Kedatangan Misi Awal di Gunungsitoli",
    "nia": "1865: Kedatangan Misi Awal di Gunungsitoli"
  },
  "subtitle": {
    "en": "Gunungsitoli → ...",
    "id": "Gunungsitoli → ...",
    "nia": "Gunungsitoli → ..."
  }
}
```

### Camera Framing Cheat Sheet (for each itinerary `stop.camera`)
| Parameter | Typical Values | Effect |
|---|---|---|
| `zoom` | `12.5 – 14` (village area) / `15.5 – 16.8` (close-up on 3D buildings) | Controls how close the map zooms in. |
| `pitch` | `0` (flat top-down) to `65` (dramatic 3D hillside view) | Use `55–62` for hilltop *banua* like Sisarahili or Bawömataluo. |
| `bearing` | `-180` to `180` degrees (`0` = north up) | Rotates the compass angle to showcase ridges or buildings cleanly. |

---

## 5b. How to Add a Personage / Tokoh (`data/personages.json`)

The second tab in the left sidebar — **Personage** (Indonesian: **Tokoh**) — highlights historical leaders, cultural figures, scientists & scholars, missionaries, and other well-known figures connected to Tanö Niha.

Open `data/personages.json` and append an entry inside `"personages": [ ... ]`:

```json
{
  "id": "w-l-steinhart",
  "name": "W. L. Steinhart",
  "alt_names": ["Willem Leonard Steinhart"],
  "lifespan": "1898 – 1973",
  "category": "scientist",
  "role": {
    "en": "Missionary-Scholar & Recorder of Li Niha Hoho",
    "id": "Peneliti & Perekam Hoho Li Niha",
    "nia": "Peneliti & Perekam Hoho Li Niha"
  },
  "bio": {
    "en": "Recorded and published extensive Li Niha hoho oral poetry from South Nias and the Batu Islands, preserving primary oral literature.",
    "id": "Merekam dan menerbitkan kumpulan puisi lisan hoho Li Niha dari Nias Selatan dan Kepulauan Batu, melestarikan sastra lisan primer.",
    "nia": "Merekam dan menerbitkan kumpulan puisi lisan hoho Li Niha dari Nias Selatan dan Kepulauan Batu, melestarikan sastra lisan primer."
  },
  "critical_note": {
    "en": "Provides crucial primary Li Niha transcriptions that can be compared directly against colonial ethnographies.",
    "id": "Menyediakan transkripsi primer Li Niha penting yang dapat dibandingkan langsung dengan etnografi kolonial.",
    "nia": "Menyediakan transkripsi primer Li Niha penting yang dapat dibandingkan langsung dengan etnografi kolonial."
  },
  "place_ids": ["gomo", "bawomataluo"],
  "itinerary_ids": [],
  "year": 1937,
  "timeline_id": "",
  "nia_wiki_title": "",
  "media": [],
  "sources": [
    {
      "type": "hoho",
      "label": "Hoho — Original Texts on Wikipedia Li Niha",
      "url": "https://nia.wikipedia.org/wiki/Hoho"
    },
    {
      "type": "arsip",
      "label": "Arsip Ono Niha — Steinhart Hoho Collections",
      "url": "https://arsip.ononiha.org/"
    }
  ]
}
```

### Standard Personage Categories
Use one of the category IDs defined in `"categories"` at the top of `data/personages.json` (or add new categories there):
- `"historical-leader"` — Historical Leaders (*Pemimpin Sejarah*)
- `"cultural-figure"` — Cultural Figures (*Tokoh Budaya*)
- `"scientist"` — Scientists & Scholars (*Ilmuwan & Peneliti*)
- `"missionary"` — Missionaries (*Misionaris*)
- `"notable"` — Notable Figures (*Tokoh Terkenal*)

Clicking a personage card opens their profile in the right detail drawer, flies to their primary linked place (`place_ids[0]`), syncs the top timeline (`timeline_id` / `year`), and displays clickable links to all related places, itineraries, Wikimedia Commons photos, Nias Wikipedia, and archival sources.

---

## 6. Source Badges & Wikimedia Commons Photos

Anywhere a `"sources"` array appears (on a **layer**, a **place**, or an **itinerary stop**), use one of these 5 `"type"` values for consistent, color-coded scholarly badges:

| `"type"` value | Badge Color | Best Used For |
|---|---|---|
| `"wikipedia"` | Blue | General articles on **Nias Wikipedia** (`https://nia.wikipedia.org/wiki/...`) |
| `"commons"` | Green | Historical photos & categories on **Wikimedia Commons** (`https://commons.wikimedia.org/wiki/File:...` — automatically displays a mini-thumbnail if it points to a `File:`) |
| `"hoho"` | Teal | Original chanted ***hoho*** oral literature texts on **Nias Wikipedia** |
| `"wikibooks"` | Purple | Raw primary texts, transcripts, and collections on **Nias Wikibooks** (`https://nia.wikibooks.org/wiki/...`) |
| `"arsip"` | Ochre / Gold | Digitized books, colonial reports, and scholarly articles on **Arsip Ono Niha** (`https://arsip.ononiha.org/...`) |

### Adding Archival Photo Thumbnails from Wikimedia Commons (`"media"`)
Any **place** (`data/places.geojson`), **building** (`data/buildings.geojson`), or **itinerary stop** (`data/itineraries/*.json`) supports an optional `"media"` array. Paste the exact Wikimedia Commons filename (`"File:..."`) and the app will automatically fetch a live thumbnail preview, click-to-enlarge lightbox, author/license attribution, and direct link to Wikimedia Commons:

```json
"media": [
  {
    "commons_file": "File:Ewald Krumm's Mission House in Lahusa, West Nias.png",
    "caption": {
      "en": "Ewald Krumm's mission house in Lahusa (Sirombu), c. 1900",
      "id": "Rumah misi Ewald Krumm di Lahusa (Sirombu), sekitar 1900",
      "nia": "Omo misi Ewald Krumm ba Lahusa (Sirombu), ambö töra 1900"
    }
  }
]
```

> **Tip for URLs with `ö`, `ŵ`, or `'`:** Standard copied browser URLs (including percent-encoded characters like `%C3%B6` or `%27`) work directly inside `"url"` and `"commons_file"`.

---

## 6b. Editing the Top Collapsible History Timeline (`data/timeline.json`)

The collapsible timeline ribbon at the top of the map is powered by `data/timeline.json` and links directly to sections of **`Ofanöŵa Ginötö Nono Niha`** on Nias Wikipedia.

Each item inside `"events": [ ... ]` supports:
```json
{
  "id": "1900-krumm",
  "year": 1900,
  "year_label": "1900",
  "color": "#B45309",
  "itinerary_id": "1900-ewald-krumm",
  "title": {
    "en": "Krumm's Journey: Lahusa → Lölöwa'u",
    "id": "Perjalanan Krumm: Lahusa → Lölöwa'u",
    "nia": "Fofanö Krumm: Lahusa → Lölöwa'u"
  },
  "wiki_url": "https://nia.wikipedia.org/wiki/Ofan%C3%B6%C5%B5a_Gin%C3%B6t%C3%B6_Nono_Niha#V._Kedatangan_Misi_Protestan_&_Pemerintahan_Kolonial_(1865_%E2%80%93_1914)"
}
```
- **`itinerary_id`** or **`place_id`** (optional): clicking the timeline card jumps straight to that journey or place on the map; clicking the **`↗`** button always opens the timeline link for the active language.
- **Language-specific URLs:** Both top-level `"source_url"` and each event's `"wiki_url"` accept either a single URL string **or** a localized object `{ "en": "...", "id": "...", "nia": "..." }`. If `"en"` or `"id"` is left empty (`""`), it automatically falls back to `"nia"`.
- **Auto-centering:** Add `"timeline_id": "1900-krumm"` (or `"year": 1900`) to any place or itinerary so interacting with it automatically glides and centers the timeline on that event!

---

## 7. Translating the UI into Li Niha (`i18n/nia.json`)

1. Open `i18n/nia.json`.
2. Replace each Indonesian placeholder value on the right-hand side with Li Niha.
3. **Keep curly-brace placeholders untouched:** `{count}`, `{current}`, and `{total}` are replaced dynamically by the app.
4. When your translation is ready, change `"niaTranslationNotice"` to an empty string (`""`) to hide the yellow placeholder banner at the top of the sidebar.
5. For historical content (layer names, place summaries, personage biographies, critical notes, and itinerary narratives), fill in the `"nia"` fields directly inside `data/layers.json`, `data/places.geojson`, `data/buildings.geojson`, `data/personages.json`, and `data/itineraries/*.json`.

---

## 8. Validating & Publishing Your Changes

### Common JSON Mistakes to Avoid
- **No trailing commas:** The last item in an object `{ ... }` or array `[ ... ]` must **not** have a comma after it.
- **Double quotes only:** JSON requires `"double quotes"`, never `'single quotes'` around keys or strings (apostrophes *inside* Li Niha names like `"Lölöwa'u"` are completely fine!).
- **Matching IDs:** Make sure every `place_id` in `buildings.geojson` and `itineraries/*.json` matches an existing `id` in `places.geojson`, and every layer ID matches `layers.json`.

### Quick Local Validation & Preview
From inside the `nias-heritage-map` folder:

1. **Validate every JSON/GeoJSON file in one second:**
   ```bash
   python3 -c "import json, glob; [json.load(open(f, encoding='utf-8')) for f in glob.glob('data/**/*.json', recursive=True) + glob.glob('data/**/*.geojson', recursive=True) + glob.glob('i18n/*.json')]; print('All JSON files are valid!')"
   ```
2. **Preview in your browser:**
   ```bash
   python3 -m http.server 8080
   ```
   Open **http://localhost:8080** and hard-refresh (`Ctrl+Shift+R`) after edits.
3. **Publish to GitHub Pages:** Commit and push your edited files (or edit them directly in GitHub's web interface and commit to `main`). GitHub Pages automatically updates the live site within ~1 minute.
