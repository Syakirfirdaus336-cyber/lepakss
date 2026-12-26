import { useEffect, useRef } from 'react'
import type { Loc, Place } from './places'
const key = import.meta.env.VITE_GOOGLE_MAPS_BROWSER_KEY
let loading: Promise<void> | undefined
const load = () => loading ??= new Promise((ok, no) => {
  const s = document.createElement('script')
  s.src = `https://maps.googleapis.com/maps/api/js?key=${key}`; s.onload = () => ok(); s.onerror = no; document.head.append(s)
})
export default function MapView({ center, places, km, pick }: { center: Loc; places: Place[]; km: number; pick: (p: Place) => void }) {
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!key) return
    load().then(() => {
      const g = (window as any).google.maps, map = new g.Map(el.current, { center, zoom: 13, colorScheme: 'DARK' }), b = new g.LatLngBounds(center)
      places.forEach(p => { new g.Marker({ map, position: p, title: p.name }).addListener('click', () => pick(p)); b.extend(p) })
      if (places.length) map.fitBounds(b)
    }).catch(() => { if (el.current) el.current.textContent = 'Map could not load. Use the list view.' })
  }, [center, places])
  if (key) return <div ref={el} className="card h-96" />
  // Without a browser key: a radar plot, north up, centred on you.
  const scale = 45 / km
  return <div>
    <div className="relative aspect-square rounded-full border border-red/50 bg-[repeating-radial-gradient(circle,#141416_0_12%,#2b2b30_12.3%_12.6%)]">
      <span className="absolute left-1/2 top-1/2 size-3 -translate-1/2 rounded-full bg-white" title="You" />
      {places.map((p, i) => <button key={p.id} aria-label={p.name} onClick={() => pick(p)} className="absolute size-7 -translate-1/2 rounded-full bg-red text-xs shadow-[0_0_14px_#ff1f3d]"
        style={{ left: `${50 + (p.lng - center.lng) * 111 * Math.cos(center.lat * Math.PI / 180) * scale}%`, top: `${50 - (p.lat - center.lat) * 111 * scale}%` }}>{i + 1}</button>)}
    </div>
    <p className="mt-3 text-center text-xs text-muted">Distance radar, not a street map. Tap a number for details.</p>
  </div>
}
