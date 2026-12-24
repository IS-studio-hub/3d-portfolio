import { CHALLENGES, TOTAL } from './rewards.js'
import { settings, ACTIONS, keyName, PAD, padName } from './settings.js'
import { placeName } from './terrain.js'
import { TODO } from './activities.js'
import { moveFocus, nudge } from './input.js'
import { el, $ } from './ui.js'

const TABS = [['settings', 'Settings'], ['controls', 'Controls'], ['rewards', 'Rewards'], ['progress', 'Progress']]
const PANE = { settings: 'sounds', controls: 'buttons', rewards: 'gallery', progress: 'found' } // the method that draws each section
const day = iso => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
const left = n => n === 1 ? '1 more to find' : `${n} more to find`

/** The game menu: settings, controls, the rewards gallery and everything found so far. */
export class Menu {
  constructor({ progress, previews, input, sound, todo, boat, onText }) {
    Object.assign(this, { progress, previews, input, sound, todo, boat, onText }); this.tab = 'settings'; this.view = null
    this.root = $('#menu'); this.body = el('div', { class: 'pane', id: 'menuPane', role: 'tabpanel', tabindex: '-1' })
    this.tabs = TABS.map(([id, name]) => el('button', { role: 'tab', 'aria-controls': 'menuPane', onclick: () => this.go(id, true) }, name))
    this.root.append(el('header', {}, el('div', { role: 'tablist', 'aria-label': 'Menu sections', class: 'tabs' }, ...this.tabs), el('button', { class: 'close', onclick: () => this.close() }, 'Back to the game')), this.body)
    this.root.addEventListener('keydown', e => { const d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (!d || e.target.type === 'range' && (d === 'left' || d === 'right')) return; e.preventDefault(); this.nav(d) })
  }
  get open() { return !this.root.hidden }
  show(tab = this.tab, id) {
    this.root.hidden = false; this.go(tab); this.tabs[TABS.findIndex(t => t[0] === this.tab)].focus({ preventScroll: true }); this.onOpen?.()
    if (id) { const n = $(`#plate-${id}`); n?.scrollIntoView({ block: 'start' }); n?.focus({ preventScroll: true }) }
  }
  close() { this.stopCapture(); this.root.hidden = true; document.activeElement?.blur(); this.onClose?.() }
  go(tab, keep) {
    this.stopCapture(); this.tab = tab; this.tabs.forEach((b, i) => { const on = TABS[i][0] === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1 })
    this.body.replaceChildren(...this[PANE[tab]]()); if (!keep) this.body.scrollTop = 0; else this.body.scrollTo(0, 0)
  }
  refresh() { if (this.open) { const y = this.body.scrollTop; this.body.replaceChildren(...this[PANE[this.tab]]()); this.body.scrollTop = y } }
  /** Controller and arrow-key movement. */
  nav(d, n) {
    if (d === 'scroll') { this.body.scrollTop += n; return }
    if (d === 'prev' || d === 'next') { const i = TABS.findIndex(t => t[0] === this.tab), j = (i + (d === 'next' ? 1 : 3)) % 4; this.go(TABS[j][0]); this.tabs[j].focus({ preventScroll: true }); return }
    if (nudge(document.activeElement, d)) return
    const t = this.tabs.indexOf(document.activeElement); if (t >= 0 && (d === 'left' || d === 'right')) { const j = t + (d === 'right' ? 1 : -1); if (this.tabs[j]) { this.go(TABS[j][0]); this.tabs[j].focus(); return } }
    moveFocus(this.root, d)
  }
  back() { if (this.input.capture) this.stopCapture(); else this.close() }

