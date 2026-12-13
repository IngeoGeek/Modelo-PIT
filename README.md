# Visor del Pit A · Predio Vidal Flórez (PAD 1)

Visor web 3D del diseño minero del **Pit A** (mantos M80, M90 y M100) sobre el levantamiento con dron del predio Vidal Flórez, sector PAD 1, Contrato de Concesión FHD-161 (SRSS Resources Min S.A.S. · INVERCOAL), vereda Río Blanco, Landázuri (Santander).

**Ver en línea:** https://ingeogeek.github.io/Modelo-PIT/

## Qué muestra

- Topografía del vuelo del 24 nov. 2026 con el ortomosaico de 0,3 m.
- Pit final: crestas, pies de banco, fondo (cota 170), rampa de 12,5 m al 10 % y área operativa.
- Secuencia mensual del año 1 (mes 1 preestriping, meses 2 a 6 producción): la superficie del pit cambia mes a mes y las cifras se actualizan.
- Mantos en las paredes del pit, carbón dentro del pit, modelo de mantos (bloques 1 y 2), fallas, trazas y pozos PAD 1 y PAD 2.
- Volúmenes, toneladas, relación de descapote frente al límite de 18,5 m³/t, producción por mes, bancos y profundidad económica.
- Herramientas: identificar atributos, distancia, altura y pendiente, área y volumen excavado, perfiles y cortes del modelo (incluye las secciones A–A′ y B–B′ de los planos).

## Fuentes y coordenadas

Archivos de Surpac del diseño del Pit A y del modelo geológico de mantos cortados por PAD 1 (12 dic. 2026), planos de secuencia mensual e informe «Diseño minero del Pit A (mantos M80 – M100)», diciembre de 2026. Coordenadas MAGNA-SIRGAS origen Bogotá (EPSG:3116), cotas en m s. n. m.

Las superficies de cada mes se reconstruyeron con la regla de los planos de secuencia (preestriping hasta la cota 190 y avance por franjas a lo largo del rumbo con frente a 35°) y se cuadraron con los volúmenes mensuales del informe. Las cifras que se muestran son las del informe.

## Archivos

| Carpeta | Contenido |
|---|---|
| `index.html`, `css/`, `js/` | Visor (HTML, CSS y JavaScript sin compilación) |
| `data/` | Terreno en mallas de 3 m, 1 m y 0,5 m (`.bin`, cotas en uint16), superficies mensuales del pit, mantos y fallas (`modelo.glb`), líneas (`lineas.json`) y cifras (`meta.json`) |
| `vendor/three/` | three.js r170 (MIT) |
| `fonts/` | Archivo (SIL Open Font License) |

Para verlo en el equipo sin internet: abrir una terminal en esta carpeta y ejecutar `python -m http.server`, luego ir a `http://localhost:8000`.

Elaboró: Msc. Ing. Osney Izaquita · Geología SIG, INVERCOAL · Diciembre de 2026.
