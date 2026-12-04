const DEFAULT_VIEW = {
  center: [97.66, 0.90],
  zoom: 9.2,
  pitch: 32,
  bearing: 0,
};

export class HeritageMap {
  constructor(containerId, { onSelectPlace, onSelectBuilding }) {
    this.onSelectPlace = onSelectPlace;
    this.onSelectBuilding = onSelectBuilding;
    this.placeMarkers = new Map();
    this.buildingMarkers = [];
    this.terrainEnabled = true;
    this.selectedPlaceId = null;

    this.map = new maplibregl.Map({
      container: containerId,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: DEFAULT_VIEW.center,
      zoom: DEFAULT_VIEW.zoom,
      pitch: DEFAULT_VIEW.pitch,
      bearing: DEFAULT_VIEW.bearing,
      maxPitch: 75,
      attributionControl: true,
    });

    this.map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    this.map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');
  }

  whenReady() {
    return new Promise((resolve) => {
      this.map.on('load', () => {
        this._muteDefaultPlaceLabels();
        this._setupTerrain();
        this._setupCustomLayers();
        this.map.on('zoom', () => this._updateBuildingLabelVisibility());
        resolve();
      });
    });
  }

  /**
   * Mute/hide default OSM place-name labels so authoritative Li Niha names
   * take visual priority instead of official government orthography.
   */
  _muteDefaultPlaceLabels() {
    const layers = this.map.getStyle()?.layers || [];
    for (const layer of layers) {
      if (layer.type === 'symbol') {
        const id = layer.id.toLowerCase();
        if (
          id.includes('place') ||
          id.includes('city') ||
          id.includes('town') ||
          id.includes('village') ||
          id.includes('hamlet') ||
          id.includes('settlement') ||
          id.includes('label_other')
        ) {
          try {
            this.map.setLayoutProperty(layer.id, 'visibility', 'none');
          } catch {
            // Ignore style layers that cannot be toggled
          }
        }
      }
    }
  }

  _setupTerrain() {
    this.map.addSource('terrain-dem', {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      tileSize: 256,
      encoding: 'terrarium',
      maxzoom: 14,
      attribution: 'Elevation © Mapzen / AWS Open Data',
    });

    this.map.addLayer({
      id: 'nias-hillshade',
      type: 'hillshade',
      source: 'terrain-dem',
      paint: {
        'hillshade-exaggeration': 0.35,
        'hillshade-shadow-color': '#4A3F35',
        'hillshade-highlight-color': '#FFFDF8',
      },
    });

    this.map.setTerrain({ source: 'terrain-dem', exaggeration: 1.6 });
  }

  _setupCustomLayers() {
    // 1. Historical itinerary route source & layers
    this.map.addSource('itinerary-route', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    this.map.addLayer({
      id: 'itinerary-route-casing',
      type: 'line',
      source: 'itinerary-route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#FAF7F2',
        'line-width': 7,
        'line-opacity': 0.9,
      },
    });

    this.map.addLayer({
      id: 'itinerary-route-line',
      type: 'line',
      source: 'itinerary-route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#991B1B',
        'line-width': 3.5,
        'line-dasharray': [2.2, 1.8],
      },
    });

    // 2. Village-level buildings source & 3D extrusion layers
    this.map.addSource('heritage-buildings', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    this.map.addLayer({
      id: 'buildings-3d',
      type: 'fill-extrusion',
      source: 'heritage-buildings',
      minzoom: 12,
      paint: {
        'fill-extrusion-color': ['coalesce', ['get', 'color'], '#991B1B'],
        'fill-extrusion-height': ['coalesce', ['get', 'height'], 12],
        'fill-extrusion-base': ['coalesce', ['get', 'base_height'], 0],
        'fill-extrusion-opacity': 0.88,
      },
    });

    this.map.addLayer({
      id: 'buildings-outline',
      type: 'line',
      source: 'heritage-buildings',
      minzoom: 12,
      paint: {
        'line-color': '#1E1B18',
        'line-width': 1.5,
      },
    });

    this.map.on('click', 'buildings-3d', (e) => {
      const feature = e.features?.[0];
      if (feature && this.onSelectBuilding) {
        this.onSelectBuilding(feature.properties.id, feature.properties.place_id);
      }
    });

    this.map.on('mouseenter', 'buildings-3d', () => {
      this.map.getCanvas().style.cursor = 'pointer';
    });
    this.map.on('mouseleave', 'buildings-3d', () => {
      this.map.getCanvas().style.cursor = '';
    });
  }

