import { settings, PAD, padKind } from './settings.js'

const HELD = ['up', 'down', 'left', 'right', 'boost', 'hop', 'brake'] // the rest fire once per press
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export class Input {
  constructor(canvas) {
    this.down = {}; this.stick = null; this.touchBoost = this.touchHop = false; this.enabled = false
    this.on = {}; this.orbit = 0; this.zoom = 1; this.used = false; this.capture = null
    this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; this.kind = 'xbox'; this.prev = []; this.rep = {}
    addEventListener('keydown', e => {
      if (this.capture) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.capture(e.code); return }
      if (e.metaKey || e.altKey) return
      this.use('keys')
      if (e.target.closest?.('button,a,input') && (e.code === 'Space' || e.code === 'Enter')) return
      const a = settings.action(e.code); if (!a) return
      if (HELD.includes(a)) { if (this.enabled) { this.down[a] = true; e.preventDefault(); if (a === 'up') this.used = true } } else if (!e.repeat) this.on[a]?.(e)
    }, true)
    addEventListener('keyup', e => { const a = settings.action(e.code); if (a) this.down[a] = false })
    addEventListener('blur', () => { this.down = {} })
    addEventListener('pointerdown', e => this.use(e.pointerType === 'touch' ? 'touch' : 'keys'), true)
    addEventListener('gamepadconnected', e => { this.kind = padKind(e.gamepad.id); this.use('pad', true) })
    addEventListener('gamepaddisconnected', () => this.use('keys', true))
    // Drag to look around, wheel or pinch to zoom
    let drag = null; const pts = new Map(); let pinch = 0; const sens = () => .3 + settings.get('camera') / 50 * .7
    canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); drag = { x: e.clientX, id: e.pointerId }; try { canvas.setPointerCapture(e.pointerId) } catch { /* synthetic */ } })
    canvas.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return
      pts.set(e.pointerId, e)
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
        if (pinch) this.setZoom(this.zoom * pinch / d); pinch = d
      } else if (drag?.id === e.pointerId) { this.look(-(e.clientX - drag.x) * .005 * sens()); drag.x = e.clientX; this.dragging = true }
    })
    const end = e => { pts.delete(e.pointerId); pinch = 0; if (!pts.size) this.dragging = false }
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end)
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.setZoom(this.zoom * (1 + e.deltaY * .001 * sens())) }, { passive: false })
    this.touch()
  }
  /** Notes which device is in use so the prompts can match it. */
  use(d, force) { if (d === this.device && !force) return; this.device = d; this.onDevice?.(d, this.kind) }
  look(d) { this.orbit = clamp(this.orbit + d, -1.1, 1.1) }
  setZoom(z) { this.zoom = clamp(z, .55, 1.7) }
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
  get pad() { return [...(navigator.getGamepads?.() || [])].find(Boolean) || null }
  /** Shakes the controller, or the phone, if the player has vibration on. */
  rumble(power = .5, ms = 140) {
    if (!settings.get('rumble')) return
    if (this.device === 'pad') this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(power, 0, 1), weakMagnitude: clamp(power * .7, 0, 1) })?.catch?.(() => {})
    else if (this.device === 'touch') navigator.vibrate?.(Math.round(ms * .4))
  }
  /** Reads the controller once a frame. While driving it steers; everywhere else it moves the focus. */
  poll(dt) {
    const gp = this.pad; this.gp = null; if (!gp) return
    const b = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > .4)), hit = i => b(i) && !this.prev[i], ax = i => Math.abs(gp.axes[i] || 0) > .18 ? gp.axes[i] : 0
    if (gp.buttons.some((_, i) => hit(i)) || [0, 1, 2, 3].some(ax)) { this.kind = padKind(gp.id); this.use('pad') }
    const s = settings.get('pad') / 50
    if (this.enabled) {
      const m = Math.hypot(ax(0), ax(1)), o = this.gp = { boost: b(PAD.boost), hop: b(PAD.hop) && !this.padWait, brake: b(PAD.brake), heading: null }
      if (m) { o.heading = { x: gp.axes[0], z: gp.axes[1], mag: Math.min(1, m), gain: .5 + s * .5 }; this.used = true }
      if (ax(2)) { this.look(-ax(2) * dt * 1.7 * (.3 + s * .7)); this.dragging = true; this.padLook = true } else if (this.padLook) { this.dragging = false; this.padLook = false }
      if (ax(3)) this.setZoom(this.zoom * (1 + ax(3) * dt * (.3 + s * .7)))
      for (const a of ['act', 'horn', 'reset', 'map', 'menu']) if (hit(PAD[a])) this.on[a]?.()
    } else {
      const dir = { up: b(12) || gp.axes[1] < -.55, down: b(13) || gp.axes[1] > .55, left: b(14) || gp.axes[0] < -.55, right: b(15) || gp.axes[0] > .55 }
      for (const d in dir) { if (!dir[d]) { this.rep[d] = 0; continue } const was = this.rep[d] || 0; this.rep[d] = was + dt; if (!was || (was > .38 && Math.floor(was / .09) !== Math.floor(this.rep[d] / .09))) this.onNav?.(d) }
      if (hit(0)) { this.padWait = true; this.onNav?.('ok') } if (hit(1)) this.onNav?.('back'); if (hit(4)) this.onNav?.('prev'); if (hit(5)) this.onNav?.('next')
      if (hit(PAD.menu)) this.on.menu?.(); if (hit(PAD.map)) this.on.map?.(); if (ax(3)) this.onNav?.('scroll', ax(3) * dt * 1100)
    }
    if (!b(0)) this.padWait = false // the press that closed a menu should not also hop
    this.prev = gp.buttons.map((_, i) => b(i))
  }
  read() {
    if (!this.enabled) return { throttle: 0, steer: 0, boost: false, hop: false, brake: false, heading: null }
    const d = this.down, g = this.gp, o = { throttle: (d.up ? 1 : 0) - (d.down ? 1 : 0), steer: (d.left ? 1 : 0) - (d.right ? 1 : 0), boost: d.boost || this.touchBoost || g?.boost, hop: d.hop || this.touchHop || g?.hop, brake: d.brake || g?.brake, heading: this.stick || g?.heading || null }
    if (o.heading && this.orbit) { const { x, z, mag, gain } = o.heading, c = Math.cos(this.orbit), s = Math.sin(this.orbit); o.heading = { x: x * c + z * s, z: z * c - x * s, mag, gain } }
    return o
  }
}

