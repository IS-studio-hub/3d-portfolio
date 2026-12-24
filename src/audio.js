import { clamp, store } from './shared.js'

/** All sound is synthesised here, so there are no audio files to load. */
export class Sound {
  constructor() { this.on = store.get('sound', true); this.last = 0 }
  start() {
    if (this.ctx) return
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return
    const c = this.ctx = new AC()
    this.out = c.createGain(); this.out.gain.value = this.on ? .7 : 0
    const comp = c.createDynamicsCompressor(); this.out.connect(comp).connect(c.destination)
    const len = c.sampleRate * 3, buf = this.noise = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0)
    let b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = b * .97 + w * .03; d[i] = w * .35 + b * 3 }
    const loop = () => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 2); return s }
    // fan: a low motor note plus air
    this.eg = c.createGain(); this.eg.gain.value = 0; this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 300
    this.o1 = c.createOscillator(); this.o1.type = 'sawtooth'; this.o2 = c.createOscillator(); this.o2.type = 'triangle'
    this.o1.connect(this.ef); this.o2.connect(this.ef); this.ef.connect(this.eg).connect(this.out); this.o1.start(); this.o2.start()
    this.ag = c.createGain(); this.ag.gain.value = 0; this.af = c.createBiquadFilter(); this.af.type = 'bandpass'; this.af.Q.value = .6
    loop().connect(this.af).connect(this.ag).connect(this.out)
    // sea: slow swell
    const sf = c.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 520
    const sg = c.createGain(); sg.gain.value = .05; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .13; lg.gain.value = .03; lfo.connect(lg).connect(sg.gain); lfo.start()
    loop().connect(sf).connect(sg).connect(this.out)
  }
  toggle() { this.on = !this.on; store.set('sound', this.on); this.start(); this.ctx?.resume(); this.out?.gain.setTargetAtTime(this.on ? .7 : 0, this.ctx.currentTime, .05); return this.on }
  engine(speed, throttle, boost, quiet) {
    if (!this.ctx) return
    const t = this.ctx.currentTime, s = clamp(speed / 30, 0, 1.3), p = Math.abs(throttle), set = (a, v) => a.setTargetAtTime(v, t, .12)
    const f = 42 + p * 26 + s * 38 + (boost ? 20 : 0)
    set(this.o1.frequency, f); set(this.o2.frequency, f * 2.01); set(this.ef.frequency, 220 + p * 380 + s * 500)
    set(this.eg.gain, quiet ? 0 : .035 + p * .035); set(this.af.frequency, 500 + s * 1500); set(this.ag.gain, quiet ? 0 : .03 + p * .05 + s * .1)
  }
  tone(freq, dur, { type = 'sine', gain = .15, at = 0, to = freq, cut = 4000 } = {}) {
    if (!this.ctx) return
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter()
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); f.frequency.value = cut
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + dur)
    o.connect(f).connect(g).connect(this.out); o.start(t); o.stop(t + dur + .05)
  }
  puff(dur, freq, gain) {
    if (!this.ctx) return
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur)
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 2, dur + .1)
  }
  hit(power) {
    const now = performance.now(); if (now - this.last < 60) return; this.last = now
    const g = clamp(power, .05, 1); this.tone(150 + Math.random() * 60, .16, { gain: g * .3, to: 60, type: 'triangle' }); this.puff(.12, 900, g * .25)
  }
  horn() { for (const f of [233, 294]) this.tone(f, .75, { type: 'sawtooth', gain: .09, cut: 1100, to: f * .985 }) }
  hop() { this.puff(.35, 700, .3) }
  splash(p) { this.puff(.5, 1300, clamp(p, .05, .5)) }
  chime() { [659, 880, 1175].forEach((f, i) => this.tone(f, .7, { at: i * .09, gain: .1 })) }
  gate(i) { this.tone(440 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19][i % 9] / 12), .4, { type: 'triangle', gain: .16 }) }
}
