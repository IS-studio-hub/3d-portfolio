import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const C = {
  ink: '#1c2b4a', white: '#fbfdfd', magenta: '#d3246b', yellow: '#ffd23f', coral: '#ff7f50', mint: '#7fd1c7',
  wood: '#b98a5e', woodDark: '#8a6248', rock: '#8d8a9b', rockDark: '#6f6c80', pine: '#3f7d62', pineLight: '#5b9a6c',
  sans: '"Familjen Grotesk Variable", sans-serif', serif: '"Newsreader Variable", serif',
}

export const WORLD = 300

export const U = {
  uTime: { value: 0 }, uChart: { value: 1 }, uNight: { value: 0 }, uWorld: { value: WORLD },
  uWake: { value: null }, uHeight: { value: null }, uLow: { value: null }, uHigh: { value: null }, uCraft: { value: new THREE.Vector3() },
}

export const GLSL = /* glsl */`
uniform float uTime, uChart, uNight, uWorld;
uniform sampler2D uWake, uHeight, uLow, uHigh;
varying vec3 vWp;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float iso(float v,float w){ float f=max(fwidth(v),1e-4); float d=abs(fract(v-.5)-.5); return 1.-smoothstep(w*f,(w+1.)*f,d); }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
`

/** Adds shared uniforms and a world position varying to a built-in material. */
export function patch(mat, { color = '', final = '', vertex = '', head = '' }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nuniform float uTime; uniform vec3 uCraft;\n' + head)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex}\n
        #ifdef USE_INSTANCING
          vWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #else
          vWp=(modelMatrix*vec4(transformed,1.)).xyz;
        #endif`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + color)
      .replace('#include <opaque_fragment>', final + '\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => color + final + vertex + head
  return mat
}

export const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color()
/** One coloured primitive, ready to be merged. */
export function part(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone()
  if (typeof s === 'number') s = [s, s, s]
  _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...s))
  g.applyMatrix4(_m)
  g.deleteAttribute('uv')
  _c.set(color)
  const n = g.attributes.position.count, a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) a.set([_c.r, _c.g, _c.b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}
export const merge = parts => mergeGeometries(parts)
export function mesh(geo, mat = solid, shadow = true) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = shadow; m.receiveShadow = true
  return m
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z)
export const cyl = (a, b, h, n = 10, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open)
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d)

export function roundedSlab(w, l, h, r, bevel) {
  const s = new THREE.Shape(), x = w / 2, y = l / 2
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r)
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y)
  s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y)
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 6 })
  g.rotateX(-Math.PI / 2)
  return g
}

export function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('lowwater.' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('lowwater.' + k, JSON.stringify(v)) } catch { /* private mode */ } },
}

let glowTex
export function glow(color, size) {
  if (!glowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r; g.fillRect(0, 0, 64, 64)
    glowTex = new THREE.CanvasTexture(c)
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }))
  s.scale.setScalar(size)
  glows.push(s)
  return s
}
export const glows = []
