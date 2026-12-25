import * as THREE from 'three'
import { C, U, part, merge, mesh, box, cyl, ico, roundedSlab, glow, clamp } from './shared.js'
import { H } from './terrain.js'
import { CHALLENGES, challenge } from './rewards.js'
import { projects, site } from './content.js'
import { starGeo } from './boat.js'
import { MODELS, modelOf } from './collectibles.js'

// The five landmarks. Each maker builds around its own origin at ground level with the entrance facing south.
// boxes: walls to bump into [hx, hy, hz, x, y, z, yaw]. hide: parts that fade while the boat is inside.
const PI = Math.PI, GOLD = '#eab13c', DOOR = 2.5, silverC = '#d6dde1'
const bright = new THREE.MeshBasicMaterial({ vertexColors: true })
const paint = (o = {}) => new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, specular: '#333333', shininess: 30, ...o })
const fading = (o = {}) => paint({ transparent: true, ...o })
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const ring = (r, h, n, gap, t = .3) => { const b = []; for (let i = 0; i < n; i++) { const a = (i + .5) / n * PI * 2; if (Math.min(a, PI * 2 - a) < gap) continue; b.push([PI * r / n + .05, h / 2, t, Math.sin(a) * r, h / 2, Math.cos(a) * r, a]) } return b }
const planks = (r, y, c) => { const n = 14, p = []; for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 * r - r, l = 2 * Math.sqrt(Math.max(.2, r * r - x * x)); p.push(part(box(2 * r / n - .04, .12, l), i % 2 ? c[0] : c[1], [x, y, 0])) } return p }
const small = (id, i, s, p, r = [0, 0, 0]) => { const g = MODELS[id](i); g.scale(s, s, s); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p)); return g }

