#!/usr/bin/env python3
"""
Nias Heritage Map — Easy Text-to-JSON Content Converter & Validator
===================================================================

Converts human-readable plain text (.txt / .md) content files into the
app's JSON and GeoJSON data files:
  - data/layers.json
  - data/places.geojson
  - data/buildings.geojson
  - data/timeline.json
  - data/personages.json
  - data/itineraries/<id>.json  +  data/itineraries/index.json

Zero external dependencies (Python 3 standard library only).

Usage:
  python3 scripts/convert_content.py import content/submissions/my-story.txt
  python3 scripts/convert_content.py import content/submissions/ --dry-run
  python3 scripts/convert_content.py validate
  python3 scripts/convert_content.py export --output content/exported.txt
"""

from __future__ import annotations

import argparse
import copy
import difflib
import json
import math
import re
import sys
import unicodedata
import urllib.parse
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

# Project root is parent of scripts/
ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
LAYERS_FILE = DATA_DIR / "layers.json"
PLACES_FILE = DATA_DIR / "places.geojson"
BUILDINGS_FILE = DATA_DIR / "buildings.geojson"
TIMELINE_FILE = DATA_DIR / "timeline.json"
PERSONAGES_FILE = DATA_DIR / "personages.json"
ITINERARIES_DIR = DATA_DIR / "itineraries"
ITINERARIES_INDEX_FILE = ITINERARIES_DIR / "index.json"

NAMED_COLORS: dict[str, str] = {
    "ochre": "#B45309",
    "amber": "#B45309",
    "gold": "#B45309",
    "orange": "#C2410C",
    "crimson": "#991B1B",
    "red": "#991B1B",
    "dark-red": "#7F1D1D",
    "darkred": "#7F1D1D",
    "maroon": "#7F1D1D",
    "blue": "#1D4ED8",
    "cobalt": "#1D4ED8",
    "navy": "#1E3A8A",
    "teal": "#0F766E",
    "green": "#15803D",
    "emerald": "#047857",
    "purple": "#6D28D9",
    "violet": "#6D28D9",
    "brown": "#78350F",
    "slate": "#475569",
    "gray": "#475569",
    "grey": "#475569",
}

VALID_SOURCE_TYPES = {"wikipedia", "commons", "hoho", "wikibooks", "arsip"}
VALID_PRECISIONS = {"exact", "historical_site", "approximate"}
VALID_BUILDING_STATUS = {"extant", "historical"}
VALID_PERSONAGE_CATEGORIES = {
    "historical-leader",
    "cultural-figure",
    "scientist",
    "missionary",
    "notable",
}

# Nias archipelago bounding window for smart lat/lng auto-detection
NIAS_LAT_RANGE = (-2.5, 4.0)
NIAS_LNG_RANGE = (95.0, 100.5)

SECTION_HEADERS = {
    "LAYER",
    "PLACE",
    "BUILDING",
    "TIMELINE",
    "ITINERARY",
    "STOP",
    "PERSONAGE",
}

# Canonical field keys per section (normalized lowercase) -> canonical field name
FIELD_ALIASES: dict[str, dict[str, str]] = {
    "LAYER": {
        "id": "id",
        "kind": "kind",
        "color": "color",
        "colour": "color",
        "era": "era",
        "period": "era",
        "visible by default": "default_visible",
        "default visible": "default_visible",
        "defaultvisible": "default_visible",
        "visible": "default_visible",
        "name": "name_en",
        "name (en)": "name_en",
        "name (id)": "name_id",
        "name (nia)": "name_nia",
        "name (li niha)": "name_nia",
        "description": "description_en",
        "description (en)": "description_en",
        "description (id)": "description_id",
        "description (nia)": "description_nia",
        "description (li niha)": "description_nia",
        "sources": "sources",
        "source": "sources",
    },
    "PLACE": {
        "id": "id",
        "name": "name_nia",
        "name (li niha)": "name_nia",
        "name (nia)": "name_nia",
        "li niha name": "name_nia",
        "place name": "name_nia",
        "pronunciation": "pronunciation",
        "alternative names": "alt_names",
        "alt names": "alt_names",
        "other names": "alt_names",
        "type": "place_type",
        "place type": "place_type",
        "precision": "precision",
        "coordinate precision": "precision",
        "coordinates": "coordinates",
        "coordinate": "coordinates",
        "location": "coordinates",
        "coords": "coordinates",
        "layers": "layers",
        "layer": "layers",
        "history layers": "layers",
        "year": "year",
        "timeline id": "timeline_id",
        "timeline": "timeline_id",
        "nias wikipedia title": "nia_wiki_title",
        "wikipedia title": "nia_wiki_title",
        "wikipedia": "nia_wiki_title",
        "nia wiki title": "nia_wiki_title",
        "summary": "summary_en",
        "summary (en)": "summary_en",
        "summary (id)": "summary_id",
        "summary (nia)": "summary_nia",
        "summary (li niha)": "summary_nia",
        "critical note": "critical_note_en",
        "critical note (en)": "critical_note_en",
        "critical note (id)": "critical_note_id",
        "critical note (nia)": "critical_note_nia",
        "critical note (li niha)": "critical_note_nia",
        "amending the literature": "critical_note_en",
        "amending the literature (en)": "critical_note_en",
        "amending the literature (id)": "critical_note_id",
        "amending the literature (nia)": "critical_note_nia",
        "photos": "media",
        "photo": "media",
        "media": "media",
        "images": "media",
        "sources": "sources",
        "source": "sources",
    },
    "BUILDING": {
        "id": "id",
        "place id": "place_id",
        "place": "place_id",
        "village id": "place_id",
        "name": "name_nia",
        "name (li niha)": "name_nia",
        "name (nia)": "name_nia",
        "building name": "name_nia",
        "type": "building_type",
        "building type": "building_type",
        "status": "status",
        "height": "height",
        "base height": "base_height",
        "color": "color",
        "colour": "color",
        "coordinates": "coordinates",
        "coordinate": "coordinates",
        "location": "coordinates",
        "coords": "coordinates",
        "size": "size",
        "dimensions": "size",
        "footprint": "footprint",
        "polygon": "footprint",
        "corners": "footprint",
        "description": "description_en",
        "description (en)": "description_en",
        "description (id)": "description_id",
        "description (nia)": "description_nia",
        "description (li niha)": "description_nia",
        "photos": "media",
        "photo": "media",
        "media": "media",
    },
    "TIMELINE": {
        "id": "id",
        "year": "year",
        "year label": "year_label",
        "date label": "year_label",
        "period": "year_label",
        "color": "color",
        "colour": "color",
        "place id": "place_id",
        "place": "place_id",
        "itinerary id": "itinerary_id",
        "itinerary": "itinerary_id",
        "title": "title_en",
        "title (en)": "title_en",
        "title (id)": "title_id",
        "title (nia)": "title_nia",
        "title (li niha)": "title_nia",
        "wiki url": "wiki_url",
        "wikipedia url": "wiki_url",
        "url": "wiki_url",
        "wiki url (en)": "wiki_url_en",
        "wiki url (id)": "wiki_url_id",
        "wiki url (nia)": "wiki_url_nia",
        "wiki url (li niha)": "wiki_url_nia",
    },
    "ITINERARY": {
        "id": "id",
        "year": "year",
        "timeline id": "timeline_id",
        "timeline": "timeline_id",
        "color": "color",
        "colour": "color",
        "layers": "layers",
        "layer": "layers",
        "history layers": "layers",
        "title": "title_en",
        "title (en)": "title_en",
        "title (id)": "title_id",
        "title (nia)": "title_nia",
        "title (li niha)": "title_nia",
        "subtitle": "subtitle_en",
        "subtitle (en)": "subtitle_en",
        "subtitle (id)": "subtitle_id",
        "subtitle (nia)": "subtitle_nia",
        "subtitle (li niha)": "subtitle_nia",
        "summary": "summary_en",
        "summary (en)": "summary_en",
        "summary (id)": "summary_id",
        "summary (nia)": "summary_nia",
        "summary (li niha)": "summary_nia",
        "route note": "route_note_en",
        "route note (en)": "route_note_en",
        "route note (id)": "route_note_id",
        "route note (nia)": "route_note_nia",
        "route note (li niha)": "route_note_nia",
        "route": "route",
        "route waypoints": "route",
        "waypoints": "route",
    },
    "STOP": {
        "step": "step",
        "short label": "short_label",
        "label": "short_label",
        "place id": "place_id",
        "place": "place_id",
        "building id": "building_id",
        "building": "building_id",
        "timeline id": "timeline_id",
        "timeline": "timeline_id",
        "year": "year",
        "coordinates": "coordinates",
        "coordinate": "coordinates",
        "location": "coordinates",
        "coords": "coordinates",
        "camera": "camera",
        "zoom": "camera_zoom",
        "pitch": "camera_pitch",
        "bearing": "camera_bearing",
        "date label": "date_label",
        "date": "date_label",
        "title": "title_en",
        "title (en)": "title_en",
        "title (id)": "title_id",
        "title (nia)": "title_nia",
        "title (li niha)": "title_nia",
        "narrative": "narrative_en",
        "narrative (en)": "narrative_en",
        "narrative (id)": "narrative_id",
        "narrative (nia)": "narrative_nia",
        "narrative (li niha)": "narrative_nia",
        "story": "narrative_en",
        "story (en)": "narrative_en",
        "story (id)": "narrative_id",
        "story (nia)": "narrative_nia",
        "critical reading": "critical_reading_en",
        "critical reading (en)": "critical_reading_en",
        "critical reading (id)": "critical_reading_id",
        "critical reading (nia)": "critical_reading_nia",
        "critical reading (li niha)": "critical_reading_nia",
        "critical note": "critical_reading_en",
        "critical note (en)": "critical_reading_en",
        "critical note (id)": "critical_reading_id",
        "critical note (nia)": "critical_reading_nia",
        "photos": "media",
        "photo": "media",
        "media": "media",
        "sources": "sources",
        "source": "sources",
    },
    "PERSONAGE": {
        "id": "id",
        "name": "name",
        "full name": "name",
        "alternative names": "alt_names",
        "alt names": "alt_names",
        "other names": "alt_names",
        "also known as": "alt_names",
        "lifespan": "lifespan",
        "dates": "lifespan",
        "born-died": "lifespan",
        "category": "category",
        "type": "category",
        "role": "role_en",
        "role (en)": "role_en",
        "role (id)": "role_id",
        "role (nia)": "role_nia",
        "role (li niha)": "role_nia",
        "bio": "bio_en",
        "bio (en)": "bio_en",
        "bio (id)": "bio_id",
        "bio (nia)": "bio_nia",
        "bio (li niha)": "bio_nia",
        "biography": "bio_en",
        "biography (en)": "bio_en",
        "biography (id)": "bio_id",
        "biography (nia)": "bio_nia",
        "summary": "bio_en",
        "summary (en)": "bio_en",
        "summary (id)": "bio_id",
        "summary (nia)": "bio_nia",
        "critical note": "critical_note_en",
        "critical note (en)": "critical_note_en",
        "critical note (id)": "critical_note_id",
        "critical note (nia)": "critical_note_nia",
        "critical note (li niha)": "critical_note_nia",
        "places": "place_ids",
        "place ids": "place_ids",
        "related places": "place_ids",
        "itineraries": "itinerary_ids",
        "itinerary ids": "itinerary_ids",
        "related itineraries": "itinerary_ids",
        "year": "year",
        "timeline id": "timeline_id",
        "timeline": "timeline_id",
        "nias wikipedia title": "nia_wiki_title",
        "wikipedia title": "nia_wiki_title",
        "wikipedia": "nia_wiki_title",
        "photos": "media",
        "photo": "media",
        "media": "media",
        "sources": "sources",
        "source": "sources",
    },
}

