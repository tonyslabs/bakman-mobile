/**
 * Páginas HTML para los WebView del grafo y de la vista previa de notas. Usan las mismas
 * librerías que la web de bakman (force-graph, marked, DOMPurify) desde jsDelivr y hablan con
 * React Native por postMessage / injectJavaScript.
 */
import { Colors } from '@/constants/theme';

const BASE_STYLE = `html,body{margin:0;background:${Colors.background};color:${Colors.text};font-family:-apple-system,Roboto,sans-serif;-webkit-tap-highlight-color:transparent}`;

/** Grafo: RN llama window.setGraph(data, colores), window.focusNode(id), window.setLocal(n), window.setHidden(grupos). */
export const GRAPH_HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>${BASE_STYLE}#g{position:fixed;inset:0}</style>
<script src="https://cdn.jsdelivr.net/npm/force-graph@1.47.4/dist/force-graph.min.js"></script></head>
<body><div id="g"></div><script>
const send = (m) => window.ReactNativeWebView.postMessage(JSON.stringify(m));
let all = { nodes: [], links: [] }, colors = {}, selected = null, local = 0, hidden = {}, neighbors = new Map();
const sid = (x) => x.id ?? x;
const graph = ForceGraph()(document.getElementById('g'))
  .backgroundColor('${Colors.background}').nodeId('id').nodeRelSize(3)
  .nodeVal(n => 1 + Math.sqrt(n.degree || 0) * 1.6)
  .linkColor(l => lit(l) ? 'rgba(239,68,68,.9)' : (selected ? 'rgba(63,63,70,.3)' : 'rgba(113,113,122,.5)'))
  .linkWidth(l => lit(l) ? 1.6 : .6)
  .nodeCanvasObject(draw)
  .nodePointerAreaPaint((n, c, ctx) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(n.x, n.y, rad(n) + 6, 0, 7); ctx.fill(); })
  .onNodeClick(n => select(n.id, false))
  .onBackgroundClick(() => { if (!local) { selected = null; send({ type: 'select', id: null }); } })
  .cooldownTicks(200);
