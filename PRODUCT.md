# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS with three.js (ES modules from a CDN), published on GitHub Pages from the public repository IngeoGeek/Modelo-PIT. No build step, so the geologist who owns it can edit and republish files directly. (Inferred from the request and from his previous GitHub Pages viewers; not asked as a separate question.)

## Users

Primary: management and partners of INVERCOAL (directors, potential joint-venture partners) who need to understand in a meeting whether the Pit A plan is sound; and the INVERCOAL engineering team (the engineering coordinator and the GIS geologist) who review the design, check figures and measure on the model. Used mostly on a desktop PC or a projector; phones must work but are secondary.

## Product Purpose

A web viewer of the Pit A open-pit design (Contrato de Concesión FHD-161, predio Vidal Flórez, sector PAD 1, Landázuri, Santander) placed on the drone survey of 24 Nov 2026: the final pit, the coal seams modelled from drillhole PAD 1, the month-by-month extraction sequence (months 1–6 of year 1) and the volumes, tonnes and stripping ratio. Success: a partner can see in one screen where the pit is, which seams it mines, how it advances and whether it is economic; an engineer can identify any element, measure heights, distances and areas, and cut sections.

## Positioning

It is the real design data (Surpac solids, 1 m design grid, the PTO report figures) on the real flight, not an illustration: every number shown traces to the Pit A report of December 2026.

## Operating Context

Sources: Surpac strings and DTMs of the pit, seams and faults (EPSG:3116, MAGNA-SIRGAS origen Bogotá, elevations in m a.s.l.), the monthly sequence plans (DXF/PDF), the sequence workbook, the report «Informe Propuesta Pit Final» and the orthomosaic of the drone flight VIDAL_2026_11_24 (0.3 m).

## Capabilities and Constraints

- 3D terrain with orthophoto, pit design (crests, toes, ramp, floor), seams inside the pit and the regional seam model, faults, drillholes PAD 1 and PAD 2, operating area and property boundary.
- Monthly sequence (pre-stripping month 1; production months 2–6) with waste, coal, ratio per month and cumulative.
- Identify attributes on click; measure distance, height difference, area; vertical sections.
- Publicly visible: the user approved publishing all figures, including the economic limit and costs.
- Terrain model is a DSM that includes tree canopy (5–6 m); must be stated, not hidden.

## Brand Commitments

Header carries the INVERCOAL logo plus «SRSS Resources Min S.A.S. · Contrato FHD-161». White background, professional mining-planning look; the user supplied a reference screenshot of a mine-planning dashboard (left sequence/layers panel, central 3D, right volumes panel, bottom timeline).

## Evidence on Hand

All figures come from the report: 242.254 m³ excavated, 21.704 t in situ (19.534 t recoverable at 90 %), ratio 10,4 m³/t vs limit 18,5 m³/t, bottom at 170 m a.s.l., four 10 m benches, 6,5 m berms, ramp 12,5 m at 10 %. No production years beyond year 1 months 1–6 exist; none may be invented.

## Product Principles

1. Every figure on screen is traceable to the design files or the report.
2. The model is the interface; panels support it, never compete with it.
3. Measurements are honest: units, method and DSM caveat shown.
4. Readable by a non-miner in a meeting, precise enough for an engineer.
