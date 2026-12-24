import * as THREE from 'three'
import { C, part, merge, mesh, cyl, ico, box } from './shared.js'

// People and animals. Built from a few rounded parts, with limbs on pivots so they can walk.
const SKIN = ['#f2c39b', '#c98a5e', '#8d5a3c', '#e5ac80'], HAIR = ['#3a2a26', '#8a5230', '#e0b257', '#1f2430']
const ball = (r, d = 2) => ico(r, d)
export function person({ skin = 0, hair = 0, top = C.magenta, bottom = C.ink, hat = null, stripe = null, long = false, scale = 1 } = {}) {
  const g = new THREE.Group(), s = SKIN[skin % 4], h = HAIR[hair % 4]
  const p = [part(cyl(.25, .33, .74, 10), top, [0, 1.12, 0]), part(cyl(.34, .3, .2, 10), bottom, [0, .74, 0]), part(cyl(.1, .1, .16, 7), s, [0, 1.54, 0]), part(ball(.33), s, [0, 1.86, 0]),
    part(ball(.35), h, [0, 1.94, -.05], [0, 0, 0], [1, .9, 1]), part(ball(.3), s, [0, 1.83, .09]), part(ball(.035, 0), C.ink, [-.11, 1.88, .37]), part(ball(.035, 0), C.ink, [.11, 1.88, .37]), part(ball(.045, 0), s, [0, 1.8, .39])]
  if (stripe) for (const y of [.95, 1.17, 1.38]) p.push(part(cyl(.3 - (y - .95) * .1, .315 - (y - .95) * .1, .09, 10), stripe, [0, y, 0]))
  if (long) p.push(part(cyl(.25, .3, .5, 9), h, [0, 1.62, -.14]))
  if (hat === 'straw') p.push(part(cyl(.56, .58, .05, 14), '#ecc873', [0, 2.07, 0]), part(cyl(.26, .33, .24, 12), '#ecc873', [0, 2.2, 0]), part(cyl(.335, .335, .07, 12), C.magenta, [0, 2.11, 0]))
  if (hat === 'cap') p.push(part(cyl(.3, .355, .2, 12), C.white, [0, 2.14, 0]), part(box(.42, .04, .3), C.magenta, [0, 2.07, .34]))
  if (hat === 'wool') p.push(part(cyl(.24, .37, .28, 12), C.coral, [0, 2.12, 0]), part(cyl(.38, .38, .1, 12), C.white, [0, 2.02, 0]), part(ball(.1, 1), C.white, [0, 2.32, 0]))
  g.add(mesh(merge(p)))
  const limb = (parts, x, y) => { const m = mesh(merge(parts)); m.position.set(x, y, 0); g.add(m); return m }
  const arm = [part(cyl(.095, .1, .3, 7), top, [0, -.1, 0]), part(cyl(.07, .08, .34, 7), s, [0, -.38, 0]), part(ball(.09, 1), s, [0, -.58, 0])]
  const leg = [part(cyl(.12, .13, .34, 7), bottom, [0, -.12, 0]), part(cyl(.085, .1, .34, 7), s, [0, -.42, 0]), part(box(.17, .12, .3), C.white, [0, -.61, .05])]
  const la = limb(arm, -.36, 1.4), ra = limb(arm, .36, 1.4), ll = limb(leg, -.15, .67), rl = limb(leg, .15, .67); la.rotation.z = -.18; ra.rotation.z = .18
  g.scale.setScalar(scale)
  return { g, la, ra, ll, rl }
}
export function stride(p, phase, amt) { const s = Math.sin(phase) * amt; p.ll.rotation.x = s; p.rl.rotation.x = -s; p.la.rotation.x = -s * .8; p.ra.rotation.x = s * .8 }

