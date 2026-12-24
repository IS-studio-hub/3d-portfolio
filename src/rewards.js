// The five collecting challenges: what to find, what it builds and what it adds to the boat.
// Plain data and bookkeeping only. Models are in collectibles.js, landmarks.js and boat.js.
import { store } from './shared.js'

const tips = [
  'The numbers printed on the water are real depths.', 'Hold boost before a ramp, not on it.', 'The lighthouse turns its lamp on after dark. You can change the time of day, top right.',
  'Hop over the breakwater instead of going around it.', 'The horn does nothing useful. It is still worth pressing.', 'Almost everything on the beach floats.',
  'Lost something? Open the map and put everything back.', 'The seller on the home beach walks all day. Pull up beside the cart.',
]

/** Items are [x, z, name]. The order gives each one its permanent ID, so add new ones at the end. */
export const CHALLENGES = [
  { id: 'bottles', one: 'Bottle', title: 'Bottles', tone: '#bfe6d3',
    building: { name: 'The Bottle House', island: 'Treasure island', text: 'A glass bottle seven storeys tall, with a ship under full sail inside it.' },
    site: { x: -65, z: 94, r: 6.6, h: 1.15 },
    boat: { name: 'Lacquer and brass', text: 'Bottle-green lacquer, a brass rub rail, portholes and bow stripes.' },
    items: [[25, 31], [-29, -22], [-118, 17], [127, -12], [-38, 62], [33, 112], [30, -91], [-103, -41]].map(([x, z], i) => [x, z, `Message ${i + 1}`, tips[i]]) },
  { id: 'cameras', one: 'Camera', title: 'Vintage cameras', tone: '#f6d9b0',
    building: { name: 'The Camera House', island: 'Stone island', text: 'Drive in through the lens. The studio\'s work hangs on the back wall.' },
    site: { x: -67.5, z: -21, r: 7.4, h: 1.5 },
    boat: { name: 'Navigation station', text: 'A lit dashboard, a turning radar, searchlights and life rings.' },
    items: [[-105, 7, 'Box camera'], [-86, -26, 'Folding camera'], [91, -10, 'Twin-lens reflex'], [-33, 94, 'Underwater camera'], [0, 109, 'Rangefinder'], [-83, -101, 'Field camera'], [57, -98, 'Press camera'], [-92, 49, 'Half-frame camera'], [83, 74, 'Cine camera'], [118, -62, 'Stereo camera'], [3, -101, 'Instant camera'], [53, 75, 'Pocket camera']] },
  { id: 'records', one: 'Record', title: 'Vinyl records', tone: '#f3c3d4',
    building: { name: 'The Record Pavilion', island: 'Home bay', text: 'A turning record for a roof, speakers for pillars and a dance floor below.' },
    site: { x: -19, z: 4.5, r: 6.8, h: .85 },
    boat: { name: 'Lounge cabin', text: 'The cabin opens up: two armchairs, a rug, speakers and a record player.' },
    items: [[-2, -15, 'Low Tide Waltz'], [25, -9, 'Harbour Lights'], [109, 12, 'Carousel in B Flat'], [65, -18, 'Big Top Shuffle'], [83, 31, 'Three Balls a Dollar'], [-24, 94, 'Fish Market Mambo'], [-5, 103, 'Washing Line Blues'], [-89, -99, 'Log Pile Stomp'], [-58, -119, 'North Side of the Moss'], [96, -96, 'Snowed In, Vol. 2'], [-110, 83, 'Barley Song'], [-117, 52, 'Four Sails Turning'], [-116, -53, 'Spores'], [-70, 86, 'Hammock Music'], [-73, -9, 'Lamp Room Sessions']] },
  { id: 'keys', one: 'Key', title: 'Vintage keys', tone: '#d5d3ee',
    building: { name: 'The Key Tower', island: 'Fishing village', text: 'A brass key standing in its lock, with the hall of keys at its foot.' },
    site: { x: 28, z: 87, r: 6.2, h: .95 },
    boat: { name: 'Upper deck', text: 'A railed upper deck with a bench, wheel and ladder, plus wider side decks.' },
    items: [[8.5, 103, 'Bakery key'], [5, 77, 'Harbour office key'], [-77, -18, 'Lamp room key'], [46, 63, 'Captain\'s key'], [-52, 98, 'Sea chest key'], [11, -119, 'Garden gate key'], [-71, -100, 'Cabin key'], [-103, 49, 'Barn key'], [127, -41, 'Temple key'], [48, -108, 'Ice house key']] },
  { id: 'stars', one: 'Star', title: 'Golden stars', tone: '#fbe49a',
    building: { name: 'The Star Observatory', island: 'Desert island', text: 'Five gold points around a planetarium, with a beam you can see at night.' },
    site: { x: 111, z: -45, r: 7.8, h: .95 },
    boat: { name: 'Grand finish', text: 'Midnight hull, gold trim, teak decking, a star prow and running lights.' },
    items: [[105, 76, 'Antares'], [71, -108, 'Polaris'], [-34, -30, 'Vega'], [38, -26, 'Altair'], [-40, 34, 'Deneb'], [-32, 107, 'Regulus'], [108, -86, 'Sirius'], [-127, -57, 'Capella'], [130, 128, 'Canopus'], [-130, -128, 'Procyon'], [-128, 124, 'Achernar'], [0, -86, 'Rigel'], [-91, -22, 'Arcturus'], [-66, -104, 'Mizar'], [126, -61, 'Aldebaran'], [93, -25, 'Bellatrix'], [-125, 71, 'Spica'], [-101, 1, 'Castor'], [66, 113, 'Pollux'], [132, 30, 'Fomalhaut']] },
]
for (const c of CHALLENGES) c.items = c.items.map(([x, z, name, note], i) => ({ id: `${c.id}-${i + 1}`, x, z, name, note, i, c }))
export const SITES = CHALLENGES.map(c => c.site)
export const TOTAL = CHALLENGES.reduce((n, c) => n + c.items.length, 0)
export const challenge = id => CHALLENGES.find(c => c.id === id)

