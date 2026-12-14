// Paneles: secuencia, capas, volúmenes, gráficas, línea de tiempo y diálogo de datos.
import { fmt } from './data.js?v=20261214a';
import { icon } from './icons.js?v=20261214a';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const check = '<svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6.3 4.9 9 9.8 3.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export class UI {
  constructor(meta, handlers) {
    this.meta = meta;
    this.h = handlers;
    this.state = 6;
    this.seq = meta.secuencia;
    this.cols = meta.meses_color;
    this.buildHeader();
    this.buildMonths();
    this.buildLayers();
    this.buildRight();
    this.buildTimeline();
    this.buildLegend();
    this.buildDialog();
  }

  // ---------- header ----------
  buildHeader() {
    $('#v-3d').innerHTML = icon('view3d', 16) + '<span>3D</span>';
    $('#v-plan').innerHTML = icon('plan', 16) + '<span>Planta</span>';
    $('#btn-shot').innerHTML = icon('camera', 16) + '<span class="lbl-txt">Imagen</span>';
    $('#btn-info').innerHTML = icon('info', 16) + '<span class="lbl-txt">Datos y supuestos</span>';
    $('#open-left').innerHTML = icon('layers', 18);
    $('#open-right').innerHTML = icon('chev', 18).replace('class="ic"', 'class="ic" style="transform:rotate(90deg)"');
    $('#open-right').innerHTML = '<svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';
    const setV = (plan) => {
      $('#v-3d').setAttribute('aria-pressed', String(!plan));
      $('#v-plan').setAttribute('aria-pressed', String(plan));
      this.h.onPlan(plan);
    };
    $('#v-3d').onclick = () => setV(false);
    $('#v-plan').onclick = () => setV(true);
    $('#btn-info').onclick = () => $('#info-dialog').showModal();
    $('#btn-shot').onclick = () => this.h.onShot();
    const drawer = (btn, panel, other) => {
      $(btn).onclick = () => {
        const open = !$(panel).classList.contains('open');
        $(panel).classList.toggle('open', open); $(btn).setAttribute('aria-expanded', String(open));
        $(other).classList.remove('open');
      };
    };
    drawer('#open-left', '#left', '#right');
    drawer('#open-right', '#right', '#left');
  }

  // ---------- months ----------
  buildMonths() {
    const ol = $('#months');
    const items = [{ s: 0, nm: 'Topografía original', ds: 'Vuelo con dron · 24 nov. 2026' }].concat(
      this.seq.map((m) => ({ s: m.mes, nm: `Mes ${m.mes} · ${m.nombre}`, ds: m.carbon_t ? `${fmt.n0(m.carbon_t)} t · ${fmt.n0(m.esteril)} m³ estéril` : `${fmt.n0(m.esteril)} m³ estéril · sin carbón` })),
    );
    ol.innerHTML = items.map((it) => `
      <li><button class="month" data-s="${it.s}" aria-current="false">
        <span class="sw" style="background:${this.cols[it.s]}"></span>
        <span><span class="nm" style="display:block">${esc(it.nm)}</span><span class="ds" style="display:block">${esc(it.ds)}</span></span>
        <span class="chip" data-chip></span>
      </button></li>`).join('');
    ol.querySelectorAll('.month').forEach((b) => (b.onclick = () => this.h.onState(+b.dataset.s)));
  }

  // ---------- layers ----------
  buildLayers() {
    const groups = [
      ['Terreno', [
        ['orto', 'Ortomosaico del vuelo', 'photo', true],
        ['curvas', 'Curvas de nivel (2 m y 10 m)', 'contour', true],
        ['regional', 'Terreno regional', 'photo', true],
      ]],
      ['Plan minero', [
        ['avance', 'Avance por mes (color)', 'ramp', true],
        ['diseno', 'Diseño final: crestas, pies y rampa', 'line:#16202a', true],
        ['rampa_mes', 'Rampa en operación al cierre del mes', 'dash:#7a3612', true],
        ['meses', 'Polígonos mensuales (planos)', 'line:#c46a24', false],
        ['titulo', 'Título minero FHD-161', 'dash:#16202a', true],
        ['avance_solido', 'Volumen excavado en el mes (sólido)', 'fill:#e8ae55', false],
        ['predio', 'Predio Vidal Flórez', 'line:#d39e00', true],
        ['secciones', 'Secciones A–A′ y B–B′', 'dash:#16202a', false],
        ['limite_vuelo', 'Límite del levantamiento', 'dash:#8a949d', false],
      ]],
      ['Geología', [
        ['paredes', 'Mantos en las paredes del pit', 'fill:#2b3035', true],
        ['carbon_mes', 'Carbón extraído en el mes (sólidos)', 'seams', false],
        ['enpit', 'Carbón dentro del pit (sólidos)', 'seams', false],
        ['solidos', 'Modelo de mantos, bloques 1 y 2', 'seams', false],
        ['fallas', 'Superficies de falla', 'fill:#e3a39b', false],
        ['trazas_mantos', 'Trazas de mantos (clic para ver el nombre)', 'line:#3a4046', true],
        ['trazas_fallas', 'Trazas de fallas', 'line:#c0392b', true],
        ['pozos', 'Pozos PAD 1 y PAD 2', 'fill:#16202a', true],
      ]],
    ];
    const sw = (t) => {
      if (t.startsWith('line:')) return `<span class="lsw line" style="border-color:${t.slice(5)}"></span>`;
      if (t.startsWith('dash:')) return `<span class="lsw dash" style="border-color:${t.slice(5)}"></span>`;
      if (t.startsWith('fill:')) return `<span class="lsw" style="background:${t.slice(5)}"></span>`;
      return `<span class="lsw ${t}"></span>`;
    };
    const sec = $('#layers');
    sec.innerHTML = `<div class="sec-h"><h2>Capas</h2></div>` + groups.map(([g, items]) => `
      <div class="layer-group"><div class="sub-h">${g}</div>
      ${items.map(([k, lab, t, on]) => `<label class="layer"><input type="checkbox" data-k="${k}" ${on ? 'checked' : ''}><span class="box">${check}</span>${sw(t)}<span>${esc(lab)}</span></label>`).join('')}
      </div>`).join('') + `
      <div class="slider-row"><label for="xray">Transparencia del terreno</label><output id="xray-o">0 %</output>
        <input type="range" id="xray" min="0" max="85" step="5" value="0"></div>
      <p class="note" style="margin-top:6px">Con transparencia se ven los mantos bajo la superficie. Actívela junto con «Modelo de mantos».</p>`;
    sec.querySelectorAll('input[type=checkbox]').forEach((i) => (i.onchange = () => this.h.onLayer(i.dataset.k, i.checked)));
    const x = $('#xray');
    x.oninput = () => { $('#xray-o').textContent = x.value + ' %'; this.h.onXray(1 - x.value / 100); };
    this.layerDefaults = Object.fromEntries(groups.flatMap(([, it]) => it.map(([k, , , on]) => [k, on])));
  }
  setLayerChecked(k, v) { const i = $(`#layers input[data-k="${k}"]`); if (i) { i.checked = v; this.h.onLayer(k, v); } }

  // ---------- right panel ----------
  buildRight() {
    const M = this.meta, R = M.resumen;
    const seamsX = M.mantos.filter((m) => m.en_pit_m3 != null);
    const maxT = Math.max(...seamsX.filter((m) => m.explotable).map((m) => m.en_pit_t));
    $('#right').innerHTML = `
      <section class="sec">
        <div class="sec-h"><h2>Volúmenes y reservas</h2><span class="aside" id="scope">Pit A completo</span></div>
        <div class="stats">
          <div class="stat"><div class="k">Excavación total</div><div class="v num">${fmt.n0(R.excavacion_m3)}<small>m³</small></div><div class="s" data-acc="exc"></div></div>
          <div class="stat"><div class="k">Carbón in situ</div><div class="v num">${fmt.n0(R.carbon_t)}<small>t</small></div><div class="s" data-acc="coal"></div></div>
          <div class="stat"><div class="k">Estéril en banco</div><div class="v num">${fmt.n0(R.esteril_m3)}<small>m³</small></div><div class="s" data-acc="waste"></div></div>
          <div class="stat"><div class="k">Carbón recuperable</div><div class="v num">${fmt.n0(R.recuperable_t)}<small>t</small></div><div class="s">Eficiencia del 90 %</div></div>
        </div>
      </section>
      <section class="sec">
        <div class="sec-h"><h2>Relación de descapote</h2><span class="aside">m³ de estéril por t</span></div>
        <div class="ruler" id="ruler"></div>
        <div class="ruler-legend">
          <span><i style="background:var(--ink)"></i>Pit A: ${fmt.n1(R.rd)}</span>
          <span><i style="background:var(--limit)"></i>Límite económico: ${fmt.n1(R.limite)}</span>
          <span><i style="background:var(--brand)"></i>Mes seleccionado</span>
          <span><i style="border:2px solid var(--brand);background:#fff"></i>Acumulada al mes</span>
        </div>
        <p class="note" style="margin-top:10px">El Pit A queda en el ${Math.round((R.rd / R.limite) * 100)} % del límite económico. Con recuperación del 90 % la relación es ${fmt.n2(R.rd_rec)} m³/t.</p>
      </section>
      <section class="sec">
        <div class="sec-h"><h2>Carbón por manto</h2><span class="aside">dentro del pit, in situ</span></div>
        <div class="bars">
          ${seamsX.filter((m) => m.explotable).map((m) => `
            <button class="barrow seam-btn" data-seam="${m.id}" title="Identificar el ${m.id} en el modelo">
              <span class="lab">${m.id}</span><span class="tr"><i style="background:${m.color};width:${(m.en_pit_t / maxT) * 100}%"></i></span><span class="val num">${fmt.n0(m.en_pit_t)} t</span>
              <span class="seam-meta">${fmt.n2(m.espesor)} m de espesor real · ${fmt.n0(m.en_pit_m3)} m³</span>
            </button>`).join('')}
        </div>
        <p class="waste-line">Se cuentan como estéril (&lt; 0,55 m):${seamsX.filter((m) => !m.explotable).map((m) => `<span class="d" style="background:${m.color}"></span>${m.id} ${fmt.n0(m.en_pit_m3)} m³`).join('')}</p>
      </section>
      <section class="sec">
        <div class="sec-h"><h2>Producción por mes</h2><span class="aside">Año 1</span></div>
        <div class="chart" id="chart-months"></div>
        <div class="chart-legend"><span><i style="background:var(--coal)"></i>Carbón (t)</span><span><i class="ln" style="border-color:var(--brand)"></i>Relación del mes</span><span><i class="dl"></i>Límite</span></div>
        <table class="t" style="margin-top:12px" id="tbl-months"></table>
      </section>
      <section class="sec">
        <div class="sec-h"><h2>Bancos</h2><span class="aside">10 m</span></div>
        <table class="t">
          <tr><th>Banco (cota)</th><th>Excavación m³</th><th>Carbón t</th><th>m³/t</th></tr>
          ${M.bancos.map((b) => `<tr><td>${b[0]}</td><td class="num">${fmt.n0(b[1])}</td><td class="num">${fmt.n0(b[5])}</td><td class="num">${fmt.n1(b[7])}</td></tr>`).join('')}
          <tr class="tot"><td>Total</td><td class="num">${fmt.n0(R.excavacion_m3)}</td><td class="num">${fmt.n0(R.carbon_t)}</td><td class="num">${fmt.n1(R.rd)}</td></tr>
        </table>
      </section>
      <section class="sec">
        <div class="sec-h"><h2>¿Por qué el fondo en la cota 170?</h2></div>
        <div class="chart" id="chart-depth"></div>
        <p class="note" style="margin-top:8px">Análisis de profundidad del informe (malla de 1 m, sin rampa). Relación marginal del banco que se agrega al profundizar. A la cota 160 sube a ${fmt.n1(24.96)} m³/t, por encima del límite, y el pit con su rampa ya no cabe en el área operativa.</p>
      </section>
      <section class="sec">
        <div class="sec-h"><h2>Parámetros del diseño</h2></div>
        <dl class="params">${M.geometria.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      </section>
      <section class="sec">
        <p class="note">Cifras de la tabla de la secuencia mensual de los planos (13 dic. 2026). El informe de diciembre, en malla de 1 m, daba ${fmt.n0(R.informe_excavacion_m3)} m³ y ${fmt.n0(R.informe_carbon_t)} t (${fmt.n2(R.informe_rd)} m³/t). <button class="btn small ghost" id="more-info" style="padding:0;height:auto;color:var(--brand)">Ver supuestos</button></p>
      </section>`;
    $('#more-info').onclick = () => $('#info-dialog').showModal();
    $('#right').querySelectorAll('[data-seam]').forEach((b) => (b.onclick = () => this.h.onSeam(b.dataset.seam)));
    this.drawRulerBase();
    this.drawDepthChart();
  }

  drawRulerBase() {
    const W = 316, H = 80, x0 = 8, x1 = W - 8, max = 25;
    const X = (v) => x0 + ((x1 - x0) * v) / max;
    this.rulerX = X;
    const R = this.meta.resumen;
    const ticks = [0, 5, 10, 15, 20, 25];
    $('#ruler').innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Relación de descapote frente al límite económico">
        <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fbecea"/><line x1="0" y1="0" x2="0" y2="5" stroke="#f0c6c1" stroke-width="2"/></pattern></defs>
        <rect x="${x0}" y="30" width="${X(R.limite) - x0}" height="10" rx="2" fill="#eef1f3"/>
        <rect x="${X(R.limite)}" y="30" width="${x1 - X(R.limite)}" height="10" fill="url(#hatch)"/>
        ${ticks.map((t) => `<line x1="${X(t)}" x2="${X(t)}" y1="42" y2="46" stroke="#b4bcc3"/><text x="${X(t)}" y="58" text-anchor="middle" font-size="10.5" fill="#66717c">${t}</text>`).join('')}
        <line x1="${X(R.limite)}" x2="${X(R.limite)}" y1="24" y2="46" stroke="var(--limit)" stroke-width="2"/>
        <text x="${X(R.limite) + 4}" y="20" font-size="10.5" font-weight="600" fill="var(--limit)">${fmt.n1(R.limite)}</text>
        <g><line x1="${X(R.rd)}" x2="${X(R.rd)}" y1="24" y2="46" stroke="var(--ink)" stroke-width="2.5"/>
          <text x="${X(R.rd)}" y="20" text-anchor="middle" font-size="10.5" font-weight="650" fill="var(--ink)">Pit ${fmt.n1(R.rd)}</text></g>
        <g id="r-acc" style="transition:transform .6s var(--ease), opacity .3s"><circle cx="0" cy="35" r="6" fill="#fff" stroke="var(--brand)" stroke-width="2.4"/></g>
        <g id="r-mon" style="transition:transform .6s var(--ease), opacity .3s"><circle cx="0" cy="35" r="4.2" fill="var(--brand)"/></g>
        <text id="r-txt" x="${x0}" y="${H - 2}" font-size="11.5" font-weight="560" fill="#16202a"></text>
      </svg>`;
  }

  updateRuler(s) {
    const m = s >= 1 ? this.seq[s - 1] : null;
    const mon = $('#r-mon'), acc = $('#r-acc'), txt = $('#r-txt');
    if (m && m.rd != null) { mon.style.transform = `translateX(${this.rulerX(m.rd)}px)`; mon.style.opacity = 1; } else mon.style.opacity = 0;
    if (m && m.rd_acum != null) { acc.style.transform = `translateX(${this.rulerX(m.rd_acum)}px)`; acc.style.opacity = 1; } else acc.style.opacity = 0;
    txt.textContent = !m ? 'Antes de iniciar la explotación' : m.rd == null ? `Mes ${s}: descapote, sin carbón` : `Mes ${s}: ${fmt.n1(m.rd)} m³/t · acumulada ${fmt.n1(m.rd_acum)} m³/t`;
  }

  drawMonthChart(s) {
    const W = 316, H = 150, l = 34, r = 30, t = 10, b = 22;
    const seq = this.seq, maxT = 6000, maxR = 20;
    const bw = (W - l - r) / seq.length;
    const Y = (v) => t + (H - t - b) * (1 - v / maxT);
    const YR = (v) => t + (H - t - b) * (1 - v / maxR);
    const pts = seq.filter((m) => m.rd != null).map((m) => [l + bw * (m.mes - 1) + bw / 2, YR(m.rd)]);
    const lim = this.meta.resumen.limite;
    $('#chart-months').innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Carbón y relación de descapote por mes">
        ${s >= 1 ? `<rect x="${l + bw * (s - 1) + 2}" y="${t - 4}" width="${bw - 4}" height="${H - t - b + 4}" rx="4" fill="var(--brand-soft)"/>` : ''}
        ${[0, 2000, 4000, 6000].map((v) => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eef1f3"/><text class="ax" x="${l - 6}" y="${Y(v) + 3.5}" text-anchor="end">${v / 1000 ? fmt.n0(v / 1000) + ' mil' : '0'}</text>`).join('')}
        ${[0, 10, 20].map((v) => `<text class="ax" x="${W - r + 6}" y="${YR(v) + 3.5}">${v}</text>`).join('')}
        <line x1="${l}" x2="${W - r}" y1="${YR(lim)}" y2="${YR(lim)}" stroke="var(--limit)" stroke-dasharray="4 3" stroke-width="1.4"/>
        ${seq.map((m) => {
          const x = l + bw * (m.mes - 1) + bw * 0.28, w = bw * 0.44;
          const sel = m.mes === s;
          return `<rect x="${x}" y="${Y(m.carbon_t)}" width="${w}" height="${Math.max(0, H - b - Y(m.carbon_t))}" rx="2" fill="${sel ? 'var(--brand-2)' : 'var(--coal)'}" opacity="${s && m.mes > s ? 0.28 : 1}"><title>Mes ${m.mes}: ${fmt.n0(m.carbon_t)} t</title></rect>
            <text class="ax" x="${l + bw * (m.mes - 1) + bw / 2}" y="${H - 6}" text-anchor="middle" ${sel ? 'style="fill:var(--brand);font-weight:650"' : ''}>${m.mes}</text>`;
        }).join('')}
        <polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="var(--brand)" stroke-width="2"/>
        ${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="#fff" stroke="var(--brand)" stroke-width="2"/>`).join('')}
        <text class="ax" x="${l - 6}" y="${H - 6}" text-anchor="end">Mes</text>
      </svg>`;
    $('#tbl-months').innerHTML = `<tr><th>Mes</th><th>Estéril m³</th><th>Carbón t</th><th>m³/t</th><th>Acum. t</th></tr>` +
      this.seq.map((m) => `<tr class="${m.mes === s ? 'hl' : ''}"><td>${m.mes}</td><td class="num">${fmt.n0(m.esteril)}</td><td class="num">${fmt.n0(m.carbon_t)}</td><td class="num">${m.rd == null ? '–' : fmt.n1(m.rd)}</td><td class="num">${fmt.n0(m.acum_t)}</td></tr>`).join('') +
      `<tr class="tot"><td>Total</td><td class="num">${fmt.n0(this.meta.resumen.esteril_m3)}</td><td class="num">${fmt.n0(this.meta.resumen.carbon_t)}</td><td class="num">${fmt.n1(this.meta.resumen.rd)}</td><td></td></tr>`;
  }

  drawDepthChart() {
    const W = 316, H = 150, l = 34, r = 12, t = 14, b = 34;
    const rows = this.meta.profundidad, lim = this.meta.resumen.limite, maxR = 30;
    const X = (z) => l + ((200 - z) / 50) * (W - l - r);
    const Y = (v) => t + (H - t - b) * (1 - Math.min(v, maxR) / maxR);
    const pts = rows.map((rw) => [X(rw[0]), Y(rw[4])]);
    $('#chart-depth').innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Relación marginal según la cota del fondo">
        ${[0, 10, 20, 30].map((v) => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eef1f3"/><text class="ax" x="${l - 6}" y="${Y(v) + 3.5}" text-anchor="end">${v}</text>`).join('')}
        <rect x="${X(165)}" y="${t}" width="${W - r - X(165)}" height="${H - t - b}" fill="#fbecea" opacity=".7"/>
        <line x1="${l}" x2="${W - r}" y1="${Y(lim)}" y2="${Y(lim)}" stroke="var(--limit)" stroke-dasharray="4 3" stroke-width="1.4"/>
        <text class="ax" x="${W - r - 2}" y="${Y(lim) - 5}" text-anchor="end" style="fill:var(--limit)">límite ${fmt.n1(lim)}</text>
        <polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="1.8"/>
        ${rows.map((rw, i) => `<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="${rw[0] === 170 ? 5 : 3}" fill="${rw[0] === 170 ? 'var(--brand)' : '#fff'}" stroke="${rw[4] > lim ? 'var(--limit)' : 'var(--ink)'}" stroke-width="1.8"><title>Fondo ${rw[0]}: marginal ${fmt.n2(rw[4])} m³/t · acumulada ${fmt.n2(rw[3])}</title></circle>
          <text class="ax" x="${pts[i][0]}" y="${H - 8}" text-anchor="middle" ${rw[0] === 170 ? 'style="fill:var(--brand);font-weight:650"' : ''}>${rw[0]}</text>`).join('')}
        <text class="ax" x="${pts[3][0] + 8}" y="${pts[3][1] + 14}" style="fill:var(--brand);font-weight:600">fondo elegido</text>
        <text class="ax" x="${l - 6}" y="${t - 2}" text-anchor="end">m³/t</text>
        <text class="ax" x="${W - r}" y="${H - 8 + 13}" text-anchor="end">cota del fondo (m s. n. m.)</text>
      </svg>`;
  }

  // ---------- timeline ----------
  buildTimeline() {
    $('#play').innerHTML = icon('play', 18);
    const labels = ['Original', 'Mes 1', 'Mes 2', 'Mes 3', 'Mes 4', 'Mes 5', 'Mes 6'];
    $('#stops').innerHTML = labels.map((l, i) => `<button class="stop" style="left:calc(8px + (100% - 16px) * ${i / 6})" data-s="${i}" aria-label="${i ? l : 'Topografía original'}"><span class="pt"></span><span class="tl">${l}</span></button>`).join('');
    $('#stops').querySelectorAll('.stop').forEach((b) => (b.onclick = () => this.h.onState(+b.dataset.s)));
    $('#play').onclick = () => this.h.onPlay();
  }
  setPlaying(p) {
    $('#play').innerHTML = icon(p ? 'pause' : 'play', 18);
    $('#play').setAttribute('aria-label', p ? 'Pausar la secuencia' : 'Reproducir la secuencia');
  }

  buildLegend() {
    const M = this.meta;
    $('#legend-float').innerHTML = `
      <span class="it lg-av" style="color:var(--ink-3)">Avance</span>
      ${[1, 2, 3, 4, 5, 6].map((i) => `<span class="it lg-av"><i class="sw" style="background:${this.cols[i]}"></i>${i}</span>`).join('')}
      <span class="lg-av" style="width:1px;height:14px;background:var(--line)"></span>
      <span class="it lg-wall"><i class="sw lg-wall-sw"></i>Carbón en las paredes</span>
      <span class="lg-wall" style="width:1px;height:14px;background:var(--line)"></span>
      <span class="it" style="color:var(--ink-3)">Sólidos</span>
      ${['M80', 'M90', 'M100'].map((id) => `<span class="it"><i class="sw" style="background:${M.mantos.find((m) => m.id === id).color}"></i>${id}</span>`).join('')}`;
  }

  // ---------- state ----------
  update(s) {
    this.state = s;
    document.querySelectorAll('.month').forEach((b) => {
      const k = +b.dataset.s;
      b.setAttribute('aria-current', String(k === s));
      const c = b.querySelector('[data-chip]');
      c.className = k === s ? 'chip now' : k < s ? 'st done' : 'st';
      c.innerHTML = k === s ? 'En vista' : k < s ? '<svg width="16" height="16" viewBox="0 0 16 16" aria-label="Ejecutado"><circle cx="8" cy="8" r="7" fill="#eaf3ee"/><path d="M4.8 8.2 7 10.3 11.2 5.8" fill="none" stroke="#2f7d4f" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '<svg width="16" height="16" viewBox="0 0 16 16" aria-label="Pendiente"><circle cx="8" cy="8" r="6.2" fill="none" stroke="#c3cad0" stroke-width="1.5" stroke-dasharray="2.4 2"/></svg>';
    });
    const m = s >= 1 ? this.seq[s - 1] : null;
    const seamTxt = m && m.carbon_t ? ' Carbón del mes: ' + ['M80', 'M90', 'M100'].filter((k) => m.mantos[k]).map((k) => `${k} ${fmt.n0(m.mantos[k].t)} t`).join(' · ') + '.' : '';
    $('#month-text').innerHTML = m ? `<b style="color:var(--ink)">Mes ${s}.</b> ${esc(m.texto)}${seamTxt}` : 'Superficie del levantamiento con dron antes de la explotación. Las cifras de la derecha son las del pit completo.';
    document.querySelectorAll('.stop').forEach((b) => {
      const k = +b.dataset.s;
      b.classList.toggle('done', k < s);
      b.setAttribute('aria-current', String(k === s));
    });
    $('#track-fill').style.width = `calc((100% - 16px) * ${s / 6})`;
    const R = this.meta.resumen;
    const cumExc = m ? m.acum_exc : 0;
    const cumW = m ? m.acum_est : 0;
    const cumT = m ? m.acum_t : 0;
    const pct = (a, b) => Math.round((a / b) * 100);
    $('#scope').textContent = s === 0 ? 'Pit A completo · sin iniciar' : s === 6 ? 'Pit A completo · ejecutado' : `Pit A completo · al mes ${s}`;
    const acc = (k, html) => { const el = document.querySelector(`[data-acc="${k}"]`); if (el) el.innerHTML = html; };
    const line = (v, tot) => `Mes ${s}: <b class="num">${fmt.n0(v)}</b> · ${pct(v, tot)} %`;
    acc('exc', s ? line(cumExc, R.excavacion_m3) : 'Sin iniciar');
    acc('coal', s ? line(cumT, R.carbon_t) : 'Sin iniciar');
    acc('waste', s ? line(cumW, R.esteril_m3) : 'Sin iniciar');
    $('#tl-read').innerHTML = s === 0
      ? `<div class="a">Topografía original</div><div class="b">Vuelo con dron del 24 nov. 2026</div>`
      : `<div class="a">Mes ${s} · <span class="num">${fmt.n0(cumT)}</span> t acumuladas</div><div class="b">${m.rd == null ? 'Descapote, sin carbón' : `Relación del mes ${fmt.n1(m.rd)} · acumulada ${fmt.n1(m.rd_acum)} m³/t`}</div>`;
    this.updateRuler(s);
    this.drawMonthChart(s);
    const rdNow = s === 0 ? null : m.rd_acum;
    $('#kpi-strip').innerHTML = s === 0
      ? `<span>Pit A: <b>${fmt.n0(R.excavacion_m3)}</b> m³ · <b>${fmt.n0(R.carbon_t)}</b> t · <b>${fmt.n1(R.rd)}</b> m³/t</span><span class="lim">límite ${fmt.n1(R.limite)}</span>`
      : `<span>Mes ${s}: <b>${fmt.n0(cumExc)}</b> m³ · <b>${fmt.n0(cumT)}</b> t</span><span>Relación ${rdNow == null ? '–' : `<b>${fmt.n1(rdNow)}</b> m³/t`}</span><span class="lim">límite ${fmt.n1(R.limite)}</span>`;
  }

  // ---------- dialog ----------
  buildDialog() {
    const M = this.meta, P = M.proyecto, E = M.economia;
    $('#info-dialog').innerHTML = `
      <div class="dlg-h"><h2 id="info-title">Datos, fuentes y supuestos</h2><button class="btn small ghost" id="dlg-x" aria-label="Cerrar">${icon('close', 16)}</button></div>
      <div class="dlg-b">
        <h3>El proyecto</h3>
        <p>${esc(P.titulo)}. ${esc(P.contrato)}, titular ${esc(P.titular)} (grupo ${esc(P.grupo)}). ${esc(P.sitio)}, ${esc(P.municipio)}. Explotación a cielo abierto por bancos descendentes de los mantos M80, M90 y M100 de la Formación Umir.</p>
        <h3>Fuentes</h3>
        <ul>
          <li>${esc(P.vuelo)}. El modelo de superficie incluye las copas de los árboles (5 a 6 m).</li>
          <li>Diseño del pit, superficies, mantos y fallas: archivos de Surpac del diseño del Pit A y del modelo geológico de los mantos cortados por PAD 1 (12 dic. 2026).</li>
          <li>Secuencia mensual: planos de secuencia del Pit A, año 1, meses 1 a 6 (13 dic. 2026, DXF y tabla de volúmenes). Superficies de fin de mes, sólidos de avance y carbón de cada manto por mes reconstruidos con las curvas de 2 m y los polígonos de cada plano; rampa en operación al cierre de cada mes tomada de los planos.</li><li>Análisis de profundidad, parámetros del diseño y límite económico: informe «Diseño minero del Pit A (mantos M80 – M100)», diciembre de 2026.</li>
          <li>Coordenadas ${esc(P.crs)}</li>
        </ul>
        <h3>Secuencia mensual en el modelo</h3>
        <p>${esc(M.nota_secuencia)}</p>
        <h3>Límite económico</h3>
        <p>Relación de equilibrio = (precio − otros costos) / costo del estéril = (${fmt.n0(E.precio)} − ${fmt.n0(E.otros_costos)}) / C<sub>est</sub>. Con $ ${fmt.n0(E.costo_esteril_propuesta)}/m³ resulta ${fmt.n1(E.rd_eq[0])} m³/t y con $ ${fmt.n0(E.costo_esteril_cotizado)}/m³, ${fmt.n1(E.rd_eq[1])} m³/t. Se adoptó ${fmt.n1(M.resumen.limite)} m³/t. ${esc(E.nota)}</p>
        <h3>Supuestos y recomendaciones</h3>
        <ul>${M.supuestos.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        <h3>Cómo usar el visor</h3>
        <ul>
          <li>Arrastre para girar, clic derecho o dos dedos para desplazar, rueda o pellizco para acercar. En Planta se arrastra para desplazar.</li>
          <li>Herramientas a la derecha de la vista: identificar, distancia, altura, área y perfil. Esc cancela; doble clic o Enter cierra el área. Un clic sobre una traza muestra el nombre del manto.</li><li>El avión inicia la vista de vuelo; puede pausarla o salir con Esc.</li>
          <li>La línea de tiempo cambia la superficie del pit mes a mes y las cifras de la derecha.</li>
        </ul>
        <p class="credit">Elaboró: Msc. Ing. Osney Izaquita · Geología SIG, INVERCOAL · Diciembre de 2026</p>
      </div>`;
    $('#dlg-x').onclick = () => $('#info-dialog').close();
  }
}
