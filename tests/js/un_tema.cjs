// tests/js/un_tema.cjs — «un tema, una pieza» (Edison, 2026-12-15): las ediciones del mismo tema se unen en UNA
// edición con una página por variante, sin perder ni repetir nada aunque haya pestañas viejas o dos que unan a la vez.
// Uso: node un_tema.cjs <editor.html> <base-url>. Imprime en JSON lo que vio cada paso; las afirmaciones están en
// tests/test_ediciones_un_tema.py.
"use strict";
const [, , html_ruta, base] = process.argv;
const { pestana, servidor } = require("./editor_en_node.cjs")(html_ruta, base);
const LSK = "identidad_editor_ediciones_v1";
const espera = ms => new Promise(r => setTimeout(r, ms));

// Una edición como las que deja el cargador de piezas del despacho: una página, sus capas con id.
let reloj = 1796856037000;
function edicion(nombre, capas, extra = {}) {
  const t = reloj += 1000;
  return { id: "e" + t, nombre, fecha: t, mod: t, favorito: false, archivado: false, pag: 0,
    paginas: [{ doc: { w: 1080, h: 1350 }, pal: "p", objects: capas.map(id => ({ id, type: "text", text: id, mod: t })) }],
    ...extra };
}
const resumen = e => e && { id: e.id, nombre: e.nombre, tema: e.tema, unidas: e.unidas || [],
  paginas: e.paginas.map(p => ({ nombre: p.nombre, origen: p.origen || null, capas: p.objects.map(o => o.id) })) };
const porNombre = (lista, n) => lista.find(e => e.nombre === n);

(async () => {
  const salida = {};
  const carga = [
    edicion("Batalla de Ayacucho · 202 años · publicación 4:5 · 09/12/2026", ["fondo", "titulo"]),
    edicion("Batalla de Ayacucho · 202 años · alternativa B · papel · 09/12/2026", ["fondo", "retrato"]),  // «fondo» repetido
    edicion("Batalla de Ayacucho · 202 años · alternativa W · paso de vencedores · 09/12/2026", ["w1"], { favorito: true }),
    edicion("Saludo · 82 años de Quispillaccta · cifra · 29/11/2026", ["q1"]),
    edicion("Saludo · 82 años de Quispillaccta · 29/11/2026", ["q2"]),                // sin variante: se une igual
    edicion("Nota · agua para Vinchos · 20/11/2026", ["n1"]),                          // dos versiones sin variante: sí
    edicion("Nota · agua para Vinchos · 21/11/2026 (mejorado)", ["n2"]),
    edicion("El Dato · 1,000 · 13/11/2026", ["d1"]),                                    // copias de plantilla: NO
    edicion("El Dato · 1,000 · 14/11/2026", ["d2"]),
    edicion("Saludo · 82 años de Quispillaccta · archivada · 29/11/2026", ["qa"], { archivado: true }),
  ];
  const W = carga[2].id;

  // El guion carga las piezas sueltas (como hasta hoy) y una pestaña vieja tiene abierta la «W».
  const vieja = pestana(); await vieja.Store.boot();
  vieja.Store.set(LSK, JSON.stringify(carga)); await espera(700);
  vieja.Ediciones.abrir(W);

  // Se abre el editor con la regla: todo el mismo tema pasa a ser una pieza.
  const B = pestana(); await B.Store.boot();
  salida.movidas = B.Ediciones.agruparPorTema(); await espera(700);
  let srv = await servidor();
  salida.nombres = srv.map(e => e.nombre).sort();
  salida.batalla = resumen(porNombre(srv, "Batalla de Ayacucho · 202 años"));
  salida.batalla_favorita = !!porNombre(srv, "Batalla de Ayacucho · 202 años").favorito;
  salida.quispillaccta = resumen(porNombre(srv, "Saludo · 82 años de Quispillaccta"));
  salida.nota = resumen(porNombre(srv, "Nota · agua para Vinchos"));
  salida.aviso = B._avisos.slice(-1)[0];
  salida.resolver_w = B.Ediciones.resolver(W);
  salida.otra_vez = Object.keys(B.Ediciones.agruparPorTema()).length;   // ya está unido: nada que hacer

  // La pestaña vieja sigue en la «W» (la que se unió) y guarda un cambio: la resucita en el servidor…
  vieja.State.st.objects = [{ id: "w1", type: "text", text: "w1", mod: Date.now() }, { id: "w2", type: "text", mod: Date.now() }];
  vieja.Ediciones.persistir(); await espera(700);
  srv = await servidor();
  salida.resucitada = srv.some(e => e.id === W);
  // …y la próxima unión REEMPLAZA sus páginas en la pieza en vez de repetirlas.
  const C = pestana(); await C.Store.boot();
  C.Ediciones.agruparPorTema(); await espera(700);
  srv = await servidor();
  salida.batalla_tras_vieja = resumen(porNombre(srv, "Batalla de Ayacucho · 202 años"));
  salida.w_suelta = srv.some(e => e.id === W);

  // «Separar»: la página 2 sale a una pieza propia que la regla ya no vuelve a unir.
  const pieza = porNombre(srv, "Batalla de Ayacucho · 202 años").id;
  const G = pestana(); await G.Store.boot(); G.Ediciones.abrir(pieza, 0);   // otra pestaña, en la página 1
  C.Ediciones.abrir(pieza, 1);
  const sep = C.Ediciones.separarPagina(); await espera(700);
  C.Ediciones.agruparPorTema(); await espera(700);
  G.Ediciones.persistir(); await espera(700);       // guarda con la página separada aún en su copia: no vuelve
  srv = await servidor();
  salida.separada = resumen(srv.find(e => e.id === sep.id));
  salida.batalla_tras_separar = resumen(porNombre(srv, "Batalla de Ayacucho · 202 años"));

  // Dos pestañas que abren a la vez sobre las mismas piezas sueltas unen lo MISMO: ni páginas ni capas repetidas.
  const huanta = [1, 2, 3].map(i => edicion("Saludo · 121 años de Huanta · versión " + i + " · 23/11/2026", ["h" + i, "fondo"]));
  const P = pestana(); await P.Store.boot();
  P.Store.set(LSK, JSON.stringify([...P.Ediciones.lista(), ...huanta])); await espera(700);
  const D1 = pestana(), D2 = pestana(); await D1.Store.boot(); await D2.Store.boot();
  D1.Ediciones.agruparPorTema(); D2.Ediciones.agruparPorTema(); await espera(1200);
  srv = await servidor();
  salida.huanta = resumen(porNombre(srv, "Saludo · 121 años de Huanta"));
  salida.huanta_sueltas = srv.filter(e => /Huanta · versión/.test(e.nombre)).length;

  // Una edición nueva que llega con el nombre de un tema que ya tiene su pieza (un guion de mañana) se une a ella.
  const nueva = edicion("Saludo · 121 años de Huanta · versión 4 · 24/11/2026", ["h4"]);
  P.Store.set(LSK, JSON.stringify([...P.Ediciones.lista(), nueva])); await espera(700);
  const F = pestana(); await F.Store.boot(); F.Ediciones.agruparPorTema(); await espera(700);
  srv = await servidor();
  salida.huanta_con_nueva = resumen(porNombre(srv, "Saludo · 121 años de Huanta"));

  console.log(JSON.stringify(salida));
  process.exit(0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
