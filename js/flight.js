// Vista de vuelo: recorrido de cámara sobre el Pit A y hacia PAD 1.
import * as THREE from 'three';
import { icon } from './icons.js?v=20261213b';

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

  start() {
    const S = this.S;
    if (S.isPlan()) this.opts.onNeed3D?.();
    this.active = true; this.paused = false; this.t = 0; this.lastState = -1;
    this.el.hidden = false; this.setPauseLabel();
    document.querySelector('#viewport').classList.add('flying');
    S.controls.enabled = false;
    this.opts.onStart?.();
    cancelAnimationFrame(S.camFrame);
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

  apply() {
    const S = this.S;
    const u = this.t < 0.5 ? 2 * this.t * this.t : 1 - Math.pow(-2 * this.t + 2, 2) / 2; // suave al inicio y al final
    const p = this.pos.getPoint(u), q = this.tgt.getPoint(u);
    const h = S.heightLocal(p.x, p.z);
    if (!Number.isNaN(h) && p.y < h + 14) p.y = h + 14; // nunca bajo el terreno
    const aspect=S.container.clientWidth/S.container.clientHeight;
    p.sub(q).multiplyScalar(Math.max(1,1.09/aspect)).add(q);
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
