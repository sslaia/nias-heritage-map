const wikiCache = new Map();

/**
 * Fetch live article summary & thumbnail from Nias Wikipedia (nia.wikipedia.org)
 * using Wikimedia's public CORS-enabled REST API.
 */
export async function fetchNiasWikipediaSummary(title) {
  if (!title) return null;
  if (wikiCache.has(title)) return wikiCache.get(title);

  const encoded = encodeURIComponent(title.replace(/ /g, '_'));
  const endpoint = `https://nia.wikipedia.org/api/rest_v1/page/summary/${encoded}`;

  try {
    const res = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const summary = {
      title: data.title || title,
      extract: data.extract || '',
      thumbnail: data.thumbnail?.source || null,
      url: data.content_urls?.desktop?.page || `https://nia.wikipedia.org/wiki/${encoded}`,
    };
    wikiCache.set(title, summary);
    return summary;
  } catch {
    const fallback = {
      title,
      extract: null,
      thumbnail: null,
      url: `https://nia.wikipedia.org/wiki/${encoded}`,
    };
    wikiCache.set(title, fallback);
    return fallback;
  }
}
