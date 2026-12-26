import { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Beer, Clapperboard, Coffee, FerrisWheel, Moon, Heart, LocateFixed, MapPin, Mic, Minus, Navigation, Plus, ShoppingBag, Shuffle, Star, Utensils, X } from 'lucide-react'
import { CATS, Cat, Loc, Place, demo, distance, fromGoogle, rank } from './places'
import MapView from './MapView'
import './index.css'

const ICONS = { restaurant: Utensils, cafe: Coffee, bar: Beer, karaoke: Mic, cinema: Clapperboard, shopping: ShoppingBag, activity: FerrisWheel, nightlife: Moon }
const get = async (url: string) => {
  const r = await fetch(url), d = await r.json()
  if (!r.ok) throw new Error(d.error)
  return d
}
const directions = (p: Place) => /iPhone|iPad|Mac/.test(navigator.userAgent) ? apple(p) : google(p)
const google = (p: Place) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}${p.id.startsWith('demo') ? '' : `&destination_place_id=${p.id}`}`
const apple = (p: Place) => `https://maps.apple.com/?daddr=${p.lat},${p.lng}`
const stored = (): string[] => { try { return JSON.parse(localStorage.getItem('outspot') || '[]') } catch { return [] } }

function App() {
  const [loc, setLoc] = useState<Loc>(), [query, setQuery] = useState(''), [note, setNote] = useState('')
  const [min, setMin] = useState(0), [max, setMax] = useState(100), [people, setPeople] = useState(2), [km, setKm] = useState(10)
  const [cats, setCats] = useState<Cat[]>([]), [raw, setRaw] = useState<Place[]>(), [isDemo, setDemo] = useState(false)
  const [busy, setBusy] = useState(''), [error, setError] = useState(''), [view, setView] = useState<'list' | 'map' | 'saved'>('list')
  const [favs, setFavs] = useState(stored), [saved, setSaved] = useState<Place[]>([]), [pick, setPick] = useState<Place>()
  const [group, setGroup] = useState(false), [searched, setSearched] = useState<{ km: number; cats: Cat[] }>()
  const share = group ? people : 1, top = group ? 2000 : 400, lo = min / share, hi = max / share
  const results = useMemo(() => raw && loc ? rank(raw, loc, lo, hi, km, cats) : [], [raw, loc, lo, hi, km, cats])
  const stale = !!raw && !!searched && !isDemo && (km > searched.km || (searched.cats.length > 0 && (!cats.length || cats.some(c => !searched.cats.includes(c)))))
  const basis = (g: boolean) => { if (g === group) return; const f = g ? people : 1 / people; setGroup(g); setMin(v => Math.min(g ? 2000 : 400, Math.round(v * f))); setMax(v => Math.min(g ? 2000 : 400, Math.round(v * f))) }
  const go = (v: 'list' | 'map' | 'saved') => { setView(v); document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' }) }

  const locate = () => {
    setNote('')
    if (!navigator.geolocation) return setNote('This browser has no GPS support. Enter a location below.')
    setBusy('Finding you…')
    navigator.geolocation.getCurrentPosition(
      g => { setBusy(''); setRaw(undefined); setLoc({ lat: g.coords.latitude, lng: g.coords.longitude, label: 'Current location' }) },
      e => { setBusy(''); setNote(e.code === 1 ? 'Location permission denied. Enter a city below, or allow location in your browser settings.' : 'Could not get your position. Enter a city below.') },
      { timeout: 10000 })
  }
  useEffect(locate, [])

  async function geocode() {
    if (!query.trim()) return
    setBusy('Looking up location…'); setNote('')
    try {
      const d = await get('/api/geocode?q=' + encodeURIComponent(query))
      setRaw(undefined)
      if (d.demo) { setLoc({ lat: 1.4927, lng: 103.7414, label: query + ' (demo)' }); setNote('Demo mode cannot look up places, so sample spots use a fixed point.') }
      else setLoc(d)
    } catch (e) { setNote((e as Error).message) }
    setBusy('')
  }
  async function find(useDemo = false) {
    if (!loc) return setNote('Allow location or enter a city first.')
    setBusy('Finding places…'); setError('')
    try {
      const d = useDemo ? { demo: true } : await get(`/api/search?lat=${loc.lat}&lng=${loc.lng}&km=${km}&cats=${cats}`)
      setSearched({ km, cats }); setDemo(!!d.demo); setRaw(d.demo ? demo(loc) : d.places.map(fromGoogle)); setView('list')
    } catch (e) { setError((e as Error).message); setRaw(undefined) }
    setBusy('')
  }
  // Only place IDs are stored (Google's caching rules); details are fetched again.
  useEffect(() => {
    try { localStorage.setItem('outspot', JSON.stringify(favs)) } catch {}
    if (view !== 'saved') return
    const samples = demo(loc ?? { lat: 1.4927, lng: 103.7414, label: '' })
    Promise.all(favs.map(async id => id.startsWith('demo-') ? samples.find(p => p.id === id)
      : raw?.find(p => p.id === id) ?? get('/api/place?id=' + id).then(d => d.demo ? undefined : fromGoogle(d)).catch(() => undefined)))
      .then(l => setSaved(l.filter(Boolean) as Place[]))
  }, [favs, view])

  const card = (p: Place, full = false) => {
    const Icon = ICONS[p.category ?? 'activity'], fav = favs.includes(p.id)
    return <article key={p.id} className="card pop flex flex-col overflow-hidden !p-0">
      <div className="relative grid h-44 shrink-0 place-items-center bg-gradient-to-br from-red/30 to-black">
        <Icon size={40} />
        {p.photo && <img src={p.photo} alt={p.name} loading="lazy" className="absolute inset-0 size-full object-cover" onError={e => e.currentTarget.remove()} />}
        {p.credit && <span className="absolute bottom-1 left-2 text-[10px]">Photo: {p.credit}</span>}
        <button aria-label="Save favorite" aria-pressed={fav} onClick={() => setFavs(f => fav ? f.filter(x => x !== p.id) : [...f, p.id])} className="absolute right-3 top-3 rounded-full bg-black/70 p-3">
          <Heart size={18} className={fav ? 'fill-red text-red' : ''} /></button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5 text-sm text-muted">
        <h3 className="text-lg font-bold text-white">{p.name}</h3>
        <p>{p.category ? CATS[p.category] : 'Place'}</p>
        <p className="flex flex-wrap items-center gap-3"><span className="flex items-center gap-1"><Star size={14} className="text-red" />{p.rating ? `${p.rating} (${p.reviews ?? 0})` : 'No rating'}</span>
          {loc && <span>{distance(loc, p).toFixed(1)} km straight line</span>}<span className={p.open ? 'text-white' : ''}>{p.open === undefined ? 'Open status unknown' : p.open ? 'Open now' : 'Closed now'}</span></p>
        <p className="text-white">{p.priceText}</p>
        {p.price && <p>Estimated total for {people}: RM{p.price[0] * people}–{p.price[1] * people}</p>}
        <p>{p.address ?? 'Address not available'}</p>
        {full && p.week ? <ul>{p.week.map(d => <li key={d}>{d}</li>)}</ul> : <p>{p.hours}</p>}
        <div className="mt-auto flex flex-wrap gap-2 pt-2 text-white">
          {!full && <button className="chip" onClick={() => setPick(p)}>View details</button>}
          <a className="chip flex items-center gap-2" target="_blank" rel="noreferrer" href={full ? google(p) : directions(p)}><Navigation size={14} />{full ? 'Google Maps' : 'Get Directions'}</a>
          {full && <a className="chip" target="_blank" rel="noreferrer" href={apple(p)}>Apple Maps</a>}
        </div>
      </div>
    </article>
  }
  const step = (n: number) => setPeople(v => Math.min(30, Math.max(1, v + n)))

  return <><nav className="sticky top-0 z-[5] border-b border-white/10 bg-black/90 backdrop-blur">
    <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
      <b className="flex items-center gap-2 text-xl"><MapPin className="text-red" />OutSpot</b>
      <div className="order-3 flex w-full justify-center gap-6 text-sm sm:order-none sm:ml-auto sm:w-auto">
        <button className="link" onClick={() => { setView('list'); scrollTo({ top: 0, behavior: 'smooth' }) }}>Explore</button>
        <button className="link" onClick={() => go('map')}>Map</button>
        <button className="link" onClick={() => go('saved')}>Favorites ({favs.length})</button>
      </div>
      <button onClick={locate} className="chip ml-auto flex max-w-[55%] items-center gap-2 sm:ml-0"><LocateFixed size={14} /><span className="truncate">{loc?.label ?? 'Use my location'}</span></button>
    </div></nav>
  <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
    <header className="space-y-3 py-6 sm:py-12"><h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Where are we going?</h1>
      <p className="text-muted">Discover the best nearby spots based on your budget and group.</p></header>
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); geocode() }}>
      <input aria-label="City or location" value={query} onChange={e => setQuery(e.target.value)} placeholder="City or location" className="card min-w-0 flex-1 !py-3" />
      <button className="chip">Set</button>
    </form>
    {note && <p role="alert" className="text-sm text-red">{note}</p>}
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2>Budget</h2><div className="flex gap-2">{[false, true].map(g => <button key={String(g)} aria-pressed={group === g} className={`chip ${group === g ? 'on' : ''}`} onClick={() => basis(g)}>{g ? 'Whole group' : 'Per person'}</button>)}</div></div>
        <p className="text-2xl font-bold">RM{min} – RM{max}</p>
        <label className="block text-sm text-muted">Minimum<input type="range" max={top} step={5} value={min} onChange={e => { const v = +e.target.value; setMin(v); setMax(m => Math.max(m, v)) }} /></label>
        <label className="block text-sm text-muted">Maximum<input type="range" max={top} step={5} value={max} onChange={e => { const v = +e.target.value; setMax(v); setMin(m => Math.min(m, v)) }} /></label>
        <p className="text-sm">{group ? `About RM${Math.round(lo)} – RM${Math.round(hi)} per person` : `Group total: RM${min * people} – RM${max * people}`}</p>
      </section>
      <section className="card space-y-5">
        <div className="flex items-center justify-between"><h2>People</h2><div className="flex items-center gap-4">
          <button className="chip" aria-label="Remove person" onClick={() => step(-1)}><Minus size={16} /></button><b className="w-6 text-center text-xl">{people}</b>
          <button className="chip" aria-label="Add person" onClick={() => step(1)}><Plus size={16} /></button></div></div>
        <label className="block">Within {km} km<input type="range" min={1} max={50} value={km} onChange={e => setKm(+e.target.value)} /></label>
      </section>
    </div>
    <div className="flex flex-wrap gap-2">{(Object.keys(CATS) as Cat[]).map(c => { const Icon = ICONS[c], on = cats.includes(c)
      return <button key={c} aria-pressed={on} onClick={() => setCats(on ? cats.filter(x => x !== c) : [...cats, c])} className={`chip flex items-center gap-2 ${on ? 'on' : ''}`}><Icon size={15} />{CATS[c]}</button> })}</div>
    <button onClick={() => find()} disabled={!!busy} className="w-full rounded-full bg-red py-4 text-lg font-bold shadow-[0_0_30px_#ff1f3d77] disabled:opacity-60">{busy || 'Find Places'}</button>

    <section id="results" className="scroll-mt-32 space-y-4" aria-live="polite">
      <h2 className="text-xl font-bold">Nearby recommendations</h2>
      <div className="flex flex-wrap gap-2">
        {(['list', 'map', 'saved'] as const).map(v => <button key={v} className={`chip capitalize ${view === v ? 'on' : ''}`} onClick={() => setView(v)}>{v}</button>)}
        <button className="chip ml-auto flex items-center gap-2 disabled:opacity-40" disabled={!results.length} onClick={() => { const open = results.filter(p => p.open !== false), pool = open.length ? open : results; setPick(pool[Math.floor(Math.random() * pool.length)]) }}><Shuffle size={15} />Surprise Me</button>
      </div>
      {stale && <p className="card text-sm">Filters changed. <button className="chip ml-2" onClick={() => find()}>Search again</button></p>}
      {isDemo && raw && <p className="card text-sm text-muted">Demo data: these places are fictional.</p>}
      {error && <div role="alert" className="card space-y-3"><p>Search failed. {error}</p><button className="chip" onClick={() => find()}>Try again</button> <button className="chip" onClick={() => find(true)}>Show demo data</button></div>}
      {busy === 'Finding places…' ? <div className="card h-48 animate-pulse" />
        : view === 'saved' ? (saved.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{saved.filter(p => favs.includes(p.id)).map(p => card(p))}</div> : <p className="card text-muted">No saved places yet. Tap a heart to keep one.</p>)
        : view === 'map' && !raw ? <p className="card text-muted">Tap Find Places to fill the map.</p>
        : !raw ? !error && <p className="card text-muted">Set your plans, then tap Find Places.</p>
        : !results.length ? <p className="card text-muted">No matches. Widen your budget or distance, or clear some categories.</p>
        : view === 'map' ? <MapView center={loc!} places={results} km={km} pick={setPick} />
        : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{results.map(p => card(p))}</div>}
      {raw && !isDemo && <p className="text-xs text-muted">Places data from Google Maps</p>}
    </section>
    {pick && <div role="dialog" aria-modal="true" aria-label="Selected place" className="fixed inset-0 z-10 overflow-y-auto bg-black/90 p-4">
      <div className="mx-auto max-w-md space-y-3"><button autoFocus className="chip ml-auto flex items-center gap-2" onClick={() => setPick(undefined)}><X size={15} />Close</button>{card(pick, true)}</div></div>}
  </main></>
}
createRoot(document.getElementById('root')!).render(<App />)
