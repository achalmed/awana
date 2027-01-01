// tests/js/colores.cjs — un relleno guardado en `c` (no en `c1`) se corrige al arrancar (2026-12-16).
// Un guion cargó piezas con {type:"solid", c:…}: todo pintor lee `c1` y las pintaba negras. Uso: node colores.cjs <editor.html> <base>
"use strict";
const [, , html_ruta, base] = process.argv;
const { pestana, espera, servidor } = require("./editor_en_node.cjs")(html_ruta, base);
const K = "identidad_editor_ediciones_v1";

(async () => {
  const mala = { id: "e1", nombre: "Saludo · prueba · lamina", fecha: 100, paginas: [{ id: "pg-e1-0",
    doc: { w: 1080, h: 1350, bg: { type: "solid", c: "#F2EDE4" } }, pal: "Papel",
    objects: [{ id: "o0", type: "shape", fill: { type: "solid", c: "#F2EDE4" }, stroke: { c: "#F2EDE4", w: 0 } },
              { id: "o1", type: "text", color: "#17110D" }] }] };
  const buena = { id: "e2", nombre: "Otra · bien", fecha: 100, paginas: [{ id: "pg-e2-0",
    doc: { w: 1080, h: 1080, bg: { type: "solid", c1: "#FFFFFF", c2: "#FFFFFF" } }, objects: [] }] };
  // el «guion»: escribe directo en el almacén, como el del 29/11
  await fetch(new URL("api/almacen", base), { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clave: K, datos: [mala, buena] }) });
  const A = pestana(); await A.Store.boot();
  const piezas = A.Ediciones.sanearColores();
  const otra = A.Ediciones.sanearColores();                       // la segunda pasada no encuentra nada
  await espera(1500);
  const s = await servidor();
  const e1 = s.find(e => e.id === "e1"), e2 = s.find(e => e.id === "e2"), p = e1.paginas[0];
  console.log(JSON.stringify({ piezas, otra, bg: p.doc.bg, fill: p.objects[0].fill, stroke: p.objects[0].stroke,
    marcada: (e1.mod || 0) > 100 && (p.mod || 0) > 100, intacta: !e2.mod }));
})().catch(e => { console.error(e); process.exit(1); });
