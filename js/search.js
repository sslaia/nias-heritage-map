import { pickLang } from './i18n.js';

/**
 * Normalize text for diacritic-tolerant Li Niha search:
 * - ö -> o, ŵ -> w (via NFD decomposition + diacritic strip)
 * - ignores glottal stops (', ’) and punctuation
 */
export function normalizeNias(str) {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`\-_]/g, '')
    .toLowerCase()
    .trim();
}

export function searchHeritage(query, { places, buildings, itineraries, personages = [], lang }) {
  const q = normalizeNias(query);
  if (!q) return [];

  const results = [];

  for (const person of personages) {
    const haystack = [
      person.name,
      ...(person.alt_names || []),
      person.lifespan,
      pickLang(person.role, lang),
      pickLang(person.bio, lang),
    ]
      .map(normalizeNias)
      .join(' ');

    if (haystack.includes(q)) {
      results.push({
        kind: 'personage',
        id: person.id,
        title: person.name,
        meta: [pickLang(person.role, lang), person.lifespan].filter(Boolean).join(' · '),
        personage: person,
      });
    }
  }

  for (const feature of places.features) {
    const p = feature.properties;
    const haystack = [
      p.name_nia,
      ...(p.alt_names || []),
      pickLang(p.summary, lang),
      pickLang(p.critical_note, lang),
    ]
      .map(normalizeNias)
      .join(' ');

    if (haystack.includes(q)) {
      results.push({
        kind: 'place',
        id: p.id,
        title: p.name_nia,
        meta: (p.alt_names || []).join(' · '),
        feature,
      });
    }
  }

  for (const feature of buildings.features) {
    const b = feature.properties;
    const haystack = [b.name_nia, pickLang(b.description, lang)]
      .map(normalizeNias)
      .join(' ');

    if (haystack.includes(q)) {
      results.push({
        kind: 'building',
        id: b.id,
        placeId: b.place_id,
        title: b.name_nia,
        meta: b.status === 'extant' ? 'Building · Standing' : 'Building · Historical',
        feature,
      });
    }
  }

  for (const itin of itineraries) {
    const haystack = [
      itin.year,
      pickLang(itin.title, lang),
      pickLang(itin.subtitle, lang),
    ]
      .map(normalizeNias)
      .join(' ');

    if (haystack.includes(q)) {
      results.push({
        kind: 'itinerary',
        id: itin.id,
        title: pickLang(itin.title, lang),
        meta: pickLang(itin.subtitle, lang),
        itineraryMeta: itin,
      });
    }
  }

  return results.slice(0, 10);
}