LIST_FIELDS = {"sources", "media", "route", "footprint", "alt_names"}
MEDIA_SUBKEYS = {
    "caption": "en",
    "caption (en)": "en",
    "caption (id)": "id",
    "caption (nia)": "nia",
    "caption (li niha)": "nia",
    "url": "url",
}


@dataclass
class ParseReport:
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)


@dataclass
class RawBlock:
    kind: str
    source_file: Path
    start_line: int
    fields: dict[str, list[str]] = field(default_factory=dict)


# ---------------------------------------------------------------------------
# Utility helpers
# ---------------------------------------------------------------------------

def slugify(text: str) -> str:
    """Convert any text (including Li Niha ö/ŵ/') into a lowercase URL-safe slug."""
    normalized = unicodedata.normalize("NFD", text)
    ascii_only = "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")
    ascii_only = ascii_only.replace("'", "").replace("’", "")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", ascii_only.lower()).strip("-")
    return slug or "untitled"


def parse_bool(value: str, default: bool = True) -> bool:
    v = value.strip().lower()
    if v in {"true", "yes", "y", "1", "on", "ya"}:
        return True
    if v in {"false", "no", "n", "0", "off", "tidak"}:
        return False
    return default


def parse_color(value: str | None, default: str, ctx: str, report: ParseReport) -> str:
    if not value or not value.strip():
        return default
    raw = value.strip()
    lower = raw.lower()
    if lower in NAMED_COLORS:
        return NAMED_COLORS[lower]
    if re.fullmatch(r"#[0-9a-fA-F]{6}", raw):
        return raw.upper()
    if re.fullmatch(r"#[0-9a-fA-F]{3}", raw):
        r, g, b = raw[1], raw[2], raw[3]
        return f"#{r}{r}{g}{g}{b}{b}".upper()
    report.warnings.append(
        f"{ctx}: Unrecognized color '{raw}'. Using default '{default}'. "
        f"(Use a hex code like #B45309 or a color name like ochre, crimson, blue, teal, purple.)"
    )
    return default


def parse_year_int(value: str, ctx: str, report: ParseReport) -> int | None:
    raw = value.strip()
    if not raw:
        return None
    is_bce = bool(re.search(r"\b(bce|bc|sm)\b", raw, re.IGNORECASE))
    cleaned = raw.replace(",", "").replace(".", "")
    m = re.search(r"-?\d+", cleaned)
    if not m:
        report.errors.append(f"{ctx}: Could not read a year number from '{raw}'.")
        return None
    num = int(m.group(0))
    if is_bce and num > 0:
        num = -num
    return num


def parse_number(value: str, default: float, ctx: str, report: ParseReport, label: str) -> float:
    raw = value.strip()
    if not raw:
        return default
    m = re.search(r"-?\d+(?:\.\d+)?", raw)
    if not m:
        report.warnings.append(f"{ctx}: Could not parse {label} '{raw}', using {default}.")
        return default
    val = float(m.group(0))
    return int(val) if val.is_integer() else val


def parse_coord_pair(
    raw: str, ctx: str, report: ParseReport
) -> list[float] | None:
    """
    Parse a coordinate pair in either Google Maps order (lat, lng) or
    GeoJSON order (lng, lat) and return [lng, lat].
    """
    cleaned = raw.strip().lstrip("-*•").strip()
    if not cleaned:
        return None
    nums = re.findall(r"-?\d+(?:\.\d+)?", cleaned)
    if len(nums) < 2:
        report.errors.append(
            f"{ctx}: Expected 2 numbers for coordinates (e.g., '0.9186, 97.5147'), got '{raw}'."
        )
        return None
    a, b = float(nums[0]), float(nums[1])

    # Smart auto-detection for Nias Island archipelago:
    # Latitude is ~ -2.5..4.0, Longitude is ~ 95.0..100.5
    a_is_lat = NIAS_LAT_RANGE[0] <= a <= NIAS_LAT_RANGE[1]
    b_is_lng = NIAS_LNG_RANGE[0] <= b <= NIAS_LNG_RANGE[1]
    a_is_lng = NIAS_LNG_RANGE[0] <= a <= NIAS_LNG_RANGE[1]
    b_is_lat = NIAS_LAT_RANGE[0] <= b <= NIAS_LAT_RANGE[1]

    if a_is_lat and b_is_lng:
        # Contributor pasted Google Maps order (lat, lng) -> flip to GeoJSON [lng, lat]
        return [b, a]
    if a_is_lng and b_is_lat:
        # Already in GeoJSON [lng, lat] order
        return [a, b]

    # Outside Nias bounds — warn, but still validate global range
    if -90 <= a <= 90 and -180 <= b <= 180 and abs(b) > 90:
        report.warnings.append(
            f"{ctx}: Coordinates ({a}, {b}) are outside Tanö Niha (Nias); assuming lat, lng -> [{b}, {a}]."
        )
        return [b, a]
    if -180 <= a <= 180 and -90 <= b <= 90:
        report.warnings.append(
            f"{ctx}: Coordinates ({a}, {b}) are outside Tanö Niha (Nias); keeping as GeoJSON [{a}, {b}]."
        )
        return [a, b]

    report.errors.append(f"{ctx}: Invalid geographic coordinates '{raw}'.")
    return None


def make_rectangle_polygon(center_lng_lat: list[float], width_m: float, depth_m: float) -> list[list[list[float]]]:
    """Generate a closed GeoJSON Polygon rectangle centered on [lng, lat] with size in meters."""
    lng, lat = center_lng_lat
    d_lat = (depth_m / 2.0) / 111320.0
    cos_lat = max(0.01, math.cos(math.radians(lat)))
    d_lng = (width_m / 2.0) / (111320.0 * cos_lat)
    west = round(lng - d_lng, 5)
    east = round(lng + d_lng, 5)
    north = round(lat + d_lat, 5)
    south = round(lat - d_lat, 5)
    return [[
        [west, north],
        [east, north],
        [east, south],
        [west, south],
        [west, north],
    ]]


def normalize_commons_file(raw: str) -> str | None:
    text = raw.strip()
    if not text:
        return None
    m = re.search(r"commons\.wikimedia\.org/wiki/(File:[^#?\s]+)", text, re.IGNORECASE)
    if m:
        return urllib.parse.unquote(m.group(1)).replace("_", " ")
    if re.match(r"^https?://", text, re.IGNORECASE):
        return None
    cleaned = text.replace("_", " ")
    return cleaned if re.match(r"^File:", cleaned, re.IGNORECASE) else f"File:{cleaned}"


def normalize_wiki_title(raw: str) -> str:
    text = raw.strip()
    if not text:
        return ""
    m = re.search(r"wikipedia\.org/wiki/([^#?\s]+)", text, re.IGNORECASE)
    if m:
        return urllib.parse.unquote(m.group(1)).replace("_", " ")
    return text


def infer_source_type(url: str, label: str = "") -> str:
    u = url.lower()
    lbl = label.lower()
    if "commons.wikimedia.org" in u:
        return "commons"
    if "wikibooks.org" in u:
        return "wikibooks"
    if "arsip.ononiha.org" in u:
        return "arsip"
    if "wikipedia.org" in u:
        if "hoho" in u or "hoho" in lbl:
            return "hoho"
        return "wikipedia"
    return "arsip"


def build_localized(
    fields: dict[str, list[str]],
    prefix: str,
    required: bool,
    ctx: str,
    report: ParseReport,
) -> dict[str, str] | None:
    en = " ".join(fields.get(f"{prefix}_en", [])).strip()
    id_ = " ".join(fields.get(f"{prefix}_id", [])).strip()
    nia = " ".join(fields.get(f"{prefix}_nia", [])).strip()

    if not any([en, id_, nia]):
        if required:
            report.errors.append(
                f"{ctx}: Missing required '{prefix}' text (provide at least one of EN, ID, or NIA)."
            )
        return None

    return {"en": en, "id": id_, "nia": nia}


