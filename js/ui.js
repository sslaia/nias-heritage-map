import { t, pickLang, getLang } from './i18n.js';
import { fetchNiasWikipediaSummary } from './wikipedia.js';
import { fetchCommonsImage, normalizeCommonsFile } from './commons.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function sourceTypeLabel(type) {
  switch (type) {
    case 'wikipedia': return t('sourceTypeWikipedia');
    case 'commons': return t('sourceTypeCommons');
    case 'hoho': return t('sourceTypeHoho');
    case 'wikibooks': return t('sourceTypeWikibooks');
    case 'arsip': return t('sourceTypeArsip');
    default: return type;
  }
}

export function renderSourceCardsHtml(sources = []) {
  if (!sources.length) return '';
  return `
    <div class="sources-list">
      ${sources
        .map((src) => {
          const commonsFile =
            src.type === 'commons'
              ? normalizeCommonsFile(src.commons_file || src.url)
              : null;
          return `
          <a class="source-link-card" href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">
            <div class="source-link-main">
              ${
                commonsFile
                  ? `<span class="source-commons-thumb-slot" data-commons-mini="${escapeHtml(commonsFile)}"></span>`
                  : ''
              }
              <div class="source-link-left">
                <span class="source-badge ${escapeHtml(src.type)}">${escapeHtml(sourceTypeLabel(src.type))}</span>
                <span class="source-label">${escapeHtml(src.label)}</span>
              </div>
            </div>
            <span aria-hidden="true">↗</span>
          </a>
        `;
        })
        .join('')}
    </div>
  `;
}

