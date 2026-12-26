const G = 'https://places.googleapis.com/v1/'
const TYPES = { restaurant: ['restaurant'], cafe: ['cafe', 'coffee_shop'], bar: ['bar'], karaoke: ['karaoke'],
  cinema: ['movie_theater'], shopping: ['shopping_mall'], activity: ['amusement_center', 'bowling_alley', 'tourist_attraction'], nightlife: ['night_club', 'pub'] }
const FIELDS = ['id','displayName','location','rating','userRatingCount','priceLevel','priceRange','currentOpeningHours','shortFormattedAddress','photos','googleMapsUri']
const mask = p => FIELDS.map(f => p + f).join(',')

export async function api(req, res, key) {
  const send = (code, body) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(body))
  const google = async (path, fields, body) => {
    const r = await fetch(G + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
      headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': fields } })
    if (!r.ok) throw new Error('Google Places returned ' + r.status)
    return r.json()
  }
  try {
    const u = new URL(req.url, 'http://x'), p = u.searchParams
    if (!key) return send(200, { demo: true })
    if (u.pathname === '/api/geocode') {
      const d = await google('places:searchText', 'places.location,places.formattedAddress', { textQuery: p.get('q')?.slice(0, 100), pageSize: 1 })
      const x = d.places?.[0]
      return x ? send(200, { lat: x.location.latitude, lng: x.location.longitude, label: x.formattedAddress }) : send(404, { error: 'No location found. Try a city name.' })
    }
    if (u.pathname === '/api/search') {
      const lat = Number(p.get('lat')), lng = Number(p.get('lng'))
      const radius = Math.min(Math.max(Number(p.get('km')) * 1000 || 5000, 500), 50000)
      const cats = (p.get('cats') || '').split(',').filter(c => Object.hasOwn(TYPES, c))
      const lists = await Promise.all((cats.length ? cats : Object.keys(TYPES)).map(async category => {
        const d = await google('places:searchNearby', mask('places.'), { includedTypes: TYPES[category], maxResultCount: 20,
          locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius } } })
        return (d.places || []).map(x => ({ ...x, category }))
      }))
      return send(200, { places: [...new Map(lists.flat().map(x => [x.id, x])).values()] })
    }
    if (u.pathname === '/api/place') {
      const id = p.get('id') || ''
      if (!/^[\w-]+$/.test(id)) return send(400, { error: 'Bad id' })
      return send(200, await google('places/' + id, mask('')))
    }
    if (u.pathname === '/api/photo') {
      const name = p.get('name') || ''
      if (!/^places\/[\w-]+\/photos\/[\w-]+$/.test(name)) return send(400, { error: 'Bad photo' })
      const d = await google(`${name}/media?maxWidthPx=600&skipHttpRedirect=true`, '*')
      return res.writeHead(302, { location: d.photoUri }).end()
    }
    send(404, { error: 'Not found' })
  } catch (e) { send(502, { error: e.message }) }
}
