import * as THREE from 'three'
import { WORLD, U, patch, smooth, lerp, clamp } from './shared.js'
import { SITES } from './rewards.js'

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z); let fx = x - xi, fz = z - zi
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz)
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), fx), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), fx), fz)
}
const fbm = (x, z) => noise(x, z) * .6 + noise(x * 2.1 + 7, z * 2.1) * .28 + noise(x * 4.3, z * 4.3 + 3) * .12

// The islands. top: plateau height, flat: how much of the radius is level, sx: stretch along x,
// peak: extra height in the middle, pr: how wide that peak is, crater: depth of a hole in the peak.
// low / high: ground colours near the shore and further up. rock: brightness of bare rock.
export const ISLANDS = [
  { id: 'beach', x: 0, z: 4, r: 31, top: .85, flat: .62, sx: 1.12, low: '#fbe6b8', high: '#f6d79c', rock: 1 },
  { id: 'stone', x: -84, z: -10, r: 27, top: 1, flat: .55, sx: 1.05, low: '#d3d0cc', high: '#b7bab1', rock: .95 },
  { id: 'stone', x: -83, z: -13, r: 13, top: 1.9, flat: .5, peak: 1.6, low: '#d3d0cc', high: '#b7bab1', rock: .95 },
  { id: 'fair', x: 82, z: 6, r: 33, top: .8, flat: .7, sx: 1.05, low: '#f8dfa6', high: '#b4d673', rock: 1 },
  { id: 'village', x: 7, z: 93, r: 22, top: .95, flat: .62, sx: 1.5, low: '#eed6a4', high: '#a9c96c', rock: 1 },
  { id: 'forest', x: -66, z: -104, r: 24, top: 1.35, flat: .5, sx: 1.4, peak: 2.2, pr: .7, low: '#cbb185', high: '#5f9455', rock: .85 },
  { id: 'blossom', x: 0, z: -115, r: 17, top: 1.15, flat: .55, sx: 1.6, low: '#f1dfc4', high: '#a5d08c', rock: 1 },
  { id: 'snow', x: 71, z: -108, r: 26, top: 1.4, flat: .5, sx: 1.2, peak: 7.5, pr: .6, low: '#d3e2ec', high: '#fbfdff', rock: .95 },
  { id: 'farm', x: -103, z: 62, r: 25, top: 1.15, flat: .62, low: '#ead49a', high: '#c3cb5f', rock: 1 },
  { id: 'volcano', x: 105, z: 76, r: 26, top: 1.25, flat: .5, peak: 9.5, pr: .56, crater: 5, low: '#57505c', high: '#6b5358', rock: .5 },
  { id: 'treasure', x: -61, z: 91, r: 15.5, top: 1, flat: .6, sx: 1.2, low: '#fbe6b8', high: '#b9d47c', rock: 1 },
  { id: 'wreck', x: 52, z: 66, r: 9, top: .8, flat: .5, sx: 1.4, low: '#f3dcab', high: '#c4d184', rock: 1 },
  { id: 'desert', x: 116, z: -50, r: 19, top: .95, flat: .62, low: '#f4cd8f', high: '#e9ad6b', rock: 1.05 },
  { id: 'mushroom', x: -121, z: -62, r: 14, top: 1.1, flat: .55, low: '#d6c5b4', high: '#6fb09b', rock: .9 },
  { id: 'islet', x: -34, z: -30, r: 7, top: .6, flat: .3, sx: 1.5, low: '#fbe6b8', high: '#b9d47c', rock: 1 },
  { id: 'islet', x: 38, z: -26, r: 8, top: .6, flat: .3, sx: 1.2, low: '#fbe6b8', high: '#b9d47c', rock: 1 },
  { id: 'islet', x: -40, z: 34, r: 6, top: .5, flat: .3, sx: 1.6, low: '#fbe6b8', high: '#b9d47c', rock: 1 },
]
const NAMES = { beach: 'Bialik Street', stone: 'Old Jaffa', fair: 'Dizengoff Square', village: 'Jaffa port', forest: 'Scout wood', blossom: 'Spring garden', snow: 'Winter peak', farm: 'The rumour mill', volcano: 'Mount Heat', treasure: 'Key money island', wreck: 'The Haifa ship', desert: 'Sharav desert', mushroom: 'Growing-up island' }
/** Plain words for where a point is. */
export function placeName(x, z) { let o = null, b = 99; for (const i of ISLANDS) if (NAMES[i.id]) { const d = Math.hypot((x - i.x) / (i.sx || 1), z - i.z) - i.r; if (d < b) { b = d; o = i } } return b < 1 ? NAMES[o.id] : b < 26 ? `The sea by ${NAMES[o.id].replace('The ', 'the ')}` : 'Open sea' }
/** The island a point belongs to: the nearest one, measured in island radii. */
export function islandAt(x, z) {
  let best = null, bd = 9
  for (const o of ISLANDS) { const d = Math.hypot((x - o.x) / (o.sx || 1), z - o.z) / o.r; if (d < bd) { bd = d; best = o } }
  return best
}