graph.d3Force('charge').strength(-55); graph.d3Force('link').distance(42);
window.addEventListener('resize', () => graph.width(innerWidth).height(innerHeight));
function rad(n) { return Math.sqrt(1 + Math.sqrt(n.degree || 0) * 1.6) * 3; }
function lit(l) { return selected && (sid(l.source) === selected || sid(l.target) === selected); }
function near(n) { return !selected || n.id === selected || neighbors.get(selected)?.has(n.id); }
function draw(n, ctx, s) {
  const r = rad(n), c = colors[n.group] || '#60a5fa';
  ctx.globalAlpha = near(n) ? 1 : .15;
  ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 7);
  if (n.type === 'unresolved') { ctx.strokeStyle = c; ctx.lineWidth = 1.5 / s; ctx.stroke(); } else { ctx.fillStyle = c; ctx.fill(); }
  if (n.id === selected) { ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5 / s; ctx.beginPath(); ctx.arc(n.x, n.y, r + 3 / s, 0, 7); ctx.stroke(); }
  if (s > 1.6 || (selected && near(n)) || (n.degree >= 12 && s > .8)) {
    ctx.font = (n.id === selected ? '600 ' : '') + Math.max(11 / s, 2.5) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = n.id === selected ? '#fafafa' : '#a1a1aa';
    ctx.fillText(n.label, n.x, n.y + r + 2 / s);
  }
  ctx.globalAlpha = 1;
}
function render() {
  let nodes = all.nodes.filter(n => !hidden[n.group]);
  let ids = new Set(nodes.map(n => n.id));
  let links = all.links.filter(l => ids.has(sid(l.source)) && ids.has(sid(l.target)));
  if (local && selected && ids.has(selected)) {
    const keep = new Set([selected]);
    // Por niveles: cada vuelta parte de la foto anterior (si no, se encadena en la misma pasada).
    for (let d = 0; d < local; d++) { const f = new Set(keep); for (const l of links) { if (f.has(sid(l.source))) keep.add(sid(l.target)); if (f.has(sid(l.target))) keep.add(sid(l.source)); } }
    nodes = nodes.filter(n => keep.has(n.id)); links = links.filter(l => keep.has(sid(l.source)) && keep.has(sid(l.target)));
  }
  neighbors = new Map();
  for (const l of links) for (const [a, b] of [[sid(l.source), sid(l.target)], [sid(l.target), sid(l.source)]]) { if (!neighbors.has(a)) neighbors.set(a, new Set()); neighbors.get(a).add(b); }
  graph.graphData({ nodes, links });
}
function select(id, center) {
  selected = id; if (local) render();
  const n = all.nodes.find(x => x.id === id);
  if (center && n && n.x !== undefined) { graph.centerAt(n.x, n.y, 500); graph.zoom(2.4, 500); }
  send({ type: 'select', id, backlinks: all.links.filter(l => sid(l.target) === id).length, neighbors: neighbors.get(id)?.size ?? 0 });
}
window.setGraph = (data, c) => { all = data; colors = c; render(); setTimeout(() => graph.zoomToFit(400, 30), 1500); };
window.focusNode = (id) => select(id, true);
window.setLocal = (d) => { local = d; render(); setTimeout(() => graph.zoomToFit(400, 50), 500); };
window.setHidden = (h) => { hidden = h; render(); };
window.fit = () => graph.zoomToFit(400, 30);
send({ type: 'ready' });
</script></body></html>`;

/** Vista previa de una nota: RN llama window.setNote(note); los [[links]] avisan { type: 'open', id }. */
export const NOTE_HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<script src="https://cdn.jsdelivr.net/npm/marked@14.1.4/marked.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/dompurify@3.2.4/dist/purify.min.js"></script>
<style>${BASE_STYLE}
body{padding:4px 18px 40px;font-size:15px;line-height:1.55;color:#d4d4d8}
h1{font-size:22px;color:#fafafa}h2{font-size:18px;color:#f4f4f5;margin-top:22px}h3,h4{color:#e4e4e7}
a{color:#f87171}a.w{color:#a78bfa;text-decoration:none}.m{color:#71717a;text-decoration:underline dotted}
code{background:#27272a;padding:0 4px;border-radius:4px;font-size:13px}pre{background:#18181b;padding:10px;border-radius:6px;overflow-x:auto}pre code{background:none}
table{border-collapse:collapse;font-size:13px;display:block;overflow-x:auto}td,th{border:1px solid #3f3f46;padding:3px 6px}
blockquote{border-left:3px solid #52525b;margin-left:0;padding-left:10px;color:#a1a1aa}strong{color:#fafafa}
ul,ol{padding-left:22px}li{margin:2px 0}.sec{margin-top:26px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#71717a}
.bl a{display:block;padding:7px 0;color:#38bdf8;text-decoration:none;border-bottom:1px solid #27272a}
details{margin-top:18px;font-size:13px}summary{color:#71717a}</style></head>
<body><div id="c"></div><script>
const send = (m) => window.ReactNativeWebView.postMessage(JSON.stringify(m));
const esc = (s) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
window.setNote = (n) => {
  const byName = new Map(n.outgoing.map(o => [o.name.toLowerCase(), o.target]));
  const md = n.content.replace(/!?\\[\\[([^\\]|#]+)(#[^\\]|]*)?(?:\\|([^\\]]+))?\\]\\]/g, (m, t, h, alias) => {
    const id = byName.get(t.trim().toLowerCase());
    const text = esc((alias || t).trim());
    return id ? '<a href="#" class="w" data-id="' + encodeURIComponent(id) + '">' + text + '</a>' : '<span class="m">' + text + '</span>';
  });
  let html = DOMPurify.sanitize(marked.parse(md), { ADD_ATTR: ['data-id'] });
  if (n.backlinks.length) html += '<div class="sec">Enlazada desde (' + n.backlinks.length + ')</div><div class="bl">' +
    n.backlinks.map(b => '<a href="#" data-id="' + encodeURIComponent(b) + '">' + esc(b.replace(/\\.md$/, '').split('/').pop()) + '</a>').join('') + '</div>';
  if (n.frontmatter) html += '<details><summary>Propiedades</summary><pre>' + esc(n.frontmatter) + '</pre></details>';
  document.getElementById('c').innerHTML = html;
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('a'); if (!a) return;
  e.preventDefault();
  if (a.dataset.id) send({ type: 'open', id: decodeURIComponent(a.dataset.id) });
  else if (/^https?:/.test(a.getAttribute('href') || '')) send({ type: 'url', url: a.getAttribute('href') });
});
send({ type: 'ready' });
</script></body></html>`;
