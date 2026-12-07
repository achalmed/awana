// tests/js/dos_pestanas.cjs — dos pestañas del editor de piezas sobre el mismo almacén (2026-11-21).
// Carga el E.Store y el E.Ediciones REALES de paginas/editor.html en dos contextos aislados (cada uno con su
// localStorage) que hablan con un servidor del estudio de verdad. Uso: node dos_pestanas.cjs <editor.html> <base-url>
// Imprime en JSON lo que vio cada paso; las afirmaciones están en tests/test_ediciones_dos_pestanas.py.
"use strict";
const fs = require("fs"), vm = require("vm");
const [, , html_ruta, base] = process.argv;
const html = fs.readFileSync(html_ruta, "utf8");

function trozo(inicio, fin) {
  const a = html.indexOf(inicio), b = html.indexOf(fin, a);
  if (a < 0 || b < 0) throw new Error("editor.html no tiene «" + inicio + "» … «" + fin + "»");
  return html.slice(a, b);
}
const STORE = trozo("E.Store=(()=>{", "\nE.State=");
const EDICIONES = trozo("E.Ediciones=(()=>{", "\n/* Partir de una PLANTILLA");

// Lo mínimo del resto del editor que E.Ediciones toca (estado, vista, historia, paneles, la barra de páginas).
const STUBS = `const E={};
E.State={st:{doc:{w:1080,h:1080},objects:[],pal:"p",palVar:0,palRoles:null},setSel(){}};
E.View={applyDocSize(){},fit(){}}; E.Render={all(){}}; E.History={snap(){}};
E.Panels={pintadas:0,panelActual:()=>"edi",paint(){E.Panels.pintadas++;}};`;

// `ls`: el localStorage de otra pestaña del MISMO navegador (se comparte). `cuota`: el navegador rechaza los valores más
// largos que eso, como Chrome con sus ~5 MB (la lista de ediciones del despacho pesa 13 MB).
function pestana(ls = new Map(), cuota = Infinity) {
  const oyentes = {};
  const nodo = () => ({ style: {}, querySelector: () => nodo(), querySelectorAll: () => [], appendChild() {}, replaceChildren() {} });
  const ctx = {
    localStorage: {
      getItem: k => (ls.has(k) ? ls.get(k) : null), removeItem: k => ls.delete(k),
      setItem: (k, v) => { if (String(v).length > cuota) throw new Error("QuotaExceededError"); ls.set(k, String(v)); },
    },
    window: {
      addEventListener: (t, f) => (oyentes[t] = oyentes[t] || []).push(f),
      dispatchEvent: e => { (oyentes[e.type] || []).forEach(f => f(e)); return true; },
    },
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
    document: { getElementById: () => null, createElement: nodo, body: nodo() },
    fetch: (u, o) => fetch(new URL(u, base), o), navigator: {}, Blob, setTimeout, clearTimeout, console,
    toast: () => {}, icono: () => "", deep: x => JSON.parse(JSON.stringify(x)), uid: () => Math.random().toString(36).slice(2),
  };
  vm.createContext(ctx);
  vm.runInContext(STUBS + "\n" + STORE + "\n" + EDICIONES + "\nthis.E=E;", ctx);
  ctx.E._ls = ls;
  return ctx.E;
}

const espera = ms => new Promise(r => setTimeout(r, ms));
const ids = E => E.Ediciones.lista().map(e => e.nombre);
async function servidor() {
  const j = await (await fetch(new URL("api/almacen", base), { cache: "no-store" })).json();
  return (j.claves.identidad_editor_ediciones_v1 || []).map(e => e.nombre);
}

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
