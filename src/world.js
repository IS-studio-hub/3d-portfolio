import * as THREE from 'three'
import * as opentype from 'opentype.js'
import fontUrl from '@fontsource/familjen-grotesk/files/familjen-grotesk-latin-700-normal.woff?url'
import { C, U, WORLD, solid, part, merge, mesh, box, cyl, ico, roundedSlab, seeded, clamp, glow, patch } from './shared.js'
import { H, noise, ISLANDS } from './terrain.js'
import { createIslands, PLANTING, GRASS } from './islands.js'
import { CHALLENGES } from './rewards.js'
import { trees as treeKinds, leafy } from './flora.js'
import { rock } from './buildings.js'
import { site, projects } from './content.js'

const rnd = seeded(20)
const v = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), e = new THREE.Euler(), s3 = new THREE.Vector3()

// ── Places ───────────────────────────────────────────────────
// at: label on the chart. dock: where the hovercraft arrives [x, z, heading in degrees, 0 is north]
export const places = [
  { id: 'home', name: 'Bialik Street', what: 'Start', at: [0, 15], dock: [0, 15, 0] },
  { id: 'regatta', name: 'The seafront', what: 'The game', at: [0, -76], dock: [0, -40, 0] },
  { id: 'lighthouse', name: 'Old Jaffa', what: 'About', at: [-84, -4], dock: [-60, 10, 60] },
  { id: 'sandbar', name: 'Dizengoff Square', what: 'Play', at: [84, 8], dock: [50, 14, -80] },
  { id: 'mast', name: 'Jaffa port', what: 'Contact', at: [6, 88], dock: [-2, 66, 180] },
  ...[['forest', 'Scout wood', -66, -106, -60, -78, -10], ['blossom', 'Spring garden', 0, -118, 2, -96, 0], ['snow', 'Winter peak', 71, -110, 60, -78, 20], ['farm', 'The rumour mill', -104, 60, -75, 56, -90], ['volcano', 'Mount Heat', 105, 76, 74, 62, 110],
    ['treasure', 'Key money island', -61, 92, -55, 69, 190], ['desert', 'Sharav desert', 116, -50, 104, -26, 160], ['mushroom', 'Growing-up island', -121, -64, -102, -56, -90]].map(([id, name, x, z, dx, dz, deg]) => ({ id, name, minor: true, at: [x, z], dock: [dx, dz, deg] })),
]
export const boats = projects.slice(0, 6).map((p, i) => ({ p, x: -52 + i * 21, z: i % 2 ? -76 : -63 }))

// Things you can press Enter at
export const zones = [
  ...boats.map((b, i) => ({ x: b.x, z: b.z + 6.5, r: 5, zoom: 1.22, label: `Open “${b.p.title}”`, open: ['project', i] })),
  { x: -71, z: 5, r: 5, zoom: 1.5, label: 'Read about Arbitrium', open: ['about'] },
  { x: 0, z: 85, r: 5, zoom: 1.35, label: 'Get in touch', open: ['contact'] },
  { x: 60, z: 22, r: 5, label: 'Drive the No. 5 round', open: ['race'] },
  { x: 0, z: 60, r: 4.2, clear: 0, label: 'Buy a frozen gazoz', open: ['pop'] }, // moves with the seller
  { x: -61, z: -95, r: 4.8, clear: 0, label: 'Light the scouts’ campfire', open: ['fire'] },
  { x: 88.5, z: 74.5, r: 3.6, clear: 3, label: 'Turn up the heat', open: ['volcano'] },
  { x: -57, z: 90, r: 3.6, clear: 3, label: 'Dig for key money', open: ['dig'] },
  ...[[-62, 34], [66, -62], [51, 91]].map(([x, z], i) => ({ x, z, r: 4.6, clear: 0, label: 'Cast a line', open: ['fish', i] })),
  { x: -22.6, z: 92.8, r: 3.2, clear: 2, label: 'Sell your fish at the port', open: ['sell'] },
]
export const zoneOf = kind => zones.find(z => z.open[0] === kind)

export const gates = [[52, 38, 35], [30, 60, 60], [-18, 58, 95], [-48, 46, 145], [-54, 16, 175], [-52, -20, 190], [-14, -44, 265], [24, -46, 275], [56, -38, 330]]
  .map(([x, z, a]) => ({ x, z, a: a * Math.PI / 180 }))

const occ = [] // [x, z, radius] of everything built, so nothing is planted through it
const keepClear = (x, z, r = 0) => {
  if (occ.some(o => Math.hypot(x - o[0], z - o[1]) < o[2] + r)) return true
  for (const o of zones) if (Math.hypot(x - o.x, z - o.z) < (o.clear ?? 8) + r) return true
  for (const g of gates) if (Math.hypot(x - g.x, z - g.z) < 9 + r) return true
  for (const b of boats) if (Math.abs(x - b.x) < 9 && Math.abs(z - b.z - 3) < 11) return true
  for (const p of places) if (Math.hypot(x - p.dock[0], z - p.dock[1]) < 8 + r) return true
  if (Math.abs(x) < 19 && z > -11 && z < 24) return true
  if (x > 57 && x < 97 && z > -8 && z < 25) return true
  if (Math.hypot(x + 80, z + 9) < 11 || Math.hypot(x - 14, z - 81) < 11) return true
  return ramps.some(r2 => Math.hypot(x - r2[0], z - r2[1]) < 11 + r)
}
// x, z, heading°, width, length, height, afloat
const ramps = [[72, -4, 90, 6, 8, 2.3], [-36, 12, 90, 6, 9, 2.4], [22, 38, 215, 6, 9, 2.6], [-28, -52, 20, 6, 9, 2.6], [92, 20, 0, 5, 6, 1.7]]

