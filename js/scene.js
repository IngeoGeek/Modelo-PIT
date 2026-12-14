// Escena 3D: terreno del vuelo, superficies mensuales del pit, mantos, fallas, sondajes y líneas de diseño.
// Coordenadas locales: x = E − E0, y = cota, z = −(N − N0)  (EPSG:3116)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { decodeGrid } from './data.js?v=20261214b';

export const SEAM_ORDER = ['M80', 'M90', 'M95', 'M100', 'M109', 'M110', 'M115', 'M116', 'M117', 'M118', 'M119', 'M120'];

export class PitScene {
  constructor(container, labelsEl, D) {
    this.D = D;
    this.meta = D.meta;
    this.E0 = this.meta.origin.E;
    this.N0 = this.meta.origin.N;
    this.container = container;
    this.labelsEl = labelsEl;
    this.state = 6;
    this.layers = {};
    this.labels = [];
    this.lineMats = [];
    this.clipMats = new Set();
    this.dirty = true;
    this.seamColor = Object.fromEntries(this.meta.mantos.map((m) => [m.id, m.color]));
    this.monthColors = this.meta.meses_color.map((c) => new THREE.Color(c));

    const r = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.setClearColor(0xffffff, 1);
    r.localClippingEnabled = true;
    container.prepend(r.domElement);
    r.domElement.setAttribute('tabindex', '0');
    r.domElement.setAttribute('aria-label', 'Vista 3D del Pit A');
    this.renderer = r;

    this.scene = new THREE.Scene();
    this.persp = new THREE.PerspectiveCamera(34, 1, 0.5, 30000);
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -5000, 20000);
    this.camera = this.persp;
    this.controls = new OrbitControls(this.persp, r.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.screenSpacePanning = true;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 6000;
    this.controls.addEventListener('change', () => (this.dirty = true));
    this.panMode = false;
    this.applyMouse();
    // la rueda presionada desplaza la vista (como en ArcGIS); evita el autodesplazamiento del navegador
    r.domElement.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });

    const hemi = new THREE.HemisphereLight(0xffffff, 0xcfc8bc, 1.55);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.9);
    sun.position.set(-0.75, 1.05, -0.55); // desde el NW, como el sombreado clásico
    this.scene.add(sun); this.scene.add(sun.target);
    const fill = new THREE.DirectionalLight(0xffffff, 0.35);
    fill.position.set(0.6, 0.5, 0.8);
    this.scene.add(fill);
    this.lights = { hemi, sun, fill };
    // sombras del sol solo sobre el pit y su entorno
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const sc = sun.shadow.camera; sc.left = -330; sc.right = 330; sc.top = 330; sc.bottom = -330; sc.near = 10; sc.far = 2400;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.9;
    // cielo y bruma para el modo realista
    const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256;
    const cx = cv.getContext('2d'), gr = cx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#9fb3c6'); gr.addColorStop(0.55, '#cdd8e1'); gr.addColorStop(1, '#e6e9e8');
    cx.fillStyle = gr; cx.fillRect(0, 0, 2, 256);
    this.skyTex = new THREE.CanvasTexture(cv); this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.fog = new THREE.Fog(0xdfe4e6, 1400, 5200);
    this.mode = 'tecnico';

    this.clipPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
    this.clipOn = false;

    this.buildTerrain();
    this.buildLines();
    this.buildDrillholes();
    this.markerGroup = new THREE.Group();
    this.markerGroup.renderOrder = 20;
    this.scene.add(this.markerGroup);

    this.resize();
    new ResizeObserver(() => this.resize()).observe(container);
  }

  async init() {
    await this.buildModels();
    this.setState(this.state, false);
    this.viewPreset('pit', false);
  }

  // ---------------- coordinates ----------------
  toLocal(E, N, Z) { return new THREE.Vector3(E - this.E0, Z, -(N - this.N0)); }
  toWorld(v) { return { E: v.x + this.E0, N: -v.z + this.N0, Z: v.y }; }

  // ---------------- terrain ----------------
  terrainMaterial(tex, isPit) {
    const m = new THREE.MeshLambertMaterial({ map: tex });
    const u = {
      uMonthCol: { value: this.monthColors },
      uSeq: { value: 1 },
      uSeamOn: { value: 1 },
      uExcOn: { value: 1 },
      uContours: { value: 1 },
      uRock: { value: new THREE.Color('#cdc5b8') },
      uOrtho: { value: 1 },
      uPlain: { value: new THREE.Color('#ece9e2') },
      uReal: { value: 0 },
      uAO: { value: 0 },
      uCur: { value: 6 },
      uRoad: { value: this.roadTex },
      uRoadBox: { value: this.roadBox },
    };
    if (isPit) Object.assign(u, this.seamUniforms());
    m.userData.u = u;
    m.customProgramCacheKey = () => (isPit ? 'terrain-pit' : 'terrain');
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      const vdecl = (isPit ? 'attribute float aExc; attribute float aMonth;\n' : '') + 'attribute float aAO;\n';
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
${vdecl}varying float vExc; varying float vMonth; varying vec3 vPos; varying vec3 vNrm; varying float vAO;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
${isPit ? 'vExc = aExc; vMonth = aMonth;' : 'vExc = 0.0; vMonth = 0.0;'}
vPos = position; vNrm = normal; vAO = aAO;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform vec3 uMonthCol[7]; uniform float uSeq; uniform float uSeamOn; uniform float uExcOn; uniform float uContours;
uniform vec3 uRock; uniform float uOrtho; uniform vec3 uPlain;
uniform float uReal; uniform float uAO; uniform float uCur; uniform sampler2D uRoad; uniform vec4 uRoadBox;
varying vec3 vNrm; varying float vAO;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, t = 0.0; for (int i = 0; i < 4; i++) { t += a * vn(p); p *= 2.03; a *= 0.5; } return t; }
// roca expuesta: estratos de arenisca, limolita y lutita, grano fino y pisos de banco compactados
vec3 rockReal(vec3 P, vec3 N) {
  float st = P.y + fbm(P * 0.035) * 2.4;
  float idx = floor(st / 1.4);
  float band = fract(st / 1.4);
  float kind = h3(vec3(idx, 3.1, 7.7));
  vec3 sand = lin(vec3(0.64, 0.59, 0.51)), silt = lin(vec3(0.58, 0.55, 0.50)), shale = lin(vec3(0.49, 0.48, 0.45));
  vec3 c = kind < 0.4 ? sand : (kind < 0.75 ? silt : shale);
  c *= 0.93 + 0.12 * h3(vec3(idx, 9.2, 1.3));
  c = mix(c, c * 0.88, smoothstep(0.88, 1.0, band));                  // contacto entre estratos
  float grain = fbm(P * vec3(0.9, 2.6, 0.9));
  c *= 0.84 + 0.30 * grain;
  float flatF = smoothstep(0.78, 0.95, N.y);
  vec3 floorC = lin(vec3(0.60, 0.57, 0.52)) * (0.88 + 0.22 * fbm(P * vec3(0.25, 0.0, 0.25) + 4.0));
  return mix(c, floorC, flatF);
}
${isPit ? 'uniform sampler2D uSeamTex0; uniform sampler2D uSeamTex1; uniform sampler2D uSeamTex2; uniform vec3 uSeamCol[6]; uniform vec4 uSeamBox;' : ''}
varying float vExc; varying float vMonth; varying vec3 vPos;
${isPit ? `vec3 seamMix(vec3 base, float zz, float aa, vec2 rf, vec3 col) {
  float k = smoothstep(rf.y - aa, rf.y + aa, zz) * (1.0 - smoothstep(rf.x - aa, rf.x + aa, zz));
  return mix(base, col, k);
}` : ''}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
if (uReal > 0.5) { // colorimetría natural de la ortofoto
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, 0.74) * vec3(1.03, 1.0, 0.95);
  diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.06)) * 1.04;
}
diffuseColor.rgb = mix(uPlain, diffuseColor.rgb, uOrtho);
float ex = clamp(vExc, 0.0, 1.0) * uExcOn;
int mi = int(clamp(floor(vMonth + 0.5), 0.0, 6.0));
vec3 rock = mix(uRock, uMonthCol[mi], uSeq * step(0.5, vMonth));
if (uReal > 0.5) {
  rock = rockReal(vPos, normalize(vNrm));
  if (abs(vMonth - uCur) < 0.5 && uCur > 0.5) rock = rock * 1.16 + lin(vec3(0.09, 0.06, 0.0));   // corte fresco del mes
  rock = mix(rock, uMonthCol[mi] * 0.7 + rock * 0.3, uSeq * step(0.5, vMonth) * 0.6);
}
diffuseColor.rgb = mix(diffuseColor.rgb, rock, ex);
${isPit ? `if (uSeamOn > 0.5 && ex > 0.02) {
  vec2 suv = vec2((vPos.x - uSeamBox.x) / uSeamBox.z, (uSeamBox.y - vPos.z) / uSeamBox.w);
  float zz = vPos.y - 150.0; float aa = max(fwidth(zz) * 0.8, 0.03);
  vec4 s0 = texture(uSeamTex0, suv), s1 = texture(uSeamTex1, suv), s2 = texture(uSeamTex2, suv);
  vec3 c = diffuseColor.rgb;
  c = seamMix(c, zz, aa, s0.xy, uSeamCol[0]); c = seamMix(c, zz, aa, s0.zw, uSeamCol[1]);
  c = seamMix(c, zz, aa, s1.xy, uSeamCol[2]); c = seamMix(c, zz, aa, s1.zw, uSeamCol[3]);
  c = seamMix(c, zz, aa, s2.xy, uSeamCol[4]); c = seamMix(c, zz, aa, s2.zw, uSeamCol[5]);
  diffuseColor.rgb = mix(diffuseColor.rgb, c, ex);
}` : ''}
${isPit ? `if (uReal > 0.5 && ex > 0.02) {
  vec2 ruv = vec2((vPos.x - uRoadBox.x) / uRoadBox.z, (uRoadBox.y - vPos.z) / uRoadBox.w);
  vec4 rd = texture(uRoad, ruv);
  if (rd.g > 0.01) {
    float d = rd.r * 8.0;                                              // vía de 12,5 m con berma de seguridad
    vec3 road = lin(vec3(0.46, 0.43, 0.39)) * (0.86 + 0.24 * fbm(vPos * 0.45));
    road *= 1.0 - 0.3 * exp(-pow((d - 2.4) / 0.6, 2.0));            // huellas de las volquetas
    float berm = smoothstep(5.0, 5.6, d) * (1.0 - smoothstep(6.2, 6.9, d));
    road = mix(road, lin(vec3(0.68, 0.64, 0.57)) * (0.9 + 0.2 * fbm(vPos * 1.3)), berm);
    float w = rd.g * (1.0 - smoothstep(6.6, 7.4, d));
    diffuseColor.rgb = mix(diffuseColor.rgb, road, w * ex);
  }
}` : ''}
float vElev = vPos.y;
float e2 = vElev * 0.5; float w2 = max(fwidth(e2), 1e-4);
float l2 = 1.0 - smoothstep(0.0, w2 * 1.2, abs(fract(e2 - 0.5) - 0.5));
float e10 = vElev * 0.1; float w10 = max(fwidth(e10), 1e-4);
float l10 = 1.0 - smoothstep(0.0, w10 * 1.5, abs(fract(e10 - 0.5) - 0.5));
float cm = uContours * max(l2 * 0.20 * (1.0 - ex), l10 * 0.42 * (1.0 - 0.55 * ex));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.13, 0.16), cm);
diffuseColor.rgb *= mix(1.0, vAO, uAO);`);
    };
    this.clipMats.add(m);
    return m;
  }

  gridGeometry(g, Z, hole, uvExt) {
    const { nx, ny, dx } = g;
    const pos = new Float32Array(nx * ny * 3);
    const uv = new Float32Array(nx * ny * 2);
    for (let j = 0; j < ny; j++) {
      const N = g.y0 + j * dx;
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        const E = g.x0 + i * dx;
        const z = Z[k];
        pos[3 * k] = E - this.E0;
        pos[3 * k + 1] = Number.isNaN(z) ? 0 : z;
        pos[3 * k + 2] = -(N - this.N0);
        uv[2 * k] = (E - uvExt.x0) / (uvExt.x1 - uvExt.x0);
        uv[2 * k + 1] = (N - uvExt.y0) / (uvExt.y1 - uvExt.y0);
      }
    }
    const idx = [];
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        if (hole && i >= hole.i0 && i < hole.i1 && j >= hole.j0 && j < hole.j1) continue;
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        if (Number.isNaN(Z[a]) || Number.isNaN(Z[b]) || Number.isNaN(Z[c]) || Number.isNaN(Z[d])) continue;
        idx.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nx * ny * 3), 3));
    geo.setAttribute('aAO', new THREE.BufferAttribute(new Float32Array(nx * ny).fill(1), 1));
    this.gridNormals(geo, g, Z);
    return geo;
  }

  gridNormals(geo, g, Z) {
    const { nx, ny, dx } = g;
    const nrm = geo.attributes.normal.array;
    const at = (i, j) => {
      i = Math.max(0, Math.min(nx - 1, i)); j = Math.max(0, Math.min(ny - 1, j));
      return Z[j * nx + i];
    };
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        const zc = Z[k];
        const q = (a, b) => { const v = at(a, b); return Number.isNaN(v) ? zc : v; };
        const dZdE = ((q(i + 1, j - 1) + 2 * q(i + 1, j) + q(i + 1, j + 1)) - (q(i - 1, j - 1) + 2 * q(i - 1, j) + q(i - 1, j + 1))) / (8 * dx);
        const dZdN = ((q(i - 1, j + 1) + 2 * q(i, j + 1) + q(i + 1, j + 1)) - (q(i - 1, j - 1) + 2 * q(i, j - 1) + q(i + 1, j - 1))) / (8 * dx);
        let nxv = -dZdE, nyv = 1, nzv = dZdN;
        const L = Math.hypot(nxv, nyv, nzv) || 1;
        nrm[3 * k] = nxv / L; nrm[3 * k + 1] = nyv / L; nrm[3 * k + 2] = nzv / L;
      }
    }
    geo.attributes.normal.needsUpdate = true;
  }

  makeTexture(img) {
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  }

  buildTerrain() {
    const { grids, grid_enc: enc } = this.meta;
    const R = grids.regional, M = grids.medio, P = grids.pit;
    this.gR = R; this.gM = M; this.gP = P;
    const ext = (g) => ({ x0: g.x0, y0: g.y0, x1: g.x0 + (g.nx - 1) * g.dx, y1: g.y0 + (g.ny - 1) * g.dx });
    this.ZR = decodeGrid(this.D.regional, enc, R.nx * R.ny);
    this.ZM = decodeGrid(this.D.medio, enc, M.nx * M.ny);
    const np = P.nx * P.ny;
    this.ZP = [];
    for (let s = 0; s < P.estados; s++) this.ZP.push(decodeGrid(this.D.pit, enc, np, s * np));
    this.buildSeamTex();

    const texR = this.makeTexture(this.D.ortoRegional);
    const texM = this.makeTexture(this.D.ortoMedio);
    const holeR = { i0: Math.round((M.x0 - R.x0) / R.dx), j0: Math.round((M.y0 - R.y0) / R.dx) };
    holeR.i1 = holeR.i0 + Math.round(((M.nx - 1) * M.dx) / R.dx); holeR.j1 = holeR.j0 + Math.round(((M.ny - 1) * M.dx) / R.dx);
    const holeM = { i0: Math.round((P.x0 - M.x0) / M.dx), j0: Math.round((P.y0 - M.y0) / M.dx) };
    holeM.i1 = holeM.i0 + Math.round(((P.nx - 1) * P.dx) / M.dx); holeM.j1 = holeM.j0 + Math.round(((P.ny - 1) * P.dx) / M.dx);

    this.buildRoadTex();
    this.matR = this.terrainMaterial(texR, false);
    this.matM = this.terrainMaterial(texM, false);
    this.matP = this.terrainMaterial(texM, true);
    this.meshR = new THREE.Mesh(this.gridGeometry(R, this.ZR, holeR, ext(R)), this.matR);
    this.meshM = new THREE.Mesh(this.gridGeometry(M, this.ZM, holeM, ext(M)), this.matM);
    this.curZ = Float32Array.from(this.ZP[6]);
    const gP = this.gridGeometry(P, this.curZ, null, ext(M));
    gP.setAttribute('aExc', new THREE.BufferAttribute(new Float32Array(np), 1));
    gP.setAttribute('aMonth', new THREE.BufferAttribute(new Float32Array(np), 1));
    this.meshP = new THREE.Mesh(gP, this.matP);
    for (const m of [this.meshR, this.meshM, this.meshP]) { m.userData.kind = 'terreno'; m.receiveShadow = true; this.scene.add(m); }
    this.meshM.castShadow = true; this.meshP.castShadow = true;
    this.gridAO(this.meshR.geometry, R, this.ZR, [6, 15, 30, 60]);
    this.gridAO(this.meshM.geometry, M, this.ZM, [2, 5, 10, 20, 40]);
    this.terrainMats = [this.matR, this.matM, this.matP];
  }

  buildSeamTex() {
    const T = this.meta.mantos_tex;
    const n = T.nx * T.ny;
    const u = new Uint16Array(this.D.pitMantos);
    this.seamTexT = T;
    this.seamData = []; // por capa: Float32 (n*4), valores = cota
    this.seamTex = [];
    // suavizado 3×3 (dos pasadas) del techo y piso: quita el escalonado del raster en mantos de 49°
    const smooth = (f) => {
      const g = new Float32Array(f.length);
      for (let pass = 0; pass < 2; pass++) {
        const src = pass ? g.slice() : f, dst = pass ? f : g;
        for (let ch = 0; ch < 4; ch++) for (let j = 0; j < T.ny; j++) for (let i = 0; i < T.nx; i++) {
          const k = (j * T.nx + i) * 4 + ch, v = src[k];
          if (!(v > T.zbase + 0.01)) { dst[k] = v; continue; }
          let sum = 0, w = 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= T.nx || jj >= T.ny) continue;
            const q = src[(jj * T.nx + ii) * 4 + ch]; if (!(q > T.zbase + 0.01)) continue;
            const ww = (di ? 1 : 2) * (dj ? 1 : 2); sum += q * ww; w += ww;
          }
          dst[k] = sum / w;
        }
      }
    };
    for (let c = 0; c < T.capas; c++) {
      const f = new Float32Array(n * 4), h = new Uint16Array(n * 4);
      for (let i = 0; i < n * 4; i++) f[i] = T.zbase + u[c * n * 4 + i] / T.scale;
      smooth(f);
      for (let i = 0; i < n * 4; i++) h[i] = THREE.DataUtils.toHalfFloat(f[i] - 150);
      this.seamData.push(f);
      const t = new THREE.DataTexture(h, T.nx, T.ny, THREE.RGBAFormat, THREE.HalfFloatType);
      t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
      this.seamTex.push(t);
    }
  }
  seamUniforms() {
    const T = this.seamTexT;
    const W = T.nx * T.dx, H = T.ny * T.dx;
    return {
      uSeamTex0: { value: this.seamTex[0] }, uSeamTex1: { value: this.seamTex[1] }, uSeamTex2: { value: this.seamTex[2] },
      uSeamCol: { value: T.ids.map((id) => new THREE.Color(['M80', 'M90', 'M100'].includes(id) ? '#2b3035' : '#858b91')) },
      uSeamBox: { value: new THREE.Vector4(T.x0 - T.dx / 2 - this.E0, this.N0 - (T.y0 - T.dx / 2), W, H) },
    };
  }
  // manto en un punto (E, N, cota) de las paredes del pit
  seamAt(E, N, Z) {
    const T = this.seamTexT;
    const fx = (E - T.x0) / T.dx, fy = (N - T.y0) / T.dx;
    if (fx < 0 || fy < 0 || fx > T.nx - 1 || fy > T.ny - 1) return null;
    const i = Math.min(T.nx - 2, Math.floor(fx)), j = Math.min(T.ny - 2, Math.floor(fy)), tx = fx - i, ty = fy - j;
    const val = (arr, ch) => {
      const k = (j * T.nx + i) * 4 + ch, k1 = k + 4, k2 = k + T.nx * 4, k3 = k2 + 4;
      return arr[k] * (1 - tx) * (1 - ty) + arr[k1] * tx * (1 - ty) + arr[k2] * (1 - tx) * ty + arr[k3] * tx * ty;
    };
    for (let s = 0; s < T.ids.length; s++) {
      const arr = this.seamData[Math.floor(s / 2)], o = (s % 2) * 2;
      const roof = val(arr, o), floor = val(arr, o + 1);
      if (Z <= roof + 0.05 && Z >= floor - 0.05) return T.ids[s];
    }
    return null;
  }

  // ---------------- monthly state ----------------
  setState(s, animate = true) {
    s = Math.max(0, Math.min(6, s));
    const from = Float32Array.from(this.curZ);
    const to = this.ZP[s];
    this.state = s;
    this.updatePitAttributes(s);
    if (this._anim) cancelAnimationFrame(this._anim);
    const P = this.gP;
    const pos = this.meshP.geometry.attributes.position.array;
    const apply = (t) => {
      const n = to.length;
      for (let k = 0; k < n; k++) {
        const z = from[k] + (to[k] - from[k]) * t;
        this.curZ[k] = z;
        pos[3 * k + 1] = z;
      }
      this.meshP.geometry.attributes.position.needsUpdate = true;
      this.gridNormals(this.meshP.geometry, P, this.curZ);
      this.meshP.geometry.computeBoundingSphere();
      this.dirty = true;
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reduce) { apply(1); this.afterState(); return; }
    const t0 = performance.now(), dur = 720;
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      apply(1 - Math.pow(1 - t, 3));
      if (t < 1) this._anim = requestAnimationFrame(tick); else { this._anim = null; this.afterState(); }
    };
    this._anim = requestAnimationFrame(tick);
  }

  syncMonthSolids() {
    for (const g of [this.avance, this.carbonMes, this.rampaMes]) g?.children.forEach((o) => (o.visible = o.userData.mes === this.state));
    this.dirty = true;
  }

  // para filmar: mezcla fija entre dos estados, sin animación
  setBlend(a, b, t) {
    if (this._anim) { cancelAnimationFrame(this._anim); this._anim = null; }
    const A = this.ZP[a], B = this.ZP[b], pos = this.meshP.geometry.attributes.position.array;
    if (this.state !== b) { this.state = b; this.updatePitAttributes(b); }
    for (let k = 0; k < A.length; k++) { const z = A[k] + (B[k] - A[k]) * t; this.curZ[k] = z; pos[3 * k + 1] = z; }
    this.meshP.geometry.attributes.position.needsUpdate = true;
    this.gridNormals(this.meshP.geometry, this.gP, this.curZ);
    if (t >= 1) this.afterState(); else this.dirty = true;
  }

  afterState() {
    this.gridAO(this.meshP.geometry, this.gP, this.curZ, [1, 2.5, 5, 9, 15, 24]);
    this.updateRoad();
    this.setUniform('uCur', this.state);
    this.syncMonthSolids();
    for (const L of this.finalLabels || []) L.visible = this.state === 6;
    this.drapeLines();
    this.dirty = true;
    this.onStateApplied?.(this.state);
  }

  updatePitAttributes(s) {
    const g = this.meshP.geometry;
    const exc = g.attributes.aExc.array, mon = g.attributes.aMonth.array;
    const Z0 = this.ZP[0], Zs = this.ZP[s];
    const n = Zs.length;
    for (let k = 0; k < n; k++) {
      const d = Z0[k] - Zs[k];
      exc[k] = Math.min(1, Math.max(0, (d - 0.05) / 0.35));
      let m = 0;
      for (let q = 1; q <= s; q++) if (Math.abs(this.ZP[q][k] - this.ZP[q - 1][k]) > 0.05) m = q;
      mon[k] = m;
    }
    g.attributes.aExc.needsUpdate = true; g.attributes.aMonth.needsUpdate = true;
  }

  // ---------------- height sampling ----------------
  sampleGrid(g, Z, E, N) {
    const fx = (E - g.x0) / g.dx, fy = (N - g.y0) / g.dx;
    if (fx < 0 || fy < 0 || fx > g.nx - 1 || fy > g.ny - 1) return NaN;
    const i = Math.min(g.nx - 2, Math.floor(fx)), j = Math.min(g.ny - 2, Math.floor(fy));
    const tx = fx - i, ty = fy - j, k = j * g.nx + i;
    const a = Z[k], b = Z[k + 1], c = Z[k + g.nx], d = Z[k + g.nx + 1];
    return a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty;
  }
  inGrid(g, E, N) { return E >= g.x0 && N >= g.y0 && E <= g.x0 + (g.nx - 1) * g.dx && N <= g.y0 + (g.ny - 1) * g.dx; }
  // which = 'actual' | número de estado
  heightEN(E, N, which = 'actual') {
    if (this.inGrid(this.gP, E, N)) {
      const Z = which === 'actual' ? this.curZ : this.ZP[which];
      return this.sampleGrid(this.gP, Z, E, N);
    }
    if (this.inGrid(this.gM, E, N)) return this.sampleGrid(this.gM, this.ZM, E, N);
    return this.sampleGrid(this.gR, this.ZR, E, N);
  }
  heightLocal(x, z, which) { return this.heightEN(x + this.E0, -z + this.N0, which); }

  rayTerrain(ray) {
    // marcha sobre el campo de alturas y refina por bisección
    const o = ray.origin, d = ray.direction;
    const ylo = 150, yhi = 300;
    let t0 = 0, t1 = 40000;
    if (Math.abs(d.y) > 1e-6) {
      const ta = (yhi - o.y) / d.y, tb = (ylo - o.y) / d.y;
      t0 = Math.max(0, Math.min(ta, tb)); t1 = Math.max(ta, tb);
    } else if (o.y > yhi || o.y < ylo) return null;
    if (t1 < 0) return null;
    let t = t0, prevT = t0, prevAbove = null;
    const p = new THREE.Vector3();
    for (let it = 0; it < 6000 && t <= t1; it++) {
      p.copy(d).multiplyScalar(t).add(o);
      const h = this.heightLocal(p.x, p.z);
      if (!Number.isNaN(h)) {
        const above = p.y > h;
        if (prevAbove === true && !above) {
          let a = prevT, b = t;
          for (let k = 0; k < 24; k++) {
            const m = (a + b) / 2; p.copy(d).multiplyScalar(m).add(o);
            const hm = this.heightLocal(p.x, p.z);
            if (p.y > hm) a = m; else b = m;
          }
          p.copy(d).multiplyScalar((a + b) / 2).add(o);
          p.y = this.heightLocal(p.x, p.z);
          return { point: p.clone(), distance: (a + b) / 2 };
        }
        prevAbove = above;
      } else prevAbove = null;
      prevT = t;
      t += Math.min(4, Math.max(0.2, t * 0.0025));
    }
    return null;
  }

  // ---------------- models (GLB) ----------------
  async buildModels() {
    const loader = new GLTFLoader();
    const gltf = await new Promise((res, rej) => loader.parse(this.D.glb, './', res, rej));
    this.enpit = new THREE.Group(); this.solids = new THREE.Group(); this.faults = new THREE.Group();
    const items = [];
    gltf.scene.traverse((o) => { if (o.isMesh) items.push(o); });
    for (const o of items) {
      const name = o.name;
      o.geometry.computeVertexNormals();
      if (name.startsWith('enpit_')) {
        const id = name.slice(6);
        o.material = new THREE.MeshStandardMaterial({ color: this.seamColor[id], roughness: 0.7, metalness: 0, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
        o.userData = { kind: 'enpit', id };
        this.enpit.add(o);
      } else if (name.startsWith('sol_')) {
        const id = 'M' + name.split('_')[2];
        o.material = new THREE.MeshStandardMaterial({ color: this.seamColor[id], roughness: 0.75, metalness: 0, side: THREE.DoubleSide });
        o.userData = { kind: 'solido', id, key: name };
        this.solids.add(o);
      } else if (name.startsWith('falla_')) {
        o.material = new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.38, depthWrite: false });
        o.userData = { kind: 'falla', key: name };
        o.renderOrder = 5;
        this.faults.add(o);
      }
      this.clipMats.add(o.material);
    }
    for (const g of [this.enpit, this.solids, this.faults]) this.scene.add(g);
    // sólidos de cada mes (avance y carbón cortado)
    const g2 = await new Promise((res, rej) => loader.parse(this.D.glbSeq, './', res, rej));
    this.avance = new THREE.Group(); this.carbonMes = new THREE.Group();
    const it2 = []; g2.scene.traverse((o) => { if (o.isMesh) it2.push(o); });
    for (const o of it2) {
      o.geometry.computeVertexNormals();
      const p = o.name.split('_');
      if (p[0] === 'avance') {
        const mes = +p[1];
        o.material = new THREE.MeshStandardMaterial({ color: this.meta.meses_color[mes], roughness: 0.8, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
        o.userData = { kind: 'avance', mes }; o.renderOrder = 6;
        this.avance.add(o);
      } else {
        const mes = +p[1], id = p[2];
        o.material = new THREE.MeshStandardMaterial({ color: this.seamColor[id], roughness: 0.6, side: THREE.DoubleSide });
        o.userData = { kind: 'carbon_mes', mes, id };
        this.carbonMes.add(o);
      }
      this.clipMats.add(o.material);
    }
    this.scene.add(this.avance, this.carbonMes);
    this.layers.avance_solido = this.avance; this.layers.carbon_mes = this.carbonMes;
    this.avance.visible = false; this.carbonMes.visible = false;
    this.syncMonthSolids();
    this.layers.enpit = this.enpit; this.layers.solidos = this.solids; this.layers.fallas = this.faults;
    this.enpit.visible = false; this.solids.visible = false; this.faults.visible = false;
  }

  // ---------------- lines ----------------
  lineMaterial(color, width, opts = {}) {
    const m = new LineMaterial({ color, linewidth: width, worldUnits: false, dashed: !!opts.dashed, dashSize: opts.dash || 4, gapSize: opts.gap || 3, transparent: opts.opacity != null, opacity: opts.opacity ?? 1, depthTest: opts.depthTest ?? true });
    m.resolution.set(this.container.clientWidth, this.container.clientHeight);
    this.lineMats.push(m);
    this.clipMats.add(m);
    return m;
  }
  line(points, mat, closed = false) {
    const arr = [];
    for (const p of points) arr.push(p.x, p.y, p.z);
    if (closed && points.length) arr.push(points[0].x, points[0].y, points[0].z);
    const g = new LineGeometry(); g.setPositions(arr);
    const l = new Line2(g, mat); l.computeLineDistances();
    return l;
  }
  flatToVecs(p) { const out = []; for (let i = 0; i < p.length; i += 3) out.push(new THREE.Vector3(p[i], p[i + 1] + 0.15, p[i + 2])); return out; }

  buildLines() {
    const L = this.D.lineas;
    // diseño final del pit
    const g = new THREE.Group();
    const style = {
      'LIMITE PIT': [0x16202a, 2.4], CRESTA: [0x16202a, 1.4], PIE: [0x5d6873, 1.1], FONDO: [0x16202a, 1.8],
    };
    for (const s of L.pit_diseno) {
      const nm = s.n;
      if (nm === 'EJE RAMPA') {
        g.add(this.line(this.flatToVecs(s.p).map((v) => v.add(new THREE.Vector3(0, 0.4, 0))), this.lineMaterial(0x1f4e8c, 2.6, { dashed: true, dash: 5, gap: 3.5 })));
        continue;
      }
      const [c, w] = style[nm] || [0x16202a, 1.2];
      g.add(this.line(this.flatToVecs(s.p), this.lineMaterial(c, w), s.c));
    }
    this.scene.add(g); this.layers.diseno = g;

    const mk = (key, color, width, opts) => {
      const grp = new THREE.Group();
      for (const s of L[key]) grp.add(this.line(this.flatToVecs(s.p), this.lineMaterial(color, width, opts), s.c));
      this.scene.add(grp); this.layers[key] = grp; return grp;
    };
    mk('predio', 0xd39e00, 2.2);
    mk('limite_vuelo', 0x8a949d, 1.2, { dashed: true, dash: 6, gap: 6 });
    mk('trazas_fallas', 0xc0392b, 2.0);
    // trazas de mantos con su color
    // (se recortan donde la superficie del mes ya fue excavada: la traza es el afloramiento en el terreno original)
    const tm = new THREE.Group();
    this.traceSets = [];
    for (const s of L.trazas_mantos) {
      const expl = ['M80', 'M90', 'M100'].includes(s.n);
      const ls = new LineSegments2(new LineSegmentsGeometry(), this.lineMaterial(new THREE.Color(expl ? '#3a4046' : '#8f969c'), expl ? 2.4 : 1.8));
      ls.userData = { p: s.p, kind: 'traza', id: s.n, bloque: (s.d && s.d[1] || '').split('_')[1] || '' };
      tm.add(ls); this.traceSets.push(ls);
    }
    this.scene.add(tm); this.layers.trazas_mantos = tm;

    // polígonos mensuales (2D, se apoyan sobre la superficie del estado)
    this.drapeSets = [];
    const mg = new THREE.Group();
    for (const s of L.meses) {
      const pts2 = [];
      for (let i = 0; i < s.p.length; i += 2) pts2.push([s.p[i], s.p[i + 1]]);
      const dens = this.densify(pts2, 1.0, true);
      const mat = this.lineMaterial(new THREE.Color(this.meta.meses_color[s.m]).multiplyScalar(0.8), 2.0);
      const ln = this.line(dens.map(([x, z]) => new THREE.Vector3(x, 0, z)), mat);
      ln.userData = { pts: dens };
      mg.add(ln); this.drapeSets.push(ln);
    }
    this.scene.add(mg); this.layers.meses = mg; mg.visible = false;

    // rampa en operación al cierre de cada mes (3D, de los planos); solo la del mes elegido
    const rg = new THREE.Group();
    for (const s of L.rampa_mes || []) {
      const ln = this.line(this.flatToVecs(s.p), this.lineMaterial(0x7a3612, 3.0, { dashed: true, dash: 4, gap: 2.5 }));
      ln.userData = { mes: s.m }; ln.renderOrder = 7;
      rg.add(ln);
    }
    this.scene.add(rg); this.layers.rampa_mes = rg; this.rampaMes = rg;

    // secciones A–A′ y B–B′ de los planos
    const sg = new THREE.Group();
    this.sections = [];
    L.secciones.forEach((p, i) => {
      const a = [p[0], p[1]], b = [p[p.length - 2], p[p.length - 1]];
      const dens = this.densify([a, b], 2.0, false);
      const ln = this.line(dens.map(([x, z]) => new THREE.Vector3(x, 0, z)), this.lineMaterial(0x16202a, 1.6, { dashed: true, dash: 6, gap: 4 }));
      ln.userData = { pts: dens };
      sg.add(ln); this.drapeSets.push(ln);
      const nm = String.fromCharCode(65 + i);
      this.sections.push({ name: nm, a, b });
      sg.userData.labels = (sg.userData.labels || []).concat([
        this.addLabel(nm, () => this.surfacePoint(a[0], a[1], 2), 'plain', sg),
        this.addLabel(nm + '′', () => this.surfacePoint(b[0], b[1], 2), 'plain', sg),
      ]);
    });
    this.scene.add(sg); this.layers.secciones = sg; sg.visible = false;

    // rótulos del diseño
    const dg = this.layers.diseno;
    const fondo = L.pit_diseno.find((s) => s.n === 'FONDO');
    if (fondo) {
      let cx = 0, cz = 0; const n = fondo.p.length / 3;
      for (let i = 0; i < fondo.p.length; i += 3) { cx += fondo.p[i]; cz += fondo.p[i + 2]; }
      this.finalLabels = [this.addLabel('Fondo · cota 170', () => new THREE.Vector3(cx / n, 171, cz / n), 'plain', dg)];
    }
    const ramp = L.pit_diseno.find((s) => s.n === 'EJE RAMPA');
    if (ramp) {
      const n = ramp.p.length / 3, k = Math.floor(n * 0.55) * 3;
      (this.finalLabels ||= []).push(this.addLabel('Rampa 12,5 m · 10 %', () => new THREE.Vector3(ramp.p[k], ramp.p[k + 1] + 2, ramp.p[k + 2]), 'plain', dg));
    }
    // título minero (límite dentro del levantamiento), apoyado sobre el terreno
    const tg = new THREE.Group();
    for (const s of L.titulo) {
      const pts2 = []; for (let i = 0; i < s.p.length; i += 2) pts2.push([s.p[i], s.p[i + 1]]);
      const dens = this.densify(pts2, 3, false);
      let run = [];
      const flush = () => { if (run.length > 1) tg.add(this.line(run, this.lineMaterial(0x16202a, 2.6, { dashed: true, dash: 14, gap: 5 }))); run = []; };
      for (const [x, z] of dens) { const h = this.heightLocal(x, z, 0); if (Number.isNaN(h)) flush(); else run.push(new THREE.Vector3(x, h + 0.6, z)); }
      flush();
      const mid = dens[Math.floor(dens.length * 0.62)];
      this.addLabel('Título minero FHD-161', () => this.surfacePoint(mid[0], mid[1], 4), '', tg);
    }
    this.scene.add(tg); this.layers.titulo = tg;
  }

  densify(pts, step, closed) {
    const out = [];
    const P = closed ? pts.concat([pts[0]]) : pts;
    for (let i = 0; i < P.length - 1; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[i + 1];
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / step));
      for (let k = 0; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n]);
    }
    out.push(P[P.length - 1]);
    return out;
  }

  surfacePoint(x, z, up = 0) { const h = this.heightLocal(x, z); return new THREE.Vector3(x, (Number.isNaN(h) ? 200 : h) + up, z); }

  isExcavated(x, z) {
    const E = x + this.E0, N = -z + this.N0;
    if (!this.inGrid(this.gP, E, N)) return false;
    return this.sampleGrid(this.gP, this.ZP[0], E, N) - this.sampleGrid(this.gP, this.curZ, E, N) > 0.3;
  }

  drapeLines() {
    for (const ls of this.traceSets || []) {
      const p = ls.userData.p, arr = [];
      let prevOk = null;
      for (let i = 0; i < p.length; i += 3) {
        const ok = !this.isExcavated(p[i], p[i + 2]);
        if (i > 0 && ok && prevOk) arr.push(p[i - 3], p[i - 2] + 0.15, p[i - 1], p[i], p[i + 1] + 0.15, p[i + 2]);
        prevOk = ok;
      }
      ls.geometry.dispose();
      ls.geometry = new LineSegmentsGeometry();
      if (arr.length) ls.geometry.setPositions(arr);
      ls.visible = arr.length > 0;
    }
    for (const ln of this.drapeSets) {
      const arr = [];
      for (const [x, z] of ln.userData.pts) { const h = this.heightLocal(x, z); arr.push(x, (Number.isNaN(h) ? 200 : h) + 0.35, z); }
      ln.geometry.setPositions(arr);
      ln.computeLineDistances();
    }
  }

  // ---------------- drillholes ----------------
  buildDrillholes() {
    const grp = new THREE.Group();
    const { collares, intervalos } = this.meta.sondajes;
    for (const c of collares) {
      const top = this.toLocal(c.E, c.N, c.Z);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, c.prof, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x3a434c, roughness: 0.6 }));
      shaft.position.set(top.x, c.Z - c.prof / 2, top.z);
      shaft.userData = { kind: 'pozo', id: c.id };
      grp.add(shaft); this.clipMats.add(shaft.material);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.6, 20), new THREE.MeshStandardMaterial({ color: 0x16202a, roughness: 0.5 }));
      head.position.set(top.x, c.Z + 0.8, top.z);
      head.userData = { kind: 'pozo', id: c.id };
      grp.add(head); this.clipMats.add(head.material);
      for (const iv of intervalos.filter((v) => v.pozo === c.id)) {
        const len = Math.max(0.6, iv.a - iv.de);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, len, 16), new THREE.MeshStandardMaterial({ color: this.seamColor[iv.manto] || '#555', roughness: 0.55 }));
        m.position.set(top.x, c.Z - iv.de - len / 2, top.z);
        m.userData = { kind: 'intervalo', pozo: c.id, iv };
        grp.add(m); this.clipMats.add(m.material);
      }
      this.addLabel(c.id, () => new THREE.Vector3(top.x, c.Z + 9, top.z), '', grp);
    }
    this.scene.add(grp); this.layers.pozos = grp;
  }

  // ---------------- labels ----------------
  addLabel(text, posFn, cls = '', owner = null) {
    const el = document.createElement('div');
    el.className = 'lbl ' + cls;
    el.textContent = text;
    this.labelsEl.appendChild(el);
    const L = { el, posFn, owner, visible: true };
    this.labels.push(L);
    return L;
  }
  removeLabel(L) { L.el.remove(); this.labels = this.labels.filter((x) => x !== L); }

  updateLabels() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    const v = new THREE.Vector3();
    for (const L of this.labels) {
      let vis = L.visible;
      let o = L.owner;
      while (vis && o) { if (!o.visible) vis = false; o = o.parent; }
      if (!vis) { L.el.style.display = 'none'; continue; }
      v.copy(L.posFn()).project(this.camera);
      if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { L.el.style.display = 'none'; continue; }
      L.el.style.display = '';
      L.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%)`;
    }
  }

  // ---------------- view ----------------
  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.persp.aspect = w / h; this.persp.updateProjectionMatrix();
    const halfH = this.orthoHalf || 250;
    this.ortho.left = (-halfH * w) / h; this.ortho.right = (halfH * w) / h; this.ortho.top = halfH; this.ortho.bottom = -halfH;
    this.ortho.updateProjectionMatrix();
    for (const m of this.lineMats) m.resolution.set(w, h);
    this.dirty = true;
  }

  setPlan(on) {
    const target = this.controls.target.clone();
    if (on === (this.camera === this.ortho)) return;
    const dist = this.camera.position.distanceTo(target);
    this.controls.dispose();
    if (on) {
      this.orthoHalf = Math.min(2000, Math.max(110, dist * Math.tan(THREE.MathUtils.degToRad(this.persp.fov / 2))));
      this.camera = this.ortho;
      this.ortho.zoom = 1;
      this.resize();
      this.ortho.position.set(target.x, target.y + 2000, target.z + 0.001);
      this.ortho.up.set(0, 1, 0);
      this.ortho.lookAt(target);
      this.controls = new OrbitControls(this.ortho, this.renderer.domElement);
      this.controls.enableRotate = false;
      this.controls.screenSpacePanning = true;
      this.controls.minZoom = 0.15; this.controls.maxZoom = 40;
    } else {
      const span = this.orthoHalf / this.ortho.zoom;
      const d = span / Math.tan(THREE.MathUtils.degToRad(this.persp.fov / 2));
      this.camera = this.persp;
      this.persp.position.set(target.x - d * 0.35, target.y + d * 0.75, target.z + d * 0.55);
      this.controls = new OrbitControls(this.persp, this.renderer.domElement);
      this.controls.maxPolarAngle = Math.PI * 0.495;
      this.controls.minDistance = 8; this.controls.maxDistance = 6000;
      this.controls.screenSpacePanning = true;
    }
    this.applyMouse();
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.12;
    this.controls.target.copy(target);
    this.controls.addEventListener('change', () => (this.dirty = true));
    this.controls.update();
    this.dirty = true;
  }

  isPlan() { return this.camera === this.ortho; }

  viewPreset(name, animate = true) {
    const presets = {
      pit: { target: [2, 184, -4], pos: [-210, 345, 235] },
      general: { target: [80, 200, 260], pos: [-760, 1150, 1500] },
      pad1: { target: [45, 165, 115], pos: [-330, 330, 360] },
    };
    const p = presets[name];
    if (!p) return;
    if (this.isPlan()) {
      const t = new THREE.Vector3(...p.target);
      this.flyTo(t, new THREE.Vector3(t.x, t.y + 2000, t.z + 0.001), animate, name === 'general' ? 0.28 : 1);
      return;
    }
    const t = new THREE.Vector3(...p.target), pos = new THREE.Vector3(...p.pos);
    const aspect = (this.container.clientWidth || 1) / (this.container.clientHeight || 1);
    const k = Math.min(1.75, Math.max(1, 1.35 / aspect));
    pos.sub(t).multiplyScalar(k).add(t);
    this.flyTo(t, pos, animate);
  }

  flyTo(target, pos, animate = true, zoom = null) {
    const c = this.camera, ctl = this.controls;
    const t0 = ctl.target.clone(), p0 = c.position.clone();
    const z0 = c.zoom, z1 = zoom ?? c.zoom;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reduce) {
      ctl.target.copy(target); c.position.copy(pos); if (this.isPlan()) { c.zoom = z1; c.updateProjectionMatrix(); }
      ctl.update(); this.dirty = true; return;
    }
    const start = performance.now(), dur = 900;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - t, 4);
      ctl.target.lerpVectors(t0, target, e); c.position.lerpVectors(p0, pos, e);
      if (this.isPlan()) { c.zoom = z0 + (z1 - z0) * e; c.updateProjectionMatrix(); }
      ctl.update(); this.dirty = true;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  metersPerPixel() {
    const h = this.container.clientHeight || 1;
    if (this.isPlan()) return ((this.ortho.top - this.ortho.bottom) / this.ortho.zoom) / h;
    const d = this.camera.position.distanceTo(this.controls.target);
    return (2 * d * Math.tan(THREE.MathUtils.degToRad(this.persp.fov / 2))) / h;
  }

  azimuth() {
    const d = new THREE.Vector3(); this.camera.getWorldDirection(d);
    if (this.isPlan()) return 0;
    return Math.atan2(d.x, -d.z); // 0 = mirando al norte
  }

  // ---------------- appearance controls ----------------
  setTerrainOpacity(o) {
    for (const m of this.terrainMats) {
      m.opacity = o; m.transparent = o < 0.999; m.depthWrite = o >= 0.999; m.needsUpdate = true;
    }
    this.meshP.renderOrder = this.meshM.renderOrder = this.meshR.renderOrder = o < 0.999 ? 10 : 0;
    this.dirty = true;
  }
  // oclusión ambiental por horizonte sobre el campo de alturas (8 direcciones)
  gridAO(geo, g, Z, dists) {
    const { nx, ny, dx } = g, ao = geo.attributes.aAO.array;
    const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(([a, b]) => { const l = Math.hypot(a, b); return [a / l, b / l]; });
    const steps = dists.map((d) => d / dx);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, z0 = Z[k];
      if (Number.isNaN(z0)) { ao[k] = 1; continue; }
      let occ = 0;
      for (const [ux, uy] of dirs) {
        let mx = 0;
        for (let q = 0; q < steps.length; q++) {
          const ii = Math.round(i + ux * steps[q]), jj = Math.round(j + uy * steps[q]);
          if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) break;
          const z = Z[jj * nx + ii]; if (Number.isNaN(z)) continue;
          const t = (z - z0) / dists[q]; if (t > mx) mx = t;
        }
        occ += mx / Math.sqrt(1 + mx * mx);
      }
      ao[k] = Math.max(0.42, 1 - 0.95 * occ / 8);
    }
    geo.attributes.aAO.needsUpdate = true;
  }

  // vía de la rampa: distancia al eje (canal R, 0–8 m) sobre la malla del pit, al doble de resolución
  buildRoadTex() {
    const P = this.meta.grids.pit, f = 2;
    const nx = (P.nx - 1) * f + 1, ny = (P.ny - 1) * f + 1, dx = P.dx / f;
    this.roadG = { nx, ny, dx, x0: P.x0, y0: P.y0 };
    this.roadData = new Uint8Array(nx * ny * 4);
    this.roadTex = new THREE.DataTexture(this.roadData, nx, ny, THREE.RGBAFormat);
    this.roadTex.minFilter = THREE.LinearFilter; this.roadTex.magFilter = THREE.LinearFilter; this.roadTex.needsUpdate = true;
    this.roadBox = new THREE.Vector4(P.x0 - dx / 2 - this.E0, this.N0 - (P.y0 - dx / 2), nx * dx, ny * dx);
    const L = this.D.lineas;
    this.roadLines = { 6: (L.pit_diseno.find((s) => s.n === 'EJE RAMPA') || {}).p };
    for (const s of L.rampa_mes || []) if (s.m < 6) this.roadLines[s.m] = s.p;
  }
  updateRoad() {
    const G = this.roadG, D = this.roadData, p = this.roadLines?.[this.state];
    D.fill(0);
    if (p) {
      const R = 8, Zs = this.curZ, P = this.gP;
      const best = new Float32Array(G.nx * G.ny).fill(1e9);
      for (let i = 3; i < p.length; i += 3) {
        const ax = p[i - 3] + this.E0, ay = this.N0 - p[i - 1], az = p[i - 2];
        const bx = p[i] + this.E0, by = this.N0 - p[i + 2], bz = p[i + 1];
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - G.x0) / G.dx)), i1 = Math.min(G.nx - 1, Math.ceil((Math.max(ax, bx) + R - G.x0) / G.dx));
        const j0 = Math.max(0, Math.floor((Math.min(ay, by) - R - G.y0) / G.dx)), j1 = Math.min(G.ny - 1, Math.ceil((Math.max(ay, by) + R - G.y0) / G.dx));
        const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
        for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) {
          const E = G.x0 + ii * G.dx, N = G.y0 + jj * G.dx;
          const t = Math.max(0, Math.min(1, ((E - ax) * vx + (N - ay) * vy) / l2));
          const d = Math.hypot(E - ax - vx * t, N - ay - vy * t);
          if (d > R) continue;
          const zl = az + (bz - az) * t, zs = this.sampleGrid(P, Zs, E, N);
          if (Math.abs(zs - zl) > 2.2) continue;
          const k = jj * G.nx + ii; if (d < best[k]) best[k] = d;
        }
      }
      for (let k = 0; k < best.length; k++) if (best[k] < R) { D[4 * k] = Math.round((best[k] / R) * 255); D[4 * k + 1] = 255; }
    }
    this.roadTex.needsUpdate = true; this.dirty = true;
  }

  // punto medio de la pared del pit donde aflora un manto (estado final)
  seamWallPoint(id) {
    const P = this.gP, Z = this.ZP[6], Z0 = this.ZP[0];
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let j = 0; j < P.ny; j += 2) for (let i = 0; i < P.nx; i += 2) {
      const k = j * P.nx + i; if (Z0[k] - Z[k] < 1) continue;
      const E = P.x0 + i * P.dx, N = P.y0 + j * P.dx;
      if (this.seamAt(E, N, Z[k]) === id) { sx += E; sy += N; sz += Z[k]; n++; }
    }
    return n ? this.toLocal(sx / n, sy / n, sz / n) : null;
  }

  // botones del ratón: izquierdo gira (o desplaza con la mano), rueda presionada y derecho desplazan, rueda acerca
  applyMouse() {
    const c = this.controls, plan = this.isPlan(), hand = this.panMode || plan;
    c.mouseButtons = { LEFT: hand ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: hand && !plan ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN };
    c.touches = { ONE: hand ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  }
  setPanMode(on) { this.panMode = !!on; this.applyMouse(); this.container.classList.toggle('pan-mode', this.panMode); }

  // modos de visualización: realista (gerencia), técnico (ingeniería), geológico
  setMode(mode) {
    this.mode = mode;
    const real = mode === 'realista', geo = mode === 'geologico';
    const { hemi, sun, fill } = this.lights;
    const r = this.renderer;
    if (real) {
      hemi.color.set('#e6edf5'); hemi.groundColor.set('#6e6253'); hemi.intensity = 1.05;
      sun.color.set('#fff2de'); sun.intensity = 2.7; sun.position.set(-360, 330, -270).add(new THREE.Vector3(0, 180, 0));
      sun.target.position.set(0, 180, 0); sun.castShadow = true;
      fill.intensity = 0.12;
      r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
      this.scene.background = this.skyTex; this.scene.fog = this.fog;
    } else {
      hemi.color.set('#ffffff'); hemi.groundColor.set('#cfc8bc'); hemi.intensity = 1.55;
      sun.color.set('#ffffff'); sun.intensity = 1.9; sun.position.set(-0.75, 1.05, -0.55); sun.target.position.set(0, 0, 0); sun.castShadow = false;
      fill.intensity = 0.35;
      r.toneMapping = THREE.NoToneMapping; r.toneMappingExposure = 1;
      this.scene.background = null; this.scene.fog = null;
    }
    // límite del título: blanco y fino sobre la ortofoto en el modo realista
    this.layers.titulo?.traverse((o) => { if (o.material?.isLineMaterial) { o.material.color.set(real ? '#f6f3ea' : '#16202a'); o.material.linewidth = real ? 1.6 : 2.0; } });
    this.setUniform('uReal', real ? 1 : 0);
    this.setUniform('uAO', real ? 1 : geo ? 0.55 : 0);
    const T = this.seamTexT;
    const cols = T.ids.map((id) => {
      const eco = ['M80', 'M90', 'M100'].includes(id);
      if (real) return new THREE.Color(eco ? '#1d1e21' : '#45423c');
      if (geo) return new THREE.Color(this.seamColor[id] || '#555');
      return new THREE.Color(eco ? '#2b3035' : '#858b91');
    });
    this.matP.userData.u.uSeamCol.value = cols;
    this.setUniform('uRock', new THREE.Color(geo ? '#d6d1c8' : '#cdc5b8'));
    for (const m of this.terrainMats) m.needsUpdate = true;
    this.dirty = true;
  }

  setUniform(name, v) { for (const m of this.terrainMats) m.userData.u[name].value = v; this.dirty = true; }

  setClip(plane) {
    this.clipOn = !!plane;
    if (plane) this.clipPlane.copy(plane);
    for (const m of this.clipMats) { m.clippingPlanes = plane ? [this.clipPlane] : null; m.needsUpdate = true; }
    this.dirty = true;
  }

  // ---------------- picking ----------------
  pick(ndc) {
    const rc = new THREE.Raycaster();
    rc.setFromCamera(ndc, this.camera);
    const objs = [];
    for (const g of [this.enpit, this.solids, this.faults, this.layers.pozos, this.carbonMes, this.avance]) {
      if (!g || !g.visible) continue;
      g.traverse((o) => { if (o.isMesh && o.visible) objs.push(o); });
    }
    if (this.layers.trazas_mantos?.visible) for (const ls of this.traceSets) if (ls.visible) objs.push(ls);
    rc.params.Line2 = { threshold: 6 };
    let hits = rc.intersectObjects(objs, false);
    // las trazas ganan si el clic cae sobre la línea
    const lineHit = hits.find((h) => h.object.userData.kind === 'traza');
    if (lineHit) return { kind: 'traza', object: lineHit.object, point: (lineHit.pointOnLine || lineHit.point).clone() };
    hits = hits.filter((h) => h.object.userData.kind !== 'traza');
    if (this.clipOn) hits = hits.filter((h) => this.clipPlane.distanceToPoint(h.point) >= 0);
    const meshHit = hits[0] || null;
    const ter = this.rayTerrain(rc.ray);
    const terOk = ter && (!this.clipOn || this.clipPlane.distanceToPoint(ter.point) >= 0) && this.matP.opacity > 0.5;
    if (meshHit && (!terOk || meshHit.distance < ter.distance + 0.5)) return { kind: meshHit.object.userData.kind, object: meshHit.object, point: meshHit.point.clone() };
    if (ter) return { kind: 'terreno', point: ter.point };
    return null;
  }
  pickTerrain(ndc) {
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, this.camera);
    const t = this.rayTerrain(rc.ray); return t ? t.point : null;
  }

  render() {
    if (this.controls.enableDamping) this.controls.update();
    if (!this.dirty) return false;
    this.dirty = false;
    const mpp = this.metersPerPixel();
    this.markerGroup.traverse((m) => {
      if (m.userData.screen) {
        const s = this.isPlan() ? mpp * m.userData.screen : this.camera.position.distanceTo(m.position) * (2 * Math.tan(THREE.MathUtils.degToRad(this.persp.fov / 2)) / (this.container.clientHeight || 1)) * m.userData.screen;
        m.scale.setScalar(s);
      }
    });
    this.renderer.render(this.scene, this.camera);
    this.updateLabels();
    return true;
  }
}

export { THREE };
