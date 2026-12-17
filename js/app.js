import { loadTranslations, setLang, getLang, t } from './i18n.js';
import { HeritageMap } from './map.js';
import { searchHeritage } from './search.js';
import { HistoryTimeline, resolveLocalizedUrl } from './timeline.js';
import {
  applyStaticTranslations,
  renderLayersPanel,
  renderPersonagesPanel,
  renderJourneyPlayer,
  renderPlaceDetail,
  renderPersonageDetail,
  bindLightboxEvents,
} from './ui.js';

const state = {
  layers: [],
  layerMap: new Map(),
  activeLayerIds: new Set(),
  places: null,
  buildings: null,
  itinerariesIndex: [],
  loadedItineraries: new Map(),
  activeItinerary: null,
  activeStopIndex: 0,
  personageCategories: [],
  personages: [],
  activePersonageCategory: 'all',
  selectedPlace: null,
  selectedPersonage: null,
  terrainEnabled: true,
  timeline: null,
};

let heritageMap;
let historyTimeline;
let activateSidebarTab;
let setSidebarOpen;

function syncLayoutOffsets() {
  const appEl = document.getElementById('app');
  const topbar = document.querySelector('.topbar');
  if (!appEl || !topbar) return;

  const topbarBottom = Math.ceil(topbar.offsetTop + topbar.offsetHeight);
  appEl.style.setProperty('--topbar-bottom', `${topbarBottom}px`);
}

function initLayoutOffsetSync() {
  syncLayoutOffsets();

  const topbar = document.querySelector('.topbar');

  if (typeof ResizeObserver !== 'undefined' && topbar) {
    const ro = new ResizeObserver(() => syncLayoutOffsets());
    ro.observe(topbar);
  }

  window.addEventListener('resize', syncLayoutOffsets);
  if (document.fonts?.ready) {
    document.fonts.ready.then(syncLayoutOffsets);
  }
}

async function init() {
  await loadTranslations();

  const [layersData, placesData, buildingsData, itinIndexData, timelineData, personagesData] = await Promise.all([
    fetch('./data/layers.json').then((r) => r.json()),
    fetch('./data/places.geojson').then((r) => r.json()),
    fetch('./data/buildings.geojson').then((r) => r.json()),
    fetch('./data/itineraries/index.json').then((r) => r.json()),
    fetch('./data/timeline.json').then((r) => r.json()),
    fetch('./data/personages.json').then((r) => r.json()),
  ]);

  state.layers = layersData.layers;
  for (const layer of state.layers) {
    state.layerMap.set(layer.id, layer);
    if (layer.defaultVisible !== false) {
      state.activeLayerIds.add(layer.id);
    }
  }
  state.places = placesData;
  state.buildings = buildingsData;
  state.itinerariesIndex = itinIndexData.itineraries;
  state.timeline = timelineData;
  state.personageCategories = personagesData.categories || [];
  state.personages = personagesData.personages || [];

  heritageMap = new HeritageMap('map', {
    onSelectPlace: (feature) => selectPlace(feature, { fly: true }),
    onSelectBuilding: (buildingId, placeId) => {
      const place = state.places.features.find((f) => f.properties.id === placeId);
      const building = state.buildings.features.find((b) => b.properties.id === buildingId);
      if (place) selectPlace(place, { fly: false });
      if (building) heritageMap.flyToBuilding(building);
    },
  });

  historyTimeline = new HistoryTimeline({
    onSelectEvent: handleTimelineEventSelect,
  });

  bindUiEvents();
  bindLightboxEvents();
  initLayoutOffsetSync();
  historyTimeline.setData(state.timeline);
  refreshAllUI();

  await heritageMap.whenReady();
  heritageMap.setBuildingsData(state.buildings);
  heritageMap.renderPlaces(state.places, state.activeLayerIds, state.layerMap);
}

function handleTimelineEventSelect(ev) {
  if (ev.itinerary_id) {
    activateSidebarTab?.('layers');
    startItinerary(ev.itinerary_id);
    return;
  }

  if (ev.place_id) {
    const place = state.places?.features.find((f) => f.properties.id === ev.place_id);
    if (place) {
      ensurePlaceLayersVisible(place);
      selectPlace(place, { fly: true, syncTimeline: false });
      return;
    }
  }

  const wikiUrl = resolveLocalizedUrl(ev.wiki_url, getLang());
  if (wikiUrl) {
    window.open(wikiUrl, '_blank', 'noopener,noreferrer');
  }
}

