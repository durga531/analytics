/* TERRAIN · Stories of India.
   Six questions, four steps each, in one grammar: ribbon → key question → action title computed from the build → hero numbers with
   their provenance → logic chain → named evidence → where it is thin → deliverable → takeaway → footnote with class.
   Nothing here is typed in: every number is computed in the browser from the published build files. Sliders recompute; they never
   invent. Any step opens the explorer at the same place. */
window.TerrainStories = function (T) {
  const { $, $$ } = T;
  const TD = T.TD, IND = T.IND;
  const J = T.J, big = T.big, pc = T.pc, fmtIN = T.fmtIN, tag = T.tag, inr = T.inr;
  const H = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const num = (v, d = 0) => v == null || !Number.isFinite(v) ? '—' : Number(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d });
  const cr = (v) => v == null ? '—' : v >= 1e7 ? (v / 1e7).toFixed(1) + ' crore' : v >= 1e5 ? (v / 1e5).toFixed(1) + ' lakh' : num(v);
  const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const sum = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);
  const med = (a) => { const s = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const dist = (o) => TD[o] || {};
  const dname = (o) => T.dName(o), dstate = (o) => T.dState(o);
  const hav = (a, b, c, d) => { const R = 6371, r = Math.PI / 180, x = (c - a) * r * Math.cos((b + d) / 2 * r), y = (d - b) * r; return R * Math.sqrt(x * x + y * y); };
  const cache = {}; const load = async (k, u) => (cache[k] = cache[k] || await J(u));
  const IDS = Object.keys(TD);

  // ------------------------------------------------------------------ nearest-neighbour index (1° buckets)
  function nnIndex(pts) {
    const g = new Map(); pts.forEach((p) => { const k = Math.floor(p[0]) + ':' + Math.floor(p[1]); if (!g.has(k)) g.set(k, []); g.get(k).push(p); });
    return (lon, lat) => { let best = Infinity; const cx = Math.floor(lon), cy = Math.floor(lat);
      for (let r = 0; r <= 5; r++) { for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const a = g.get((cx + dx) + ':' + (cy + dy)); if (a) for (const p of a) { const d = hav(lon, lat, p[0], p[1]); if (d < best) best = d; } } if (best < r * 85) break; }
      return best; };
  }

  // ------------------------------------------------------------------ small charts (SVG, no library beyond d3 scales)
  function bars(items, o = {}) { // items: [{name, sub, v, label, id, on}]
    const max = Math.max(...items.map((x) => x.v || 0), 1e-9);
    return `<div class="sbars">${items.map((x, i) => `<div class="sb ${x.on ? 'on' : ''}" data-i="${i}" ${o.click ? 'role="button" tabindex="0"' : ''}><span class="sbn">${o.rank === false ? '' : i + 1}</span><span class="sbt">${H(x.name)}${x.sub ? `<small>${x.sub}</small>` : ''}</span><span class="sbb">${x.f != null ? `<i style="width:${Math.max(1, (x.v || 0) / max * 100)}%;background:#e6e0d6;overflow:hidden"><b style="display:block;height:100%;width:${Math.min(100, x.f * 100)}%;background:${x.c || '#d04a02'}"></b></i>` : `<i style="width:${Math.max(1, (x.v || 0) / max * 100)}%;${x.c ? 'background:' + x.c : ''}"></i>`}</span><span class="sbv">${x.label != null ? x.label : num(x.v)}</span></div>`).join('')}</div>`;
  }
  function table(head, rows, o = {}) {
    return `<div class="stab"><table><thead><tr>${head.map((h, i) => `<th class="${o.num && o.num.includes(i) ? 'n' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr data-i="${i}" ${o.click ? 'class="ck"' : ''}>${r.map((c, j) => `<td class="${o.num && o.num.includes(j) ? 'n' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function line(series, o = {}) { // series: [{name, xs, ys, c, dash}]
    const w = o.w || 430, h = o.h || 150;
    const xs = series[0].xs; const all = series.flatMap((s) => s.ys.filter((v) => v != null));
    const y0 = d3.scaleLinear().domain([o.y0 != null ? o.y0 : 0, d3.max(all) * 1.08]).nice(); const p = { l: Math.max(38, 9 + 6.4 * Math.max(...y0.ticks(4).map((t) => String(o.yf ? o.yf(t) : num(t)).length))), r: 10, t: 10, b: 22 };
    const x = d3.scalePoint().domain(xs).range([p.l, w - p.r]); const y = y0.range([h - p.b, p.t]);
    const ln = d3.line().defined((d) => d[1] != null).x((d) => x(d[0])).y((d) => y(d[1]));
    const ticks = xs.filter((_, i) => i % Math.ceil(xs.length / 6) === 0 || i === xs.length - 1);
    return `<svg class="schart" viewBox="0 0 ${w} ${h}">${y.ticks(4).map((t) => `<line x1="${p.l}" x2="${w - p.r}" y1="${y(t)}" y2="${y(t)}" stroke="#ece8e0"/><text x="${p.l - 5}" y="${y(t) + 3}" text-anchor="end">${o.yf ? o.yf(t) : num(t)}</text>`).join('')}
      ${series.map((s) => `<path d="${ln(s.xs.map((xx, i) => [xx, s.ys[i]]))}" fill="none" stroke="${s.c || '#d04a02'}" stroke-width="${s.w || 1.8}" ${s.dash ? 'stroke-dasharray="3,3"' : ''}/>`).join('')}
      ${ticks.map((t) => `<text x="${x(t)}" y="${h - 6}" text-anchor="middle">${o.xf ? o.xf(t) : t}</text>`).join('')}
      ${(o.marks || []).map((m) => x(m.x) != null ? `<line x1="${x(m.x)}" x2="${x(m.x)}" y1="${p.t}" y2="${h - p.b}" stroke="#7a7a74" stroke-dasharray="2,3"/><text x="${x(m.x) + 3}" y="${p.t + 8}" class="mk">${m.t}</text>` : '').join('')}</svg>
      ${series.length > 1 ? `<div class="slegend">${series.map((s) => `<span><i style="background:${s.c}"></i>${s.name}</span>`).join('')}</div>` : ''}`;
  }
  function vbars(xs, ys, o = {}) {
    const w = o.w || 430, h = o.h || 140, y0 = d3.scaleLinear().domain([0, d3.max(ys) * 1.12 || 1]).nice(), p = { l: Math.max(34, 8 + 6.4 * Math.max(...y0.ticks(3).map((t) => String(o.yf ? o.yf(t) : num(t)).length))), r: 6, t: 14, b: 22 }; const x = d3.scaleBand().domain(xs).range([p.l, w - p.r]).padding(0.18); const y = y0.range([h - p.b, p.t]);
    return `<svg class="schart" viewBox="0 0 ${w} ${h}">${y.ticks(3).map((t) => `<line x1="${p.l}" x2="${w - p.r}" y1="${y(t)}" y2="${y(t)}" stroke="#ece8e0"/><text x="${p.l - 4}" y="${y(t) + 3}" text-anchor="end">${o.yf ? o.yf(t) : num(t)}</text>`).join('')}${xs.map((xx, i) => `<rect x="${x(xx)}" y="${y(ys[i])}" width="${x.bandwidth()}" height="${h - p.b - y(ys[i])}" fill="${o.hl && o.hl(xx) ? '#d04a02' : o.c || '#eb8c00'}" ${o.partial && o.partial(xx) ? 'opacity=".45"' : ''}><title>${xx}: ${num(ys[i])}</title></rect><text x="${x(xx) + x.bandwidth() / 2}" y="${h - 7}" text-anchor="middle">${o.xf ? o.xf(xx) : xx}</text>`).join('')}</svg>`;
  }
  function funnel(steps) { // [{n, label, c}]
    const max = steps[0].n || 1;
    return `<div class="funnel">${steps.map((s) => `<div class="fr"><span class="fb" style="width:${Math.max(2, s.n / max * 100)}%;background:${s.c}"></span><b>${num(s.n)}</b><span>${s.label}</span></div>`).join('')}</div>`;
  }
  const chips = (arr, on, attr) => `<div class="schips">${arr.map((a) => `<button class="schip ${a.id === on ? 'on' : ''}" data-${attr}="${H(a.id)}">${a.c ? `<i style="background:${a.c}"></i>` : ''}${H(a.label)}${a.n != null ? ` <b>${num(a.n)}</b>` : ''}</button>`).join('')}</div>`;
  const slider = (id, label, min, max, stepv, val, fmt) => `<label class="sslider"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${stepv}" value="${val}"><b id="${id}V">${fmt ? fmt(val) : val}</b></label>`;
  const calRow = (vals, fn) => `<div class="cal">${vals.map((v, i) => `<i title="${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i]}" style="background:${fn(v, i)}"></i>`).join('')}</div>`;

  // ------------------------------------------------------------------ map overlays
  const EMPTY = { type: 'FeatureCollection', features: [] };
  const TOURC = T.TOURC || { pilgrimage: '#7d2f00', 'shrine-dense': '#c8763d', beach: '#13809a', hill: '#2e7d5b', heritage: '#6b4f9e', nature: '#8fb24b', 'leisure stay': '#c9b28a' };
  const KINDC = ['#d04a02', '#8c6d4f', '#2457a8', '#7a3e9d', '#9a9a92'], KINDL = ['Residential', 'Plotted', 'Commercial', 'Mixed', 'Not stated'];
  const HEXRAMP = ['#fbead9', '#f7c389', '#eb8c00', '#d04a02', '#7d2f00'];
  let layersReady = false;
  function ensureLayers() {
    if (layersReady) return; const map = T.map; const before = map.getLayer('s-sel') ? 's-sel' : undefined;
    ['st-nh', 'st-way', 'st-tour', 'st-hex', 'st-rera', 'st-sup', 'st-pt'].forEach((s) => map.addSource(s, { type: 'geojson', data: EMPTY }));
    map.addLayer({ id: 'st-hex', type: 'fill', source: 'st-hex', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': ['case', ['==', ['get', 'q'], 1], 0.9, 0.28], 'fill-outline-color': 'rgba(255,255,255,0.35)' }, layout: { visibility: 'none' } }, before);
    map.addLayer({ id: 'st-nh', type: 'line', source: 'st-nh', paint: { 'line-color': '#5c2a0c', 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.7, 8, 1.8, 12, 3], 'line-opacity': 0.75 }, layout: { visibility: 'none', 'line-cap': 'round' } }, before);
    map.addLayer({ id: 'st-nh-hi', type: 'line', source: 'st-nh', paint: { 'line-color': '#d04a02', 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 2.6, 10, 5] }, filter: ['==', 'ref', ''], layout: { visibility: 'none', 'line-cap': 'round' } }, before);
    map.addLayer({ id: 'st-tour', type: 'circle', source: 'st-tour', paint: { 'circle-radius': ['interpolate', ['linear'], ['get', 's'], 10, 2.5, 50, 5, 200, 9, 1000, 16], 'circle-color': ['get', 'c'], 'circle-opacity': 0.85, 'circle-stroke-color': '#fff', 'circle-stroke-width': 0.7 }, layout: { visibility: 'none' } });
    map.addLayer({ id: 'st-way', type: 'circle', source: 'st-way', paint: { 'circle-radius': ['interpolate', ['linear'], ['get', 'n'], 1, 2, 5, 3.4, 20, 6, 80, 10], 'circle-color': ['get', 'c'], 'circle-opacity': 0.88, 'circle-stroke-color': '#fff', 'circle-stroke-width': 0.6 }, layout: { visibility: 'none' } });
    map.addLayer({ id: 'st-rera', type: 'circle', source: 'st-rera', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 1.2, 10, 2.6, 13, 5], 'circle-color': ['get', 'c'], 'circle-opacity': 0.8 }, layout: { visibility: 'none' } });
    map.addLayer({ id: 'st-pt', type: 'circle', source: 'st-pt', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 1.5, 11, 4], 'circle-color': ['get', 'c'], 'circle-opacity': 0.85, 'circle-stroke-color': '#fff', 'circle-stroke-width': 0.4 }, layout: { visibility: 'none' } });
    map.addLayer({ id: 'st-sup', type: 'circle', source: 'st-sup', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2.2, 10, 5], 'circle-color': '#1d1d1b', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1 }, layout: { visibility: 'none' } });
    const pop = (e, html) => new maplibregl.Popup({ closeButton: false, maxWidth: '260px' }).setLngLat(e.lngLat).setHTML(`<div class="spop">${html}</div>`).addTo(map);
    map.on('click', 'st-way', (e) => { const p = e.features[0].properties; pop(e, `<b>${H(p.name || 'Unnamed stop')}</b><br>${H(p.nh)} · ${H(p.d)}<br>${p.n} outlets: ${p.fuel} fuel · ${p.food} food · ${p.stay} stay<div class="k">Overture places within 250 m of the NH line, 500 m cluster</div>`); });
    map.on('click', 'st-tour', (e) => { const p = e.features[0].properties; pop(e, `<b>${H(p.name)}</b><br>${H(p.d)}, ${H(p.st)}<br><b>${H(p.a)}</b>${p.g && p.g !== p.a ? ' · tags: ' + H(p.g) : ''}<br>${num(p.s)} stays · ${num(p.pl)} per lakh resident households · ${num(p.w)} places of worship${p.el != null && p.el !== '' && p.el !== 'null' ? ' · stays at ' + num(Number(p.el)) + ' m' : ''}<div class="k">Micro-market (Census 2011 sub-district); Overture places 2026-10; Copernicus DEM</div>`); });
    map.on('click', 'st-hex', (e) => { const p = e.features[0].properties; pop(e, `<b>PIN ${H(p.pin || '—')}</b> ${H(p.po || '')}<br>${num(p.hh)} households (modelled) · ${num(p.soc)} societies listed<br>${num(p.gro)} grocery · ${num(p.ele)} electronics · ${num(p.rera)} RERA projects<div class="k">H3 res 9 (0.105 km²); WorldPop households by building footprint</div>`); });
    map.on('click', 'st-rera', (e) => { const p = e.features[0].properties; pop(e, `<b>${H(p.name || 'RERA project')}</b><br>${KINDL[p.k]}${p.y ? ' · registered ' + p.y : ''}<div class="k">Validated site coordinates</div>`); });
    map.on('click', 'd-fill', (e) => { if (!T.S.storyLock || map.queryRenderedFeatures(e.point, { layers: ['st-way', 'st-tour', 'st-hex', 'st-rera'].filter((l) => map.getLayoutProperty(l, 'visibility') === 'visible') }).length) return; const o = e.features[0].properties.objectid, a = TD[o] || {}; pop(e, `<b>${H(dname(o))}</b>, ${H(dstate(o))}<br>${cr(a.hh2020_est)} households · ${cr(a.affluent_hh)} upper-wealth<div class="k">Use Explore from here to open the full district view</div>`); });
    map.on('click', 'st-pt', (e) => { const p = e.features[0].properties; pop(e, `<b>${H(p.name || 'Unnamed')}</b><br>${H(p.t)}<div class="k">Overture places 2026-10; the district's mapped places</div>`); });
    ['st-way', 'st-tour', 'st-hex', 'st-rera'].forEach((l) => { map.on('mouseenter', l, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', l, () => map.getCanvas().style.cursor = ''); });
    layersReady = true;
  }
  function overlays(o) {
    ensureLayers(); const map = T.map;
    const vis = (id, on) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    vis('st-nh', !!o.nh); vis('st-nh-hi', !!o.nhHi); if (o.nhHi) map.setFilter('st-nh-hi', ['==', 'ref', o.nhHi]);
    ['st-way', 'st-tour', 'st-hex', 'st-rera', 'st-sup', 'st-pt'].forEach((id) => vis(id, !!o[id.slice(3)]));
    if (!T.S._dfillOp) T.S._dfillOp = map.getPaintProperty('d-fill', 'fill-opacity');
    map.setPaintProperty('d-fill', 'fill-opacity', o.hex ? 0.18 : T.S._dfillOp);
    if (o.way) map.getSource('st-way').setData(o.way); if (o.tour) map.getSource('st-tour').setData(o.tour); if (o.hex) map.getSource('st-hex').setData(o.hex);
    if (o.rera) map.getSource('st-rera').setData(o.rera); if (o.sup) map.getSource('st-sup').setData(o.sup); if (o.pt) map.getSource('st-pt').setData(o.pt);
  }
  const fc = (feats) => ({ type: 'FeatureCollection', features: feats });
  const ptF = (lon, lat, props) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: props });

  async function view(v) {
    const S = T.S; S.storyLock = true;
    if (v.lens) S.lens = v.lens;
    if (v.level === 'national') { S.state = null; S.district = null; S.micro = null; S.pin = null; }
    if (v.state) { S.state = v.state; S.district = null; }
    if (v.district) { S.district = Number(v.district); S.state = T.dState(v.district); }
    await T.setLevel(v.level || 'national', !!v.bbox);
    if (v.bbox) T.map.fitBounds(v.bbox, { padding: 36, duration: 900, maxZoom: v.maxZoom || 13 });
    overlays(v.ov || {});
    const lgd = document.getElementById('legend'); if (lgd) lgd.style.display = v.ov && v.ov.hex ? 'none' : '';
  }

  // ------------------------------------------------------------------ shared data
  const D_ALL = IDS.map((id) => ({ id, a: TD[id] }));
  const statePop = () => { const m = {}; D_ALL.forEach(({ id, a }) => { const s = dstate(id); if (!m[s]) m[s] = { pop: 0, belt: 0, hh: 0, aff: 0 }; m[s].pop += a.pop2020 || 0; m[s].belt += (a.pop2020 || 0) * (a.pop_within_5km_nh_share || 0); m[s].hh += a.hh2020_est || 0; m[s].aff += a.affluent_hh || 0; }); return m; };
  async function supplyPoints(kind) {
    if (kind === 'owner' && T.isOwner()) return { pts: T.ownerStores().map((r) => [r[0], r[1]]), label: 'your LFR store universe (owner view)' };
    if (kind === 'upload' && cache.upload) return { pts: cache.upload, label: `your uploaded list (${num(cache.upload.length)} points)` };
    const towns = await load('towns', 'data/towns.json'); const best = {};
    towns.forEach((t) => { const o = t.district_objectid; if (o == null) return; if (!best[o] || (t.pc11_pca_tot_p || 0) > (best[o].pc11_pca_tot_p || 0)) best[o] = t; });
    return { pts: Object.values(best).map((t) => [t.longitude, t.latitude]), label: 'the largest Census 2011 town of each district (public default)' };
  }

  // ================================================================== STORIES
  const STORIES = [];

  // ---------------------------------------------------------------- 1. HIGHWAYS
  STORIES.push({ id: 'highways', kicker: 'Highways, wayside and adjacent rural', name: 'The highway belt', q: 'How much of India lives and stops along its national highways?',
    hero: async () => { const C = await load('corr', 'data/terrain/corridors.json'); return { v: pc(C.villages.villages_within_5km_nh / C.villages.villages_total), l: 'of India\'s villages sit within 5 km of a national highway' }; },
    steps: [
      { rib: 'Define the belt', q: 'How much of India lives within reach of a national highway?',
        async build() {
          const C = await load('corr', 'data/terrain/corridors.json'); const sp = statePop();
          const belt = sum(D_ALL, (x) => (x.a.pop2020 || 0) * (x.a.pop_within_5km_nh_share || 0)), pop = sum(D_ALL, (x) => x.a.pop2020);
          const km = sum(C.routes, (r) => r.km_est); const V = C.villages;
          const st = Object.entries(sp).filter(([, s]) => s.pop > 1e7).map(([n, s]) => ({ name: n, v: s.belt / s.pop, label: pc(s.belt / s.pop), sub: cr(s.belt) + ' people' })).sort((a, b) => b.v - a.v);
          return { title: `${cr(belt)} people, ${pc(belt / pop)} of India, live within 5 km of a national highway; so do ${num(V.villages_within_5km_nh)} villages`,
            heroes: [{ v: cr(belt), l: 'people within 5 km of an NH (2020)', b: 'WorldPop 1 km cells × distance to the nearest NH cell' }, { v: num(V.villages_within_5km_nh), l: `of ${num(V.villages_total)} villages within 5 km`, b: 'SHRUG village centroids, Census 2011' }, { v: num(km, 0) + ' km', l: `NH length across ${num(C.routes.length)} routes`, b: 'Overture road segments, on-road 1 km cells (±15%)' }],
            chain: ['1.12M Overture road segments', 'NH class: motorway, trunk, IN:NH ref', 'Rasterised to 4.01M cells', 'Distance to nearest NH cell', 'People and villages ≤ 5 km'],
            body: `<div class="bh">States by share of people within 5 km of an NH · states above 1 crore people</div>` + bars(st.slice(0, 12), { click: true }),
            thin: st.slice(-3).reverse().map((s) => `<b>${H(s.name)}</b>: only ${s.label} of people within 5 km of an NH; corridors reach less of the market here.`),
            deliv: 'Highway belt map: for every district, the share of people and the number of villages inside the 5 km belt.',
            take: `The belt is not a niche channel. ${pc(V.villages_within_5km_nh / V.villages_total)} of villages and ${pc(belt / pop)} of people live beside the NH network the trucks already run.`,
            foot: 'Overture Maps transportation 2026-10-21 (ODbL), WorldPop 2020, SHRUG v2.2 villages (Census 2011). Distance on a 0.93 km grid; NH km from on-road cells, ±15%.', cls: 'calculated', _st: st };
        },
        async view(o) { const L = await load('nh', 'data/terrain/nh_lines.json'); await view({ level: 'national', lens: 'm_nh_belt', ov: { nh: true } }); T.map.getSource('st-nh').setData(L); },
        wire(el, o) { el.querySelectorAll('.sb').forEach((b) => b.addEventListener('click', () => { const s = o._st[Number(b.dataset.i)]; view({ level: 'state', state: s.name, lens: 'm_nh_belt', ov: { nh: true } }); })); } },
      { rib: 'Rank the corridors', q: 'Which highways carry the most people at their edge?',
        async build(ctx) {
          const C = await load('corr', 'data/terrain/corridors.json'); const R = C.routes.filter((r) => r.km_est > 50).slice().sort((a, b) => b.pop_5km - a.pop_5km);
          const tot = sum(C.routes, (r) => r.pop_5km); const top3 = sum(R.slice(0, 3), (r) => r.pop_5km);
          ctx.route = ctx.route || R[0].nh_ref; const sel = R.find((r) => r.nh_ref === ctx.route) || R[0];
          const dens = R.filter((r) => r.km_est > 300).map((r) => ({ ...r, ppk: r.pop_5km / r.km_est, spk: r.stops / r.km_est * 100 }));
          const thin = dens.filter((r) => r.ppk > med(dens.map((x) => x.ppk))).sort((a, b) => a.spk - b.spk).slice(0, 3);
          return { title: `${R[0].nh_ref}, ${R[1].nh_ref} and ${R[2].nh_ref} hold ${pc(top3 / tot)} of the belt; ${sel.nh_ref} runs ${num(sel.km_est)} km past ${cr(sel.pop_5km)} people`,
            heroes: [{ v: cr(sel.pop_5km), l: `people within 5 km of ${sel.nh_ref}`, b: 'cells assigned to their nearest NH route' }, { v: num(sel.pop_5km / sel.km_est), l: 'people per km of road', b: 'population ÷ on-road km' }, { v: num(sel.villages_5km), l: 'villages within 5 km', b: 'SHRUG village centroids' }],
            chain: ['Belt cells', 'Nearest NH route', 'People and villages by route', 'People per km', 'Wayside stops per 100 km'],
            body: `<div class="bh">Top 12 routes by people within 5 km · click a route to trace it</div>` + table(['Route', 'Km', 'People ≤ 5 km', 'Per km', 'Villages', 'Stops', 'States'], R.slice(0, 12).map((r) => [`<b>${H(r.nh_ref)}</b>`, num(r.km_est), cr(r.pop_5km), num(r.pop_5km / r.km_est), num(r.villages_5km), num(r.stops), r.states.length]), { num: [1, 2, 3, 4, 5, 6], click: true }),
            thin: thin.map((r) => `<b>${H(r.nh_ref)}</b>: ${num(r.ppk)} people per km but ${r.spk.toFixed(1)} mapped stops per 100 km; dense edge, thin wayside.`),
            deliv: 'Corridor league table: every NH route with its people, villages, length and wayside density.',
            take: `A handful of corridors carry the belt. Start network design on ${R[0].nh_ref} and ${R[1].nh_ref}, then test the dense-but-thin routes.`,
            foot: 'Each 1 km cell within 5 km is assigned to its nearest NH route, so route totals add to the belt without double counting. Routes under 50 km excluded.', cls: 'calculated', _R: R };
        },
        async view(o, ctx) { const L = await load('nh', 'data/terrain/nh_lines.json'); await view({ level: 'national', lens: 'm_nh_belt', ov: { nh: true, nhHi: ctx.route } }); T.map.getSource('st-nh').setData(L); const f = L.features.find((x) => x.properties.ref === ctx.route); if (f) T.map.fitBounds(T.bboxOf(f), { padding: 50, duration: 900 }); },
        wire(el, o, ctx, rerun) { el.querySelectorAll('tr.ck').forEach((tr) => tr.addEventListener('click', () => { ctx.route = o._R[Number(tr.dataset.i)].nh_ref; rerun(); })); } },
      { rib: 'Find the stops', q: 'Where do travellers actually stop along these corridors?',
        async build(ctx) {
          const W = await load('way', 'data/stories/wayside_top.json'), C = await load('corr', 'data/terrain/corridors.json');
          const rows = W.rows.map((r) => ({ lon: r[0], lat: r[1], n: r[2], fuel: r[3], food: r[4], stay: r[5], name: r[6], nh: r[7], d: r[8], st: r[9], oid: r[10] }));
          ctx.route = ctx.route || null; const sel = ctx.route ? rows.filter((r) => r.nh === ctx.route) : rows; const top = sel.slice().sort((a, b) => b.n - a.n).slice(0, 12);
          const tot = W.all_outlets, f = W.mix.fuel, fo = W.mix.food, stv = W.mix.stay;
          const routes = C.routes.slice().sort((a, b) => b.stops - a.stops).slice(0, 10);
          ctx._rows = rows;
          return { title: ctx.route ? `${ctx.route}: ${num(sel.length)} highway stops of four or more outlets; ${H(top[0] ? top[0].name : '')} is the largest` : `${num(W.all_clusters)} highway stops sell fuel or food along the NH network; ${num(W.rows.length)} have four or more outlets`,
            heroes: [{ v: num(W.all_clusters), l: 'highway stops (sell fuel or food)', b: 'Overture points ≤ 250 m from an NH, outside towns, 500 m clusters' }, { v: num(tot), l: 'fuel, food and stay outlets at them', b: 'Overture places 2026-10' }, { v: `${pc(f / tot)} · ${pc(fo / tot)} · ${pc(stv / tot)}`, l: 'fuel · food · stay mix', b: 'Overture category' }],
            chain: ['Fuel, food, stay points', '≤ 250 m from an NH line', 'Outside town footprints and built-up cells', '500 m clusters that sell fuel or food', 'Stay-led clusters set aside'],
            body: chips([{ id: '', label: 'All routes' }].concat(routes.map((r) => ({ id: r.nh_ref, label: r.nh_ref, n: r.stops }))), ctx.route || '', 'route') + `<div class="bh">Largest stops${ctx.route ? ' on ' + H(ctx.route) : ''} · click to fly there</div>` + table(['Stop (largest outlet)', 'Route', 'District', 'Outlets', 'Fuel · food · stay'], top.map((r) => [H(r.name || 'Unnamed'), H(r.nh), H(r.d), num(r.n), `${r.fuel} · ${r.food} · ${r.stay}`]), { num: [3], click: true }),
            thin: C.routes.filter((r) => r.km_est > 500).map((r) => ({ ...r, s: r.stops / r.km_est * 100 })).sort((a, b) => a.s - b.s).slice(0, 3).map((r) => `<b>${H(r.nh_ref)}</b>: ${r.s.toFixed(1)} mapped stops per 100 km over ${num(r.km_est)} km; either a real gap or thin map coverage. Verify on the ground.`),
            deliv: 'Named hotspot universe: every wayside stop with its route, district, PIN and outlet mix.',
            take: 'The stops are already named and placed. The next step is matching each to a supply node, which a map cannot do alone.',
            foot: `A count of mapped outlets, not a census of establishments: map coverage varies by region. ${num((W.kinds['stay only'] || 0) + (W.kinds['stay-led'] || 0))} stay-led clusters (${num(W.set_aside_outlets)} outlets) are tourism lodging and are set aside. Names are Overture place names. No traffic or sales assumption is applied.`, cls: 'directional', _top: top };
        },
        async view(o, ctx) {
          const L = await load('nh', 'data/terrain/nh_lines.json'); const rows = ctx._rows.filter((r) => !ctx.route || r.nh === ctx.route);
          const dom = (r) => r.fuel >= r.food && r.fuel >= r.stay ? '#1d1d1b' : r.food >= r.stay ? '#eb8c00' : '#13809a';
          await view({ level: 'national', lens: 'm_nh_stops', ov: { nh: true, nhHi: ctx.route || '', way: fc(rows.map((r) => ptF(r.lon, r.lat, { n: r.n, fuel: r.fuel, food: r.food, stay: r.stay, name: r.name, nh: r.nh, d: r.d, c: dom(r) }))) } });
          T.map.getSource('st-nh').setData(L); const f = ctx.route && L.features.find((x) => x.properties.ref === ctx.route); if (f) T.map.fitBounds(T.bboxOf(f), { padding: 50, duration: 900 });
        },
        legend: () => `<span><i style="background:#1d1d1b"></i>fuel-led</span><span><i style="background:#eb8c00"></i>food-led</span><span><i style="background:#13809a"></i>stay-heavy</span> · size = outlets`,
        wire(el, o, ctx, rerun) { el.querySelectorAll('[data-route]').forEach((b) => b.addEventListener('click', () => { ctx.route = b.dataset.route || null; rerun(); })); el.querySelectorAll('tr.ck').forEach((tr) => tr.addEventListener('click', () => { const r = o._top[Number(tr.dataset.i)]; T.map.flyTo({ center: [r.lon, r.lat], zoom: 12, duration: 1100 }); })); } },
      { rib: 'Band from supply', q: 'Which stretches and stops sit beyond economic reach of a supply point?',
        async build(ctx) {
          ctx.sup = ctx.sup || (T.isOwner() ? 'owner' : 'hq'); ctx.b1 = ctx.b1 || 50; ctx.b2 = ctx.b2 || 100; const RF = 1.3;
          const SP = await supplyPoints(ctx.sup); const nn = nnIndex(SP.pts);
          const L = await load('nh', 'data/terrain/nh_lines.json'), W = await load('way', 'data/stories/wayside_top.json');
          const band = [0, 0, 0], byRef = {};
          L.features.forEach((f) => { const ref = f.properties.ref; const g = f.geometry; const parts = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
            parts.forEach((cs) => { for (let i = 0; i < cs.length - 1; i++) { const a = cs[i], b = cs[i + 1]; const len = hav(a[0], a[1], b[0], b[1]); const d = nn((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) * RF; const k = d <= ctx.b1 ? 0 : d <= ctx.b2 ? 1 : 2; band[k] += len; (byRef[ref] = byRef[ref] || [0, 0, 0])[k] += len; } }); });
          const tot = band[0] + band[1] + band[2];
          const stops = W.rows.map((r) => ({ r, d: nn(r[0], r[1]) * RF })); const far = stops.filter((s) => s.d > ctx.b2); const farOut = sum(far, (s) => s.r[2]), allOut = sum(stops, (s) => s.r[2]);
          const worst = Object.entries(byRef).map(([k, v]) => ({ k, km: v[0] + v[1] + v[2], far: v[2] / (v[0] + v[1] + v[2]) })).filter((x) => x.km > 400).sort((a, b) => b.far - a.far).slice(0, 4);
          ctx._far = far.sort((a, b) => b.r[2] - a.r[2]).slice(0, 12); ctx._sp = SP;
          return { title: `${pc(band[0] / tot)} of NH length lies within ${ctx.b1} km of ${SP.label.split(' (')[0]}, ${pc((band[0] + band[1]) / tot)} within ${ctx.b2} km; ${farOut ? pc(farOut / allOut) + ' of outlets at large highway stops sit beyond' : 'every large highway stop sits inside it'}`,
            heroes: [{ v: pc(band[0] / tot), l: `NH length within ${ctx.b1} km`, b: 'NH line segments, straight line × 1.3 to the nearest supply point' }, { v: pc(band[1] / tot), l: `${ctx.b1}–${ctx.b2} km`, b: 'same rule' }, { v: pc(band[2] / tot), l: `beyond ${ctx.b2} km`, b: 'same rule' }],
            chain: ['Supply points', 'Nearest point to each NH segment', 'Road km = straight × 1.3', `Bands ≤ ${ctx.b1} / ≤ ${ctx.b2} / beyond`, 'Stops and outlets per band'],
            body: `<div class="sctl"><div class="schips">${[['hq', 'District main towns'], ['owner', 'My LFR stores'], ['upload', 'Upload depots (CSV lon,lat)']].map(([k, l]) => `<button class="schip ${ctx.sup === k ? 'on' : ''}" data-sup="${k}" ${k === 'owner' && !T.isOwner() ? 'disabled title="Owner view only"' : ''}>${l}</button>`).join('')}<input type="file" id="supFile" accept=".csv,.txt" hidden></div>${slider('b1', 'Inner band (km)', 20, 100, 10, ctx.b1)}${slider('b2', 'Outer band (km)', 60, 250, 10, ctx.b2)}</div>`
              + `<div class="bstack"><i style="width:${band[0] / tot * 100}%;background:#d04a02"></i><i style="width:${band[1] / tot * 100}%;background:#f7c389"></i><i style="width:${band[2] / tot * 100}%;background:#cfc9bd"></i></div><div class="note">Supply set: ${H(SP.label)} · ${num(SP.pts.length)} points</div>`
              + `<div class="bh">Largest stops beyond ${ctx.b2} km</div>` + (ctx._far.length ? table(['Stop', 'Route', 'District', 'Outlets', 'Road km'], ctx._far.map((s) => [H(s.r[6] || 'Unnamed'), H(s.r[7]), H(s.r[8]), num(s.r[2]), num(s.d)]), { num: [3, 4], click: true }) : `<div class="empty">No highway stop of four or more outlets lies beyond ${ctx.b2} km of this supply set. Pull the outer band in, or upload your own depots, to find the edge.</div>`),
            thin: worst.map((w) => `<b>${H(w.k)}</b>: ${pc(w.far)} of its ${num(w.km)} km lies beyond ${ctx.b2} km of the supply set.`),
            deliv: 'Serviceable opportunity universe: NH length, stops and outlets banded by distance from your own supply nodes.',
            take: ctx.sup === 'hq' ? 'This uses district main towns as a stand-in. Upload the real depot list and the same bands become the serviceability map.' : `Beyond ${ctx.b2} km the corridor needs a sub-distributor or a new node; the far list is where to look first.`,
            foot: 'Road distance = straight line × 1.3 until routed (a stated working assumption). Bands recompute in your browser; uploaded points never leave it.', cls: ctx.sup === 'hq' ? 'directional' : 'scenario' };
        },
        async view(o, ctx) { const L = await load('nh', 'data/terrain/nh_lines.json'); await view({ level: 'national', lens: 'm_nh_belt', ov: { nh: true, sup: fc(ctx._sp.pts.slice(0, 6000).map((p) => ptF(p[0], p[1], {}))), way: fc(ctx._far.map((s) => ptF(s.r[0], s.r[1], { n: s.r[2], fuel: s.r[3], food: s.r[4], stay: s.r[5], name: s.r[6], nh: s.r[7], d: s.r[8], c: '#d04a02' }))) } }); T.map.getSource('st-nh').setData(L); },
        legend: () => `<span><i style="background:#1d1d1b;border-radius:50%"></i>supply point</span><span><i style="background:#d04a02;border-radius:50%"></i>large stop beyond outer band</span>`,
        wire(el, o, ctx, rerun) {
          el.querySelectorAll('[data-sup]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.sup === 'upload') { el.querySelector('#supFile').click(); return; } ctx.sup = b.dataset.sup; rerun(); }));
          const f = el.querySelector('#supFile'); f && f.addEventListener('change', async (e) => { const t = await e.target.files[0].text(); const pts = t.split(/\r?\n/).map((l) => l.split(/[,;\t]/).map((x) => parseFloat(x))).filter((p) => p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => (p[0] > 50 ? [p[0], p[1]] : [p[1], p[0]])).filter((p) => p[0] > 66 && p[0] < 99 && p[1] > 5 && p[1] < 38); if (!pts.length) { T.status('No lon,lat rows found in that file'); setTimeout(() => T.status(''), 2500); return; } cache.upload = pts; ctx.sup = 'upload'; rerun(); });
          ['b1', 'b2'].forEach((id) => { const r = el.querySelector('#' + id); r.addEventListener('input', () => { el.querySelector('#' + id + 'V').textContent = r.value; }); r.addEventListener('change', () => { ctx[id] = Number(r.value); if (ctx.b2 <= ctx.b1) ctx.b2 = ctx.b1 + 10; rerun(); }); });
          el.querySelectorAll('tr.ck').forEach((tr) => tr.addEventListener('click', () => { const s = ctx._far[Number(tr.dataset.i)]; T.map.flyTo({ center: [s.r[0], s.r[1]], zoom: 11.5, duration: 1100 }); }));
        } }] });

  // ---------------------------------------------------------------- 2. FAITH AND FOOTFALL
  const tourMeta = async () => load('tour', 'data/stories/tourism.json');
  const tourRows = async () => { const t = await tourMeta(); const c = t.cols; return t._rows || (t._rows = t.rows.map((r) => Object.fromEntries(c.map((k, i) => [k, r[i]])))); };
  const hasTag = (r, k) => (r.tourism_tags || '').split(' + ').includes(k);
  const tagHTML = (r) => `<span class="dot" style="background:${TOURC[r.tourism_archetype]}"></span>${H(r.tourism_archetype)}${(r.tourism_tags || '').split(' + ').filter((x) => x && x !== r.tourism_archetype).map((x) => ` <span class="tg">${H(x)}</span>`).join('')}`;
  const tourFC = (rows) => fc(rows.filter((r) => r.lon != null).map((r) => ptF(r.lon, r.lat, { s: r.pt_stays || 0, w: r.pt_worship || 0, name: r.sd_name, d: r.district, st: r.state, a: r.tourism_archetype, g: r.tourism_tags || '', pl: r.stays_per_lakh_hh || 0, el: r.stay_elev_m, c: TOURC[r.tourism_archetype] || '#999' })));
  const PTC = { worship_hindu: '#e65100', worship_muslim: '#2e7d5b', worship_christian: '#1f5fa8', worship_sikh: '#c99a06', worship_buddhist: '#8e44ad', worship_other: '#7a7a7a', stay: '#8c8170', resort: '#8c8170', beach: '#13809a', nature: '#8fb24b', heritage: '#6b4f9e' };
  const PTL = { worship_hindu: 'Hindu place of worship', worship_muslim: 'Muslim place of worship', worship_christian: 'Christian place of worship', worship_sikh: 'Sikh place of worship', worship_buddhist: 'Buddhist place of worship', worship_other: 'other place of worship', stay: 'stay', resort: 'resort', beach: 'beach', nature: 'nature', heritage: 'heritage' };
  const ptSlug = (st) => { const s = st.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''); return { 'andaman-and-nicobar-islands': 'andaman-nicobar-islands', 'jammu-and-kashmir': 'jammu-kashmir' }[s] || s; };
  async function showMarketPoints(r) {
    try { const meta = await load('ptmeta', 'data/terrain/points_meta.json'); const sl = ptSlug(r.state); const P = await load('pts_' + sl, `data/terrain/points/${sl}.json`); const rows = P[String(r.district_objectid)] || [];
      T.map.getSource('st-pt').setData(fc(rows.filter((x) => PTC[meta.types[x[2]]]).map((x) => ptF(x[0], x[1], { c: PTC[meta.types[x[2]]], t: PTL[meta.types[x[2]]], name: x[3] })))); T.map.setLayoutProperty('st-pt', 'visibility', 'visible'); if (!T.S._dfillOp) T.S._dfillOp = T.map.getPaintProperty('d-fill', 'fill-opacity'); T.map.setPaintProperty('d-fill', 'fill-opacity', 0.22);
      const lg = $('#stLegend'); if (lg && !lg.querySelector('.ptl')) lg.insertAdjacentHTML('beforeend', `<div class="ptl" style="margin-top:4px">${[['Hindu', PTC.worship_hindu], ['Muslim', PTC.worship_muslim], ['Christian', PTC.worship_christian], ['Sikh', PTC.worship_sikh], ['Buddhist', PTC.worship_buddhist], ['stay', PTC.stay]].map(([l, c]) => `<span><i style="background:${c};border-radius:50%"></i>${l}</span>`).join('')} · ${H(r.district)}'s mapped places</div>`);
    } catch (err) { T.status('Point layer unavailable for this district'); setTimeout(() => T.status(''), 2000); }
  }
  STORIES.push({ id: 'faith', kicker: 'Tourism, religious and seasonal peaks', name: 'Faith and footfall', q: 'Where do visitors and pilgrims gather, and when?',
    hero: async () => { const R = await tourRows(); return { v: num(R.filter((r) => hasTag(r, 'pilgrimage') || hasTag(r, 'shrine-dense')).length), l: 'pilgrim or shrine-dense micro-markets, of ' + num(R.length) + ' that pull visitors' }; },
    steps: [
      { rib: 'Map the pull', q: 'Where do visitors and pilgrims concentrate across India?',
        async build(ctx) {
          const TM = await tourMeta(); const R = await tourRows(); ctx.arch = ctx.arch || ''; const by = {}; R.forEach((r) => { by[r.tourism_archetype] = (by[r.tourism_archetype] || 0) + 1; });
          const stays = sum(D_ALL, (x) => x.a.pt_stays); const inMM = sum(R, (r) => r.pt_stays); const rk = Object.entries(by).filter(([k]) => k !== 'leisure stay').sort((x, y) => y[1] - x[1]);
          const rc = TM.recall; const named = rc.hill.named + rc.beach.named + rc.pilgrimage.named, hit = rc.hill.tag_hit + rc.beach.tag_hit + rc.pilgrimage.tag_hit;
          const sel = ctx.arch ? R.filter((r) => r.tourism_archetype === ctx.arch) : R; const top = sel.slice().sort((a, b) => b.pt_stays - a.pt_stays).slice(0, 12); ctx._sel = sel; ctx._top = top;
          const miss = (TM.misses || []).filter((m) => m.expected === 'pilgrimage'); const cityMiss = miss.filter((m) => /city core/.test(m.why_out || '')).map((m) => m.name.replace(/-II$/, '')), lowMiss = miss.filter((m) => !/city core/.test(m.why_out || '') && m.why_out).map((m) => m.name);
          return { title: `${num(R.length)} micro-markets pull visitors far beyond their own households and hold ${pc(inMM / stays)} of India's mapped stays; ${rk[0][0]} markets lead (${num(rk[0][1])}), then ${rk[1][0]} (${num(rk[1][1])})`,
            heroes: [{ v: num(R.length), l: 'tourism micro-markets', b: '≥ 10 stays, ≥ 100 per lakh resident households; cities and their 20 km belt out' }, { v: num(stays), l: 'hotels, lodges and resorts mapped', b: 'Overture places 2026-10' }, { v: `${hit} of ${named}`, l: 'named destinations recovered', b: `hill ${rc.hill.tag_hit}/${rc.hill.named} · beach ${rc.beach.tag_hit}/${rc.beach.named} · pilgrim ${rc.pilgrimage.tag_hit}/${rc.pilgrimage.named}` }],
            chain: ['Overture stays, worship, attractions', 'Pull: stays per lakh resident HH', `City cores out (${num(TM.excluded_city_cores)}) unless pilgrim lodging stands out`, 'Tags: hill (DEM), pilgrim (lodging test), beach, heritage, nature', 'Checked against named destinations'],
            body: chips([{ id: '', label: 'All', n: R.length }].concat(Object.keys(TOURC).map((k) => ({ id: k, label: title(k), n: by[k] || 0, c: TOURC[k] }))), ctx.arch, 'arch') + `<div class="bh">Largest${ctx.arch ? ' ' + ctx.arch : ''} markets by mapped stays · pull = stays per lakh resident households · click a row for its temples, mosques, churches and stays</div>` + table(['Micro-market', 'District, state', 'Type and tags', 'Stays', 'Pull'], top.map((r) => [`<b>${H(r.sd_name)}</b>`, H(r.district + ', ' + r.state), tagHTML(r), num(r.pt_stays), num(r.stays_per_lakh_hh)]), { num: [3, 4], click: true }),
            thin: [`Pilgrim cities inside large cities drop out: ${cityMiss.join(', ') || 'none'}. Their pilgrim lodging does not stand out from the city's own hotel stock in open map data.`, `Seasonal or trust-run shrines with few mapped beds also miss: ${lowMiss.join(', ') || 'none'}. Size these from footfall, not lodging.`, '"Shrine-dense" is a lean, not a type: mapped worship places rise with tourism itself.'],
            deliv: 'Prioritised tourism market universe: every micro-market named, typed, tagged and placed, with its own validation score.',
            take: 'One consistent pan-India list replaces a destination wish-list. The primary tag picks the playbook; the other tags say what else the market sells.',
            foot: `Pull = Overture stays ÷ WorldPop households. Hill = median stay elevation ≥ 900 m (Copernicus DEM GLO-90). Pilgrim = stays named dharamshala, ashram, yatri or bhakt niwas, choultry, satram, mutt, mandir or gurudwara: ≥ 3, at least twice the national ${pc(TM.faith_rate, 2)}, one-sided binomial p < 0.05. Beach ≥ 3 beach points (sea or river) and ≥ 1% of typed points. Full rule in Method.`, cls: 'directional' };
        },
        async view(o, ctx) { await view({ level: 'national', lens: 'm_stays_lakh', ov: { tour: tourFC(ctx._sel) } }); },
        legend: () => Object.entries(TOURC).map(([k, c]) => `<span><i style="background:${c};border-radius:50%"></i>${k}</span>`).join('') + ' · size = stays',
        wire(el, o, ctx, rerun) { el.querySelectorAll('[data-arch]').forEach((b) => b.addEventListener('click', () => { ctx.arch = b.dataset.arch; rerun(); })); el.querySelectorAll('tr.ck').forEach((tr) => tr.addEventListener('click', () => { const r = ctx._top[Number(tr.dataset.i)]; T.map.flyTo({ center: [r.lon, r.lat], zoom: 11, duration: 1100 }); showMarketPoints(r); })); } },
      { rib: 'Tier the markets', q: 'Which of them are large enough to plan stock and outlets for?',
        async build(ctx) {
          const R = await tourRows(); ctx.L = ctx.L || 100; ctx.M = ctx.M || 25;
          const lg = R.filter((r) => r.pt_stays >= ctx.L), md = R.filter((r) => r.pt_stays >= ctx.M && r.pt_stays < ctx.L), sm = R.filter((r) => r.pt_stays < ctx.M);
          const tot = sum(R, (r) => r.pt_stays); const share = sum(lg, (r) => r.pt_stays) / tot; const st = new Set(lg.concat(md).map((r) => r.state));
          ctx._sel = lg.concat(md); ctx._top = lg.slice().sort((a, b) => b.pt_stays - a.pt_stays).slice(0, 12);
          return { title: `${num(lg.length)} large and ${num(md.length)} mid markets across ${st.size} states; the large tier alone holds ${pc(share)} of stays`,
            heroes: [{ v: num(lg.length), l: `large: ≥ ${ctx.L} stays`, b: 'Overture stays per micro-market' }, { v: num(md.length), l: `mid: ${ctx.M}–${ctx.L - 1} stays`, b: 'same' }, { v: num(sm.length), l: `small: under ${ctx.M}, kept in the data`, b: 'same' }],
            chain: ['Tourism micro-markets', 'Stays per market', 'Tier thresholds (your sliders)', 'Large and mid in scope', 'Small kept for later'],
            body: `<div class="sctl">${slider('tL', 'Large tier from (stays)', 40, 400, 10, ctx.L)}${slider('tM', 'Mid tier from (stays)', 10, 100, 5, ctx.M)}</div>` + `<div class="bh">Large tier · top 12</div>` + bars(ctx._top.map((r) => ({ name: r.sd_name, sub: `${r.district}, ${r.state} · ${r.tourism_archetype}`, v: r.pt_stays, c: TOURC[r.tourism_archetype] })), { click: true }),
            thin: [`States with no large market at this threshold: ${[...new Set(R.map((r) => r.state))].filter((s) => !lg.some((r) => r.state === s)).slice(0, 8).join(', ') || 'none'}.`],
            deliv: 'Tiered market list with the thresholds stated, ready for demand sizing.',
            take: 'Tiers are a planning choice, not a fact. Set them once, write them on the page, and hold them across states.',
            foot: 'Counts of mapped stays (Overture 2026-10). Thresholds are yours; defaults 100 and 25.', cls: 'scenario' };
        },
        async view(o, ctx) { await view({ level: 'national', lens: 'm_stays_lakh', ov: { tour: tourFC(ctx._sel) } }); },
        legend: () => Object.entries(TOURC).map(([k, c]) => `<span><i style="background:${c};border-radius:50%"></i>${k}</span>`).join(''),
        wire(el, o, ctx, rerun) { [['tL', 'L'], ['tM', 'M']].forEach(([id, k]) => { const r = el.querySelector('#' + id); r.addEventListener('input', () => { el.querySelector('#' + id + 'V').textContent = r.value; }); r.addEventListener('change', () => { ctx[k] = Number(r.value); if (ctx.M >= ctx.L) ctx.M = Math.max(10, ctx.L - 10); rerun(); }); }); el.querySelectorAll('.sb').forEach((b) => b.addEventListener('click', () => { const r = ctx._top[Number(b.dataset.i)]; T.map.flyTo({ center: [r.lon, r.lat], zoom: 10.5, duration: 1100 }); })); } },
      { rib: 'Find the bed gap', q: 'Where does faith pull more people than beds can show?',
        async build(ctx) {
          const TM = await tourMeta(); const R = await tourRows(); const P = R.filter((r) => hasTag(r, 'pilgrimage') || hasTag(r, 'shrine-dense'));
          const g = (rs) => med(rs.map((r) => r.pt_stays / Math.max(1, r.pt_worship) * 100));
          const Hm = R.filter((r) => r.tourism_archetype === 'hill' && !hasTag(r, 'pilgrimage') && !hasTag(r, 'shrine-dense'));
          const gap = P.filter((r) => r.pt_worship >= 25).map((r) => ({ ...r, ratio: r.pt_stays / r.pt_worship * 100 })).sort((a, b) => a.ratio - b.ratio).slice(0, 12);
          ctx._sel = P; ctx._top = gap;
          return { title: `Pilgrim and shrine markets carry ${num(g(P), 0)} stays per 100 places of worship; leisure hill markets carry ${num(g(Hm), 0)}. Faith crowds sleep off the map`,
            heroes: [{ v: num(P.length), l: 'pilgrim or shrine-dense micro-markets', b: 'pilgrim-lodging test or worship density' }, { v: num(g(P), 0), l: 'stays per 100 places of worship (median)', b: 'mapped stays ÷ mapped worship places' }, { v: `${(g(Hm) / g(P)).toFixed(1)}×`, l: 'more beds per shrine in leisure hill markets', b: `${num(Hm.length)} hill markets without a faith tag` }],
            chain: ['Markets with a faith signal', 'Stays', 'Stays per 100 worship places', 'Lowest ratio = day-trip and dharamshala demand', 'Size with footfall, not beds'],
            body: `<div class="bh">Pilgrim and shrine markets with the fewest stays per 100 places of worship · click a row to see them</div>` + table(['Micro-market', 'District, state', 'Type and tags', 'Worship', 'Stays', 'Per 100'], gap.map((r) => [`<b>${H(r.sd_name)}</b>`, H(r.district + ', ' + r.state), tagHTML(r), num(r.pt_worship), num(r.pt_stays), num(r.ratio, 1)]), { num: [3, 4, 5], click: true }),
            thin: [`Only ${pc(TM.faith_rate, 2)} of India's mapped stays carry a pilgrim-lodging name. Trust-run dharamshalas and ashrams are mostly off the map; this list is where lodging data misses the crowd.`, 'Published temple footfall and festival calendars are the next evidence layer for these markets.'],
            deliv: 'Bed-gap list: markets where demand must be sized from footfall and calendars, not from lodging capacity.',
            take: 'Triangulate here. A lodging-only model would under-size exactly the markets with the sharpest peaks.',
            foot: 'Ratios of mapped places. The gap signals a measurement limit as much as a market feature; both point to the same next step.', cls: 'directional' };
        },
        async view(o, ctx) { await view({ level: 'national', lens: 'm_worship_lakh', ov: { tour: tourFC(ctx._sel) } }); },
        legend: () => `<span><i style="background:${TOURC.pilgrimage};border-radius:50%"></i>pilgrim (lodging test)</span><span><i style="background:${TOURC['shrine-dense']};border-radius:50%"></i>shrine-dense</span> · other colours: primary tag · district fill = worship places per lakh HH`,
        wire(el, o, ctx) { el.querySelectorAll('tr.ck').forEach((tr) => tr.addEventListener('click', () => { const r = ctx._top[Number(tr.dataset.i)]; T.map.flyTo({ center: [r.lon, r.lat], zoom: 11, duration: 1100 }); showMarketPoints(r); })); } },
      { rib: 'Read the season', q: 'When does each kind of market peak and when does it go quiet?',
        async build(ctx) {
          const R = await tourRows(); const CS = await load('clim', 'data/terrain/climate_series.json'); ctx.arch2 = ctx.arch2 || 'hill';
          const sel = R.filter((r) => (ctx.arch2 === 'pilgrimage' ? hasTag(r, 'pilgrimage') : r.tourism_archetype === ctx.arch2) && r.t_adj).sort((a, b) => b.pt_stays - a.pt_stays).slice(0, 12);
          const MON = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
          const wet = (p) => p >= 200, hot = (t) => t >= 33, mild = (t, p) => t >= 15 && t < 30 && p < 100;
          const rows = sel.map((r) => ({ r, c: { t: r.t_adj, pr: r.pr_mm } }));
          const quiet = rows.map((x) => x.c.pr.filter(wet).length); const good = rows.map((x) => x.c.t.filter((t, i) => mild(t, x.c.pr[i])).length);
          const plains = d3.range(12).map((i) => med(Object.values(CS).map((c) => c.t[i])));
          const plainsHot = plains.map((t) => t >= 30); const hotIdx = plainsHot.map((h, i) => (h ? i : -1)).filter((i) => i >= 0);
          const relief = rows.length ? med(rows.map((x) => med(hotIdx.map((i) => plains[i] - x.c.t[i])))) : 0;
          ctx._top = sel;
          return { title: `${title(ctx.arch2)} markets: ${num(med(good), 0)} comfortable months and ${num(med(quiet), 0)} heavy-rain months in the median market${ctx.arch2 === 'hill' ? `, and ${num(relief, 0)}°C cooler than the plains in their ${hotIdx.length} hottest months` : `; plains heat runs ${hotIdx.length} months`}`,
            heroes: [{ v: num(med(good), 0), l: 'comfortable months (15–30°C, < 100 mm)', b: 'NASA POWER 2001-2025 at the stays, lapse-adjusted' }, { v: num(med(quiet), 0), l: 'heavy-rain months (≥ 200 mm)', b: 'same' }, { v: (relief >= 0 ? '−' : '+') + num(Math.abs(relief), 1) + '°C', l: 'vs the plains in plains-hot months', b: 'median market vs median district' }],
            chain: ['Monthly temperature and rain at the stays', 'Grid height → stay height (6.5°C per km)', 'Comfort and wet thresholds', 'Plains heat as the push', 'Season strip per market'],
            body: chips(Object.keys(TOURC).filter((k) => k !== 'leisure stay' && k !== 'shrine-dense').map((k) => ({ id: k, label: title(k), c: TOURC[k] })), ctx.arch2, 'arch2')
              + `<div class="calh"><span></span>${MON.map((m) => `<b>${m}</b>`).join('')}</div><div class="calr"><span>Plains (≥ 30°C)</span>${calRow(plains, (t) => t >= 30 ? '#d04a02' : '#f3efe8')}</div>`
              + rows.map((x) => `<div class="calr"><span title="stays at ${num(x.r.stay_elev_m)} m; reanalysis grid at ${num(x.r.merra_elev_m)} m">${H(x.r.sd_name)}</span>${calRow(x.c.t, (t, i) => wet(x.c.pr[i]) ? '#9cc7d6' : mild(t, x.c.pr[i]) ? '#2e7d5b' : hot(t) ? '#d04a02' : '#e9e4dc')}</div>`).join('')
              + `<div class="note"><i class="sw" style="background:#2e7d5b"></i>comfortable <i class="sw" style="background:#9cc7d6"></i>heavy rain <i class="sw" style="background:#d04a02"></i>≥ 33°C <i class="sw" style="background:#e9e4dc"></i>other</div>`,
            thin: ['This is a climate push-and-pull strip, not a footfall forecast. Festivals, school holidays and long weekends sit on top of it.', 'Reanalysis cells are about 50 km wide; the lapse adjustment moves temperature to the stays\' height but cannot see valley inversions or local rain shadows.'],
            deliv: 'Season strip for every tourism market: the months to stock up and the months to pull back.',
            take: 'When the plains heat up, the hills fill; when the monsoon arrives, the coast empties. Plan stock and vehicles against that rhythm, then tune with sell-out.',
            foot: 'NASA POWER climatology 2001-2025 (MERRA-2) at the median location of each market\'s stays, moved from the grid\'s elevation to the stays\' median elevation (Copernicus DEM GLO-90) at 6.5°C per 1,000 m. Plains row: district points, 1991-2020. Thresholds are planning cut-offs.', cls: 'directional' };
        },
        async view(o, ctx) { await view({ level: 'national', lens: ctx.arch2 === 'hill' ? 'm_elev' : ctx.arch2 === 'beach' ? 'm_monsoon' : 'm_humid', ov: { tour: tourFC(ctx._top) } }); },
        legend: (ctx) => `district fill = ${ctx && ctx.arch2 === 'hill' ? 'elevation where people live' : ctx && ctx.arch2 === 'beach' ? 'June to September rain' : 'months with wet-bulb ≥ 24°C'} · points = markets in the strip`,
        wire(el, o, ctx, rerun) { el.querySelectorAll('[data-arch2]').forEach((b) => b.addEventListener('click', () => { ctx.arch2 = b.dataset.arch2; rerun(); })); } }] });

  // ---------------------------------------------------------------- 3. HOMES BEING BUILT
  const STATE_SLUG = (s) => s.toLowerCase().replace(/&/g, ' ').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  STORIES.push({ id: 'housing', kicker: 'Housing supply, RERA', name: 'Homes being built', q: 'Where is new housing supply registering, and is it delivering?',
    hero: async () => { const R = await load('rera', 'data/stories/rera.json'); return { v: num(R.records), l: `RERA projects mapped, of ${num(R.mohua_total)} registered nationally` }; },
    steps: [
      { rib: 'Count the register', q: 'How much of India\'s registered housing supply can we see, project by project?',
        async build() {
          const R = await load('rera', 'data/stories/rera.json'); const cov = R.coverage.filter((c) => c.mohua_projects > 0).sort((a, b) => b.mohua_projects - a.mohua_projects);
          const seen = sum(R.coverage.filter((c) => c.state !== 'West Bengal'), (c) => Math.min(c.records || 0, c.mohua_projects || c.records || 0));
          const miss = cov.filter((c) => !c.records || c.share_of_mohua < 0.5).slice(0, 4);
          return { title: `${num(R.records)} projects are mapped against ${num(R.mohua_total)} on the national tracker; ${pc(seen / R.mohua_total)} of the country is visible project by project`,
            heroes: [{ v: num(R.records), l: 'projects mapped', b: 'state RERA registers (5 pulled directly) and MoHUA-reconciled aggregators' }, { v: num(R.mohua_total), l: 'registered nationally', b: 'MoHUA RERA tracker API, latest week per state' }, { v: pc(seen / R.mohua_total), l: 'of the national register visible', b: 'capped at each state\'s MoHUA count' }],
            chain: ['Regulator portals and APIs', 'Aggregator exports (CC BY)', 'Reconcile to MoHUA by state', 'District, taluk, point', 'Null where not covered'],
            body: `<div class="bh">Mapped vs national tracker, by state</div>` + bars(cov.slice(0, 16).map((c) => ({ name: c.state, sub: c.records ? `${num(c.records)} mapped · ${(c.provider || '').split(' (')[0].split(',')[0]}` : 'not yet mapped', v: c.mohua_projects, f: c.records ? Math.min(1, c.share_of_mohua) : 0, label: c.records ? pc(Math.min(1, c.share_of_mohua)) : '—', c: c.records ? (c.share_of_mohua >= 0.9 ? '#2e7d5b' : c.share_of_mohua >= 0.5 ? '#eb8c00' : '#d04a02') : '#cfc9bd' })), { rank: false }) + `<div class="note">Bar length = projects on the MoHUA tracker; filled part and label = share mapped here. West Bengal's list includes HIRA-era records, so it is excluded from the visible share.</div>`,
            thin: miss.map((c) => `<b>${H(c.state)}</b>: ${num(c.mohua_projects)} registered, ${c.records ? pc(c.share_of_mohua) + ' mapped' : 'not yet mapped'}.`),
            deliv: 'One national project register with coverage stated per state against the official count.',
            take: 'Gujarat, Madhya Pradesh, Uttar Pradesh and the rest of Telangana are the next pulls; everything shown is reconciled to the regulator.',
            foot: 'MoHUA tracker: dashboard.pmay-urban.gov.in (week of 25 Oct 2026 for most states). Karnataka, Tamil Nadu, Maharashtra, Odisha, Bihar pulled from the regulators on 4 Nov 2026; others from AskRera and reale.in exports under CC BY 4.0.', cls: 'reported' };
        },
        async view() { await view({ level: 'national', lens: 'm_rera' }); } },
      { rib: 'Read the trajectory', q: 'Is registration accelerating or slowing, state by state?',
        async build(ctx) {
          const R = await load('rera', 'data/stories/rera.json'); const ys = R.years; const tot = ys.map((_, i) => sum(Object.values(R.by_state_year), (a) => a[i]));
          const big6 = Object.entries(R.by_state_year).sort((a, b) => d3.sum(b[1]) - d3.sum(a[1])).slice(0, 6);
          const full = ys.filter((y) => y < 2026); const iPk = d3.maxIndex(tot.slice(0, full.length)); const l = full.length - 1;
          const C = ['#d04a02', '#2457a8', '#2e7d5b', '#7a3e9d', '#b5651d', '#13809a'];
          return { title: `Registrations in mapped states peaked in ${ys[iPk]} at ${num(tot[iPk])}; ${ys[l]} closed at ${num(tot[l])}, ${tot[l] >= tot[l - 1] ? 'up' : 'down'} ${pc(Math.abs(tot[l] / tot[l - 1] - 1))} on the year before`,
            heroes: [{ v: num(tot[l]), l: `projects registered in ${ys[l]}`, b: 'registration or approval date' }, { v: num(tot[iPk]), l: `peak year ${ys[iPk]}`, b: 'same' }, { v: num(tot[tot.length - 1]), l: '2026 so far (partial)', b: 'to 4 Nov 2026' }],
            chain: ['Registration date', 'Projects per year', 'By state', '2026 shown partial', 'Read shifts, not levels'],
            body: `<div class="bh">Projects registered per year, mapped states</div>` + vbars(ys.map(String), tot, { partial: (y) => y === '2026', hl: (y) => Number(y) === ys[iPk] })
              + `<div class="bh">Six largest registers</div>` + line(big6.map(([s, a], i) => ({ name: s, xs: ys.map(String), ys: a, c: C[i] })), { h: 170 }),
            thin: ['Tamil Nadu\'s 2022-23 jump is layout registration (plotted sites), not apartments: read kind before reading volume.', 'Dates exist for most records; Kerala and Telangana exports carry none, so they drop out of this chart.'],
            deliv: 'Registration trajectory by state and year, the leading indicator of completions two to four years out.',
            take: 'Volume swings follow rule changes as much as markets. The trajectory within a state is the signal; the level across states is not.',
            foot: 'Counts by registration year. 2026 is partial to 4 Nov 2026 (shaded). Kinds follow each register\'s own categories.', cls: 'reported' };
        },
        async view() { await view({ level: 'national', lens: 'm_rera_3y' }); } },
      { rib: 'Rank within state', q: 'Where is new supply densest for the people who already live there?',
        async build(ctx) {
          const R = await load('rera', 'data/stories/rera.json'); const states = R.coverage.filter((c) => c.records > 500 && c.state !== 'West Bengal').map((c) => c.state);
          ctx.st = ctx.st || 'Maharashtra'; const ds = D_ALL.filter((x) => dstate(x.id) === ctx.st && x.a.rera_residential_per_lakh_hh != null).map((x) => ({ id: x.id, n: dname(x.id), v: x.a.rera_residential_per_lakh_hh, a: x.a })).sort((a, b) => b.v - a.v);
          const ds2 = ds.length ? ds : D_ALL.filter((x) => dstate(x.id) === ctx.st && x.a.rera_projects != null).map((x) => ({ id: x.id, n: dname(x.id), v: x.a.rera_projects / x.a.hh2020_est * 1e5, a: x.a })).sort((a, b) => b.v - a.v);
          const m = med(ds2.map((d) => d.v)); ctx._ds = ds2; const kindKnown = ds.length > 0;
          return { title: ds2.length ? `In ${ctx.st}, ${ds2[0].n} registers ${num(ds2[0].v, 0)} ${kindKnown ? 'residential ' : ''}projects per lakh households, ${num(ds2[0].v / Math.max(m, 0.01), 1)}× the state median` : `${ctx.st}: no district-level records yet`,
            heroes: ds2.length ? [{ v: num(ds2[0].v, 0), l: `${ds2[0].n}, per lakh HH`, b: 'projects ÷ WorldPop households' }, { v: num(m, 1), l: 'state median district', b: 'same' }, { v: num(sum(ds2, (d) => d.a.rera_projects_3y)), l: 'registered 2024-26', b: 'registration date' }] : [],
            chain: ['Projects by district', kindKnown ? 'Residential only' : 'All kinds (kind not published)', 'Per lakh resident households', 'Rank inside the state', 'Plotted share alongside'],
            body: chips(states.map((s) => ({ id: s, label: s })), ctx.st, 'st') + bars(ds2.slice(0, 12).map((d) => ({ name: d.n, sub: `${num(d.a.rera_projects)} projects · ${d.a.rera_kind_known ? pc(d.a.rera_plotted / d.a.rera_kind_known) + ' plotted' : 'kind n/a'} · ${num(d.a.rera_projects_3y)} since 2024`, v: d.v, label: num(d.v, 0) })), { click: true }),
            thin: ds2.slice(-3).reverse().map((d) => `<b>${H(d.n)}</b>: ${num(d.v, 1)} per lakh households; supply is not following the people here.`),
            deliv: 'Within-state supply ranking with kind mix, the input to any housing-led category plan (paints, fittings, durables).',
            take: 'Compare districts inside a state, never across states: registration rules differ more than markets do.',
            foot: 'Per lakh WorldPop 2020 households. Ranks are within-state only by design.', cls: 'calculated' };
        },
        async view(o, ctx) { await view({ level: 'district', state: ctx.st, lens: 'm_rera_res_lakh' }); T.S.district = null; },
        wire(el, o, ctx, rerun) { el.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => { ctx.st = b.dataset.st; rerun(); })); el.querySelectorAll('.sb').forEach((b) => b.addEventListener('click', () => { const d = ctx._ds[Number(b.dataset.i)]; T.selectDistrict(d.id); })); } },
      { rib: 'Watch delivery', q: 'Where are completion dates slipping, and how far?',
        async build(ctx) {
          const R = await load('rera', 'data/stories/rera.json'); const st = Object.entries(R.delay).filter(([, d]) => d.n >= 100).map(([s, d]) => ({ s, ...d, sh: d.pushed / d.n })).sort((a, b) => b.sh - a.sh);
          const ds = D_ALL.filter((x) => x.a.rera_pushed_share != null).map((x) => ({ id: x.id, n: dname(x.id), s: dstate(x.id), v: x.a.rera_pushed_share, d: x.a.rera_pushed_median_days, p: x.a.rera_projects })).sort((a, b) => b.v - a.v);
          const mh = R.delay['Maharashtra']; ctx._ds = ds;
          const pts = await load('rpm', 'data/stories/rera_pts_maharashtra.json'); ctx._pts = pts;
          return { title: `In Maharashtra ${pc(mh.pushed / mh.n)} of dated projects have pushed their completion; the median slip is ${num(mh.median_days / 30.4, 0)} months`,
            heroes: [{ v: pc(mh.pushed / mh.n), l: 'Maharashtra projects pushed later', b: 'original vs published due date' }, { v: num(mh.median_days / 30.4, 0) + ' mo', l: 'median slip among them', b: 'same' }, { v: num(ds.length), l: 'districts with ≥ 20 dated projects', b: 'aggregator fields joined by RERA id' }],
            chain: ['Original due date', 'Published due date', 'Days pushed', 'Share pushed by district', 'Slip as a delivery-risk flag'],
            body: `<div class="bh">States with ≥ 100 dated projects</div>` + bars(st.map((x) => ({ name: x.s, sub: `${num(x.n)} dated · median slip ${num(x.median_days / 30.4, 0)} months`, v: x.sh, label: pc(x.sh) })), { rank: false }) + `<div class="bh">Districts with the most slippage</div>` + table(['District', 'State', 'Pushed', 'Median slip', 'Projects'], ds.slice(0, 10).map((d) => [`<b>${H(d.n)}</b>`, H(d.s), pc(d.v), d.d == null ? '<span class="k">too few pushed</span>' : num(d.d / 30.4, 0) + ' mo', num(d.p)]), { num: [2, 3, 4], click: true }),
            thin: ['Only registers that publish both dates can show slippage; Karnataka publishes extensions instead, Tamil Nadu neither.', 'A pushed date includes legitimate extensions (COVID-era orders); read it as risk, not failure.'],
            deliv: 'Delivery-risk map: completion slippage by district, with every project point on the map in Maharashtra and Tamil Nadu.',
            take: 'Where slippage is high, demand for fit-out and durables arrives later than registrations suggest. Lag the plan accordingly.',
            foot: 'Pushed = published due date later than original due date, among projects with both (Maharashtra via AskRera fields joined to MahaRERA certificates). Points: validated site coordinates.', cls: 'calculated' };
        },
        async view(o, ctx) { await view({ level: 'national', lens: 'm_rera_pushed', ov: { rera: fc(ctx._pts.map((p) => ptF(p[0], p[1], { k: p[2], y: p[3], name: p[4], c: KINDC[p[2]] }))) } }); },
        legend: () => KINDL.map((l, i) => `<span><i style="background:${KINDC[i]};border-radius:50%"></i>${l}</span>`).join(''),
        wire(el, o, ctx) { el.querySelectorAll('tr.ck').forEach((tr) => tr.addEventListener('click', () => T.selectDistrict(ctx._ds[Number(tr.dataset.i)].id))); } }] });

  // ---------------------------------------------------------------- 4. THE D2C CITY
  const CITY = { mumbai: 'Mumbai and Navi Mumbai', pune: 'Pune', bengaluru: 'Bengaluru', chennai: 'Chennai', hyderabad: 'Hyderabad' };
  async function hexData(city) {
    const H9 = await load('hex_' + city, `data/terrain/hex/${city}.json`); const pin = await load('pinix', 'data/pin_index.json');
    const c = H9.cols; const rows = Object.entries(H9.hex).map(([k, r]) => { const o = Object.fromEntries(c.map((x, i) => [x, r[i]])); o.h = k; o.po = o.pin && pin[String(Math.round(o.pin)).padStart(6, '0')] ? pin[String(Math.round(o.pin)).padStart(6, '0')][1] : ''; o.pin = o.pin ? String(Math.round(o.pin)).padStart(6, '0') : ''; return o; });
    return { rows, bbox: [[H9.bbox[0], H9.bbox[1]], [H9.bbox[2], H9.bbox[3]]] };
  }
  const hexFC = (rows, val, q) => { const vs = rows.map(val).filter((v) => v > 0).sort((a, b) => a - b); const qs = [0.2, 0.4, 0.6, 0.8].map((p) => d3.quantile(vs, p));
    return fc(rows.map((r) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [h3.cellToBoundary(r.h, true)] }, properties: { c: HEXRAMP[d3.bisect(qs, val(r))], q: q ? (q(r) ? 1 : 0) : 1, hh: Math.round(r.hh || 0), soc: r.societies, gro: r.grocery, ele: r.electronics, rera: r.rera, pin: r.pin, po: r.po } }))); };
  const cityChips = (ctx) => chips(Object.entries(CITY).map(([k, l]) => ({ id: k, label: l })), ctx.city, 'city');
  STORIES.push({ id: 'd2c', kicker: 'D2C demand pockets and routing', name: 'The D2C city', q: 'Which blocks of a metro should a direct-to-home service start with?',
    hero: async () => { const m = await load('hexmeta', 'data/terrain/hex/meta.json'); return { v: cr(sum(Object.values(m.cities), (c) => c.households)), l: `households mapped block by block across ${Object.keys(m.cities).length} metros` }; },
    steps: [
      { rib: 'Map household load', q: 'Where do households concentrate, block by block?',
        async build(ctx) {
          ctx.city = ctx.city || 'mumbai'; const { rows, bbox } = await hexData(ctx.city); ctx._rows = rows; ctx._bbox = bbox;
          const s = rows.slice().sort((a, b) => b.hh - a.hh); const tot = sum(s, (r) => r.hh); let acc = 0, k = 0; while (acc < tot / 2 && k < s.length) acc += s[k++].hh;
          const q4 = s.slice(0, Math.ceil(s.length / 4)); const shQ4 = sum(q4, (r) => r.hh) / tot;
          const bandsE = [0, 250, 500, 1000, 2000, Infinity], bl = ['< 250', '250–500', '500–1k', '1k–2k', '2k+']; const bv = bl.map((_, i) => sum(rows.filter((r) => r.hh >= bandsE[i] && r.hh < bandsE[i + 1]), (r) => r.hh));
          return { title: `${pc(shQ4)} of ${CITY[ctx.city]}'s ${cr(tot)} households sit in a quarter of its blocks; half sit in ${pc(k / rows.length)}`,
            heroes: [{ v: cr(tot), l: 'households (2020, modelled)', b: 'WorldPop × Census HH size, placed by building footprint' }, { v: num(rows.length), l: 'blocks of 0.105 km² (H3 res 9)', b: 'Overture buildings 2026-10' }, { v: pc(shQ4), l: 'of households in the densest quarter', b: 'sorted blocks' }],
            chain: ['Overture building footprints', 'Pixel households (WorldPop)', 'Allocated by footprint share', 'H3 blocks', 'Load bands'],
            body: cityChips(ctx) + `<div class="bh">Households by block load (households per block)</div>` + vbars(bl, bv, { c: '#d04a02', yf: (t) => t ? (t >= 1e5 ? cr(t) : num(t)) : '0' }),
            thin: ['Floors are recorded for under 1% of buildings in Overture India, so tall and low blocks with the same footprint read alike. Treat towers as under-counted.'],
            deliv: 'Block-level residential load map for the city.',
            take: 'Demand is lumpy. A quarter of the blocks is most of the city; routes should be cut around them.',
            foot: 'Dasymetric allocation: each 1 km WorldPop cell\'s households spread over its buildings by footprint area. Directional: ±30% at block level.', cls: 'directional' };
        },
        async view(o, ctx) { await view({ level: 'national', bbox: ctx._bbox, ov: { hex: hexFC(ctx._rows, (r) => r.hh) } }); },
        legend: () => HEXRAMP.map((c, i) => `<span><i style="background:${c}"></i>${['lowest', '', 'mid', '', 'highest'][i]}</span>`).join('') + ' households per block (city quintiles)',
        wire(el, o, ctx, rerun) { el.querySelectorAll('[data-city]').forEach((b) => b.addEventListener('click', () => { ctx.city = b.dataset.city; rerun(); })); } },
      { rib: 'Qualify the pockets', q: 'Which pockets combine load, wealth and organised housing?',
        async build(ctx) {
          ctx.city = ctx.city || 'mumbai'; const { rows, bbox } = await hexData(ctx.city); ctx._rows = rows; ctx._bbox = bbox; ctx.minHH = ctx.minHH || 800; ctx.rwiP = ctx.rwiP != null ? ctx.rwiP : 50; ctx.org = ctx.org == null ? 1 : ctx.org;
          const rw = rows.map((r) => r.rwi).filter((v) => v != null).sort((a, b) => a - b); const rcut = d3.quantile(rw, ctx.rwiP / 100);
          const a = rows.filter((r) => r.hh >= ctx.minHH), b = a.filter((r) => r.rwi != null && r.rwi >= rcut), c = b.filter((r) => (r.societies || 0) + (r.rera || 0) >= ctx.org);
          ctx._q = new Set(c.map((r) => r.h)); const tot = sum(rows, (r) => r.hh); const qhh = sum(c, (r) => r.hh);
          return { title: `${num(c.length)} of ${num(rows.length)} blocks qualify, holding ${cr(qhh)} households, ${pc(qhh / tot)} of ${CITY[ctx.city]}`,
            heroes: [{ v: num(c.length), l: 'qualifying blocks', b: 'your three thresholds' }, { v: cr(qhh), l: 'households in them', b: 'modelled' }, { v: pc(qhh / tot), l: 'of the city\'s households', b: 'qualifying ÷ all' }],
            chain: ['All blocks', `≥ ${num(ctx.minHH)} households`, `Wealth ≥ city P${ctx.rwiP}`, `≥ ${ctx.org} society / RERA project`, 'Activation pockets'],
            body: cityChips(ctx) + `<div class="sctl">${slider('qH', 'Households per block, at least', 200, 3000, 100, ctx.minHH, num)}${slider('qR', 'Wealth percentile within the city, at least', 0, 90, 10, ctx.rwiP)}${slider('qO', 'Societies or RERA projects, at least', 0, 5, 1, ctx.org)}</div>`
              + funnel([{ n: rows.length, label: 'blocks in the city', c: '#cfc9bd' }, { n: a.length, label: 'pass household load', c: '#f7c389' }, { n: b.length, label: 'pass wealth', c: '#eb8c00' }, { n: c.length, label: 'have organised housing', c: '#d04a02' }]),
            thin: ['Society names come from mapped listings (Overture apartments and property managers); many gated communities are missing. RERA points fill the gap only in Mumbai, Pune and Chennai.'],
            deliv: 'Society and pocket activation universe with the rules on the page.',
            take: 'The funnel makes the trade-off visible: each threshold you raise buys focus and costs reach.',
            foot: 'Wealth = Meta RWI 2021 of the block\'s 1 km cells, ranked within the city. Thresholds are yours.', cls: 'scenario' };
        },
        async view(o, ctx) { await view({ level: 'national', bbox: ctx._bbox, ov: { hex: hexFC(ctx._rows, (r) => r.hh, (r) => ctx._q.has(r.h)) } }); },
        legend: () => 'Bright blocks qualify; faded blocks do not · colour = households',
        wire(el, o, ctx, rerun) { el.querySelectorAll('[data-city]').forEach((b) => b.addEventListener('click', () => { ctx.city = b.dataset.city; rerun(); })); [['qH', 'minHH'], ['qR', 'rwiP'], ['qO', 'org']].forEach(([id, k]) => { const r = el.querySelector('#' + id); r.addEventListener('input', () => { el.querySelector('#' + id + 'V').textContent = id === 'qH' ? num(Number(r.value)) : r.value; }); r.addEventListener('change', () => { ctx[k] = Number(r.value); rerun(); }); }); } },
      { rib: 'Name the pockets', q: 'Where exactly should activation start?',
        async build(ctx) {
          ctx.city = ctx.city || 'mumbai'; const { rows, bbox } = await hexData(ctx.city); ctx._rows = rows; ctx._bbox = bbox;
          if (!ctx._q) { const rw = rows.map((r) => r.rwi).filter((v) => v != null).sort((a, b) => a - b); const rc = d3.quantile(rw, 0.5); ctx._q = new Set(rows.filter((r) => r.hh >= 800 && r.rwi >= rc && (r.societies || 0) + (r.rera || 0) >= 1).map((r) => r.h)); }
          const q = rows.filter((r) => ctx._q.has(r.h)); const byPin = {}; q.forEach((r) => { const k = r.pin || '—'; if (!byPin[k]) byPin[k] = { pin: k, po: r.po, hh: 0, n: 0, soc: 0, gro: 0, ele: 0, rera: 0, h: [] }; const b = byPin[k]; b.hh += r.hh; b.n++; b.soc += r.societies || 0; b.gro += r.grocery || 0; b.ele += r.electronics || 0; b.rera += r.rera || 0; b.h.push(r.h); });
          const P = Object.values(byPin).sort((a, b) => b.hh - a.hh); ctx._P = P.slice(0, 12);
          const owner = T.isOwner(); let ws = null; if (owner) { const nn = nnIndex(T.ownerStores().map((s) => [s[0], s[1]])); const far = q.filter((r) => { const [la, lo] = h3.cellToLatLng(r.h); return nn(lo, la) > 2; }); ws = { n: far.length, hh: sum(far, (r) => r.hh) }; }
          return { title: `${num(P.length)} postal areas hold the qualifying blocks; the top three, ${P.slice(0, 3).map((p) => p.po.replace(/ (S\.O|H\.O|B\.O)\.?$/, '') || p.pin).join(', ')}, carry ${pc(sum(P.slice(0, 3), (p) => p.hh) / Math.max(1, sum(P, (p) => p.hh)))} of them`,
            heroes: [{ v: num(P.length), l: 'postal areas with qualifying blocks', b: 'block → PIN by its 1 km cells' }, { v: cr(sum(P.slice(0, 12), (p) => p.hh)), l: 'households in the top 12', b: 'modelled' }, owner && ws ? { v: cr(ws.hh), l: 'of them beyond 2 km of a listed store', b: 'owner LFR universe' } : { v: num(sum(P, (p) => p.soc)), l: 'listed societies in them', b: 'Overture places' }],
            chain: ['Qualifying blocks', 'Grouped by PIN', 'Households, societies, outlets', 'Ranked by households', 'Named start list'],
            body: cityChips(ctx) + table(['PIN · post office', 'Blocks', 'Households', 'Societies', 'Grocery', 'Electronics', 'RERA'], ctx._P.map((p) => [`<b>${H(p.pin)}</b> ${H(p.po)}`, num(p.n), num(p.hh), num(p.soc), num(p.gro), num(p.ele), num(p.rera)]), { num: [1, 2, 3, 4, 5, 6], click: true }),
            thin: ['Grocery and electronics counts show who already serves the pocket; a pocket with high load and few outlets is under-served, not unattractive.'],
            deliv: 'Named start list: postal areas and their blocks, with households, societies and existing outlets.',
            take: 'Start where load, wealth and organised housing coincide, then let delivery data re-rank the list within a month.',
            foot: 'Uses the thresholds from the previous step (defaults: ≥ 800 households, wealth ≥ city median, ≥ 1 society or RERA project).', cls: 'scenario' };
        },
        async view(o, ctx) { await view({ level: 'national', bbox: ctx._bbox, ov: { hex: hexFC(ctx._rows, (r) => r.hh, (r) => ctx._q.has(r.h)), sup: T.isOwner() ? fc(T.ownerStores().map((s) => ptF(s[0], s[1], {}))) : EMPTY } }); },
        legend: () => 'Bright = qualifying blocks · black dots = listed stores (owner view)',
        wire(el, o, ctx, rerun) { el.querySelectorAll('[data-city]').forEach((b) => b.addEventListener('click', () => { ctx.city = b.dataset.city; ctx._q = null; rerun(); })); el.querySelectorAll('tr.ck').forEach((tr) => tr.addEventListener('click', () => { const p = ctx._P[Number(tr.dataset.i)]; const ll = p.h.map((h) => h3.cellToLatLng(h)); const lo = ll.map((x) => x[1]), la = ll.map((x) => x[0]); T.map.fitBounds([[d3.min(lo) - 0.01, d3.min(la) - 0.01], [d3.max(lo) + 0.01, d3.max(la) + 0.01]], { padding: 40, duration: 1000 }); })); } },
      { rib: 'See what is coming', q: 'Where is new supply about to add households?',
        async build(ctx) {
          ctx.city = ctx.city || 'mumbai'; const { rows, bbox } = await hexData(ctx.city); ctx._rows = rows; ctx._bbox = bbox;
          const has = sum(rows, (r) => r.rera) > 0; const r3 = rows.filter((r) => r.rera_3y > 0);
          const byPin = {}; r3.forEach((r) => { const k = r.pin || '—'; const b = byPin[k] || (byPin[k] = { pin: r.pin, po: r.po, n: 0, r3: 0, all: 0, hh: 0, h: [] }); b.n++; b.r3 += r.rera_3y; b.all += r.rera; b.hh += r.hh || 0; b.h.push(r.h); });
          ctx._r3 = Object.values(byPin).sort((a, b) => b.r3 - a.r3).slice(0, 12);
          const stSlug = ctx.city === 'chennai' ? 'tamil-nadu' : (ctx.city === 'mumbai' || ctx.city === 'pune') ? 'maharashtra' : null;
          ctx._pts = stSlug ? (await load('rp_' + stSlug, `data/stories/rera_pts_${stSlug}.json`)).filter((p) => p[0] >= bbox[0][0] && p[0] <= bbox[1][0] && p[1] >= bbox[0][1] && p[1] <= bbox[1][1]) : [];
          const new3 = sum(rows, (r) => r.rera_3y), all = sum(rows, (r) => r.rera);
          return { title: has ? `${num(all)} RERA projects sit inside ${CITY[ctx.city]}'s blocks; ${num(new3)} registered since 2024, led by PIN ${ctx._r3[0] ? ctx._r3[0].pin + ' ' + ctx._r3[0].po + ' (' + num(ctx._r3[0].r3) + ')' : '—'}` : `${CITY[ctx.city]}: point-level RERA is not published for this state yet`,
            heroes: has ? [{ v: num(all), l: 'RERA projects with validated points', b: 'regulator coordinates, checked against the stated district' }, { v: num(new3), l: 'registered 2024-26', b: 'registration date' }, { v: num(r3.length), l: 'blocks receiving them', b: 'H3 res 9' }] : [{ v: '—', l: 'project points', b: ctx.city === 'bengaluru' ? 'Karnataka publishes taluk, not coordinates' : 'Telangana not yet pulled' }],
            chain: ['Registered projects', 'Validated site point', 'Block it falls in', 'Registered since 2024', 'Pockets in formation'],
            body: cityChips(ctx) + (has ? table(['PIN · post office', 'Blocks', 'Since 2024', 'All RERA in them', 'Households now'], ctx._r3.map((r) => [`<b>${H(r.pin)}</b> ${H(r.po)}`, num(r.n), num(r.r3), num(r.all), num(r.hh)]), { num: [1, 2, 3, 4], click: true }) : `<div class="empty">No point-level project data for this city. Taluk-level counts are in the Housing story.</div>`),
            thin: has ? ['New projects in blocks with few households today are tomorrow\'s pockets: they will not show in household maps for two to four years.'] : ['The fix is a pull, not a model: Karnataka\'s project pages carry addresses that can be geocoded.'],
            deliv: 'Forward pocket list: blocks where registered supply will add households next.',
            take: 'Pair today\'s load with tomorrow\'s supply and the activation map stops lagging the city.',
            foot: 'Maharashtra points: MahaRERA certificates, kept only where the point falls in the stated district. Tamil Nadu: regulator coordinates with format repair checked against the registration-code district.', cls: 'reported' };
        },
        async view(o, ctx) { await view({ level: 'national', bbox: ctx._bbox, ov: { hex: hexFC(ctx._rows, (r) => r.hh, (r) => r.rera_3y > 0), rera: fc(ctx._pts.map((p) => ptF(p[0], p[1], { k: p[2], y: p[3], name: p[4], c: KINDC[p[2]] }))) } }); },
        legend: () => KINDL.map((l, i) => `<span><i style="background:${KINDC[i]};border-radius:50%"></i>${l}</span>`).join('') + ' · bright blocks have 2024-26 projects',
        wire(el, o, ctx, rerun) { el.querySelectorAll('[data-city]').forEach((b) => b.addEventListener('click', () => { ctx.city = b.dataset.city; rerun(); })); el.querySelectorAll('tr.ck').forEach((tr) => tr.addEventListener('click', () => { const r = ctx._r3[Number(tr.dataset.i)]; const ll = r.h.map((h) => h3.cellToLatLng(h)); const lo = ll.map((x) => x[1]), la = ll.map((x) => x[0]); T.map.fitBounds([[d3.min(lo) - 0.01, d3.min(la) - 0.01], [d3.max(lo) + 0.01, d3.max(la) + 0.01]], { padding: 40, duration: 1000 }); })); } }] });

  // ---------------------------------------------------------------- 5. WHERE WEALTH LIVES
  STORIES.push({ id: 'wealth', kicker: 'Consumption and spend', name: 'Where India\'s wealth lives', q: 'Where do India\'s upper-wealth households live, and where is spending moving?',
    hero: async () => { const s = D_ALL.map((x) => x.a.affluent_hh || 0).sort((a, b) => b - a); const t = d3.sum(s); let acc = 0, k = 0; while (acc < t / 2) acc += s[k++]; return { v: num(k), l: 'districts hold half of India\'s upper-wealth households' }; },
    steps: [
      { rib: 'Read the ladder', q: 'How are India\'s households spread across wealth bands?',
        async build() {
          const L = [1, 2, 3, 4, 5].map((q) => IND[`ladder_q${q}_hh`] || 0); const t = d3.sum(L);
          const arch = Object.entries(IND.archetype_hh || {}).sort((a, b) => b[1] - a[1]);
          return { title: `${cr(IND.hh2020_est)} households; ${cr(IND.affluent_hh)} sit in the national top wealth band, and ${pc((arch[0] || [0, 0])[1] / IND.hh2020_est)} live in ${(arch[0] || [''])[0].toLowerCase()} districts`,
            heroes: [{ v: cr(IND.hh2020_est), l: 'households, 2020', b: 'WorldPop 2020 ÷ Census 2011 household size' }, { v: cr(IND.affluent_hh), l: 'upper-wealth households', b: 'top national quintile of Meta RWI, by population' }, { v: num(IND.lfr_stores), l: 'listed MT/RSS stores serving them', b: 'LFR universe, Sep 2026 (aggregate)' }],
            chain: ['4.01M cells', 'Meta relative wealth per cell', 'National population quintiles', 'Households per band', 'Summed to any unit'],
            body: `<div class="bh">Households by archetype</div>` + bars(arch.map(([k, v]) => ({ name: k, v, label: cr(v), c: T.ARCHC[k] })), { rank: false }),
            thin: ['The top band is relative to India, not an income line: a top-band household in Bihar and in Bengaluru are not the same customer.'],
            deliv: 'Wealth ladder at every level from India to PIN, summed from the same cells.',
            take: 'Mass sits in rural and transitional districts; the premium sits in a few metros. One plan cannot serve both.',
            foot: 'Meta / CEGA Relative Wealth Index 2021 (asset-based, DHS-calibrated) on WorldPop 2020 1 km cells; quintiles are population-weighted for India.', cls: 'model estimate' };
        },
        async view() { await view({ level: 'national', lens: 'ladder' }); } },
      { rib: 'Measure concentration', q: 'How few districts hold the affluent?',
        async build() {
          const s = D_ALL.map((x) => ({ id: x.id, v: x.a.affluent_hh || 0 })).sort((a, b) => b.v - a.v); const t = d3.sum(s, (x) => x.v);
          let acc = 0, k = 0; while (acc < t / 2) acc += s[k++].v; let a2 = 0, k8 = 0; while (a2 < t * 0.8) a2 += s[k8++].v;
          const cum = []; let c = 0; s.forEach((x, i) => { c += x.v; if (i % 10 === 0 || i === s.length - 1) cum.push([i + 1, c / t]); });
          return { title: `${k} of ${s.length} districts hold half of India's upper-wealth households; ${k8} hold four-fifths`,
            heroes: [{ v: num(k), l: 'districts for 50%', b: 'districts ranked by upper-wealth households' }, { v: num(k8), l: 'districts for 80%', b: 'same' }, { v: pc(s[0].v / t), l: `in ${dname(s[0].id)} alone`, b: 'same' }],
            chain: ['Upper-wealth households', 'Rank 780 districts', 'Cumulative share', '50% and 80% marks', 'Named top 12'],
            body: line([{ name: 'Cumulative share', xs: cum.map((x) => String(x[0])), ys: cum.map((x) => x[1] * 100), c: '#d04a02' }], { h: 140, yf: (v) => v + '%', marks: [{ x: String(cum.find((x) => x[0] >= k)[0]), t: '50%' }] }) + bars(s.slice(0, 12).map((x) => ({ name: dname(x.id), sub: dstate(x.id), v: x.v, label: cr(x.v) })), { click: true }),
            thin: ['Concentration cuts both ways: the long tail of 700 districts holds a fifth of the affluent, spread thin, which is where distance to a store matters most.'],
            deliv: 'Affluence concentration curve and the named districts that carry it.',
            take: `A national premium launch is a ${k}-district launch. Everything after that is a reach problem.`,
            foot: 'Upper-wealth = households in cells in India\'s top population-weighted RWI quintile.', cls: 'model estimate', _s: s };
        },
        async view() { await view({ level: 'national', lens: 'm_q5' }); },
        wire(el, o) { el.querySelectorAll('.sb').forEach((b) => b.addEventListener('click', () => T.selectDistrict(o._s[Number(b.dataset.i)].id))); } },
      { rib: 'Follow the trajectory', q: 'Is spending accelerating, and where is the growth coming from?',
        async build() {
          const N = await load('ns', 'data/stories/national_series.json'); const p = N.phonepe, v = N.vahan;
          const q = p.x, a = p.amount; const yoy = a.length > 4 ? a[a.length - 1] / a[a.length - 5] - 1 : null;
          const m = v.x, car = v.car, tw = v.two_wheeler; const ttm = (arr, k) => d3.sum(arr.slice(arr.length - 12 - k, arr.length - k));
          const carY = ttm(car, 0) / ttm(car, 12) - 1, twY = ttm(tw, 0) / ttm(tw, 12) - 1;
          const pp = IND.archetype_phonepe_delta || {}, ppT = d3.sum(Object.values(pp));
          return { title: `Digital payments value in ${q[q.length - 1]} is ${yoy != null ? (yoy >= 0 ? 'up ' : 'down ') + pc(Math.abs(yoy)) : 'shown'} on ${q[q.length - 5]}; car registrations ${carY >= 0 ? 'up' : 'down'} ${pc(Math.abs(carY))} and two-wheelers ${twY >= 0 ? 'up' : 'down'} ${pc(Math.abs(twY))} over the last twelve months`,
            heroes: [{ v: inr(a[a.length - 1]), l: `PhonePe value, ${q[q.length - 1]}`, b: 'PhonePe Pulse, all districts' }, { v: (carY >= 0 ? '+' : '') + pc(carY), l: 'cars, trailing 12 months', b: 'VAHAN, matched windows' }, { v: (twY >= 0 ? '+' : '') + pc(twY), l: 'two-wheelers, trailing 12 months', b: 'VAHAN, matched windows' }],
            chain: ['District series', 'Summed to India', 'Matched 12-month windows', 'Share of the added value by archetype', 'Growth pools'],
            body: `<div class="bh">PhonePe transaction value per quarter (₹, all types)</div>` + line([{ name: 'PhonePe value', xs: q, ys: a, c: '#d04a02' }], { h: 130, yf: (t) => (t / 1e12).toFixed(0) + 'L Cr', xf: (t) => t.replace('-Q', ' Q') })
              + `<div class="bh">Vehicle registrations per month</div>` + line([{ name: 'Two-wheelers', xs: m, ys: tw, c: '#2457a8' }, { name: 'Cars', xs: m, ys: car.map((x) => x * 4), c: '#d04a02', dash: true }], { h: 130, yf: (t) => (t / 1e5).toFixed(0) + 'L' }) + `<div class="note">Cars drawn at 4× scale to share the axis.</div>`
              + `<div class="bh">Who added last year's PhonePe value</div>` + bars(Object.entries(pp).sort((x, y) => y[1] - x[1]).map(([k, val]) => ({ name: k, v: val, label: pc(val / ppT), c: T.ARCHC[k] })), { rank: false }),
            thin: ['PhonePe includes person-to-person transfers and is one platform: read the slope, not the level.', 'VAHAN counts registrations at the RTO, not where the buyer lives; metros pull registrations from their hinterland.'],
            deliv: 'Spend trajectories with growth pools by archetype.',
            take: 'The level of wealth is metro; the growth in spend is spread wider. Distribution has to follow the slope.',
            foot: 'PhonePe Pulse 2018Q1-2026Q2; VAHAN via India Data Portal to 2026-09; growth pools = share of national absolute change.', cls: 'calculated' };
        },
        async view() { await view({ level: 'national', lens: 'growth' }); } },
      { rib: 'Find the under-served', q: 'Where do affluent households live far from a listed store?',
        async build() {
          const s = D_ALL.filter((x) => x.a.whitespace_lfr_affluent_hh != null).map((x) => ({ id: x.id, v: x.a.whitespace_lfr_affluent_hh, sh: x.a.affluent_hh > 0 ? x.a.whitespace_lfr_affluent_hh / x.a.affluent_hh : null, a: x.a })).sort((a, b) => b.v - a.v);
          const t = d3.sum(s, (x) => x.v), ta = d3.sum(D_ALL, (x) => x.a.affluent_hh || 0);
          return { title: `${cr(t)} upper-wealth households, ${pc(t / ta)} of them, live more than 5 km from any listed MT or RSS store; ${dname(s[0].id)} alone has ${cr(s[0].v)}`,
            heroes: [{ v: cr(t), l: 'upper-wealth HH beyond 5 km of a store', b: 'cells > 5 km from the nearest LFR store' }, { v: pc(t / ta), l: 'of all upper-wealth households', b: 'same ÷ total' }, { v: num(IND.lfr_stores), l: 'stores in the universe', b: 'MT and RSS, hand-verified Sep 2026' }],
            chain: ['Store points', 'Distance per 1 km cell', '> 5 km', 'Upper-wealth households there', 'White space by district'],
            body: bars(s.slice(0, 12).map((x) => ({ name: dname(x.id), sub: `${dstate(x.id)} · ${pc(x.sh)} of its affluent`, v: x.v, label: cr(x.v) })), { click: true }),
            thin: [(() => { const NW = /Delhi|Punjab|Haryana|Rajasthan|Uttar Pradesh|Gujarat|Chandigarh|Himachal|Uttarakhand|Jammu/; const nw = s.slice(0, 12).filter((x) => NW.test(dstate(x.id))).map((x) => dname(x.id)); return `The store universe is deepest in the South and East.${nw.length ? ` ${nw.length} of the top 12 here sit in the North and West (${nw.slice(0, 4).join(', ')}): read them as a gap in the list first and the market second.` : ''}`; })(), 'A 5 km straight line ignores rivers, rail lines and traffic; dense metros need a smaller radius.'],
            deliv: 'White-space list: affluent households beyond a store\'s reach, by district, micro-market and PIN.',
            take: 'White space is where wealth and distance meet. It is the shortlist for new stores, franchise partners or quick-commerce reach.',
            foot: '5 km straight-line catchment, stated. Team view uses aggregate counts; store-level points stay in the owner view.', cls: 'directional', _s: s };
        },
        async view() { await view({ level: 'national', lens: 'm_ws_share' }); },
        wire(el, o) { el.querySelectorAll('.sb').forEach((b) => b.addEventListener('click', () => T.selectDistrict(o._s[Number(b.dataset.i)].id))); } }] });

  // ---------------------------------------------------------------- 6. HEAT AND THIRST
  STORIES.push({ id: 'heat', kicker: 'Climate, cooling and beverages', name: 'Heat and thirst', q: 'Where does heat drive demand for water, cooling and cold drinks?',
    hero: async () => { const h = sum(D_ALL.filter((x) => (x.a.clim_humid_heat_months || 0) >= 6), (x) => x.a.hh2020_est); return { v: cr(h), l: 'households live with six or more humid-heat months a year' }; },
    steps: [
      { rib: 'Type the heat', q: 'Where is heat dry and where is it humid?',
        async build() {
          const by = {}; D_ALL.forEach((x) => { const k = x.a.clim_heat_type || 'not classified'; by[k] = (by[k] || 0) + (x.a.hh2020_est || 0); });
          const t = d3.sum(Object.values(by));
          return { title: `${pc((by['humid heat'] || 0) / t)} of households live with humid heat, ${pc((by['dry heat'] || 0) / t)} with dry heat and ${pc((by['dry then humid'] || 0) / t)} with both in turn`,
            heroes: Object.entries(by).filter(([k]) => k !== 'not classified').sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => ({ v: cr(v), l: k + ' households', b: 'NASA POWER monthly normals' })),
            chain: ['Monthly dry-bulb and wet-bulb', 'Hottest month gap', 'Peak wet-bulb', 'Heat type rule', 'Households by type'],
            body: bars(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ name: title(k), v, label: cr(v), c: T.HEATC[k] || '#cfc9bd' })), { rank: false }),
            thin: ['Coastal humid heat and the inland dry belt need different products: hydration and cooling sell on wet-bulb, not on temperature.'],
            deliv: 'Heat-type map for every district.',
            take: 'Humid heat is the larger exposure by households. Cooling and beverage plans built on temperature alone misread it.',
            foot: 'Rule in Method: dry where hottest-month dry-bulb minus wet-bulb ≥ 7°C with dry-bulb ≥ 30°C; humid where peak wet-bulb ≥ 25°C; both in turn where both hold.', cls: 'directional' };
        },
        async view() { await view({ level: 'national', lens: 'm_heat' }); } },
      { rib: 'Count the months', q: 'How many households live with long humid-heat seasons?',
        async build() {
          const g = d3.range(0, 13).map((m) => sum(D_ALL.filter((x) => x.a.clim_humid_heat_months === m), (x) => x.a.hh2020_est));
          const s6 = d3.sum(g.slice(6)); const t = d3.sum(g);
          const top = D_ALL.filter((x) => x.a.clim_humid_heat_months >= 6).sort((a, b) => b.a.hh2020_est - a.a.hh2020_est).slice(0, 12);
          return { title: `${cr(s6)} households, ${pc(s6 / t)} of India, live with six or more months of wet-bulb above 24°C`,
            heroes: [{ v: cr(s6), l: 'households with ≥ 6 humid-heat months', b: 'district monthly normals × households' }, { v: pc(s6 / t), l: 'of all households', b: 'same' }, { v: num(D_ALL.filter((x) => x.a.clim_humid_heat_months >= 6).length), l: 'districts', b: 'same' }],
            chain: ['Monthly wet-bulb', '≥ 24°C months', 'Households per district', 'Months distribution', 'Named districts'],
            body: `<div class="bh">Households by number of humid-heat months</div>` + vbars(d3.range(0, 13).map(String), g, { c: '#e65100', yf: (t) => t ? cr(t) : '0' }) + bars(top.map((x) => ({ name: dname(x.id), sub: `${dstate(x.id)} · ${x.a.clim_humid_heat_months} months`, v: x.a.hh2020_est, label: cr(x.a.hh2020_est) })), { click: true }),
            thin: ['Long seasons flatten the peak: in the coastal belt demand is a baseline, not a summer spike.'],
            deliv: 'Exposure curve and named districts with long humid seasons.',
            take: 'Plan stock depth for long seasons and stock agility for short, sharp ones.',
            foot: 'NASA POWER MERRA-2 monthly normals 1991-2020; wet-bulb threshold 24°C stated.', cls: 'calculated', _t: top };
        },
        async view() { await view({ level: 'national', lens: 'm_humid' }); },
        wire(el, o) { el.querySelectorAll('.sb').forEach((b) => b.addEventListener('click', () => T.selectDistrict(o._t[Number(b.dataset.i)].id))); } },
      { rib: 'Meet affluence', q: 'Where do heat and spending power coincide?',
        async build() {
          const pts = D_ALL.filter((x) => x.a.clim_cdd24 != null && x.a.ladder_q5_share != null).map((x) => ({ id: x.id, x: x.a.clim_cdd24, y: x.a.ladder_q5_share, h: x.a.hh2020_est || 0 }));
          const mx = med(pts.map((p) => p.x)), my = med(pts.map((p) => p.y)); const q = pts.filter((p) => p.x >= mx && p.y >= my).sort((a, b) => b.h * b.y - a.h * a.y);
          const w = 430, h = 220, P = 34; const X = d3.scaleLinear().domain(d3.extent(pts, (p) => p.x)).range([P, w - 8]), Y = d3.scaleLinear().domain([0, d3.max(pts, (p) => p.y)]).range([h - 22, 8]); const R = d3.scaleSqrt().domain([0, d3.max(pts, (p) => p.h)]).range([1, 9]);
          const svg = `<svg class="schart" viewBox="0 0 ${w} ${h}"><line x1="${X(mx)}" x2="${X(mx)}" y1="8" y2="${h - 22}" stroke="#bbb" stroke-dasharray="3,3"/><line x1="${P}" x2="${w - 8}" y1="${Y(my)}" y2="${Y(my)}" stroke="#bbb" stroke-dasharray="3,3"/>${pts.map((p) => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${R(p.h)}" fill="${p.x >= mx && p.y >= my ? '#d04a02' : '#cfc9bd'}" opacity=".7"><title>${dname(p.id)}: ${num(p.x)} CDD, ${pc(p.y)} top band</title></circle>`).join('')}<text x="${w - 10}" y="${h - 26}" text-anchor="end">hotter →</text><text x="${P + 4}" y="16">wealthier ↑</text></svg>`;
          return { title: `${num(q.length)} districts are both hotter and wealthier than the median; they hold ${cr(sum(q, (p) => p.h))} households`,
            heroes: [{ v: num(q.length), l: 'hot and wealthy districts', b: 'above median on both' }, { v: cr(sum(q, (p) => p.h)), l: 'households in them', b: 'WorldPop' }, { v: cr(sum(q, (p) => p.h * p.y)), l: 'top-band households in them', b: 'Meta RWI' }],
            chain: ['Cooling degree-days', 'Top-band share', 'Median split', 'Hot and wealthy quadrant', 'Ranked by top-band households'],
            body: svg + bars(q.slice(0, 10).map((p) => ({ name: dname(p.id), sub: `${dstate(p.id)} · ${num(p.x)} CDD · ${pc(p.y)} top band`, v: p.h * p.y, label: cr(p.h * p.y) })), { click: true }),
            thin: ['Hot but poor districts are the mass beverage and water market; hot and wealthy ones are the AC and premium cold-drink market. Both matter, differently.'],
            deliv: 'Heat × affluence quadrant with named districts.',
            take: 'Premium cooling and beverages start in the orange quadrant; mass hydration runs everywhere to the right of the line.',
            foot: 'CDD base 24°C, 1991-2020 normals; top band = national RWI quintile 5.', cls: 'directional', _q: q };
        },
        async view() { await view({ level: 'national', lens: 'cat_cooling' }); },
        wire(el, o) { el.querySelectorAll('.sb').forEach((b) => b.addEventListener('click', () => T.selectDistrict(o._q[Number(b.dataset.i)].id))); } },
      { rib: 'Put it on the road', q: 'Where do heat and highway traffic meet?',
        async build() {
          const C = await load('corr', 'data/terrain/corridors.json'); const st = C.stretches.map((s) => ({ ...s, hm: (TD[s.oid] || {}).clim_humid_heat_months, hot: (TD[s.oid] || {}).clim_hot_months })).filter((s) => s.hm != null);
          const hot = st.filter((s) => s.hm >= 6 || s.hot >= 4); const out = sum(hot, (s) => s.outlets), all = sum(st, (s) => s.outlets);
          const top = hot.slice().sort((a, b) => b.outlets - a.outlets).slice(0, 12);
          return { title: `${pc(out / all)} of highway-stop outlets sit on stretches with long humid or hot seasons; ${top[0] ? top[0].nh_ref + ' through ' + top[0].district : ''} leads`,
            heroes: [{ v: num(out), l: 'highway-stop outlets in hot stretches', b: 'Overture stops × district climate' }, { v: pc(out / all), l: 'of all highway-stop outlets', b: 'same' }, { v: num(hot.length), l: 'NH stretches', b: 'route × district' }],
            chain: ['NH stretches', 'District climate', '≥ 6 humid or ≥ 4 hot months', 'Highway-stop outlets on them', 'Named stretches'],
            body: table(['Route', 'District', 'State', 'Outlets', 'Humid months', 'Hot months'], top.map((s) => [`<b>${H(s.nh_ref)}</b>`, H(s.district), H(s.state), num(s.outlets), s.hm, s.hot]), { num: [3, 4, 5], click: true }),
            thin: ['No traffic counts are applied here: outlet counts show where travellers already stop, not how many.'],
            deliv: 'Heat-weighted wayside list, the link between the highway and climate stories.',
            take: 'Water and cold drinks sell where heat meets a stopped traveller. These stretches are where to put the cold chain first.',
            foot: 'Hot month = monthly mean dry-bulb ≥ 30°C; humid month = wet-bulb ≥ 24°C; both NASA POWER normals at the district.', cls: 'directional', _t: top };
        },
        async view() { const L = await load('nh', 'data/terrain/nh_lines.json'); await view({ level: 'national', lens: 'm_humid', ov: { nh: true } }); T.map.getSource('st-nh').setData(L); },
        wire(el, o) { el.querySelectorAll('tr.ck').forEach((tr) => tr.addEventListener('click', () => T.selectDistrict(o._t[Number(tr.dataset.i)].oid))); } }] });

  // ================================================================== PLAYER
  const P = { story: null, i: 0, ctx: {}, busy: false };
  function setHash() { try { history.replaceState(null, '', P.story ? `#${P.story.id}-${P.i + 1}` : location.pathname + location.search); } catch (e) { /* sandboxed */ } }
  // plain #name links (#faith-3): the only hash form that passes between an artifact URL and its page
  const shareBase = () => /claudeusercontent|claude\.ai/.test(location.host) ? 'https://claude.ai/artifact/DuZHMuUfvsSo7NVfZ5DnDW' : location.href.split('#')[0];
  async function show(story, i) {
    if (P.busy) return; P.busy = true;
    try {
      if (P.story !== story) P.ctx = {}; P.story = story; P.i = Math.max(0, Math.min(i, story.steps.length - 1));
      document.body.classList.add('story'); $('#home').classList.add('hidden'); setTimeout(() => T.map.resize(), 60);
      const step = story.steps[P.i]; const el = $('#storyBody');
      el.innerHTML = `<div class="stLoad">Building ${H(step.rib.toLowerCase())}…</div>`;
      const out = await step.build(P.ctx); P.out = out;
      el.innerHTML = card(story, step, out); el.scrollTop = 0;
      wireCard(el, story, step, out);
      await step.view(out, P.ctx);
      const lg = step.legend ? step.legend(P.ctx) : ''; $('#stLegend').innerHTML = lg; $('#stLegend').classList.toggle('hidden', !lg);
      setHash();
    } catch (e) { console.error(e); $('#storyBody').insertAdjacentHTML('afterbegin', `<div class="empty">This step could not load (${H(e.message)}).</div>`); }
    P.busy = false;
  }
  function card(story, step, o) {
    const n = story.steps.length, i = P.i;
    return `<div class="st">
      <div class="stTop"><button class="stBack" id="stHome">← All stories</button><span class="stKick">${H(story.kicker)}</span></div>
      <div class="ribbon">${story.steps.map((s, k) => `<button class="rb ${k === i ? 'on' : ''} ${k < i ? 'done' : ''}" data-k="${k}"><b>0${k + 1}</b><span>${H(s.rib)}</span></button>`).join('')}</div>
      <div class="kq"><span>Key question</span>${H(step.q)}</div>
      <h1 class="stTitle">${o.title}</h1>
      ${o.heroes && o.heroes.length ? `<div class="heroes">${o.heroes.map((h) => `<div class="hero"><div class="hv">${h.v}</div><div class="hl">${H(h.l)}</div><div class="hb">Built from ${H(h.b)}</div></div>`).join('')}</div>` : ''}
      ${o.chain ? `<div class="chainH">${step.rib === 'Band from supply' ? 'Decision logic' : 'How the number is built'}</div><div class="chain">${o.chain.map((c) => `<span>${H(c)}</span>`).join('<i>›</i>')}</div>` : ''}
      <div class="stBody">${o.body || ''}</div>
      ${o.thin && o.thin.length ? `<div class="thin"><div class="thH">Where it is thin</div>${o.thin.map((t) => `<div class="thI">${t}</div>`).join('')}</div>` : ''}
      <div class="deliv"><span>Deliverable</span>${H(o.deliv)}</div>
      <div class="take"><span>Takeaway</span>${H(o.take)}</div>
      <div class="foot">${H(o.foot)} ${tag(o.cls)}</div>
      <div class="stNav"><button class="btn" id="stPrev" ${i === 0 ? 'disabled' : ''}>←</button><span class="stPos">${i + 1} / ${n}</span><button class="btn primary" id="stNext">${i < n - 1 ? H(story.steps[i + 1].rib) + ' →' : 'Next story →'}</button></div>
      <div class="stEx"><button class="btn ghost small" id="stExplore">Explore from here ↗</button><button class="btn ghost small" id="stCopy">Copy link</button><span class="k">← → keys move between steps</span></div>
    </div>`;
  }
  function wireCard(el, story, step, out) {
    el.querySelector('#stHome').addEventListener('click', home);
    el.querySelectorAll('.rb').forEach((b) => b.addEventListener('click', () => show(story, Number(b.dataset.k))));
    el.querySelector('#stPrev').addEventListener('click', () => show(story, P.i - 1));
    el.querySelector('#stNext').addEventListener('click', () => { if (P.i < story.steps.length - 1) show(story, P.i + 1); else { const k = STORIES.indexOf(story); show(STORIES[(k + 1) % STORIES.length], 0); } });
    el.querySelector('#stExplore').addEventListener('click', explore);
    el.querySelector('#stCopy').addEventListener('click', async () => { const u = shareBase() + `#${story.id}-${P.i + 1}`; try { await navigator.clipboard.writeText(u); T.status('Link copied'); } catch (e) { T.status(u); } setTimeout(() => T.status(''), 1800); });
    if (step.wire) step.wire(el, out, P.ctx, () => show(story, P.i));
  }
  function explore() { document.body.classList.remove('story'); T.S.storyLock = false; if (layersReady) overlays({}); const lgd = document.getElementById('legend'); if (lgd) lgd.style.display = ''; $('#stLegend').classList.add('hidden'); setTimeout(() => T.map.resize(), 60); T.render(); P.story = null; setHash(); }
  async function home() {
    explore(); const h = $('#home'); h.classList.remove('hidden');
    const grid = $('#hGrid'); if (grid.dataset.ok) return;
    grid.innerHTML = STORIES.map((s, i) => `<button class="hCard" data-s="${i}"><span class="hK">${H(s.kicker)}</span><span class="hN">${H(s.name)}</span><span class="hV" id="hv${i}">…</span><span class="hL" id="hl${i}"></span><span class="hQ">${H(s.q)}</span><span class="hS">${s.steps.map((x, k) => `<i>0${k + 1} ${H(x.rib)}</i>`).join('')}</span></button>`).join('');
    grid.querySelectorAll('.hCard').forEach((b) => b.addEventListener('click', () => show(STORIES[Number(b.dataset.s)], 0)));
    grid.dataset.ok = '1';
    STORIES.forEach(async (s, i) => { try { const v = await s.hero(); $('#hv' + i).textContent = v.v; $('#hl' + i).textContent = v.l; } catch (e) { $('#hv' + i).textContent = ''; } });
  }

  // ------------------------------------------------------------------ chrome: home overlay, story pane, header button, keys, deep links
  document.body.insertAdjacentHTML('beforeend', `<div id="home" class="hidden"><div class="hBox"><div class="hHead"><div><span class="wm">TERRAIN</span><h1>Stories of India</h1><p>Six questions a chief executive asks about India's consumers, each answered in four steps from one evidence spine: 4.01 million 1 km cells, 780 districts, 5,961 micro-markets, 19,259 PIN codes. Every number below is computed live from the build and says how it was made.</p></div><button class="btn" id="hExplore">Open the explorer</button></div><div id="hGrid" class="hGrid"></div><div class="hFoot"><span><b>Exact</b> numbers are sums of observed data. <b>Directional</b> ones carry a stated assumption. <b>Scenario</b> ones are yours, set with the sliders.</span><span>1.12M road segments · 412k typed places · 111k RERA projects · 4.9k verified stores · 34 quarters of payments · 57 months of vehicle registrations</span></div></div></div>`);
  $('#left').insertAdjacentHTML('beforeend', '<div id="storyBody"></div>');
  $('#centre').insertAdjacentHTML('beforeend', '<div id="stLegend" class="hidden"></div>');
  $('#levels').insertAdjacentHTML('beforebegin', '<button class="btn primary small" id="storiesBtn">Stories of India</button>');
  $('#storiesBtn').addEventListener('click', home); $('#hExplore').addEventListener('click', () => { $('#home').classList.add('hidden'); });
  document.addEventListener('keydown', (e) => { if (!P.story || /input|select|textarea/i.test(e.target.tagName)) return; if (e.key === 'ArrowRight') show(P.story, P.i + 1 < P.story.steps.length ? P.i + 1 : P.i); if (e.key === 'ArrowLeft') show(P.story, P.i - 1); if (e.key === 'Escape') explore(); });
  const deep = () => { const m = location.hash.match(/^#([a-z0-9]+)-(\d)$/) || location.hash.match(/story=([a-z0-9]+)(?:&step=(\d))?/); if (!m) return false; const s = STORIES.find((x) => x.id === m[1]); if (!s) return false; show(s, (Number(m[2]) || 1) - 1); return true; };
  const afterGate = () => { if (!deep()) home(); window.addEventListener('hashchange', () => { if ($('#gate').classList.contains('hidden')) deep(); }); };
  if ($('#gate').classList.contains('hidden')) afterGate();
  else { const ob = new MutationObserver(() => { if ($('#gate').classList.contains('hidden')) { ob.disconnect(); afterGate(); } }); ob.observe($('#gate'), { attributes: true, attributeFilter: ['class'] }); }
};
