import * as THREE from 'three'
import { C, part, box, cyl, ico, roundedSlab, seeded } from './shared.js'

// Every maker returns { p: painted parts, l: parts that light up at night }, centred on the ground and facing +z.
const rnd = seeded(41), PI = Math.PI
const tint = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString()
const cone = (r, h, n = 12) => new THREE.ConeGeometry(r, h, n), ball = (r, d = 1) => ico(r, d)
const prism = (d, rise, w) => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, rise); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(PI / 2); return g }

/** Gabled roof with overlapping rows. The ridge runs along x. */
function roof(w, d, rise, y, color, { rows = 5, over = .38, snow = false } = {}) {
  const p = [], run = d / 2 + over, a = Math.atan2(rise, d / 2), L = run / Math.cos(a)
  for (const s of [-1, 1]) for (let i = 0; i < rows; i++) { const t = (i + .5) / rows; p.push(part(box(w + over * 2, .13, L / rows + .1), tint(color, i % 2 ? .9 : 1.04), [0, y + rise + .1 - t * run * Math.tan(a) , s * t * run], [s * (a - .05), 0, 0])) }
  p.push(part(cyl(.13, .13, w + over * 2 + .06, 8), tint(color, .72), [0, y + rise + .16, 0], [0, 0, PI / 2]))
  if (snow) for (const s of [-1, 1]) p.push(part(roundedSlab(w + over * 1.7, L * .9, .1, .3, .1), '#ffffff', [0, y + rise + .2 - run * .46 * Math.tan(a), s * run * .46], [s * a, 0, 0]))
  return p
}
function windowAt(x, y, z, yaw, { w = .8, h = .95, trim = C.white, shut, box: fb } = {}) {
  const p = [], l = [], c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, o) => [x + a * c + o * s, y + b, z - a * s + o * c], r = [0, yaw, 0]
  p.push(part(box(w + .22, h + .22, .1), trim, at(0, 0, .02), r)); l.push(part(box(w, h, .06), '#27406b', at(0, 0, .06), r))
  p.push(part(box(.06, h, .05), trim, at(0, 0, .1), r), part(box(w, .06, .05), trim, at(0, .05, .1), r), part(box(w + .36, .09, .22), trim, at(0, -h / 2 - .1, .1), r))
  if (shut) for (const k of [-1, 1]) { p.push(part(box(.34, h + .1, .07), shut, at(k * (w / 2 + .3), 0, .06), r)); for (let i = -1; i < 2; i++) p.push(part(box(.26, .05, .04), tint(shut, .8), at(k * (w / 2 + .3), i * .26, .11), r)) }
  if (fb) { p.push(part(box(w + .2, .2, .26), C.woodDark, at(0, -h / 2 - .22, .2), r)); for (let i = 0; i < 6; i++) p.push(part(ball(.1, 0), i % 2 ? '#5b9a6c' : [C.magenta, C.yellow, C.white][i % 3], at((i - 2.5) * .15, -h / 2 - .06, .22), r)) }
  return { p, l }
}
function door(x, y, z, color, trim = C.white, w = .95, h = 1.75) {
  const p = [part(box(w + .24, h + .14, .1), trim, [x, y + h / 2 + .04, z + .02]), part(box(w, h, .1), color, [x, y + h / 2, z + .06]), part(ball(.05), C.yellow, [x + w * .34, y + h * .48, z + .15]), part(box(w + .5, .16, .55), '#a9a3a6', [x, y - .06, z + .3]), part(box(w + .8, .16, .9), '#97919a', [x, y - .2, z + .42])]
  for (const k of [-.22, .22]) for (const j of [.3, .72]) p.push(part(box(w * .34, h * .3, .03), tint(color, .82), [x + k * w, y + h * j, z + .115]))
  return p
}
const join = (o, ...rest) => { for (const r of rest) { o.p.push(...r.p); o.l.push(...r.l) } return o }

