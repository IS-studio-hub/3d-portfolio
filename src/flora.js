import * as THREE from 'three'
import { C, part, merge, cyl, ico, seeded, patch, lerp } from './shared.js'

// Trees. Leafy ones are clouds of small cards lit as if they were one round volume, which reads as soft foliage.
const rnd = seeded(77), V = (x, y, z) => new THREE.Vector3(x, y, z)
const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g }

class Cards {
  p = []; n = []; c = []
  tri(a, b, d, na, nb, nd, col) { for (const [v, n] of [[a, na], [b, nb], [d, nd], [a, na], [d, nd], [b, nb]]) { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b) } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g }
}
/** A ball of leaves. cols runs from the shaded underside to the sunlit top. */
function leaves(cards, [cx, cy, cz], r, cols, { n = 64, size = .62, sq = .8 } = {}) {
  const [lo, hi] = cols.map(c => new THREE.Color(c)), col = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + .5) / n * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996, dir = V(Math.cos(a) * q, y, Math.sin(a) * q)
    const at = V(cx, cy, cz).add(dir.clone().multiply(V(r, r * sq, r)).multiplyScalar(.82 + rnd() * .24))
    const nn = dir.clone().add(V(0, .35, 0)).normalize(), f = dir.clone().add(V(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(1.1)).normalize()
    const u = V(rnd() - .5, rnd() - .5, rnd() - .5).cross(f).normalize(), w = f.clone().cross(u), s = size * (.75 + rnd() * .5)
    col.lerpColors(lo, hi, Math.min(1, Math.max(0, y * .5 + .5 + (rnd() - .5) * .35)))
    const A = at.clone().addScaledVector(u, s * .62), B = at.clone().addScaledVector(w, s * .4), D = at.clone().addScaledVector(u, -s * .62), E = at.clone().addScaledVector(w, -s * .4)
    cards.tri(A, B, D, nn, nn, nn, col); cards.tri(A, D, E, nn, nn, nn, col)
  }
}
const core = ([x, y, z], r, c, sq = .8) => part(ico(r * .84, 1), c, [x, y, z], [0, 0, 0], [1, sq, 1])
/** A branch between two points. */
function limb(a, b, r0, r1, color, n = 6) {
  const d = b.clone().sub(a), g = cyl(r1, r0, d.length(), n), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q), m = a.clone().add(b).multiplyScalar(.5)
  return part(flat(g), color, [m.x, m.y, m.z], [e.x, e.y, e.z])
}
export { limb }

