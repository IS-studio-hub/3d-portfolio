import { clamp, store } from './shared.js'

const VOLUME = .3 // overall loudness, 0 to 1

/** All sound is synthesised here, so there are no audio files to load. Everything is kept low and soft-edged. */
export class Sound {
  constructor() { this.on = store.get('sound', true); this.last = 0 }
  start(ctx) {
    if (this.ctx) return
    const AC = window.AudioContext || window.webkitAudioContext; if (!ctx && !AC) return
    const c = this.ctx = ctx || new AC()
    this.out = c.createGain(); this.out.gain.value = this.on ? VOLUME : 0
    // a gentle top-end cut on everything, then a limiter so nothing can jump out
    const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2400; soft.Q.value = .5
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -20; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .2
    this.out.connect(soft).connect(lim).connect(c.destination)

    // Deep noise whose end is blended into its start, so the loop has no seam
    const len = c.sampleRate * 6, fade = c.sampleRate, raw = new Float32Array(len + fade)
    let b = 0; for (let i = 0; i < raw.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .015; raw[i] = b * 6 }
    const buf = this.noise = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) { const t = i / fade; d[i] = t < 1 ? raw[i] * Math.sqrt(t) + raw[len + i] * Math.sqrt(1 - t) : raw[i] }
    const loop = () => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 5); return s }

    // Engine: one solid note, a root with its fifth and octave tucked underneath
    this.eg = c.createGain(); this.eg.gain.value = 0
    this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 260; this.ef.Q.value = .4
    this.notes = [[1, 'triangle', .6], [1.5, 'sine', .22], [2, 'sine', .3]].map(([k, type, g]) => {
      const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.value = 70 * k; a.gain.value = g; o.connect(a).connect(this.ef); o.start(); return [o, k]
    })
    this.ef.connect(this.eg).connect(this.out)
    // Air under the skirt: a low rush, not a hiss
    this.ag = c.createGain(); this.ag.gain.value = 0; this.af = c.createBiquadFilter(); this.af.type = 'lowpass'; this.af.frequency.value = 260; this.af.Q.value = .3
    loop().connect(this.af).connect(this.ag).connect(this.out)
    // Sea: barely there, steady
    const sf = c.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 340
    const sg = c.createGain(); sg.gain.value = .035
    loop().connect(sf).connect(sg).connect(this.out)
  }
  toggle() { this.on = !this.on; store.set('sound', this.on); this.start(); this.ctx?.resume(); this.out?.gain.setTargetAtTime(this.on ? VOLUME : 0, this.ctx.currentTime, .08); return this.on }
  engine(speed, throttle, boost, quiet) {
    if (!this.ctx) return
    // slow glides, small range: the note leans rather than revs
    const t = this.ctx.currentTime, s = clamp(speed / 30, 0, 1.2), p = Math.abs(throttle), set = (a, v) => a.setTargetAtTime(v, t, .35)
    const f = 70 + p * 6 + s * 16 + (boost ? 6 : 0)
    for (const [o, k] of this.notes) set(o.frequency, f * k)
    set(this.ef.frequency, 240 + p * 60 + s * 120); set(this.eg.gain, quiet ? 0 : .075 + p * .03 + s * .02)
    set(this.af.frequency, 240 + s * 320); set(this.ag.gain, quiet ? 0 : .03 + p * .02 + s * .06)
  }
  tone(freq, dur, { type = 'sine', gain = .1, at = 0, to = freq, cut = 1800, attack = .02 } = {}) {
    if (!this.ctx) return
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter()
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); f.frequency.value = cut
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0005, t + dur)
    o.connect(f).connect(g).connect(this.out); o.start(t); o.stop(t + dur + .05)
  }
  puff(dur, freq, gain) {
    if (!this.ctx) return
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = .4
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .03); g.gain.exponentialRampToValueAtTime(.0005, t + dur)
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 5, dur + .1)
  }
  /** A short padded thud. Small knocks are ignored and quick repeats are merged. */
  hit(power) {
    const now = performance.now(); if (power < .08 || now - this.last < 140) return; this.last = now
    const g = clamp(power, .1, .7); this.tone(112 + Math.random() * 14, .2, { gain: g * .24, to: 62, attack: .006, cut: 500 }); this.puff(.12, 420, g * .12)
  }
  horn() { for (const [f, g] of [[147, .1], [220, .06]]) this.tone(f, .8, { type: 'triangle', gain: g, cut: 700, attack: .06 }) }
  hop() { this.puff(.32, 480, .16) }
  splash(p) { this.puff(.45, 700, clamp(p, .04, .22)) }
  chime() { [392, 523, 659].forEach((f, i) => this.tone(f, .8, { at: i * .11, gain: .06 })) }
  gate(i) { this.tone(294 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19][i % 9] / 12), .45, { gain: .08 }) }
}