export function renderMediaGalleryHtml(media = []) {
  if (!media?.length) return '';
  const lang = getLang();

  return `
    <div class="media-gallery">
      ${media
        .map((item, idx) => {
          const fileTitle = normalizeCommonsFile(item.commons_file || item.url);
          const caption = typeof item.caption === 'string' ? item.caption : pickLang(item.caption, lang);
          const fallbackUrl =
            item.url ||
            (fileTitle
              ? `https://commons.wikimedia.org/wiki/${encodeURIComponent(fileTitle.replace(/ /g, '_'))}`
              : 'https://commons.wikimedia.org/');

          return `
            <figure
              class="commons-media-card"
              data-commons-file="${escapeHtml(fileTitle || '')}"
              data-media-idx="${idx}"
              data-caption="${escapeHtml(caption)}"
            >
              <button
                type="button"
                class="commons-thumb-btn"
                data-lightbox-trigger
                disabled
                aria-label="${escapeHtml(t('mediaOpenPreview'))}"
              >
                <div class="commons-thumb-placeholder">
                  <span>${escapeHtml(t('mediaLoading'))}</span>
                </div>
              </button>
              <figcaption class="commons-media-caption">
                ${caption ? `<p class="commons-caption-text">${escapeHtml(caption)}</p>` : ''}
                <div class="commons-media-footer">
                  <span class="commons-attribution" data-commons-attr></span>
                  <a
                    class="commons-page-link"
                    href="${escapeHtml(fallbackUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-commons-link
                  >
                    ${escapeHtml(t('sourceTypeCommons'))} ↗
                  </a>
                </div>
              </figcaption>
            </figure>
          `;
        })
        .join('')}
    </div>
  `;
}

export async function hydrateCommonsMedia(container) {
  if (!container) return;

  // 1. Hydrate full archival photo gallery cards
  const cards = Array.from(container.querySelectorAll('.commons-media-card[data-commons-file]'));
  await Promise.all(
    cards.map(async (card) => {
      const fileTitle = card.dataset.commonsFile;
      if (!fileTitle) return;

      const info = await fetchCommonsImage(fileTitle, { width: 560 });
      if (!card.isConnected) return;

      const btn = card.querySelector('[data-lightbox-trigger]');
      const attrEl = card.querySelector('[data-commons-attr]');
      const linkEl = card.querySelector('[data-commons-link]');

      if (info?.pageUrl && linkEl) {
        linkEl.href = info.pageUrl;
      }

      if (info?.exists && info.thumbUrl) {
        btn.disabled = false;
        btn.innerHTML = `
          <img class="commons-thumb-img" src="${escapeHtml(info.thumbUrl)}" alt="${escapeHtml(card.dataset.caption || info.fileTitle)}" loading="lazy" />
          <span class="commons-zoom-pill">${escapeHtml(t('mediaEnlarge'))}</span>
        `;

        const credits = [info.artist, info.license].filter(Boolean).join(' · ');
        if (attrEl) attrEl.textContent = credits || info.fileTitle.replace(/^File:/i, '');

        btn.addEventListener('click', () => {
          openMediaLightbox({
            imageUrl: info.fullUrl || info.thumbUrl,
            caption: card.dataset.caption || info.fileTitle.replace(/^File:/i, ''),
            attribution: credits,
            pageUrl: info.pageUrl,
          });
        });
      } else {
        btn.disabled = true;
        btn.innerHTML = `
          <div class="commons-thumb-placeholder unavailable">
            <span>${escapeHtml(t('mediaUnavailable'))}</span>
          </div>
        `;
        if (attrEl) attrEl.textContent = fileTitle.replace(/^File:/i, '');
      }
    })
  );

  // 2. Hydrate compact mini-thumbnails inside type:"commons" source links
  const miniSlots = Array.from(container.querySelectorAll('[data-commons-mini]'));
  await Promise.all(
    miniSlots.map(async (slot) => {
      const fileTitle = slot.dataset.commonsMini;
      if (!fileTitle) return;
      const info = await fetchCommonsImage(fileTitle, { width: 120 });
      if (!slot.isConnected || !info?.exists || !info.thumbUrl) return;
      slot.innerHTML = `<img class="source-commons-mini-img" src="${escapeHtml(info.thumbUrl)}" alt="" loading="lazy" />`;
      slot.classList.add('loaded');
    })
  );
}

export function openMediaLightbox({ imageUrl, caption, attribution, pageUrl }) {
  const modal = document.getElementById('media-lightbox');
  const imgEl = document.getElementById('lightbox-img');
  const captionEl = document.getElementById('lightbox-caption');
  const creditEl = document.getElementById('lightbox-credit');
  const linkEl = document.getElementById('lightbox-commons-link');
  if (!modal || !imgEl) return;

  imgEl.src = imageUrl;
  imgEl.alt = caption || '';
  captionEl.textContent = caption || '';
  creditEl.textContent = attribution || '';
  if (linkEl) {
    linkEl.href = pageUrl || 'https://commons.wikimedia.org/';
    linkEl.textContent = `${t('mediaViewOnCommons')} ↗`;
  }

  modal.classList.remove('hidden');
}

export function closeMediaLightbox() {
  const modal = document.getElementById('media-lightbox');
  const imgEl = document.getElementById('lightbox-img');
  if (!modal) return;
  modal.classList.add('hidden');
  if (imgEl) imgEl.src = '';
}

export function bindLightboxEvents() {
  const modal = document.getElementById('media-lightbox');
  const closeBtn = document.getElementById('btn-close-lightbox');

  closeBtn?.addEventListener('click', closeMediaLightbox);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeMediaLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
      closeMediaLightbox();
    }
  });
}

export function applyStaticTranslations(terrainEnabled) {
  document.getElementById('app-title').textContent = t('appTitle');
  document.getElementById('app-subtitle').textContent = t('appSubtitle');
  document.getElementById('search-input').placeholder = t('searchPlaceholder');
  document.getElementById('label-timeline').textContent = t('timelineToggle');
  document.getElementById('label-terrain').textContent = terrainEnabled ? t('terrain3D') : t('terrain2D');
  document.getElementById('label-reset').textContent = t('resetView');
  document.getElementById('tab-layers').textContent = t('tabLayers');
  document.getElementById('tab-personages').textContent = t('tabPersonages');
  document.getElementById('layers-intro').textContent = t('layersIntro');
  document.getElementById('personages-intro').textContent = t('personagesIntro');
  document.getElementById('legend-title').textContent = t('mapLegendTitle');
  document.getElementById('legend-building').textContent = t('legendBuilding');
  document.getElementById('legend-route').textContent = t('legendRoute');

  const drawerTitleEl = document.getElementById('sidebar-drawer-title');
  if (drawerTitleEl) drawerTitleEl.textContent = t('toggleSidebar');
  const closeSidebarLabelEl = document.getElementById('label-close-sidebar');
  if (closeSidebarLabelEl) closeSidebarLabelEl.textContent = t('closePanel');
  const closeSidebarBtn = document.getElementById('btn-close-sidebar');
  if (closeSidebarBtn) {
    closeSidebarBtn.setAttribute('aria-label', t('closeSidebar'));
    closeSidebarBtn.title = t('closeSidebar');
  }
  const toggleSidebarBtn = document.getElementById('btn-toggle-sidebar');
  if (toggleSidebarBtn) {
    toggleSidebarBtn.title = t('toggleSidebar');
  }
  const langToggleBtn = document.getElementById('btn-lang-toggle');
  if (langToggleBtn) {
    langToggleBtn.setAttribute('aria-label', t('languageLabel'));
    langToggleBtn.title = t('languageLabel');
  }
  const langMenuEl = document.getElementById('lang-menu');
  if (langMenuEl) {
    langMenuEl.setAttribute('aria-label', t('languageLabel'));
  }

  const noticeEl = document.getElementById('nia-notice');
  const noticeText = t('niaTranslationNotice');
  if (noticeText) {
    noticeEl.textContent = noticeText;
    noticeEl.classList.remove('hidden');
  } else {
    noticeEl.classList.add('hidden');
  }
}

export function renderLayersPanel({
  layers,
  activeLayerIds,
  places,
  itineraries = [],
  onToggleLayer,
  onStartItinerary,
}) {
  const container = document.getElementById('layers-list');
  const lang = getLang();

  container.innerHTML = layers
    .map((layer) => {
      const checked = activeLayerIds.has(layer.id);
      const isItinerariesLayer = layer.kind === 'itineraries';
      const count = isItinerariesLayer
        ? itineraries.length
        : places.features.filter((f) => (f.properties.layers || []).includes(layer.id)).length;
      const countText = isItinerariesLayer
        ? t('itinerariesCount', { count })
        : t('placesCount', { count });

      const itinerariesHtml =
        isItinerariesLayer && checked && itineraries.length
          ? `
            <div class="layer-itineraries-list">
              ${itineraries
                .map(
                  (itin) => `
                  <div class="layer-itinerary-item" style="border-left-color:${escapeHtml(itin.color || layer.color || '#B45309')}">
                    <span class="journey-year-badge">${escapeHtml(itin.year)}</span>
                    <h4 class="layer-itinerary-title">${escapeHtml(pickLang(itin.title, lang))}</h4>
                    <p class="layer-itinerary-subtitle">${escapeHtml(pickLang(itin.subtitle, lang))}</p>
                    <button class="primary-btn compact-btn" type="button" data-itinerary-id="${escapeHtml(itin.id)}">
                      ${escapeHtml(t('startJourney'))}
                    </button>
                  </div>
                `
                )
                .join('')}
            </div>
          `
          : '';

      return `
        <article class="layer-card ${checked ? '' : 'inactive'} ${isItinerariesLayer ? 'layer-card-itineraries' : ''}">
          <div class="layer-header">
            <div class="layer-title-wrap">
              <span class="layer-dot" style="background:${escapeHtml(layer.color)}"></span>
              <div>
                <h3 class="layer-name">${escapeHtml(pickLang(layer.name, lang))}</h3>
                <div class="layer-meta">
                  <span>${escapeHtml(layer.era)}</span>
                  <span>·</span>
                  <span>${escapeHtml(countText)}</span>
                </div>
              </div>
            </div>
            <label class="switch" aria-label="${escapeHtml(pickLang(layer.name, lang))}">
              <input type="checkbox" data-layer-id="${escapeHtml(layer.id)}" ${checked ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>
          <p class="layer-desc">${escapeHtml(pickLang(layer.description, lang))}</p>
          ${itinerariesHtml}
          ${
            layer.sources?.length
              ? `
                <details class="layer-sources-details">
                  <summary>${escapeHtml(t('layerSourcesToggle'))} (${layer.sources.length})</summary>
                  <div class="layer-sources-list">
                    ${renderSourceCardsHtml(layer.sources)}
                  </div>
                </details>
              `
              : ''
          }
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('input[data-layer-id]').forEach((input) => {
    input.addEventListener('change', () => {
      onToggleLayer(input.dataset.layerId, input.checked);
    });
  });

  container.querySelectorAll('button[data-itinerary-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      onStartItinerary?.(btn.dataset.itineraryId);
    });
  });

  hydrateCommonsMedia(container);
}