function broadleaf(cols, balls, { trunk = '#8a6248', h = 2.4, extra = [] } = {}) {
  const c = new Cards(), parts = [limb(V(0, -.4, 0), V(.08, h, 0), .3, .19, trunk, 7)]
  for (const [x, y, z, r, sq = .82] of balls) { leaves(c, [x, y, z], r, cols, { sq, n: Math.round(46 * r), size: .7 }); parts.push(core([x, y, z], r, cols[0], sq), limb(V(.05, h * .72, 0), V(x * .8, y - r * .3, z * .8), .14, .07, trunk, 5)) }
  return merge([...parts, c.geo(), ...extra])
}
function palm(lean) {
  const parts = [], c = new Cards(), at = t => V(lean * t * t, t * 5.6, lean * .25 * t)
  for (let i = 0; i < 8; i++) { const a = at(i / 8), b = at((i + 1) / 8); parts.push(limb(a, b, .25 - i * .013, .19 - i * .011, i % 2 ? '#a97d54' : '#bb9067', 7)) }
  parts.push(part(ico(.3, 1), '#8a6248', [-.4 + lean, -.05 - .4, 0]))
  const top = at(1), up = V(0, 1, 0)
  for (let k = 0; k < 10; k++) {
    const a = k * .628 + rnd() * .3, dx = Math.cos(a), dz = Math.sin(a), len = 2.5 + rnd() * .7, rise = .35 + (k % 2) * .5
    const sp = i => { const t = i / 7; return V(top.x + dx * len * t, top.y + Math.sin(t * 2.4) * rise - t * t * (1.55 - (k % 2) * .5), top.z + dz * len * t) }
    for (let i = 0; i < 7; i++) {
      const s0 = sp(i), s1 = sp(i + 1), w = .62 * Math.sin((i + 1.1) / 8.2 * Math.PI) + .1, col = new THREE.Color(k % 2 ? '#5aa562' : '#3f8f5c').lerp(new THREE.Color('#b5cf62'), i / 11)
      for (const sd of [-1, 1]) { const tip = s1.clone().add(V(-dz * w * sd + dx * .2, -.2 - w * .28, dx * w * sd + dz * .2)), nn = V(-dz * sd * .5, 1, dx * sd * .5).normalize(); c.tri(s0, s1, tip, up, up, nn, col) }
    }
  }
  for (let k = 0; k < 4; k++) parts.push(part(ico(.17, 1), '#7a5238', [top.x + Math.cos(k * 1.7) * .27, top.y - .22, top.z + Math.sin(k * 1.7) * .27]))
  return merge([...parts, c.geo()])
}
function pine(greens, snow) {
  const p = [part(cyl(.17, .3, 1.8, 7), '#7b563f', [0, .6, 0])]
  for (let i = 0; i < 6; i++) {
    const r = 1.75 - i * .27, y = 1.35 + i * .76, mk = (rr, hh) => { const g = new THREE.ConeGeometry(rr, hh, 14, 1, true), a = g.attributes.position; for (let k = 0; k < a.count; k++) if (a.getY(k) < 0) { const j = k % 15, f = j % 2 && j !== 14 ? .74 : 1; a.setXYZ(k, a.getX(k) * f, a.getY(k) - (f === 1 ? .16 : -.05), a.getZ(k) * f) } return flat(g) }
    p.push(part(mk(r, 1.35), new THREE.Color(greens[0]).lerp(new THREE.Color(greens[1]), i / 5), [0, y, 0], [0, i * .7, 0]), part(new THREE.CircleGeometry(r * .8, 10), greens[0], [0, y - .62, 0], [Math.PI / 2, 0, 0]))
    if (snow) p.push(part(mk(r * .84, 1.08), i % 2 ? '#ffffff' : '#edf5fb', [0, y + .2, 0], [0, i * .7 + .2, 0]))
  }
  return merge(p)
}
function cactus() {
  const g = '#5f9f6a', d = '#4f8b5c', col = (x, y0, y1, r) => [part(flat(cyl(r, r, y1 - y0, 9)), g, [x, (y0 + y1) / 2, 0]), part(flat(new THREE.SphereGeometry(r, 9, 5)), d, [x, y1, 0], [0, 0, 0], [1, .8, 1])]
  return merge([...col(0, -.3, 3.3, .42), ...col(1.05, 1.5, 2.7, .27), ...col(-.95, 1.15, 2.1, .25), part(cyl(.25, .25, 1.05, 8), d, [.55, 1.5, 0], [0, 0, Math.PI / 2]), part(cyl(.23, .23, .95, 8), d, [-.5, 1.15, 0], [0, 0, Math.PI / 2]), part(ico(.2, 1), C.magenta, [0, 3.72, 0]), part(ico(.14, 1), C.yellow, [1.05, 2.98, 0])])
}
function charred() {
  const k = '#33292f', c = new Cards(), p = [limb(V(0, -.4, 0), V(.2, 2.2, 0), .28, .17, k)], tips = [[1.2, 3.5, .3], [-.9, 3.7, .5], [.1, 4.2, -.7], [-1.3, 2.7, -.4]]
  for (const [x, y, z] of tips) { p.push(limb(V(.12, 1.5, 0), V(x * .6, y * .72, z * .6), .13, .09, k, 5), limb(V(x * .6, y * .72, z * .6), V(x, y, z), .09, .03, k, 5)); leaves(c, [x, y, z], .46, ['#b3322c', '#ff9a3d'], { n: 16, size: .42 }) }
  return merge([...p, c.geo()])
}
/** Tall mushroom that stands in for part of the canopy on the mushroom island. */
function toadstool(cap, spot) {
  const s = new THREE.SphereGeometry(1.7, 18, 8, 0, 7, 0, Math.PI / 2), p = [part(cyl(.3, .5, 4, 10), '#f4e9dc', [0, 1.8, 0]), part(cyl(.62, .42, .16, 12), '#e8d8c6', [0, 2.9, 0]), part(s, cap, [0, 3.7, 0], [0, 0, 0], [1, .85, 1]), part(cyl(1.68, .5, .35, 18), '#f0dccb', [0, 3.56, 0])]
  for (const [a, t] of [[.3, .5], [1.7, .85], [2.9, .45], [4.1, .9], [5.2, .55], [0, 0]]) { const q = Math.sin(t), d = V(Math.cos(a) * q, Math.cos(t), Math.sin(a) * q); p.push(part(new THREE.SphereGeometry(.24, 8, 5), spot, [d.x * 1.66, 3.7 + d.y * 1.41, d.z * 1.66], [0, 0, 0], [1, .55, 1])) }
  return merge(p)
}
const dots = (color, r, list) => list.map(([x, y, z]) => part(ico(r, 1), color, [x, y, z]))
const fruit = [[1.1, 3.1, .9], [-.6, 2.9, 1.3], [.4, 3.7, 1.4], [-1.3, 3.4, .5], [1.5, 3.5, -.2], [0, 2.7, 1.2], [.9, 4.2, .6], [-.8, 4.1, .7]]
const orchard = (c, f) => broadleaf(c, [[0, 3.5, 0, 1.55], [.8, 3, .3, .9], [-.8, 3.1, -.1, .95]], { h: 2, extra: dots(f, .15, fruit) })

