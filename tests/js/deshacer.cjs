// tests/js/deshacer.cjs — lo deshecho se queda deshecho (2026-12-16).
// El E.Store, el E.Ediciones y el E.History REALES de paginas/editor.html (editor_en_node.cjs con `historia`), contra
// un servidor del estudio de verdad. Uso: node deshacer.cjs <editor.html> <base-url>
// Imprime en JSON lo que tenía el SERVIDOR tras cada paso; las afirmaciones están en tests/test_ediciones_deshacer.py.
"use strict";
const [, , html_ruta, base] = process.argv;
const { pestana, servidor } = require("./editor_en_node.cjs")(html_ruta, base, { historia: true });

const espera = ms => new Promise(r => setTimeout(r, ms));
const GUARDA = 1200;                                         // autoguardado (700 ms) + el POST

(async () => {
  const salida = {};
  const A = pestana(); await A.Store.boot();
  const st = A.State.st;
  // la foto en color y su versión en blanco y negro miden lo mismo: solo cambia el contenido
  const COLOR = "data:image/png;base64,COLORCOLORCOLOR", BN = "data:image/png;base64,GRISESGRISESGRI";
  st.objects = [{ id: "t1", type: "text", text: "REUNIÓN", color: "#000000", x: 10 },
                { id: "i1", type: "image", src: COLOR, x: 0 },
                { id: "f1", type: "shape", x: 50 }];
  const ed = A.Ediciones.nueva("Ensayo deshacer");
  A.Ediciones.abrir(ed.id); await espera(GUARDA);
  const capa = async id => {
    const e = (await servidor()).find(x => x.id === ed.id);
    const o = e && e.paginas[0].objects.find(x => x.id === id);
    return o ? (o.type === "image" ? (o.src === BN ? "bn" : "color") : o.type === "text" ? o.color + "|" + o.text : o.x) : null;
  };
  const cambio = async (fn, nombre) => { fn(); A.History.snap(nombre); await espera(GUARDA); };
  const deshacer = async () => { A.History.undo(); await espera(GUARDA); };
  const rehacer = async () => { A.History.redo(); await espera(GUARDA); };
  const byId = id => st.objects.find(o => o.id === id);

  // 1) color: cambiar, deshacer; y después OTRO cambio cualquiera (era el que devolvía lo deshecho)
  await cambio(() => { byId("t1").color = "#FFFFFF"; }, "Color");
  salida.color_cambiado = await capa("t1");
  await deshacer();
  salida.color_deshecho = await capa("t1");
  await cambio(() => { byId("f1").x += 5; }, "Mover");
  salida.color_tras_otro_cambio = await capa("t1");
  salida.color_local = byId("t1").color;

  // 2) rehacer: deshacer «Mover», rehacer «Mover» (la forma vuelve a moverse)
  await deshacer(); salida.mover_deshecho = await capa("f1");
  await rehacer(); salida.mover_rehecho = await capa("f1");

  // 3) texto
  await cambio(() => { byId("t1").text = "REUNIÓN URGENTE"; }, "Texto");
  await deshacer();
  await cambio(() => { byId("f1").x += 1; }, "Mover");
  salida.texto = await capa("t1");

  // 4) reemplazar la foto por su versión en blanco y negro (misma longitud), deshacer
  await cambio(() => { byId("i1").src = BN; }, "Reemplazar imagen");
  salida.foto_cambiada = await capa("i1");
  await deshacer();
  await cambio(() => { byId("f1").x += 1; }, "Mover");
  salida.foto_deshecha = await capa("i1");

  // 4 bis) dos cambios y dos deshacer seguidos: el segundo no le quita al primero su marca
  await cambio(() => { byId("i1").src = BN; }, "Reemplazar imagen");
  await cambio(() => { byId("t1").color = "#3355FF"; }, "Color");
  A.History.undo(); A.History.undo(); await espera(GUARDA);
  await cambio(() => { byId("f1").x += 1; }, "Mover");
  salida.dos_deshacer = [await capa("t1"), await capa("i1")];

  // 5) deshacer «Añadir» la quita del servidor; rehacer la devuelve
  await cambio(() => { st.objects.push({ id: "n1", type: "shape", x: 7 }); }, "Añadir shape");
  salida.anadida = await capa("n1");
  await deshacer(); salida.anadir_deshecho = await capa("n1");
  await rehacer(); salida.anadir_rehecho = await capa("n1");

  // 6) deshacer «Eliminar» la devuelve (la lápida del borrado no gana)
  await cambio(() => { A.Ediciones.apuntarCapasBorradas(["n1"]); st.objects = st.objects.filter(o => o.id !== "n1"); },
               "Eliminar");
  salida.eliminada = await capa("n1");
  await deshacer(); salida.eliminar_deshecho = await capa("n1");

  // 7) una pestaña vieja (abrió antes del deshacer) guarda su copia: lo deshecho no vuelve
  await cambio(() => { byId("t1").color = "#FF0000"; }, "Color");
  const B = pestana(); await B.Store.boot();
  B.Ediciones.abrir(ed.id); await espera(GUARDA);            // B abre con el rojo (y lo guarda al abrir)
  await deshacer();                                          // A: vuelve a negro
  B.Ediciones.persistir(); await espera(GUARDA);             // B tenía el rojo, de antes del deshacer
  salida.pestana_vieja = await capa("t1");

  // 8) deshacer no cruza a otra edición: el paso «Edición: …» de otra pieza no vuelca sus capas en esta
  st.objects = [];
  const otra = A.Ediciones.nueva("Otra pieza");
  A.Ediciones.abrir(otra.id);
  const pasos = A.History.idx;
  A.History.undo(); await espera(GUARDA);
  salida.no_cruza = { idx_igual: A.History.idx === pasos, abierta: A.Ediciones.actual.id === otra.id,
                      capas_de_la_otra: (await servidor()).find(x => x.id === otra.id).paginas[0].objects.length };
  console.log(JSON.stringify(salida));
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