def parse_sources_lines(lines: list[str], ctx: str, report: ParseReport) -> list[dict[str, Any]]:
    sources: list[dict[str, Any]] = []
    for raw_line in lines:
        line = raw_line.strip()
        if not line:
            continue
        if line[0] in "-*•":
            line = line[1:].strip()
        if not line:
            continue

        parts = [p.strip() for p in line.split("|")]
        src_type = ""
        label = ""
        url = ""

        if len(parts) >= 3:
            src_type = parts[0].lower()
            label = parts[1]
            url = parts[2]
        elif len(parts) == 2:
            if parts[0].lower() in VALID_SOURCE_TYPES:
                src_type = parts[0].lower()
                url = parts[1]
                label = url
            else:
                label = parts[0]
                url = parts[1]
                src_type = infer_source_type(url, label)
        else:
            url = parts[0]
            src_type = infer_source_type(url)
            label = url

        if src_type not in VALID_SOURCE_TYPES:
            inferred = infer_source_type(url, label)
            report.warnings.append(
                f"{ctx}: Unknown source type '{src_type}' (valid: {', '.join(sorted(VALID_SOURCE_TYPES))}). "
                f"Using '{inferred}'."
            )
            src_type = inferred

        if not url:
            report.warnings.append(f"{ctx}: Skipping source line with no URL: '{raw_line}'.")
            continue

        entry: dict[str, Any] = {
            "type": src_type,
            "label": label or url,
            "url": url,
        }
        if src_type == "commons":
            cf = normalize_commons_file(url)
            if cf:
                entry["commons_file"] = cf
        sources.append(entry)
    return sources


def parse_media_lines(lines: list[str], ctx: str, report: ParseReport) -> list[dict[str, Any]]:
    """
    Parse Wikimedia Commons media items in either format:
      - File:Example.jpg | English caption
    or multi-line:
      - File:Example.jpg
        Caption (EN): English caption
        Caption (ID): Indonesian caption
        Caption (NIA): Li Niha caption
    """
    items: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None

    for raw_line in lines:
        stripped = raw_line.strip()
        if not stripped:
            continue

        is_bullet = stripped[0] in "-*•"
        if is_bullet:
            body = stripped[1:].strip()
            parts = [p.strip() for p in body.split("|")]
            file_part = parts[0]
            commons_file = normalize_commons_file(file_part)
            if not commons_file:
                report.warnings.append(
                    f"{ctx}: Could not recognize Wikimedia Commons filename in '{body}'. "
                    f"Use 'File:Filename.jpg' or a Wikimedia Commons File URL."
                )
                current = None
                continue

            current = {
                "commons_file": commons_file,
                "caption": {"en": "", "id": "", "nia": ""},
            }
            if len(parts) == 2:
                current["caption"]["en"] = parts[1]
            elif len(parts) == 3:
                current["caption"]["en"] = parts[1]
                current["caption"]["id"] = parts[2]
            elif len(parts) >= 4:
                current["caption"]["en"] = parts[1]
                current["caption"]["id"] = parts[2]
                current["caption"]["nia"] = parts[3]
            items.append(current)
            continue

        # Sub-key line belonging to current photo (e.g., Caption (EN): ...)
        if ":" in stripped and current is not None:
            k, v = stripped.split(":", 1)
            k_norm = re.sub(r"\s+", " ", k.strip().lower())
            if k_norm in MEDIA_SUBKEYS:
                target = MEDIA_SUBKEYS[k_norm]
                if target == "url":
                    current["url"] = v.strip()
                else:
                    current["caption"][target] = v.strip()
                continue

        # Fallback: bare File:... line without bullet
        commons_file = normalize_commons_file(stripped)
        if commons_file:
            current = {
                "commons_file": commons_file,
                "caption": {"en": "", "id": "", "nia": ""},
            }
            items.append(current)
        else:
            report.warnings.append(f"{ctx}: Ignoring unrecognized photo line '{stripped}'.")

    # Clean empty caption dicts if completely blank
    for item in items:
        cap = item.get("caption", {})
        if not any(cap.values()):
            item.pop("caption", None)
    return items


def parse_list_tokens(lines: list[str], prefer_semicolon: bool = False) -> list[str]:
    """Parse comma/semicolon-separated values or bulleted lines into a flat list of strings."""
    tokens: list[str] = []
    for raw in lines:
        line = raw.strip()
        if not line:
            continue
        if line[0] in "-*•":
            item = line[1:].strip()
            if item:
                tokens.append(item)
            continue
        if ";" in line:
            parts = [p.strip() for p in line.split(";")]
        elif prefer_semicolon:
            parts = [line]
        else:
            parts = [p.strip() for p in line.split(",")]
        tokens.extend(p for p in parts if p)
    return tokens


# ---------------------------------------------------------------------------
# Text File Parser
# ---------------------------------------------------------------------------

SECTION_RE = re.compile(
    r"^\s*(?:[#=\-\*]+\s*)?\[\s*([A-Za-z_ ]+?)\s*\](?:\s*[#=\-\*]+)?\s*$"
)
DIVIDER_RE = re.compile(r"^\s*[-=_]{3,}\s*$")


def parse_text_file(path: Path, report: ParseReport) -> list[RawBlock]:
    """Parse a plain-text contribution file into RawBlock sections."""
    text = path.read_text(encoding="utf-8")
    blocks: list[RawBlock] = []
    current_block: RawBlock | None = None
    current_field: str | None = None

    for lineno, raw_line in enumerate(text.splitlines(), start=1):
        stripped = raw_line.strip()

        # Skip comment lines (lines starting with # that are NOT section headers like ## [PLACE])
        sec_match = SECTION_RE.match(raw_line)
        if sec_match:
            kind = sec_match.group(1).strip().upper()
            if kind in SECTION_HEADERS:
                current_block = RawBlock(kind=kind, source_file=path, start_line=lineno)
                blocks.append(current_block)
                current_field = None
                continue
            elif stripped.startswith("#"):
                # Just a markdown heading comment
                continue
            else:
                report.errors.append(
                    f"{path.name}:{lineno}: Unknown section '[{kind}]'. "
                    f"Valid sections: {', '.join(f'[{s}]' for s in sorted(SECTION_HEADERS))}."
                )
                current_block = None
                current_field = None
                continue

        if not stripped or stripped.startswith("#") or DIVIDER_RE.match(raw_line):
            continue

        if current_block is None:
            report.warnings.append(
                f"{path.name}:{lineno}: Ignoring text outside of any [SECTION]: '{stripped[:60]}'"
            )
            continue

        aliases = FIELD_ALIASES[current_block.kind]

        # If currently inside a media list and line is an indented Caption (...): subkey,
        # keep it attached to the media field instead of treating it as a top-level field.
        is_indented = len(raw_line) > len(raw_line.lstrip(" \t"))
        if current_field == "media" and is_indented and ":" in stripped:
            sub_k = re.sub(r"\s+", " ", stripped.split(":", 1)[0].strip().lower())
            if sub_k in MEDIA_SUBKEYS:
                current_block.fields.setdefault("media", []).append(raw_line)
                continue

        # Check if this line starts a new known Field: Value
        matched_field: str | None = None
        value_after_colon = ""
        if ":" in stripped and not stripped[0] in "-*•":
            potential_key, rest = stripped.split(":", 1)
            norm_key = re.sub(r"\s+", " ", potential_key.strip().lower())
            if norm_key in aliases:
                matched_field = aliases[norm_key]
                value_after_colon = rest.strip()
            elif not is_indented and len(norm_key) <= 32 and "." not in norm_key:
                # Check for likely typo in a field name
                close = difflib.get_close_matches(norm_key, list(aliases.keys()), n=1, cutoff=0.75)
                if close:
                    report.warnings.append(
                        f"{path.name}:{lineno}: Unrecognized field '{potential_key.strip()}' "
                        f"in [{current_block.kind}] — did you mean '{close[0].title()}'?"
                    )

        if matched_field is not None:
            current_field = matched_field
            current_block.fields.setdefault(current_field, [])
            if value_after_colon:
                current_block.fields[current_field].append(value_after_colon)
            continue

        # Continuation line for the current field
        if current_field is not None:
            if current_field == "media":
                current_block.fields[current_field].append(raw_line)
            else:
                current_block.fields[current_field].append(stripped)
        else:
            report.warnings.append(
                f"{path.name}:{lineno}: Line inside [{current_block.kind}] has no field label: '{stripped[:60]}'"
            )

    return blocks


# ---------------------------------------------------------------------------
# Block -> JSON Schema Converters
# ---------------------------------------------------------------------------

def convert_layer(block: RawBlock, report: ParseReport) -> dict[str, Any] | None:
    ctx = f"{block.source_file.name}:{block.start_line} [LAYER]"
    f = block.fields

    name = build_localized(f, "name", required=True, ctx=ctx, report=report)
    desc = build_localized(f, "description", required=True, ctx=ctx, report=report)
    if not name or not desc:
        return None

    raw_id = " ".join(f.get("id", [])).strip()
    layer_id = slugify(raw_id) if raw_id else slugify(name["en"] or name["id"] or name["nia"])
    kind = " ".join(f.get("kind", [])).strip().lower()
    color = parse_color(" ".join(f.get("color", [])), "#B45309", ctx, report)
    era = " ".join(f.get("era", [])).strip() or "Historical"
    default_visible = parse_bool(" ".join(f.get("default_visible", [])), default=True)
    sources = parse_sources_lines(f.get("sources", []), ctx, report)

    layer: dict[str, Any] = {
        "id": layer_id,
    }
    if kind:
        layer["kind"] = kind
    layer.update({
        "color": color,
        "era": era,
        "defaultVisible": default_visible,
        "name": name,
        "description": desc,
    })
    if sources:
        layer["sources"] = sources
    return layer


