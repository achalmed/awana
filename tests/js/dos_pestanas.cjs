// tests/js/dos_pestanas.cjs — dos pestañas del editor de piezas sobre el mismo almacén (2026-11-21).
// Carga el E.Store y el E.Ediciones REALES de paginas/editor.html en dos contextos aislados (editor_en_node.cjs)
// que hablan con un servidor del estudio de verdad. Uso: node dos_pestanas.cjs <editor.html> <base-url>
// Imprime en JSON lo que vio cada paso; las afirmaciones están en tests/test_ediciones_dos_pestanas.py.
"use strict";
const [, , html_ruta, base] = process.argv;
const { pestana, servidor: almacen } = require("./editor_en_node.cjs")(html_ruta, base);

const espera = ms => new Promise(r => setTimeout(r, ms));
const ids = E => E.Ediciones.lista().map(e => e.nombre);
async function servidor() { return (await almacen()).map(e => e.nombre); }

(async () => {
  const salida = {};
  const A = pestana(); await A.Store.boot();
  A.Ediciones.nueva("uno"); await espera(700);

  const B = pestana(); await B.Store.boot();                 // B abre con «uno»
  B.Ediciones.nueva("dos"); B.Ediciones.nueva("tres"); await espera(700);
  salida.tras_b = await servidor();

  A.Ediciones.persistir(); await espera(700);                // A, que solo conocía «uno», autoguarda
  salida.tras_a_vieja = await servidor();
  salida.a_al_dia = ids(A);                                   // el espejo de A ya trae lo de B
  salida.a_repinto = A.Panels.pintadas;

  const dos = B.Ediciones.lista().find(e => e.nombre === "dos").id;
  A.Ediciones.borrar(dos); await espera(700);                 // A borra «dos» (lápida)
  salida.tras_borrar = await servidor();
  B.Ediciones.persistir(); await espera(700);                 // B aún tenía «dos»: no la resucita
  salida.tras_b_vieja = await servidor();
  salida.lapidas_a = A._ls.get("identidad_store_lapidas_v1") || null;   // confirmadas: no queda ninguna

  // «Recientes» de Prensa (2026-11-23): el navegador de C guardó su lista y salió con la clave pendiente (al salir,
  // flush la manda y no la da por confirmada). Luego otra pestaña agrega una edición y C vuelve a abrir el editor
  // pidiendo justo esa (#edicion=<id>): al arrancar, la lista ya tiene que traerla.
  const PEND = "identidad_store_pendiente_v1", LSK = "identidad_editor_ediciones_v1";
  const lsC = new Map(), C = pestana(lsC); await C.Store.boot();
  await espera(700);
  lsC.set(PEND, JSON.stringify([LSK]));
  const D = pestana(); await D.Store.boot();
  D.Ediciones.nueva("de otra pestaña"); await espera(700);
  const C2 = pestana(lsC); await C2.Store.boot();
  salida.pendiente_tras_arranque = ids(C2);

  // Con la cuota llena el navegador no guarda la lista: no debe quedar una copia vieja que gane al arrancar.
  const lsE = new Map(), E1 = pestana(lsE, 400); await E1.Store.boot();
  lsE.set(LSK, JSON.stringify([{ id: "e-vieja", nombre: "copia vieja", fecha: 1, paginas: [] }]));
  E1.Ediciones.nueva("con cuota llena"); await espera(700);
  salida.cuota_copia_local = lsE.has(LSK);
  lsE.set(PEND, JSON.stringify([LSK]));
  const E2 = pestana(lsE, 400); await E2.Store.boot();
  salida.cuota_tras_arranque = ids(E2);
  console.log(JSON.stringify(salida));
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
