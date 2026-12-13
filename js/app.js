import { loadAll, fmt } from './data.js?v=20261213c';
import { PitScene } from './scene.js?v=20261213c';
import { UI } from './ui.js?v=20261213c';
import { Tools } from './tools.js?v=20261213c';
import { Flight } from './flight.js?v=20261213c';

const $ = (s) => document.querySelector(s);

async function main() {
  const bar = $('#load-bar'), msg = $('#load-msg');
  let D;
  try {
    D = await loadAll((f, m) => { bar.style.width = Math.round(f * 85) + '%'; msg.textContent = m; });
  } catch (e) {
    showError(e); return;
  }
  msg.textContent = 'Armando el modelo 3D…';
  await new Promise((r) => requestAnimationFrame(r));

  let S, ui, tools;
  try {
    S = new PitScene($('#viewport'), $('#labels'), D);
    await S.init();
  } catch (e) { showError(e); return; }
  bar.style.width = '100%';

  let playing = false, timer = null;
  const setState = (s, animate = true) => {
    S.setState(s, animate);
    ui.update(s);
  };
  S.onStateApplied = () => tools?.refreshProfile();

  const layerAct = {
    orto: (v) => S.setUniform('uOrtho', v ? 1 : 0),
    curvas: (v) => S.setUniform('uContours', v ? 1 : 0),
    regional: (v) => { S.meshR.visible = v; S.dirty = true; },
    avance: (v) => S.setUniform('uSeq', v ? 1 : 0),
    paredes: (v) => S.setUniform('uSeamOn', v ? 1 : 0),
  };
  ui = new UI(D.meta, {
    onState: (s) => { stopPlay(); setState(s); },
    onPlan: (p) => { S.setPlan(p); },
    onLayer: (k, v) => {
      if (layerAct[k]) layerAct[k](v);
      else if (S.layers[k]) { S.layers[k].visible = v; S.dirty = true; }
      if (k === 'solidos' && v && S.matP.opacity > 0.99) {
        // sin transparencia, los mantos quedan bajo la superficie: se sugiere con la nota de la capa
      }
    },
    onXray: (o) => S.setTerrainOpacity(o),
    onPlay: () => (playing ? stopPlay() : startPlay()),
    onShot: () => shot(),
    onSeam: (id) => { tools.setTool('identify'); tools.selectSeam(id); },
  });
  tools = new Tools(S, D.meta, D.lineas);
  tools.onNeedLayer = (k, v = true) => ui.setLayerChecked(k, v);
  const flight = new Flight(S, {
    onState: (s) => setState(s),
    onNeed3D: () => document.querySelector('#v-3d').click(),
    onStart: () => { stopPlay(); tools.setTool('identify'); tools.hideIdentify(); document.querySelector('[data-view=vuelo]')?.setAttribute('aria-pressed', 'true'); },
    onEnd: () => document.querySelector('[data-view=vuelo]')?.setAttribute('aria-pressed', 'false'),
  });
  tools.onFlight = () => (flight.active ? flight.stop() : flight.start());
  tools.onEscape = () => { if (flight.active) { flight.stop(); return true; } return false; };
  S.renderer.domElement.addEventListener('pointerdown', () => { if (flight.active && !flight.paused) flight.togglePause(); });

  // modo promocional: sin marca, sin ubicación ni coordenadas
  const promo = new URLSearchParams(location.search).has('promo');
  if (promo) {
    document.body.classList.add('promo');
    document.querySelector('.titles h1').textContent = 'Portal de planeamiento minero · Pit A';
    document.querySelector('.titles p').textContent = 'Diseño, mantos de carbón y secuencia de explotación a cielo abierto';
    ui.layerDefaults.titulo = false; ui.layerDefaults.predio = false;
    for (const k of ['titulo', 'predio']) { const i = document.querySelector(`#layers input[data-k="${k}"]`); if (i) i.checked = false; }
  }
  // estados iniciales de capas
  for (const [k, v] of Object.entries(ui.layerDefaults)) ui.h.onLayer(k, v);
  setState(6, false);

  function startPlay() {
    playing = true; ui.setPlaying(true);
    let s = S.state >= 6 ? 0 : S.state;
    setState(s);
    timer = setInterval(() => {
      s++;
      if (s > 6) { stopPlay(); return; }
      setState(s);
    }, 1700);
  }
  function stopPlay() { playing = false; clearInterval(timer); ui.setPlaying(false); }

  function shot() {
    S.dirty = true; S.render();
    const url = S.renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url; a.download = `PitA_Vidal_${S.state === 0 ? 'original' : 'mes' + S.state}.png`;
    a.click();
  }

  $('#compass').onclick = () => {
    if (S.isPlan()) return;
    const t = S.controls.target, p = S.camera.position;
    const d = Math.hypot(p.x - t.x, p.z - t.z);
    S.flyTo(t.clone(), t.clone().set(t.x, p.y, t.z + d));
  };

  const rose = $('#compass-rose');
  const scaleBar = $('#scale-bar'), scaleLbl = $('#scale-lbl');
  let lastMpp = 0;
  function loop() {
    const drew = S.render();
    if (drew) {
      const az = S.azimuth();
      rose.setAttribute('transform', `rotate(${(-az * 180) / Math.PI} 15 15)`);
      const mpp = S.metersPerPixel();
      if (Math.abs(mpp - lastMpp) / (mpp || 1) > 0.01) {
        lastMpp = mpp;
        const target = mpp * 90, p = Math.pow(10, Math.floor(Math.log10(target)));
        const nice = [1, 2, 5, 10].map((k) => k * p).filter((k) => k <= target).pop() || p;
        scaleBar.style.width = Math.round(nice / mpp) + 'px';
        scaleLbl.textContent = nice >= 1000 ? fmt.n1(nice / 1000) + ' km' : fmt.n0(nice) + ' m';
      }
    }
    requestAnimationFrame(loop);
  }
  loop();
  window.addEventListener('resize', () => ui.update(S.state));
  $('#loading').classList.add('gone');
  window.__pit = { S, ui, tools, flight };
}

function showError(e) {
  console.error(e);
  const el = $('#load-err');
  el.hidden = false;
  el.textContent = 'No se pudo cargar el visor: ' + (e.message || e) + '. Recargue la página; si persiste, use un navegador actualizado (Chrome, Edge o Firefox).';
  $('#load-msg').textContent = 'Algo falló al cargar los datos.';
}

main();
