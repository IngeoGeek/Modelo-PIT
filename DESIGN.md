---
name: Visor del Pit A
description: Tablero de planeamiento minero sobre fondo blanco donde el modelo 3D del pit es la interfaz y cada cifra sigue al mes seleccionado.
colors:
  ink: "#16202a"
  ink-2: "#44505b"
  ink-3: "#66717c"
  line: "#e1e5e9"
  line-2: "#eef1f3"
  bg: "#ffffff"
  bg-2: "#f6f7f8"
  bg-3: "#eff2f4"
  brand: "#1f4e8c"
  brand-2: "#173c6d"
  brand-soft: "#e9eff7"
  brand-line: "#b9cbe2"
  limit: "#c0392b"
  limit-wash: "#fbecea"
  coal: "#1b1f23"
  ok: "#2f7d4f"
  ok-soft: "#eaf3ee"
  month-0: "#e9e4da"
  month-1: "#f1d08f"
  month-2: "#e8ae55"
  month-3: "#da8a34"
  month-4: "#c46a24"
  month-5: "#a24e1a"
  month-6: "#7a3612"
  seam-m80: "#1e3a8a"
  seam-m90: "#0f766e"
  seam-m100: "#6d28d9"
  rock-exposed: "#cdc5b8"
  ground-plain: "#ece9e2"
  line-predio: "#d39e00"
  line-survey: "#8a949d"
  line-toe: "#5d6873"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "22px"
    fontWeight: 650
    lineHeight: 1.15
    letterSpacing: "-0.01em"
    fontFeature: "\"tnum\" 1, \"lnum\" 1"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: "-0.01em"
    fontFeature: "\"tnum\" 1, \"lnum\" 1"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.005em"
  title-section:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "\"tnum\" 1, \"lnum\" 1"
  control:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 560
    lineHeight: 1.2
  body-small:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 400
    lineHeight: 1.45
  axis:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "10.5px"
    fontWeight: 400
    lineHeight: 1.2
    fontFeature: "\"tnum\" 1, \"lnum\" 1"
rounded:
  r-1: "4px"
  r-2: "6px"
  r-3: "10px"
  dialog: "12px"
  round: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "10px"
  lg: "14px"
  xl: "16px"
  xxl: "20px"
components:
  button:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink-2}"
    typography: "{typography.control}"
    rounded: "{rounded.r-2}"
    padding: "0 12px"
    height: "32px"
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.bg}"
    typography: "{typography.control}"
    rounded: "{rounded.r-2}"
    padding: "0 12px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "{colors.brand-2}"
    textColor: "{colors.bg}"
  button-small:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.r-2}"
    padding: "0 10px"
    height: "28px"
  seg-button:
    backgroundColor: "{colors.bg-3}"
    textColor: "{colors.ink-2}"
    typography: "{typography.control}"
    rounded: "{rounded.r-2}"
    padding: "0 12px"
    height: "30px"
  seg-button-active:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.brand}"
  tool:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.r-2}"
    size: "36px"
  tool-active:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.bg}"
  month-row-current:
    backgroundColor: "{colors.brand-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r-2}"
    padding: "8px 10px"
  chip:
    backgroundColor: "{colors.bg-3}"
    textColor: "{colors.ink-3}"
    rounded: "{rounded.r-3}"
    padding: "0 7px"
    height: "20px"
  chip-now:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.bg}"
  chip-done:
    backgroundColor: "{colors.ok-soft}"
    textColor: "{colors.ok}"
  card:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r-3}"
    width: "300px"
  stat-tile:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    typography: "{typography.headline}"
    padding: "11px 12px 10px"
  play:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.bg}"
    rounded: "{rounded.round}"
    size: "40px"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.r-1}"
    padding: "5px 8px"
---

# Design System: Visor del Pit A

## Overview

**Creative North Star: "La mesa de planeamiento"**

