const MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'boost', ShiftRight: 'boost', Space: 'hop', KeyB: 'brake', ControlLeft: 'brake' }

export class Input {
  constructor(canvas) {
    this.down = {}; this.stick = null; this.touchBoost = this.touchHop = false; this.enabled = false
    this.on = {}; this.orbit = 0; this.zoom = 1; this.used = false
    addEventListener('keydown', e => {
      if (e.metaKey || e.altKey) return
      const onControl = e.target.closest?.('button,a,input') && (e.code === 'Space' || e.code === 'Enter')
      if (onControl) return
      const a = MAP[e.code]
      if (a && this.enabled) { this.down[a] = true; e.preventDefault(); if (a === 'up') this.used = true }
      if (!e.repeat) this.on[e.code]?.(e)
    })
    addEventListener('keyup', e => { const a = MAP[e.code]; if (a) this.down[a] = false })
    addEventListener('blur', () => { this.down = {} })
    // Drag to look around, wheel or pinch to zoom
    let drag = null; const pts = new Map(); let pinch = 0
    canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); drag = { x: e.clientX, id: e.pointerId }; try { canvas.setPointerCapture(e.pointerId) } catch { /* synthetic */ } })
    canvas.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return
      pts.set(e.pointerId, e)
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
        if (pinch) this.setZoom(this.zoom * pinch / d); pinch = d
      } else if (drag?.id === e.pointerId) { this.orbit = Math.max(-1.1, Math.min(1.1, this.orbit - (e.clientX - drag.x) * .005)); drag.x = e.clientX; this.dragging = true }
    })
    const end = e => { pts.delete(e.pointerId); pinch = 0; if (!pts.size) this.dragging = false }
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end)
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.setZoom(this.zoom * (1 + e.deltaY * .001)) }, { passive: false })
    this.touch()
  }
  setZoom(z) { this.zoom = Math.max(.55, Math.min(1.7, z)) }
  touch() {
    const pad = document.querySelector('#stick'), knob = pad.firstElementChild; let id = null
    const move = e => {
      const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R
      const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m }
      knob.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`
      this.stick = m > .15 ? { x, z: y, mag: Math.min(1, m) } : null; this.used = true
    }
    pad.addEventListener('pointerdown', e => { id = e.pointerId; pad.setPointerCapture(id); move(e) })
    pad.addEventListener('pointermove', e => { if (e.pointerId === id) move(e) })
    const up = () => { id = null; this.stick = null; knob.style.transform = '' }
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up)
    for (const [sel, key] of [['#tBoost', 'touchBoost'], ['#tHop', 'touchHop']]) {
      const b = document.querySelector(sel)
      b.addEventListener('pointerdown', () => { this[key] = true })
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { this[key] = false })
    }
  }
  read() {
    if (!this.enabled) return { throttle: 0, steer: 0, boost: false, hop: false, brake: false, heading: null }
    const d = this.down, o = { throttle: (d.up ? 1 : 0) - (d.down ? 1 : 0), steer: (d.left ? 1 : 0) - (d.right ? 1 : 0), boost: d.boost || this.touchBoost, hop: d.hop || this.touchHop, brake: d.brake, heading: this.stick }
    const gp = navigator.getGamepads?.().find?.(Boolean)
    if (gp) {
      const m = Math.hypot(gp.axes[0], gp.axes[1])
      if (m > .2) { o.heading = { x: gp.axes[0], z: gp.axes[1], mag: Math.min(1, m) }; this.used = true }
      o.boost ||= gp.buttons[7]?.pressed; o.hop ||= gp.buttons[0]?.pressed; o.brake ||= gp.buttons[6]?.pressed
      const act = gp.buttons[2]?.pressed; if (act && !this.gpAct) this.on.Enter?.(); this.gpAct = act
    }
    if (o.heading && this.orbit) { const { x, z, mag } = o.heading, c = Math.cos(this.orbit), s = Math.sin(this.orbit); o.heading = { x: x * c + z * s, z: z * c - x * s, mag } }
    return o
  }
}
