"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export type MapMarker = { lat: number; lng: number; label: string; color?: string; big?: boolean; text?: string };

export default function MapView({ markers, line, height = 320, zoom = 12 }: { markers: MapMarker[]; line?: [number, number][]; height?: number; zoom?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      const center = markers[0] ? [markers[0].lat, markers[0].lng] : [13.0827, 80.2707];
      map = L.map(ref.current, { zoomControl: true, attributionControl: true }).setView(center as [number, number], zoom);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
      const bounds: [number, number][] = [];
      for (const m of markers) {
        const size = m.big ? 34 : 22;
        const icon = L.divIcon({
          className: "",
          html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${m.color ?? "#1E6BFF"};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);color:#fff;font:600 ${m.big ? 12 : 10}px/${size - 6}px sans-serif;text-align:center">${m.text ?? ""}</div>`,
          iconSize: [size, size], iconAnchor: [size / 2, size / 2],
        });
        L.marker([m.lat, m.lng], { icon }).addTo(map).bindPopup(m.label);
        bounds.push([m.lat, m.lng]);
      }
      if (line && line.length > 1) L.polyline(line, { color: "#111318", weight: 3, dashArray: "6 6" }).addTo(map);
      if (bounds.length > 1) map.fitBounds(bounds, { padding: [30, 30] });
    })();
    return () => { cancelled = true; map?.remove(); };
  }, [JSON.stringify(markers), JSON.stringify(line), zoom]);
  return <div ref={ref} style={{ height }} className="w-full rounded-[18px] overflow-hidden bg-[#E8EAED]" />;
}