export function house({ w = 4.6, d = 3.6, h = 2.6, wall = C.white, roofC = C.coral, doorC = C.ink, shut = C.mint, rise = 1.7, snow = false, upper = false, porch = false } = {}) {
  const y0 = .22, o = { p: [part(box(w + .3, 1.6, d + .3), '#a39da4', [0, y0 - .8, 0]), part(box(w, h, d), wall, [0, y0 + h / 2, 0]), part(prism(d, rise, w), wall, [0, y0 + h, 0]), ...roof(w, d, rise, y0 + h, roofC, { snow }), ...door(-w * .24, y0, d / 2, doorC)], l: [] }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) o.p.push(part(box(.18, h, .18), C.white, [x * w / 2, y0 + h / 2, z * d / 2]))
  for (let i = 0; i < 9; i++) o.p.push(part(box(.35, .2, .05), '#b9b3b6', [(rnd() - .5) * w * .9, y0 - .1 - rnd() * .35, d / 2 + .16]))
  join(o, windowAt(w * .2, y0 + h * .55, d / 2, 0, { shut, box: true }), windowAt(w / 2, y0 + h * .55, 0, PI / 2, { shut }), windowAt(-w / 2, y0 + h * .55, 0, -PI / 2, { shut }))
  if (upper) join(o, windowAt(w * .2, y0 + h * .82 + .55, d / 2 - .02, 0, { w: .6, h: .6 }))
  o.p.push(part(box(.6, 1.7, .6), '#b7766a', [w * .28, y0 + h + rise * .75, -d * .2]), part(box(.76, .16, .76), '#94594f', [w * .28, y0 + h + rise * .75 + .86, -d * .2]), part(cyl(.16, .2, .34, 8), '#d98d6f', [w * .28, y0 + h + rise * .75 + 1.08, -d * .2]))
  if (porch) { for (const x of [-.48, .02]) o.p.push(part(cyl(.06, .06, 2, 6), C.white, [x * w - .02, y0 + 1, d / 2 + 1.1])); o.p.push(part(box(w * .5 + .6, .1, 1.4), roofC, [-w * .23, y0 + 2.1, d / 2 + .62], [.16, 0, 0])) }
  o.top = [w * .28, y0 + h + rise * .75 + 1.3, -d * .2]; return o
}
export function logCabin({ w = 5.2, d = 4, snow = false, roofC = '#5a7a63' } = {}) {
  const o = { p: [], l: [] }, n = 8, r = .19, h = n * r * 1.86
  for (let i = 0; i < n; i++) { const y = .25 + r + i * r * 1.86; for (const s of [-1, 1]) { o.p.push(part(cyl(r, r, w + .7, 8), i % 2 ? '#a9764c' : '#9a6a44', [0, y, s * d / 2], [0, 0, PI / 2]), part(cyl(r, r, d + .7, 8), i % 2 ? '#9a6a44' : '#a9764c', [s * w / 2, y + r * .9, 0], [PI / 2, 0, 0])); for (const e of [-1, 1]) o.p.push(part(cyl(r * .8, r * .8, .04, 8), '#dcb283', [e * (w / 2 + .36), y, s * d / 2], [0, 0, PI / 2])) } }
  o.p.push(part(box(w - .1, h, d - .1), '#8a5d3c', [0, .25 + h / 2, 0]), part(box(w + .6, 1.4, d + .6), '#8f8a94', [0, -.45, 0]), part(prism(d, 1.9, w - .1), '#a9764c', [0, .25 + h, 0]), ...roof(w, d, 1.9, .25 + h, roofC, { snow, over: .55 }), ...door(-1.1, .25, d / 2 + .16, '#4f7d6a', '#dcb283'), part(cyl(.14, .14, 2.1, 8), '#4a4550', [1.6, h + 2, -.6]), part(cyl(.24, .24, .12, 8), '#4a4550', [1.6, h + 3.1, -.6]))
  join(o, windowAt(1.1, 1.65, d / 2 + .17, 0, { trim: '#dcb283', w: 1, h: .8, box: !snow }), windowAt(w / 2 + .17, 1.65, 0, PI / 2, { trim: '#dcb283' }))
  o.top = [1.6, h + 3.4, -.6]; return o
}
export function beachHut(color) {
  const o = { p: [], l: [] }, w = 2.1, d = 2.1, h = 2.2
  for (let i = 0; i < 7; i++) { const x = (i - 3) * .3, t = i % 2 ? C.white : color; o.p.push(part(box(.3, h + (1 - Math.abs(x) / 1.05) * .95, .1), t, [x, .4 + (h + (1 - Math.abs(x) / 1.05) * .95) / 2, d / 2]), part(box(.3, h, .1), t, [x, .4 + h / 2, -d / 2])) }
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) o.p.push(part(box(.1, h, .3), i % 2 ? C.white : color, [s * w / 2, .4 + h / 2, (i - 3) * .3])); o.p.push(part(box(1.62, .12, d + .7), tint(color, .82), [s * .62, .4 + h + .5, .1], [0, 0, -s * .74])) }
  for (const [x, z] of [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]]) o.p.push(part(cyl(.09, .09, 1.6, 6), C.woodDark, [x, -.3, z]))
  o.p.push(part(box(2.3, .12, 2.3), C.wood, [0, .4, 0]), ...door(0, .46, d / 2 + .04, C.ink, C.white, .8, 1.6), part(cyl(.2, .2, .06, 14), C.yellow, [0, 2.75, d / 2 + .1], [PI / 2, 0, 0])); return o
}
export function barn() {
  const o = { p: [part(box(6, 3.4, 4.6), '#c0433f', [0, 1.8, 0]), part(box(6.3, 1.4, 4.9), '#a39da4', [0, -.5, 0]), part(prism(4.6, 2.3, 6), '#c0433f', [0, 3.5, 0]), ...roof(6, 4.6, 2.3, 3.5, '#5b6078', { rows: 6 })], l: [] }
  for (let i = -9; i < 10; i++) o.p.push(part(box(.04, 3.4, .05), '#a33632', [i * .31, 1.8, 2.31]))
  for (const s of [-1, 1]) { const x = s * .78; o.p.push(part(box(1.5, 2.5, .1), '#d5534d', [x, 1.45, 2.36]), ...[-1, 1].map(k => part(box(.12, 2.75, .06), C.white, [x, 1.45, 2.44], [0, 0, k * .52])), part(box(1.56, .13, .07), C.white, [x, 2.7, 2.43]), part(box(1.56, .13, .07), C.white, [x, .24, 2.43]), part(box(.13, 2.5, .07), C.white, [x - .72, 1.45, 2.43]), part(box(.13, 2.5, .07), C.white, [x + .72, 1.45, 2.43])) }
  return join(o, windowAt(2.3, 2, 2.3, 0, {}), windowAt(-2.3, 2, 2.3, 0, {}), windowAt(3, 2, 0, PI / 2, {}))
}
export function windmill() {
  const o = { p: [part(cyl(1.7, 2.5, 7.4, 8), '#f6f1e6', [0, 3.4, 0]), part(cyl(2.55, 2.75, 1.5, 8), '#a39da4', [0, .1, 0]), part(cyl(2.3, 2.3, .16, 12), C.wood, [0, 4.2, 0]), part(cyl(1.75, 1.85, .4, 8), C.coral, [0, 7.2, 0]), part(cone(2.1, 1.8, 8), C.coral, [0, 8.2, 0]), part(cyl(.18, .18, 1.6, 8), C.woodDark, [0, 7.1, 1.6], [PI / 2, 0, 0]), ...door(0, .7, 2.2, C.ink)], l: [] }
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; o.p.push(part(cyl(.04, .04, .8, 5), C.wood, [Math.cos(a) * 2.2, 4.6, Math.sin(a) * 2.2])) }
  o.p.push(part(new THREE.TorusGeometry(2.2, .05, 5, 24), C.wood, [0, 5, 0], [PI / 2, 0, 0])); join(o, windowAt(0, 5.7, 1.86, 0, { w: .6, h: .7 }), windowAt(0, 3.3, 2.1, 0, { w: .6, h: .6 }))
  o.sails = [part(ball(.34), C.woodDark, [0, 0, 0])]
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, at = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), 0], r = [0, 0, a]; o.sails.push(part(box(.16, 4.8, .14), C.woodDark, at(0, 2.4), r), part(box(1.05, 3.7, .05), C.white, at(.52, 2.85), r)); for (let k = 0; k < 7; k++) o.sails.push(part(box(1.1, .06, .1), C.wood, at(.52, 1.05 + k * .6), r)); o.sails.push(part(box(.07, 3.7, .1), C.wood, at(1.05, 2.85), r)) }
  return o
}
export const deckChair = c => { const p = []; for (const s of [-1, 1]) p.push(part(box(.08, .09, 1.75), C.wood, [s * .45, .42, 0], [-.42, 0, 0]), part(box(.08, .09, 1.35), C.woodDark, [s * .38, .4, .05], [.55, 0, 0])); for (let i = 0; i < 6; i++) p.push(part(box(.82, .05, .26), i % 2 ? C.white : c, [0, .14 + i * .118 - Math.sin(i / 5 * PI) * .1, .62 - i * .25], [-.42, 0, 0])); p.push(part(roundedSlab(.6, .26, .08, .1, .04), c, [0, .86, -.74], [-.42, 0, 0])); return p }
export function umbrella(c, r = 1.7, h = 2.7) {
  const p = [part(cyl(.05, .06, h, 7), C.white, [0, h / 2, 0]), part(ball(.09), c, [0, h + .16, 0])], n = 12
  for (let i = 0; i < n; i++) { const g = new THREE.ConeGeometry(r, .75, 3, 1, true, i * 2 * PI / n, 2 * PI / n); p.push(part(g, i % 2 ? C.white : c, [0, h - .26, 0])); const a = (i + .5) * 2 * PI / n; p.push(part(new THREE.ConeGeometry(.24, .22, 3), i % 2 ? C.white : c, [Math.sin(a) * r * .95, h - .7, Math.cos(a) * r * .95], [PI, 0, 0], [1, 1, .4])) }
  p.push(part(cone(r * .97, .7, 12), tint(c, .62), [0, h - .29, 0])); return p
}
export const towel = c => [part(box(1, .05, 1.9), c, [0, .06, 0]), ...[-.7, -.4, .4, .7].map(z => part(box(1.01, .055, .12), C.white, [0, .061, z]))]
export const surfboard = (a, b) => [part(new THREE.SphereGeometry(1, 14, 8), a, [0, 1.3, 0], [0, 0, 0], [.34, 1.35, .07]), part(box(.07, 2.3, .15), b, [0, 1.3, 0]), part(cyl(.2, .2, .16, 12), b, [0, 1.9, 0], [PI / 2, 0, 0])]
export function lifeguard() {
  const p = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.push(part(cyl(.1, .13, 3.6, 7), C.white, [x * 1.05, 1.2, z * .95], [-z * .1, 0, x * .1]))
  p.push(part(box(2.6, .16, 2.6), C.wood, [0, 2.6, 0]), part(box(1.9, 1.5, 1.7), C.coral, [0, 3.4, -.3]), part(box(1.3, .8, .1), C.ink, [0, 3.55, .57]), part(box(2.5, .14, 2.5), C.white, [0, 4.25, 0], [.1, 0, 0]), part(box(1.6, .4, .06), C.white, [0, 2.95, .58])); for (let i = 0; i < 7; i++) p.push(part(box(.8, .07, .1), C.wood, [0, .3 + i * .36, 1.95 - i * .1])); for (const s of [-1, 1]) p.push(part(box(.08, 2.7, .1), C.wood, [s * .42, 1.3, 1.65], [-.27, 0, 0]), part(cyl(.04, .04, .7, 5), C.white, [s * 1.2, 3, 1.2]))
  p.push(part(cyl(.035, .035, 1.6, 5), C.white, [.9, 5, -.7]), part(box(.8, .45, .04), C.yellow, [1.3, 5.5, -.7]), part(new THREE.TorusGeometry(.28, .09, 7, 16), C.white, [-.6, 3.1, .64])); return p
}
export function stall(c, sign) {
  const o = { p: [part(box(2.9, 1, 1), C.white, [0, .5, .5]), part(box(3.1, .12, 1.25), C.wood, [0, 1.04, .5]), part(box(2.9, 2.6, .1), tint(c, .8), [0, 1.3, -.9])], l: [] }
  for (let i = 0; i < 7; i++) o.p.push(part(box(.3, .75, .04), i % 2 ? c : C.white, [(i - 3) * .42, .5, 1.02]), part(box(.45, .07, 2.7), i % 2 ? C.white : c, [(i - 3) * .45, 2.85, .3], [.2, 0, 0]), part(cyl(.225, .225, .07, 10, false), i % 2 ? C.white : c, [(i - 3) * .45, 2.5, 1.62], [PI / 2 + .1, 0, 0]))
  for (const [x, z] of [[-1.45, 1.35], [1.45, 1.35]]) o.p.push(part(cyl(.06, .06, 2.6, 7), C.white, [x, 1.3, z])); for (let i = 0; i < 6; i++) o.p.push(part(ball(.15), [C.yellow, C.coral, C.magenta, C.mint][i % 4], [(i - 2.5) * .42, 1.24, .45 + (i % 2) * .2]))
  o.p.push(part(box(1.7, .55, .1), C.ink, [0, 3.35, .9]), ...sign); for (let i = 0; i < 8; i++) o.l.push(part(ball(.07), C.yellow, [(i - 3.5) * .4, 2.42, 1.75])); return o
}
export function bigTent(c, r = 3, h = 2.4) {
  const p = [], n = 16; for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, k = i % 2 ? C.white : c; p.push(part(new THREE.CylinderGeometry(r, r, h, 2, 1, true, a, 2 * PI / n), k, [0, h / 2, 0]), part(new THREE.CylinderGeometry(.12, r * 1.12, 2.2, 2, 1, true, a, 2 * PI / n), k, [0, h + 1.05, 0]), part(cone(.32, .36, 3), k, [Math.sin(a + PI / n) * r * 1.09, h - .14, Math.cos(a + PI / n) * r * 1.09], [PI, 0, 0], [1, 1, .5])) }
  p.push(part(cyl(.05, .05, 1.3, 6), C.white, [0, h + 2.7, 0]), part(box(.8, .4, .04), C.yellow, [.42, h + 3.1, 0]), part(box(1.3, 1.8, .12), C.ink, [0, .9, r - .06])); return p
}
export function bunting(a, b, sag = .8) { // [x,y,z] to [x,y,z]
  const p = [], n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / .75), yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t]
  for (let i = 0; i < n; i++) { const m = at((i + .5) / n); p.push(part(cone(.24, .46, 3), [C.magenta, C.yellow, C.white, C.mint, C.coral][i % 5], [m[0], m[1] - .24, m[2]], [PI, yaw, 0], [1, 1, .2]), part(box(.8, .03, .03), C.ink, m, [0, yaw, 0])) } return p
}
export const lampPost = () => ({ p: [part(cyl(.07, .1, 3, 8), C.ink, [0, 1.5, 0]), part(cyl(.2, .26, .3, 8), C.ink, [0, .12, 0]), part(cyl(.05, .24, .26, 6), C.ink, [0, 3.62, 0]), part(cyl(.2, .14, .08, 6), C.ink, [0, 3.04, 0])], l: [part(cyl(.2, .15, .4, 6), '#ffe9a8', [0, 3.28, 0])] })
export const bench = () => [...[-.25, 0, .25].map(z => part(box(1.8, .07, .2), C.wood, [0, .52, z])), ...[.8, 1.05].map(y => part(box(1.8, .18, .07), C.wood, [0, y, -.38], [-.15, 0, 0])), ...[-.75, .75].flatMap(x => [part(box(.09, .52, .6), C.ink, [x, .26, 0]), part(box(.09, .7, .08), C.ink, [x, .8, -.42], [-.15, 0, 0])])]
export function fence(x0, z0, x1, z1, y = () => 0, c = C.wood) { const p = [], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.5)), yaw = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; p.push(part(box(.16, 1.5, .16), tint(c, .85), [x, y(x, z) + .5, z], [0, yaw, 0])); if (i < n) { const mx = x + (x1 - x0) / n / 2, mz = z + (z1 - z0) / n / 2; for (const h of [.5, .95]) p.push(part(box(L / n, .13, .07), c, [mx, y(mx, mz) + h, mz], [0, yaw, 0])) } } return p }
export function rock(seed, c = '#a7a3ad', top = '#c3bfc4') { // unit boulder, lighter where it faces up
  const r = seeded(seed), g = ico(1, 2), p = g.attributes.position, seen = {}
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), f = seen[k] ??= .84 + r() * .26 - (Math.sin(p.getX(i) * 3 + seed) + Math.cos(p.getZ(i) * 2.6 + seed)) * .07; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f) }
  g.computeVertexNormals(); const o = part(g, c), n = o.attributes.normal, col = o.attributes.color, t = new THREE.Color(top), b = new THREE.Color(c); for (let i = 0; i < n.count; i++) { const k = Math.max(0, n.getY(i)) ** 1.5; col.setXYZ(i, b.r + (t.r - b.r) * k, b.g + (t.g - b.g) * k, b.b + (t.b - b.b) * k) } return o
}
export function igloo() { const p = [], R = 2.3; for (let j = 0; j < 6; j++) { const a0 = j * PI / 12.4, n = Math.max(4, Math.round(17 * Math.cos(a0))); for (let i = 0; i < n; i++) { const a = (i + (j % 2) * .5) / n * 2 * PI, y = Math.sin(a0 + .12) * R, r = Math.cos(a0 + .12) * R; p.push(part(box(2 * PI * r / n * .96, .6, .4), (i + j) % 3 ? '#eef6fb' : '#d5e6f1', [Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0])) } } p.push(part(ball(R * .97, 2), '#c4d9e8', [0, 0, 0]), part(cyl(1.05, 1.05, 1.9, 14), '#eef6fb', [0, .1, 2.6], [PI / 2, 0, 0]), part(cyl(.78, .78, 1.95, 14), C.ink, [0, .05, 2.62], [PI / 2, 0, 0])); return p }
export function dinghy(c, sail) { const s = new THREE.Shape(); s.moveTo(-1.9, -.6); s.lineTo(-1.9, .6); s.quadraticCurveTo(1, 1.15, 2.4, 0); s.quadraticCurveTo(1, -1.15, -1.9, -.6); const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2 }); g.rotateX(-PI / 2); const p = [part(g, c, [0, -.15, 0]), part(roundedSlab(3, .9, .1, .3, 0), C.wood, [-.1, .43, 0]), part(box(.4, .1, 1.3), C.woodDark, [-.8, .6, 0])]; if (sail) { const tri = (pts, k) => { const t = new THREE.Shape(); pts.forEach(([x, y], i) => i ? t.lineTo(x, y) : t.moveTo(x, y)); return part(new THREE.ExtrudeGeometry(t, { depth: .05, bevelEnabled: false }), k) }; p.push(part(cyl(.05, .07, 5, 7), C.woodDark, [.5, 2.9, 0]), tri([[.35, 1.1], [.35, 5.1], [-1.9, 1.1]], sail), tri([[.65, 1.1], [.65, 4.6], [2.2, .9]], C.white)) } return p }
export function ferris() { const rim = [], l = [], R = 5.6; for (const z of [-.7, .7]) { rim.push(part(new THREE.TorusGeometry(R, .11, 6, 50), C.magenta, [0, 0, z]), part(new THREE.TorusGeometry(R * .55, .07, 6, 36), C.white, [0, 0, z])); for (let i = 0; i < 10; i++) { const a = i * PI / 5; rim.push(part(box(.1, R, .1), C.white, [Math.sin(a) * R / 2, Math.cos(a) * R / 2, z], [0, 0, -a])); for (const k of [0, .5]) l.push(part(ball(.13), [C.yellow, C.white, C.coral][i % 3], [Math.sin(a + k * PI / 5) * R, Math.cos(a + k * PI / 5) * R, z * 1.18])) } } for (let i = 0; i < 10; i++) { const a = i * PI / 5; rim.push(part(cyl(.06, .06, 1.5, 6), C.ink, [Math.sin(a) * R, Math.cos(a) * R, 0], [PI / 2, 0, 0])) } rim.push(part(cyl(.5, .5, 1.9, 14), C.yellow, [0, 0, 0], [PI / 2, 0, 0]))
  const stand = []; for (const z of [-1.3, 1.3]) for (const s of [-1, 1]) stand.push(part(box(.3, 7.6, .26), C.ink, [s * 1.35, 3.4, z], [0, 0, s * .36])); stand.push(part(cyl(.16, .16, 3, 8), C.ink, [0, 6.9, 0], [PI / 2, 0, 0]), part(roundedSlab(6, 4, .3, .4, .05), C.wood, [0, -.1, 0]))
  const cab = c => [part(cyl(.75, .6, .75, 10), c, [0, -1.25, 0]), part(cyl(.76, .76, .1, 10), C.white, [0, -.88, 0]), part(cone(.95, .45, 10), c, [0, -.12, 0]), ...[0, 1, 2, 3].map(i => part(cyl(.03, .03, .7, 5), C.white, [Math.cos(i * PI / 2 + .8) * .65, -.6, Math.sin(i * PI / 2 + .8) * .65]))]
  return { rim, l, stand, cab, R, y: 6.9 } }