export function renderPersonagesPanel({
  categories = [],
  personages = [],
  activeCategory = 'all',
  selectedPersonageId = null,
  places,
  onSelectCategory,
  onSelectPersonage,
}) {
  const filtersEl = document.getElementById('personage-filters');
  const listEl = document.getElementById('personages-list');
  if (!filtersEl || !listEl) return;

  const lang = getLang();
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  filtersEl.innerHTML = categories
    .map((cat) => {
      const count =
        cat.id === 'all'
          ? personages.length
          : personages.filter((p) => p.category === cat.id).length;
      const isActive = cat.id === activeCategory;
      return `
        <button
          type="button"
          class="category-pill ${isActive ? 'active' : ''}"
          data-personage-cat="${escapeHtml(cat.id)}"
          aria-pressed="${String(isActive)}"
        >
          <span>${escapeHtml(pickLang(cat.label, lang))}</span>
          <span class="category-pill-count">${count}</span>
        </button>
      `;
    })
    .join('');

  filtersEl.querySelectorAll('button[data-personage-cat]').forEach((btn) => {
    btn.addEventListener('click', () => onSelectCategory(btn.dataset.personageCat));
  });

  const filtered =
    activeCategory === 'all'
      ? personages
      : personages.filter((p) => p.category === activeCategory);

  if (!filtered.length) {
    listEl.innerHTML = `<p class="panel-empty">${escapeHtml(t('personagesEmpty'))}</p>`;
    return;
  }

  const placeNameMap = new Map(
    (places?.features || []).map((f) => [f.properties.id, f.properties.name_nia])
  );

  listEl.innerHTML = filtered
    .map((person) => {
      const cat = categoryMap.get(person.category);
      const catLabel = cat ? pickLang(cat.label, lang) : person.category;
      const isSelected = person.id === selectedPersonageId;
      const linkedPlaceNames = (person.place_ids || [])
        .map((id) => placeNameMap.get(id))
        .filter(Boolean);

      return `
        <article class="personage-card ${isSelected ? 'selected' : ''}" data-personage-id="${escapeHtml(person.id)}" tabindex="0" role="button">
          <div class="personage-card-top">
            <span class="personage-cat-badge cat-${escapeHtml(person.category || 'notable')}">${escapeHtml(catLabel)}</span>
            ${person.lifespan ? `<span class="personage-lifespan">${escapeHtml(person.lifespan)}</span>` : ''}
          </div>
          <h3 class="personage-name">${escapeHtml(person.name)}</h3>
          ${person.role ? `<p class="personage-role">${escapeHtml(pickLang(person.role, lang))}</p>` : ''}
          <p class="personage-bio-preview">${escapeHtml(pickLang(person.bio, lang))}</p>
          <div class="personage-card-footer">
            <div class="personage-places-chips">
              ${linkedPlaceNames
                .slice(0, 3)
                .map((name) => `<span class="personage-mini-chip">${escapeHtml(name)}</span>`)
                .join('')}
            </div>
            <span class="personage-open-link">${escapeHtml(t('personageViewProfile'))} →</span>
          </div>
        </article>
      `;
    })
    .join('');

  listEl.querySelectorAll('.personage-card[data-personage-id]').forEach((card) => {
    const activate = () => {
      const person = personages.find((p) => p.id === card.dataset.personageId);
      if (person) onSelectPersonage(person);
    };
    card.addEventListener('click', activate);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    });
  });
}