  setBuildingsData(buildingsGeoJson) {
    const src = this.map.getSource('heritage-buildings');
    if (src) src.setData(buildingsGeoJson);

    // Clear previous building label markers
    for (const m of this.buildingMarkers) m.remove();
    this.buildingMarkers = [];

    for (const feature of buildingsGeoJson.features) {
      const centroid = getPolygonCentroid(feature.geometry.coordinates[0]);
      const el = document.createElement('div');
      el.className = 'building-label-marker';
      el.textContent = feature.properties.name_nia;

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -10] })
        .setLngLat(centroid)
        .addTo(this.map);

      this.buildingMarkers.push(marker);
    }

    this._updateBuildingLabelVisibility();
  }

  _updateBuildingLabelVisibility() {
    const show = this.map.getZoom() >= 14.3;
    for (const marker of this.buildingMarkers) {
      marker.getElement().style.display = show ? 'block' : 'none';
    }
  }

  renderPlaces(placesGeoJson, activeLayerIds, layerMap) {
    // Remove old place markers
    for (const { marker } of this.placeMarkers.values()) {
      marker.remove();
    }
    this.placeMarkers.clear();

    for (const feature of placesGeoJson.features) {
      const p = feature.properties;
      const matchingLayers = (p.layers || []).filter((id) => activeLayerIds.has(id));
      if (matchingLayers.length === 0) continue;

      const primaryLayer = layerMap.get(matchingLayers[0]);
      const dotColor = primaryLayer?.color || '#B45309';

      const el = document.createElement('div');
      el.className = 'nias-marker';
      if (p.id === this.selectedPlaceId) el.classList.add('selected');

      el.innerHTML = `
        <span class="nias-marker-dot" style="background:${dotColor}"></span>
        <span class="nias-marker-label">${escapeHtml(p.name_nia)}</span>
      `;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onSelectPlace) this.onSelectPlace(feature);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'left' })
        .setLngLat(feature.geometry.coordinates)
        .addTo(this.map);

      this.placeMarkers.set(p.id, { marker, el, feature });
    }
  }

  setSelectedPlace(placeId) {
    this.selectedPlaceId = placeId;
    for (const [id, item] of this.placeMarkers.entries()) {
      item.el.classList.toggle('selected', id === placeId);
    }
  }

  showItineraryRoute(itinerary) {
    const src = this.map.getSource('itinerary-route');
    if (!src) return;
    src.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: itinerary.route,
          properties: { id: itinerary.id },
        },
      ],
    });
  }

  clearItineraryRoute() {
    const src = this.map.getSource('itinerary-route');
    if (!src) return;
    src.setData({ type: 'FeatureCollection', features: [] });
  }

  setTerrain3D(enabled) {
    this.terrainEnabled = enabled;
    if (enabled) {
      this.map.setTerrain({ source: 'terrain-dem', exaggeration: 1.6 });
      if (this.map.getPitch() < 20) {
        this.map.easeTo({ pitch: 45, duration: 600 });
      }
    } else {
      this.map.setTerrain(null);
      this.map.easeTo({ pitch: 0, bearing: 0, duration: 600 });
    }
  }

  resetView() {
    this.map.flyTo({
      center: DEFAULT_VIEW.center,
      zoom: DEFAULT_VIEW.zoom,
      pitch: this.terrainEnabled ? DEFAULT_VIEW.pitch : 0,
      bearing: 0,
      duration: 1100,
    });
  }

  flyToPlace(feature) {
    this.map.flyTo({
      center: feature.geometry.coordinates,
      zoom: 13.8,
      pitch: this.terrainEnabled ? 50 : 0,
      bearing: 0,
      duration: 1100,
    });
  }

  flyToBuilding(buildingFeature) {
    const centroid = getPolygonCentroid(buildingFeature.geometry.coordinates[0]);
    this.map.flyTo({
      center: centroid,
      zoom: 16.8,
      pitch: this.terrainEnabled ? 62 : 0,
      bearing: 22,
      duration: 1100,
    });
  }

  flyToCamera(camera) {
    this.map.flyTo({
      center: camera.center,
      zoom: camera.zoom ?? 14,
      pitch: this.terrainEnabled ? (camera.pitch ?? 50) : 0,
      bearing: this.terrainEnabled ? (camera.bearing ?? 0) : 0,
      duration: 1300,
    });
  }
}

function getPolygonCentroid(ring) {
  let lng = 0;
  let lat = 0;
  const count = ring.length - 1;
  for (let i = 0; i < count; i++) {
    lng += ring[i][0];
    lat += ring[i][1];
  }
  return [lng / count, lat / count];
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