const puff = (list, c) => list.map(([x, y, z, r]) => part(ico(r, 1), c, [x, y, z]))
/** Four-legged animals face +z. */
export function beast(kind) {
  const g = new THREE.Group(); let body, leg, lx = .24, lz = .38, ly = .6
  if (kind === 'sheep') {
    body = [...puff([[0, .92, 0, .5], [0, .95, -.4, .42], [0, .95, .38, .42], [.24, .95, .1, .38], [-.24, .95, .1, .38], [0, 1.22, 0, .36], [.2, .9, -.35, .34], [-.2, .9, -.35, .34]], '#fbf7ec'), part(ico(.27, 1), '#3b3440', [0, 1.12, .84], [0, 0, 0], [.85, 1, 1.15]), ...puff([[0, 1.36, .74, .2]], '#fbf7ec'), part(ico(.11, 0), '#3b3440', [.28, 1.2, .74], [0, 0, 0], [1.5, .6, .8]), part(ico(.11, 0), '#3b3440', [-.28, 1.2, .74], [0, 0, 0], [1.5, .6, .8])]
    leg = [part(cyl(.07, .07, .6, 6), '#3b3440', [0, -.3, 0])]
  } else if (kind === 'deer') {
    ly = 1; lz = .5; const c = '#b9794a', d = '#8d5836'
    body = [part(ico(.46, 2), c, [0, 1.32, 0], [0, 0, 0], [.8, .85, 1.6]), part(cyl(.15, .25, .85, 8), c, [0, 1.8, .74], [.55, 0, 0]), part(ico(.22, 1), c, [0, 2.2, 1.05], [.2, 0, 0], [.8, .85, 1.35]), part(ico(.08, 0), C.ink, [0, 2.13, 1.35]), part(ico(.14, 1), C.white, [0, 1.42, -.72]), ...[-1, 1].flatMap(s => [part(cyl(.025, .04, .6, 5), d, [s * .18, 2.6, .92], [-.2, 0, -s * .4]), part(cyl(.02, .025, .34, 5), d, [s * .34, 2.78, 1], [.7, 0, -s * .3]), part(cyl(.02, .025, .3, 5), d, [s * .2, 2.62, 1.05], [.9, 0, 0]), part(ico(.1, 0), c, [s * .25, 2.3, .92], [0, 0, 0], [1.6, .7, .6])]), ...[[.33, 1.5, .2], [-.33, 1.52, -.1], [.32, 1.45, -.35], [-.3, 1.5, .4]].map(a => part(ico(.06, 0), '#f3dcbd', a))]
    leg = [part(cyl(.07, .05, 1, 6), d, [0, -.5, 0])]
  } else { // cow
    ly = .8; lx = .32; lz = .62
    body = [part(ico(.62, 2), C.white, [0, 1.2, 0], [0, 0, 0], [.85, .8, 1.5]), part(ico(.4, 1), '#4a3a40', [.26, 1.42, .2], [0, 0, 0], [.8, .7, 1]), part(ico(.36, 1), '#4a3a40', [-.28, 1.36, -.45], [0, 0, 0], [.8, .7, 1]), part(ico(.34, 1), C.white, [0, 1.5, 1.12], [0, 0, 0], [.85, .9, 1.1]), part(ico(.2, 1), '#eaa9a6', [0, 1.38, 1.42], [0, 0, 0], [1.1, .8, .8]), ...[-1, 1].flatMap(s => [part(ico(.12, 0), '#4a3a40', [s * .36, 1.62, 1], [0, 0, 0], [1.5, .6, .8]), part(cyl(.02, .05, .2, 5), '#f0e2c4', [s * .18, 1.86, 1.05], [0, 0, -s * .4])])]
    leg = [part(cyl(.11, .1, .8, 7), C.white, [0, -.4, 0]), part(cyl(.11, .12, .14, 7), '#4a3a40', [0, -.75, 0])]
  }
  g.add(mesh(merge(body))); const legG = merge(leg)
  const legs = [[-lx, lz], [lx, -lz], [lx, lz], [-lx, -lz]].map(([x, z]) => { const m = mesh(legG); m.position.set(x, ly, z); g.add(m); return m })
  return { g, walk(ph, a) { legs.forEach((l, i) => { l.rotation.x = Math.sin(ph) * a * (i < 2 ? 1 : -1) }) } }
}
export function penguin() {
  const g = new THREE.Group()
  g.add(mesh(merge([part(ico(.4, 2), '#26314f', [0, .62, 0], [0, 0, 0], [.85, 1.35, .8]), part(ico(.36, 2), C.white, [0, .56, .1], [0, 0, 0], [.75, 1.25, .75]), part(ico(.27, 2), '#26314f', [0, 1.2, 0]), part(ico(.14, 1), C.white, [-.1, 1.2, .17]), part(ico(.14, 1), C.white, [.1, 1.2, .17]), part(ico(.035, 0), C.ink, [-.1, 1.24, .3]), part(ico(.035, 0), C.ink, [.1, 1.24, .3]), part(new THREE.ConeGeometry(.07, .2, 6), '#ff9a3d', [0, 1.14, .34], [Math.PI / 2, 0, 0]), ...[-1, 1].flatMap(s => [part(ico(.2, 1), '#26314f', [s * .38, .7, 0], [0, 0, s * .35], [.3, 1.4, .7]), part(ico(.13, 0), '#ff9a3d', [s * .15, .06, .12], [0, 0, 0], [1, .4, 1.4])])])))
  return { g }
}
export function dolphin() {
  const c = '#5d86a6', b = new THREE.SphereGeometry(.55, 14, 10)
  return mesh(merge([part(b, c, [0, 0, 0], [0, 0, 0], [.85, .85, 2.6]), part(b, '#dbe9ef', [0, -.12, .1], [0, 0, 0], [.72, .75, 2.2]), part(cyl(.08, .2, .6, 8), c, [0, -.05, 1.55], [Math.PI / 2, 0, 0]), part(new THREE.ConeGeometry(.3, .7, 4), c, [0, .6, -.15], [-.5, 0, 0], [.3, 1, 1]), part(ico(.4, 0), c, [0, .02, -1.55], [0, 0, 0], [1.7, .2, .7]), ...[-1, 1].map(s => part(ico(.3, 0), c, [s * .5, -.2, .5], [0, s * .5, s * -.4], [1.4, .22, .7])), part(ico(.05, 0), C.ink, [.36, .1, 1]), part(ico(.05, 0), C.ink, [-.36, .1, 1])]))
}