export function renderJourneyPlayer({ itinerary, stepIndex, onStepChange, onExit }) {
  const catalogEl = document.getElementById('layers-catalog');
  const playerEl = document.getElementById('journey-player');
  const lang = getLang();

  if (!itinerary) {
    catalogEl?.classList.remove('hidden');
    playerEl?.classList.add('hidden');
    if (playerEl) playerEl.innerHTML = '';
    return;
  }

  catalogEl?.classList.add('hidden');
  playerEl?.classList.remove('hidden');

  const stop = itinerary.stops[stepIndex];
  const total = itinerary.stops.length;

  playerEl.innerHTML = `
    <button class="journey-back-btn" id="btn-exit-journey">← ${escapeHtml(t('exitJourney'))}</button>
    <div class="journey-header-box">
      <span class="journey-year-badge">${escapeHtml(itinerary.year)}</span>
      <h3>${escapeHtml(pickLang(itinerary.title, lang))}</h3>
      <p class="journey-summary">${escapeHtml(pickLang(itinerary.summary, lang))}</p>
    </div>

    <div class="stop-dots">
      ${itinerary.stops
        .map(
          (s, idx) => `
          <button class="stop-dot-btn ${idx === stepIndex ? 'active' : ''}" data-step-idx="${idx}">
            ${s.step}. ${escapeHtml(s.short_label || s.place_id || '')}
          </button>
        `
        )
        .join('')}
    </div>

    <div class="stop-card">
      <div class="stop-date">${escapeHtml(stop.date_label)} · ${escapeHtml(t('stepIndicator', { current: stepIndex + 1, total }))}</div>
      <h4>${escapeHtml(pickLang(stop.title, lang))}</h4>
      <p class="stop-narrative">${escapeHtml(pickLang(stop.narrative, lang))}</p>

      ${
        stop.media?.length
          ? `
            <div class="stop-media-wrap">
              <div class="detail-section-title">${escapeHtml(t('mediaSectionTitle'))}</div>
              ${renderMediaGalleryHtml(stop.media)}
            </div>
          `
          : ''
      }

      ${
        stop.critical_reading
          ? `
            <div class="critical-box" style="margin-bottom: 12px;">
              <div class="critical-box-title">${escapeHtml(t('criticalReadingTitle'))}</div>
              <p>${escapeHtml(pickLang(stop.critical_reading, lang))}</p>
            </div>
          `
          : ''
      }

      ${stop.sources?.length ? renderSourceCardsHtml(stop.sources) : ''}

      <div class="stop-nav">
        <button class="secondary-btn" id="btn-prev-stop" ${stepIndex === 0 ? 'disabled' : ''}>
          ← ${escapeHtml(t('prevStop'))}
        </button>
        <button class="secondary-btn" id="btn-next-stop" ${stepIndex === total - 1 ? 'disabled' : ''}>
          ${escapeHtml(t('nextStop'))} →
        </button>
      </div>
    </div>

    ${
      itinerary.route_note
        ? `<p class="route-note"><strong>${escapeHtml(t('routeDisclaimer'))}:</strong> ${escapeHtml(pickLang(itinerary.route_note, lang))}</p>`
        : ''
    }
  `;

  document.getElementById('btn-exit-journey').addEventListener('click', onExit);
  document.getElementById('btn-prev-stop').addEventListener('click', () => {
    if (stepIndex > 0) onStepChange(stepIndex - 1);
  });
  document.getElementById('btn-next-stop').addEventListener('click', () => {
    if (stepIndex < total - 1) onStepChange(stepIndex + 1);
  });
  playerEl.querySelectorAll('button[data-step-idx]').forEach((btn) => {
    btn.addEventListener('click', () => onStepChange(Number(btn.dataset.stepIdx)));
  });

  hydrateCommonsMedia(playerEl);
}