El visor se comporta como la mesa donde un equipo de planeamiento extiende el plano del pit y lo discute: fondo blanco, tinta grafito, filetes grises de un píxel y un único azul institucional que marca lo que está en juego en ese momento. El modelo 3D del pit sobre el vuelo con dron ocupa el centro y es la interfaz; los paneles laterales, la regla de tiempo y las tarjetas flotantes lo sirven sin competir con él. La densidad es la de un tablero de ingeniería: cifras pequeñas pero tabulares, alineadas a la derecha, con la unidad en tono menor, legibles en un proyector y verificables por un ingeniero.

El color está reservado para significar, no para decorar. El azul de INVERCOAL marca selección, herramienta activa, mes en vista y acción principal; la rampa cálida de arena a óxido codifica el tiempo porque el tiempo es ordenado; los mantos conservan los colores de su código Surpac; el carbón es casi negro; el rojo dice límite. Todo lo demás es grafito y gris. El sistema rechaza expresamente el visor SIG oscuro con árbol de capas flotante y barras de herramientas en todos los bordes.

**Key Characteristics:**
- Fondo blanco, tinta grafito y filetes grises; sin tarjetas apiladas ni fondos de color en los paneles.
- Una sola familia tipográfica (Archivo variable) con cifras tabulares y de altura de mayúscula en todo el documento.
- Azul de INVERCOAL como único color de interacción y selección.
- Rampa mensual cálida y colores de manto Surpac como codificación de datos, nunca como adorno.
- Sombras sólo en lo que flota sobre el lienzo 3D.

## Colors

Paleta de tablero técnico: neutros grafito fríos sobre blanco, un azul institucional para la acción y tres familias de color de datos (tiempo, mantos, límite) con significado fijo.

### Primary
- **Azul INVERCOAL** (brand): selección y estado activo. Mes en vista en la lista y en la regla de tiempo, herramienta pulsada en el riel, botón de reproducción, casillas marcadas, foco de teclado, marcadores del mes y del acumulado en la regla de descapote, línea de relación mensual en el gráfico de producción, resalte emisivo del elemento identificado en 3D y contorno del área operativa.
- **Azul profundo** (brand-2): estado hover de las acciones primarias y barra del mes seleccionado en el gráfico de producción.
- **Velo azul** (brand-soft) y **Filete azul** (brand-line): fondo y borde de la fila del mes en vista, halo del hito actual en la regla de tiempo y banda de la columna seleccionada en los gráficos.

### Secondary
- **Rampa del tiempo** (month-0 a month-6): de arena a óxido; month-0 es la topografía original y month-1 a month-6 son los meses 1 a 6 del año 1. Pinta la superficie excavada en el shader del terreno, los polígonos mensuales, las muestras de la lista de meses y la leyenda flotante. Los valores normativos viven también en `data/meta.json` (`meses_color`), que el shader lee directamente.
- **Mantos Surpac** (seam-m80, seam-m90, seam-m100): bandas de manto sobre las paredes del pit, sólidos de mantos, trazas, intervalos en los pozos, barras de carbón por manto y cortes del perfil. Los demás mantos del modelo regional (M95, M109, M110, M115 a M120) toman su código de color de `data/meta.json` (`mantos[].color`), que es la fuente de verdad.

### Tertiary
- **Rojo de límite** (limit): la línea del límite económico de 18,5 m³/t en la regla de descapote y en los gráficos, el texto de error de carga y el borde de los puntos que superan el límite. Por convención cartográfica también pinta las trazas y superficies de falla y la punta norte de la brújula.
- **Lavado de límite** (limit-wash): zona rayada más allá del límite en la regla y franja de fondos descartados en el gráfico de bancos.
- **Verde ejecutado** (ok, ok-soft): sólo la marca de mes ejecutado en la lista de secuencia.

