import { site, projects, about, contact } from './content.js'
import { drawArt, places } from './world.js'

export const $ = s => document.querySelector(s)
export const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'class' ? n.className = v : k.startsWith('on') ? n[k] = v : n.setAttribute(k, v); n.append(...kids.filter(x => x != null && x !== false)); return n }
const ext = href => /^https?:/.test(href) ? { href, target: '_blank', rel: 'noreferrer' } : { href }
const rows = list => el('dl', { class: 'rows' }, ...list.map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b))))
const details = () => about.rows.length ? [el('h3', {}, about.rowsTitle), rows(about.rows)] : []
const meta = p => [p.kind, p.year].filter(Boolean).join(', ')
const links = () => rows(contact.links.map(l => [l.label, l.href ? el('a', ext(l.href), l.value) : l.value]))
const skills = () => el('ul', { class: 'skills' }, ...about.skills.map(s => el('li', {}, s)))
function art(i) {
  const p = projects[i]
  if (p.image) return el('img', { class: 'art', src: p.image, alt: p.alt || p.title })
  const c = el('canvas', { class: 'art', width: 920, height: 680, 'aria-hidden': 'true' }), g = c.getContext('2d')
  g.setTransform(1, 0, 0, 1 / .74, 0, 0); drawArt(g, 920, 680, p, i, false); return c
}

export class UI {
  constructor() {
    document.title = site.name
    $('#intro h1').textContent = site.name; $('#introText').textContent = site.intro
    this.touch = matchMedia('(pointer: coarse)').matches
    document.body.classList.toggle('hasTouch', this.touch)
    this.panel = $('#panel'); this.text = $('#text')
    this.labels = places.map(p => { const b = el('button', { class: p.minor ? 'minor' : '' }, p.what || '', el('em', {}, p.name)); $('#labels').append(b); return { p, b } })
    this.dot = el('i'); $('#labels').append(this.dot)
    addEventListener('keydown', e => { if (e.key === 'Escape') this.back() })
  }
  /** Shows the main controls for whatever the player is holding. */
  hints(device, key, pad) {
    const k = (...t) => t.map(x => el('kbd', {}, x))
    $('#keys').replaceChildren(...(device === 'touch' ? ['Drive with the stick. Drag anywhere else to look around.'] : device === 'pad' ? [...k('Left stick'), ' to drive, ', ...k(pad(7)), ' to boost, ', ...k(pad(0)), ' to hop, ', ...k(pad(9)), ' for the menu.'] : [...k(key('up'), key('left'), key('down'), key('right')), ' or arrow keys to drive, ', ...k(key('boost')), ' to boost, ', ...k(key('hop')), ' to hop, ', ...k('Esc'), ' for the menu.']))
    this.actKey = device === 'touch' ? null : device === 'pad' ? pad(2) : key('act'); const z = this.pz; this.pz = undefined; this.prompt(z || null)
  }
  back() { if (!this.text.hidden) this.closeText(); else if (this.open) this.close(); else this.onEscape?.() }
  show(kind, i = 0) {
    const x = el('button', { class: 'close', onclick: () => this.close() }, 'Close'), h = t => el('h2', { id: 'panelTitle' }, t)
    let kids
    if (kind === 'project') {
      const p = projects[i], n = projects.length, go = d => el('button', { class: 'plain', onclick: () => this.onVisit((i + d + n) % n) }, d < 0 ? 'Previous boat' : 'Next boat')
      kids = [art(i), h(p.title), el('p', { class: 'meta' }, meta(p)), el('p', { class: 'body' }, p.text), p.link && el('a', { class: 'link', ...ext(p.link) }, 'Read about this project'), p.gallery?.length && el('div', { class: 'gallery' }, ...p.gallery.map(([src, alt]) => el('img', { src, alt, loading: 'lazy' }))), el('div', { class: 'pager' }, go(-1), go(1))]
    } else if (kind === 'about') kids = [h(about.title), ...about.text.map(t => el('p', { class: 'body' }, t)), el('h3', {}, about.skillsTitle), skills(), ...details()]
    else kids = [h(contact.title), el('p', { class: 'body' }, contact.text), links()]
    this.panel.replaceChildren(el('div', { class: 'bar' }, x), ...kids.filter(Boolean)); this.panel.scrollTop = 0
    this.panel.inert = false; this.panel.classList.add('on'); this.open = true; x.focus({ preventScroll: true }); this.onOpen?.()
  }
  close() { this.open = false; this.panel.classList.remove('on'); this.panel.inert = true; document.activeElement?.blur(); this.onClose?.() }
  showText() {
    this.text.replaceChildren(el('button', { class: 'close', onclick: () => this.closeText() }, 'Back to the water'), el('h1', {}, site.name), el('p', {}, site.intro),
      el('h2', {}, 'Projects'), ...projects.flatMap(p => [el('h3', {}, p.title), el('div', { class: 'meta' }, meta(p)), el('p', {}, p.text), p.link && el('p', {}, el('a', ext(p.link), 'Read about this project'))].filter(Boolean)),
      el('h2', {}, about.title), ...about.text.map(t => el('p', {}, t)), el('h3', {}, about.skillsTitle), skills(), ...details(), el('h2', {}, contact.title), el('p', {}, contact.text), links())
    this.text.hidden = false; this.text.scrollTop = 0; this.text.firstChild.focus({ preventScroll: true }); this.onOpen?.()
  }
  closeText() { this.text.hidden = true; document.activeElement?.blur(); this.onClose?.() }
  get busy() { return this.open || !this.text.hidden || !!this.blocked?.() }
  prompt(z) {
    if (z === this.pz) return; this.pz = z; const b = $('#prompt'); b.hidden = !z
    if (z) b.replaceChildren(z.label, ...(this.actKey ? [el('kbd', {}, this.actKey)] : []))
  }
  toast(t, ms = 4200, lead) { const o = $('#toast'); o.replaceChildren(...(lead ? [el('strong', {}, lead)] : []), t); o.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => o.classList.remove('on'), ms) }
  race(html) { const r = $('#race'); r.hidden = !html; if (html) r.replaceChildren(html[0], el('strong', {}, html[1])) }
}