def convert_place(block: RawBlock, report: ParseReport) -> dict[str, Any] | None:
    ctx = f"{block.source_file.name}:{block.start_line} [PLACE]"
    f = block.fields

    name_nia = " ".join(f.get("name_nia", [])).strip()
    if not name_nia:
        report.errors.append(f"{ctx}: Missing required 'Name (Li Niha)' field.")
        return None

    raw_id = " ".join(f.get("id", [])).strip()
    place_id = slugify(raw_id) if raw_id else slugify(name_nia)

    coord_str = " ".join(f.get("coordinates", [])).strip()
    if not coord_str:
        report.errors.append(f"{ctx} ({place_id}): Missing required 'Coordinates' field.")
        return None
    coords = parse_coord_pair(coord_str, f"{ctx} ({place_id})", report)
    if not coords:
        return None

    summary = build_localized(f, "summary", required=True, ctx=f"{ctx} ({place_id})", report=report)
    if not summary:
        return None
    critical_note = build_localized(
        f, "critical_note", required=False, ctx=f"{ctx} ({place_id})", report=report
    )

    pronunciation = " ".join(f.get("pronunciation", [])).strip().strip("/")
    alt_names = parse_list_tokens(f.get("alt_names", []), prefer_semicolon=True)
    place_type = " ".join(f.get("place_type", [])).strip().lower() or "village"
    precision = " ".join(f.get("precision", [])).strip().lower() or "approximate"
    if precision not in VALID_PRECISIONS:
        report.warnings.append(
            f"{ctx} ({place_id}): Unknown precision '{precision}' (valid: exact, historical_site, approximate). Using 'approximate'."
        )
        precision = "approximate"

    layers = [slugify(x) for x in parse_list_tokens(f.get("layers", []))]
    if not layers:
        report.warnings.append(
            f"{ctx} ({place_id}): No 'Layers' specified; place won't be visible until assigned to a layer."
        )

    year_str = " ".join(f.get("year", [])).strip()
    year_val = parse_year_int(year_str, f"{ctx} ({place_id})", report) if year_str else None
    timeline_id = " ".join(f.get("timeline_id", [])).strip()
    nia_wiki_title = normalize_wiki_title(" ".join(f.get("nia_wiki_title", [])).strip())
    media = parse_media_lines(f.get("media", []), f"{ctx} ({place_id})", report)
    sources = parse_sources_lines(f.get("sources", []), f"{ctx} ({place_id})", report)

    props: dict[str, Any] = {
        "id": place_id,
        "name_nia": name_nia,
    }
    if pronunciation:
        props["pronunciation"] = pronunciation
    if alt_names:
        props["alt_names"] = alt_names
    props["place_type"] = place_type
    props["precision"] = precision
    if year_val is not None:
        props["year"] = year_val
    if timeline_id:
        props["timeline_id"] = timeline_id
    props["layers"] = layers
    props["nia_wiki_title"] = nia_wiki_title
    props["summary"] = summary
    if critical_note:
        props["critical_note"] = critical_note
    if media:
        props["media"] = media
    if sources:
        props["sources"] = sources

    return {
        "type": "Feature",
        "id": place_id,
        "geometry": {
            "type": "Point",
            "coordinates": coords,
        },
        "properties": props,
    }


def convert_building(
    block: RawBlock,
    known_places: dict[str, list[float]],
    report: ParseReport,
) -> dict[str, Any] | None:
    ctx = f"{block.source_file.name}:{block.start_line} [BUILDING]"
    f = block.fields

    name_nia = " ".join(f.get("name_nia", [])).strip()
    if not name_nia:
        report.errors.append(f"{ctx}: Missing required 'Name (Li Niha)' field.")
        return None

    raw_id = " ".join(f.get("id", [])).strip()
    if raw_id:
        bldg_id = slugify(raw_id)
    else:
        base_slug = slugify(name_nia)
        bldg_id = base_slug if base_slug.startswith("bldg-") else f"bldg-{base_slug}"

    place_id = slugify(" ".join(f.get("place_id", [])).strip())
    if not place_id:
        report.errors.append(f"{ctx} ({bldg_id}): Missing required 'Place ID' field.")
        return None

    bldg_type = " ".join(f.get("building_type", [])).strip().lower().replace(" ", "_") or "omo_sebua"
    raw_status = " ".join(f.get("status", [])).strip().lower()
    if raw_status in {"extant", "standing", "existing", "still standing"}:
        status = "extant"
    elif raw_status in {"historical", "historic", "vanished", "no longer standing", "destroyed", ""}:
        status = "historical"
    else:
        report.warnings.append(
            f"{ctx} ({bldg_id}): Unknown status '{raw_status}' (use 'extant' or 'historical'). Using 'historical'."
        )
        status = "historical"

    default_color = "#B45309" if status == "extant" else "#991B1B"
    color = parse_color(" ".join(f.get("color", [])), default_color, f"{ctx} ({bldg_id})", report)
    height = parse_number(" ".join(f.get("height", [])), 12, f"{ctx} ({bldg_id})", report, "Height")
    base_height = parse_number(
        " ".join(f.get("base_height", [])), 0, f"{ctx} ({bldg_id})", report, "Base Height"
    )

    desc = build_localized(f, "description", required=True, ctx=f"{ctx} ({bldg_id})", report=report)
    if not desc:
        return None

    # Footprint polygon: explicit Footprint corners OR center Coordinates + Size
    polygon_coords: list[list[list[float]]] | None = None
    footprint_lines = f.get("footprint", [])
    if footprint_lines:
        ring: list[list[float]] = []
        raw_pts: list[str] = []
        for line in footprint_lines:
            if ";" in line:
                raw_pts.extend(p.strip() for p in line.split(";") if p.strip())
            else:
                raw_pts.append(line)
        for pt_str in raw_pts:
            pt = parse_coord_pair(pt_str, f"{ctx} ({bldg_id}) Footprint", report)
            if pt:
                ring.append(pt)
        if len(ring) < 3:
            report.errors.append(
                f"{ctx} ({bldg_id}): 'Footprint' needs at least 3 coordinate points."
            )
            return None
        if ring[0] != ring[-1]:
            ring.append(list(ring[0]))
        polygon_coords = [ring]
    else:
        coord_str = " ".join(f.get("coordinates", [])).strip()
        center: list[float] | None = None
        if coord_str and coord_str.lower() not in {"auto", "place", "same"}:
            center = parse_coord_pair(coord_str, f"{ctx} ({bldg_id})", report)
        elif place_id in known_places:
            center = known_places[place_id]
            report.notes.append(
                f"{ctx} ({bldg_id}): Placed illustrative building footprint at '{place_id}' coordinates."
            )
        else:
            report.errors.append(
                f"{ctx} ({bldg_id}): Missing 'Coordinates' (or 'Footprint'), and Place ID '{place_id}' has no known coordinates yet."
            )
            return None

        if not center:
            return None

        default_size = (20.0, 20.0) if bldg_type == "tower" else (32.0, 26.0)
        size_str = " ".join(f.get("size", [])).strip()
        width_m, depth_m = default_size
        if size_str:
            dims = re.findall(r"\d+(?:\.\d+)?", size_str)
            if len(dims) >= 2:
                width_m, depth_m = float(dims[0]), float(dims[1])
            elif len(dims) == 1:
                width_m = depth_m = float(dims[0])
        polygon_coords = make_rectangle_polygon(center, width_m, depth_m)

    media = parse_media_lines(f.get("media", []), f"{ctx} ({bldg_id})", report)

    props: dict[str, Any] = {
        "id": bldg_id,
        "place_id": place_id,
        "name_nia": name_nia,
        "building_type": bldg_type,
        "status": status,
        "height": height,
        "base_height": base_height,
        "color": color,
        "description": desc,
    }
    if media:
        props["media"] = media

    return {
        "type": "Feature",
        "id": bldg_id,
        "geometry": {
            "type": "Polygon",
            "coordinates": polygon_coords,
        },
        "properties": props,
    }


def convert_timeline_event(block: RawBlock, report: ParseReport) -> dict[str, Any] | None:
    ctx = f"{block.source_file.name}:{block.start_line} [TIMELINE]"
    f = block.fields

    year_raw = " ".join(f.get("year", [])).strip()
    if not year_raw:
        report.errors.append(f"{ctx}: Missing required 'Year' field.")
        return None
    year_int = parse_year_int(year_raw, ctx, report)
    if year_int is None:
        return None

    title = build_localized(f, "title", required=True, ctx=ctx, report=report)
    if not title:
        return None

    raw_id = " ".join(f.get("id", [])).strip()
    if raw_id:
        ev_id = slugify(raw_id)
    else:
        ev_id = slugify(f"{abs(year_int)}-{title['en'] or title['id'] or title['nia']}")

    year_label = " ".join(f.get("year_label", [])).strip() or year_raw
    color = parse_color(" ".join(f.get("color", [])), "#B45309", f"{ctx} ({ev_id})", report)
    place_id = slugify(" ".join(f.get("place_id", [])).strip()) if f.get("place_id") else ""
    itinerary_id = slugify(" ".join(f.get("itinerary_id", [])).strip()) if f.get("itinerary_id") else ""

    wiki_single = " ".join(f.get("wiki_url", [])).strip()
    wiki_en = " ".join(f.get("wiki_url_en", [])).strip()
    wiki_id = " ".join(f.get("wiki_url_id", [])).strip()
    wiki_nia = " ".join(f.get("wiki_url_nia", [])).strip()

    ev: dict[str, Any] = {
        "id": ev_id,
        "year": year_int,
        "year_label": year_label,
        "color": color,
    }
    if place_id:
        ev["place_id"] = place_id
    if itinerary_id:
        ev["itinerary_id"] = itinerary_id
    ev["title"] = title

    if any([wiki_en, wiki_id, wiki_nia]):
        ev["wiki_url"] = {
            "en": wiki_en or wiki_single,
            "id": wiki_id or wiki_single,
            "nia": wiki_nia or wiki_single,
        }
    elif wiki_single:
        ev["wiki_url"] = wiki_single

    return ev


