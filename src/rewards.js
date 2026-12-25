// The five collecting challenges: what to find, what it builds and what it adds to the boat.
// Plain data and bookkeeping only. Models are in collectibles.js, landmarks.js and boat.js.
import { store } from './shared.js'

// Lines the neighbours say in the game, from the cast profiles in the design document
const letters = [
  ['Shay', '“The last bus leaves the stop at seven. After that the street is yours.”'], ['Elias', '“A good name takes fifty years and one night.”'],
  ['Itamar', '“A business is a list of people who trust you. Start the list before you start the business.”'], ['Oren', '“Money you don’t show is money nobody asks you for.”'],
  ['Noy', '“When Yafit is cooking, knock. She always makes too much.”'], ['Lev', '“A car that’s looked after never needs a thief’s screwdriver. It needs its key.”'],
  ['Roni', '“Tommy hides marbles in the courtyard tree roots.”'], ['Dr. Hassan', '“A cut washed now is a fever saved later. Come to me first.”'],
]

/** Items are [x, z, name, note]. The order gives each one its permanent ID, so add new ones at the end. */
export const CHALLENGES = [
  { id: 'bottles', one: 'Bottle', title: 'Gazoz bottles', tone: '#bfe6d3',
    building: { name: 'The Gazoz Bottle', at: 'on Key money island', text: 'A bottle seven storeys tall. The ship inside is the one that sails from Haifa to America, if you choose to leave.' },
    site: { x: -65, z: 94, r: 6.6, h: 1.15 },
    boat: { name: 'Gazoz green', text: 'Lacquer the green of a gazoz bottle, a brass rub rail, portholes and bow stripes.' },
    items: [[25, 31], [-29, -22], [-118, 17], [127, -12], [-38, 62], [33, 112], [30, -91], [-103, -41]].map(([x, z], i) => [x, z, `From ${letters[i][0]}`, letters[i][1]]) },
  { id: 'cameras', one: 'Camera', title: 'Vintage cameras', tone: '#f6d9b0',
    building: { name: 'The Camera House', at: 'in Old Jaffa', text: 'Drive in through the lens. Pictures from Arbitrium hang on the back wall.' },
    site: { x: -67.5, z: -21, r: 7.4, h: 1.5 },
    boat: { name: 'City lookout', text: 'A lit dashboard, a turning radar, searchlights and life rings, for finding your way round Tel Aviv after dark.' },
    items: [
      [-105, 7, 'The school walk', 'Shiran leads the children out of Bialik 8 at 7:24.'],
      [-86, -26, 'The courtyard tree', 'The neighbours gather under it while the children play.'],
      [91, -10, 'Dizengoff Square', 'The pool, twelve palms and thirty benches.'],
      [-33, 94, 'The seafront', 'The big hotels, with the beach in front.'],
      [0, 109, 'The Artists’ House', 'Ronen sculpts downstairs. Itamar paints upstairs.'],
      [-83, -101, 'The barbershop', 'Sharon Biton’s chairs, on the ground floor of Bialik 8.'],
      [57, -98, 'The gazoz stand', 'Fizzy water and syrup, by the wall of the store. It can be yours.'],
      [-92, 49, 'The clinic door', 'Muli stands guard. He sees everything and says nothing.'],
      [83, 74, 'The No. 5 bus', 'Shay drives it round five stops, all day long.'],
      [118, -62, 'The lending shelf', 'Twenty-four books on the pavement. Reading there is free.'],
      [3, -101, 'Friday supper', 'Candles, a blessing over wine and a full table in flat 8.'],
      [53, 75, 'The first rain', 'The streets turn wet and everyone looks for a roof.'],
    ] },
  { id: 'records', one: 'Record', title: 'Vinyl records', tone: '#f3c3d4',
    building: { name: 'The Record Pavilion', at: 'on the beach at Bialik Street', text: 'A turning record for a roof and a dance floor below, for the wedding the whole building comes to.' },
    site: { x: -19, z: 4.5, r: 6.8, h: .85 },
    boat: { name: 'Living room', text: 'The cabin opens up like a flat in Bialik 8: two armchairs, a rug, speakers and a record player.' },
    items: [
      [-2, -15, 'Bialik Street Waltz'],
      [25, -9, 'Last Bus at Seven'],
      [109, 12, 'The Dizengoff Fountain'],
      [65, -18, 'Gazoz Stand Shuffle'],
      [83, 31, 'Football in the Courtyard'],
      [-24, 94, 'The Jaffa Port Mambo'],
      [-5, 103, 'Washing on the Roof'],
      [-89, -99, 'The Young Scout'],
      [-58, -119, 'Moon over the Block'],
      [96, -96, 'Rain at Three in the Morning'],
      [-110, 83, 'The Way I Heard It'],
      [-117, 52, 'Everybody Tells Yafit'],
      [-116, -53, 'Taller than Mother Now'],
      [-70, 86, 'Key Money Blues'],
      [-73, -9, 'Old Jaffa by Night'],
    ] },
  { id: 'keys', one: 'Key', title: 'Vintage keys', tone: '#d5d3ee',
    building: { name: 'The Key Tower', at: 'at the edge of Jaffa port', text: 'A brass key standing in its lock. In the game every flat has a door that locks, and someone who carries the key.' },
    site: { x: 28, z: 87, r: 6.2, h: .95 },
    boat: { name: 'A place of your own', text: 'Your flat 9 on the water: a railed upper deck with a bench, wheel and ladder, plus wider side decks.' },
    items: [
      [8.5, 103, 'Flat 8', 'Home. The one key you can never throw away.'],
      [5, 77, 'Flat 9', 'It stands empty. From eighteen, Yafit may rent it to you.'],
      [-77, -18, 'The school', 'Margalit has a key of her own and opens up before eight.'],
      [46, 63, 'The clinic', 'The back door sticks. Elias has been asked twice.'],
      [-52, 98, 'A hotel room', 'Fourteen lira a night, and out by noon.'],
      [11, -119, 'The Artists’ House', 'Clay on the ground floor, canvases upstairs.'],
      [-71, -100, 'The roof hatch', 'It lifts if you push the left side. Elias hung it himself.'],
      [-103, 49, 'The barbershop', 'Sharon opens in the morning and shuts early on Friday.'],
      [127, -41, 'Lev’s truck', 'One key, one truck. He lends it to people he trusts.'],
      [48, -108, 'Ze’ev’s store', 'The Gas & Dash. Buy your food before Shabbat.'],
    ] },
  { id: 'stars', one: 'Star', title: 'Golden stars', tone: '#fbe49a',
    building: { name: 'The Star Observatory', at: 'in the Sharav desert', text: 'Twenty stars for the twenty years of a life. The game’s own night sky puts the real stars in their true places.' },
    site: { x: 111, z: -45, r: 7.8, h: .95 },
    boat: { name: 'The 1976 finish', text: 'Twenty years on, you have made it: midnight hull, gold trim, teak decking, a star prow and running lights.' },
    items: [
      [105, 76, '1956', 'Thirteen. It starts at 7:12 on a Sunday morning in September.'],
      [71, -108, '1957', 'Fourteen. Last year’s shoes no longer fit.'],
      [-34, -30, '1958', 'Fifteen. Taller than Mother now.'],
      [38, -26, '1959', 'Sixteen. Rationing ends. Lev might trust you with a key.'],
      [-40, 34, '1960', 'Seventeen. The agora replaces the pruta. One more year to go.'],
      [-32, 107, '1961', 'Eighteen. Grown up. The call-up papers arrive, and flat 9 could be yours.'],
      [108, -86, '1962', 'Nineteen. Life goes on in Bialik Street, with you or without you.'],
      [-127, -57, '1963', 'Twenty. With the right papers, you could be a teacher.'],
      [130, 128, '1964', 'Twenty-one. The bank will lend you money now.'],
      [-130, -128, '1965', 'Twenty-two. Jaffa port closes. The dockworkers go to the factories.'],
      [-128, 124, '1966', 'Twenty-three. Work is short, and a ship to America is one way out.'],
      [0, -86, '1967', 'Twenty-four. A lawyer at last, if you did the studying.'],
      [-91, -22, '1968', 'Twenty-five. Israeli television begins. From now on you may end your story.'],
      [-66, -104, '1969', 'Twenty-six. The youngest age at which anyone will call you Doctor.'],
      [126, -61, '1970', 'Twenty-seven. Prices are climbing faster now.'],
      [93, -25, '1971', 'Twenty-eight. New houses go up, taller than the old ones.'],
      [-125, 71, '1972', 'Twenty-nine. The neighbours you grew up with are going grey.'],
      [-101, 1, '1973', 'Thirty. Everything costs more than it did last year.'],
      [66, 113, '1974', 'Thirty-one. The street remembers what you did at fourteen.'],
      [132, 30, '1975', 'Thirty-two. One birthday left. What will they write about you?'],
    ] },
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