/** Moves keyboard or controller focus to the nearest control in a direction. */
export function moveFocus(root, dir) {
  const all = [...root.querySelectorAll('button,a[href],input,[tabindex="0"]')].filter(n => !n.disabled && n.tabIndex >= 0 && n.offsetParent !== null && n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden'), cur = document.activeElement
  if (!all.length) return
  if (!root.contains(cur) || cur === root || !all.includes(cur)) return all[0].focus()
  const r = cur.getBoundingClientRect(), horiz = dir === 'left' || dir === 'right', sign = dir === 'right' || dir === 'down' ? 1 : -1; let best = null, bs = 1e9
  for (const n of all) {
    if (n === cur) continue; const q = n.getBoundingClientRect()
    const along = horiz ? (sign > 0 ? q.left - r.right : r.left - q.right) : (sign > 0 ? q.top - r.bottom : r.top - q.bottom); if (along < -6) continue
    const off = horiz ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right), mid = horiz ? Math.abs(q.top + q.height / 2 - r.top - r.height / 2) : Math.abs(q.left + q.width / 2 - r.left - r.width / 2)
    const s = along + off * (horiz ? 3 : .2) + mid * .05; if (s < bs) { bs = s; best = n }
  }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
}
export function pressFocused(root) { const a = document.activeElement; if (root.contains(a) && a !== root) a.click(); else moveFocus(root, 'down') }
export function nudge(n, dir) { if (n?.type !== 'range' || (dir !== 'left' && dir !== 'right')) return false; n.value = +n.value + (dir === 'right' ? 5 : -5); n.dispatchEvent(new Event('input', { bubbles: true })); return true }