def parse_camera(
    f: dict[str, list[str]],
    coords: list[float],
    has_building: bool,
    ctx: str,
    report: ParseReport,
) -> dict[str, Any]:
    zoom: float = 15.8 if has_building else 14.2
    pitch: float = 55 if has_building else 48
    bearing: float = 0

    cam_raw = " ".join(f.get("camera", [])).strip()
    if cam_raw:
        for key, val in re.findall(r"(zoom|pitch|bearing)\s*[:=]\s*(-?\d+(?:\.\d+)?)", cam_raw, re.IGNORECASE):
            num = float(val)
            num_clean: float = int(num) if num.is_integer() else num
            k = key.lower()
            if k == "zoom":
                zoom = num_clean
            elif k == "pitch":
                pitch = num_clean
            elif k == "bearing":
                bearing = num_clean

    if f.get("camera_zoom"):
        zoom = parse_number(" ".join(f["camera_zoom"]), zoom, ctx, report, "Zoom")
    if f.get("camera_pitch"):
        pitch = parse_number(" ".join(f["camera_pitch"]), pitch, ctx, report, "Pitch")
    if f.get("camera_bearing"):
        bearing = parse_number(" ".join(f["camera_bearing"]), bearing, ctx, report, "Bearing")

    return {
        "center": list(coords),
        "zoom": zoom,
        "pitch": pitch,
        "bearing": bearing,
    }


def convert_itinerary(
    itin_block: RawBlock,
    stop_blocks: list[RawBlock],
    known_places: dict[str, list[float]],
    known_place_names: dict[str, str],
    report: ParseReport,
) -> tuple[dict[str, Any], dict[str, Any]] | None:
    ctx = f"{itin_block.source_file.name}:{itin_block.start_line} [ITINERARY]"
    f = itin_block.fields

    title = build_localized(f, "title", required=True, ctx=ctx, report=report)
    summary = build_localized(f, "summary", required=True, ctx=ctx, report=report)
    if not title or not summary:
        return None

    year = " ".join(f.get("year", [])).strip()
    if not year:
        report.errors.append(f"{ctx}: Missing required 'Year' field.")
        return None

    raw_id = " ".join(f.get("id", [])).strip()
    if raw_id:
        itin_id = slugify(raw_id)
    else:
        itin_id = slugify(f"{year}-{title['en'] or title['id'] or title['nia']}")

    timeline_id = " ".join(f.get("timeline_id", [])).strip()
    color = parse_color(" ".join(f.get("color", [])), "#B45309", f"{ctx} ({itin_id})", report)
    layers = [slugify(x) for x in parse_list_tokens(f.get("layers", []))]
    route_note = build_localized(
        f, "route_note", required=False, ctx=f"{ctx} ({itin_id})", report=report
    )
    subtitle = build_localized(
        f, "subtitle", required=False, ctx=f"{ctx} ({itin_id})", report=report
    )

    if not stop_blocks:
        report.errors.append(f"{ctx} ({itin_id}): Itinerary must have at least one [STOP] section.")
        return None

    stops: list[dict[str, Any]] = []
    for idx, sb in enumerate(stop_blocks, start=1):
        sctx = f"{sb.source_file.name}:{sb.start_line} [STOP #{idx}]"
        sf = sb.fields

        step_num = int(
            parse_number(" ".join(sf.get("step", [])), idx, sctx, report, "Step")
        )
        place_id = slugify(" ".join(sf.get("place_id", [])).strip()) if sf.get("place_id") else ""
        building_id = (
            slugify(" ".join(sf.get("building_id", [])).strip()) if sf.get("building_id") else ""
        )
        stop_timeline_id = " ".join(sf.get("timeline_id", [])).strip() or timeline_id
        stop_year_str = " ".join(sf.get("year", [])).strip()
        stop_year = parse_year_int(stop_year_str, sctx, report) if stop_year_str else None

        coord_str = " ".join(sf.get("coordinates", [])).strip()
        coords: list[float] | None = None
        if coord_str:
            coords = parse_coord_pair(coord_str, sctx, report)
        elif place_id and place_id in known_places:
            coords = list(known_places[place_id])
        else:
            report.errors.append(
                f"{sctx}: Missing 'Coordinates' (and Place ID '{place_id}' has no known coordinates)."
            )
            return None

        if not coords:
            return None

        stop_title = build_localized(sf, "title", required=True, ctx=sctx, report=report)
        narrative = build_localized(sf, "narrative", required=True, ctx=sctx, report=report)
        if not stop_title or not narrative:
            return None

        short_label = (
            " ".join(sf.get("short_label", [])).strip()
            or known_place_names.get(place_id, "")
            or stop_title["en"]
            or stop_title["id"]
            or stop_title["nia"]
        )
        date_label = " ".join(sf.get("date_label", [])).strip() or f"{year} · Stop {step_num}"
        critical_reading = build_localized(
            sf, "critical_reading", required=False, ctx=sctx, report=report
        )
        media = parse_media_lines(sf.get("media", []), sctx, report)
        sources = parse_sources_lines(sf.get("sources", []), sctx, report)
        camera = parse_camera(sf, coords, bool(building_id), sctx, report)

        stop_obj: dict[str, Any] = {
            "step": step_num,
            "short_label": short_label,
        }
        if place_id:
            stop_obj["place_id"] = place_id
        if building_id:
            stop_obj["building_id"] = building_id
        if stop_timeline_id:
            stop_obj["timeline_id"] = stop_timeline_id
        if stop_year is not None:
            stop_obj["year"] = stop_year
        stop_obj["coordinates"] = coords
        stop_obj["camera"] = camera
        stop_obj["date_label"] = date_label
        stop_obj["title"] = stop_title
        stop_obj["narrative"] = narrative
        if critical_reading:
            stop_obj["critical_reading"] = critical_reading
        stop_obj["media"] = media
        if sources:
            stop_obj["sources"] = sources

        stops.append(stop_obj)

    # Route coordinates: explicit Route lines OR auto-connect stop coordinates
    route_coords: list[list[float]] = []
    route_lines = f.get("route", [])
    if route_lines:
        raw_pts: list[str] = []
        for line in route_lines:
            if ";" in line:
                raw_pts.extend(p.strip() for p in line.split(";") if p.strip())
            else:
                raw_pts.append(line)
        for pt_str in raw_pts:
            pt = parse_coord_pair(pt_str, f"{ctx} ({itin_id}) Route", report)
            if pt:
                route_coords.append(pt)
    if len(route_coords) < 2:
        route_coords = [list(s["coordinates"]) for s in stops]
        if len(route_coords) == 1:
            # GeoJSON LineString requires >= 2 positions
            route_coords.append(list(route_coords[0]))

    if not subtitle:
        chain = " → ".join(s["short_label"] for s in stops)
        subtitle = {"en": chain, "id": chain, "nia": chain}

    itinerary_doc: dict[str, Any] = {
        "id": itin_id,
        "year": year,
    }
    if timeline_id:
        itinerary_doc["timeline_id"] = timeline_id
    itinerary_doc["color"] = color
    itinerary_doc["layers"] = layers
    itinerary_doc["title"] = title
    itinerary_doc["summary"] = summary
    if route_note:
        itinerary_doc["route_note"] = route_note
    itinerary_doc["route"] = {
        "type": "LineString",
        "coordinates": route_coords,
    }
    itinerary_doc["stops"] = stops

    index_entry: dict[str, Any] = {
        "id": itin_id,
        "file": f"data/itineraries/{itin_id}.json",
        "year": year,
    }
    if timeline_id:
        index_entry["timeline_id"] = timeline_id
    index_entry["color"] = color
    index_entry["title"] = title
    index_entry["subtitle"] = subtitle

    return itinerary_doc, index_entry


def convert_personage(block: RawBlock, report: ParseReport) -> dict[str, Any] | None:
    ctx = f"{block.source_file.name}:{block.start_line} [PERSONAGE]"
    f = block.fields

    name = " ".join(f.get("name", [])).strip()
    if not name:
        report.errors.append(f"{ctx}: Missing required 'Name' field.")
        return None

    raw_id = " ".join(f.get("id", [])).strip()
    person_id = slugify(raw_id) if raw_id else slugify(name)

    bio = build_localized(f, "bio", required=True, ctx=f"{ctx} ({person_id})", report=report)
    if not bio:
        return None

    role = build_localized(f, "role", required=False, ctx=f"{ctx} ({person_id})", report=report)
    critical_note = build_localized(
        f, "critical_note", required=False, ctx=f"{ctx} ({person_id})", report=report
    )
    alt_names = parse_list_tokens(f.get("alt_names", []), prefer_semicolon=True)
    lifespan = " ".join(f.get("lifespan", [])).strip()

    raw_cat = slugify(" ".join(f.get("category", [])).strip()) if f.get("category") else "notable"
    category = raw_cat or "notable"
    if category not in VALID_PERSONAGE_CATEGORIES:
        report.warnings.append(
            f"{ctx} ({person_id}): Unlisted category '{category}' "
            f"(standard: {', '.join(sorted(VALID_PERSONAGE_CATEGORIES))})."
        )

    place_ids = [slugify(x) for x in parse_list_tokens(f.get("place_ids", []))]
    itinerary_ids = [slugify(x) for x in parse_list_tokens(f.get("itinerary_ids", []))]
    year_str = " ".join(f.get("year", [])).strip()
    year_val = parse_year_int(year_str, f"{ctx} ({person_id})", report) if year_str else None
    timeline_id = " ".join(f.get("timeline_id", [])).strip()
    nia_wiki_title = normalize_wiki_title(" ".join(f.get("nia_wiki_title", [])).strip())
    media = parse_media_lines(f.get("media", []), f"{ctx} ({person_id})", report)
    sources = parse_sources_lines(f.get("sources", []), f"{ctx} ({person_id})", report)

    person: dict[str, Any] = {
        "id": person_id,
        "name": name,
    }
    if alt_names:
        person["alt_names"] = alt_names
    if lifespan:
        person["lifespan"] = lifespan
    person["category"] = category
    if role:
        person["role"] = role
    person["bio"] = bio
    if critical_note:
        person["critical_note"] = critical_note
    person["place_ids"] = place_ids
    person["itinerary_ids"] = itinerary_ids
    if year_val is not None:
        person["year"] = year_val
    if timeline_id:
        person["timeline_id"] = timeline_id
    person["nia_wiki_title"] = nia_wiki_title
    person["media"] = media
    if sources:
        person["sources"] = sources
    return person


