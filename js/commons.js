const commonsCache = new Map();

/**
 * Normalize a Wikimedia Commons filename or File: URL into a canonical
 * "File:..." title suitable for the MediaWiki API.
 */
export function normalizeCommonsFile(input) {
  if (!input) return null;
  const trimmed = String(input).trim();
  if (!trimmed) return null;

  // Extract from full Wikimedia Commons File: URL
  const urlMatch = trimmed.match(/commons\.wikimedia\.org\/wiki\/(File:[^#?]+)/i);
  if (urlMatch) {
    try {
      return decodeURIComponent(urlMatch[1]).replace(/_/g, ' ');
    } catch {
      return urlMatch[1].replace(/_/g, ' ');
    }
  }

  // Reject category or non-File URLs
  if (/^https?:\/\//i.test(trimmed)) return null;

  const cleaned = trimmed.replace(/_/g, ' ');
  return /^File:/i.test(cleaned) ? cleaned : `File:${cleaned}`;
}

function stripHtml(html) {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
}

/**
 * Fetch live thumbnail URL, full image URL, description page URL,
 * and author/license attribution from Wikimedia Commons (CORS-enabled).
 */
export async function fetchCommonsImage(fileOrUrl, { width = 560 } = {}) {
  const fileTitle = normalizeCommonsFile(fileOrUrl);
  if (!fileTitle) return null;

  const cacheKey = `${fileTitle}::${width}`;
  if (commonsCache.has(cacheKey)) return commonsCache.get(cacheKey);

  const encodedTitle = encodeURIComponent(fileTitle.replace(/ /g, '_'));
  const fallbackPageUrl = `https://commons.wikimedia.org/wiki/${encodedTitle}`;
  const endpoint =
    `https://commons.wikimedia.org/w/api.php?action=query` +
    `&titles=${encodeURIComponent(fileTitle)}` +
    `&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=${width}` +
    `&format=json&origin=*`;

  try {
    const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const pages = data?.query?.pages || {};
    const page = Object.values(pages)[0];

    if (!page || page.missing !== undefined || !page.imageinfo?.length) {
      const missingResult = {
        exists: false,
        fileTitle,
        thumbUrl: null,
        fullUrl: null,
        pageUrl: fallbackPageUrl,
        artist: '',
        license: '',
        date: '',
      };
      commonsCache.set(cacheKey, missingResult);
      return missingResult;
    }

    const info = page.imageinfo[0];
    const meta = info.extmetadata || {};

    const result = {
      exists: true,
      fileTitle,
      thumbUrl: info.thumburl || info.url || null,
      fullUrl: info.url || info.thumburl || null,
      pageUrl: info.descriptionurl || fallbackPageUrl,
      artist: stripHtml(meta.Artist?.value || meta.Credit?.value || ''),
      license: stripHtml(meta.LicenseShortName?.value || ''),
      date: stripHtml(meta.DateTimeOriginal?.value || ''),
    };

    commonsCache.set(cacheKey, result);
    return result;
  } catch {
    const fallback = {
      exists: false,
      fileTitle,
      thumbUrl: null,
      fullUrl: null,
      pageUrl: fallbackPageUrl,
      artist: '',
      license: '',
      date: '',
    };
    commonsCache.set(cacheKey, fallback);
    return fallback;
  }
}