### Neutral
- **Grafito** (ink): texto principal, cifras, crestas y fondo del diseño final en 3D, cabezas de pozo, marcador «Pit» de la regla, fondo de etiquetas de medición y de tooltips.
- **Grafito medio** (ink-2): texto de controles, leyendas y párrafos secundarios.
- **Grafito claro** (ink-3): rótulos, unidades, metadatos y ejes; es el tono más claro permitido para texto.
- **Filete** (line) y **Filete tenue** (line-2): bordes de paneles, botones, tarjetas y tablas; separadores internos de secciones y filas.
- **Blanco** (bg), **Niebla** (bg-2) y **Gris de control** (bg-3): lienzo, hover de filas y fondo de nota del mes; pista de controles segmentados, chips y pistas de barras.
- **Carbón** (coal): barras de carbón en el gráfico de producción y swatch de carbón.
- **Roca expuesta** (rock-exposed) y **Suelo liso** (ground-plain): colores del shader para la superficie excavada sin secuencia y para el terreno con el ortomosaico apagado.
- **Líneas de mapa** (line-predio, line-survey, line-toe): lindero del predio en ocre, límite del levantamiento y superficie original en gris discontinuo, pies de banco en gris medio.

### Named Rules
**La regla del azul de acción.** El azul de INVERCOAL marca sólo lo seleccionado, lo activo o la acción principal. Si algo azul no responde a una elección del usuario o al mes en vista, sobra.

**La regla del tiempo cálido.** La rampa de arena a óxido codifica meses y nada más. Ningún dato no temporal se colorea con ella, y su orden nunca se altera.

**La regla del código Surpac.** Cada manto conserva el color de su código Surpac en el 3D, el perfil, los gráficos y las leyendas. Un manto no se recolorea por estética.

**La regla del rojo de límite.** El rojo marca el límite económico y lo que lo excede; en el mapa, por convención, también fallas y el norte. No existe un uso decorativo o de énfasis del rojo.

## Typography

**Display Font:** Archivo (con ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif)
**Body Font:** Archivo (misma pila)

**Character:** Una sola grotesca variable autoalojada (pesos 100 a 900) que trabaja como letra de plano: compacta, firme en los pesos medios y con cifras tabulares activadas en la raíz para que las columnas de volúmenes y toneladas cuadren.

### Hierarchy
- **Display** (650, 22px, 1.15, -0.01em): lectura grande de la herramienta de medición (distancia, desnivel, área) en la tarjeta flotante.
- **Headline** (650, 19px, 1.25, -0.01em): cifra principal de cada tile de volúmenes y reservas.
- **Title** (650, 15px, 1.2): título del encabezado; el diálogo de datos usa 16px con el peso de títulos (620).
- **Title section** (650, 13.5px, 1.3): títulos de sección de los paneles («Secuencia de explotación», «Volúmenes y reservas»); las tarjetas y el perfil usan 13px con el mismo peso.
- **Body** (400, 13px, 1.45): tamaño raíz del documento. El texto largo del diálogo sube el interlineado a 1.6 y se limita a 70ch.
- **Control** (560, 12.5px): botones, segmentos, filas de capa y lectura de la regla de tiempo.
- **Body small** (400, 12px, 1.5): nota del mes, tablas, parámetros y pistas de herramienta.
- **Label** (400, 11.5px): rótulos de tile, unidades, metadatos, barra de estado, leyendas; en ink-3 salvo en leyendas (ink-2).
- **Axis** (400, 10.5px): ejes y marcas de los gráficos SVG y del perfil.

### Named Rules
**La regla de las cifras tabulares.** Todo el documento usa `tnum` y `lnum`; las cifras van alineadas a la derecha en tablas y pares clave-valor, con separadores de miles es-CO.

**La regla de la unidad menor.** La unidad acompaña a la cifra en tamaño menor (12 a 12.5px), peso 520 a 540 y ink-3, nunca al mismo peso que el valor.

**La regla de la letra en oración.** Títulos, rótulos y subgrupos van en minúscula de oración; no hay mayúsculas sostenidas ni tracking abierto.

## Layout

