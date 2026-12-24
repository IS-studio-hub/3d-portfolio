import { store, clamp } from './shared.js'

export const ACTIONS = [
  ['up', 'Drive forward', ['KeyW', 'ArrowUp']], ['down', 'Reverse', ['KeyS', 'ArrowDown']], ['left', 'Steer left', ['KeyA', 'ArrowLeft']], ['right', 'Steer right', ['KeyD', 'ArrowRight']],
  ['boost', 'Boost', ['ShiftLeft', 'ShiftRight']], ['hop', 'Hop', ['Space', null]], ['brake', 'Brake', ['KeyB', 'ControlLeft']], ['act', 'Pick up, open, use', ['KeyE', 'Enter']],
  ['horn', 'Horn', ['KeyH', null]], ['map', 'Map', ['KeyM', null]], ['reset', 'Put the boat upright', ['KeyR', null]], ['menu', 'Menu', ['KeyP', null]],
]
const DEF = { master: 70, music: 45, sfx: 70, ambient: 70, camera: 50, pad: 50, rumble: true }

/** Player settings. Every change is saved and announced at once. */
class Settings {
  constructor() {
    const s = store.get('settings', {}) || {}; this.v = { ...DEF }; this.listeners = []
    for (const k in DEF) if (typeof s[k] === typeof DEF[k]) this.v[k] = typeof DEF[k] === 'number' ? clamp(s[k], 0, 100) : s[k]
    this.keys = {}; for (const [a, , d] of ACTIONS) { const k = s.keys?.[a]; this.keys[a] = Array.isArray(k) && k.length === 2 ? [...k] : [...d] }
  }
  get(k) { return this.v[k] }
  set(k, v) { this.v[k] = v; this.changed(k) }
  on(f) { this.listeners.push(f) }
  changed(k) { store.set('settings', { ...this.v, keys: this.keys }); this.listeners.forEach(f => f(k)) }
  action(code) { for (const a in this.keys) if (this.keys[a].includes(code)) return a }
  /** Gives a key to an action. If another action had it, that action loses it; its name is returned. */
  bind(action, slot, code) {
    let from = null
    for (const a in this.keys) this.keys[a] = this.keys[a].map((c, i) => c === code && !(a === action && i === slot) ? (a !== action && (from = a), null) : c)
    this.keys[action][slot] = code; this.changed('keys'); return from && ACTIONS.find(a => a[0] === from)[1]
  }
  resetKeys() { for (const [a, , d] of ACTIONS) this.keys[a] = [...d]; this.changed('keys') }
}
export const settings = new Settings()

const NAMES = { Space: 'Space', Enter: 'Enter', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', Tab: 'Tab', Backspace: 'Backspace', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: '\'', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', Backslash: '\\' }
export const keyName = c => !c ? 'Not set' : NAMES[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ')
/** The key to show for an action in prompts. */
export const keyFor = a => keyName(settings.keys[a].find(Boolean))

// Controller buttons by standard number, named the way each maker prints them
export const PAD = { act: 2, hop: 0, boost: 7, brake: 6, horn: 3, reset: 4, map: 8, menu: 9 }
const LABELS = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu'], playstation: ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options'], switch: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+'] }
export const padKind = id => /054c|playstation|dualshock|dualsense|wireless controller/i.test(id) ? 'playstation' : /057e|nintendo|switch|joy-con/i.test(id) ? 'switch' : 'xbox'
export const padName = (kind, n) => (LABELS[kind] || LABELS.xbox)[n]
