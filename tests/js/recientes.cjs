// tests/js/recientes.cjs — mirar una pieza no la sube en «Recientes» ni la abre sola en otra pantalla (2026-12-18).
// El E.Store, el E.Ediciones y el E.History REALES de paginas/editor.html. Uso: node recientes.cjs <editor.html> <base-url>.
// Las afirmaciones, en tests/test_ediciones_recientes.py.
"use strict";
const [, , html_ruta, base] = process.argv;
const { pestana, servidor } = require("./editor_en_node.cjs")(html_ruta, base, { historia: true });

const espera = ms => new Promise(r => setTimeout(r, ms));
const GUARDA = 1200;                                         // autoguardado (700 ms) + el POST

(async () => {
  const salida = {};
  const lsA = new Map(), redA = {}, A = pestana(lsA, Infinity, redA); await A.Store.boot();
  A.State.st.objects = [{ id: "t1", type: "text", text: "SALUD", color: "#000000" }];
  const ed = A.Ediciones.nueva("Fiscalización"); await espera(GUARDA);
  const fecha = async () => { const e = (await servidor()).find(x => x.id === ed.id); return Math.max(+e.fecha || 0, +e.mod || 0); };

  // Abrir y dejar la pieza quieta: nada pendiente, así que salir de la pestaña no la guarda ni le cambia la fecha
  const B = pestana(); await B.Store.boot();
  const f0 = await fecha();
  B.Ediciones.abrir(ed.id); await espera(GUARDA);
  salida.pendiente_tras_abrir = B.Ediciones.pendiente();
  salida.fecha_igual_tras_abrir = (await fecha()) === f0;

  // Un cambio sí queda pendiente hasta que se guarda
  B.State.st.objects.find(o => o.id === "t1").color = "#FFFFFF"; B.History.snap("Color");
  salida.pendiente_tras_cambio = B.Ediciones.pendiente();
  await espera(GUARDA);
  salida.pendiente_tras_guardar = B.Ediciones.pendiente();
  salida.fecha_sube_al_cambiar = (await fecha()) > f0;

  // La pieza en que se trabaja es de cada navegador: no viaja al almacén del equipo
  salida.actual_en_este_navegador = A.Ediciones.actualGuardada() === ed.id;
  salida.actual_no_viaja = !redA.posts.some(p => p.claves.includes("identidad_editor_edicion_actual_v1"));
  const C = pestana(); await C.Store.boot();
  salida.otro_navegador_sin_actual = C.Ediciones.actualGuardada() === null;
  console.log(JSON.stringify(salida));
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