/**
 * Everything the player has earned. A challenge's building and boat kit both follow from it being in `done`,
 * so there is one record of each reward and it cannot be granted twice.
 */
export class Progress {
  constructor() {
    const s = store.get('save', null) || {}
    this.got = new Set(); this.done = {}
    const known = new Set(CHALLENGES.flatMap(c => c.items.map(i => i.id)))
    if (Array.isArray(s.got)) for (const id of s.got) if (known.has(id)) this.got.add(id)
    // saves from before there were five challenges only listed bottle numbers
    if (!s.v) for (const i of store.get('bottles', [])) if (known.has(`bottles-${i + 1}`)) this.got.add(`bottles-${i + 1}`)
    for (const c of CHALLENGES) {
      const date = s.done?.[c.id]
      if (date) { this.done[c.id] = date; for (const i of c.items) this.got.add(i.id) }
      else if (this.count(c) >= c.items.length) this.done[c.id] = new Date().toISOString()
    }
    this.save()
  }
  count(c) { return c.items.reduce((n, i) => n + this.got.has(i.id), 0) }
  get total() { return this.got.size }
  /** Completed challenge IDs, oldest first. */
  get earned() { return Object.keys(this.done).sort((a, b) => this.done[a] < this.done[b] ? -1 : 1) }
  has(id) { return !!this.done[id] }
  /** Returns null if it was already collected, otherwise { count, need, complete }. */
  collect(item) {
    if (this.got.has(item.id)) return null
    this.got.add(item.id); const count = this.count(item.c), need = item.c.items.length, complete = count >= need && !this.has(item.c.id)
    if (complete) this.done[item.c.id] = new Date().toISOString()
    this.save(); return { count, need, complete }
  }
  save() { store.set('save', { v: 1, got: [...this.got], done: this.done }) }
  reset() { this.got.clear(); this.done = {}; this.save() }
}