function bindUiEvents() {
  // Language switcher dropdown (EN / ID / NIA)
  const langDropdown = document.getElementById('lang-dropdown');
  const langToggleBtn = document.getElementById('btn-lang-toggle');
  const langMenu = document.getElementById('lang-menu');
  const langCurrentCode = document.getElementById('lang-current-code');

  const setLangMenuOpen = (open) => {
    if (!langMenu || !langToggleBtn) return;
    langMenu.classList.toggle('hidden', !open);
    langToggleBtn.setAttribute('aria-expanded', String(open));
    langToggleBtn.classList.toggle('open', open);
  };

  langToggleBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = !langMenu.classList.contains('hidden');
    setLangMenuOpen(!isOpen);
  });

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang;
      setLang(lang);
      document.querySelectorAll('.lang-btn').forEach((b) => {
        const isSelected = b === btn;
        b.classList.toggle('active', isSelected);
        b.setAttribute('aria-checked', String(isSelected));
      });
      if (langCurrentCode) {
        langCurrentCode.textContent = lang.toUpperCase();
      }
      setLangMenuOpen(false);
      refreshAllUI();
    });
  });

  // Tabs: History Layers vs. Personage
  const tabLayers = document.getElementById('tab-layers');
  const tabPersonages = document.getElementById('tab-personages');
  const panelLayers = document.getElementById('panel-layers');
  const panelPersonages = document.getElementById('panel-personages');

  activateSidebarTab = (tabName) => {
    const isLayers = tabName === 'layers';
    tabLayers.classList.toggle('active', isLayers);
    tabLayers.setAttribute('aria-selected', String(isLayers));
    tabPersonages.classList.toggle('active', !isLayers);
    tabPersonages.setAttribute('aria-selected', String(!isLayers));
    panelLayers.classList.toggle('hidden', !isLayers);
    panelPersonages.classList.toggle('hidden', isLayers);
  };

  tabLayers.addEventListener('click', () => activateSidebarTab('layers'));
  tabPersonages.addEventListener('click', () => activateSidebarTab('personages'));

  // 3D Terrain toggle
  const btnTerrain = document.getElementById('btn-terrain');
  btnTerrain.addEventListener('click', () => {
    state.terrainEnabled = !state.terrainEnabled;
    btnTerrain.classList.toggle('active', state.terrainEnabled);
    document.getElementById('label-terrain').textContent = state.terrainEnabled
      ? t('terrain3D')
      : t('terrain2D');
    heritageMap.setTerrain3D(state.terrainEnabled);
  });

  // Reset View
  document.getElementById('btn-reset-view').addEventListener('click', () => {
    heritageMap.resetView();
  });

  // Close Right Detail Drawer
  document.getElementById('btn-close-detail').addEventListener('click', () => {
    state.selectedPlace = null;
    state.selectedPersonage = null;
    heritageMap.setSelectedPlace(null);
    refreshPersonagesUI();
    renderPlaceDetail({ feature: null, buildings: state.buildings });
  });

  // Mobile sidebar drawer toggle, close button, and backdrop
  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
  const btnCloseSidebar = document.getElementById('btn-close-sidebar');

  setSidebarOpen = (open) => {
    const isOpen = Boolean(open);
    sidebar?.classList.toggle('open', isOpen);
    sidebarBackdrop?.classList.toggle('visible', isOpen);
    btnToggleSidebar?.classList.toggle('open', isOpen);
    btnToggleSidebar?.setAttribute('aria-expanded', String(isOpen));
  };

  btnToggleSidebar?.addEventListener('click', () => {
    setSidebarOpen(!sidebar?.classList.contains('open'));
  });

  btnCloseSidebar?.addEventListener('click', () => {
    setSidebarOpen(false);
  });

  sidebarBackdrop?.addEventListener('click', () => {
    setSidebarOpen(false);
  });

  // Diacritic-tolerant Search
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');

  searchInput.addEventListener('input', () => {
    const q = searchInput.value;
    if (!q.trim()) {
      searchResults.classList.add('hidden');
      searchResults.innerHTML = '';
      return;
    }

    const matches = searchHeritage(q, {
      places: state.places,
      buildings: state.buildings,
      itineraries: state.itinerariesIndex,
      personages: state.personages,
      lang: getLang(),
    });

    if (!matches.length) {
      searchResults.innerHTML = `<div class="search-result-item"><span class="search-result-meta">${t('searchNoResults')}</span></div>`;
      searchResults.classList.remove('hidden');
      return;
    }

    searchResults.innerHTML = matches
      .map(
        (m, idx) => `
        <button class="search-result-item" data-search-idx="${idx}" role="option">
          <span class="search-result-title">${m.title}</span>
          ${m.meta ? `<span class="search-result-meta">${m.meta}</span>` : ''}
        </button>
      `
      )
      .join('');
    searchResults.classList.remove('hidden');

    searchResults.querySelectorAll('[data-search-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = matches[Number(btn.dataset.searchIdx)];
        searchResults.classList.add('hidden');
        searchInput.value = '';

        if (picked.kind === 'place') {
          ensurePlaceLayersVisible(picked.feature);
          selectPlace(picked.feature, { fly: true });
        } else if (picked.kind === 'building') {
          const parentPlace = state.places.features.find((f) => f.properties.id === picked.placeId);
          if (parentPlace) {
            ensurePlaceLayersVisible(parentPlace);
            selectPlace(parentPlace, { fly: false });
          }
          heritageMap.flyToBuilding(picked.feature);
        } else if (picked.kind === 'personage') {
          activateSidebarTab('personages');
          selectPersonage(picked.personage, { fly: true });
        } else if (picked.kind === 'itinerary') {
          activateSidebarTab('layers');
          startItinerary(picked.id);
        }
      });
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) {
      searchResults.classList.add('hidden');
    }
    if (langDropdown && !e.target.closest('#lang-dropdown')) {
      setLangMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setLangMenuOpen(false);
      if (sidebar?.classList.contains('open')) {
        setSidebarOpen(false);
      }
    }
  });
}

