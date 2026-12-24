import * as THREE from 'three'
import { C, part, merge, mesh, box, cyl, roundedSlab, clamp, lerp, glow, WORLD } from './shared.js'

const G = 22, REST = .85, CORNERS = [[-.9, -1.5], [.9, -1.5], [-.9, 1.5], [.9, 1.5]]
const v = new THREE.Vector3(), v2 = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3(), q = new THREE.Quaternion()

export class Craft {
  constructor({ scene, world, RAPIER }) {
    this.world = world; this.R = RAPIER
    this.buildModel(scene)
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 2, 15).setCcdEnabled(true).setCanSleep(false).setLinearDamping(0).setAngularDamping(.4))
    this.mass = 5
    this.collider = world.createCollider(RAPIER.ColliderDesc.roundCuboid(.95, .25, 1.75, .25).setTranslation(0, .3, 0).setMass(this.mass).setFriction(.15).setRestitution(.25)
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(60), this.body)
    this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 })
    this.pos = new THREE.Vector3(0, 2, 15); this.prev = this.pos.clone(); this.cur = this.pos.clone()
    this.pq = new THREE.Quaternion(); this.cq = new THREE.Quaternion()
    this.time = 0; this.vel = new THREE.Vector3(); this.grounded = 0; this.airTime = 0; this.hopWait = 0; this.speed = 0; this.throttle = 0; this.steer = 0; this.boost = false
    this.roll = 0; this.pitch = 0; this.onLand = false; this.flip = 0
  }

  buildModel(scene) {
    const g = this.group = new THREE.Group(); scene.add(g)
    this.lean = new THREE.Group(); g.add(this.lean)
    this.paint = new THREE.MeshLambertMaterial({ color: C.magenta })
    // inflated skirt
    this.skirt = mesh(merge([
      part(roundedSlab(2.1, 4.1, .16, .8, .3), C.ink, [0, -.28, 0]),
      ...[-1.3, -.45, .45, 1.3].map(z => part(box(2.74, .4, .09), '#2c3d63', [0, -.17, z])),
    ]))
    const hull = mesh(roundedSlab(2.15, 4.2, .14, .75, .1), this.paint); hull.position.y = .24
    const parts = mesh(merge([
      part(roundedSlab(1.9, 3.9, .1, .65, .04), C.white, [0, .47, 0]),
      // cabin
      part(roundedSlab(1.3, 1.45, .5, .35, .07), C.white, [0, .6, -.5]),
      part(roundedSlab(1.22, 1.4, .34, .33, .07), C.ink, [0, 1.12, -.48]),
      part(roundedSlab(1.3, 1.45, .06, .35, .06), C.white, [0, 1.5, -.44]),
      // engine block and struts
      part(box(.7, .5, .8), C.ink, [0, .8, .85]), part(box(.12, 1.1, .12), C.white, [-.62, 1.0, 1.35], [0, 0, .25]), part(box(.12, 1.1, .12), C.white, [.62, 1.0, 1.35], [0, 0, -.25]),
      // side rails
      ...[-1, 1].flatMap(s => [part(cyl(.035, .035, 1.7, 6), C.yellow, [s * .95, .86, .2], [Math.PI / 2, 0, 0]), ...[-.6, .2, 1].map(z => part(cyl(.03, .03, .32, 5), C.yellow, [s * .95, .7, z]))]),
      part(cyl(.13, .16, .12, 10), C.yellow, [0, .66, -1.72], [Math.PI / 2, 0, 0]),
      part(cyl(.02, .03, 1.1, 5), C.ink, [.5, 2.05, .1]),
    ]))
    const duct = mesh(new THREE.TorusGeometry(.86, .13, 8, 26), this.paint); duct.position.set(0, 1.55, 1.42)
    const duct2 = duct.clone(); duct2.position.z = 1.66
    this.fan = mesh(merge([part(cyl(.13, .13, .3, 10), C.ink, [0, 0, 0], [Math.PI / 2, 0, 0]),
      ...[0, 1, 2, 3].map(i => { const a = i * Math.PI / 2; return part(box(.2, .7, .05), C.yellow, [Math.sin(a) * .42, Math.cos(a) * .42, 0], [0, .5, -a]) })]))
    this.fan.position.set(0, 1.55, 1.52)
    this.rudders = [-.35, .35].map(x => { const r = mesh(part(box(.06, 1.35, .5), C.yellow, [0, 0, .25])); r.position.set(x, 1.55, 1.78); return r })
    this.flag = mesh(part(new THREE.PlaneGeometry(.6, .34, 6, 1), C.yellow, [.3, 0, 0]), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))
    this.flag.position.set(.5, 2.44, .1)
    this.lamp = new THREE.Mesh(new THREE.CircleGeometry(.12, 12), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); this.lamp.rotation.y = Math.PI; this.lamp.position.set(0, .66, -1.8)
    const gl = glow('#fff0b8', 1.8); gl.position.set(0, .7, -1.95)
    this.lean.add(this.skirt, hull, parts, duct, duct2, this.fan, ...this.rudders, this.flag, this.lamp, gl)
    this.head = new THREE.SpotLight('#ffe9b0', 0, 40, .55, .7, .8); this.head.position.set(0, 1.2, -1.6)
    this.head.target.position.set(0, -1.5, -14); this.lean.add(this.head, this.head.target)
  }

  place(x, y, z, yaw) {
    q.setFromAxisAngle(up.set(0, 1, 0), yaw)
    this.body.setTranslation({ x, y, z }, true); this.body.setRotation(q, true)
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
    this.cur.set(x, y, z); this.prev.copy(this.cur); this.cq.copy(q); this.pq.copy(q)
  }
  get yaw() { fwd.set(0, 0, -1).applyQuaternion(this.cq); return Math.atan2(-fwd.x, -fwd.z) }

  step(dt, input) {
    const b = this.body, t = b.translation(), r = b.rotation(), m = this.mass
    q.set(r.x, r.y, r.z, r.w); up.set(0, 1, 0).applyQuaternion(q); fwd.set(0, 0, -1).applyQuaternion(q)
    const lv = b.linvel(), av = b.angvel()
    let { throttle, steer } = input
    if (input.heading) { // stick: point where you want to go
      const want = Math.atan2(-input.heading.x, -input.heading.z); let d = want - Math.atan2(-fwd.x, -fwd.z)
      d = Math.atan2(Math.sin(d), Math.cos(d)); steer = clamp(d * 1.8, -1, 1); throttle = input.heading.mag * Math.max(.2, Math.cos(d))
    }
    this.throttle = throttle; this.steer = lerp(this.steer, steer, .2); this.boost = input.boost && throttle > 0

    // Air cushion: four springs pushing against whatever is below, water included
    let hits = 0, land = 0; const hs = []
    for (const [cx, cz] of CORNERS) {
      v.set(cx, 0, cz).applyQuaternion(q); v.x += t.x; v.y += t.y; v.z += t.z
      this.ray.origin = { x: v.x, y: v.y + .6, z: v.z }
      const hit = this.world.castRay(this.ray, 6, true, this.R.QueryFilterFlags.ONLY_FIXED)
      let s = hit ? v.y + .6 - hit.timeOfImpact : -99
      const water = Math.sin(this.time * 1.7 + v.x * .4 + v.z * .3) * .06
      if (s < water) s = water; else land++
      hs.push(s)
      const gap = v.y - s
      if (gap < REST + .25) {
        hits++
        v2.set(av.x, av.y, av.z).cross(up.set(v.x - t.x, v.y - t.y, v.z - t.z))
        const f = clamp((REST + .25 - gap) * 52 - (lv.y + v2.y) * 7.5, 0, 90) * m / 4 * dt
        b.applyImpulseAtPoint({ x: 0, y: f, z: 0 }, v, true)
      }
    }
    this.time += dt
    this.grounded = hits; this.onLand = land >= 2; this.surface = Math.max(...hs)
    this.airTime = hits ? 0 : this.airTime + dt
    up.set(0, 1, 0).applyQuaternion(q)

    // Drive along the ground plane
    v.set(fwd.x, 0, fwd.z).normalize(); const sx = -v.z, sz = v.x
    const fs = lv.x * v.x + lv.z * v.z, ss = lv.x * sx + lv.z * sz
    const grip = hits ? 1 : .12
    let a = throttle > 0 ? throttle * (this.boost ? 37 : 21) : throttle * (fs > 1 ? 26 : 12)
    if (input.brake) a -= clamp(fs * 3, -30, 30)
    let ax = (a - fs * (this.onLand ? 1.08 : .92)) * grip, side = -ss * (input.brake ? 1.1 : 2.1) * grip
    // slide down slopes
    if (hits > 1) { const pitch = clamp(((hs[0] + hs[1]) - (hs[2] + hs[3])) / 6, -1, 1), rl = clamp(((hs[1] + hs[3]) - (hs[0] + hs[2])) / 3.6, -1, 1); ax -= pitch * G * .8; side -= rl * G * .8 }
    let fx = v.x * ax + sx * side, fz = v.z * ax + sz * side
    // chart edge
    const lim = WORLD / 2 - 14
    if (Math.abs(t.x) > lim) fx -= Math.sign(t.x) * (Math.abs(t.x) - lim) * 9
    if (Math.abs(t.z) > lim) fz -= Math.sign(t.z) * (Math.abs(t.z) - lim) * 9
    this.atEdge = Math.abs(t.x) > lim + 1 || Math.abs(t.z) > lim + 1
    b.applyImpulse({ x: fx * m * dt, y: 0, z: fz * m * dt }, true)

    // Steering and self-righting
    const dir = fs < -1 && throttle < 0 ? -1 : 1
    const yawTarget = steer * dir * (input.brake ? 3.3 : 2.5), k = (hits ? 6.5 : 2) * dt
    const right = hits ? 5 : 9
    b.setAngvel({
      x: av.x * (1 - 2.6 * dt) - up.z * right * dt,
      y: av.y + (yawTarget - av.y) * k,
      z: av.z * (1 - 2.6 * dt) + up.x * right * dt,
    }, true)
    this.flip = up.y < .2 ? this.flip + dt : 0

    // Hop
    this.hopWait -= dt
    if (input.hop && hits && this.hopWait < 0) { b.setLinvel({ x: lv.x, y: Math.max(lv.y, 0) + 9.5, z: lv.z }, true); this.hopWait = .5; this.hopped = true }
    this.fs = fs; this.ss = ss
  }

  afterStep() {
    const t = this.body.translation(), r = this.body.rotation(), l = this.body.linvel()
    this.prev.copy(this.cur); this.pq.copy(this.cq)
    this.cur.set(t.x, t.y, t.z); this.cq.set(r.x, r.y, r.z, r.w); this.vel.set(l.x, l.y, l.z); this.speed = Math.hypot(l.x, l.z)
  }

  render(alpha, dt, time, night) {
    this.pos.lerpVectors(this.prev, this.cur, alpha); this.group.position.copy(this.pos)
    this.group.quaternion.slerpQuaternions(this.pq, this.cq, alpha)
    const k = 1 - Math.exp(-dt * 7)
    this.roll += (clamp((this.steer || 0) * this.speed * .011, -.24, .24) - this.roll) * k
    this.pitch += (clamp(-this.throttle * (this.boost ? .1 : .05), -.1, .06) * -1 - this.pitch) * k
    this.lean.rotation.set(this.pitch, 0, this.roll)
    this.lean.position.y = Math.sin(time * 2.1) * .03
    this.skirt.scale.y = 1 + Math.sin(time * 31) * .02
    this.fan.rotation.z -= dt * (6 + Math.abs(this.throttle) * 26 + (this.boost ? 20 : 0))
    this.rudders.forEach(o => { o.rotation.y = -this.steer * .55 })
    this.flag.rotation.y = -Math.PI / 2 + Math.sin(time * 9) * .25 - this.steer * .5
    this.head.intensity = night * 70
  }
}
