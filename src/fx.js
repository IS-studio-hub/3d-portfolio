import * as THREE from 'three'
import { ico, clamp } from './shared.js'

/** Little chunks that fly out and fall: sparkles, dust, splinters. One draw call for all of them. */
export function createFx(scene, n = 260) {
  const im = new THREE.InstancedMesh(ico(1, 0), new THREE.MeshLambertMaterial(), n), P = Array.from({ length: n }, () => ({ life: 0 })), m = new THREE.Matrix4(), s = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), p = new THREE.Vector3(); let i = 0
  im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = true
  for (let k = 0; k < n; k++) { im.setMatrixAt(k, m.makeScale(0, 0, 0)); im.setColorAt(k, c.set('#fff')) } scene.add(im)
  return {
    burst(x, y, z, colors, count = 16, { speed = 5, up = 5, size = .16, life = .9, g = 13, spread = .3 } = {}) {
      for (let k = 0; k < count; k++) { const o = P[i], a = Math.random() * 6.283, r = Math.random() * speed; Object.assign(o, { x: x + Math.cos(a) * spread, y, z: z + Math.sin(a) * spread, vx: Math.cos(a) * r, vz: Math.sin(a) * r, vy: up * (.4 + Math.random() * .7), life, max: life, size: size * (.6 + Math.random() * .8), g }); im.setColorAt(i, c.set(colors[k % colors.length])); i = (i + 1) % n }
      im.instanceColor.needsUpdate = true
    },
    update(dt) {
      let any = false
      P.forEach((o, k) => { if (o.life <= 0) return; any = true; o.life -= dt; o.vy -= o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; im.setMatrixAt(k, m.compose(p.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.life * 5, k, o.life * 7)), s.setScalar(o.life > 0 ? o.size * clamp(o.life / o.max * 2, 0, 1) : 0))) })
      if (any) im.instanceMatrix.needsUpdate = true
    },
  }
}