  slider(k, name, note) {
    const out = el('output', {}, settings.get(k) + '%'), i = el('input', { type: 'range', min: 0, max: 100, step: 1, id: 's-' + k, 'aria-describedby': note ? 'n-' + k : '' }); i.value = settings.get(k); i.style.setProperty('--v', i.value + '%')
    i.oninput = () => { settings.set(k, +i.value); out.textContent = i.value + '%'; i.style.setProperty('--v', i.value + '%') }
    if (k === 'sfx' || k === 'master') i.onchange = () => this.sound.chime()
    return el('div', { class: 'field' }, el('label', { for: 's-' + k }, name), i, out, note && el('p', { id: 'n-' + k }, note))
  }
  sounds() {
    return [el('section', { class: 'narrow' }, el('h2', {}, 'Sound'), this.slider('master', 'Master volume'), this.slider('music', 'Music'), this.slider('sfx', 'Sound effects', 'The engine, knocks, splashes and pick-ups.'), this.slider('ambient', 'Ambient sound', 'The sea in the background.'),
      !this.sound.on && el('p', { class: 'note' }, 'Sound is switched off. ', el('button', { class: 'plain', onclick: () => { this.onSound?.(); this.refresh() } }, 'Turn sound on')),
      el('p', { class: 'note' }, 'Changes apply straight away and are saved on this device.'), el('h2', {}, 'Prefer to read?'), el('button', { class: 'line', onclick: () => { this.close(); this.onText() } }, 'Open the text version'))]
  }
  buttons() {
    const view = this.view || this.input.device, kind = this.input.kind, pad = this.input.pad
    const names = [['keys', 'Keyboard and mouse'], ['pad', 'Controller'], ['touch', 'Touch']]
    const pick = el('div', { class: 'seg', role: 'group', 'aria-label': 'Show controls for' }, ...names.map(([id, n]) => el('button', { 'aria-pressed': view === id, onclick: () => { this.view = id; this.refresh(); this.root.querySelector('.seg [aria-pressed=true]')?.focus() } }, n)))
    const row = (a, ...b) => el('div', {}, el('dt', {}, a), el('dd', {}, ...b)), k = t => el('kbd', {}, t)
    let list
    if (view === 'keys') list = [el('dl', { class: 'binds' }, ...ACTIONS.map(([a, name]) => row(name, ...[0, 1].map(s => this.bindButton(a, name, s)))), row('Look around', k('Drag')), row('Zoom', k('Mouse wheel')), row('Back, or open the menu', k('Esc'))),
      el('p', { class: 'note', id: 'bindNote', role: 'status' }, 'Select a key to change it.'), el('button', { class: 'line', onclick: () => { settings.resetKeys(); this.refresh(); $('#bindNote').textContent = 'All keys are back to how they started.' } }, 'Reset all keys')]
    else if (view === 'pad') { const b = n => k(padName(kind, n)); list = [el('p', { class: 'note' }, pad ? `Connected: ${pad.id.replace(/\s*\(.*$/, '') || 'controller'}.` : 'No controller found. Connect one and press any button on it.'),
      el('dl', { class: 'binds' }, row('Drive', k('Left stick')), row('Look around and zoom', k('Right stick')), row('Boost', b(PAD.boost)), row('Brake', b(PAD.brake)), row('Hop', b(PAD.hop)), row('Pick up, open, use', b(PAD.act)), row('Horn', b(PAD.horn)), row('Put the boat upright', b(PAD.reset)), row('Map', b(PAD.map)), row('Menu', b(PAD.menu)),
        row('Move around menus', k('D-pad'), k('Left stick')), row('Select', b(0)), row('Back', b(1)), row('Previous or next section', b(4), b(5)))] }
    else list = [el('dl', { class: 'binds' }, row('Drive', k('Stick, bottom left')), row('Look around', k('Drag')), row('Zoom', k('Pinch')), row('Hop and boost', k('Buttons, bottom right')), row('Pick up, open, use', k('Tap the prompt')))]
    const rumble = el('button', { class: 'switch', role: 'switch', 'aria-checked': settings.get('rumble'), onclick: () => { settings.set('rumble', !settings.get('rumble')); rumble.setAttribute('aria-checked', settings.get('rumble')); rumble.textContent = settings.get('rumble') ? 'On' : 'Off'; this.input.rumble(.7, 220) } }, settings.get('rumble') ? 'On' : 'Off')
    return [el('section', { class: 'narrow' }, el('h2', {}, 'Buttons'), pick, ...list, el('h2', {}, 'Feel'), this.slider('camera', 'Camera sensitivity', 'How far dragging and the mouse wheel move the view.'), this.slider('pad', 'Controller sensitivity', 'How sharply the sticks steer and look.'), el('div', { class: 'field' }, el('span', { class: 'label' }, 'Vibration'), rumble))]
  }
  bindButton(a, name, s) {
    const code = settings.keys[a][s], b = el('button', { class: 'key', 'aria-label': `${name}: ${keyName(code)}. Change` }, code ? keyName(code) : 'Add'); if (!code) b.classList.add('none')
    b.onclick = () => { this.stopCapture(); b.textContent = 'Press a key'; b.classList.add('wait'); $('#bindNote').textContent = `Press the new key for “${name}”, or Esc to cancel.`; this.wait = b
      this.input.capture = c => { this.stopCapture(); let msg = 'Nothing changed.'; if (c !== 'Escape') { const lost = settings.bind(a, s, c); msg = `“${name}” is now ${keyName(c)}.${lost ? ` “${lost}” no longer uses it.` : ''}` } this.refresh(); $('#bindNote').textContent = msg; this.root.querySelectorAll('.key')[ACTIONS.findIndex(x => x[0] === a) * 2 + s]?.focus({ preventScroll: true }) } }
    return b
  }
  stopCapture() { if (this.input.capture) { this.input.capture = null; if (this.wait?.isConnected) this.refresh() } }

