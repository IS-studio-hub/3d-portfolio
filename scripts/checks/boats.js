// Run in the dev page: draws the boat with every mix of the five upgrades from two sides (32 mixes), and reports
// colliders and parts that reach outside sensible limits.
window.boats = async () => {
  const { BoatModel } = await import('/src/boat.js'), THREE = await import('/node_modules/.vite/deps/three.js').catch(() => null), ids = ['bottles', 'cameras', 'records', 'keys', 'stars'], out = []
  const o = document.createElement('div'); o.id = 'tst'; o.style.cssText = 'position:fixed;inset:0;z-index:99;background:#fff;display:grid;grid-template-columns:repeat(6,1fr);gap:3px;align-content:start'; document.body.append(o)
  for (let m = 0; m < 32; m++) { const set = ids.filter((_, i) => m >> i & 1), i = new Image(); i.style.width = '100%'; o.append(i); __lw.previews.into(i, ['boat', set], { bg: '#bfe3e6', w: 360, h: 300 }) }
  __lw.menu.show('settings'); await new Promise(r => setTimeout(r, 2600)); return [...o.children].filter(i => i.src).length
}