const MAKERS = {
  bottles() {
    const g = new THREE.Group(), gap = Math.asin(DOOR / 5.6), glassMat = new THREE.MeshPhongMaterial({ color: '#5fcf9b', transparent: true, opacity: .42, specular: '#ffffff', shininess: 130, side: THREE.DoubleSide, depthWrite: false })
    const lathe = (pts, a = 0, l = PI * 2) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48, a, l)
    const wall = new THREE.Mesh(lathe([[5.7, 0], [5.72, 4.7]], gap, PI * 2 - gap * 2), glassMat), body = new THREE.Mesh(lathe([[5.72, 4.7], [5.72, 11.6], [5.55, 12.8], [5, 14], [3.9, 15.2], [2.7, 16.1], [2, 17], [1.85, 18], [1.85, 21]]), glassMat)
    for (const m of [wall, body]) { m.renderOrder = 4; m.castShadow = false }
    g.add(wall, body, mesh(merge([part(new THREE.TorusGeometry(2.05, .3, 8, 30), '#3fae7c', [0, 21, 0], [PI / 2, 0, 0]), part(cyl(1.7, 1.55, 2.4, 20), C.wood, [0, 21.9, 0]), part(cyl(1.62, 1.7, .16, 20), '#d3a877', [0, 23.15, 0])]), paint()))
    // floor, rope-bound foot, door surround, shelves of little bottles
    const p = [...planks(5.5, .02, ['#c79a6c', C.wood])]; for (let i = 0; i < 3; i++) p.push(part(new THREE.TorusGeometry(5.95, .26, 7, 44, PI * 2 - gap * 2.3), i % 2 ? '#d9bd8a' : '#c9a86f', [0, .2 + i * .44, 0], [PI / 2, 0, PI / 2 + gap * 1.15]))
    for (const s of [-1, 1]) p.push(part(cyl(.3, .36, 4.9, 10), C.woodDark, [s * 2.75, 2.4, 5.15]), part(ico(.4, 1), C.magenta, [s * 2.75, 5.1, 5.15])); p.push(part(box(6.3, .5, .6), C.woodDark, [0, 4.75, 5.2]))
    for (let i = 0; i < 9; i++) { const a = .95 + i * .55, x = Math.sin(a) * 4.95, z = Math.cos(a) * 4.95; p.push(part(box(2, .1, .5), C.woodDark, [x, 1.7, z], [0, a, 0])); p.push(small('bottles', i % 8, .42, [x * .97, 2.25, z * .97])) }
    g.add(mesh(merge(p), paint()))
    // upper sea and the ship, which lift out of sight when you drive in
    const up = new THREE.Group(), s = [part(cyl(5.55, 5.55, .35, 40), '#2f9fa6', [0, 6.3, 0]), part(cyl(5.4, 5.4, .06, 40), '#59c0bd', [0, 6.5, 0])]
    for (let i = 0; i < 12; i++) s.push(part(ico(.35, 1), C.white, [Math.sin(i * 2.4) * (2 + i % 4 * .75), 6.52, Math.cos(i * 2.4) * (2 + i % 3)], [0, i, 0], [1.6, .2, .4]))
    const hs = new THREE.Shape(); hs.moveTo(-3.4, 1.5); hs.quadraticCurveTo(-3, .1, -1.6, 0); hs.lineTo(2, 0); hs.quadraticCurveTo(3.1, .3, 4, 1.7); hs.lineTo(3, 1.2); hs.lineTo(-2.2, 1.05); const hg = new THREE.ExtrudeGeometry(hs, { depth: 1.3, bevelEnabled: true, bevelSize: .18, bevelThickness: .22, bevelSegments: 2 }); hg.translate(0, 0, -.65)
    s.push(part(hg, '#8a4b35', [0, 6.5, 0]), part(box(5.4, .12, 1.5), C.wood, [.1, 7.55, 0]), part(cyl(.05, .08, 2, 6), C.woodDark, [4.6, 8.6, 0], [0, 0, -1])); for (const [x, h, w] of [[-1.7, 5, 1.6], [.2, 6.2, 2], [2, 5.2, 1.7]]) { s.push(part(cyl(.07, .1, h, 7), C.woodDark, [x, 7.5 + h / 2, 0])); for (let k = 0; k < 3; k++) { const gg = new THREE.CylinderGeometry(1.4, 1.4, h * .25, 8, 1, true, -.62, 1.24); s.push(part(gg, k % 2 ? '#f3e4c4' : C.white, [x + .5 - 1.1, 7.9 + h * (.16 + k * .29), 0], [0, PI / 2, 0], [w * (1 - k * .2) * .62, 1, .8])) } s.push(part(box(.6, .25, .04), C.magenta, [x - .3, 7.6 + h, 0])) }
    const shipMat = paint({ side: THREE.DoubleSide }); up.add(mesh(merge(s), shipMat)); g.add(up)
    const label = new THREE.Mesh(new THREE.CylinderGeometry(5.82, 5.82, 1.9, 40, 1, true, -.78, 1.56), new THREE.MeshLambertMaterial({ transparent: true, map: tex(1024, 256, (c, w, h) => { c.fillStyle = '#fbf1d8'; c.fillRect(0, 0, w, h); c.strokeStyle = C.magenta; c.lineWidth = 12; c.strokeRect(20, 20, w - 40, h - 40); c.fillStyle = C.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `italic 500 128px ${C.serif}`; c.fillText('Ice-cold gazoz', w / 2, h / 2 + 4, w - 120) }) })); label.position.y = 5.65; label.renderOrder = 5; up.add(label)
    const a = glow('#b8ffd8', 16); a.position.y = 9; const b = glow('#ffd28a', 7); b.position.set(0, 3.4, 0); g.add(a, b)
    return { group: g, boxes: ring(5.7, 5, 22, gap + .06), hide: [up], glass: [glassMat, .42, .16], h: 23, update(t) { up.children[0].position.y = Math.sin(t * .9) * .06; up.children[0].rotation.z = Math.sin(t * .7) * .015 } }
  },

  cameras() {
    const g = new THREE.Group(), W = 6, D0 = -5.2, D1 = 1.6, h = 7, cy = 2.75, front = fading({ side: THREE.DoubleSide }), leather = '#3a3440', silver = '#d6dde1'
    // still: floor, back and sides, pictures
    const p = [part(box(W * 2, .14, D1 - D0), '#efe6d6', [0, .02, (D0 + D1) / 2])]; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) p.push(part(box(2, .15, 1.7), '#d9c9b4', [-5 + i * 2, .025, D0 + .85 + j * 1.7]))
    p.push(part(box(W * 2, h - 1.6, .3), leather, [0, (h - 1.6) / 2, D0])); for (const s of [-1, 1]) p.push(part(box(.3, h - 1.6, D1 - D0), leather, [s * W, (h - 1.6) / 2, (D0 + D1) / 2]), part(box(.12, 4.4, D1 - D0 - .4), '#f3ede2', [s * (W - .22), 2.4, (D0 + D1) / 2]), part(new THREE.TorusGeometry(.5, .13, 6, 16), silver, [s * (W + .45), 5.6, -1.6]))
    p.push(part(box(W * 2 - .4, 4.6, .12), '#f3ede2', [0, 2.5, D0 + .22]), part(box(3.2, .5, .8), C.wood, [0, .5, -2.4]), part(box(.3, .5, .6), C.ink, [-1.2, .25, -2.4]), part(box(.3, .5, .6), C.ink, [1.2, .25, -2.4])); g.add(mesh(merge(p), paint()))
    const load = typeof Image === 'undefined' ? null : new THREE.TextureLoader()
    projects.slice(0, 4).forEach((pr, i) => { const x = -4.35 + i * 2.9, m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), new THREE.MeshLambertMaterial({ color: '#ffffff' })); if (pr.image) load.load(pr.image, t => { t.colorSpace = THREE.SRGBColorSpace; const k = t.image.width / t.image.height / (2.4 / 1.7); if (k > 1) { t.repeat.x = 1 / k; t.offset.x = (1 - 1 / k) * (pr.focus?.[0] ?? .5) } else { t.repeat.y = k; t.offset.y = (1 - k) * (1 - (pr.focus?.[1] ?? .5)) } m.material.map = t; m.material.emissive.set('#ffffff'); m.material.emissiveMap = t; m.material.emissiveIntensity = .25; m.material.needsUpdate = true }); m.position.set(x, 2.75, D0 + .36); g.add(m, mesh(part(box(2.6, 1.9, .1), [C.magenta, C.yellow, C.mint, C.coral][i], [x, 2.75, D0 + .28]))); const l = glow('#ffe2b0', 3.4); l.position.set(x, 4, D0 + .8); g.add(l) })
    // body front with the round opening, top plate and the lens
    const fs = new THREE.Shape(); fs.moveTo(-W - .15, 0); fs.lineTo(-2.2, 0); const a0 = Math.asin(-cy / 3.1); fs.lineTo(Math.cos(PI - a0) * 3.1, 0); fs.absarc(0, cy, 3.1, PI - a0, a0, true); fs.lineTo(W + .15, 0); fs.lineTo(W + .15, h - 1.6); fs.lineTo(-W - .15, h - 1.6)
    const f = [part(new THREE.ExtrudeGeometry(fs, { depth: .35, bevelEnabled: false, curveSegments: 26 }), leather, [0, 0, D1 - .2])]; const slab = roundedSlab(W * 2 + .3, D1 - D0 + .4, 1.5, .5, .1)
    f.push(part(slab, silver, [0, h - 1.6, (D0 + D1) / 2]), part(box(2.6, .9, 3), silver, [0, h + .4, -1.8]), part(box(1.9, .55, .12), '#27406b', [0, h + .4, -.27]), part(box(1.4, .8, .12), '#27406b', [-4, h - .75, D1 + .28]), part(box(1.6, .95, .08), C.ink, [-4, h - .75, D1 + .24]), part(cyl(.42, .42, .1, 16), '#27406b', [3.3, h - .75, D1 + .3], [PI / 2, 0, 0]), part(cyl(1, 1, .7, 24), '#b9c3c9', [4, h + .3, -1.8]), part(cyl(.8, .8, .2, 24), leather, [4, h + .75, -1.8]), part(cyl(.45, .45, .5, 18), C.magenta, [2.2, h + .25, -.4]), part(cyl(.85, .85, .5, 24), '#b9c3c9', [-4.1, h + .2, -1.8]), part(box(1.5, .3, .1), C.magenta, [4, h - .75, D1 + .28]))
    for (let i = 0; i < 16; i++) f.push(part(box(.09, .5, .12), '#8f9aa1', [4 + Math.cos(i * PI / 8) * 1, h + .3, -1.8 + Math.sin(i * PI / 8) * 1], [0, -i * PI / 8, 0]))
    const tube = (r0, r1, z0, z1, c) => { const n = 40, st = new THREE.Shape(); st.absarc(0, 0, r1, 0, PI * 2); const ho = new THREE.Path(); ho.absarc(0, 0, r0, 0, PI * 2, true); st.holes.push(ho); return part(new THREE.ExtrudeGeometry(st, { depth: z1 - z0, bevelEnabled: false, curveSegments: n }), c, [0, cy, z0]) }
    f.push(tube(3, 3.8, D1, 2.7, silver), tube(3, 3.55, 2.7, 3.9, C.ink), tube(2.95, 3.75, 3.9, 4.5, '#c9d1d6'), tube(3.35, 3.8, 4.5, 4.65, C.magenta)); for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2, y = cy + Math.sin(a) * 3.62; if (y > .1) f.push(part(box(.2, .16, 1), '#55506a', [Math.cos(a) * 3.62, y, 3.3], [0, 0, a])) }
    const fm = mesh(merge(f), front); g.add(fm); fm.renderOrder = 2
    const flash = mesh(merge([part(cyl(.12, .12, 1, 8), silver, [-4.1, h + .9, -1.8]), part(new THREE.CylinderGeometry(1.1, .4, .6, 24), '#eef3f5', [-4.1, h + 2, -1.5], [PI / 2, 0, 0])]), front), bulb = mesh(part(ico(.36, 1), '#fff6cf', [-4.1, h + 2, -1.2]), bright.clone(), false); bulb.material.transparent = true; g.add(flash, bulb); const fg = glow('#ffffff', 9); fg.position.set(-4.1, h + 2, -.9); g.add(fg)
    const ramp = [part(box(5.2, .12, 3.6), '#c9c5cb', [0, .02, 3.4]), part(box(.7, .14, 3.4), C.yellow, [0, .025, 3.4])]; g.add(mesh(merge(ramp)))
    const wallY = 3, b = [[W, wallY, .3, 0, wallY, D0, 0], [.3, wallY, 3.4, -W, wallY, -1.8, 0], [.3, wallY, 3.4, W, wallY, -1.8, 0], ...[-1, 1].flatMap(s => [[1.65, wallY, .3, s * 4.4, wallY, D1, 0], [.4, 2.2, 1.5, s * 3.15, 2.2, 3.1, 0]]), [1.6, .5, .4, 0, .5, -2.4, 0]]
    return { group: g, boxes: b, hide: [fm, flash, bulb], h: 9, center: [0, -1.4], update(t) { bulb.scale.setScalar(t % 7 < .12 ? 2.6 : 1) } }
  },

  records() {
    const g = new THREE.Group(), wood = '#a9713f', p = [part(roundedSlab(12.6, 12.6, .02, 1.6, .1), wood, [0, .02, 0]), part(roundedSlab(11.8, 11.8, .02, 1.4, .04), '#c08a52', [0, .1, 0])]
    // speakers for corner pillars
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const cx = x * 4.7, cz = z * 4.5; p.push(part(box(2, 2.6, 1.7), '#33293a', [cx, 1.4, cz]), part(box(1.7, 2.2, 1.5), '#4a3a52', [cx, 3.8, cz]), part(box(2.1, .12, 1.8), wood, [cx, 2.74, cz]), part(cyl(.3, .4, 2.4, 10), C.ink, [cx, 5.8, cz])); for (const [y, r, c] of [[1.15, .68, C.white], [2.25, .3, C.yellow], [3.6, .55, C.white], [4.5, .24, C.magenta]]) p.push(part(cyl(r, r, .08, 24), c, [cx, y, cz + (y > 2.8 ? .78 : .88)], [PI / 2, 0, 0]), part(cyl(r * .78, r * .78, .1, 24), '#26202c', [cx, y, cz + (y > 2.8 ? .78 : .88)], [PI / 2, 0, 0]), part(new THREE.SphereGeometry(r * .32, 10, 6), c, [cx, y, cz + (y > 2.8 ? .82 : .92)])) }
    // bar and sleeve wall along the back
    p.push(part(box(6.6, 3.6, .3), C.white, [0, 1.9, -5.2]), part(box(5.2, 1.05, .8), C.magenta, [0, .6, -3.9]), part(box(5.5, .12, 1), C.white, [0, 1.17, -3.9])); for (let i = 0; i < 10; i++) p.push(small('records', i, .62, [-2.6 + (i % 5) * 1.3, 2 + Math.floor(i / 5) * 1.15, -4.95])); g.add(mesh(merge(p), paint()))
    // dance floor
    const tiles = new THREE.InstancedMesh(box(1.36, .1, 1.36), new THREE.MeshBasicMaterial(), 25), m = new THREE.Matrix4(), cs = [C.magenta, C.yellow, C.mint, C.coral, '#7f6bc4'].map(c => new THREE.Color(c)), c = new THREE.Color(); for (let i = 0; i < 25; i++) { tiles.setMatrixAt(i, m.makeTranslation((i % 5 - 2) * 1.45, .2, (Math.floor(i / 5) - 1.6) * 1.45 + .8)); tiles.setColorAt(i, cs[i % 5]) } g.add(tiles)
    // the record itself
    const roof = new THREE.Group(), spin = new THREE.Group(), R = 6.9
    const face = tex(1024, 1024, (k, w) => { k.translate(w / 2, w / 2); k.fillStyle = '#211e29'; k.beginPath(); k.arc(0, 0, 512, 0, 7); k.fill(); for (let r = 200; r < 500; r += 5) { k.strokeStyle = r % 60 < 6 ? '#14121a' : r % 10 ? '#2f2b3a' : '#3a3547'; k.lineWidth = r % 60 < 6 ? 7 : 2; k.beginPath(); k.arc(0, 0, r, 0, 7); k.stroke() } k.fillStyle = C.magenta; k.beginPath(); k.arc(0, 0, 182, 0, 7); k.fill(); k.strokeStyle = C.yellow; k.lineWidth = 9; k.beginPath(); k.arc(0, 0, 160, 0, 7); k.stroke(); k.fillStyle = '#fff'; k.textAlign = 'center'; k.font = `700 58px ${C.sans}`; k.fillText(site.name, 0, -58, 250); k.font = `italic 500 42px ${C.serif}`; k.fillText('Bialik Street Waltz', 0, 88, 240); k.fillText('Side A', 0, 130) })
    const top = new THREE.CircleGeometry(R, 72); top.rotateX(-PI / 2); const sheen = tex(512, 512, k => { const q = k.createConicGradient(0, 256, 256); for (let i = 0; i <= 4; i++) { q.addColorStop(i / 4, 'rgba(255,255,255,0)'); if (i < 4) q.addColorStop(i / 4 + .1, 'rgba(255,255,255,.3)'), q.addColorStop(Math.min(1, i / 4 + .19), 'rgba(255,255,255,0)') } k.fillStyle = q; k.beginPath(); k.arc(256, 256, 252, 0, 7); k.arc(256, 256, 92, 0, 7, true); k.fill() })
    const tm = new THREE.Mesh(top, new THREE.MeshPhongMaterial({ map: face, transparent: true, specular: '#8a86a0', shininess: 40 })), rim = mesh(merge([part(cyl(R, R, .34, 72), '#26232e', [0, -.18, 0])]), fading()), sh = new THREE.Mesh(top, new THREE.MeshBasicMaterial({ map: sheen, transparent: true, depthWrite: false })); tm.position.y = .01; sh.position.y = .03; tm.renderOrder = 3; rim.renderOrder = 2; sh.renderOrder = 4; tm.receiveShadow = true; spin.add(tm); roof.add(rim, spin, sh, mesh(part(cyl(.22, .22, .7, 14), silverC, [0, .2, 0]), fading()))
    const arm = mesh(merge([part(cyl(.7, .8, .5, 18), silverC, [6.2, .4, -5]), part(cyl(.3, .3, 1.1, 12), C.white, [6.2, .8, -5]), part(cyl(.14, .14, 6.6, 8), silverC, [4.75, 1.15, -2.05], [PI / 2, 0, .456]), part(box(.7, .35, 1.1), C.magenta, [3.3, .75, .9], [0, .456, 0]), part(cyl(.42, .42, .9, 14), C.ink, [6.75, 1.15, -6.1], [PI / 2, 0, .456])]), fading({ specular: '#ffffff' })); arm.renderOrder = 4; roof.add(arm)
    roof.position.set(0, 7.2, 0); roof.rotation.x = .24; g.add(roof); for (const [x, z] of [[-4.7, 5.6], [4.7, 5.6], [0, 1]]) { const l = glow('#ff9ac4', 7); l.position.set(x, 3.4, z); g.add(l) }
    const b = [[3.3, 1.9, .2, 0, 1.9, -5.2, 0], [2.7, .6, .5, 0, .6, -3.9, 0], ...[-1, 1].flatMap(x => [-1, 1].map(z => [1, 2.5, .88, x * 4.7, 2.5, z * 4.5, 0]))]; let beat = -1
    return { group: g, boxes: b, hide: [roof], h: 9, update(t) { spin.rotation.y = -t * .55; const n = Math.floor(t * 1.6); if (n !== beat) { beat = n; for (let i = 0; i < 25; i++) tiles.setColorAt(i, c.copy(cs[(i * 3 + n * 2 + Math.floor(i / 5)) % 5]).multiplyScalar(.62 + .38 * ((i + n) % 2))); tiles.instanceColor.needsUpdate = true } } }
  },

  keys() {
    const g = new THREE.Group(), R = 5.3, gap = Math.asin(DOOR / R), stone = '#cfc7d6', brass = fading({ specular: '#fff0b8', shininess: 90 }), p = [...planks(R - .1, .02, ['#d9d2dc', '#c5bccb'])]
    const wallG = new THREE.CylinderGeometry(R, R + .25, 4.8, 40, 1, true, gap, PI * 2 - gap * 2), inner = new THREE.CylinderGeometry(R - .35, R - .35, 4.8, 40, 1, true, gap, PI * 2 - gap * 2); p.push(part(wallG, stone, [0, 2.4, 0])); for (let i = 0; i < 46; i++) { const a = gap + .12 + rand(i) * (PI * 2 - gap * 2 - .24); p.push(part(box(.8, .4, .12), i % 2 ? '#bdb3c6' : '#ddd6e2', [Math.sin(a) * (R + .16), .5 + rand(i + 60) * 3.7, Math.cos(a) * (R + .16)], [0, a, 0])) }
    for (const s of [-1, 1]) p.push(part(box(.6, 4.9, .9), GOLD, [s * (DOOR + .22), 2.45, Math.cos(gap) * R]))
    const wallMat = paint({ side: THREE.DoubleSide }); g.add(mesh(merge(p), wallMat)); const q = [part(inner, '#5b3b5e', [0, 2.4, 0])]
    for (let i = 0; i < 10; i++) { const a = PI + (i - 4.5) * .34, r = R - .62; q.push(small('keys', i, .95, [Math.sin(a) * r, 2.5, Math.cos(a) * r], [0, a + PI, 0]), part(box(1.05, 2.4, .08), i % 2 ? '#8a5f8d' : '#a27aa4', [Math.sin(a) * (R - .42), 2.5, Math.cos(a) * (R - .42)], [0, a, 0])) } g.add(mesh(merge(q), wallMat))
    // working lock: two gears against the back wall
    const gear = (r, n) => { const k = [part(cyl(r, r, .22, 28), GOLD, [0, 0, 0], [PI / 2, 0, 0]), part(cyl(r * .3, r * .3, .3, 16), C.ink, [0, 0, 0], [PI / 2, 0, 0])]; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; k.push(part(box(.26, .34, .22), GOLD, [Math.sin(a) * (r + .1), Math.cos(a) * (r + .1), 0], [0, 0, -a])) } for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.push(part(cyl(r * .16, r * .16, .24, 10), '#7a4f2a', [Math.sin(a) * r * .62, Math.cos(a) * r * .62, .01], [PI / 2, 0, 0])) } return mesh(merge(k), paint({ specular: '#fff0b8' })) }, g1 = gear(.75, 12), g2 = gear(.5, 8); g1.position.set(-.42, .95, -4.2); g2.position.set(.93, .8, -4.2); g.add(g1, g2)
    // roof drum, and the key standing in it
    const roof = new THREE.Group(), rf = [part(cyl(R + .1, R + .4, .5, 40), GOLD, [0, 4.95, 0]), part(cyl(R - .5, R, .5, 40), stone, [0, 5.4, 0]), part(cyl(1.6, 2.6, .5, 24), GOLD, [0, 5.85, 0]), part(box(5.9, .7, .9), GOLD, [0, 4.8, Math.cos(gap) * R]), part(cyl(.62, .62, .14, 22), C.ink, [0, 5.35, R - .02], [PI / 2, 0, 0]), part(box(.42, .9, .14), C.ink, [0, 4.75, Math.cos(gap) * R + .46])]
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * PI * 2; rf.push(part(box(.9, .5, .5), stone, [Math.sin(a) * (R - .3), 5.85, Math.cos(a) * (R - .3)], [0, a, 0])) }
    rf.push(part(cyl(.75, .75, 12, 18), GOLD, [0, 12, 0]), part(cyl(1.15, 1.15, .5, 20), GOLD, [0, 16.6, 0]), part(cyl(.98, .98, .35, 20), GOLD, [0, 15.6, 0]), part(cyl(1.05, .75, .5, 18), GOLD, [0, 6.4, 0])); for (const [y, w] of [[7.6, 2.6], [9, 1.7], [10.3, 2.6]]) rf.push(part(box(w, .95, .8), GOLD, [w / 2 + .4, y, 0]), part(box(.5, .42, .82), '#c98d22', [w + .15, y, 0]))
    for (const [x, y] of [[0, 21.8], [-1.75, 19], [1.75, 19]]) rf.push(part(new THREE.TorusGeometry(1.55, .5, 10, 30), GOLD, [x, y, 0])); rf.push(part(ico(.75, 2), C.magenta, [0, 19.9, .1])); const rm = mesh(merge(rf), brass); rm.renderOrder = 2; roof.add(rm)
    const wins = mesh(merge([0, 1, 2].map(i => part(cyl(.22, .22, .1, 12), '#ffe2a0', [0, 12 + i * 1.3, .75], [PI / 2, 0, 0]))), bright, false); roof.add(wins); const a = glow('#ffd28a', 12); a.position.set(0, 19.9, 1); roof.add(a); g.add(roof); const l = glow('#ffcf8a', 7); l.position.set(0, 3.4, -3); g.add(l)
    return { group: g, boxes: ring(R, 5, 22, gap + .06), hide: [roof], h: 23, update(t) { g1.rotation.z = t * .5; g2.rotation.z = -t * .75 - .2 } }
  },

  stars() {
    const g = new THREE.Group(), RO = 8.6, RI = 4.3, pt = i => { const a = i * PI / 5, r = i % 2 ? RO : RI; return [Math.sin(a) * r, Math.cos(a) * r] }, wall = [], roof = [], boxes = [], h = 4.2, navy = '#22305f'
    const tri = (a, b, c, col) => { const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); k.computeVertexNormals(); return part(k, col) }
    for (let i = 0; i < 10; i++) {
      const [x0, z0] = pt(i), [x1, z1] = pt((i + 1) % 10); let ax = x0, az = z0, bx = x1, bz = z1
      if (i === 0) { ax = (x0 + x1) / 2; az = (z0 + z1) / 2 } if (i === 9) { bx = (x0 + x1) / 2; bz = (z0 + z1) / 2 } // doorway in the southern notch
      const L = Math.hypot(bx - ax, bz - az), yaw = -Math.atan2(bz - az, bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2
      wall.push(part(box(L, h, .3), '#f3ead9', [mx, h / 2, mz], [0, yaw, 0]), part(box(L + .1, .5, .42), GOLD, [mx, .25, mz], [0, yaw, 0]), part(box(L + .1, .3, .46), GOLD, [mx, h - .1, mz], [0, yaw, 0]), part(box(.9, 1.5, .4), navy, [mx, 2.2, mz], [0, yaw, 0]), part(starGeo(.3, .13, .1), GOLD, [mx + Math.sin(yaw) * .26, 2.3, mz + Math.cos(yaw) * .26], [0, yaw, 0]), part(starGeo(.3, .13, .1), GOLD, [mx - Math.sin(yaw) * .26, 2.3, mz - Math.cos(yaw) * .26], [0, yaw, 0])); boxes.push([L / 2, h / 2, .25, mx, h / 2, mz, yaw])
      const o = 1.07; roof.push(tri([x0 * o, h, z0 * o], [x1 * o, h, z1 * o], [0, 9.4, 0], i % 2 ? '#f4bf45' : '#d99a24'), tri([x1 * o, h, z1 * o], [x0 * o, h, z0 * o], [0, h - .2, 0], navy))
    }
    const floorS = new THREE.Shape(); for (let i = 0; i < 10; i++) { const [x, z] = pt(i); i ? floorS.lineTo(x, -z) : floorS.moveTo(x, -z) } const fl = new THREE.ExtrudeGeometry(floorS, { depth: .1, bevelEnabled: false }); fl.rotateX(-PI / 2); wall.push(part(fl, navy, [0, 0, 0]), part(new THREE.RingGeometry(3.1, 3.2, 48), GOLD, [0, .13, 0], [-PI / 2, 0, 0]), part(new THREE.RingGeometry(1.9, 1.96, 48), GOLD, [0, .13, 0], [-PI / 2, 0, 0])); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .6 + i % 7 * .62; wall.push(part(starGeo(.13, .055, .02), '#fff0b8', [Math.sin(a) * r, .14, Math.cos(a) * r], [-PI / 2, 0, i])) }
    g.add(mesh(merge(wall), paint({ side: THREE.DoubleSide })))
    const top = new THREE.Group(), rm = mesh(merge(roof), fading({ specular: '#fff3c4', shininess: 100, side: THREE.DoubleSide })); rm.renderOrder = 2; const crown = mesh(part(starGeo(1.5, .66, .4), '#ffd23f'), fading({ specular: '#ffffff', shininess: 100 })); crown.position.y = 10.9; const pole = mesh(part(cyl(.16, .26, 1.4, 10), C.white, [0, 9.6, 0]), fading()); top.add(rm, crown, pole)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, .5, 46, 20, 1, true), new THREE.ShaderMaterial({ uniforms: { uNight: U.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying float k; void main(){k=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uNight; varying float k; void main(){ gl_FragColor=vec4(vec3(1.,.86,.5)*uNight*.3*pow(1.-k,1.5),1.); }' })); beam.position.y = 34; beam.renderOrder = 6; top.add(beam); const cg = glow('#ffd98a', 12); cg.position.y = 10.9; top.add(cg); g.add(top)
    // planetarium
    const sun = mesh(part(ico(.7, 2), '#ffcf4a'), bright, false); sun.position.y = 4.4; g.add(sun); const sg = glow('#ffd28a', 6); sg.position.y = 4.4; g.add(sg); const orb = [[1.5, .2, C.coral], [2.2, .3, C.mint], [3, .26, '#7f6bc4'], [3.7, .4, C.magenta]].map(([r, s, c], i) => { const o = new THREE.Group(); o.add(mesh(merge([part(ico(s, 2), c, [r, 0, 0]), part(new THREE.TorusGeometry(r, .02, 4, 50), GOLD, [0, 0, 0], [PI / 2, 0, 0]), ...(i === 3 ? [part(new THREE.TorusGeometry(s * 1.6, .05, 4, 24), C.yellow, [r, 0, 0], [1.2, 0, 0])] : [])]), paint())); o.position.y = 4.4; g.add(o); return o })
    return { group: g, boxes, hide: [top], h: 12.5, update(t) { crown.rotation.y = t * .7; crown.position.y = 10.9 + Math.sin(t) * .15; orb.forEach((o, i) => { o.rotation.y = t * (.9 - i * .19) + i * 2; o.rotation.z = .1 * Math.sin(i + 1) }) } }
  },
}
function rand(i) { const s = Math.sin(i * 91.7 + 3.1) * 4375.85; return s - Math.floor(s) }
export const buildLandmark = id => MAKERS[id]()

/** Marks each empty plot, then puts the real building there once it is earned. */
export function createLandmarks({ w, progress, fx, craft, sound, zones }) {
  const { scene, world, RAPIER } = w, up = {}, plots = {}, q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0)
  for (const c of CHALLENGES) if (!progress.has(c.id)) {
    const { x, z, r, h } = c.site, g = new THREE.Group(), p = []
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, sx = Math.sin(a) * r, sz = Math.cos(a) * r; p.push(part(box(.14, .9, .14), C.wood, [sx, .35, sz]), part(box(.5, .3, .04), i % 2 ? C.magenta : C.white, [sx + .28, .68, sz])) }
    p.push(part(cyl(.09, .1, 2.4, 7), C.woodDark, [-.9, 1.1, r * .55]), part(cyl(.09, .1, 2.4, 7), C.woodDark, [.9, 1.1, r * .55]), part(box(2.6, .9, .14), C.white, [0, 1.75, r * .55]), part(box(2.4, .1, .16), C.magenta, [0, 1.42, r * .55]))
    const m = modelOf(c.items[0]); m.position.set(0, 3.1, r * .55); g.add(mesh(merge(p)), m); g.position.set(x, h, z); scene.add(g)
    const zn = { x, z: z + r * .55 + 2.2, r: 3.2, clear: 0, label: 'See what gets built here', open: ['menu', 'rewards', c.id] }; zones.push(zn); plots[c.id] = { g, m, zn }
  }
  function raise(id, slow) {
    if (up[id]) return up[id]
    const { x, z, h } = challenge(id).site, b = buildLandmark(id); b.group.position.set(x, h, z); scene.add(b.group); b.k = slow ? 0 : 1; b.wait = slow ? 1.3 : 0; b.fade = 1; b.x = x; b.z = z; b.y = h; b.id = id
    if (plots[id]) { scene.remove(plots[id].g); zones.splice(zones.indexOf(plots[id].zn), 1); delete plots[id] }
    b.cols = b.boxes.map(([hx, hy, hz, bx, by, bz, yaw]) => world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x + bx, h + by, z + bz).setRotation(q.setFromAxisAngle(Y, yaw))))
    // nothing may be left standing inside the walls
    const r = challenge(id).site.r + 1.6; for (const o of w.dyn) { const t = o.body.translation(), d = Math.hypot(t.x - x, t.z - z); if (o.body.isEnabled() && d < r) { const a = Math.atan2(t.x - x, t.z - z), nx = x + Math.sin(a) * (r + 2), nz = z + Math.cos(a) * (r + 2), y = Math.max(H(nx, nz), 0) + o.half + .3; o.body.setTranslation({ x: nx, y, z: nz }, true); o.p0.set(nx, y, nz); o.p1.copy(o.p0) } }
    if (Math.hypot(craft.cur.x - x, craft.cur.z - z) < r + 1.5) craft.place(x, h + 1.4, z + r + 4, 0)
    w.solids.push([x, z, challenge(id).site.r]); up[id] = b
    if (!slow) b.group.scale.setScalar(1); else b.group.scale.set(1, .001, 1); return b
  }
  return {
    up, raise, finish() { for (const id in up) { up[id].k = 1; up[id].wait = 0; up[id].group.scale.setScalar(1) } },
    get inside() { for (const id in up) if (up[id].in) return up[id]; return null },
    update(dt, t) {
      for (const id in plots) plots[id].m.rotation.y = t
      for (const id in up) {
        const b = up[id], [cx, cz] = b.center || [0, 0], d = Math.hypot(craft.pos.x - b.x - cx, craft.pos.z - b.z - cz)
        if (b.k < 1) { if ((b.wait -= dt) < 0) { if (!b.k) sound.rumble(); b.k = Math.min(1, b.k + dt / 1.7); const k = b.k, e = 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2; b.group.scale.set(1 + (1 - k) * .12, Math.max(.001, e), 1 + (1 - k) * .12); const a = Math.random() * 6.28, r = challenge(id).site.r; if (k < .85) fx.burst(b.x + Math.sin(a) * r, b.y + .3, b.z + Math.cos(a) * r, ['#efe0c2', '#ffffff', challenge(id).tone], 5, { up: 6, size: .32 }); if (k >= 1) fx.burst(b.x, b.y + b.h * .7, b.z, [C.magenta, C.yellow, C.mint, C.white], 60, { up: 12, speed: 11, size: .3, life: 1.6 }) } }
        b.in = d < 4.7 && craft.pos.y < b.y + 5
        const want = b.in ? 0 : 1; if (b.fade !== want) { b.fade += clamp(want - b.fade, -dt * 3.4, dt * 3.4); const f = b.fade; for (const h of b.hide) { h.visible = f > .02; h.traverse(o => { if (o.isMesh && o.material.opacity !== undefined && !o.material.isShaderMaterial) { o.material.userData.o ??= o.material.opacity; o.material.transparent = true; o.material.opacity = o.material.userData.o * f } }) } if (b.glass) b.glass[0].opacity = b.glass[2] + (b.glass[1] - b.glass[2]) * f }
        if (d < 110 || U.uChart.value > .3) b.update(t, dt)
      }
    },
  }
}