// Snowmen need a level place to stand. Their height is whatever the slope is at that point.
export const SNOWMEN = [[61, -98.5], [65.5, -97.5], [84, -98.5]].map(([x, z]) => ({ x, z, r: 1.3 }))
export function rawHeight(x, z) {
  let h = shape(x, z)
  // level ground for the landmarks too, there from the start so nothing shifts when one is built
  for (const p of [...SITES, ...SNOWMEN]) { const d = Math.hypot(x - p.x, z - p.z), e = p.r + Math.min(3, p.r); if (d < e) h = lerp(h, p.h ??= shape(p.x, p.z), 1 - smooth(p.r, e, d)) }
  return h
}
function shape(x, z) {
  let h = -4.9 + (fbm(x * .022 + 40, z * .022) - .5) * 4.4
  const wob = (fbm(x * .055 + 11, z * .055 + 5) - .5) * .55
  for (const o of ISLANDS) {
    const d0 = Math.hypot((x - o.x) / (o.sx || 1), z - o.z) / o.r, d = d0 + wob, peak = o.peak || 0
    if (d > 1.7) continue
    const t = 1 - smooth(o.flat, 1.65, d), dp = d0 + wob * .22
    let target = o.top + peak * Math.pow(clamp(1 - dp / (o.pr || .95), 0, 1), 1.15)
    if (o.crater) target -= o.crater * (1 - smooth(.03, .15, d0))
    target += (fbm(x * .16, z * .16) - .5) * (peak && d0 < .5 ? .7 : .22)
    h = Math.max(h, lerp(h, target, t))
  }
  const edge = smooth(WORLD / 2 - 24, WORLD / 2 - 3, Math.max(Math.abs(x), Math.abs(z)))
  return lerp(h, -5.6, edge)
}

const SEG = 220, N = SEG + 1, cell = WORLD / SEG
const grid = new Float32Array(N * N)
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = rawHeight(i * cell - WORLD / 2, j * cell - WORLD / 2)

/** Height of the ground mesh at a point. */
export function H(x, z) {
  const u = clamp((x + WORLD / 2) / cell, 0, SEG - .001), v = clamp((z + WORLD / 2) / cell, 0, SEG - .001)
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i
  return lerp(lerp(grid[k], grid[k + 1], a), lerp(grid[k + N], grid[k + N + 1], a), b)
}

