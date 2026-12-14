# Visor del Pit A · Predio Vidal Flórez (PAD 1)

Visor web 3D del diseño minero del **Pit A** (mantos M80, M90 y M100) sobre el levantamiento con dron del predio Vidal Flórez, sector PAD 1, Contrato de Concesión FHD-161 (SRSS Resources Min S.A.S. · INVERCOAL), vereda Río Blanco, Landázuri (Santander).

**Ver en línea:** https://ingeogeek.github.io/Modelo-PIT/

- Tres modos de visualización: **Realista** (gerencia y socios: sol con sombras, oclusión ambiental, roca con estratos, carbón oscuro en las paredes, rampa como vía con berma y ortofoto con color natural), **Técnica** (avance por mes, curvas, crestas, pies y rampa) y **Geológica** (mantos con su color, trazas y fallas). Recorrido técnico con paradas en la rampa, los mantos de la pared, el fondo y PAD 1.

## Qué muestra

- Topografía del vuelo del 24 nov. 2026 con el ortomosaico de 0,3 m.
- Pit final: crestas, pies de banco, fondo (cota 170) y rampa de 12,5 m al 10 %, con el límite del título minero FHD-161.
- Secuencia mensual del año 1 por bancos de arriba hacia abajo (mes 1 descapote del banco 206–200; meses 2 a 6 producción por los bancos 206–200, 200–190, 190–180 y 180–170, con la rampa final excavada como corte de acceso), tomada de los planos de secuencia del 13 dic. 2026: superficies de fin de mes, sólidos de avance, carbón de cada manto por mes y rampa en operación al cierre de cada mes.
- Vista de vuelo: recorrido automático alrededor del pit y hacia PAD 1, con la secuencia avanzando durante el vuelo.
- Mantos en superficie (paredes del pit y trazas) en gris; los sólidos de mantos con su color de Surpac. Un clic sobre una traza muestra el nombre del manto.
- Modelo de mantos (bloques 1 y 2), fallas y pozos PAD 1 y PAD 2.
- Volúmenes, toneladas, relación de descapote frente al límite de 18,5 m³/t, producción por mes, bancos y profundidad económica.
- Herramientas: identificar atributos, distancia, altura y pendiente, área y volumen excavado, perfiles y cortes del modelo (incluye las secciones A–A′ y B–B′ de los planos).

## Fuentes y coordenadas

Archivos de Surpac del diseño del Pit A y del modelo geológico de mantos cortados por PAD 1 (12 dic. 2026), planos de secuencia mensual e informe «Diseño minero del Pit A (mantos M80 – M100)», diciembre de 2026. Coordenadas MAGNA-SIRGAS origen Bogotá (EPSG:3116), cotas en m s. n. m.

Las cifras del visor (240.009 m³, 22.597 t, 9,87 m³/t) son las de los sólidos de la secuencia en alta definición; el informe de diciembre, en malla de 1 m, daba 242.254 m³ y 21.704 t. El análisis de profundidad y los parámetros del diseño son los del informe.

## Archivos

| Carpeta | Contenido |
|---|---|
| `index.html`, `css/`, `js/` | Visor (HTML, CSS y JavaScript sin compilación) |
| `data/` | Terreno en mallas de 3 m, 1 m y 0,5 m (`.bin`, cotas en uint16), superficies mensuales del pit, mantos y fallas (`modelo.glb`), líneas (`lineas.json`) y cifras (`meta.json`) |
| `vendor/three/` | three.js r170 (MIT) |
| `fonts/` | Archivo (SIL Open Font License) |

Para verlo en el equipo sin internet: abrir una terminal en esta carpeta y ejecutar `python -m http.server`, luego ir a `http://localhost:8000`.

Elaboró: Msc. Ing. Osney Izaquita · Geología SIG, INVERCOAL · Diciembre de 2026.