export async function renderPlaceDetail({ feature, buildings, onZoomBuilding }) {
  const panel = document.getElementById('detail-panel');
  const titleEl = document.getElementById('detail-title');
  const pronEl = document.getElementById('detail-pronunciation');
  const badgeEl = document.getElementById('detail-precision-badge');
  const contentEl = document.getElementById('detail-content');
  const lang = getLang();

  if (!feature) {
    panel.classList.add('hidden');
    return;
  }

  const p = feature.properties;
  panel.classList.remove('hidden');

  titleEl.textContent = p.name_nia;
  pronEl.textContent = p.pronunciation ? `${t('pronunciationLabel')}: /${p.pronunciation}/` : '';

  badgeEl.className = `precision-badge ${p.precision || ''}`;
  badgeEl.textContent =
    p.precision === 'exact'
      ? t('precisionExact')
      : p.precision === 'historical_site'
      ? t('precisionHistorical')
      : t('precisionApproximate');

  const placeBuildings = buildings.features.filter((b) => b.properties.place_id === p.id);
  const combinedMedia = [
    ...(p.media || []),
    ...placeBuildings.flatMap((b) => b.properties.media || []),
  ];

  contentEl.innerHTML = `
    ${
      p.alt_names?.length
        ? `
          <div>
            <div class="detail-section-title">${escapeHtml(t('altNamesLabel'))}</div>
            <div class="alt-names-row">
              ${p.alt_names.map((n) => `<span class="alt-name-chip">${escapeHtml(n)}</span>`).join('')}
            </div>
          </div>
        `
        : ''
    }

    <p class="detail-summary">${escapeHtml(pickLang(p.summary, lang))}</p>

    ${
      combinedMedia.length
        ? `
          <section class="detail-section">
            <h3 class="detail-section-title">${escapeHtml(t('mediaSectionTitle'))}</h3>
            ${renderMediaGalleryHtml(combinedMedia)}
          </section>
        `
        : ''
    }

    ${
      p.critical_note
        ? `
          <div class="critical-box">
            <div class="critical-box-title">${escapeHtml(t('criticalNoteTitle'))}</div>
            <p>${escapeHtml(pickLang(p.critical_note, lang))}</p>
          </div>
        `
        : ''
    }

    ${
      placeBuildings.length
        ? `
          <section class="detail-section">
            <h3 class="detail-section-title">${escapeHtml(t('buildingsSectionTitle'))}</h3>
            ${placeBuildings
              .map((b) => {
                const bp = b.properties;
                const statusLabel = bp.status === 'extant' ? t('buildingExtant') : t('buildingHistorical');
                return `
                  <div class="building-item">
                    <div>
                      <span class="building-status ${escapeHtml(bp.status)}">${escapeHtml(statusLabel)}</span>
                      <h5>${escapeHtml(bp.name_nia)}</h5>
                      <p>${escapeHtml(pickLang(bp.description, lang))}</p>
                    </div>
                    <button class="mini-zoom-btn" data-zoom-bldg="${escapeHtml(bp.id)}">
                      ${escapeHtml(t('zoomToBuilding'))}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </section>
        `
        : ''
    }

    ${
      p.nia_wiki_title
        ? `
          <section class="detail-section">
            <h3 class="detail-section-title">${escapeHtml(t('wikiSectionTitle'))}</h3>
            <div id="wiki-live-slot">
              <p class="wiki-extract">${escapeHtml(t('wikiLoading'))}</p>
            </div>
          </section>
        `
        : ''
    }

    ${
      p.sources?.length
        ? `
          <section class="detail-section">
            <h3 class="detail-section-title">${escapeHtml(t('sourcesSectionTitle'))}</h3>
            ${renderSourceCardsHtml(p.sources)}
          </section>
        `
        : ''
    }
  `;

  contentEl.querySelectorAll('button[data-zoom-bldg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bldg = buildings.features.find((b) => b.properties.id === btn.dataset.zoomBldg);
      if (bldg && onZoomBuilding) onZoomBuilding(bldg);
    });
  });

  // Hydrate Wikimedia Commons thumbnails & lightbox handlers
  hydrateCommonsMedia(contentEl);

  // Live fetch from nia.wikipedia.org
  if (p.nia_wiki_title) {
    const activePlaceId = p.id;
    const wiki = await fetchNiasWikipediaSummary(p.nia_wiki_title);
    const slot = document.getElementById('wiki-live-slot');
    // Guard against race conditions if user clicked another place while loading
    if (!slot || titleEl.textContent !== p.name_nia || !activePlaceId) return;

    if (wiki && wiki.extract) {
      slot.innerHTML = `
        <div class="wiki-card-body">
          ${wiki.thumbnail ? `<img class="wiki-thumb" src="${escapeHtml(wiki.thumbnail)}" alt="${escapeHtml(wiki.title)}" />` : ''}
          <div>
            <p class="wiki-extract">${escapeHtml(wiki.extract)}</p>
            <a class="wiki-link" href="${escapeHtml(wiki.url)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(t('wikiReadMore'))}
            </a>
          </div>
        </div>
      `;
    } else if (wiki) {
      slot.innerHTML = `
        <p class="wiki-extract">${escapeHtml(t('wikiUnavailable'))}</p>
        <a class="wiki-link" href="${escapeHtml(wiki.url)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(t('wikiReadMore'))}
        </a>
      `;
    }
  }
}

export async function renderPersonageDetail({
  personage,
  categories = [],
  places,
  itineraries = [],
  onSelectPlace,
  onStartItinerary,
}) {
  const panel = document.getElementById('detail-panel');
  const titleEl = document.getElementById('detail-title');
  const pronEl = document.getElementById('detail-pronunciation');
  const badgeEl = document.getElementById('detail-precision-badge');
  const contentEl = document.getElementById('detail-content');
  const lang = getLang();

  if (!personage) {
    panel.classList.add('hidden');
    return;
  }

  panel.classList.remove('hidden');

  const catObj = categories.find((c) => c.id === personage.category);
  const catLabel = catObj ? pickLang(catObj.label, lang) : personage.category || '';

  badgeEl.className = `precision-badge personage-cat-badge cat-${personage.category || 'notable'}`;
  badgeEl.textContent = catLabel;

  titleEl.textContent = personage.name;
  pronEl.textContent = [pickLang(personage.role, lang), personage.lifespan].filter(Boolean).join(' · ');

  const relatedPlaces = (personage.place_ids || [])
    .map((pid) => places?.features.find((f) => f.properties.id === pid))
    .filter(Boolean);

  const relatedItineraries = (personage.itinerary_ids || [])
    .map((iid) => itineraries.find((i) => i.id === iid))
    .filter(Boolean);

  contentEl.innerHTML = `
    ${
      personage.alt_names?.length
        ? `
          <div>
            <div class="detail-section-title">${escapeHtml(t('personageAltNames'))}</div>
            <div class="alt-names-row">
              ${personage.alt_names.map((n) => `<span class="alt-name-chip">${escapeHtml(n)}</span>`).join('')}
            </div>
          </div>
        `
        : ''
    }

    <p class="detail-summary">${escapeHtml(pickLang(personage.bio, lang))}</p>

    ${
      personage.media?.length
        ? `
          <section class="detail-section">
            <h3 class="detail-section-title">${escapeHtml(t('mediaSectionTitle'))}</h3>
            ${renderMediaGalleryHtml(personage.media)}
          </section>
        `
        : ''
    }

    ${
      personage.critical_note
        ? `
          <div class="critical-box">
            <div class="critical-box-title">${escapeHtml(t('criticalNoteTitle'))}</div>
            <p>${escapeHtml(pickLang(personage.critical_note, lang))}</p>
          </div>
        `
        : ''
    }

    ${
      relatedPlaces.length
        ? `
          <section class="detail-section">
            <h3 class="detail-section-title">${escapeHtml(t('personageRelatedPlaces'))}</h3>
            <div class="related-links-list">
              ${relatedPlaces
                .map(
                  (f) => `
                  <button type="button" class="related-link-btn" data-person-place="${escapeHtml(f.properties.id)}">
                    <span>${escapeHtml(f.properties.name_nia)}</span>
                    <span aria-hidden="true">→</span>
                  </button>
                `
                )
                .join('')}
            </div>
          </section>
        `
        : ''
    }

    ${
      relatedItineraries.length
        ? `
          <section class="detail-section">
            <h3 class="detail-section-title">${escapeHtml(t('personageRelatedItineraries'))}</h3>
            <div class="related-links-list">
              ${relatedItineraries
                .map(
                  (itin) => `
                  <button type="button" class="related-link-btn itinerary-link" data-person-itin="${escapeHtml(itin.id)}">
                    <span>${escapeHtml(pickLang(itin.title, lang))}</span>
                    <span aria-hidden="true">→</span>
                  </button>
                `
                )
                .join('')}
            </div>
          </section>
        `
        : ''
    }

    ${
      personage.nia_wiki_title
        ? `
          <section class="detail-section">
            <h3 class="detail-section-title">${escapeHtml(t('wikiSectionTitle'))}</h3>
            <div id="wiki-live-slot">
              <p class="wiki-extract">${escapeHtml(t('wikiLoading'))}</p>
            </div>
          </section>
        `
        : ''
    }

    ${
      personage.sources?.length
        ? `
          <section class="detail-section">
            <h3 class="detail-section-title">${escapeHtml(t('sourcesSectionTitle'))}</h3>
            ${renderSourceCardsHtml(personage.sources)}
          </section>
        `
        : ''
    }
  `;

  contentEl.querySelectorAll('button[data-person-place]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = places?.features.find((item) => item.properties.id === btn.dataset.personPlace);
      if (f && onSelectPlace) onSelectPlace(f);
    });
  });

  contentEl.querySelectorAll('button[data-person-itin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (onStartItinerary) onStartItinerary(btn.dataset.personItin);
    });
  });

  hydrateCommonsMedia(contentEl);

  if (personage.nia_wiki_title) {
    const wiki = await fetchNiasWikipediaSummary(personage.nia_wiki_title);
    const slot = document.getElementById('wiki-live-slot');
    if (!slot || titleEl.textContent !== personage.name) return;

    if (wiki && wiki.extract) {
      slot.innerHTML = `
        <div class="wiki-card-body">
          ${wiki.thumbnail ? `<img class="wiki-thumb" src="${escapeHtml(wiki.thumbnail)}" alt="${escapeHtml(wiki.title)}" />` : ''}
          <div>
            <p class="wiki-extract">${escapeHtml(wiki.extract)}</p>
            <a class="wiki-link" href="${escapeHtml(wiki.url)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(t('wikiReadMore'))}
            </a>
          </div>
        </div>
      `;
    } else if (wiki) {
      slot.innerHTML = `
        <p class="wiki-extract">${escapeHtml(t('wikiUnavailable'))}</p>
        <a class="wiki-link" href="${escapeHtml(wiki.url)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(t('wikiReadMore'))}
        </a>
      `;
    }
  }
}
