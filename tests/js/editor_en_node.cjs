// tests/js/editor_en_node.cjs — el E.Store y el E.Ediciones REALES de paginas/editor.html, como «pestañas» de Node.
// Cada pestaña es un contexto aislado (con su localStorage) que habla con un servidor del estudio de verdad. Lo usan
// dos_pestanas.cjs, un_tema.cjs, guardado_por_edicion.cjs y deshacer.cjs.
// `opciones.historia`: además el E.History REAL (deshacer y rehacer guardan); sin él, un `snap` que no hace nada.
"use strict";
const fs = require("fs"), vm = require("vm");

module.exports = function editorEnNode(html_ruta, base, opciones = {}) {
  const html = fs.readFileSync(html_ruta, "utf8");
  function trozo(inicio, fin) {
    const a = html.indexOf(inicio), b = html.indexOf(fin, a);
    if (a < 0 || b < 0) throw new Error("editor.html no tiene «" + inicio + "» … «" + fin + "»");
    return html.slice(a, b);
  }
  const STORE = trozo("E.Store=(()=>{", "\nE.State=");
  const EDICIONES = trozo("E.Ediciones=(()=>{", "\n/* Partir de una PLANTILLA");
  const HISTORIA = opciones.historia ? trozo("E.History=(()=>{", "\n/* ============================ RENDER") : "";

  // Lo mínimo del resto del editor que E.Ediciones toca (estado, vista, historia, paneles, la barra de páginas).
  const STUBS = `const E={};
E.State={st:{doc:{w:1080,h:1080},objects:[],pal:"p",palVar:0,palRoles:null},setSel(){}};
E.View={applyDocSize(){},fit(){}}; E.Render={all(){}}; E.History={snap(){}};
E.Panels={pintadas:0,panelActual:()=>"edi",paint(){E.Panels.pintadas++;},syncDocSel(){}};
E.Tpl={brand:[{name:"El Dato · 1,000"}],mine:()=>[]};`;

  // `ls`: el localStorage de otra pestaña del MISMO navegador (se comparte). `cuota`: el navegador rechaza los valores
  // más largos que eso, como Chrome con sus ~5 MB (la lista de ediciones del despacho pesa decenas de MB).
  // `red`: lo que la prueba quiere ver o torcer de la red de ESTA pestaña:
  //   red.posts   se llena con {bytes, estado, vuelta, claves} de cada POST al almacén
  //   red.caida   true = el servidor no responde (fetch falla)
  //   red.vieja   true = el servidor es de antes del guardado parcial: ni dice su tope ni entiende `parcial`
  function pestana(ls = new Map(), cuota = Infinity, red = {}) {
    const oyentes = {}, avisos = [];
    let alerta = null;
    const nodo = () => ({
      style: {}, hijos: [], querySelector: () => nodo(), querySelectorAll: () => [],
      appendChild(h) { this.hijos.push(h); }, replaceChildren(...h) { this.hijos = h; },
      remove() { if (alerta === this) alerta = null; },
    });
    const cuerpo = nodo();
    cuerpo.appendChild = h => { if (h.id === "store-alerta") alerta = h; };
    red.posts = red.posts || [];
    async function pedir(u, o) {
      if (red.caida) throw new TypeError("fetch failed");
      const url = new URL(u, base), esPost = o && o.method === "POST";
      if (red.vieja && esPost && url.pathname.endsWith("api/almacen")) {
        const c = JSON.parse(o.body);
        for (const k in c.fusion || {}) { delete c.fusion[k].parcial; delete c.fusion[k].conoce; }
        o = { ...o, body: JSON.stringify(c) };
      }
      const r = await fetch(url, o);
      if (esPost && url.pathname.endsWith("api/almacen")) {
        const texto = await r.clone().text();
        let claves = [];
        try { claves = Object.keys(JSON.parse(o.body).claves || {}); } catch (_) { }
        red.posts.push({ bytes: Buffer.byteLength(o.body), estado: r.status, vuelta: Buffer.byteLength(texto), claves });
      }
      if (red.vieja && !esPost && url.pathname.endsWith("api/almacen")) {
        const j = await r.json(); delete j.tope_mb;
        return { ok: r.ok, status: r.status, json: async () => j };
      }
      return r;
    }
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
      document: { getElementById: id => (id === "store-alerta" ? alerta : null), createElement: nodo, body: cuerpo },
      fetch: pedir, navigator: {}, Blob, Response, URLSearchParams, setTimeout, clearTimeout, console,
      toast: t => avisos.push(t), icono: () => "", deep: x => JSON.parse(JSON.stringify(x)),
      uid: () => Math.random().toString(36).slice(2),
      $: () => ({ dataset: {} }),
    };
    vm.createContext(ctx);
    vm.runInContext(STUBS + "\n" + STORE + "\n" + HISTORIA + "\n" + EDICIONES + "\nthis.E=E;", ctx);
    // E.Store.boot() se traga cualquier fallo y sigue «sin servidor»: si al contexto le falta un global del navegador que
    // el editor empezó a usar, nada se guarda y la prueba falla lejos de la causa. Con el servidor arriba, eso se dice aquí.
    const arrancar = ctx.E.Store.boot;
    ctx.E.Store.boot = async () => {
      const activo = await arrancar();
      if (!activo && !red.caida) throw new Error("E.Store.boot() arrancó sin servidor y el servidor responde: "
        + "¿editor.html usa un global del navegador que este contexto no tiene?");
      return activo;
    };
    ctx.E._ls = ls;
    ctx.E._red = red;
    ctx.E._avisos = avisos;
    // el texto del aviso rojo («store-alerta»), o null si no hay ninguno a la vista
    ctx.E._aviso = () => (alerta && alerta.hijos[0] ? alerta.hijos[0].textContent : null);
    return ctx.E;
  }

  const espera = ms => new Promise(r => setTimeout(r, ms));
  const nombres = E => E.Ediciones.lista().map(e => e.nombre);
  async function servidor(clave = "identidad_editor_ediciones_v1") {
    const j = await (await fetch(new URL("api/almacen", base), { cache: "no-store" })).json();
    return j.claves[clave] || [];
  }
  return { pestana, espera, nombres, servidor };
};