  pic(what, opts, alt) { const i = el('img', { alt }); this.previews.into(i, what, opts); return i }
  gauge(c) { const n = this.progress.count(c), t = c.items.length, g = el('div', { class: 'gauge', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': t, 'aria-valuenow': n, 'aria-label': `${c.title} found` }); for (let i = 0; i < t; i++) g.append(el('i', { class: i < n ? 'on' : '' })); return g }
  gallery() {
    const p = this.progress, earned = p.earned, n = earned.length
    // each boat picture shows the stage it reached: every upgrade fitted up to and including that one
    const byDate = [...earned].sort((a, b) => p.done[a] < p.done[b] ? -1 : 1), stage = id => { const ids = p.has(id) ? byDate.slice(0, byDate.indexOf(id) + 1) : [...earned, id]; return CHALLENGES.map(c => c.id).filter(x => ids.includes(x)) }
    const hero = el('article', { class: 'hero', tabindex: 0 }, this.pic(['boat', earned], { bg: '#bfe3e6', w: 900, h: 420 }, 'Your boat as it looks now'), el('div', {}, el('h2', {}, 'Your boat'), el('p', {}, n ? `${n} of 5 upgrades fitted. Everything you earn stays on.` : 'Finish a challenge to fit its first upgrade. Each one adds to the last.'), el('ul', { class: 'fitted' }, ...CHALLENGES.map(c => el('li', { class: p.has(c.id) ? 'on' : '' }, c.boat.name)))))
    return [hero, ...CHALLENGES.map(c => {
      const has = p.has(c.id), k = p.count(c), t = c.items.length, set = stage(c.id)
      return el('article', { class: 'plate' + (has ? ' has' : ''), id: 'plate-' + c.id, tabindex: 0, style: `--tone:${c.tone}` },
        el('div', { class: 'what' }, this.pic(['item', c.items[0]], { bg: c.tone, w: 300, h: 300 }, ''), el('div', {}, el('h2', {}, c.title), el('p', {}, `${k} of ${t} found`), this.gauge(c), el('p', { class: 'state' }, has ? `Unlocked ${day(p.done[c.id])}` : `Locked. ${left(t - k)[0].toUpperCase() + left(t - k).slice(1)}.`))),
        el('figure', {}, this.pic(['building', c.id], { locked: !has, bg: has ? c.tone : '#e8f3f8', w: 720, h: 480 }, has ? c.building.name : `Outline of ${c.building.name}, not built yet`), el('figcaption', {}, el('h3', {}, c.building.name), el('p', {}, `${has ? 'Stands' : 'Will stand'} on ${c.building.island === 'Home bay' ? 'the beach at Home bay' : c.building.island === 'Fishing village' ? 'the edge of the Fishing village' : c.building.island}. ${c.building.text}`))),
        el('figure', {}, this.pic(['boat', set], { locked: !has, bg: has ? '#bfe3e6' : '#e8f3f8', w: 720, h: 480 }, has ? `Your boat with ${c.boat.name}` : `Outline of the boat with ${c.boat.name}`), el('figcaption', {}, el('h3', {}, `Boat: ${c.boat.name}`), el('p', {}, c.boat.text))))
    })]
  }
  found() {
  const p = this.progress, n = p.total, d = this.todo.done
  return [el('p', { class: 'sum' }, `${n} of ${TOTAL} found, ${TOTAL - n} still hidden. ${p.earned.length} of 5 challenges complete.`), ...CHALLENGES.map(c => {
    const k = p.count(c), t = c.items.length
    return el('section', { class: 'set', style: `--tone:${c.tone}` }, el('h2', {}, c.title), el('p', { class: 'count' }, k === t ? `All ${t} found` : `${k} of ${t} found, ${left(t - k)}`), el('ul', { class: 'finds' }, ...c.items.map(i => { const on = p.got.has(i.id), w = placeName(i.x, i.z)
      return el('li', { class: on ? 'on' : '', tabindex: 0 }, this.pic(['item', on ? i : c.items[c.id === 'bottles' || c.id === 'stars' ? 0 : 3]], { locked: !on, bg: on ? c.tone : '#e8f3f8', w: 200, h: 200 }, ''), el('strong', {}, on ? i.name : 'Hidden'), el('span', {}, on ? w : `Look around ${w[0] === 'T' && w.startsWith('The ') ? w.replace('The ', 'the ') : w === 'Open sea' ? 'the open sea' : w}`)) })))
  }), el('section', { class: 'set' }, el('h2', {}, 'Things to do'), el('p', { class: 'count' }, `${d.size} of ${TODO.length} done`), el('ul', { class: 'todo' }, ...TODO.map(([id, t, w]) => el('li', { class: d.has(id) ? 'on' : '' }, el('strong', {}, t), el('span', {}, d.has(id) ? 'Done' : w)))))]
  }
}
