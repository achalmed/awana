// tests/js/abrir.cjs — abrir una pieza no la sella ni la vuelve a guardar (2026-12-16).
// El E.Store, el E.Ediciones y el E.History REALES de paginas/editor.html, en dos pestañas de Node, contra un servidor
// del estudio de verdad. Uso: node abrir.cjs <editor.html> <base-url>. Las afirmaciones, en tests/test_ediciones_abrir.py.
"use strict";
const [, , html_ruta, base] = process.argv;
const { pestana, servidor } = require("./editor_en_node.cjs")(html_ruta, base, { historia: true });

const espera = ms => new Promise(r => setTimeout(r, ms));
const GUARDA = 1200;                                         // autoguardado (700 ms) + el POST

(async () => {
  const salida = {};
  const A = pestana(); await A.Store.boot();
  A.State.st.objects = [{ id: "t1", type: "text", text: "REUNIÓN", color: "#000000" }, { id: "f1", type: "shape", x: 5 }];
  const ed = A.Ediciones.nueva("Pieza");
  A.Ediciones.abrir(ed.id); await espera(GUARDA);
  const capas = async () => (await servidor()).find(x => x.id === ed.id).paginas[0].objects;
  const antes = Object.fromEntries((await capas()).map(o => [o.id, o.mod]));

  // B abre la pieza: no manda nada y no le cambia la marca a ninguna capa
  const redB = {}, B = pestana(new Map(), Infinity, redB); await B.Store.boot();
  B.Ediciones.abrir(ed.id); await espera(GUARDA);
  // abrir no manda «Mis ediciones» (la pieza abierta es de cada navegador: no viaja; recientes.cjs)
  salida.posts_al_abrir = redB.posts.filter(p => p.claves.includes("identidad_editor_ediciones_v1")).length;
  salida.marcas_iguales = (await capas()).every(o => o.mod === antes[o.id]);
  salida.marcas_en_b = B.State.st.objects.every(o => o.mod === antes[o.id]);

  // A cambia el color y, antes de que su guardado llegue, C abre la pieza vieja y después edita OTRA capa:
  // el color de A no se pierde (antes, C sellaba todas las capas al abrir y su guardado ganaba)
  A.State.st.objects.find(o => o.id === "t1").color = "#FFFFFF"; A.History.snap("Color");
  const C = pestana(); await C.Store.boot();
  C.Ediciones.abrir(ed.id);                                  // C tiene el negro
  await espera(GUARDA);
  C.State.st.objects.find(o => o.id === "f1").x = 9; C.History.snap("Mover"); await espera(GUARDA);
  const t1 = (await capas()).find(o => o.id === "t1"), f1 = (await capas()).find(o => o.id === "f1");
  salida.color_de_a = t1.color;
  salida.mover_de_c = f1.x;

  // lo que llega de otra pestaña (E.Vivo, «ajeno») tampoco se sella como propio
  const D = pestana(); await D.Store.boot(); D.Ediciones.abrir(ed.id); await espera(20);
  const remota = D.State.st.objects.map(o => ({ ...o, color: "#123456" }));   // otro color, con la marca de quien lo hizo
  const suyas = Object.fromEntries(remota.map(o => [o.id, o.mod]));
  D.State.st.objects = remota; D.History.snap("Cambios de otra persona", true);
  salida.ajeno_sin_sellar = D.State.st.objects.every(o => o.mod === suyas[o.id]);
  console.log(JSON.stringify(salida));
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