// ── Canvas helpers ───────────────────────────────────────────
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}

export function createWorld(ctx) {
  const { scene, world, RAPIER } = ctx
  const dyn = [], updates = [], steps = [], herd = [], solids = []
  const fixed = (desc, x, y, z, yaw = 0) => world.createCollider(desc.setTranslation(x, y, z).setRotation(q.setFromAxisAngle(v.set(0, 1, 0), yaw)))
  const add = (o, x, y, z, yaw = 0) => { o.position.set(x, y, z); o.rotation.y = yaw; scene.add(o); return o }

  /** A movable object. half: half height, used for floating. */
  function movable(m, desc, x, y, z, { mass = .5, half = .5, yaw = 0, sleep = true, damp = .25, bounce = .2, friction = .7 } = {}) {
    q.setFromAxisAngle(v.set(0, 1, 0), yaw)
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(q).setLinearDamping(damp).setAngularDamping(.5).setSleeping(sleep))
    const col = world.createCollider(desc.setMass(mass).setFriction(friction).setRestitution(bounce), body)
    m.position.set(x, y, z); m.quaternion.copy(q); scene.add(m)
    const o = { m, body, col, mass, half, r: half, home: [x, y, z], hq: q.clone(), p0: m.position.clone(), p1: m.position.clone(), q0: q.clone(), q1: q.clone(), wet: 0 }
    dyn.push(o); return o
  }

  // Painted text that follows the ground
  function decal(text, x, z, h, { font = C.sans, weight = 700, italic = false, color = C.ink, alpha = .8, rot = 0, spacing = 0, draw } = {}) {
    const px = 96, f = `${italic ? 'italic ' : ''}${weight} ${px}px ${font}`
    const g0 = document.createElement('canvas').getContext('2d'); g0.font = f; g0.letterSpacing = spacing + 'px'
    const w = draw ? px * 1.3 : Math.ceil(g0.measureText(text).width) + 24
    const t = canvasTex(w, px * 1.3, (g, W, HH) => { g.fillStyle = g.strokeStyle = color; if (draw) return draw(g, W, HH); g.font = f; g.letterSpacing = spacing + 'px'; g.textBaseline = 'middle'; g.fillText(text, 12, HH / 2) })
    const W = h * w / (px * 1.3), geo = new THREE.PlaneGeometry(W, h, Math.ceil(W / 1), Math.ceil(h / 1)); geo.rotateX(-Math.PI / 2); geo.rotateY(rot)
    const a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, Math.max(H(a.getX(i) + x, a.getZ(i) + z), 0) + .07)
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: alpha, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
    m.receiveShadow = true; m.renderOrder = 3; m.position.set(x, 0, z); scene.add(m); return m
  }

  // ── Letters ────────────────────────────────────────────────
  const letters = fetch(fontUrl).then(r => r.arrayBuffer()).then(buf => {
    const font = opentype.parse(buf), size = 6.2; let x = 0; const list = []
    for (const ch of site.letters) {
      const gl = font.charToGlyph(ch), adv = gl.advanceWidth / font.unitsPerEm * size
      if (ch !== ' ') {
        const sp = new THREE.ShapePath()
        for (const c of gl.getPath(0, 0, size).commands) {
          if (c.type === 'M') sp.moveTo(c.x, -c.y); else if (c.type === 'L') sp.lineTo(c.x, -c.y)
          else if (c.type === 'Q') sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y); else if (c.type === 'C') sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y)
        }
        const area = s => Math.abs(THREE.ShapeUtils.area(s.getPoints()))
        const subs = sp.subPaths.map(p => new THREE.Shape(p.curves.length ? p.getPoints(8) : [])).sort((a, b) => area(b) - area(a))
        // the largest outline owns any outline drawn inside it
        const shapes = []
        for (const s of subs) {
          const bb = new THREE.Box2().setFromPoints(s.getPoints()), c = bb.getCenter(new THREE.Vector2())
          const owner = shapes.find(o => { const b = new THREE.Box2().setFromPoints(o.getPoints()); return b.containsBox(bb) && b.containsPoint(c) })
          owner ? owner.holes.push(s) : shapes.push(s)
        }
        const geo = new THREE.ExtrudeGeometry(shapes, { depth: 1.1, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 2, curveSegments: 6 })
        geo.computeBoundingBox(); const b = geo.boundingBox, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2
        geo.translate(-cx, -cy, -cz); list.push({ geo, x: x + cx, hx: (b.max.x - b.min.x) / 2, hy: (b.max.y - b.min.y) / 2, hz: (b.max.z - b.min.z) / 2 })
      }
      x += adv + .16
    }
    const mats = [new THREE.MeshLambertMaterial({ color: C.white }), new THREE.MeshLambertMaterial({ color: C.magenta })]
    for (const l of list) {
      const wx = l.x - x / 2, wz = -4, y = Math.max(H(wx - l.hx, wz), H(wx + l.hx, wz), H(wx, wz + l.hz), H(wx, wz - l.hz)) + l.hy + .03
      movable(mesh(l.geo, mats), RAPIER.ColliderDesc.cuboid(l.hx, l.hy, l.hz), wx, y, wz, { mass: .9, half: l.hy * .55 })
    }
  })

  // Way markers painted on home island
  const arrow = rot => ({ draw: (g, W, HH) => { g.translate(W / 2, HH / 2); g.rotate(rot); g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 42); g.lineTo(0, -40); g.moveTo(-30, -10); g.lineTo(0, -42); g.lineTo(30, -10); g.stroke() } })
  decal('', 5, 7, 3, arrow(0)); decal('The game', 11.4, 7, 2.6)
  decal('', -15.5, 15.5, 3, arrow(-Math.PI / 2)); decal('About', -10.5, 15.5, 2.6)
  decal('', 24, 14, 3, arrow(Math.PI / 2)); decal('Play', 19.6, 14, 2.6)
  decal('', -4.5, 24, 3, arrow(Math.PI)); decal('Contact', 1.2, 24, 2.6)

  // Names on the water, in italics as chart makers do for anything wet
  const wet = (t, x, z, h, rot = 0, spacing = 14) => decal(t, x, z, h, { font: C.serif, weight: 500, italic: true, alpha: .42, rot, spacing })
  wet('The seafront', 0, -51, 6); wet('Jaffa sound', -46, -4, 3.6, Math.PI / 2 - .2); wet('No. 5 line', 47, -9, 3.6, -.5); wet('Port channel', -22, 68, 3.6, .1); wet('Sea of rumours', -92, 34, 4.2, .15); wet('To America', 112, -18, 3.4, -Math.PI / 2 + .2)

  // Soundings: the actual depth, printed where it was measured
  {
    const atlas = canvasTex(512, 64, g => { g.font = `italic 500 58px ${C.serif}`; g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 8; i++) g.fillText(i, 32 + i * 64, 34) })
    const pos = [], uv = [], idx = []; let n = 0
    for (let i = 0; i < 900 && n < 150; i++) {
      const x = (rnd() - .5) * (WORLD - 24), z = (rnd() - .5) * (WORLD - 24), d = Math.round(-H(x, z))
      if (d < 1 || Math.abs(x) < 20 && Math.abs(z + 51) < 5 || boats.some(b => Math.hypot(b.x - x, b.z - z) < 8) || pos.some((_, k) => k % 12 === 0 && Math.hypot(pos[k] + 1 - x, pos[k + 2] + 1 - z) < 11)) continue
      const u = d / 8, k = n++ * 4; pos.push(x - 1, .05, z - 1, x + 1, .05, z - 1, x - 1, .05, z + 1, x + 1, .05, z + 1)
      uv.push(u, 1, u + .125, 1, u, 0, u + .125, 0); idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: atlas, transparent: true, opacity: .4, depthWrite: false })); m.renderOrder = 2; scene.add(m)
    updates.push(() => { m.material.opacity = .34 + U.uChart.value * .4 })
  }

  // Rings on the ground where something can be opened
  const ringMat = new THREE.MeshBasicMaterial({ color: C.magenta, transparent: true, opacity: .85, depthWrite: false })
  for (const z of zones) {
    const g = new THREE.RingGeometry(z.r - .22, z.r, 56, 1); g.rotateX(-Math.PI / 2)
    const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, Math.max(H(a.getX(i) + z.x, a.getZ(i) + z.z), 0) + .1)
    const r = z.ring = new THREE.Mesh(g, ringMat.clone()); r.position.set(z.x, 0, z.z); r.renderOrder = 3; scene.add(r)
  }
  updates.push((dt, t) => { for (const z of zones) { if (!z.ring) continue; const k = z.active ? 1.06 + Math.sin(t * 6) * .02 : 1; z.ring.scale.x += (k - z.ring.scale.x) * .15; z.ring.scale.z = z.ring.scale.x; z.ring.material.opacity = z.active ? 1 : .6; z.ring.visible = !z.when || z.when() } })

  // ── The seafront ────────────────────────────────────────────
  const hullGeo = i => {
    const s = new THREE.Shape(); s.moveTo(-5, 0); s.quadraticCurveTo(-4.6, 1.35, -3.6, 1.45); s.lineTo(3.8, 1.45); s.quadraticCurveTo(5.4, .9, 6.6, 0); s.quadraticCurveTo(5.4, -.9, 3.8, -1.45); s.lineTo(-3.6, -1.45); s.quadraticCurveTo(-4.6, -1.35, -5, 0)
    const ex = (d, b) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return g }
    const [bg, fg] = projects[i].colors, col = bg === '#ffffff' ? fg : bg
    return merge([part(ex(.5, .12), C.ink, [0, -.35, 0], [0, 0, 0], [.93, 1, .9]), part(ex(.75, .06), col, [0, .3, 0]), part(ex(.08, .1), C.white, [0, 1.1, 0]), part(box(8.6, .06, 2), C.wood, [-.3, 1.3, 0]),
      part(roundedSlab(2.6, 1.5, .6, .35, .06), C.white, [-2.6, 1.3, 0]), part(box(1.7, .3, 1.66), C.ink, [-2.6, 1.68, 0]),
      part(cyl(.1, .15, 13, 8), C.woodDark, [.2, 7.4, 0]), part(cyl(.08, .08, 9.2, 6), C.woodDark, [.2, 2.35, .25], [0, 0, Math.PI / 2]), part(cyl(.07, .07, 6.8, 6), C.woodDark, [.2, 11.6, .25], [0, 0, Math.PI / 2]),
      part(ico(.2), C.yellow, [.2, 14, 0]), part(cyl(.05, .05, 2.6, 5), C.woodDark, [7, 1.5, 0], [0, 0, -1.25])])
  }
  const sailGeo = new THREE.PlaneGeometry(9, 9, 18, 14)
  { const a = sailGeo.attributes.position, u = sailGeo.attributes.uv
    for (let i = 0; i < a.count; i++) { const y = a.getY(i) / 9 + .5, x0 = a.getX(i), k = 1 - .27 * y, x = x0 * k; a.setX(i, x); u.setX(i, x / 9 + .5); a.setZ(i, 1.15 * Math.sin(Math.PI * y) * Math.cos(x0 / 9 * Math.PI * .8)) }
    sailGeo.computeVertexNormals() }
  boats.forEach((b, i) => {
    const g = add(new THREE.Group(), b.x, 0, b.z); g.add(mesh(hullGeo(i)))
    const tex = sailArt(b.p, i)
    const mat = patch(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .12 }), { vertex: `transformed.z += .1*sin(uTime*2.4+position.x*1.3+position.y+${(i * 1.7).toFixed(1)})*sin(uv.y*3.14159);` })
    const sail = new THREE.Mesh(sailGeo, mat); sail.castShadow = sail.receiveShadow = true; sail.position.set(.2, 6.95, .3); g.add(sail)
    const l = glow('#ffe2a0', 5); l.position.set(.2, 14, 0); g.add(l)
    fixed(RAPIER.ColliderDesc.cuboid(5.2, 1.2, 1.4), b.x + .5, .3, b.z)
    updates.push((dt, t) => { g.position.y = Math.sin(t * .9 + i) * .1; g.rotation.set(Math.sin(t * .8 + i * 2) * .025, 0, Math.sin(t * .6 + i) * .018); mat.emissiveIntensity = .12 + U.uNight.value * .5 })
  })

  // ── Lighthouse ─────────────────────────────────────────────
  {
    const x = -82, z = -11, y = H(x, z) - .4, tower = []
    for (let i = 0; i < 6; i++) { const a = 2.7 - i * .24; tower.push(part(cyl(a - .24, a, 2.6, 18), i % 2 ? C.white : C.magenta, [0, 1.3 + i * 2.6, 0])) }
    tower.push(part(cyl(2.1, 1.7, .5, 18), C.ink, [0, 15.8, 0]), part(cyl(.95, .95, .3, 12), C.ink, [0, 16.2, 0]), part(cyl(.2, 1.7, 1.3, 14), C.magenta, [0, 18.9, 0]), part(ico(.28, 1), C.yellow, [0, 19.7, 0]),
      ...[0, 1, 2, 3, 4, 5].map(i => part(cyl(.05, .05, 2, 5), C.ink, [Math.cos(i * 1.047) * 1.1, 17.2, Math.sin(i * 1.047) * 1.1])),
      ...[2, 7, 12].map((h, i) => part(box(.6, 1, .3), C.ink, [0, h + 1, 2.45 - i * .42])),
      part(box(5, 2.6, 3.6), C.white, [4.6, .9, 1.4]), part(new THREE.CylinderGeometry(0, 3.4, 1.7, 4), C.ink, [4.6, 3, 1.4], [0, Math.PI / 4, 0], [1.12, 1, .84]), part(box(.9, 1.6, .1), C.magenta, [3.7, .6, 3.25]), part(box(.9, .8, .1), C.ink, [5.7, 1.1, 3.25]))
    add(mesh(merge(tower)), x, y, z); fixed(RAPIER.ColliderDesc.cylinder(8, 2.5), x, y + 8, z); fixed(RAPIER.ColliderDesc.cuboid(2.5, 2, 1.8), x + 4.6, y + 1, z + 1.4)
    const lamp = new THREE.Mesh(cyl(.7, .7, 1.7, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); add(lamp, x, y + 17.2, z)
    const gl = glow('#fff0b8', 16); add(gl, x, y + 17.2, z)
    const bg = new THREE.CylinderGeometry(5.5, .5, 62, 20, 1, true); bg.translate(0, 31, 0); bg.rotateX(Math.PI / 2 + .17)
    const beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: { uNight: U.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float k; void main(){ k=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uNight; varying float k; void main(){ gl_FragColor=vec4(vec3(1.,.9,.62)*uNight*.20*pow(1.-k,1.4),1.); }' }))
    beam.renderOrder = 6; add(beam, x, y + 17.2, z); updates.push((dt, t) => { beam.rotation.y = t * .55; beam.visible = U.uNight.value > .02 })
    decal('About', -71, 11.8, 2.6)
  }

  // ── Signal mast ────────────────────────────────────────────
  {
    const x = 11, z = 80, y = H(x, z), cols = [C.magenta, C.yellow, C.white, C.ink, C.coral, C.mint], p = []
    p.push(part(cyl(.16, .3, 17, 8), C.white, [0, 8.5, 0]), part(cyl(.1, .1, 9, 6), C.white, [0, 13, 0], [0, 0, Math.PI / 2]), part(cyl(1.4, 1.7, .8, 10), C.rock, [0, .3, 0]), part(ico(.35, 1), C.yellow, [0, 17.2, 0]))
    p.push(part(box(5.4, 3, 4), C.mint, [7.4, 2.7, -1]), part(box(6.2, .35, 5), C.ink, [7.4, 4.5, -1], [.12, 0, 0]), part(box(1.1, 2, .12), C.white, [6.2, 2.3, 1.05]), part(box(1.5, 1.1, .12), C.ink, [8.4, 2.9, 1.05]), ...[[5.2, -2.6], [9.6, -2.6], [5.2, .7], [9.6, .7]].map(([a, b]) => part(cyl(.17, .17, 2.4, 6), C.woodDark, [a, .4, b])), part(box(6.6, .2, 2), C.wood, [7.4, 1.15, 1.6]))
    const rope = (x0, y0, x1, y1) => p.push(part(cyl(.035, .035, Math.hypot(x1 - x0, y1 - y0), 4), C.ink, [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, Math.atan2(x1 - x0, y1 - y0) * -1]))
    rope(-4.4, 13, -9.4, .4); rope(4.4, 13, 6.4, 5)
    add(mesh(merge(p)), x, y, z)
    fixed(RAPIER.ColliderDesc.cylinder(8, .9), x, y + 6, z); fixed(RAPIER.ColliderDesc.cuboid(3, 2.4, 2.8), x + 7.4, y + 2, z - .2)
    const flags = []
    for (const s of [-1, 1]) for (let i = 0; i < (s < 0 ? 7 : 5); i++) {
      const t = (i + .55) / (s < 0 ? 8 : 5.4), fx = s < 0 ? -4.4 - t * 5 : 4.4 + t * 2, fy = 13 - t * (s < 0 ? 12.6 : 8), f = mesh(merge([part(box(1.5, 1.15, .06), cols[(i + (s > 0 ? 3 : 0)) % 6], [.75, 0, 0]), part(i % 2 ? box(.5, .5, .1) : box(.4, 1.15, .1), i % 3 ? C.white : C.ink, [.75, 0, 0])]))
      add(f, x + fx, y + fy, z); flags.push(f)
    }
    updates.push((dt, t) => flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i * .9) * .35 - .2 }))
    const gl = glow('#ffd9a0', 6); add(gl, x, y + 17.2, z); const g2 = glow('#ffcf8a', 5); add(g2, x + 8.4, y + 2.9, z + 1.4)
    decal('Contact', 0, 78, 2.6)
  }

  // ── Ramps ──────────────────────────────────────────────────
  for (const [x, z, deg, w, l, h] of ramps) {
    const yaw = -deg * Math.PI / 180, y = Math.max(H(x, z), 0) - .12, hw = w / 2, hl = l / 2
    const pts = new Float32Array([-hw, -.4, hl, hw, -.4, hl, -hw, -.4, -hl, hw, -.4, -hl, -hw, h, -hl, hw, h, -hl, -hw, .05, hl, hw, .05, hl])
    const n = 7, tilt = Math.atan2(h, l), len = Math.hypot(h, l), parts = []
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; parts.push(part(box(w, .16, len / n - .08), i === n - 1 ? C.magenta : i % 2 ? C.wood : '#c79a6c', [0, t * h, hl - t * l], [tilt, 0, 0])) }
    for (const s of [-1, 1]) for (const t of [.45, .95]) parts.push(part(cyl(.14, .14, t * h + 1.5, 6), C.woodDark, [s * (hw - .25), t * h / 2 - .8, hl - t * l]))
    if (H(x, z) < 0) for (const s of [-1, 1]) parts.push(part(cyl(.5, .5, l, 10), C.yellow, [s * (hw - .2), -.05, 0], [Math.PI / 2, 0, 0]))
    add(mesh(merge(parts)), x, y, z, yaw)
    fixed(RAPIER.ColliderDesc.convexHull(pts).setFriction(.2), x, y, z, yaw)
  }

  // ── Things to knock about ──────────────────────────────────
  const barrelG = [C.coral, C.mint, C.yellow].map(c => merge([part(cyl(.55, .48, .45, 12), c, [0, -.38, 0]), part(cyl(.48, .55, .45, 12), c, [0, .38, 0]), part(cyl(.58, .58, .34, 12), C.white, [0, 0, 0])]))
  const barrel = (x, y, z, i) => movable(mesh(barrelG[i % 3]), RAPIER.ColliderDesc.cylinder(.6, .55), x, y, z, { mass: .28, half: .6 })
  const crateG = merge([part(box(1.3, 1.3, 1.3), C.wood), ...[-1, 1].flatMap(s => [part(box(1.38, .2, 1.38), C.woodDark, [0, s * .57, 0]), part(box(.2, 1.36, 1.38), C.woodDark, [s * .57, 0, 0])])])
  const crate = (x, y, z, yaw = 0) => movable(mesh(crateG), RAPIER.ColliderDesc.cuboid(.68, .68, .68), x, y, z, { mass: .35, half: .68, yaw })
  // barrel pyramid at the end of the sandbar ramp
  { const bx = 96, bz = -4; let n = 0; for (let r = 0; r < 5; r++) for (let i = 0; i < 5 - r; i++) barrel(bx, H(bx, bz) + .68 + r * 1.23, bz + (i - (4 - r) / 2) * 1.2, n++) }
  // crate wall
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) crate(74 + i * 1.42 + (r % 2) * .3, H(78, 20) + .75 + r * 1.38, 20, 0)
  // odd ones around the islands
  for (const [x, z] of [[-9, 19], [-10.6, 19.6], [20, 3], [-66, 14], [-64, 12.5], [14, 74], [-10, 82], [36, -24]]) crate(x, Math.max(H(x, z), 0) + .75, z, rnd() * 3)
  for (const [x, z] of [[21, 4.6], [22, 2.4], [-12, 80], [-67, 16], [38, -27], [-35, -30], [-33, -31], [52, 66], [54, 65], [-40, 34]]) barrel(x, Math.max(H(x, z), 0) + .66, z, Math.floor(rnd() * 3))
  // beach balls
  const ballG = r => { const g = new THREE.SphereGeometry(r, 24, 16).toNonIndexed(), n = g.attributes.position.count, a = new Float32Array(n * 3), cs = [C.magenta, C.white, C.yellow, C.white, C.mint, C.white].map(c => new THREE.Color(c)), pp = g.attributes.position
    for (let i = 0; i < n; i += 3) { const x = (pp.getX(i) + pp.getX(i + 1) + pp.getX(i + 2)), z = pp.getZ(i) + pp.getZ(i + 1) + pp.getZ(i + 2), c = cs[Math.floor((Math.atan2(z, x) / Math.PI / 2 + .5) * 6) % 6]; for (let k = 0; k < 3; k++) a.set([c.r, c.g, c.b], (i + k) * 3) }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
  const ballMat = new THREE.MeshLambertMaterial({ vertexColors: true })
  for (const [x, z, r] of [[66, 8, 2], [88, 10, 1.3], [-14, 20, 1.2], [36, 14, 1.6]]) movable(mesh(ballG(r), ballMat), RAPIER.ColliderDesc.ball(r), x, Math.max(H(x, z), 0) + r + .05, z, { mass: .22 * r, half: r, bounce: .75, damp: .12, friction: .9 }).ball = true
  // breakwater of small buoys
  const buoyG = merge([part(cyl(.5, .62, .5, 12), C.yellow, [0, 0, 0]), part(cyl(.1, .42, .9, 10), C.yellow, [0, .65, 0]), part(ico(.14, 1), C.white, [0, 1.15, 0]), part(cyl(.63, .63, .12, 12), C.ink, [0, -.05, 0])])
  for (let i = 0; i < 12; i++) { const x = 28 + i * 1.9, z = 24 - i * 1.5 + Math.sin(i) * .5; if (H(x, z) < -.4) movable(mesh(buoyG), RAPIER.ColliderDesc.cylinder(.45, .58), x, .1, z, { mass: .4, half: .5, damp: .6 }).upright = true }

  // ── Gates for the timed lap ────────────────────────────────
  const poleG = merge([part(cyl(.7, .85, .5, 12), C.white, [0, 0, 0]), part(cyl(.09, .13, 5, 7), C.white, [0, 2.6, 0]), part(cyl(.86, .86, .14, 12), C.magenta, [0, -.06, 0])])
  const flagG = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(2.1, .65); s.lineTo(0, 1.3); return merge([part(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }), C.magenta, [0, 3.7, 0])]) })()
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 26, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float k; void main(){k=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k; void main(){ gl_FragColor=vec4(.83,.14,.42,.42*pow(1.-k,2.)); }' }))
  beacon.scale.set(5, 1, 5); beacon.position.y = 13; beacon.visible = false; beacon.renderOrder = 7; scene.add(beacon)
  for (const g of gates) {
    g.poles = [-1, 1].map(s => { const o = add(new THREE.Group(), g.x + Math.cos(g.a) * 5 * s, Math.max(H(g.x, g.z), 0), g.z + Math.sin(g.a) * 5 * s); o.add(mesh(poleG), mesh(flagG)); return o })
  }
  updates.push((dt, t, craft) => gates.forEach((g, i) => g.poles.forEach((o, k) => {
    const dx = o.position.x - craft.pos.x, dz = o.position.z - craft.pos.z, d = Math.hypot(dx, dz), push = clamp(1.6 - d / 2.6, 0, 1)
    o.rotation.x += ((dz / (d || 1)) * push + Math.sin(t + i + k) * .05 - o.rotation.x) * .12; o.rotation.z += (-(dx / (d || 1)) * push + Math.cos(t * .8 + i) * .05 - o.rotation.z) * .12
  })))

  // ── Planting ───────────────────────────────────────────────
  function scatter(geo, mat, list, shadow = true) {
    if (!list.length) return
    const im = new THREE.InstancedMesh(geo, mat, list.length), c = new THREE.Color(); im.castShadow = shadow; im.receiveShadow = true
    list.forEach(([x, y, z, yaw, sx, sy = sx, col], i) => { im.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), s3.set(sx, sy ?? sx, sx))); if (col) im.setColorAt(i, c.set(col)) })
    im.computeBoundingSphere(); im.boundingSphere.radius += 2; scene.add(im); return im
  }
  const grassMat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { vertex: `
    vec3 root = instanceMatrix[3].xyz; float hh = position.y*position.y;
    vec2 dd = root.xz-uCraft.xz; float near = smoothstep(4.2,.6,length(dd));
    vec3 bend = vec3(sin(uTime*1.8+root.x*.35+root.z*.2)*.13,0.,cos(uTime*1.3+root.z*.4)*.06); bend.xz += normalize(dd+.001)*near*.95;
    transformed += (transpose(mat3(instanceMatrix))*bend)*hh; transformed.y -= near*.35*hh;` })
  const isles = createIslands({ scene, world, RAPIER, fixed, movable, add, decal, updates, steps, occ, keepClear, scatter, grassMat, herd, solids })

  isles.popZone = zoneOf('pop')

  for (const c of CHALLENGES) for (const i of c.items) occ.push([i.x, i.z, 3]) // hidden, but never buried

  // Trees, rocks and grass, chosen island by island
  const kinds = {}, near = (list, x, z, d) => list.some(o => Math.hypot(o[0] - x, o[2] - z) < d)
  const steep = (x, z) => Math.hypot(H(x + 1, z) - H(x - 1, z), H(x, z + 1) - H(x, z - 1)) / 2
  const blade = (a, l, w, c) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(0, 1.25); return part(new THREE.ShapeGeometry(s), c, [Math.sin(a) * .12, 0, Math.cos(a) * .12], [l, a, 0]) }
  const tuft = merge([blade(.3, .25, .11, '#e2e2e2'), blade(2.2, .3, .1, '#ffffff'), blade(4.1, .22, .11, '#d2d2d2'), blade(5.4, .35, .09, '#f6f6f6')])
  const rockG = [rock(11), rock(12)], allTrees = []
  for (const o of ISLANDS) {
    const same = ISLANDS.filter(i => i.id === o.id), area = i => i.r * i.r * (i.sx || 1), share = area(o) / same.reduce((n, i) => n + area(i), 0), spot = () => { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * o.r * 1.35; return [o.x + Math.cos(a) * d * (o.sx || 1), o.z + Math.sin(a) * d] }
    const [names, n, gap, low] = PLANTING[o.id], sets = {}; let left = Math.max(1, Math.round(n * share))
    for (let t = 0; t < n * 90 && left; t++) {
      const [x, z] = spot(), h = H(x, z); if (h < low || steep(x, z) > .75 || o.crater && h > 3.4 || keepClear(x, z, .4) || near(allTrees, x, z, gap)) continue
      const k = names[Math.floor(rnd() * names.length)], s = .8 + rnd() * .5, tr = [x, h - .1, z, rnd() * 6, s]; (sets[k] ||= []).push(tr); allTrees.push(tr); left--
      const rad = (k.startsWith('toad') ? .5 : k === 'cactus' ? .5 : .32) * s; fixed(RAPIER.ColliderDesc.cylinder(1.6 * s, rad), x, h + 1.6 * s, z); solids.push([x, z, rad + .5])
    }
    for (const k in sets) scatter(kinds[k] ||= treeKinds[k](), leafy, sets[k])
    const rocks = [], rn = Math.round(o.r * (o.id === 'stone' ? 1 : .34)), tint = new THREE.Color('#ffffff').multiplyScalar(o.rock).lerp(new THREE.Color(o.high), .18)
    for (let t = 0; t < rn * 14 && rocks.length < rn; t++) { const [x, z] = spot(), h = H(x, z); if (h < -1.2 || h > 3 || keepClear(x, z, 1.2) || near(rocks, x, z, 3) || near(allTrees, x, z, 1.8)) continue; rocks.push([x, h - .1, z, rnd() * 6, .4 + rnd() * rnd() * 1.4, .35 + rnd() * .8, tint]) }
    rockG.forEach((g, i) => scatter(g, solid, rocks.filter((_, k) => k % 2 === i)))
    for (const [x, y, z, , sx, sy] of rocks) if (sx > .6) { const r = sx * .82; fixed(RAPIER.ColliderDesc.roundCylinder(Math.max(.1, sy * .55), r * .8, r * .2), x, y + sy * .2, z); solids.push([x, z, sx + .3]) }
    const [gn, dark, light] = GRASS[o.id], grass = [], a = new THREE.Color(dark), b = new THREE.Color(light); let want = Math.round(gn * share)
    for (let t = 0; t < want * 12 && grass.length < want; t++) { const [x, z] = spot(), h = H(x, z); if (h < .55 || h > 4 || noise(x * .13 + 3, z * .13) < .44 || steep(x, z) > .9 || occ.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] - .7) || zones.some(c => Math.hypot(c.x - x, c.z - z) < c.r + .4) || o.id === 'beach' && Math.abs(x) < 19 && z > -7 && z < 24) continue; grass.push([x, h - .03, z, rnd() * 6, .7 + rnd() * .5, .35 + rnd() * .5, a.clone().lerp(b, rnd())]) }
    scatter(tuft, grassMat, grass, false)
  }

  // Gulls
  const wing = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.28, 0, 0, .28, s * 1.25, .1, .12], 3)); g.setIndex(s > 0 ? [0, 1, 2] : [0, 2, 1]); g.computeVertexNormals(); return g }
  const gm = new THREE.MeshLambertMaterial({ color: C.white, side: THREE.DoubleSide })
  const gulls = Array.from({ length: 9 }, (_, i) => { const o = new THREE.Group(), l = new THREE.Mesh(wing(-1), gm), r = new THREE.Mesh(wing(1), gm), b = mesh(part(ico(.24, 1), C.white, [0, 0, 0], [0, 0, 0], [.7, .7, 2.1]), new THREE.MeshLambertMaterial({ color: C.white })); l.castShadow = r.castShadow = true; o.add(l, r, b); scene.add(o); return { o, l, r, c: [[-84, -14], [4, 86], [0, -96]][i % 3], R: 13 + rnd() * 12, h: 15 + rnd() * 6, s: .22 + rnd() * .12, a: rnd() * 6 } })
  updates.push((dt, t) => gulls.forEach((g, i) => { const a = g.a + t * g.s; g.o.position.set(g.c[0] + Math.cos(a) * g.R, g.h + Math.sin(t * .5 + i), g.c[1] + Math.sin(a) * g.R); g.o.rotation.set(0, -a + Math.PI, .25); const f = Math.sin(t * 7 + i) * Math.max(0, Math.sin(t * .6 + i * 2)) * .6; g.l.rotation.z = -f; g.r.rotation.z = f }))

  // ── Physics upkeep for movable things ──────────────────────
  function stepProps(dt, wake, craft) {
    for (const f of steps) f(dt, craft, wake)
    for (const o of dyn) {
      const b = o.body; if (!b.isEnabled()) continue; if (b.isSleeping()) { if (!o.rest) { o.p0.copy(o.p1); o.q0.copy(o.q1); o.rest = true } continue }
      o.rest = false
      const t = b.translation(); if (t.y < -14 || Math.abs(t.x) > WORLD * .56 || Math.abs(t.z) > WORLD * .56) { reset(o); continue }
      if (t.y - o.half < 0 && H(t.x, t.z) < .1) {
        const sub = clamp((o.half - t.y) / (2 * o.half), 0, 1), l = b.linvel(), a = b.angvel(), k = 1 - 1.5 * sub * dt
        b.setLinvel({ x: l.x * k, y: l.y * (1 - 3.2 * sub * dt), z: l.z * k }, false); b.setAngvel({ x: a.x * k, y: a.y * k, z: a.z * k }, false)
        b.applyImpulse({ x: 0, y: o.mass * 22 * sub * 1.75 * dt, z: 0 }, false)
        if (o.upright) { const r = b.rotation(); v.set(0, 1, 0).applyQuaternion(q.set(r.x, r.y, r.z, r.w)); b.applyTorqueImpulse({ x: -v.z * .05, y: 0, z: v.x * .05 }, false) }
        const sp = Math.hypot(l.x, l.z); if (sp > 1.2) wake.stamp(t.x, t.z, o.half * 1.5, Math.min(.3, sp * .03))
        if (!o.wet && l.y < -4) o.splash = -l.y; o.wet = 1
      } else o.wet = 0
    }
  }
  function afterStep() { for (const o of dyn) { if (o.rest) continue; o.p0.copy(o.p1); o.q0.copy(o.q1); const t = o.body.translation(), r = o.body.rotation(); o.p1.set(t.x, t.y, t.z); o.q1.set(r.x, r.y, r.z, r.w) } }
  function render(alpha) { for (const o of dyn) { o.m.position.lerpVectors(o.p0, o.p1, alpha); o.m.quaternion.slerpQuaternions(o.q0, o.q1, alpha) } }
  function reset(o) { if (o.bomb) return; if (o.gone) { o.gone = false; o.m.visible = true; o.body.setEnabled(true) }
    const [x, y, z] = o.home; o.body.setTranslation({ x, y, z }, true); o.body.setRotation(o.hq, true); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); o.p0.set(x, y, z); o.p1.copy(o.p0); o.q0.copy(o.hq); o.q1.copy(o.hq) }

  return { ready: letters, dyn, isles, herd, solids, updates, add, fixed, reset, scene, world, RAPIER, beacon, stepProps, afterStep, render, resetAll: () => dyn.forEach(reset), update: (dt, t, craft) => updates.forEach(f => f(dt, t, craft)) }
}

