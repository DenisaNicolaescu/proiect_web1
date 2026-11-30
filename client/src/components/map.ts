// Map parts shared by DS-001 and DS-002 (mocks/shared.js → osmTiles, areaLayer): Leaflet (D-002), OpenStreetMap tiles with the
// attribution (Q-005), the polygon of docs/design/cartier.geojson, the only source of the area (D-009). The map stays light in
// dark mode: its host carries data-theme="light" (DESIGN.md).
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import cartier from '../../../docs/design/cartier.geojson?raw';

export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const AREA = JSON.parse(cartier) as GeoJSON.GeoJsonObject;

export function osmTiles() {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin',
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' });
}
export const areaLayer = () => L.geoJSON(AREA, { style: { className: 'area' }, interactive: false });

/** A Leaflet host inside `slot`, light in both themes, with the tiles and the polygon. */
export function createMap(slot: HTMLElement, options: L.MapOptions) {
  const el = document.createElement('div');
  el.className = 'leaflet-host';
  el.dataset.theme = 'light';
  slot.appendChild(el);
  const motion = !reduceMotion();
  const map = L.map(el, { zoomControl: false, zoomSnap: 0.5, zoomAnimation: motion, fadeAnimation: motion, markerZoomAnimation: motion, ...options });
  map.attributionControl.setPrefix(false);
  osmTiles().addTo(map);
  const area = areaLayer().addTo(map);
  return { map, area, el };
}