export const trees = {
  palmA: () => palm(1.7), palmB: () => palm(-.9),
  pine: () => pine(['#2c6350', '#4c8f63']), pineDark: () => pine(['#235246', '#3d7a5a']), snowPine: () => pine(['#3b6f69', '#5b9488'], true),
  oak: () => broadleaf(['#3b7350', '#8dbb5d'], [[0, 4, 0, 1.6], [1.25, 3.3, .3, 1.1], [-1.2, 3.4, -.2, 1.15], [.1, 3.2, 1, .9]]),
  autumn: () => broadleaf(['#a8502f', '#f4a63d'], [[0, 3.9, 0, 1.45], [1.1, 3.2, .2, 1], [-1.05, 3.3, 0, 1.05]]),
  blossomA: () => broadleaf(['#d86f9b', '#ffd3e0'], [[0, 3.7, 0, 1.45], [1.5, 3.2, .2, 1.1], [-1.45, 3.3, -.1, 1.15], [.3, 3, 1.1, .9]], { trunk: '#5f4348' }),
  blossomB: () => broadleaf(['#e59ab2', '#fff1f3'], [[.3, 3.4, 0, 1.3], [-1.1, 2.9, .3, 1], [1.4, 2.8, -.2, .95]], { trunk: '#5f4348', h: 2 }),
  orange: () => orchard(['#3f8455', '#8cc063'], '#ff9a3d'), apple: () => orchard(['#4c8a4b', '#a3c95c'], '#e2424f'),
  round: () => broadleaf(['#4a9a57', '#b2dc68'], [[0, 2.7, 0, 1.25, 1], [0, 4.3, 0, .8, 1]], { h: 3.4 }),
  wind: () => broadleaf(['#566f4e', '#a3b06f'], [[1, 2.9, 0, 1.15, .5], [2.1, 3.1, .1, 1, .45], [.1, 2.6, .3, .75, .5]], { h: 2, trunk: '#76655c' }),
  teal: () => broadleaf(['#3d7f8a', '#a4e0c6'], [[0, 3.8, 0, 1.5], [1.1, 3.1, .3, .95], [-1.1, 3.2, 0, 1]], { trunk: '#6d5a72' }),
  flame: () => broadleaf(['#8f2b34', '#ff8a4a'], [[0, 3.4, 0, 1.3, .7], [1.2, 3, 0, .95, .6], [-1.2, 3.1, .1, 1, .6]], { trunk: '#3a2f34' }),
  charred, cactus, toadA: () => toadstool('#d3246b', '#ffffff'), toadB: () => toadstool('#7f6bc4', '#ffe9a8'),
}
export const leafy = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { vertex: `
  float hgt = max(position.y,0.); vec3 rt = instanceMatrix[3].xyz;
  transformed.x += (sin(uTime*1.1+rt.x*.4)*.016*hgt + sin(uTime*2.7+position.x*2.+position.z*1.7+rt.z)*.03*smoothstep(1.5,3.,hgt));` })