export function carousel() { const turn = [part(cyl(3.7, 3.7, .2, 28), C.wood, [0, .42, 0]), part(cyl(.55, .7, 3.2, 12), C.yellow, [0, 2, 0])], l = [], n = 16; for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; turn.push(part(new THREE.CylinderGeometry(.1, 4.1, 1.5, 2, 1, true, a, 2 * PI / n), i % 2 ? C.white : C.coral, [0, 4.5, 0]), part(new THREE.CylinderGeometry(4.1, 4.1, .5, 2, 1, true, a, 2 * PI / n), i % 2 ? C.coral : C.white, [0, 3.55, 0])); l.push(part(ball(.09), C.yellow, [Math.sin(a) * 4.15, 3.3, Math.cos(a) * 4.15])) } turn.push(part(cyl(4.05, 4.05, .06, 28), '#b8584a', [0, 3.75, 0]), part(ball(.3), C.yellow, [0, 5.4, 0]))
  for (let i = 0; i < 7; i++) { const a = i * 2 * PI / 7, x = Math.sin(a) * 2.8, z = Math.cos(a) * 2.8, y = 1.35 + (i % 2) * .35, c = [C.magenta, C.mint, C.yellow, '#7f6bc4', C.white, C.coral, '#5d86a6'][i]; turn.push(part(cyl(.05, .05, 3.2, 6), C.white, [x, 2, z]), part(ball(.42, 2), c, [x, y, z], [0, a + PI / 2, 0], [.62, .75, 1.35]), part(cone(.34, .5, 4), c, [x + Math.sin(a - PI / 2) * .62, y + .06, z + Math.cos(a - PI / 2) * .62], [0, a, 0], [.9, 1, .4]), part(cone(.2, .4, 4), C.white, [x, y + .4, z], [0, a, 0], [1.3, 1, .4]), part(ball(.05, 0), C.ink, [x + Math.sin(a + PI / 2 - .3) * .5, y + .1, z + Math.cos(a + PI / 2 - .3) * .5])) } return { turn, l, base: [part(cyl(4, 4.2, .5, 28), C.white, [0, .1, 0])] } }
export { tint, windowAt, door, roof, prism, cone, ball }