function ensurePlaceLayersVisible(feature) {
  const layers = feature.properties.layers || [];
  let changed = false;
  for (const id of layers) {
    if (!state.activeLayerIds.has(id)) {
      state.activeLayerIds.add(id);
      changed = true;
    }
  }
  if (changed) {
    refreshLayersUI();
    heritageMap.renderPlaces(state.places, state.activeLayerIds, state.layerMap);
  }
}

function selectPlace(feature, { fly = true, syncTimeline = true, closeMobileSidebar = true } = {}) {
  state.selectedPlace = feature;
  state.selectedPersonage = null;
  refreshPersonagesUI();
  heritageMap.setSelectedPlace(feature.properties.id);
  if (fly) heritageMap.flyToPlace(feature);
  if (closeMobileSidebar && window.innerWidth <= 900) {
    setSidebarOpen?.(false);
  }

  if (syncTimeline && historyTimeline) {
    const p = feature.properties;
    if (p.timeline_id || p.year) {
      historyTimeline.focusEvent({ id: p.timeline_id, year: p.year });
    }
  }

  renderPlaceDetail({
    feature,
    buildings: state.buildings,
    onZoomBuilding: (bldg) => heritageMap.flyToBuilding(bldg),
  });
}

function selectPersonage(personage, { fly = true, closeMobileSidebar = true } = {}) {
  state.selectedPersonage = personage;
  state.selectedPlace = null;
  heritageMap.setSelectedPlace(null);
  refreshPersonagesUI();

  if (closeMobileSidebar && window.innerWidth <= 900) {
    setSidebarOpen?.(false);
  }

  if (fly && personage.place_ids?.length) {
    const primaryPlace = state.places?.features.find(
      (f) => f.properties.id === personage.place_ids[0]
    );
    if (primaryPlace) {
      ensurePlaceLayersVisible(primaryPlace);
      heritageMap.setSelectedPlace(primaryPlace.properties.id);
      heritageMap.flyToPlace(primaryPlace);
    }
  }

  if (historyTimeline && (personage.timeline_id || personage.year)) {
    historyTimeline.focusEvent({ id: personage.timeline_id, year: personage.year });
  }

  renderPersonageDetail({
    personage,
    categories: state.personageCategories,
    places: state.places,
    itineraries: state.itinerariesIndex,
    onSelectPlace: (feature) => {
      ensurePlaceLayersVisible(feature);
      selectPlace(feature, { fly: true });
    },
    onStartItinerary: (itineraryId) => {
      activateSidebarTab?.('layers');
      startItinerary(itineraryId);
    },
  });
}