# ---------------------------------------------------------------------------
# JSON Load / Merge / Save Helpers
# ---------------------------------------------------------------------------

def load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return copy.deepcopy(default)
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def upsert_by_id(items: list[dict[str, Any]], new_item: dict[str, Any], id_fn=lambda x: x["id"]) -> str:
    target_id = id_fn(new_item)
    for i, existing in enumerate(items):
        if id_fn(existing) == target_id:
            items[i] = new_item
            return "updated"
    items.append(new_item)
    return "added"


# ---------------------------------------------------------------------------
# Commands: import, validate, export
# ---------------------------------------------------------------------------

def collect_input_files(paths: list[str]) -> list[Path]:
    files: list[Path] = []
    for p_str in paths:
        p = Path(p_str)
        if not p.exists():
            print(f"Error: Path not found: {p}", file=sys.stderr)
            sys.exit(1)
        if p.is_dir():
            for child in sorted(p.rglob("*")):
                if child.is_file() and child.suffix.lower() in {".txt", ".md"}:
                    if child.name.lower() in {"readme.md", "readme.txt"}:
                        continue
                    files.append(child)
        else:
            files.append(p)
    return files


def cmd_import(args: argparse.Namespace) -> int:
    input_files = collect_input_files(args.inputs)
    if not input_files:
        print("No .txt or .md files found to import.")
        return 0

    report = ParseReport()
    all_blocks: list[RawBlock] = []
    for fpath in input_files:
        all_blocks.extend(parse_text_file(fpath, report))

    if not all_blocks:
        print("No [LAYER], [PLACE], [BUILDING], [TIMELINE], [ITINERARY], or [PERSONAGE] sections found.")
        return 1

    # Load existing JSON data files
    layers_data = load_json(LAYERS_FILE, {"layers": []})
    places_data = load_json(PLACES_FILE, {"type": "FeatureCollection", "features": []})
    buildings_data = load_json(BUILDINGS_FILE, {"type": "FeatureCollection", "features": []})
    timeline_data = load_json(TIMELINE_FILE, {"events": []})
    personages_data = load_json(PERSONAGES_FILE, {"categories": [], "personages": []})
    itin_index_data = load_json(ITINERARIES_INDEX_FILE, {"itineraries": []})

    # Seed known places lookup (existing + newly converted) so buildings & stops can inherit coords
    known_places: dict[str, list[float]] = {
        feat["properties"]["id"]: list(feat["geometry"]["coordinates"])
        for feat in places_data.get("features", [])
        if feat.get("properties", {}).get("id") and feat.get("geometry", {}).get("coordinates")
    }
    known_place_names: dict[str, str] = {
        feat["properties"]["id"]: feat["properties"].get("name_nia", "")
        for feat in places_data.get("features", [])
        if feat.get("properties", {}).get("id")
    }

    # Group blocks in dependency order: LAYER -> PLACE -> BUILDING -> TIMELINE -> ITINERARY(+STOPS) -> PERSONAGE
    layer_blocks: list[RawBlock] = []
    place_blocks: list[RawBlock] = []
    building_blocks: list[RawBlock] = []
    timeline_blocks: list[RawBlock] = []
    itinerary_groups: list[tuple[RawBlock, list[RawBlock]]] = []
    personage_blocks: list[RawBlock] = []

    current_itin_group: tuple[RawBlock, list[RawBlock]] | None = None
    for blk in all_blocks:
        if blk.kind == "STOP":
            if current_itin_group is None:
                report.errors.append(
                    f"{blk.source_file.name}:{blk.start_line}: [STOP] must appear after an [ITINERARY] section."
                )
            else:
                current_itin_group[1].append(blk)
            continue

        current_itin_group = None
        if blk.kind == "LAYER":
            layer_blocks.append(blk)
        elif blk.kind == "PLACE":
            place_blocks.append(blk)
        elif blk.kind == "BUILDING":
            building_blocks.append(blk)
        elif blk.kind == "TIMELINE":
            timeline_blocks.append(blk)
        elif blk.kind == "ITINERARY":
            current_itin_group = (blk, [])
            itinerary_groups.append(current_itin_group)
        elif blk.kind == "PERSONAGE":
            personage_blocks.append(blk)

    changes: list[str] = []
    touched_files: set[Path] = set()
    itineraries_to_write: list[tuple[Path, dict[str, Any]]] = []

    # 1. Layers
    for blk in layer_blocks:
        layer = convert_layer(blk, report)
        if layer:
            action = upsert_by_id(layers_data["layers"], layer)
            changes.append(f"  [LAYER]     {action:7s} {layer['id']} -> data/layers.json")
            touched_files.add(LAYERS_FILE)

    # 2. Places
    for blk in place_blocks:
        place = convert_place(blk, report)
        if place:
            pid = place["properties"]["id"]
            known_places[pid] = list(place["geometry"]["coordinates"])
            known_place_names[pid] = place["properties"]["name_nia"]
            action = upsert_by_id(
                places_data["features"], place, id_fn=lambda x: x["properties"]["id"]
            )
            changes.append(f"  [PLACE]     {action:7s} {pid} -> data/places.geojson")
            touched_files.add(PLACES_FILE)

    # 3. Buildings
    for blk in building_blocks:
        bldg = convert_building(blk, known_places, report)
        if bldg:
            bid = bldg["properties"]["id"]
            action = upsert_by_id(
                buildings_data["features"], bldg, id_fn=lambda x: x["properties"]["id"]
            )
            changes.append(f"  [BUILDING]  {action:7s} {bid} -> data/buildings.geojson")
            touched_files.add(BUILDINGS_FILE)

    # 4. Timeline events
    for blk in timeline_blocks:
        ev = convert_timeline_event(blk, report)
        if ev:
            action = upsert_by_id(timeline_data["events"], ev)
            changes.append(f"  [TIMELINE]  {action:7s} {ev['id']} -> data/timeline.json")
            touched_files.add(TIMELINE_FILE)
    if timeline_blocks:
        # Keep timeline chronologically sorted by year (stable sort)
        timeline_data["events"].sort(key=lambda e: e.get("year", 0))

    # 5. Itineraries
    for itin_blk, stop_blks in itinerary_groups:
        result = convert_itinerary(
            itin_blk, stop_blks, known_places, known_place_names, report
        )
        if result:
            itin_doc, index_entry = result
            itin_path = ITINERARIES_DIR / f"{itin_doc['id']}.json"
            action = upsert_by_id(itin_index_data["itineraries"], index_entry)
            itineraries_to_write.append((itin_path, itin_doc))
            changes.append(
                f"  [ITINERARY] {action:7s} {itin_doc['id']} ({len(itin_doc['stops'])} stops) -> "
                f"data/itineraries/{itin_doc['id']}.json + index.json"
            )
            touched_files.add(itin_path)
            touched_files.add(ITINERARIES_INDEX_FILE)

    # 6. Personages
    for blk in personage_blocks:
        person = convert_personage(blk, report)
        if person:
            action = upsert_by_id(personages_data.setdefault("personages", []), person)
            changes.append(f"  [PERSONAGE] {action:7s} {person['id']} -> data/personages.json")
            touched_files.add(PERSONAGES_FILE)

    # Cross-reference checks on the resulting in-memory dataset
    cross_warnings = run_cross_checks(
        layers_data, places_data, buildings_data, timeline_data, itin_index_data,
        personages_data=personages_data,
        extra_itineraries={doc["id"]: doc for _, doc in itineraries_to_write},
    )
    report.warnings.extend(cross_warnings)

    # Print summary
    mode_tag = "DRY RUN (no files written)" if args.dry_run else "IMPORT"
    print(f"\n=== Nias Heritage Map Converter — {mode_tag} ===")
    print(f"Scanned {len(input_files)} file(s): {', '.join(f.name for f in input_files)}")

    if report.notes:
        print("\nNotes:")
        for n in report.notes:
            print(f"  • {n}")

    if report.warnings:
        print(f"\nWarnings ({len(report.warnings)}):")
        for w in report.warnings:
            print(f"  ⚠ {w}")

    if report.errors:
        print(f"\nErrors ({len(report.errors)}) — aborting without writing files:")
        for e in report.errors:
            print(f"  ✗ {e}")
        return 1

    print(f"\nChanges ({len(changes)}):")
    for c in changes:
        print(c)

    if args.dry_run:
        print("\nDry run complete. Re-run without --dry-run to apply changes.")
        return 0

    # Write only touched files
    if LAYERS_FILE in touched_files:
        write_json(LAYERS_FILE, layers_data)
    if PLACES_FILE in touched_files:
        write_json(PLACES_FILE, places_data)
    if BUILDINGS_FILE in touched_files:
        write_json(BUILDINGS_FILE, buildings_data)
    if TIMELINE_FILE in touched_files:
        write_json(TIMELINE_FILE, timeline_data)
    if PERSONAGES_FILE in touched_files:
        write_json(PERSONAGES_FILE, personages_data)
    if ITINERARIES_INDEX_FILE in touched_files:
        write_json(ITINERARIES_INDEX_FILE, itin_index_data)
    for itin_path, itin_doc in itineraries_to_write:
        write_json(itin_path, itin_doc)

    print(f"\nSuccess! Updated {len(touched_files)} JSON/GeoJSON file(s).")
    return 0