Tablero de tres columnas a pantalla completa sin desplazamiento del documento: encabezado de 56px; panel izquierdo de 300px (secuencia y capas), escenario central flexible y panel derecho de 348px (volúmenes y reservas). El escenario se divide en el visor 3D, un cajón de perfil opcional de 250px y la regla de tiempo de 78px. Sobre el visor flotan, con 14px de margen, la brújula y la leyenda arriba a la izquierda, el riel de herramientas arriba a la derecha, las tarjetas de identificación y de herramienta, y la barra de estado (coordenadas, escala, EPSG:3116) abajo a la izquierda.

Los paneles se organizan en secciones apiladas con 14px vertical y 16px horizontal de relleno, separadas por filetes tenues; dentro, el ritmo es de 4px entre filas de mes, 8 a 10px entre elementos y 12 a 14px entre grupos. A 1280px los paneles se estrechan a 268 y 312px. A 1100px ambos paneles pasan a cajones fijos de min(340px, 88vw) que se abren desde botones del encabezado. A 720px el encabezado crece a 78px y envuelve una línea de contrato, la regla de tiempo baja a 70px, la barra de estado y la leyenda flotante se ocultan, y una franja de indicadores clave aparece al pie del visor.

**La regla de que el modelo manda.** Ningún panel o superposición tapa el pit en la vista inicial; las superposiciones se anclan a las esquinas del visor y los datos extensos viven en los paneles, no sobre el lienzo.

## Elevation & Depth

Sistema plano por defecto. Paneles, encabezado y regla de tiempo están acoplados y se separan con filetes de 1px, sin sombra. La sombra aparece sólo en lo que flota sobre el lienzo 3D o sobre la interfaz (riel, brújula, tarjetas, diálogo, cajones en pantallas estrechas), y esas superposiciones usan blanco translúcido al 94 a 96 % para que el modelo se intuya debajo. La profundidad del propio modelo la dan la iluminación hemisférica y la luz direccional de three.js, no efectos de interfaz.

### Shadow Vocabulary
- **Flotante bajo** (`box-shadow: 0 1px 2px rgba(22, 32, 42, 0.06), 0 2px 8px rgba(22, 32, 42, 0.06)`): riel de herramientas, brújula y pulgar de los deslizadores.
- **Flotante alto** (`box-shadow: 0 2px 6px rgba(22, 32, 42, 0.08), 0 12px 32px rgba(22, 32, 42, 0.12)`): tarjetas de identificación y medición, diálogo y cajones laterales en pantallas estrechas.
- **Segmento activo** (`box-shadow: 0 1px 2px rgba(22,32,42,.1), 0 1px 6px rgba(22,32,42,.06)`): la opción pulsada de un control segmentado se levanta sobre su pista.
- **Botón de reproducción** (`box-shadow: 0 2px 8px rgba(31,78,140,.28)`): única sombra teñida, reservada al control que anima la secuencia.

### Named Rules
**La regla de lo que flota.** Sólo lo que está por encima del lienzo 3D o de la interfaz lleva sombra. Lo acoplado se separa con filetes.

## Shapes

Esquinas suavemente redondeadas y pequeñas: 4px (r-1) para casillas, etiquetas 3D, tooltips y filas de capa; 6px (r-2) para botones, segmentos, herramientas y filas de mes; 10px (r-3) para tarjetas, la rejilla de tiles y los chips en píldora; 12px para el diálogo. Los únicos círculos son el botón de reproducción, la brújula, los hitos de la regla de tiempo y los marcadores de la regla de descapote. Las líneas de mapa siguen un lenguaje fijo: continuas para diseño y linderos, discontinuas para límites administrativos y de levantamiento (área operativa 9/5, límite del vuelo 6/6, eje de rampa 5/3,5, secciones 6/4). Los iconos son trazos lucide de 1.75px.

## Components

### Buttons
Sobrios y de borde fino; la acción principal es la excepción azul.
- **Shape:** esquina suave (6px), 32px de alto; variante pequeña de 28px.
- **Default:** blanco, filete gris y texto ink-2 en peso de control; en hover el borde se oscurece y el texto pasa a grafito.
- **Primary:** relleno azul INVERCOAL con texto blanco; hover a azul profundo. Se usa para cerrar un polígono y para marcar el corte activo del perfil.
- **Ghost:** sin borde ni fondo; para cerrar, abrir cajones y enlaces en línea.
- **Focus:** contorno azul de 2px separado 2px, común a todo control.

