// tests/js/pieza_geometria.cjs — las cuentas de PiezaGeo (el bloque <script id="pieza-geometria"> de paginas/editor.html).
// Uso: node pieza_geometria.cjs <editor.html>. Lo lanza tests/test_pieza_geometria.py; sale con 1 si algo falla.
"use strict";
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const html = fs.readFileSync(process.argv[2], "utf8");
const bloque = html.match(/<script id="pieza-geometria">([\s\S]*?)<\/script>/);
assert(bloque, "editor.html no tiene el bloque pieza-geometria");
const ctx = vm.createContext({ window: {} });                // sin document: si tocara el DOM, fallaría al cargar
vm.runInContext(bloque[1], ctx);
const G = ctx.window.PiezaGeo;
let n = 0, fallos = 0;
const prueba = (nombre, fn) => { n++; try { fn(); console.log("ok   " + nombre); }
  catch (e) { fallos++; console.log("FALLA " + nombre); console.error("  " + e.message); } };
const igual = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);
const casi = (a, b, t = 1e-6) => assert(Math.abs(a - b) <= t, `esperado ${b}, obtenido ${a}`);

/* ---- degradados ---- */
prueba("dos colores: el mismo CSS de siempre, letra por letra", () => {
  assert.strictEqual(G.cssDegradado({ type: "gradient", c1: "#A6122E", c2: "#6E0F22", angle: 180 }), "linear-gradient(180deg, #A6122E, #6E0F22)");
  assert.strictEqual(G.cssDegradado({ type: "gradient", c1: "#0E0908", c2: "rgba(14,9,8,0)", angle: 180 }), "linear-gradient(180deg, #0E0908, rgba(14,9,8,0))");
});
prueba("dos paradas en 0 y 1 se guardan sin lista", () => {
  igual(G.conParadas({ type: "gradient", angle: 90, stops: [1] }, [{ off: 0, color: "#111111" }, { off: 1, color: "#222222" }]),
    { type: "gradient", angle: 90, c1: "#111111", c2: "#222222" });
});
prueba("tres paradas: en orden, con c1 y c2 en los extremos", () => {
  const f = G.conParadas({ type: "gradient" }, [{ off: 1, color: "#333333" }, { off: 0, color: "#111111" }, { off: .46, color: "#222222" }]);
  igual(f.stops.map(s => s.off), [0, .46, 1]); assert.strictEqual(f.c1, "#111111"); assert.strictEqual(f.c2, "#333333");
});
prueba("quien solo sabe de c1 y c2 cambia los extremos", () => {
  const f = { c1: "#AAAAAA", c2: "#BBBBBB", stops: [{ off: 0, color: "#111111" }, { off: .5, color: "#222222" }, { off: 1, color: "#333333" }] };
  igual(G.paradas(f).map(s => s.color), ["#AAAAAA", "#222222", "#BBBBBB"]);
});
prueba("tono y opacidad a la vez: el CSS lleva pasos intermedios sin premultiplicar", () => {
  const css = G.cssDegradado({ c1: "#FF0000", c2: "rgba(0,0,255,0)", angle: 90 });
  assert(css.includes("rgba(128,0,128,0.5) 50%"), css);
});
prueba("CSS, canvas y SVG llevan las mismas paradas sobre la misma línea", () => {
  const p = { c1: "#111111", c2: "#333333", angle: 37, stops: [{ off: 0, color: "#111111" }, { off: .3, color: "#222222" }, { off: 1, color: "#333333" }] };
  const vistas = []; let linea;
  G.canvasDegradado({ createLinearGradient: (...a) => { linea = a; return { addColorStop: (o, c) => vistas.push([o, c]) }; } }, p, 520, 200);
  const svg = G.svgDegradado("g", p, 520, 200);
  igual(vistas, [[0, "#111111"], [.3, "#222222"], [1, "#333333"]]);
  igual([...svg.matchAll(/offset="([^"]+)" stop-color="([^"]+)"/g)].map(m => [+m[1], m[2]]), vistas);
  ["x1", "y1", "x2", "y2"].forEach((k, i) => casi(+svg.match(new RegExp(k + '="([^"]+)"'))[1], linea[i], .001));
  assert(G.cssDegradado(p).includes("#222222 30%"));
});

/* ---- encaje ---- */
const ANTES = (o, nw, nh) => { const c = Math.max(o.w / nw, o.h / nh) * o.scale * G.cubreGiro(o), dw = nw * c, dh = nh * c;
  return { dx: (o.w - dw) / 2 + o.ox / 100 * o.w, dy: (o.h - dh) / 2 + o.oy / 100 * o.h, dw, dh }; };
