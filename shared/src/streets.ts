// The Stradă field of DS-003 (D-014) and the area of the pin (D-009), moved from docs/design/mocks/shared.js (D-031 (2)).
// The GeoJSON comes from the caller (docs/design/strazi.geojson, cartier.geojson): the client imports it, the server reads
// the file; this module reads no file, so both use the same code on the same source (D-014 (9)).

export type Point = { lat: number; lon: number };
export interface StreetCollection {
  features: { properties: { name: string; in_area: boolean; aliases?: string[] }; geometry: { coordinates: number[][][] } }[];
}
export interface AreaCollection { features: { geometry: { coordinates: number[][][] } }[] }
export type StreetCheck = { status: 'empty' } | { status: 'none' } | { status: 'ok' | 'outside'; name: string };

/** A street chosen by hand stays if the pin is at most 10 m from it (D-014 (6)). */
export const STREET_KEEP_M = 10;

/** Matching key: no case, no diacritics, no punctuation, no "Strada" / "Str." / "Str" / "Aleea" / "Al." prefix (D-014 (3)). */
export const streetKey = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[.,;:/\\-]/g, ' ')
  .replace(/^\s*(strada|str|aleea|al)\b/, '').replace(/\s+/g, ' ').trim();

/** The streets of strazi.geojson, ready for the field: the 16 valid names (D-014 (4)) and the checks of D-014 (2), (3), (5), (6). */
export function streetIndex(collection: StreetCollection) {
  const features = collection.features;
  const names = features.filter(f => f.properties.in_area).map(f => f.properties.name).sort((a, b) => a.localeCompare(b, 'ro'));
  // Every spelling that resolves to a street: its name and its aliases (e.g. "Botticelli" → "Strada Boticelli")
  const keys = features.flatMap(f => [f.properties.name, ...(f.properties.aliases ?? [])]
    .map(k => ({ key: streetKey(k), name: f.properties.name, inArea: f.properties.in_area })));

  /** Distance in metres from a point to a street (point to segment, local flat projection); Infinity for an unknown name. */
  function distance(p: Point, name: string): number {
    const f = features.find(x => x.properties.name === name);
    if (!f) return Infinity;
    const r = Math.PI / 180, R = 6371000, k = Math.cos(p.lat * r);
    const xy = ([lon, lat]: number[]) => [(lon! - p.lon) * r * k * R, (lat! - p.lat) * r * R] as const; // the point is the origin
    let best = Infinity;
    for (const line of f.geometry.coordinates) for (let i = 0; i < line.length - 1; i++) {
      const [ax, ay] = xy(line[i]!), [bx, by] = xy(line[i + 1]!), dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
    return best;
  }
  /** The nearest valid street to a point. */
  const nearest = (p: Point) => names.map(name => ({ name, d: distance(p, name) })).sort((a, b) => a.d - b.d)[0]!;

  return {
    names,
    distance,
    nearest,
    /** While typing: the valid streets whose name (or alias) contains the text, alphabetical; the 6 around never. */
    suggestions(text: string): string[] {
      const q = streetKey(text);
      if (!q) return [];
      const hit = new Set(keys.filter(k => k.inArea && k.key.includes(q)).map(k => k.name));
      return names.filter(n => hit.has(n));
    },
    /** The typed text, when the person leaves the field. */
    resolve(text: string): StreetCheck {
      const q = streetKey(text);
      if (!q) return { status: 'empty' };
      const hit = keys.find(k => k.key === q);
      if (!hit) return { status: 'none' };
      return { status: hit.inArea ? 'ok' : 'outside', name: hit.name };
    },
    /** After the pin moves: the street a person chose stays at most 10 m away; otherwise the nearest one, "dedusă din pin". */
    forPin(p: Point, chosen: string, chosenByHand: boolean): { name: string; auto: boolean } {
      if (chosen && chosenByHand && distance(p, chosen) <= STREET_KEEP_M) return { name: chosen, auto: false };
      return { name: nearest(p).name, auto: true };
    },
  };
}
export type StreetIndex = ReturnType<typeof streetIndex>;

/** Aria cartierului (D-009): is the point inside the polygon of cartier.geojson? Ray casting, no buffer. The server decides
    with ST_Covers; this is the client's answer while the pin moves. */
export function insideArea(area: AreaCollection, { lat, lon }: Point): boolean {
  const ring = area.features[0]!.geometry.coordinates[0]!;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!, [xj, yj] = ring[j]!;
    if ((yi! > lat) !== (yj! > lat) && lon < ((xj! - xi!) * (lat - yi!)) / (yj! - yi!) + xi!) inside = !inside;
  }
  return inside;
}
