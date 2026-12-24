import * as THREE from 'three'
import { WORLD, U, patch, smooth, lerp, clamp } from './shared.js'

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z); let fx = x - xi, fz = z - zi
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz)
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), fx), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), fx), fz)
}
const fbm = (x, z) => noise(x, z) * .6 + noise(x * 2.1 + 7, z * 2.1) * .28 + noise(x * 4.3, z * 4.3 + 3) * .12

// x, z, radius, plateau height, how much of the radius is flat, extra peak, stretch along x
const ISLANDS = [
  [0, 4, 31, .85, .62, 0, 1.12],        // home
  [-84, -10, 25, .9, .5, 0, 1.05],      // lighthouse shore
  [-83, -13, 13, 1.9, .5, 2.2, 1],      // lighthouse rock
  [82, 6, 33, .75, .7, 0, 1.05],        // sandbar playground
  [6, 90, 20, .85, .55, 0, 1.3],        // signal mast
  [-66, -104, 24, 2.6, .3, 8, 1.4],     // north hills
  [70, -108, 26, 2.4, .3, 9, 1.2],
  [0, -114, 17, 1.4, .3, 4, 1.7],
  [-104, 62, 22, 2.2, .3, 7, .9],
  [-58, 86, 11, 1.2, .3, 1.5, 1.2],
  [106, 74, 24, 2.2, .3, 7, .9],
  [52, 66, 8, .7, .3, .6, 1.4],
  [-34, -30, 7, .6, .3, .5, 1.5],
  [38, -26, 8, .6, .3, .5, 1.2],
  [118, -52, 13, 1.4, .3, 3, 1],
  [-122, -66, 12, 1.4, .3, 3, 1],
  [-40, 34, 6, .5, .3, .2, 1.6],
]

export function rawHeight(x, z) {
  let h = -4.9 + (fbm(x * .022 + 40, z * .022) - .5) * 4.4
  const wob = (fbm(x * .055 + 11, z * .055 + 5) - .5) * .55
  for (const [ix, iz, r, top, flat, peak, sx] of ISLANDS) {
    const d = Math.hypot((x - ix) / sx, z - iz) / r + wob
    if (d > 1.7) continue
    const t = 1 - smooth(flat, 1.65, d)
    let target = top + peak * Math.pow(clamp(1 - d / .95, 0, 1), 1.4)
    target += (fbm(x * .16, z * .16) - .5) * (peak ? .9 : .22)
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

  const geo = new THREE.PlaneGeometry(WORLD, WORLD, SEG, SEG); geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, grid[i])
  geo.computeVertexNormals()
  const mat = patch(new THREE.MeshLambertMaterial(), {
    color: /* glsl */`
      float h = texture2D(uHeight, vWp.xz/uWorld+.5).r;
      float n = vnoise(vWp.xz*.35)*.7 + vnoise(vWp.xz*1.7)*.3;
      vec3 c = mix(lin(vec3(.42,.66,.62)), lin(vec3(.80,.80,.62)), smoothstep(-2.,-.1,h));
      c = mix(c, lin(vec3(.86,.77,.60)), smoothstep(.0,.06,h));
      c = mix(c, lin(vec3(.97,.89,.72)), smoothstep(.0,.05,h-.22-n*.14));
      c = mix(c, lin(vec3(.70,.78,.47)), smoothstep(.0,.06,h-.98-n*.5));
      c = mix(c, lin(vec3(.52,.68,.44)), smoothstep(.0,.08,h-2.2-n*1.1));
      vec2 hu=vWp.xz/uWorld+.5; float e=1.5/uWorld; vec2 gd=vec2(texture2D(uHeight,hu+vec2(e,0.)).r-texture2D(uHeight,hu-vec2(e,0.)).r, texture2D(uHeight,hu+vec2(0.,e)).r-texture2D(uHeight,hu-vec2(0.,e)).r)/3.; float slope=length(gd);
      c = mix(c, lin(vec3(.60,.58,.65)), smoothstep(.60,.66,slope+n*.16)*smoothstep(1.,1.1,h));
      c *= 1. - .10*step(.72, vnoise(vWp.xz*vec2(.5,2.2)))*step(.0,h)*step(h,1.);
      c *= 1. - .10*iso(h,.4)*step(1.4,h);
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
