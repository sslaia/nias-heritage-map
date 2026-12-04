import { loadTranslations, setLang, getLang, t } from './i18n.js';
import { HeritageMap } from './map.js';
import { searchHeritage } from './search.js';
import { HistoryTimeline } from './timeline.js';
import {
  applyStaticTranslations,
  renderLayersPanel,
  renderJourneysCatalog,
  renderJourneyPlayer,
  renderPlaceDetail,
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
  selectedPlace: null,
  terrainEnabled: true,
  timeline: null,
};

let heritageMap;
let historyTimeline;
let activateSidebarTab;

async function init() {
  await loadTranslations();

  const [layersData, placesData, buildingsData, itinIndexData, timelineData] = await Promise.all([
    fetch('./data/layers.json').then((r) => r.json()),
    fetch('./data/places.geojson').then((r) => r.json()),
    fetch('./data/buildings.geojson').then((r) => r.json()),
    fetch('./data/itineraries/index.json').then((r) => r.json()),
    fetch('./data/timeline.json').then((r) => r.json()),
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
  historyTimeline.setData(state.timeline);
  refreshAllUI();

  await heritageMap.whenReady();
  heritageMap.setBuildingsData(state.buildings);
  heritageMap.renderPlaces(state.places, state.activeLayerIds, state.layerMap);
}

function handleTimelineEventSelect(ev) {
  if (ev.itinerary_id) {
    activateSidebarTab?.('journeys');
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

  if (ev.wiki_url) {
    window.open(ev.wiki_url, '_blank', 'noopener,noreferrer');
  }
}

function bindUiEvents() {
  // Language switcher (EN / ID / NIA)
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLang(btn.dataset.lang);
      document.querySelectorAll('.lang-btn').forEach((b) =>
        b.classList.toggle('active', b === btn)
      );
      refreshAllUI();
    });
  });

  // Tabs: History Layers vs. Itineraries
  const tabLayers = document.getElementById('tab-layers');
  const tabJourneys = document.getElementById('tab-journeys');
  const panelLayers = document.getElementById('panel-layers');
  const panelJourneys = document.getElementById('panel-journeys');

  activateSidebarTab = (tabName) => {
    const isLayers = tabName === 'layers';
    tabLayers.classList.toggle('active', isLayers);
    tabLayers.setAttribute('aria-selected', String(isLayers));
    tabJourneys.classList.toggle('active', !isLayers);
    tabJourneys.setAttribute('aria-selected', String(!isLayers));
    panelLayers.classList.toggle('hidden', !isLayers);
    panelJourneys.classList.toggle('hidden', isLayers);
  };

  tabLayers.addEventListener('click', () => activateSidebarTab('layers'));
  tabJourneys.addEventListener('click', () => activateSidebarTab('journeys'));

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
    heritageMap.setSelectedPlace(null);
    renderPlaceDetail({ feature: null, buildings: state.buildings });
  });

  // Mobile sidebar toggle
  const sidebar = document.getElementById('sidebar');
  document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
    sidebar.classList.toggle('open');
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
        } else if (picked.kind === 'itinerary') {
          activateSidebarTab('journeys');
          startItinerary(picked.id);
        }
      });
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) {
      searchResults.classList.add('hidden');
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

function selectPlace(feature, { fly = true, syncTimeline = true } = {}) {
  state.selectedPlace = feature;
  heritageMap.setSelectedPlace(feature.properties.id);
  if (fly) heritageMap.flyToPlace(feature);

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

async function startItinerary(itineraryId) {
  let itin = state.loadedItineraries.get(itineraryId);
  if (!itin) {
    const meta = state.itinerariesIndex.find((i) => i.id === itineraryId);
    if (!meta) return;
    itin = await fetch(`./${meta.file}`).then((r) => r.json());
    state.loadedItineraries.set(itineraryId, itin);
  }

  // Ensure layers used by this itinerary are enabled
  for (const lid of itin.layers || []) {
    state.activeLayerIds.add(lid);
  }
  refreshLayersUI();
  heritageMap.renderPlaces(state.places, state.activeLayerIds, state.layerMap);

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
    selectPlace(placeFeature, { fly: false, syncTimeline: false });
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
    onToggleLayer: (layerId, isChecked) => {
      if (isChecked) state.activeLayerIds.add(layerId);
      else state.activeLayerIds.delete(layerId);
      heritageMap.renderPlaces(state.places, state.activeLayerIds, state.layerMap);
      refreshLayersUI();
    },
  });
}

function refreshAllUI() {
  applyStaticTranslations(state.terrainEnabled);
  historyTimeline?.render();
  refreshLayersUI();
  renderJourneysCatalog({
    itineraries: state.itinerariesIndex,
    onStartItinerary: startItinerary,
  });
  if (state.activeItinerary) {
    renderJourneyPlayer({
      itinerary: state.activeItinerary,
      stepIndex: state.activeStopIndex,
      onStepChange: goToItineraryStop,
      onExit: exitItinerary,
    });
  }
  if (state.selectedPlace) {
    renderPlaceDetail({
      feature: state.selectedPlace,
      buildings: state.buildings,
      onZoomBuilding: (bldg) => heritageMap.flyToBuilding(bldg),
    });
  }
}

init();
