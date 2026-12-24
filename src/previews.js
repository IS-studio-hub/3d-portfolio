import * as THREE from 'three'
import { C, glows } from './shared.js'
import { BoatModel } from './boat.js'
import { buildLandmark } from './landmarks.js'
import { modelOf } from './collectibles.js'

/** Pictures of the real models for the menu, taken one per frame with the game's own renderer. */
export class Previews {
  constructor(renderer) {
    this.r = renderer; this.done = new Map(); this.queue = []
    this.scene = new THREE.Scene(); const sun = new THREE.DirectionalLight('#fff0d4', 2.6); sun.position.set(-14, 26, 16); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = .08; sun.shadow.intensity = .7
    this.sun = sun; this.scene.add(new THREE.HemisphereLight('#f1f8ff', '#cdbb9e', 1.7), sun, sun.target); this.cam = new THREE.PerspectiveCamera(26, 1.5, .1, 400)
    this.blank = new THREE.MeshLambertMaterial({ color: '#a9c9dc' })
  }
  /** Fills an <img> with a picture of a thing. locked draws it as a plain chart-blue shape. */
  into(img, what, { locked = false, bg = '#d6ecf3', w = 600, h = 400 } = {}) {
    const key = JSON.stringify([what[0], what[1].id || what[1], locked, bg, w]); img.dataset.key = key
    if (this.done.has(key)) { img.src = this.done.get(key); return }
    const q = this.queue.find(j => j.key === key); if (q) q.imgs.push(img); else this.queue.push({ key, what, locked, bg, w, h, imgs: [img] })
  }
  make([kind, a]) {
    if (kind === 'boat') { const b = new BoatModel(); b.fit(a); b.update(0, .6); b.group.rotation.y = -2.35; const g = new THREE.Group(); g.add(b.group); return [g, .34] }
    if (kind === 'building') { const b = buildLandmark(a); b.update(1.2, 0); const g = new THREE.Group(); g.add(b.group); b.group.rotation.y = .42; return [g, a === 'records' || a === 'stars' ? .62 : .3] }
    const g = new THREE.Group(), m = modelOf(a); m.rotation.y = .5; g.add(m); return [g, .2]
  }
  /** Takes the next picture, if one is waiting. Must run just before the main scene is drawn. */
  tick() {
    const j = this.queue.shift(); if (!j) return
    const live = j.imgs.filter(i => i.isConnected && i.dataset.key === j.key); if (!live.length) return
    const r = this.r, n = glows.length, [o, tilt] = this.make(j.what); glows.length = n // these copies never need the night glow
    o.traverse(m => { if (m.isSprite || m.material?.blending === THREE.AdditiveBlending) m.visible = false })
    const box = new THREE.Box3(), t = new THREE.Box3(); o.updateMatrixWorld(true); o.traverse(m => { if (m.isMesh && m.visible) box.union(t.setFromObject(m)) })
    const s = box.getBoundingSphere(new THREE.Sphere()), W = Math.min(j.w, innerWidth), HH = Math.min(W * j.h / j.w, innerHeight), dist = s.radius * (j.what[0] === 'item' ? .95 : j.what[0] === 'boat' ? .74 : .9) / Math.sin(this.cam.fov * Math.PI / 360)
    this.cam.aspect = W / HH; this.cam.position.set(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(dist).add(s.center); this.cam.near = dist * .1; this.cam.far = dist * 3; this.cam.lookAt(s.center); this.cam.updateProjectionMatrix()
    const c = this.sun.shadow.camera, e = s.radius * 1.1; Object.assign(c, { left: -e, right: e, top: e, bottom: -e, near: .1, far: s.radius * 6 }); c.updateProjectionMatrix(); this.sun.position.set(-.5, .95, .62).multiplyScalar(s.radius * 3).add(s.center); this.sun.target.position.copy(s.center)
    this.scene.background = new THREE.Color(j.bg); this.scene.overrideMaterial = j.locked ? this.blank : null; this.scene.add(o)
    r.setViewport(0, 0, W, HH); r.setScissor(0, 0, W, HH); r.setScissorTest(true); r.render(this.scene, this.cam)
    const k = r.getPixelRatio(), cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(HH * k); cv.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - cv.height, cv.width, cv.height, 0, 0, cv.width, cv.height)
    r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); this.scene.remove(o); this.scene.overrideMaterial = null
    if (j.what[0] !== 'item') o.traverse(m => { if (m.geometry && !m.isSprite) m.geometry.dispose() })
    const url = cv.toDataURL('image/webp', .9); this.done.set(j.key, url); for (const i of live) i.src = url
  }
}
