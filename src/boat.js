import * as THREE from 'three'
import { C, part, merge, mesh, box, cyl, ico, roundedSlab, glow, U } from './shared.js'

// The player's boat. The base craft is always there; each finished challenge bolts one kit onto it.
// Kits can arrive in any order, so anything that would clash moves to a free mounting point instead.
const PI = Math.PI, TEAK = '#b9803f', GOLD = '#f0b93a'
const gloss = (color, specular = '#888888', shininess = 70) => new THREE.MeshPhongMaterial({ color, specular, shininess })
const metal = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#fff0b8', shininess: 80, flatShading: true })
const lights = new THREE.MeshBasicMaterial({ vertexColors: true })
const glass = new THREE.MeshPhongMaterial({ color: '#bfeee6', transparent: true, opacity: .34, specular: '#ffffff', shininess: 120, depthWrite: false })
export function starGeo(R, r, depth, n = 5) {
  const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n, k = i % 2 ? r : R; i ? s.lineTo(Math.sin(a) * k, Math.cos(a) * k) : s.moveTo(0, k) }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: depth * .35, bevelThickness: depth * .35, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return g
}
let poolTex
function underglow() {
  if (!poolTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); poolTex = new THREE.CanvasTexture(c) }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 8.4), new THREE.MeshBasicMaterial({ map: poolTex, color: '#ffc65a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = -.62; m.renderOrder = 4; return m
}

export class BoatModel {
  constructor() {
    const g = this.group = new THREE.Group(), add = (...o) => { g.add(...o); return o[0] }
    this.kits = {}; this.fitted = []; this.anim = []; this.t = 0
    this.hullPaint = gloss(C.magenta, '#000000'); this.ductPaint = gloss(C.magenta, '#000000')
    this.skirt = add(mesh(merge([part(roundedSlab(2.1, 4.1, .16, .8, .3), C.ink, [0, -.28, 0]), ...[-1.3, -.45, .45, 1.3].map(z => part(box(2.74, .4, .09), '#2c3d63', [0, -.17, z]))])))
    add(mesh(roundedSlab(2.15, 4.2, .14, .75, .1), this.hullPaint)).position.y = .24
    add(mesh(merge([
      part(roundedSlab(1.9, 3.9, .1, .65, .04), C.white, [0, .47, 0]),
      part(box(.7, .5, .8), C.ink, [0, .8, .85]), part(box(.12, 1.1, .12), C.white, [-.62, 1.0, 1.35], [0, 0, .25]), part(box(.12, 1.1, .12), C.white, [.62, 1.0, 1.35], [0, 0, -.25]),
      part(cyl(.13, .16, .12, 10), C.yellow, [0, .66, -1.72], [PI / 2, 0, 0]),
    ])))
    this.cabin = add(mesh(merge([part(roundedSlab(1.3, 1.45, .5, .35, .07), C.white, [0, .6, -.5]), part(roundedSlab(1.22, 1.4, .34, .33, .07), C.ink, [0, 1.12, -.48]), part(roundedSlab(1.3, 1.45, .06, .35, .06), C.white, [0, 1.5, -.44])])))
    this.rails = add(mesh(merge([-1, 1].flatMap(s => [part(cyl(.035, .035, 1.7, 6), C.yellow, [s * .95, .86, .2], [PI / 2, 0, 0]), ...[-.6, .2, 1].map(z => part(cyl(.03, .03, .32, 5), C.yellow, [s * .95, .7, z]))]))))
    const duct = add(mesh(new THREE.TorusGeometry(.86, .13, 8, 26), this.ductPaint)); duct.position.set(0, 1.55, 1.42); const d2 = duct.clone(); d2.position.z = 1.66; add(d2)
    this.fan = add(new THREE.Group()); this.fan.position.set(0, 1.55, 1.52)
    this.fan.add(mesh(merge([part(cyl(.13, .13, .3, 10), C.ink, [0, 0, 0], [PI / 2, 0, 0]), ...[0, 1, 2, 3].map(i => { const a = i * PI / 2; return part(box(.2, .7, .05), C.yellow, [Math.sin(a) * .42, Math.cos(a) * .42, 0], [0, .5, -a]) })])))
    this.rudders = [-.35, .35].map(x => { const r = mesh(part(box(.06, 1.35, .5), C.yellow, [0, 0, .25])); r.position.set(x, 1.55, 1.78); return add(r) })
    this.mast = add(new THREE.Group()); this.mast.add(mesh(part(cyl(.02, .03, 1.1, 5), C.ink, [0, .55, 0])))
    this.flag = mesh(part(new THREE.PlaneGeometry(.6, .34, 6, 1), C.yellow, [.3, 0, 0]), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.flag.position.y = .94; this.mast.add(this.flag)
    const lamp = add(new THREE.Mesh(new THREE.CircleGeometry(.12, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4' }))); lamp.rotation.y = PI; lamp.position.set(0, .66, -1.8)
    const gl = add(glow('#fff0b8', 1.8)); gl.position.set(0, .7, -1.95)
    this.fit([])
  }

  /** Shows exactly these kits. fresh: a kit to pop into place rather than simply appear. */
  fit(ids, fresh) {
    const has = id => ids.includes(id); this.fitted = [...ids]
    for (const id of ids) if (!this.kits[id]) { this.kits[id] = KITS[id](this); this.group.add(this.kits[id]) }
    for (const id in this.kits) this.kits[id].visible = has(id)
    // paint
    const p = this.hullPaint, d = this.ductPaint
    if (has('stars')) { p.color.set('#1b2c66'); p.specular.set('#9db4ff'); p.shininess = 110; d.color.set(GOLD); d.specular.set('#fff3c4'); d.shininess = 90 }
    else if (has('bottles')) { p.color.set('#0f7a5f'); p.specular.set('#a9ead6'); p.shininess = 100; d.color.set(C.magenta); d.specular.set('#ff9ac4'); d.shininess = 90 }
    else for (const m of [p, d]) { m.color.set(C.magenta); m.specular.set('#000000') }
    // mounting points
    this.cabin.visible = !has('records'); this.rails.visible = !has('keys')
    if (this.hub) this.hub.visible = has('stars')
    if (this.roofStripes) this.roofStripes.visible = !has('records')
    if (this.arch) this.arch.position.set(0, has('keys') ? 1.92 : 1.6, has('keys') ? -.2 : -.02)
    this.mast.position.set(...(has('keys') ? [1.02, 1.92, 1.06] : has('records') || has('cameras') ? [.7, 1.56, -.42] : [.5, 1.5, .1]))
    this.top = has('keys') ? 1.92 : 1.6
    if (fresh && this.kits[fresh]) this.anim = this.kits[fresh].children.map((o, i) => { const s = { o, s: o.scale.clone(), t: -i * .13 }; o.scale.setScalar(.001); return s })
  }
  /** Boxes [hx, hy, hz, x, y, z] for the parts that stick out past the original craft. */
  get boxes() {
    const h = id => this.fitted.includes(id), b = []
    if (h('cameras')) b.push([.66, .5, .14, 0, this.arch.position.y + .5, this.arch.position.z])
    if (h('keys')) b.push([1.75, .08, 1.35, 0, .57, 0], [1.3, .3, .79, 0, 1.98, .41])
    if (h('stars')) b.push([.4, .16, .5, 0, .36, -2.45])
    return b
  }
  update(dt, time, night = 0) {
    this.t += dt; if (this.radar) this.radar.rotation.y = time * 2.2; if (this.disc) this.disc.rotation.y = -time * 3; if (this.pool) this.pool.material.opacity = night * .75 * (1 - U.uChart.value)
    if (this.anim.length) { this.anim = this.anim.filter(a => { a.t += dt * 1.7; const k = Math.min(1, Math.max(0, a.t)), e = k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * 9); a.o.scale.copy(a.s).multiplyScalar(Math.max(.001, e)); return k < 1 }) }
  }
}

const group = (...o) => { const g = new THREE.Group(); g.add(...o.filter(Boolean)); return g }
const KITS = {
  // 1. Lacquer and brass
  bottles(b) {
    // the green band is part of the kit, so it still shows once the last upgrade repaints the hull
    const brass = merge([part(roundedSlab(2.33, 4.38, .09, .82, .04), '#0f7a5f', [0, .4, 0]), part(roundedSlab(2.34, 4.39, .03, .82, .05), GOLD, [0, .3, 0]), part(new THREE.TorusGeometry(.9, .045, 6, 30), GOLD, [0, 1.55, 1.27]), ...[-1, 1].flatMap(s => [...[-.98, -.04].flatMap(z => [part(cyl(.17, .17, .05, 16), GOLD, [s * .755, .86, z], [0, 0, PI / 2])]), part(cyl(.05, .07, .16, 8), GOLD, [s * .74, .69, 1.62]), part(cyl(.09, .09, .04, 8), GOLD, [s * .74, .78, 1.62])])])
    const panes = merge([-1, 1].flatMap(s => [-.98, -.04].map(z => part(cyl(.11, .11, .06, 14), '#24456f', [s * .76, .86, z], [0, 0, PI / 2]))))
    const stripes = merge([-1, 1].flatMap(s => [part(box(.1, .05, .44), C.magenta, [s * .62, .625, -1.62], [0, s * .55, 0]), part(box(.1, .05, .36), '#0f7a5f', [s * .78, .625, -1.5], [0, s * .55, 0]), part(box(.05, .05, 2.2), '#0f7a5f', [s * .87, .625, .25])]))
    b.roofStripes = mesh(merge([-1, 1].map(s => part(box(.14, .05, 1.36), '#0f7a5f', [s * .2, 1.625, -.44]))))
    return group(mesh(brass, metal), mesh(panes), mesh(stripes), b.roofStripes)
  },
  // 2. Navigation station
  cameras(b) {
    const desk = merge([part(box(1.06, .3, .24), C.ink, [0, .75, -1.47]), part(box(1.12, .05, .34), TEAK, [0, .93, -1.47], [.22, 0, 0]), part(ico(.09, 2), C.white, [.42, .99, -1.45]), part(cyl(.11, .11, .04, 12), GOLD, [.42, .95, -1.45])])
    const screens = merge([[-.3, '#7ff5dc', .36], [.1, '#ffd977', .3]].map(([x, c, w]) => part(box(w, .03, .2), c, [x, .965, -1.47], [.22, 0, 0])))
    const rings = merge([-1, 1].flatMap(s => Array.from({ length: 8 }, (_, i) => part(new THREE.TorusGeometry(.17, .055, 6, 4, PI / 4), i % 2 ? C.white : C.coral, [s * .79, .88, -.51], [0, PI / 2, i * PI / 4]))))
    b.radar = group(mesh(merge([part(box(1.05, .11, .15), C.white, [0, 0, 0]), part(box(1.05, .04, .16), C.magenta, [0, 0, 0])]))); b.radar.position.y = 1.12
    b.arch = group(mesh(merge([...[-1, 1].flatMap(s => [part(cyl(.05, .06, .86, 8), C.white, [s * .58, .43, 0]), part(new THREE.SphereGeometry(.16, 12, 7, 0, 7, 0, PI / 2), C.white, [s * .5, .9, 0]), part(cyl(.1, .13, .2, 10), C.ink, [s * .3, .74, -.1], [PI / 2, 0, 0])]), part(box(1.3, .09, .2), C.white, [0, .86, 0]), part(cyl(.07, .1, .2, 8), C.ink, [0, 1, 0])])), mesh(merge([-1, 1].map(s => part(cyl(.09, .09, .03, 10), '#fff6cf', [s * .3, .74, -.215], [PI / 2, 0, 0]))), lights, false), b.radar)
    for (const s of [-1, 1]) { const g = glow('#fff0b8', 1.1); g.position.set(s * .3, .74, -.3); b.arch.add(g) }
    return group(mesh(desk), mesh(screens, lights, false), mesh(rings), b.arch)
  },
  // 3. Lounge cabin
  records(b) {
    const shell = merge([...[-1, 1].map(s => part(box(.08, .62, 1.56), C.white, [s * .7, .86, -.5])), part(box(1.48, .62, .08), C.white, [0, .86, -1.25]), ...[-1, 1].map(s => part(box(.42, .62, .08), C.white, [s * .53, .86, .25])), ...[[-1, -1.24], [1, -1.24], [-1, .24], [1, .24]].map(([s, z]) => part(box(.09, .42, .09), TEAK, [s * .69, 1.35, z])), ...[-1, 1].map(s => part(box(.11, .08, 1.62), TEAK, [s * .69, 1.56, -.5])), ...[-1.25, .25].map(z => part(box(1.49, .08, .11), TEAK, [0, 1.56, z])), part(box(1.34, .05, 1.44), TEAK, [0, .63, -.5]), ...[-.45, -.15, .15, .45].map(x => part(box(.02, .055, 1.44), '#8f5f2c', [x, .632, -.5]))])
    const panes = merge([...[-1, 1].map(s => part(box(.03, .36, 1.4), C.white, [s * .69, 1.34, -.5])), part(box(1.3, .36, .03), C.white, [0, 1.34, -1.25])])
    const chair = x => [part(roundedSlab(.4, .4, .12, .08, .03), C.magenta, [x, .7, -.88]), part(roundedSlab(.4, .12, .32, .05, .03), C.magenta, [x, .78, -1.09]), ...[-1, 1].map(s => part(roundedSlab(.08, .36, .16, .03, .02), '#b01b59', [x + s * .19, .76, -.88]))]
    const room = merge([...chair(-.36), ...chair(.36), part(cyl(.36, .36, .02, 22), C.yellow, [0, .67, -.48]), part(cyl(.25, .25, .025, 20), C.coral, [0, .672, -.48]), part(box(.62, .26, .26), TEAK, [0, .79, .05]), part(box(.36, .04, .24), C.white, [0, .94, .05]), ...[-1, 1].flatMap(s => [part(box(.2, .5, .22), C.ink, [s * .48, .91, .05]), part(cyl(.07, .07, .03, 12), C.white, [s * .48, 1.02, -.07], [PI / 2, 0, 0]), part(cyl(.05, .05, .03, 12), C.yellow, [s * .48, .84, -.07], [PI / 2, 0, 0])]), part(cyl(.05, .06, .1, 8), C.white, [.58, .7, -.45]), part(ico(.1, 1), '#5b9a6c', [.58, .82, -.45])])
    b.disc = group(mesh(merge([part(cyl(.115, .115, .015, 20), C.ink, [0, 0, 0]), part(cyl(.045, .045, .02, 12), C.magenta, [0, 0, 0]), part(box(.02, .022, .05), C.white, [.03, 0, 0])]))); b.disc.position.set(-.05, .97, .05)
    const lamp = mesh(merge([part(ico(.06, 1), '#ffe2a0', [-.58, .98, -.42]), part(cyl(.012, .012, .3, 5), C.ink, [-.58, .8, -.42])]), lights, false), g = glow('#ffd28a', 1.6); g.position.set(-.58, .98, -.42)
    return group(mesh(shell), mesh(panes, glass, false), mesh(room), b.disc, lamp, g)
  },
  // 4. Upper deck
  keys() {
    const plank = (w, x, y, z0, z1, n) => Array.from({ length: n }, (_, i) => part(box(w, .08, (z1 - z0) / n - .012), i % 2 ? TEAK : '#cc9552', [x, y, z0 + (i + .5) * (z1 - z0) / n]))
    const wings = merge([-1, 1].flatMap(s => [...plank(.75, s * 1.375, .57, -1.35, 1.35, 12), part(box(.06, .12, 2.74), C.white, [s * 1.77, .57, 0]), ...[-1, 0, 1].map(z => part(cyl(.045, .045, .5, 6), C.ink, [s * 1.36, .4, z], [0, 0, s * -.95])), ...[-1.3, -.43, .43, 1.3].map(z => part(cyl(.028, .028, .42, 6), C.white, [s * 1.7, .81, z])), part(cyl(.035, .035, 2.66, 6), C.yellow, [s * 1.7, 1.02, 0], [PI / 2, 0, 0])]))
    const posts = merge([[-1.2, -.28], [1.2, -.28], [-1.2, 1.1], [1.2, 1.1]].map(([x, z]) => part(cyl(.05, .06, 1.2, 8), C.white, [x, 1.2, z])))
    const deck = merge([...plank(2.52, 0, 1.86, -.38, 1.2, 9), ...[-1, 1].map(s => part(box(.06, .14, 1.62), C.white, [s * 1.29, 1.86, .41])), ...[-.4, 1.22].map(z => part(box(2.64, .14, .06), C.white, [0, 1.86, z]))])
    const top = merge([...[[-1.25, -.35], [1.25, -.35], [-1.25, .12], [-1.25, .7], [1.25, .41], [-1.25, 1.16], [1.25, 1.16], [0, 1.16]].map(([x, z]) => part(cyl(.026, .026, .42, 6), C.white, [x, 2.13, z])), part(cyl(.032, .032, 1.5, 6), C.yellow, [1.25, 2.34, .41], [PI / 2, 0, 0]), part(cyl(.032, .032, .47, 6), C.yellow, [-1.25, 2.34, -.115], [PI / 2, 0, 0]), part(cyl(.032, .032, .46, 6), C.yellow, [-1.25, 2.34, .93], [PI / 2, 0, 0]), part(cyl(.032, .032, 2.5, 6), C.yellow, [0, 2.34, 1.16], [0, 0, PI / 2])])
    const seat = merge([part(box(1.1, .1, .32), C.magenta, [0, 2.12, .88]), part(box(1.1, .26, .08), C.magenta, [0, 2.29, 1.05], [-.12, 0, 0]), part(box(1.02, .16, .26), C.white, [0, 1.99, .88]), part(cyl(.05, .08, .32, 8), C.ink, [0, 2.06, .2]), part(new THREE.TorusGeometry(.17, .025, 6, 18), TEAK, [0, 2.26, .24], [-.5, 0, 0]), ...[0, 1, 2].map(i => part(box(.3, .02, .02), TEAK, [0, 2.26, .24], [-.5, 0, i * PI / 3]))])
    const ladder = merge([...[.22, .58].map(z => part(cyl(.025, .025, 1.36, 6), C.white, [-1.47, 1.23, z], [0, 0, -.24])), ...[0, 1, 2, 3, 4].map(i => part(cyl(.022, .022, .36, 5), C.yellow, [-1.58 + i * .055, .78 + i * .22, .4], [PI / 2, 0, 0]))])
    return group(mesh(wings), mesh(posts), mesh(deck), mesh(top), mesh(seat), mesh(ladder))
  },
  // 5. Grand finish
  stars(b) {
    const nose = k => { const s = new THREE.Shape(); s.moveTo(-.78 * k, 0); s.quadraticCurveTo(-.5 * k, .85 * k, 0, 1.15 * k); s.quadraticCurveTo(.5 * k, .85 * k, .78 * k, 0); return s }, ex = (k, d, bv) => { const g = new THREE.ExtrudeGeometry(nose(k), { depth: d, bevelEnabled: bv > 0, bevelSize: bv, bevelThickness: bv, bevelSegments: 3, curveSegments: 10 }); g.rotateX(-PI / 2); return g }
    const prow = mesh(ex(1, .16, .06), b.hullPaint); prow.position.set(0, .26, -1.86)
    const teak = merge([part(ex(.92, .03, 0), TEAK, [0, .47, -1.9]), part(roundedSlab(1.84, 3.84, .025, .62, 0), TEAK, [0, .605, 0]), ...[-.75, -.5, -.25, 0, .25, .5, .75].map(x => part(box(.018, .03, 3.84 - Math.max(0, Math.abs(x) - .3) * 1.6), '#8f5f2c', [x, .62, 0]))])
    const gold = merge([part(roundedSlab(2.36, 4.41, .015, .83, .02), GOLD, [0, .18, 0]), part(ex(1.075, .03, .02), GOLD, [0, .31, -1.84]), part(starGeo(.34, .15, .1), GOLD, [0, .88, -2.66]), part(cyl(.04, .07, .22, 8), GOLD, [0, .58, -2.66]), ...[-1, 1].flatMap(s => [part(cyl(.065, .065, 1, 10), GOLD, [s * .46, .78, .92], [PI / 2, 0, 0]), part(cyl(.085, .085, .1, 10), GOLD, [s * .46, .78, 1.42], [PI / 2, 0, 0])])])
    const cowl = mesh(roundedSlab(.6, .74, .1, .16, .08), b.hullPaint); cowl.position.set(0, 1.08, .84)
    const finS = new THREE.Shape(); finS.moveTo(0, 0); finS.lineTo(.62, -.1); finS.lineTo(.95, .66); finS.lineTo(.55, .52); const fg = new THREE.ExtrudeGeometry(finS, { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }), fins = merge([-1, 1].map(s => part(fg.clone().rotateY(-PI / 2), GOLD, [s * .84 + .035, 2, 1.36], [0, 0, -s * .5])))
    const hub = mesh(starGeo(.3, .13, .08), metal); { const n = hub.geometry.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(GOLD); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); hub.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3)) } hub.position.z = -.2
    const hubs = group(hub); b.fan.add(hubs); hubs.visible = true; b.hub = hubs
    const spots = []; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) spots.push([s * 1.225, -1.45 + i * .48]); for (const x of [-.5, 0, .5]) spots.push([x, 2.27])
    const run = mesh(merge(spots.map(([x, z]) => part(ico(.045, 1), '#fff0b8', [x, .41, z]))), lights, false)
    b.pool = underglow(); const g = group(prow, mesh(teak), mesh(gold, metal), cowl, mesh(fins, metal), run, b.pool)
    for (const [x, z] of [[-1.25, -1], [1.25, -1], [-1.25, 1], [1.25, 1], [0, -2.7]]) { const s = glow('#ffd98a', 1.5); s.position.set(x, z < -2 ? .9 : .42, z); g.add(s) }
    return g
  },
}