prueba("sin encaje ni anclaje, la foto va donde iba", () => {
  for (const [o, nw, nh] of [[{ w: 1080, h: 1350, scale: 1, ox: 0, oy: 0 }, 3000, 2000], [{ w: 520, h: 390, scale: 1.4, ox: 12, oy: -8, giro: 25 }, 1200, 1600]]) {
    const a = ANTES(o, nw, nh), b = G.encaje(o, nw, nh); for (const k in a) casi(b[k], a[k], 1e-9); }
  assert.strictEqual(G.cssFoto({ ox: 1, oy: 2, scale: 1.5 }), "object-fit:cover;transform:translate(1%,2%) scale(1.5);");
});
prueba("cubrir no deja huecos, contener se ve entera, estirar llena", () => {
  const o = { w: 400, h: 300, scale: 1, ox: 0, oy: 0 };
  for (const ancla of Object.keys(G.ANCLAS)) {
    let e = G.encaje({ ...o, ancla }, 500, 900); assert(e.dx <= 1e-9 && e.dy <= 1e-9 && e.dx + e.dw >= 400 - 1e-9 && e.dy + e.dh >= 300 - 1e-9, ancla);
    e = G.encaje({ ...o, ancla, fit: "contener" }, 500, 900); assert(e.dx >= -1e-9 && e.dy >= -1e-9 && e.dx + e.dw <= 400 + 1e-9 && e.dy + e.dh <= 300 + 1e-9, ancla);
    e = G.encaje({ ...o, ancla, fit: "estirar" }, 500, 900); casi(e.dw, 400); casi(e.dh, 300); }
});
prueba("el anclaje pega la foto a su borde, también con zoom", () => {
  const o = { w: 400, h: 300, scale: 1.5, ox: 0, oy: 0 };
  let e = G.encaje({ ...o, ancla: "arriba-izq" }, 900, 500); casi(e.dx, 0); casi(e.dy, 0);
  e = G.encaje({ ...o, ancla: "abajo-der" }, 900, 500); casi(e.dx + e.dw, 400); casi(e.dy + e.dh, 300);
});
prueba("un valor desconocido cae en lo de siempre", () => {
  assert.strictEqual(G.fitDe({ fit: "constructor" }), "cubrir"); assert.strictEqual(G.anclaDe({ ancla: "x" }), "centro");
});

/* ---- viñeta y letra ---- */
prueba("la viñeta: nada sin intensidad; transparente al centro y plena al borde", () => {
  assert.strictEqual(G.vineta({ filters: { br: 100 } }), null); assert.strictEqual(G.vineta({ filters: { vineta: { i: 0 } } }), null);
  const v = G.vineta({ filters: { vineta: { i: 60, r: 70, cx: 50, cy: 50, color: "#102030" } } });
  assert.strictEqual(v.paradas[0].color, "rgba(16,32,48,0)"); assert.strictEqual(v.paradas.at(-1).color, "rgba(16,32,48,0.6)");
});
prueba("letra al ancho: el mayor cuerpo que cabe, aunque el espaciado no crezca", () => {
  const medir = t => t * 5 + 40, s = G.ajustarAlAncho(medir, { w: 540, min: 8, max: 999 });
  assert(medir(s) <= 540 && s > 99.8, String(s));
  assert.strictEqual(G.ajustarAlAncho(medir, { w: 10, min: 8, max: 99 }), 8); assert.strictEqual(G.ajustarAlAncho(medir, { w: 9999, min: 8, max: 99 }), 99);
});

/* ---- ediciones desde un archivo ---- */
const pag = { doc: { w: 1080, h: 1080, bg: { type: "solid", c1: "#FFFFFF" } }, objects: [{ id: "a", type: "text", text: 'Dijo "no" <b>', x: 1, y: 2, w: 3, h: 4 }] };
prueba("reconoce la edición, la lista, la suelta, la plantilla y el respaldo", () => {
  for (const [j, k] of [[{ tipo: "identidad-edicion", edicion: { nombre: "A", paginas: [pag, pag] } }, 1], [{ ediciones: [{ nombre: "A", paginas: [pag] }, { nombre: "B", paginas: [pag] }] }, 2],
    [{ nombre: "A", paginas: [pag] }, 1], [{ name: "P", ...pag }, 1], [{ tipo: "identidad-respaldo", plantillas: [{ name: "P", ...pag }] }, 1]]) assert.strictEqual(G.edicionesDe(j, "x").length, k);
  assert.strictEqual(G.edicionesDe({ name: "P", ...pag })[0].nombre, "P");
});
prueba("lo que no es una edición no entra", () => {
  for (const j of [null, 3, {}, [], { paginas: [] }, { paginas: [{ doc: { w: "x" }, objects: [] }] }, { doc: { w: 99999999, h: 5 }, objects: [] }]) assert.strictEqual(G.edicionesDe(j).length, 0);
});
prueba("el texto escrito entra igual; un atributo no puede cerrarse", () => {
  const m = { ...pag, objects: [...pag.objects, { type: "image", src: "javascript:alert(1)", mask: '"><img src=x onerror=alert(1)>' }, { type: "script" }] };
  const o = G.edicionesDe(m)[0].paginas[0].objects;
  assert.strictEqual(o.length, 2); assert.strictEqual(o[0].text, 'Dijo "no" <b>'); assert.strictEqual(o[1].src, null); assert(!/["<>]/.test(o[1].mask));
});
console.log(fallos ? `${fallos} de ${n} fallan` : `${n} pruebas, todo en orden`);
process.exit(fallos ? 1 : 0);
