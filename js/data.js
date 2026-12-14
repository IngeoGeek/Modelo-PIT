// Carga de datos con progreso
const FILES = [
  ['meta', 'data/meta.json?v=20261214b', 'json', 'Leyendo el diseño del pit…'],
  ['lineas', 'data/lineas.json?v=20261214b', 'json', 'Leyendo las líneas de diseño…'],
  ['regional', 'data/terreno_regional.bin?v=20261214b', 'bin', 'Cargando la topografía del vuelo…'],
  ['medio', 'data/terreno_medio.bin?v=20261214b', 'bin', 'Cargando la topografía del vuelo…'],
  ['pit', 'data/pit_meses.bin?v=20261214b', 'bin', 'Cargando las superficies mensuales del pit…'],
  ['pitMantos', 'data/pit_mantos_tex.bin?v=20261214b', 'bin', 'Cargando los mantos en las paredes…'],
  ['glb', 'data/modelo.glb?v=20261214b', 'bin', 'Cargando el modelo de mantos y fallas…'],
  ['glbSeq', 'data/secuencia.glb?v=20261214b', 'bin', 'Cargando los sólidos de cada mes…'],
];

export async function loadAll(onProgress) {
  const out = {};
  let done = 0;
  const total = FILES.length + 2;
  const step = (msg) => { done++; onProgress(done / total, msg); };
  await Promise.all(FILES.map(async ([key, url, kind, msg]) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`No se pudo leer ${url} (HTTP ${r.status})`);
    out[key] = kind === 'json' ? await r.json() : await r.arrayBuffer();
    step(msg);
  }));
  out.ortoRegional = await loadImage('data/orto_regional.jpg?v=20261214b'); step('Cargando el ortomosaico…');
  out.ortoMedio = await loadImage('data/orto_medio.jpg?v=20261214b'); step('Cargando el ortomosaico…');
  return out;
}

function loadImage(url) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => res(im);
    im.onerror = () => rej(new Error(`No se pudo leer ${url}`));
    im.src = url;
  });
}

export function decodeGrid(buf, enc, count, offset = 0) {
  const u = new Uint16Array(buf, offset * 2, count);
  const z = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const q = u[i];
    z[i] = q === enc.nodata ? NaN : enc.zbase + q / enc.scale;
  }
  return z;
}

const nf0 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmt = {
  n0: (v) => (v == null || Number.isNaN(v) ? '–' : nf0.format(v)),
  n1: (v) => (v == null || Number.isNaN(v) ? '–' : nf1.format(v)),
  n2: (v) => (v == null || Number.isNaN(v) ? '–' : nf2.format(v)),
  len: (m) => (m >= 1000 ? nf2.format(m / 1000) + ' km' : nf1.format(m) + ' m'),
  area: (a) => (a >= 10000 ? nf2.format(a / 10000) + ' ha' : nf0.format(a) + ' m²'),
};