export function createTerrain({ scene, world, RAPIER }) {
  // Smooth height texture for shading (depth bands, contour lines)
  const T = 512, tex = new Uint16Array(T * T)
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++)
    tex[j * T + i] = THREE.DataUtils.toHalfFloat(rawHeight((i + .5) / T * WORLD - WORLD / 2, (j + .5) / T * WORLD - WORLD / 2))
  const ht = new THREE.DataTexture(tex, T, T, THREE.RedFormat, THREE.HalfFloatType)
  ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true
  U.uHeight.value = ht

  // Ground colours, blended where two islands meet
  const G = 256, low = new Uint8Array(G * G * 4), high = new Uint8Array(G * G * 4), hex = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16))
  const cols = ISLANDS.map(o => [hex(o.low), hex(o.high), o.rock])
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const x = (i + .5) / G * WORLD - WORLD / 2, z = (j + .5) / G * WORLD - WORLD / 2, a = [0, 0, 0, 0], b = [0, 0, 0]; let sum = 0
    ISLANDS.forEach((o, n) => { const d = Math.hypot((x - o.x) / (o.sx || 1), z - o.z) / o.r, w = 1 / (d ** 8 + .0001); sum += w; for (let k = 0; k < 3; k++) { a[k] += cols[n][0][k] * w; b[k] += cols[n][1][k] * w } a[3] += cols[n][2] * 200 * w })
    const n = (j * G + i) * 4; for (let k = 0; k < 4; k++) { low[n + k] = a[k] / sum; high[n + k] = k < 3 ? b[k] / sum : 255 }
  }
  for (const [u, d] of [['uLow', low], ['uHigh', high]]) { const t = new THREE.DataTexture(d, G, G); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U[u].value = t }

  const geo = new THREE.PlaneGeometry(WORLD, WORLD, SEG, SEG); geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, grid[i])
  geo.computeVertexNormals()
  const mat = patch(new THREE.MeshLambertMaterial(), {
    color: /* glsl */`
      float h = texture2D(uHeight, vWp.xz/uWorld+.5).r;
      float n = vnoise(vWp.xz*.35)*.7 + vnoise(vWp.xz*1.7)*.3;
      vec4 lowT = texture2D(uLow, vWp.xz/uWorld+.5); vec3 lowC = lowT.rgb, highC = texture2D(uHigh, vWp.xz/uWorld+.5).rgb;
      vec3 c = mix(lin(vec3(.42,.66,.62)), mix(lin(vec3(.80,.80,.62)), lowC, .45), smoothstep(-2.,-.1,h));
      c = mix(c, lowC*vec3(.76,.74,.74), smoothstep(.0,.06,h));
      c = mix(c, lowC, smoothstep(.0,.05,h-.22-n*.14));
      c = mix(c, highC, smoothstep(.0,.06,h-.52-n*.5));
      c = mix(c, highC*vec3(.86,.90,.84), smoothstep(.0,.08,h-1.9-n*1.1)*.8);
      c *= .955 + .09*vnoise(vWp.xz*.16+3.);
      vec2 hu=vWp.xz/uWorld+.5; float e=1.5/uWorld; vec2 gd=vec2(texture2D(uHeight,hu+vec2(e,0.)).r-texture2D(uHeight,hu-vec2(e,0.)).r, texture2D(uHeight,hu+vec2(0.,e)).r-texture2D(uHeight,hu-vec2(0.,e)).r)/3.; float slope=length(gd);
      c = mix(c, lin(vec3(.60,.58,.65)*lowT.a*1.275), smoothstep(.60,.66,slope+n*.16)*smoothstep(1.,1.1,h));
      c *= 1. - .07*step(.72, vnoise(vWp.xz*vec2(.5,2.2)))*step(.0,h)*step(h,1.);
      c *= 1. - .05*iso(h,.4)*step(1.6,h);
      float track = texture2D(uWake, vWp.xz/uWorld+.5).r;
      c *= 1. - .20*smoothstep(.12,.3,track)*step(.0,h);
      diffuseColor.rgb = c;`,
    final: /* glsl */`
      vec3 land = mix(lin(vec3(.72,.83,.66)), lin(vec3(.98,.87,.56)), smoothstep(.0,.02,h-.42));
      land = mix(land, lin(vec3(.11,.17,.29)), .55*iso(h,.3)*step(.9,h));
      land = mix(land, lin(vec3(.11,.17,.29)), .85*(1.-smoothstep(.0,.05,abs(h-.02))));
      outgoingLight = mix(outgoingLight, land, uChart);`,
  })
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true
  scene.add(m)

  // Rapier wants column-major heights: rows run along z, columns along x
  const heights = new Float32Array(N * N)
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) heights[i * N + j] = grid[j * N + i]
  world.createCollider(RAPIER.ColliderDesc.heightfield(SEG, SEG, heights, { x: WORLD, y: 1, z: WORLD }).setFriction(.8))
}

