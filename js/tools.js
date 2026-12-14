// Herramientas: identificar, distancia, altura, área y perfil (sección vertical).
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { fmt } from './data.js?v=20261214b';
import { icon } from './icons.js?v=20261214b';
import { SEAM_ORDER } from './scene.js?v=20261214b';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kv = (rows) => `<dl class="kv">${rows.filter(Boolean).map(([k, v, wrap]) => wrap ? `<dd class="wrap">${v}</dd>` : `<dt>${esc(k)}</dt><dd class="num">${v}</dd>`).join('')}</dl>`;
const BRAND = 0x1f4e8c;

function pointInPoly(x, z, flat, stride) {
  let inside = false;
  const n = flat.length / stride;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = flat[i * stride], zi = flat[i * stride + (stride === 3 ? 2 : 1)];
    const xj = flat[j * stride], zj = flat[j * stride + (stride === 3 ? 2 : 1)];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export class Tools {
  constructor(S, meta, lineas) {
    this.S = S; this.meta = meta; this.L = lineas;
    this.tool = 'identify';
    this.pts = [];
    this.objs = [];
    this.lbls = [];
    this.sel = null;
    this.profile = null;
    this.exag = 'auto';
    this.buildRail();
    this.bindPointer();
    this.bindProfileUI();
  }

  // ---------- rail ----------
  buildRail() {
    const tools = [
      ['identify', 'Identificar (atributos)'],
      ['distance', 'Distancia'],
      ['height', 'Altura y pendiente'],
      ['area', 'Área y volumen'],
      ['profile', 'Perfil o sección'],
    ];
    const views = [['home', 'Vista general', 'general'], ['pit', 'Acercar al pit', 'pit'], ['north', 'Vista hacia PAD 1', 'pad1'], ['plane', 'Vista de vuelo', 'vuelo'], ['route', 'Recorrido técnico', 'tecnico']];
    $('#rail').innerHTML = `
      <div class="rail-group" role="toolbar" aria-label="Herramientas">
        ${tools.map(([k, t]) => `<button class="tool" data-tool="${k}" aria-pressed="${k === this.tool}" aria-label="${t}">${icon(k)}<span class="tip">${t}</span></button>`).join('')}
        <button class="tool" data-act="clear" aria-label="Borrar mediciones">${icon('clear')}<span class="tip">Borrar mediciones</span></button>
      </div>
      <div class="rail-group" role="toolbar" aria-label="Navegación">
        <button class="tool" data-act="pan" aria-pressed="false" aria-label="Mano: desplazar la vista">${icon('hand')}<span class="tip">Mano: desplazar la vista (H). También con la rueda presionada o con la barra espaciadora</span></button>
      </div>
      <div class="rail-group" role="toolbar" aria-label="Vistas">
        ${views.map(([ic, t, k]) => `<button class="tool" data-view="${k}" aria-label="${t}">${icon(ic)}<span class="tip">${t}</span></button>`).join('')}
      </div>`;
    $('#rail').querySelectorAll('[data-tool]').forEach((b) => (b.onclick = () => this.setTool(b.dataset.tool)));
    $('#rail').querySelector('[data-act=clear]').onclick = () => { this.clear(); this.hideIdentify(); };
    $('#rail').querySelector('[data-act=pan]').onclick = () => this.setPan(!this.S.panMode);
    $('#rail').querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => (b.dataset.view === 'vuelo' || b.dataset.view === 'tecnico' ? this.onFlight?.(b.dataset.view) : this.S.viewPreset(b.dataset.view))));
  }

  setPan(on) {
    this.S.setPanMode(on);
    $('#rail').querySelector('[data-act=pan]')?.setAttribute('aria-pressed', String(!!on));
  }

  setTool(t) {
    if (this.S.panMode && !this._spaceHand) this.setPan(false);
    if (this.tool === t && t !== 'identify') t = 'identify';
    this.clear();
    this.tool = t;
    $('#rail').querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
    $('#viewport').classList.toggle('tool-active', t !== 'identify');
    if (t !== 'identify') this.hideIdentify();
    this.renderToolCard();
  }

  // ---------- pointer ----------
  bindPointer() {
    const el = this.S.renderer.domElement;
    let down = null;
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button }; });
    el.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const b = down.b; down = null;
      if (moved > 5 || b !== 0 || this.S.panMode) return;
      this.onClick(this.ndc(e), e);
    });
    el.addEventListener('dblclick', (e) => { if (this.tool === 'area' && this.pts.length >= 3) { e.preventDefault(); this.finishArea(); } });
    let raf = 0, last = null;
    el.addEventListener('pointermove', (e) => {
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; this.onHover(this.ndc(last)); });
    });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space' && this._spaceHand) { this._spaceHand = false; this.setPan(false); } });
    el.addEventListener('pointerdown', (e) => { if (e.button === 1 || this.S.panMode) el.classList.add('grabbing'); });
    window.addEventListener('pointerup', () => el.classList.remove('grabbing'));
    el.addEventListener('pointerleave', () => { $('#coords').innerHTML = '<span class="idle">Pase el cursor sobre el modelo para ver E, N y cota</span>'; });
    window.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea, dialog[open]')) return;
      if (e.key === 'Escape' && this.onEscape?.()) return;
      if ((e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.metaKey) { this.setPan(!this.S.panMode); return; }
      if (e.code === 'Space' && !e.repeat && !this.S.panMode) { e.preventDefault(); this._spaceHand = true; this.setPan(true); return; }
      if (e.key === 'Escape') { if (this.tool !== 'identify') this.setTool('identify'); else this.hideIdentify(); }
      if (e.key === 'Enter' && this.tool === 'area' && this.pts.length >= 3) this.finishArea();
      if (e.key === 'Backspace' && this.pts.length && !this.done) { this.pts.pop(); this.redraw(); }
    });
  }
  ndc(e) {
    const r = this.S.renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  onHover(ndc) {
    const p = this.S.pickTerrain(ndc);
    if (!p) return;
    const w = this.S.toWorld(p);
    $('#coords').innerHTML = `<span><b>E</b>${fmt.n1(w.E)}</span><span><b>N</b>${fmt.n1(w.N)}</span><span><b>Z</b>${fmt.n1(w.Z)} m</span>`;
  }

  onClick(ndc) {
    if (this.tool === 'identify') return this.identify(ndc);
    const hit = this.S.pick(ndc);
    if (!hit) return;
    if (this.done) { this.clear(); }
    const p = hit.point.clone();
    if (this.tool === 'area' && this.pts.length >= 3) {
      const a = this.toScreen(this.pts[0]), b = this.toScreen(p);
      if (Math.hypot(a.x - b.x, a.y - b.y) < 12) return this.finishArea();
    }
    this.pts.push(p);
    if (this.tool === 'height' && this.pts.length === 2) this.done = true;
    if (this.tool === 'profile' && this.pts.length === 2) { this.done = true; this.redraw(); this.openProfile(this.pts[0], this.pts[1], 'Perfil trazado'); $('#tool-card').hidden = true; return; }
    this.redraw();
  }
  toScreen(v) {
    const p = v.clone().project(this.S.camera); const el = this.S.renderer.domElement;
    return { x: ((p.x + 1) / 2) * el.clientWidth, y: ((1 - p.y) / 2) * el.clientHeight };
  }

  // ---------- drawing helpers ----------
  mkLine(pts, color = BRAND, width = 2.4, dashed = false) {
    const arr = []; pts.forEach((p) => arr.push(p.x, p.y, p.z));
    const g = new LineGeometry(); g.setPositions(arr);
    const m = this.S.lineMaterial(color, width, { dashed, dash: 3, gap: 2, depthTest: false });
    const l = new Line2(g, m); l.computeLineDistances(); l.renderOrder = 30;
    this.S.markerGroup.add(l); this.objs.push(l); return l;
  }
  mkDot(p, color = BRAND, size = 7) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color, depthTest: false }));
    m.position.copy(p); m.renderOrder = 31; m.userData.screen = size;
    const ring = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }));
    ring.position.copy(p); ring.renderOrder = 30; ring.userData.screen = size;
    this.S.markerGroup.add(ring, m); this.objs.push(ring, m); return m;
  }
  mkLabel(text, pos) { const L = this.S.addLabel(text, () => pos, 'meas'); this.lbls.push(L); return L; }

  clear() {
    for (const o of this.objs) { o.parent?.remove(o); o.geometry?.dispose(); }
    this.objs = []; this.lbls.forEach((l) => this.S.removeLabel(l)); this.lbls = [];
    this.pts = []; this.done = false;
    if (this.profile) this.closeProfile();
    this.S.dirty = true;
    this.renderToolCard();
  }

  redraw() {
    const keep = this.pts.slice(), done = this.done;
    for (const o of this.objs) { o.parent?.remove(o); o.geometry?.dispose(); }
    this.objs = []; this.lbls.forEach((l) => this.S.removeLabel(l)); this.lbls = [];
    this.pts = keep; this.done = done;
    const P = this.pts;
    if (this.tool === 'distance') {
      if (P.length > 1) this.mkLine(P);
      for (let i = 1; i < P.length; i++) {
        const d = P[i].distanceTo(P[i - 1]);
        this.mkLabel(fmt.len(d), P[i].clone().add(P[i - 1]).multiplyScalar(0.5));
      }
    } else if (this.tool === 'height' && P.length === 2) {
      const [a, b] = P[0].y <= P[1].y ? P : [P[1], P[0]];
      const c = new THREE.Vector3(a.x, b.y, a.z);
      this.mkLine([a, c], BRAND, 2.6);
      this.mkLine([c, b], 0x66717c, 1.6, true);
      this.mkLine([a, b], 0x66717c, 1.2, true);
      this.mkLabel('Δz ' + fmt.n2(b.y - a.y) + ' m', a.clone().add(c).multiplyScalar(0.5));
    } else if (this.tool === 'area') {
      if (P.length > 1) this.mkLine(this.done ? P.concat([P[0]]) : P);
      if (this.done && P.length >= 3) {
        const shape = P.map((p) => new THREE.Vector2(p.x, p.z));
        const tris = THREE.ShapeUtils.triangulateShape(shape, []);
        const pos = []; tris.forEach((t) => t.forEach((i) => pos.push(P[i].x, P[i].y + 0.3, P[i].z)));
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: BRAND, transparent: true, opacity: 0.16, depthTest: false, side: THREE.DoubleSide }));
        m.renderOrder = 29; this.S.markerGroup.add(m); this.objs.push(m);
      }
    } else if (this.tool === 'profile' && P.length === 2) {
      this.mkLine(this.drapedLine(P[0], P[1]), BRAND, 2.6);
      this.mkLabel('P', P[0]); this.mkLabel('P′', P[1]);
    }
    P.forEach((p) => this.mkDot(p));
    this.S.dirty = true;
    this.renderToolCard();
  }

  drapedLine(a, b, step = 1) {
    const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.ceil(L / step));
    const out = [];
    for (let i = 0; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n;
      const h = this.S.heightLocal(x, z);
      out.push(new THREE.Vector3(x, (Number.isNaN(h) ? a.y : h) + 0.4, z));
    }
    return out;
  }

  finishArea() { if (this.pts.length >= 3) { this.done = true; this.redraw(); } }

  // ---------- tool card ----------
  renderToolCard() {
    const card = $('#tool-card');
    const t = this.tool;
    if (t === 'identify') { card.hidden = true; return; }
    const P = this.pts;
    const titles = { distance: 'Distancia', height: 'Altura y pendiente', area: 'Área y volumen', profile: 'Perfil o sección' };
    let body = '';
    if (t === 'distance') {
      if (P.length < 2) body = `<p class="hint">Haga clic sobre el terreno o el modelo para marcar puntos. La medición se acumula; Retroceso borra el último punto.</p>`;
      else {
        let h = 0, s = 0;
        for (let i = 1; i < P.length; i++) { s += P[i].distanceTo(P[i - 1]); h += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); }
        const dz = P[P.length - 1].y - P[0].y;
        body = `<div class="big-read num">${fmt.len(h)}<small>en planta</small></div>` + kv([
          ['Distancia inclinada', fmt.len(s)], ['Desnivel inicio–fin', fmt.n2(dz) + ' m'],
          ['Pendiente media', h > 0 ? fmt.n1((dz / h) * 100) + ' %' : '–'], ['Tramos', String(P.length - 1)],
        ]);
      }
    } else if (t === 'height') {
      if (P.length < 2) body = `<p class="hint">Marque dos puntos, por ejemplo la cresta y el pie de un banco, o el fondo y el borde del pit.</p>`;
      else {
        const [a, b] = P; const dz = b.y - a.y, dh = Math.hypot(b.x - a.x, b.z - a.z);
        body = `<div class="big-read num">${fmt.n2(Math.abs(dz))} m<small>de desnivel</small></div>` + kv([
          ['Cota punto 1', fmt.n2(a.y) + ' m'], ['Cota punto 2', fmt.n2(b.y) + ' m'],
          ['Distancia horizontal', fmt.len(dh)], ['Distancia inclinada', fmt.len(a.distanceTo(b))],
          ['Ángulo', dh > 0 ? fmt.n1((Math.atan2(Math.abs(dz), dh) * 180) / Math.PI) + '°' : '90°'], ['Pendiente', dh > 0 ? fmt.n1((Math.abs(dz) / dh) * 100) + ' %' : '–'],
        ]);
      }
    } else if (t === 'area') {
      if (!this.done) body = `<p class="hint">Marque los vértices del polígono. Para cerrarlo haga doble clic, pulse Enter o haga clic sobre el primer punto.</p>${P.length >= 3 ? `<div class="actions"><button class="btn small primary" id="area-done">Cerrar polígono</button></div>` : ''}`;
      else body = this.areaResults();
    } else if (t === 'profile') {
      body = `<p class="hint">Marque dos puntos para trazar un perfil, o abra las secciones de los planos de secuencia.</p>
        <div class="actions">${this.S.sections.map((s, i) => `<button class="btn small" data-sec="${i}">Sección ${s.name}–${s.name}′</button>`).join('')}
        <button class="btn small" data-sec="strike">A lo largo del rumbo</button></div>`;
    }
    card.innerHTML = `<div class="card-h">${icon(t === 'height' ? 'height' : t, 16)}<h3>${titles[t]}</h3><button class="x" aria-label="Cerrar herramienta">${icon('close', 16)}</button></div><div class="card-b">${body}</div>`;
    card.hidden = false;
    card.querySelector('.x').onclick = () => this.setTool('identify');
    card.querySelector('#area-done')?.addEventListener('click', () => this.finishArea());
    card.querySelectorAll('[data-sec]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.sec;
      let a, c, title;
      if (k === 'strike') {
        // eje del pit a lo largo del rumbo (az. 33°)
        const az = (33 * Math.PI) / 180, L = 110;
        a = new THREE.Vector3(-Math.sin(az) * L, 0, Math.cos(az) * L); c = new THREE.Vector3(Math.sin(az) * L, 0, -Math.cos(az) * L);
        title = 'Perfil a lo largo del rumbo (SW → NE)';
      } else {
        const s = this.S.sections[+k];
        a = new THREE.Vector3(s.a[0], 0, s.a[1]); c = new THREE.Vector3(s.b[0], 0, s.b[1]);
        title = `Sección ${s.name}–${s.name}′ de los planos`;
      }
      a.y = this.S.heightLocal(a.x, a.z); c.y = this.S.heightLocal(c.x, c.z);
      this.pts = [a, c]; this.done = true; this.redraw(); this.openProfile(a, c, title); $('#tool-card').hidden = true;
    }));
  }

  areaResults() {
    const P = this.pts, n = P.length;
    let A = 0, per = 0;
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[(i + 1) % n];
      A += p.x * q.z - q.x * p.z;
      per += Math.hypot(q.x - p.x, q.z - p.z);
    }
    A = Math.abs(A) / 2;
    // muestreo en celdas de 0,5 a 2 m dentro del polígono
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const flat = []; P.forEach((p) => { flat.push(p.x, p.z); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); });
    const cell = Math.max(0.5, Math.sqrt(A / 40000));
    let surf = 0, vol = 0, zmin = Infinity, zmax = -Infinity, cnt = 0;
    const S = this.S;
    for (let x = minX + cell / 2; x < maxX; x += cell) {
      for (let z = minZ + cell / 2; z < maxZ; z += cell) {
        if (!pointInPoly(x, z, flat, 2)) continue;
        const h = S.heightLocal(x, z);
        if (Number.isNaN(h)) continue;
        const hx = S.heightLocal(x + cell / 2, z) - S.heightLocal(x - cell / 2, z);
        const hz = S.heightLocal(x, z + cell / 2) - S.heightLocal(x, z - cell / 2);
        const gx = Number.isNaN(hx) ? 0 : hx / cell, gz = Number.isNaN(hz) ? 0 : hz / cell;
        surf += cell * cell * Math.sqrt(1 + gx * gx + gz * gz);
        const h0 = S.heightLocal(x, z, 0);
        if (!Number.isNaN(h0) && h0 > h) vol += (h0 - h) * cell * cell;
        zmin = Math.min(zmin, h); zmax = Math.max(zmax, h); cnt++;
      }
    }
    const st = S.state;
    return `<div class="big-read num">${fmt.area(A)}<small>en planta</small></div>` + kv([
      ['Perímetro', fmt.len(per)], ['Área superficial', fmt.area(surf)],
      ['Cota mínima / máxima', cnt ? `${fmt.n1(zmin)} / ${fmt.n1(zmax)} m` : '–'],
      ['Excavado dentro', vol > 1 ? fmt.n0(vol) + ' m³' : '0 m³'],
      [null, `El volumen excavado compara la superficie ${st === 0 ? 'original consigo misma' : st === 6 ? 'del pit final' : 'del mes ' + st} con la topografía original dentro del polígono.`, true],
    ]);
  }

  // ---------- identify ----------
  hideIdentify() {
    $('#identify-card').hidden = true;
    if (this.sel?.restore) this.sel.restore();
    if (this.sel?.dot) { this.sel.dot.forEach((o) => o.parent?.remove(o)); }
    this.sel = null; this.S.dirty = true;
  }

  identify(ndc) {
    const hit = this.S.pick(ndc);
    this.hideIdentify();
    if (!hit) return;
    this.showIdentify(hit);
  }

  selectSeam(id) {
    const o = this.S.enpit?.children.find((c) => c.userData.id === id);
    if (!o) return;
    o.geometry.computeBoundingBox();
    const c = o.geometry.boundingBox.getCenter(new THREE.Vector3());
    this.hideIdentify();
    this.showIdentify({ kind: 'enpit', object: o, point: c }, true);
  }

  showIdentify(hit, force = false) {
    const M = this.meta, S = this.S;
    const w = S.toWorld(hit.point);
    let title = '', sw = null, rows = [];
    const coord = [['Este', fmt.n1(w.E)], ['Norte', fmt.n1(w.N)], ['Cota', fmt.n2(w.Z) + ' m']];
    const o = hit.object;
    if (hit.kind === 'terreno') {
      const inPit = S.inGrid(S.gP, w.E, w.N);
      const z0 = S.heightEN(w.E, w.N, 0);
      const exc = inPit ? z0 - w.Z : 0;
      const L = this.L;
      const inTit = (L.titulo_poly || []).some((p) => pointInPoly(hit.point.x, hit.point.z, p, 2));
      const inPredio = L.predio.some((s) => pointInPoly(hit.point.x, hit.point.z, s.p, 3));
      if (exc > 0.3) {
        title = S.state === 6 ? 'Superficie del pit final' : `Superficie del pit · mes ${S.state}`;
        const sid0 = S.seamAt(w.E, w.N, w.Z);
        if (sid0) title = `Manto ${sid0} en la pared del pit`;
        // mes de excavación y manto en el punto
        const g = S.gP, i = Math.round((w.E - g.x0) / g.dx), j = Math.round((w.N - g.y0) / g.dx), k = j * g.nx + i;
        const mon = S.meshP.geometry.attributes.aMonth.array[k];
        const sid = S.seamAt(w.E, w.N, w.Z);
        const banco = w.Z > 200 ? 'Superficie – 200' : w.Z > 190 ? '200 – 190' : w.Z > 180 ? '190 – 180' : '180 – 170';
        sw = M.meses_color[mon] || null;
        rows = coord.concat([
          ['Profundidad excavada', fmt.n2(exc) + ' m'], ['Cota original', fmt.n2(z0) + ' m'], ['Banco', banco],
          ['Excavado en', mon ? `mes ${mon}` : '–'], sid ? ['Manto en la pared', sid] : null,
        ]);
      } else {
        title = 'Terreno del levantamiento';
        rows = coord.concat([['Título minero FHD-161', inTit ? 'Dentro' : 'Fuera'], ['Predio Vidal Flórez', inPredio ? 'Dentro' : 'Fuera'],
          [null, 'Modelo de superficie del vuelo del 24 nov. 2026; incluye las copas de los árboles (5 a 6 m).', true]]);
      }
      const dot = this.mkDotSel(hit.point);
      this.sel = { dot };
    } else if (hit.kind === 'traza') {
      const m = M.mantos.find((x) => x.id === o.userData.id);
      title = `Traza del manto ${o.userData.id}`; sw = '#3a4046';
      rows = [['Manto', o.userData.id], o.userData.bloque ? ['Bloque', 'Bloque ' + o.userData.bloque.replace('B', '')] : null,
        ['Espesor real', fmt.n2(m.espesor) + ' m'], ['Explotable (≥ 0,55 m)', m.explotable ? 'Sí' : 'No'],
        [null, 'Afloramiento del techo del manto sobre la topografía original, suavizado y cortado en cada falla.', true]].concat(coord);
      const L = S.addLabel(o.userData.id, () => hit.point.clone().add(new THREE.Vector3(0, 2.5, 0)), 'meas');
      const dot = this.mkDotSel(hit.point);
      this.sel = { dot, restore: () => S.removeLabel(L) };
    } else if (hit.kind === 'avance') {
      const q = M.secuencia[o.userData.mes - 1];
      title = `Volumen excavado en el mes ${q.mes}`; sw = M.meses_color[q.mes];
      rows = [['Volumen del sólido', fmt.n0(q.total) + ' m³'], ['Estéril', fmt.n0(q.esteril) + ' m³'], ['Carbón rentable', fmt.n0(q.carbon_t) + ' t'],
        ['Relación del mes', q.rd == null ? '–' : fmt.n2(q.rd) + ' m³/t'], ['Mantos < 0,55 m (estéril)', fmt.n0(q.no_rentable_t) + ' t'],
        ['Superficie reconstruida', `${fmt.n0(q.plano_total)} m³ · ${fmt.n0(q.plano_t)} t`]];
      this.sel = { restore: this.highlight(o) };
    } else if (hit.kind === 'carbon_mes') {
      const q = M.secuencia[o.userData.mes - 1], v = q.mantos[o.userData.id] || {};
      const m = M.mantos.find((x) => x.id === o.userData.id);
      title = `Manto ${o.userData.id} cortado en el mes ${q.mes}`; sw = m.color;
      rows = [['Volumen', fmt.n1(v.m3) + ' m³'], ['Toneladas (1,33 t/m³)', fmt.n0(v.t) + ' t'], ['Espesor real', fmt.n2(m.espesor) + ' m'],
        ['Explotable (≥ 0,55 m)', m.explotable ? 'Sí' : 'No, va como estéril']].concat(coord);
      this.sel = { restore: this.highlight(o) };
    } else if (hit.kind === 'enpit') {
      const m = M.mantos.find((x) => x.id === o.userData.id);
      title = `Manto ${m.id} dentro del pit`; sw = m.color;
      rows = [['Espesor real', fmt.n2(m.espesor) + ' m'], ['Explotable (≥ 0,55 m)', m.explotable ? 'Sí' : 'No, se cuenta como estéril'],
        ['Volumen en el pit', fmt.n0(m.en_pit_m3) + ' m³'], m.en_pit_t ? ['Carbón in situ', fmt.n0(m.en_pit_t) + ' t'] : null,
        ['Densidad', '1,33 t/m³'], ['Color Surpac', m.color_surpac]];
      if (!force) rows = rows.concat(coord);
      this.sel = { restore: this.highlight(o) };
    } else if (hit.kind === 'solido') {
      const a = M.solidos[o.userData.key];
      const m = M.mantos.find((x) => x.id === o.userData.id);
      title = `Manto ${a.manto} · ${a.bloque}`; sw = m.color;
      rows = [['Rumbo / buzamiento', a.rumbo], ['Espesor real', fmt.n2(a.espesor) + ' m'], ['Volumen del sólido', fmt.n0(a.vol) + ' m³'],
        ['Toneladas (1,33 t/m³)', fmt.n0(a.t) + ' t'], ['Dentro del predio Vidal', fmt.n0(a.t_predio) + ' t'],
        a.techo_pad1 != null ? ['Techo en PAD 1', fmt.n2(a.techo_pad1) + ' m de prof.'] : null,
        [null, 'Origen del buzamiento: ' + esc(a.origen) + '. Sólido hasta la cota −150 y dentro del límite del vuelo.', true]].concat(coord);
      this.sel = { restore: this.highlight(o) };
    } else if (hit.kind === 'falla') {
      const a = M.fallas[o.userData.key] || { nombre: o.userData.key };
      title = a.nombre; sw = '#c0392b';
      rows = [['Tipo', esc(a.tipo)], ['Buzamiento', a.buz + '°'], ['Dirección de buzamiento', a.dir + '°'], ['Área de la superficie', fmt.n0(a.area) + ' m²'],
        a.nota ? [null, esc(a.nota), true] : null].concat(coord);
      this.sel = { restore: this.highlight(o) };
    } else if (hit.kind === 'pozo' || hit.kind === 'intervalo') {
      const id = hit.kind === 'pozo' ? o.userData.id : o.userData.pozo;
      const c = M.sondajes.collares.find((x) => x.id === id);
      title = `Pozo ${id}`; sw = '#16202a';
      rows = [['Este', fmt.n1(c.E)], ['Norte', fmt.n1(c.N)], ['Cota del collar', fmt.n2(c.Z) + ' m'], ['Profundidad', fmt.n0(c.prof) + ' m (vertical)']];
      if (hit.kind === 'intervalo') {
        const iv = o.userData.iv;
        title = `${id} · manto ${iv.manto}`; sw = M.mantos.find((x) => x.id === iv.manto)?.color;
        rows = [['Intervalo', `${fmt.n2(iv.de)} – ${fmt.n2(iv.a)} m`], ['Longitud en el pozo', fmt.n2(iv.a - iv.de) + ' m'], ['Cota del techo', fmt.n2(iv.cota) + ' m']].concat(rows);
      }
      const list = M.sondajes.intervalos.filter((v) => v.pozo === id).map((v) => `${v.manto} ${fmt.n1(v.de)} m`).join(' · ');
      rows.push([null, 'Mantos: ' + list + '. Fuente: ' + esc(c.fuente) + '.', true]);
      this.sel = { restore: this.highlight(o) };
    }
    const card = $('#identify-card');
    card.innerHTML = `<div class="card-h">${sw ? `<span class="sw" style="background:${sw}"></span>` : icon('identify', 16)}<h3>${esc(title)}</h3><button class="x" aria-label="Cerrar">${icon('close', 16)}</button></div><div class="card-b">${kv(rows)}</div>`;
    card.hidden = false;
    card.querySelector('.x').onclick = () => this.hideIdentify();
    if (force && hit.object) {
      // mostrar la capa si estaba apagada
      if (!this.S.enpit.visible) this.onNeedLayer?.('enpit');
    }
    this.S.dirty = true;
  }

  mkDotSel(p) {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: BRAND, depthTest: false }));
    for (const m of [a, b]) { m.position.copy(p); m.userData.screen = 9; m.renderOrder = 40; this.S.markerGroup.add(m); }
    return [a, b];
  }

  highlight(o) {
    const mat = o.material;
    const prev = { e: mat.emissive?.clone(), i: mat.emissiveIntensity };
    if (mat.emissive) { mat.emissive.set(0x1f4e8c); mat.emissiveIntensity = 0.55; }
    this.S.dirty = true;
    return () => { if (mat.emissive) { mat.emissive.copy(prev.e); mat.emissiveIntensity = prev.i; } this.S.dirty = true; };
  }

  // ---------- profile ----------
  bindProfileUI() {
    $('#profile-close').innerHTML = icon('close', 16);
    $('#profile-close').onclick = () => { this.closeProfile(); if (this.tool === 'profile') { this.pts = []; this.done = false; this.redraw(); } };
    $('#profile-cut').innerHTML = icon('cut', 15) + '<span>Cortar el modelo aquí</span>';
    $('#profile-cut').onclick = () => this.toggleCut();
    $('#profile-exag').innerHTML = [['auto', 'Ajustar'], ['1', '1 : 1'], ['2', '× 2']].map(([k, l]) => `<button data-ex="${k}" aria-pressed="${k === this.exag}">${l}</button>`).join('');
    $('#profile-exag').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      this.exag = b.dataset.ex;
      $('#profile-exag').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (this.profile) this.drawProfile();
    }));
    new ResizeObserver(() => this.profile && this.drawProfile()).observe($('#profile-body'));
  }

  openProfile(a, b, title) {
    this.profile = { a: a.clone(), b: b.clone(), title };
    $('#profile').hidden = false;
    $('#profile-title').textContent = title;
    this.computeProfile();
    this.drawProfile();
    this.S.resize();
  }
  closeProfile() {
    if (this.S.clipOn) this.toggleCut(false);
    this.profile = null;
    $('#profile').hidden = true;
    this.S.resize();
  }
  refreshProfile() { if (this.profile) { this.computeProfile(); this.drawProfile(); } }

  toggleCut(force) {
    const on = force ?? !this.S.clipOn;
    if (on && this.profile) {
      const { a, b } = this.profile;
      const dir = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
      let n = new THREE.Vector3(-dir.z, 0, dir.x);
      const cam = this.S.camera.position;
      if (n.dot(new THREE.Vector3(cam.x - a.x, 0, cam.z - a.z)) > 0) n.negate();
      this.S.setClip(new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(a.x, 0, a.z)));
      if (!this.S.solids.visible) { this.onNeedLayer?.('solidos'); this._autoSolids = true; }
      // mirar la sección de frente, desde el lado que se quitó
      const mid = new THREE.Vector3((a.x + b.x) / 2, 182, (a.z + b.z) / 2);
      const L = Math.hypot(b.x - a.x, b.z - a.z);
      const pos = mid.clone().addScaledVector(n, -Math.max(170, L * 1.7)).add(new THREE.Vector3(0, Math.max(40, L * 0.3), 0));
      if (!this.S.isPlan()) this.S.flyTo(mid, pos);
    } else {
      this.S.setClip(null);
      if (this._autoSolids) { this.onNeedLayer?.('solidos', false); this._autoSolids = false; }
    }
    $('#profile-cut').setAttribute('aria-pressed', String(this.S.clipOn));
    $('#profile-cut').classList.toggle('primary', this.S.clipOn);
    $('#profile-cut').innerHTML = icon('cut', 15) + `<span>${this.S.clipOn ? 'Quitar el corte' : 'Cortar el modelo aquí'}</span>`;
  }

  computeProfile() {
    const { a, b } = this.profile, S = this.S;
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.min(1200, Math.max(60, Math.ceil(L / 0.5)));
    const samples = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      samples.push({ d: L * t, z0: S.heightLocal(x, z, 0), zc: S.heightLocal(x, z), zf: S.heightLocal(x, z, 6) });
    }
    // corte de mantos y fallas con el plano vertical
    const dir = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
    const nrm = new THREE.Vector3(-dir.z, 0, dir.x);
    const cuts = [];
    const groups = [[S.solids, 'solido'], [S.faults, 'falla']];
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
    for (const [grp] of groups) {
      if (!grp) continue;
      grp.children.forEach((o) => {
        const pos = o.geometry.attributes.position, idx = o.geometry.index;
        const segs = [];
        const sd = (v) => (v.x - a.x) * nrm.x + (v.z - a.z) * nrm.z;
        const along = (v) => (v.x - a.x) * dir.x + (v.z - a.z) * dir.z;
        const nt = idx ? idx.count / 3 : pos.count / 3;
        for (let t = 0; t < nt; t++) {
          const i0 = idx ? idx.getX(3 * t) : 3 * t, i1 = idx ? idx.getX(3 * t + 1) : 3 * t + 1, i2 = idx ? idx.getX(3 * t + 2) : 3 * t + 2;
          va.fromBufferAttribute(pos, i0); vb.fromBufferAttribute(pos, i1); vc.fromBufferAttribute(pos, i2);
          const da = sd(va), db = sd(vb), dc = sd(vc);
          if ((da > 0 && db > 0 && dc > 0) || (da < 0 && db < 0 && dc < 0)) continue;
          const pts = [];
          const edge = (p, q, dp, dq) => { if ((dp > 0) !== (dq > 0)) { const t2 = dp / (dp - dq); pts.push([along(p) + (along(q) - along(p)) * t2, p.y + (q.y - p.y) * t2]); } };
          edge(va, vb, da, db); edge(vb, vc, db, dc); edge(vc, va, dc, da);
          if (pts.length === 2) {
            if ((pts[0][0] < -1 && pts[1][0] < -1) || (pts[0][0] > L + 1 && pts[1][0] > L + 1)) continue;
            segs.push(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
          }
        }
        if (segs.length) cuts.push({ kind: o.userData.kind, id: o.userData.id, key: o.userData.key, color: o.material.color.getStyle(), segs });
      });
    }
    this.profile.samples = samples; this.profile.L = L; this.profile.cuts = cuts;
    const az = (Math.atan2(b.x - a.x, -(b.z - a.z)) * 180) / Math.PI;
    $('#profile-meta').textContent = `Longitud ${fmt.len(L)} · azimut ${fmt.n0((az + 360) % 360)}° · superficie ${S.state === 0 ? 'original' : S.state === 6 ? 'del pit final' : 'del mes ' + S.state}`;
  }

  drawProfile() {
    const P = this.profile; if (!P) return;
    const body = $('#profile-body');
    const W = body.clientWidth, H = body.clientHeight;
    if (W < 50 || H < 50) return;
    const ml = 54, mr = 18, mt = 26, mb = 28;
    const sm = P.samples.filter((s) => !Number.isNaN(s.z0));
    let zmin = Math.min(...sm.map((s) => Math.min(s.zc, s.z0))), zmax = Math.max(...sm.map((s) => s.z0));
    for (const c of P.cuts) for (let i = 0; i < c.segs.length; i += 2) { if (c.segs[i] >= 0 && c.segs[i] <= P.L) { /* incluye mantos visibles en el rango */ } }
    zmin = Math.min(zmin, 160); zmax = Math.max(zmax, zmin + 20);
    // profundidad extra para ver los mantos bajo el fondo
    zmin -= 12; zmax += 6;
    const iw = W - ml - mr, ih = H - mt - mb;
    let sx = iw / P.L, sy = ih / (zmax - zmin);
    if (this.exag !== 'auto') {
      const ex = +this.exag;
      sy = sx * ex;
      const needH = (zmax - zmin) * sy;
      if (needH > ih) { const f = ih / needH; sx *= f; sy *= f; }
      // centra verticalmente
      const span = ih / sy, mid = (zmax + zmin) / 2; zmin = mid - span / 2; zmax = mid + span / 2;
    }
    const iwUsed = Math.min(iw, P.L * sx);
    const off = (iw - iwUsed) / 2;
    const X = (d) => ml + off + d * sx, Y = (z) => mt + (zmax - z) * sy;
    const ex = (sy / sx);
    const line = (key) => sm.map((s, i) => `${i ? 'L' : 'M'}${X(s.d).toFixed(1)},${Y(s[key]).toFixed(1)}`).join('');
    const fillExc = sm.map((s, i) => `${i ? 'L' : 'M'}${X(s.d).toFixed(1)},${Y(s.z0).toFixed(1)}`).join('') + sm.slice().reverse().map((s) => `L${X(s.d).toFixed(1)},${Y(s.zc).toFixed(1)}`).join('') + 'Z';
    const ground = sm.map((s, i) => `${i ? 'L' : 'M'}${X(s.d).toFixed(1)},${Y(s.zc).toFixed(1)}`).join('') + `L${X(sm[sm.length - 1].d)},${mt + ih}L${X(sm[0].d)},${mt + ih}Z`;
    const step = (r) => { const raw = r / 6, p = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw); };
    const zs = step(zmax - zmin), ds = step(P.L);
    let grid = '';
    for (let z = Math.ceil(zmin / zs) * zs; z <= zmax; z += zs) grid += `<line x1="${ml + off}" x2="${ml + off + iwUsed}" y1="${Y(z)}" y2="${Y(z)}" stroke="#eef1f3"/><text x="${ml + off - 8}" y="${Y(z) + 3.5}" text-anchor="end" font-size="10.5" fill="#66717c">${fmt.n0(z)}</text>`;
    for (let d = 0; d <= P.L + 0.01; d += ds) grid += `<line x1="${X(d)}" x2="${X(d)}" y1="${mt + ih}" y2="${mt + ih + 4}" stroke="#b4bcc3"/><text x="${X(d)}" y="${mt + ih + 16}" text-anchor="middle" font-size="10.5" fill="#66717c">${fmt.n0(d)}</text>`;
    let cuts = '';
    for (const c of P.cuts) {
      const isF = c.kind === 'falla';
      let d = '';
      for (let i = 0; i < c.segs.length; i += 4) d += `M${X(c.segs[i]).toFixed(1)},${Y(c.segs[i + 1]).toFixed(1)}L${X(c.segs[i + 2]).toFixed(1)},${Y(c.segs[i + 3]).toFixed(1)}`;
      cuts += `<path d="${d}" stroke="${isF ? '#c0392b' : c.color}" stroke-width="${isF ? 1.6 : 2.4}" fill="none" stroke-linecap="round" ${isF ? 'stroke-dasharray="5 3"' : ''}/>`;
    }
    const seamIds = [...new Set(P.cuts.filter((c) => c.kind === 'solido').map((c) => c.id))];
    const order = SEAM_ORDER.filter((s) => seamIds.includes(s));
    const legend = order.map((id, i) => `<g transform="translate(${ml + i * 50},${mt - 20})"><rect width="12" height="4" y="4" fill="${this.S.seamColor[id]}"/><text x="16" y="10" font-size="10.5" fill="#44505b">${id}</text></g>`).join('');
    body.querySelector('svg')?.remove();
    body.insertAdjacentHTML('afterbegin', `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Perfil del terreno, del pit y de los mantos">
        <defs><clipPath id="pc"><rect x="${ml + off}" y="${mt}" width="${iwUsed}" height="${ih}"/></clipPath>
          <pattern id="exc" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#f6ead9"/><line x1="0" y1="0" x2="0" y2="6" stroke="#ead2b3" stroke-width="2"/></pattern></defs>
        ${grid}
        <g clip-path="url(#pc)">
          <path d="${ground}" fill="#f3f1ec"/>
          <path d="${fillExc}" fill="url(#exc)"/>
          ${cuts}
          <path d="${line('zf')}" fill="none" stroke="#1f4e8c" stroke-width="1.3" stroke-dasharray="4 3" opacity=".8"/>
          <path d="${line('z0')}" fill="none" stroke="#8a949d" stroke-width="1.4" stroke-dasharray="2 2"/>
          <path d="${line('zc')}" fill="none" stroke="#16202a" stroke-width="2"/>
        </g>
        <rect x="${ml + off}" y="${mt}" width="${iwUsed}" height="${ih}" fill="none" stroke="#e1e5e9"/>
        ${legend}
        <g font-size="10.5" fill="#44505b" transform="translate(${W - mr - 330},${mt - 20})">
          <line x1="0" x2="16" y1="7" y2="7" stroke="#16202a" stroke-width="2"/><text x="20" y="10">Superficie actual</text>
          <line x1="112" x2="128" y1="7" y2="7" stroke="#8a949d" stroke-width="1.4" stroke-dasharray="2 2"/><text x="132" y="10">Original</text>
          <line x1="184" x2="200" y1="7" y2="7" stroke="#1f4e8c" stroke-width="1.3" stroke-dasharray="4 3"/><text x="204" y="10">Pit final</text>
          <rect x="252" y="2" width="12" height="10" fill="url(#exc)"/><text x="268" y="10">Excavado</text>
        </g>
        <text x="${ml - 8}" y="${mt + ih + 16}" text-anchor="end" font-size="10.5" fill="#66717c">m</text>
        <text x="${W - mr}" y="${H - 2}" text-anchor="end" font-size="10.5" fill="#66717c">Exageración vertical × ${fmt.n1(ex)}</text>
        <line id="pcross" x1="0" x2="0" y1="${mt}" y2="${mt + ih}" stroke="#1f4e8c" stroke-width="1" visibility="hidden"/>
        <rect x="${ml + off}" y="${mt}" width="${iwUsed}" height="${ih}" fill="transparent" id="phit"/>
      </svg>`);
    const tip = $('#ptip'), cross = body.querySelector('#pcross');
    const hitR = body.querySelector('#phit');
    hitR.addEventListener('pointermove', (e) => {
      const r = body.getBoundingClientRect();
      const px = e.clientX - r.left, d = (px - ml - off) / sx;
      if (d < 0 || d > P.L) return;
      const i = Math.round((d / P.L) * (P.samples.length - 1)), s = P.samples[i];
      cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('visibility', 'visible');
      tip.hidden = false; tip.style.left = px + 'px'; tip.style.top = (e.clientY - r.top) + 'px';
      if (px > W - 200) tip.style.transform = 'translate(calc(-100% - 12px), -50%)'; else tip.style.transform = '';
      tip.innerHTML = `Distancia ${fmt.n1(s.d)} m<br>Cota actual ${fmt.n2(s.zc)} m<br>Cota original ${fmt.n2(s.z0)} m${s.z0 - s.zc > 0.2 ? `<br>Excavado ${fmt.n2(s.z0 - s.zc)} m` : ''}`;
    });
    hitR.addEventListener('pointerleave', () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); });
  }
}