// ── Sail art: bold signal-flag shapes, or the project's own image ──
export function drawArt(g, W, HH, p, i, title = true) {
  const [bg, a, b] = p.colors; g.fillStyle = bg; g.fillRect(0, 0, W, HH)
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x * W, y * HH, w * W, h * HH) }, D = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x * W, y * HH, r * W, 0, 7); g.fill() }, P = (c, ...pt) => { g.fillStyle = c; g.beginPath(); pt.forEach(([x, y]) => g.lineTo(x * W, y * HH)); g.fill() }
  ;[() => { D(a, .5, .36, .25); D(b, .5, .36, .12); R(a, 0, .74, 1, .26) },
    () => { P(a, [0, 0], [.5, .37], [0, .74]); P(a, [1, 0], [.5, .37], [1, .74]); D(b, .5, .37, .1); R(b, 0, .74, 1, .26) },
    () => { for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) if ((k + j) % 2) R(a, k / 4, j * .247, .25, .247); R(a, 0, .74, 1, .26) },
    () => { R(a, .4, 0, .2, .74); R(a, 0, .27, 1, .2); R(b, .45, 0, .1, .74); R(b, 0, .32, 1, .1); R(b, 0, .74, 1, .26) },
    () => { for (let k = 0; k < 5; k++) P(k % 2 ? b : a, [0, .1 + k * .148], [.5, k * .148 - .06], [1, .1 + k * .148], [1, .1 + (k + .5) * .148], [.5, k * .148 + .014], [0, .1 + (k + .5) * .148]); R(a, 0, .74, 1, .26) },
    () => { P(a, [.5, .04], [.9, .37], [.5, .7], [.1, .37]); P(bg, [.5, .2], [.71, .37], [.5, .54], [.29, .37]); R(b, 0, .74, 1, .26) }][i % 6]()
  if (!title) return
  const strip = i % 2 ? b : a; g.fillStyle = new THREE.Color(strip).getHSL({}).l > .55 ? C.ink : '#fff'
  if (strip === C.yellow || strip === C.mint) g.fillStyle = C.ink
  let s = W * .15; g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = `700 ${s}px ${C.sans}`; s -= 2 } while (g.measureText(p.title).width > W * .86)
  g.fillText(p.title, W / 2, HH * .865)
}
function sailArt(p, i) {
  const c = document.createElement('canvas'); c.width = c.height = 768; const g = c.getContext('2d'); drawArt(g, 768, 768, p, i)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  if (p.image) { // the picture fills the sail above the name band
    const im = new Image(), HH = 768 * .74, [fx, fy] = p.focus || [.5, .5]
    im.onload = () => { const k = Math.max(768 / im.width, HH / im.height), w = 768 / k, h = HH / k; g.drawImage(im, (im.width - w) * fx, (im.height - h) * fy, w, h, 0, 0, 768, HH); t.needsUpdate = true }
    im.src = p.image
  }
  return t
}
