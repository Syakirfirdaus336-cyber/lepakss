export const CATS = { restaurant: 'Restaurants', cafe: 'Cafés', bar: 'Bars', karaoke: 'Karaoke', cinema: 'Cinemas', shopping: 'Shopping', activity: 'Activities', nightlife: 'Nightlife' }
export type Cat = keyof typeof CATS
export type Loc = { lat: number; lng: number; label: string }
export type Place = { id: string; name: string; category?: Cat; lat: number; lng: number; rating?: number; reviews?: number
  price?: [number, number]; priceText: string; open?: boolean; hours: string; address?: string; week?: string[]; photo?: string; credit?: string; url?: string }
// Rough RM-per-person guesses for Google's price levels. Edit for your market.
const LEVELS: Record<string, [number, number]> = { PRICE_LEVEL_FREE: [0, 0], PRICE_LEVEL_INEXPENSIVE: [10, 30], PRICE_LEVEL_MODERATE: [30, 70], PRICE_LEVEL_EXPENSIVE: [70, 150], PRICE_LEVEL_VERY_EXPENSIVE: [150, 300] }

export function fromGoogle(x: any): Place {
  const r = x.priceRange
  let price: [number, number] | undefined = LEVELS[x.priceLevel], priceText = price ? `Est. RM${price[0]}–${price[1]} / person` : 'Price not available'
  if (r?.startPrice) {
    const lo = Number(r.startPrice.units || 0), hi = Number(r.endPrice?.units || lo), code = r.startPrice.currencyCode
    price = code === 'MYR' ? [lo, hi] : undefined // other currencies are shown, not compared
    priceText = `Est. ${code === 'MYR' ? 'RM' : code + ' '}${lo}${r.endPrice ? '–' + hi : '+'} / person`
  }
  const o = x.currentOpeningHours, photo = x.photos?.[0]
  return { id: x.id, name: x.displayName?.text ?? 'Unnamed place', category: x.category, lat: x.location.latitude, lng: x.location.longitude,
    rating: x.rating, reviews: x.userRatingCount, price, priceText, open: o?.openNow, address: x.shortFormattedAddress, week: o?.weekdayDescriptions,
    hours: o?.weekdayDescriptions?.[(new Date().getDay() + 6) % 7] ?? 'Hours not available',
    photo: photo && `/api/photo?name=${photo.name}`, credit: photo?.authorAttributions?.map((a: any) => a.displayName).join(', '), url: x.googleMapsUri }
}
const NAMES: [string, Cat, number, number, number?, number?][] = [
  ['Ember Table', 'restaurant', 4.6, 1.2, 35, 65], ['Kopi Orbit', 'cafe', 4.5, .6, 12, 28], ['Red Room Bar', 'bar', 4.3, 2.4, 40, 90],
  ['Neon Mic KTV', 'karaoke', 4.2, 3.1, 30, 55], ['Starlight Cinema', 'cinema', 4.4, 4, 18, 30], ['Grid Galleria', 'shopping', 4.1, 5.5],
  ['Pin Drop Bowling', 'activity', 4.5, 7.2, 25, 45], ['Night Noodle Bar', 'restaurant', 4.7, 8.8, 10, 22], ['Skyline Omakase', 'restaurant', 4.9, 12, 180, 320], ['Slow Pour House', 'cafe', 4.8, 16], ['Afterglow Club', 'nightlife', 4.4, 3.6, 50, 110]]
export const demo = (c: Loc): Place[] => NAMES.map(([name, category, rating, km, lo, hi], i) => ({
  id: 'demo-' + i, name, category, rating, reviews: 80 + i * 47,
  lat: c.lat + (km / 111) * Math.cos(i * 2.4), lng: c.lng + (km / (111 * Math.cos(c.lat * Math.PI / 180))) * Math.sin(i * 2.4),
  price: lo === undefined ? undefined : [lo, hi!], priceText: lo === undefined ? 'Price not available' : `Est. RM${lo}–${hi} / person`,
  open: i % 4 !== 3, address: `${12 + i} Sample Street (demo address)`, hours: 'Sample hours: 10:00–23:00' }))

export const distance = (a: Loc, b: Place) => {
  const d = Math.PI / 180, h = Math.sin((b.lat - a.lat) * d / 2) ** 2 + Math.cos(a.lat * d) * Math.cos(b.lat * d) * Math.sin((b.lng - a.lng) * d / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
export function rank(list: Place[], c: Loc, min: number, max: number, km: number, cats: Cat[]) {
  return list.map(p => ({ ...p, km: distance(c, p) }))
    .filter(p => p.km <= km && (!cats.length || cats.includes(p.category!)) && (!p.price || (p.price[0] <= max && p.price[1] >= min)))
    .map(p => {
      const mid = p.price && (p.price[0] + p.price[1]) / 2
      const fit = mid === undefined ? .4 : mid >= min && mid <= max ? 1 : .6
      return { ...p, score: .45 * fit + .3 * (1 - p.km / km) + .25 * (p.rating ?? 3) / 5 }
    }).sort((a, b) => b.score - a.score)
}
