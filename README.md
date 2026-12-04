# Nias Heritage Map

An interactive historical map of **Tanö Niha** (Nias Island) dedicated to:
- Restoring and displaying authentic **Li Niha** place names (`ö`, `ŵ`, and glottal stop `'`) alongside official and colonial spellings for searchability.
- Mapping villages (*banua*), main extant and historical structures, and georeferenced **historical itineraries** (beginning with Ewald Krumm's 1900 journey from Lahusa in Sirombu to Lölöwa'u via Sisarahili).
- A collapsible top **History Timeline** synced to your active place or itinerary, linking directly to ***Ofanöŵa Ginötö Nono Niha*** on Nias Wikipedia.
- Growing thematic **History Layers** linked directly to **Nias Wikipedia** (`nia.wikipedia.org`), **Wikimedia Commons** archival photos (with live thumbnails & lightbox), **Arsip Ono Niha** (`arsip.ononiha.org`), original ***hoho*** chants on Nias Wikipedia, and raw primary texts on **Nias Wikibooks** (`nia.wikibooks.org`), empowering readers to critically re-examine colonial and secondary literature.

---

## Preview Locally

No build tools or Node.js required. From the project folder, run:

```bash
python3 -m http.server 8080
```

Then open **http://localhost:8080** in your browser.

---

## Publish on GitHub Pages (Zero Build Step)

1. Push this repository to GitHub (e.g., `nias-heritage-map`).
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, pick `main` and `/ (root)`, and click **Save**.
4. Your site will be live at `https://<your-username>.github.io/nias-heritage-map/`.

Because the app uses plain ES modules and static JSON/GeoJSON files, any future edit to your data files goes live automatically on push.

---

## Growing the Project Over Time

For step-by-step instructions, copy-paste templates, coordinate tips, and JSON validation commands, see **[GUIDE.md](./GUIDE.md)**.

| What you want to add | File to edit |
|---|---|
| **New History Layer** (plus layer-level archive links) | `data/layers.json` |
| **New Village / Heritage Site** (Li Niha name, pronunciation, Nias Wikipedia, Arsip Ono Niha, *hoho*, Wikibooks, critical notes) | `data/places.geojson` |
| **New Main Building / Structure** (3D footprint, height, extant vs. historical) | `data/buildings.geojson` |
| **New Historical Itinerary** (route line, stops, 3D camera framing, critical reading) | Add a JSON file in `data/itineraries/` and register it in `data/itineraries/index.json` |
| **Top History Timeline** (chronological events linked to Nias Wikipedia *Ofanöŵa Ginötö*) | `data/timeline.json` |
| **Wikimedia Commons Archival Photos** (live thumbnails & lightbox) | Add `"media": [{ "commons_file": "File:...", "caption": {...} }]` on any place, building, or itinerary stop |
| **Li Niha UI Translation** (currently using Indonesian placeholders) | `i18n/nia.json` |

### Supported Source Types
In any `sources` array (on layers, places, or itinerary stops), use one of these `type` values to render color-coded scholarly badges:
- `"wikipedia"` — Nias Wikipedia (`nia.wikipedia.org`)
- `"commons"` — Wikimedia Commons (`commons.wikimedia.org`, with auto mini-thumbnail for `File:` links)
- `"hoho"` — Original *hoho* texts on Nias Wikipedia
- `"wikibooks"` — Raw primary texts on Nias Wikibooks (`nia.wikibooks.org`)
- `"arsip"` — Books & articles on Arsip Ono Niha (`arsip.ononiha.org`)