async function startItinerary(itineraryId) {
  let itin = state.loadedItineraries.get(itineraryId);
  if (!itin) {
    const meta = state.itinerariesIndex.find((i) => i.id === itineraryId);
    if (!meta) return;
    itin = await fetch(`./${meta.file}`).then((r) => r.json());
    state.loadedItineraries.set(itineraryId, itin);
  }

  // Ensure the Historical Itineraries layer and layers used by this itinerary are enabled
  const itinerariesLayer = state.layers.find((l) => l.kind === 'itineraries');
  if (itinerariesLayer) state.activeLayerIds.add(itinerariesLayer.id);
  for (const lid of itin.layers || []) {
    state.activeLayerIds.add(lid);
  }
  refreshLayersUI();
  heritageMap.renderPlaces(state.places, state.activeLayerIds, state.layerMap);

  activateSidebarTab?.('layers');
  state.activeItinerary = itin;
  state.activeStopIndex = 0;
  heritageMap.showItineraryRoute(itin);

  // Move and center the timeline on this itinerary's year/event
  historyTimeline?.focusEvent({ id: itin.timeline_id, year: itin.year });

  goToItineraryStop(0);
}

function goToItineraryStop(stepIdx) {
  if (!state.activeItinerary) return;
  state.activeStopIndex = stepIdx;
  const stop = state.activeItinerary.stops[stepIdx];

  renderJourneyPlayer({
    itinerary: state.activeItinerary,
    stepIndex: stepIdx,
    onStepChange: goToItineraryStop,
    onExit: exitItinerary,
  });

  if (stop.camera) {
    heritageMap.flyToCamera(stop.camera);
  }

  // Keep timeline focused on the stop's event (falling back to itinerary year)
  historyTimeline?.focusEvent({
    id: stop.timeline_id || state.activeItinerary.timeline_id,
    year: stop.year || state.activeItinerary.year,
  });

  const placeFeature = state.places.features.find((f) => f.properties.id === stop.place_id);
  if (placeFeature) {
    selectPlace(placeFeature, { fly: false, syncTimeline: false, closeMobileSidebar: false });
  }
}

function exitItinerary() {
  state.activeItinerary = null;
  state.activeStopIndex = 0;
  heritageMap.clearItineraryRoute();
  renderJourneyPlayer({ itinerary: null });
  heritageMap.resetView();
}

function refreshLayersUI() {
  renderLayersPanel({
    layers: state.layers,
    activeLayerIds: state.activeLayerIds,
    places: state.places,
    itineraries: state.itinerariesIndex,
    onToggleLayer: (layerId, isChecked) => {
      if (isChecked) state.activeLayerIds.add(layerId);
      else state.activeLayerIds.delete(layerId);

      const toggledLayer = state.layerMap.get(layerId);
      if (toggledLayer?.kind === 'itineraries' && !isChecked && state.activeItinerary) {
        exitItinerary();
      }

      heritageMap.renderPlaces(state.places, state.activeLayerIds, state.layerMap);
      refreshLayersUI();
    },
    onStartItinerary: startItinerary,
  });
}

function refreshPersonagesUI() {
  renderPersonagesPanel({
    categories: state.personageCategories,
    personages: state.personages,
    activeCategory: state.activePersonageCategory,
    selectedPersonageId: state.selectedPersonage?.id || null,
    places: state.places,
    onSelectCategory: (catId) => {
      state.activePersonageCategory = catId;
      refreshPersonagesUI();
    },
    onSelectPersonage: (person) => selectPersonage(person, { fly: true }),
  });
}

function refreshAllUI() {
  applyStaticTranslations(state.terrainEnabled);
  historyTimeline?.render();
  refreshLayersUI();
  refreshPersonagesUI();
  if (state.activeItinerary) {
    renderJourneyPlayer({
      itinerary: state.activeItinerary,
      stepIndex: state.activeStopIndex,
      onStepChange: goToItineraryStop,
      onExit: exitItinerary,
    });
  }
  if (state.selectedPersonage) {
    renderPersonageDetail({
      personage: state.selectedPersonage,
      categories: state.personageCategories,
      places: state.places,
      itineraries: state.itinerariesIndex,
      onSelectPlace: (feature) => {
        ensurePlaceLayersVisible(feature);
        selectPlace(feature, { fly: true });
      },
      onStartItinerary: (itineraryId) => {
        activateSidebarTab?.('layers');
        startItinerary(itineraryId);
      },
    });
  } else if (state.selectedPlace) {
    renderPlaceDetail({
      feature: state.selectedPlace,
      buildings: state.buildings,
      onZoomBuilding: (bldg) => heritageMap.flyToBuilding(bldg),
    });
  }
  syncLayoutOffsets();
}

init();