### Segmented control
- **Style:** pista gris de control con 3px de relleno y 8px de radio; opciones de 30px sin borde.
- **State:** la opción pulsada sube a blanco, texto azul y la sombra de segmento activo. Se usa para 3D/Planta y la exageración vertical del perfil.

### Chips
- **Style:** píldora de 20px, 10.8px en peso 600, fondo gris de control y texto ink-3.
- **State:** «En vista» en azul con texto blanco; la marca de ejecutado usa el verde sobre su velo.

### Cards / Containers
- **Corner Style:** 10px.
- **Background:** blanco con filete gris.
- **Shadow Strategy:** flotante alto (ver Elevation & Depth).
- **Border:** 1px de filete; cabecera separada por filete tenue.
- **Internal Padding:** cabecera 11/12/10/14px, cuerpo 10/14/12px; 300px de ancho; entran con un ascenso de 6px en 280ms.

### Inputs / Fields
- **Casillas de capa:** cuadro de 16px, radio 4px y borde gris de 1.5px; marcadas se rellenan de azul con un check blanco que entra escalando.
- **Deslizadores:** pista de 4px en filete gris, pulgar blanco de 16px con borde azul de 2px.

### Navigation
- **Riel de herramientas:** grupos verticales de botones cuadrados de 36px en una cápsula blanca translúcida; la herramienta activa se rellena de azul con icono blanco; el tooltip grafito aparece a la izquierda.
- **Lista de meses:** filas en rejilla (muestra de 12px, nombre y descripción, estado) que en hover pasan a niebla y en vista toman velo y filete azules.

### Regla de tiempo
Pista de 4px con relleno azul que avanza hasta el mes en vista; hitos circulares de 14px, blancos con borde gris si están pendientes, azules llenos si están ejecutados y anillo azul ampliado con halo para el mes actual. A la izquierda el botón de reproducción circular; a la derecha la lectura del mes y del acumulado.

### Regla de descapote
Componente firma. Escala horizontal de 0 a 25 m³/t con la zona hasta el límite en gris tenue, la zona más allá en lavado rojo rayado, la línea roja del límite de 18,5, la marca grafito del pit completo y dos marcadores azules (punto lleno del mes, anillo del acumulado) que se deslizan en 600ms cuando cambia el mes.

### Tiles de volumen
Rejilla de 2 × 2 con filete exterior y radio de 10px, dividida por filetes internos; cada tile lleva rótulo, cifra headline con unidad menor y una línea de avance del mes con el valor en azul.

## Do's and Don'ts

### Do:
- **Do** usar el azul de INVERCOAL (#1f4e8c) sólo para selección, herramienta activa, mes en vista y acción principal.
- **Do** colorear los meses con la rampa month-0 a month-6 en su orden, leyendo los valores de `data/meta.json`.
- **Do** mantener los colores de manto del código Surpac en cada vista donde aparezca un manto.
- **Do** separar lo acoplado con filetes de 1px (#e1e5e9, #eef1f3) y reservar las sombras para lo que flota sobre el lienzo.
- **Do** mostrar toda cifra con numerales tabulares, separadores es-CO y la unidad en tono menor.
- **Do** referenciar los tokens con `var(--…)` también dentro de los SVG generados en JavaScript.

### Don't:
- **Don't** convertir el visor en un visor SIG oscuro con árbol de capas flotante y barras de herramientas en todos los bordes.
- **Don't** usar el rojo de límite como énfasis, alerta genérica o decoración.
- **Don't** reutilizar la rampa mensual para categorías que no sean tiempo.
- **Don't** recolorear un manto por contraste o estética.
- **Don't** poner sombra a paneles, encabezado o regla de tiempo.
- **Don't** usar texto más claro que ink-3 (#66717c) sobre blanco.