def run_cross_checks(
    layers_data: dict[str, Any],
    places_data: dict[str, Any],
    buildings_data: dict[str, Any],
    timeline_data: dict[str, Any],
    itin_index_data: dict[str, Any],
    personages_data: dict[str, Any] | None = None,
    extra_itineraries: dict[str, dict[str, Any]] | None = None,
) -> list[str]:
    warnings: list[str] = []
    layer_ids = {l["id"] for l in layers_data.get("layers", []) if "id" in l}
    place_ids = {
        f["properties"]["id"]
        for f in places_data.get("features", [])
        if f.get("properties", {}).get("id")
    }
    building_ids = {
        f["properties"]["id"]
        for f in buildings_data.get("features", [])
        if f.get("properties", {}).get("id")
    }
    timeline_ids = {e["id"] for e in timeline_data.get("events", []) if "id" in e}
    itin_ids = {i["id"] for i in itin_index_data.get("itineraries", []) if "id" in i}

    # Check places
    for feat in places_data.get("features", []):
        p = feat.get("properties", {})
        pid = p.get("id", "<missing-id>")
        for lid in p.get("layers", []):
            if lid not in layer_ids:
                warnings.append(f"Place '{pid}' references unknown layer '{lid}' (not in data/layers.json).")
        if p.get("timeline_id") and p["timeline_id"] not in timeline_ids:
            warnings.append(f"Place '{pid}' references unknown timeline_id '{p['timeline_id']}'.")
        coords = feat.get("geometry", {}).get("coordinates", [])
        if len(coords) == 2:
            lng, lat = coords
            if not (NIAS_LNG_RANGE[0] <= lng <= NIAS_LNG_RANGE[1] and NIAS_LAT_RANGE[0] <= lat <= NIAS_LAT_RANGE[1]):
                warnings.append(
                    f"Place '{pid}' coordinates {coords} look outside Nias (expected [97.x, 0.x/1.x])."
                )

    # Check buildings
    for feat in buildings_data.get("features", []):
        b = feat.get("properties", {})
        bid = b.get("id", "<missing-id>")
        if b.get("place_id") and b["place_id"] not in place_ids:
            warnings.append(f"Building '{bid}' references unknown place_id '{b['place_id']}'.")
        ring = (feat.get("geometry", {}).get("coordinates") or [[]])[0]
        if len(ring) < 4 or ring[0] != ring[-1]:
            warnings.append(f"Building '{bid}' polygon is not properly closed.")

    # Check timeline events
    for ev in timeline_data.get("events", []):
        eid = ev.get("id", "<missing-id>")
        if ev.get("place_id") and ev["place_id"] not in place_ids:
            warnings.append(f"Timeline event '{eid}' references unknown place_id '{ev['place_id']}'.")
        if ev.get("itinerary_id") and ev["itinerary_id"] not in itin_ids:
            warnings.append(
                f"Timeline event '{eid}' references unknown itinerary_id '{ev['itinerary_id']}'."
            )

    # Check itineraries
    for entry in itin_index_data.get("itineraries", []):
        iid = entry.get("id", "<missing-id>")
        if extra_itineraries and iid in extra_itineraries:
            itin = extra_itineraries[iid]
        else:
            fpath = ROOT_DIR / entry.get("file", "")
            if not fpath.exists():
                warnings.append(f"Itinerary '{iid}' points to missing file '{entry.get('file')}'.")
                continue
            itin = load_json(fpath, {})

        for lid in itin.get("layers", []):
            if lid not in layer_ids:
                warnings.append(f"Itinerary '{iid}' references unknown layer '{lid}'.")
        if itin.get("timeline_id") and itin["timeline_id"] not in timeline_ids:
            warnings.append(f"Itinerary '{iid}' references unknown timeline_id '{itin['timeline_id']}'.")
        for stop in itin.get("stops", []):
            if stop.get("place_id") and stop["place_id"] not in place_ids:
                warnings.append(
                    f"Itinerary '{iid}' stop {stop.get('step')} references unknown place_id '{stop['place_id']}'."
                )
            if stop.get("building_id") and stop["building_id"] not in building_ids:
                warnings.append(
                    f"Itinerary '{iid}' stop {stop.get('step')} references unknown building_id '{stop['building_id']}'."
                )

    # Check personages
    if personages_data:
        cat_ids = {c["id"] for c in personages_data.get("categories", []) if "id" in c}
        for person in personages_data.get("personages", []):
            prid = person.get("id", "<missing-id>")
            if cat_ids and person.get("category") and person["category"] not in cat_ids:
                warnings.append(
                    f"Personage '{prid}' references unknown category '{person['category']}'."
                )
            for pid in person.get("place_ids", []):
                if pid not in place_ids:
                    warnings.append(f"Personage '{prid}' references unknown place_id '{pid}'.")
            for iid in person.get("itinerary_ids", []):
                if iid not in itin_ids:
                    warnings.append(f"Personage '{prid}' references unknown itinerary_id '{iid}'.")
            if person.get("timeline_id") and person["timeline_id"] not in timeline_ids:
                warnings.append(
                    f"Personage '{prid}' references unknown timeline_id '{person['timeline_id']}'."
                )

    return warnings


def cmd_validate(_args: argparse.Namespace) -> int:
    print("=== Validating Nias Heritage Map data/ files ===")
    json_files = sorted(
        list(DATA_DIR.rglob("*.json")) + list(DATA_DIR.rglob("*.geojson"))
    )
    syntax_errors = 0
    for fpath in json_files:
        try:
            json.loads(fpath.read_text(encoding="utf-8"))
        except Exception as exc:
            print(f"  ✗ Invalid JSON in {fpath.relative_to(ROOT_DIR)}: {exc}")
            syntax_errors += 1

    if syntax_errors:
        print(f"\nFound {syntax_errors} JSON syntax error(s).")
        return 1

    layers_data = load_json(LAYERS_FILE, {"layers": []})
    places_data = load_json(PLACES_FILE, {"type": "FeatureCollection", "features": []})
    buildings_data = load_json(BUILDINGS_FILE, {"type": "FeatureCollection", "features": []})
    timeline_data = load_json(TIMELINE_FILE, {"events": []})
    personages_data = load_json(PERSONAGES_FILE, {"categories": [], "personages": []})
    itin_index_data = load_json(ITINERARIES_INDEX_FILE, {"itineraries": []})

    warnings = run_cross_checks(
        layers_data, places_data, buildings_data, timeline_data, itin_index_data,
        personages_data=personages_data,
    )

    print(
        f"Checked {len(json_files)} file(s): "
        f"{len(layers_data.get('layers', []))} layers, "
        f"{len(places_data.get('features', []))} places, "
        f"{len(buildings_data.get('features', []))} buildings, "
        f"{len(timeline_data.get('events', []))} timeline events, "
        f"{len(personages_data.get('personages', []))} personages, "
        f"{len(itin_index_data.get('itineraries', []))} itineraries."
    )
    if warnings:
        print(f"\nWarnings ({len(warnings)}):")
        for w in warnings:
            print(f"  ⚠ {w}")
        return 0

    print("All JSON/GeoJSON files are valid and all cross-references match!")
    return 0


# ---------------------------------------------------------------------------
# Exporter: JSON -> Easy Text Format (round-trip support!)
# ---------------------------------------------------------------------------

def format_localized(label: str, obj: dict[str, str] | None) -> list[str]:
    if not obj:
        return []
    lines = []
    for code, suffix in [("en", "EN"), ("id", "ID"), ("nia", "NIA")]:
        val = (obj.get(code) or "").strip()
        lines.append(f"{label} ({suffix}): {val}")
    return lines


def format_sources(sources: list[dict[str, Any]] | None) -> list[str]:
    if not sources:
        return []
    lines = ["Sources:"]
    for s in sources:
        lines.append(f"- {s.get('type', 'arsip')} | {s.get('label', '')} | {s.get('url', '')}")
    return lines


def format_media(media: list[dict[str, Any]] | None) -> list[str]:
    if not media:
        return []
    lines = ["Photos:"]
    for m in media:
        lines.append(f"- {m.get('commons_file', '')}")
        cap = m.get("caption")
        if isinstance(cap, dict):
            for code, suffix in [("en", "EN"), ("id", "ID"), ("nia", "NIA")]:
                val = (cap.get(code) or "").strip()
                if val:
                    lines.append(f"  Caption ({suffix}): {val}")
        elif isinstance(cap, str) and cap.strip():
            lines.append(f"  Caption (EN): {cap.strip()}")
    return lines


def export_layer_text(layer: dict[str, Any]) -> str:
    lines = [
        "[LAYER]",
        f"ID: {layer['id']}",
    ]
    if layer.get("kind"):
        lines.append(f"Kind: {layer['kind']}")
    lines.extend([
        f"Color: {layer.get('color', '#B45309')}",
        f"Era: {layer.get('era', '')}",
        f"Visible by Default: {'yes' if layer.get('defaultVisible', True) else 'no'}",
        *format_localized("Name", layer.get("name")),
        *format_localized("Description", layer.get("description")),
        *format_sources(layer.get("sources")),
    ])
    return "\n".join(lines)


def export_personage_text(person: dict[str, Any]) -> str:
    lines = [
        "[PERSONAGE]",
        f"ID: {person['id']}",
        f"Name: {person.get('name', '')}",
    ]
    if person.get("alt_names"):
        lines.append(f"Alternative Names: {'; '.join(person['alt_names'])}")
    if person.get("lifespan"):
        lines.append(f"Lifespan: {person['lifespan']}")
    lines.append(f"Category: {person.get('category', 'notable')}")
    lines.extend(format_localized("Role", person.get("role")))
    if person.get("place_ids"):
        lines.append(f"Places: {', '.join(person['place_ids'])}")
    if person.get("itinerary_ids"):
        lines.append(f"Itineraries: {', '.join(person['itinerary_ids'])}")
    if person.get("year") is not None:
        lines.append(f"Year: {person['year']}")
    if person.get("timeline_id"):
        lines.append(f"Timeline ID: {person['timeline_id']}")
    lines.append(f"Nias Wikipedia Title: {person.get('nia_wiki_title', '')}")
    lines.extend(format_localized("Bio", person.get("bio")))
    lines.extend(format_localized("Critical Note", person.get("critical_note")))
    lines.extend(format_media(person.get("media")))
    lines.extend(format_sources(person.get("sources")))
    return "\n".join(lines)