export function createWater({ scene }) {
  const geo = new THREE.PlaneGeometry(1600, 1600, 8, 8); geo.rotateX(-Math.PI / 2)
  const mat = patch(new THREE.MeshLambertMaterial({ transparent: true }), {
    color: /* glsl */`
      vec2 uv = vWp.xz/uWorld+.5;
      float h = texture2D(uHeight, clamp(uv,.002,.998)).r, d = max(-h,0.);
      float n = vnoise(vWp.xz*.45+uTime*.12)*.65 + vnoise(vWp.xz*1.5-uTime*.2)*.35;
      float b = d + (n-.5)*.16;
      vec3 c = lin(vec3(.62,.88,.80));
      c = mix(c, lin(vec3(.40,.77,.73)), smoothstep(.8,.86,b));
      c = mix(c, lin(vec3(.24,.64,.66)), smoothstep(2.,2.07,b));
      c = mix(c, lin(vec3(.16,.52,.59)), smoothstep(3.4,3.48,b));
      c = mix(c, lin(vec3(.12,.44,.54)), smoothstep(5.,5.09,b));
      // rolling shore foam
      float roll = fract(d*1.15 + uTime*.16 + n*.25);
      float foam = smoothstep(.80,.86,roll)*smoothstep(1.7,.1,d)*step(.35,n);
      foam = max(foam, 1.-smoothstep(.09,.13,d+(n-.5)*.12));
      // little wave marks, the way a chart draws them
      vec2 g = vWp.xz/vec2(7.,4.2); g.x += .5*mod(floor(g.y),2.); vec2 id=floor(g), q=fract(g)-.5;
      float rr = hash(id), life = sin(uTime*.7+rr*40.);
      q.x += (rr-.5)*.4; float arc = abs(q.y+.05*cos(q.x*34.));
      float mark = (1.-smoothstep(.014,.03,arc))*step(abs(q.x),.17*life)*step(.62,rr)*step(1.1,d);
      // wake
      float w = texture2D(uWake, uv).r;
      float wn = vnoise(vWp.xz*1.3)*.6+vnoise(vWp.xz*3.1)*.4;
      float wake = smoothstep(.0,.05, w-.12-wn*.80)*step(max(abs(uv.x-.5),abs(uv.y-.5)),.498);
      c = mix(c, vec3(1.), clamp(foam*.85 + mark*.42 + wake*.88 + .22*smoothstep(.04,.45,w),0.,1.));
      diffuseColor.rgb = c;
      diffuseColor.a = mix(clamp(.42+d*.42,0.,.93), 1., max(foam,wake));`,
    final: /* glsl */`
      vec3 sea = mix(lin(vec3(.66,.85,.93)), lin(vec3(.84,.94,.97)), smoothstep(.0,.03,d-1.8));
      sea = mix(sea, lin(vec3(.985,.995,1.)), smoothstep(.0,.03,d-4.));
      vec3 inkc = lin(vec3(.11,.17,.29));
      sea = mix(sea, inkc, .28*iso(d,.2)*step(.4,d)*step(max(abs(uv.x-.5),abs(uv.y-.5)),.48));
      vec2 gr = abs(fract(vWp.xz/50.-.5)-.5)*50.; vec2 fw=fwidth(vWp.xz);
      sea = mix(sea, inkc, .16*max(1.-smoothstep(fw.x*.6,fw.x*1.4,gr.x),1.-smoothstep(fw.y*.6,fw.y*1.4,gr.y)));
      outgoingLight = mix(outgoingLight, sea, uChart);
      diffuseColor.a = mix(diffuseColor.a, 1., uChart);`,
  })
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.renderOrder = 1
  scene.add(m)
}

/** Foam and tracks: a texture over the whole world that things stamp into and that fades by itself. */
export class Wake {
  constructor(renderer) {
    this.r = renderer
    this.rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false })
    U.uWake.value = this.rt.texture
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera()
    const fadeMat = new THREE.ShaderMaterial({
      uniforms: { a: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform float a; void main(){gl_FragColor=vec4(a);}',
      blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true,
    })
    this.fade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fadeMat); this.fade.frustumCulled = false
    this.max = 160; this.data = new Float32Array(this.max * 4); this.n = 0
    const g = new THREE.InstancedBufferGeometry(); g.index = this.fade.geometry.index; g.setAttribute('position', this.fade.geometry.attributes.position)
    this.attr = new THREE.InstancedBufferAttribute(this.data, 4); this.attr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('st', this.attr)
    this.stamps = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: `attribute vec4 st; varying vec2 q; varying float k; void main(){ q=position.xy; k=st.w; gl_Position=vec4((st.xy+q*st.z)/${(WORLD / 2).toFixed(1)},0.,1.); }`,
      fragmentShader: 'varying vec2 q; varying float k; void main(){ float d=1.-smoothstep(.2,1.,length(q)); gl_FragColor=vec4(d*k); }',
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
    })); this.stamps.frustumCulled = false; this.stamps.renderOrder = 1
    this.scene.add(this.fade, this.stamps); this.acc = 0; this.first = true
  }
  stamp(x, z, size, strength) { if (this.n < this.max) this.data.set([x, z, size, strength], this.n++ * 4) }
  update(dt) {
    this.acc += dt * 105
    const s = Math.floor(this.acc); this.acc -= s
    this.fade.material.uniforms.a.value = s / 255
    this.stamps.geometry.instanceCount = this.n; this.attr.needsUpdate = true; this.stamps.visible = this.n > 0
    const auto = this.r.autoClear, sh = this.r.shadowMap.autoUpdate
    this.r.setRenderTarget(this.rt)
    if (this.first) { this.r.setClearColor(0, 0); this.r.clear(); this.first = false }
    this.r.autoClear = false; this.r.shadowMap.autoUpdate = false
    this.r.render(this.scene, this.cam)
    this.r.setRenderTarget(null); this.r.autoClear = auto; this.r.shadowMap.autoUpdate = sh
    this.n = 0
  }
}
