// Scroll position maps to a deterministic chapter coordinate.
export const chapters = ['intro', 'football', 'badminton', 'cricket', 'fitness', 'salon', 'carwash', 'venues', 'booking', 'confirmation', 'experience']
export const services = [
  { id: 'football', name: 'Football', description: 'From floodlit pitches to your next five-a-side, find a place to play close to you.' },
  { id: 'badminton', name: 'Badminton', description: 'Discover indoor courts for a quick rally or a full evening of play.' },
  { id: 'cricket', name: 'Cricket nets', description: 'Make room for practice with a dedicated net and a time that fits.' },
  { id: 'fitness', name: 'Fitness', description: 'Find a local space for your next workout, from strength training to cardio.' },
  { id: 'salon', name: 'Salon', description: 'Explore salon services and set aside time for a little self-care.' },
  { id: 'carwash', name: 'Car wash', description: 'Discover detailing and wash services and plan your next visit.' }
]
export const slots = ['09:00 AM', '11:30 AM', '02:00 PM', '04:30 PM', '06:00 PM', '07:30 PM']
export const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n))
export const smooth = n => { const t = clamp(n); return t * t * (3 - 2 * t) }
export function chapterAt(scroll, offsets) {
  if (scroll <= offsets[0]) return 0
  for (let i = 0; i < offsets.length - 1; i++) {
    if (scroll < offsets[i + 1]) return i + clamp((scroll - offsets[i]) / Math.max(1, offsets[i + 1] - offsets[i]))
  }
  return offsets.length - 1
}
export function sampleDates(now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    return { key: [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-'),
      day: d.toLocaleDateString('en', { weekday: 'short' }), date: d.getDate(),
      label: d.toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' }) }
  })
}