def export_place_text(feat: dict[str, Any]) -> str:
    p = feat["properties"]
    lng, lat = feat["geometry"]["coordinates"]
    lines = [
        "[PLACE]",
        f"ID: {p['id']}",
        f"Name (Li Niha): {p.get('name_nia', '')}",
    ]
    if p.get("pronunciation"):
        lines.append(f"Pronunciation: {p['pronunciation']}")
    if p.get("alt_names"):
        lines.append(f"Alternative Names: {'; '.join(p['alt_names'])}")
    lines.append(f"Type: {p.get('place_type', 'village')}")
    lines.append(f"Precision: {p.get('precision', 'approximate')}")
    lines.append(f"Coordinates: {lat}, {lng}")
    if p.get("year") is not None:
        lines.append(f"Year: {p['year']}")
    if p.get("timeline_id"):
        lines.append(f"Timeline ID: {p['timeline_id']}")
    lines.append(f"Layers: {', '.join(p.get('layers', []))}")
    lines.append(f"Nias Wikipedia Title: {p.get('nia_wiki_title', '')}")
    lines.extend(format_localized("Summary", p.get("summary")))
    lines.extend(format_localized("Critical Note", p.get("critical_note")))
    lines.extend(format_media(p.get("media")))
    lines.extend(format_sources(p.get("sources")))
    return "\n".join(lines)


def export_building_text(feat: dict[str, Any]) -> str:
    b = feat["properties"]
    ring = feat["geometry"]["coordinates"][0]
    lines = [
        "[BUILDING]",
        f"ID: {b['id']}",
        f"Place ID: {b.get('place_id', '')}",
        f"Name (Li Niha): {b.get('name_nia', '')}",
        f"Type: {b.get('building_type', 'omo_sebua')}",
        f"Status: {b.get('status', 'historical')}",
        f"Height: {b.get('height', 12)}",
        f"Base Height: {b.get('base_height', 0)}",
        f"Color: {b.get('color', '#991B1B')}",
        "Footprint:",
    ]
    for lng, lat in ring[:-1]:
        lines.append(f"- {lat}, {lng}")
    lines.extend(format_localized("Description", b.get("description")))
    lines.extend(format_media(b.get("media")))
    return "\n".join(lines)


def export_timeline_text(ev: dict[str, Any]) -> str:
    lines = [
        "[TIMELINE]",
        f"ID: {ev['id']}",
        f"Year: {ev['year']}",
        f"Year Label: {ev.get('year_label', ev['year'])}",
        f"Color: {ev.get('color', '#B45309')}",
    ]
    if ev.get("place_id"):
        lines.append(f"Place ID: {ev['place_id']}")
    if ev.get("itinerary_id"):
        lines.append(f"Itinerary ID: {ev['itinerary_id']}")
    lines.extend(format_localized("Title", ev.get("title")))
    wiki_url = ev.get("wiki_url")
    if isinstance(wiki_url, dict):
        lines.extend(format_localized("Wiki URL", wiki_url))
    elif isinstance(wiki_url, str) and wiki_url:
        lines.append(f"Wiki URL: {wiki_url}")
    return "\n".join(lines)


def export_itinerary_text(itin: dict[str, Any], index_entry: dict[str, Any] | None) -> str:
    lines = [
        "[ITINERARY]",
        f"ID: {itin['id']}",
        f"Year: {itin.get('year', '')}",
    ]
    if itin.get("timeline_id"):
        lines.append(f"Timeline ID: {itin['timeline_id']}")
    lines.append(f"Color: {itin.get('color', '#B45309')}")
    lines.append(f"Layers: {', '.join(itin.get('layers', []))}")
    lines.extend(format_localized("Title", itin.get("title")))
    if index_entry and index_entry.get("subtitle"):
        lines.extend(format_localized("Subtitle", index_entry["subtitle"]))
    lines.extend(format_localized("Summary", itin.get("summary")))
    lines.extend(format_localized("Route Note", itin.get("route_note")))
    route_coords = itin.get("route", {}).get("coordinates", [])
    if route_coords:
        lines.append("Route:")
        for lng, lat in route_coords:
            lines.append(f"- {lat}, {lng}")

    for stop in itin.get("stops", []):
        lines.append("")
        lines.append("[STOP]")
        lines.append(f"Step: {stop.get('step', '')}")
        lines.append(f"Short Label: {stop.get('short_label', '')}")
        if stop.get("place_id"):
            lines.append(f"Place ID: {stop['place_id']}")
        if stop.get("building_id"):
            lines.append(f"Building ID: {stop['building_id']}")
        if stop.get("timeline_id"):
            lines.append(f"Timeline ID: {stop['timeline_id']}")
        if stop.get("coordinates"):
            lng, lat = stop["coordinates"]
            lines.append(f"Coordinates: {lat}, {lng}")
        cam = stop.get("camera")
        if cam:
            lines.append(
                f"Camera: zoom={cam.get('zoom', 14.5)}, pitch={cam.get('pitch', 50)}, bearing={cam.get('bearing', 0)}"
            )
        lines.append(f"Date Label: {stop.get('date_label', '')}")
        lines.extend(format_localized("Title", stop.get("title")))
        lines.extend(format_localized("Narrative", stop.get("narrative")))
        lines.extend(format_localized("Critical Reading", stop.get("critical_reading")))
        lines.extend(format_media(stop.get("media")))
        lines.extend(format_sources(stop.get("sources")))
    return "\n".join(lines)


def cmd_export(args: argparse.Namespace) -> int:
    only = (args.only or "all").strip().lower()
    sections: list[str] = [
        "# Exported from Nias Heritage Map JSON data files.",
        "# You can edit this plain text file and re-import it with:",
        "#   python3 scripts/convert_content.py import <this-file.txt>",
        "",
    ]

    layers_data = load_json(LAYERS_FILE, {"layers": []})
    places_data = load_json(PLACES_FILE, {"features": []})
    buildings_data = load_json(BUILDINGS_FILE, {"features": []})
    timeline_data = load_json(TIMELINE_FILE, {"events": []})
    personages_data = load_json(PERSONAGES_FILE, {"categories": [], "personages": []})
    itin_index_data = load_json(ITINERARIES_INDEX_FILE, {"itineraries": []})

    def matches(kind: str, item_id: str) -> bool:
        if only == "all":
            return True
        if ":" in only:
            k, target = only.split(":", 1)
            return k in {kind, kind.rstrip("s")} and item_id == target
        return only in {kind, kind + "s"}

    for layer in layers_data.get("layers", []):
        if matches("layer", layer["id"]):
            sections.append(export_layer_text(layer))
            sections.append("")

    for feat in places_data.get("features", []):
        if matches("place", feat["properties"]["id"]):
            sections.append(export_place_text(feat))
            sections.append("")

    for feat in buildings_data.get("features", []):
        if matches("building", feat["properties"]["id"]):
            sections.append(export_building_text(feat))
            sections.append("")

    for ev in timeline_data.get("events", []):
        if matches("timeline", ev["id"]):
            sections.append(export_timeline_text(ev))
            sections.append("")

    for entry in itin_index_data.get("itineraries", []):
        if matches("itinerary", entry["id"]):
            itin_path = ROOT_DIR / entry["file"]
            if itin_path.exists():
                itin = load_json(itin_path, {})
                sections.append(export_itinerary_text(itin, entry))
                sections.append("")

    for person in personages_data.get("personages", []):
        if matches("personage", person["id"]):
            sections.append(export_personage_text(person))
            sections.append("")

    output_text = "\n".join(sections).rstrip() + "\n"
    if args.output:
        out_path = Path(args.output)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(output_text, encoding="utf-8")
        print(f"Exported to {out_path}")
    else:
        print(output_text)
    return 0


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="convert_content.py",
        description="Convert easy plain-text templates into Nias Heritage Map JSON/GeoJSON files.",
    )
    sub = parser.add_subparsers(dest="command")

    p_import = sub.add_parser(
        "import",
        help="Convert one or more .txt/.md files (or folders) into data/*.json & data/*.geojson.",
    )
    p_import.add_argument(
        "inputs",
        nargs="+",
        help="Path(s) to .txt/.md file(s) or folder(s) containing text submissions.",
    )
    p_import.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate and preview changes without modifying any JSON files.",
    )

    sub.add_parser(
        "validate",
        help="Validate all JSON/GeoJSON files in data/ and check cross-references.",
    )

    p_export = sub.add_parser(
        "export",
        help="Export existing JSON data into easy text format for editing or translation.",
    )
    p_export.add_argument(
        "--only",
        default="all",
        help="Filter what to export: all, layers, places, buildings, timeline, itineraries, personages, or <type>:<id> (e.g. personage:fadoli, itinerary:1900-ewald-krumm).",
    )
    p_export.add_argument(
        "--output",
        "-o",
        help="Write exported text to this file (prints to stdout if omitted).",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)

    # Convenience: allow `python3 scripts/convert_content.py my-story.txt` without typing `import`
    if argv and argv[0] not in {"import", "validate", "export", "-h", "--help"}:
        argv = ["import"] + argv

    parser = build_parser()
    args = parser.parse_args(argv)

    if args.command == "import":
        return cmd_import(args)
    if args.command == "validate":
        return cmd_validate(args)
    if args.command == "export":
        return cmd_export(args)

    parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
