// Vista de vuelo: recorrido de cámara sobre el Pit A y hacia PAD 1.
import * as THREE from 'three';
import { icon } from './icons.js?v=20261214a';

const $ = (s) => document.querySelector(s);

// [posición, punto de mira] en coordenadas locales (x = E − E0, y = cota, z = −(N − N0))
function buildKeys() {
  const K = [[[-760, 640, 900], [60, 200, 250]]];
  // órbita alrededor del pit: se acerca a mitad de vuelta y vuelve a abrirse
  for (let i = 0; i <= 10; i++) {
    const a = THREE.MathUtils.degToRad(205 + i * 32), s = Math.sin((Math.PI * i) / 10);
    const r = 250 - 105 * s, h = 300 - 62 * s;
    K.push([[r * Math.sin(a), h, r * Math.cos(a)], [6 * Math.sin(a + 1), 181, 6 * Math.cos(a + 1)]]);
  }
  K.push([[220, 300, 330], [87, 195, 230]]); // hacia PAD 1
  K.push([[-40, 310, 420], [40, 190, 150]]);
  K.push([[-210, 345, 235], [2, 184, -4]]);
  return K;
}
const KEYS = buildKeys();

export class Flight {
  constructor(S, opts) {
    this.S = S;
    this.opts = opts; // { onState(s), onStart(), onEnd() }
    this.dur = 60; // s
    this.pos = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[0])), false, 'centripetal');
    this.tgt = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, 'centripetal');
    this.active = false; this.paused = false; this.t = 0;
    this.withSeq = true;
    this.buildCard();
  }

  buildCard() {
    const el = document.createElement('div');
    el.className = 'flight-bar';
    el.id = 'flight-bar';
    el.hidden = true;
    el.innerHTML = `
      <span class="fl-ic">${icon('plane', 16)}</span>
      <div class="fl-main"><div class="fl-t">Vuelo sobre el Pit A</div><div class="fl-p"><i id="fl-prog"></i></div></div>
      <label class="fl-seq"><input type="checkbox" id="fl-seq" checked> Con la secuencia</label>
      <button class="btn small" id="fl-pause"></button>
      <button class="btn small" id="fl-stop">${icon('stop', 14)}<span>Salir</span></button>`;
    $('#viewport').appendChild(el);
    this.el = el;
    $('#fl-pause').onclick = () => this.togglePause();
    $('#fl-stop').onclick = () => this.stop();
    $('#fl-seq').onchange = (e) => { this.withSeq = e.target.checked; };
    this.setPauseLabel();
  }
  setPauseLabel() { $('#fl-pause').innerHTML = icon(this.paused ? 'play' : 'pause', 14) + `<span>${this.paused ? 'Seguir' : 'Pausa'}</span>`; }

  // recorrido técnico: paradas con leyenda (se calcula al iniciar, con los datos del modelo)
  buildTour() {
    const S = this.S, V = THREE.Vector3, L = S.D.lineas, st = [];
    st.push(['Pit A sobre el vuelo con dron · diseño final', new V(-210, 345, 235), new V(2, 184, -4)]);
    const ramp = L.pit_diseno.find((s) => s.n === 'EJE RAMPA');
    if (ramp) {
      const n = ramp.p.length / 3, at = (f) => { const k = Math.floor((n - 1) * f) * 3; return new V(ramp.p[k], ramp.p[k + 1], ramp.p[k + 2]); };
      const a = at(0.22), b = at(0.42), dir = b.clone().sub(a).setY(0).normalize();
      st.push(['Rampa de acceso · 12,5 m de ancho y 10 % de pendiente', a.clone().addScaledVector(dir, -38).add(new V(0, 30, 0)), b.clone().add(new V(0, -2, 0))]);
    }
    const w = S.seamWallPoint('M100') || S.seamWallPoint('M90');
    if (w) {
      const out = new V(2, w.y, -4).sub(w).setY(0).normalize();
      st.push(['Mantos M80, M90 y M100 expuestos en la pared', w.clone().addScaledVector(out, 125).add(new V(0, 62, 0)), w.clone().add(new V(0, -4, 0))]);
    }
    st.push(['Fondo del pit · cota 170', new V(-70, 250, 95), new V(4, 172, -2)]);
    st.push(['Pozo PAD 1 · mantos cortados por la perforación', new V(-330, 330, 360), new V(45, 165, 115)]);
    st.push(['Pit A sobre el vuelo con dron · diseño final', new V(-210, 345, 235), new V(2, 184, -4)]);
    this.stops = st;
    this.MOVE = 4.2; this.HOLD = 3.2;
    return st.length * (this.MOVE + this.HOLD);
  }

  start(kind = 'vuelo') {
    const S = this.S;
    this.kind = kind;
    if (kind === 'tecnico') { this.dur = this.buildTour(); this.from = { p: S.camera.position.clone(), q: S.controls.target.clone() }; this.opts.onState(6); }
    else this.dur = 60;
    this.el.querySelector('.fl-t').textContent = kind === 'tecnico' ? 'Recorrido técnico' : 'Vuelo sobre el Pit A';
    this.el.querySelector('.fl-seq').style.display = kind === 'tecnico' ? 'none' : '';
    if (S.isPlan()) this.opts.onNeed3D?.();
    this.active = true; this.paused = false; this.t = 0; this.lastState = -1;
    this.el.hidden = false; this.setPauseLabel();
    document.querySelector('#viewport').classList.add('flying');
    S.controls.enabled = false;
    this.opts.onStart?.();
    this.prev = performance.now();
    const step = (now) => {
      if (!this.active) return;
      const dt = Math.min(0.25, (now - this.prev) / 1000); this.prev = now;
      if (!this.paused) this.t = Math.min(1, this.t + dt / this.dur);
      this.apply();
      if (this.t >= 1) { this.stop(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  applyTour() {
    const S = this.S, T = this.t * this.dur, seg = this.MOVE + this.HOLD;
    const i = Math.min(this.stops.length - 1, Math.floor(T / seg)), f = Math.min(1, (T - i * seg) / this.MOVE);
    const e = f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
    const prev = i === 0 ? this.from : { p: this.stops[i - 1][1], q: this.stops[i - 1][2] };
    const [cap, p1, q1] = this.stops[i];
    const p = prev.p.clone().lerp(p1, e), q = prev.q.clone().lerp(q1, e);
    p.y += Math.sin(Math.PI * e) * 18; // arco suave entre paradas
    const h = S.heightLocal(p.x, p.z); if (!Number.isNaN(h) && p.y < h + 14) p.y = h + 14;
    S.camera.position.copy(p); S.controls.target.copy(q); S.camera.lookAt(q); S.dirty = true;
    const t = this.el.querySelector('.fl-t'), txt = `${i + 1}/${this.stops.length} · ${cap}`;
    if (t.textContent !== txt) t.textContent = txt;
    $('#fl-prog').style.width = (this.t * 100).toFixed(1) + '%';
  }

  apply() {
    if (this.kind === 'tecnico') { this.applyTour(); return; }
    const S = this.S;
    const u = this.t < 0.5 ? 2 * this.t * this.t : 1 - Math.pow(-2 * this.t + 2, 2) / 2; // suave al inicio y al final
    const p = this.pos.getPoint(u), q = this.tgt.getPoint(u);
    const h = S.heightLocal(p.x, p.z);
    if (!Number.isNaN(h) && p.y < h + 14) p.y = h + 14; // nunca bajo el terreno
    S.camera.position.copy(p);
    S.controls.target.copy(q);
    S.camera.lookAt(q);
    S.dirty = true;
    $('#fl-prog').style.width = (this.t * 100).toFixed(1) + '%';
    if (this.withSeq) {
      // la secuencia avanza durante el tramo sobre el pit
      const s = Math.max(0, Math.min(6, Math.floor(((u - 0.08) / 0.62) * 7)));
      if (s !== this.lastState) { this.lastState = s; this.opts.onState(s); }
    }
  }

  togglePause() { this.paused = !this.paused; this.prev = performance.now(); this.setPauseLabel(); }

  stop() {
    if (!this.active) return;
    this.active = false;
    this.el.hidden = true;
    document.querySelector('#viewport').classList.remove('flying');
    this.S.controls.enabled = true;
    this.S.controls.update();
    this.opts.onEnd?.();
  }
}
