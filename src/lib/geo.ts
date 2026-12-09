export function distanceMeters(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

type Pt = { id: string; lat: number | null; lng: number | null };

/** Route optimisation: nearest-neighbour start + 2-opt improvement. Stops without GPS go last. */
export function optimiseRoute<T extends Pt>(stops: T[], start?: { lat: number; lng: number }): { order: T[]; km: number } {
  const geo = stops.filter((s) => s.lat != null && s.lng != null) as (T & { lat: number; lng: number })[];
  const rest = stops.filter((s) => s.lat == null || s.lng == null);
  if (geo.length < 2) return { order: [...geo, ...rest], km: 0 };
  const d = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => distanceMeters(a.lat, a.lng, b.lat, b.lng);

  const left = [...geo];
  let cur: { lat: number; lng: number } = start ?? left[0];
  const route: typeof geo = [];
  while (left.length) {
    let bi = 0;
    for (let i = 1; i < left.length; i++) if (d(cur, left[i]) < d(cur, left[bi])) bi = i;
    const next = left.splice(bi, 1)[0];
    route.push(next);
    cur = next;
  }
  // 2-opt
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < route.length - 2; i++) {
      for (let k = i + 1; k < route.length - 1; k++) {
        const a = route[i], b = route[i + 1], c = route[k], e = route[k + 1];
        if (d(a, c) + d(b, e) < d(a, b) + d(c, e) - 1) {
          route.splice(i + 1, k - i, ...route.slice(i + 1, k + 1).reverse());
          improved = true;
        }
      }
    }
  }
  return { order: [...route, ...rest], km: routeKm(route) };
}

export function routeKm(pts: { lat: number | null; lng: number | null }[]) {
  let m = 0;
  const g = pts.filter((p) => p.lat != null && p.lng != null) as { lat: number; lng: number }[];
  for (let i = 1; i < g.length; i++) m += distanceMeters(g[i - 1].lat, g[i - 1].lng, g[i].lat, g[i].lng);
  return m / 1000;
}
