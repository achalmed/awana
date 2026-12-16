// tests/js/guardado_por_edicion.cjs — «Mis ediciones» se guarda por edición, no la lista entera (2026-12-10).
// El almacén del despacho pasó de 80 MB (las fotos van incrustadas en cada pieza) y, como cada guardado mandaba TODAS
// las ediciones, el servidor rechazó 186 guardados con 413; el aviso decía «revisa que el servidor siga encendido».
// Aquí el servidor del estudio corre con un tope de 1 MB (IDENTIDAD_MAX_JSON_MB=1) y cada pieza pesa 300 kB.
// Uso: node guardado_por_edicion.cjs <editor.html> <base-url>. Imprime en JSON lo que vio; las afirmaciones están en
// tests/test_ediciones_guardado_por_edicion.py.
"use strict";
const [, , html_ruta, base] = process.argv;
const { pestana, espera, nombres, servidor } = require("./editor_en_node.cjs")(html_ruta, base);

const foto = n => "data:image/jpeg;base64," + "A".repeat(n);
// una pieza nueva con una foto incrustada de `peso` bytes: lo que hay en el lienzo al crearla es su primera página
const nueva = (E, nombre, capa, peso) => {
  E.State.st.objects = [{ id: capa, type: "image", src: foto(peso), x: 0 }];
  return E.Ediciones.nueva(nombre);
};
const max = (lista, campo) => Math.max(0, ...lista.map(p => p[campo]));

(async () => {
  const salida = {};

  // 1) El almacén pasa el tope y cada edición igual se guarda: seis piezas de 300 kB (1,8 MB) con un tope de 1 MB.
  const redA = {}, A = pestana(new Map(), Infinity, redA); await A.Store.boot();
  for (let i = 1; i <= 6; i++) { nueva(A, "pieza " + i, "foto" + i, 300000); await espera(500); }
  salida.almacen_bytes = Buffer.byteLength(JSON.stringify(await servidor()));
  salida.creadas = (await servidor()).map(e => e.nombre);
  // …y ahora lo del diputado: acomoda a mano una pieza. Antes viajaban las seis (1,8 MB > 1 MB: 413).
  const tres = A.Ediciones.lista().find(e => e.nombre === "pieza 3").id;
  A.Ediciones.abrir(tres); redA.posts.length = 0;
  A.State.st.objects[0].x = 40; A.Ediciones.persistir(); await espera(700);
  const guardada = (await servidor()).find(e => e.id === tres);
  salida.acomodo_guardado = guardada.paginas[0].objects[0].x;
  salida.acomodo_posts = redA.posts.filter(p => p.bytes > 1000).length;
  salida.acomodo_bytes = max(redA.posts, "bytes");
  salida.acomodo_vuelta = max(redA.posts, "vuelta");
  salida.estados = [...new Set(redA.posts.map(p => p.estado))];
  salida.aviso_tras_acomodar = A._aviso();
  // sin cambios no viaja nada: guardar otra vez la lista tal cual no manda ninguna edición
  redA.posts.length = 0;
  A.Store.set("identidad_editor_ediciones_v1", A.Store.get("identidad_editor_ediciones_v1")); await espera(600);
  salida.sin_cambios_posts = redA.posts.length;

  // 2) Dos personas en la MISMA pieza: cada una añade una capa y ninguna pisa a la otra (la fusión por capa sigue).
  const B = pestana(); await B.Store.boot();
  A.Ediciones.abrir(tres); B.Ediciones.abrir(tres); await espera(400);
  B.State.st.objects.push({ id: "capa-de-b", type: "text", mod: Date.now() }); B.Ediciones.persistir(); await espera(600);
  A.State.st.objects.push({ id: "capa-de-a", type: "text", mod: Date.now() }); A.Ediciones.persistir(); await espera(700);
  const capas = e => e.paginas[0].objects.map(o => o.id).sort();
  salida.capas_servidor = capas((await servidor()).find(e => e.id === tres));
  salida.capas_espejo_a = capas(A.Ediciones.lista().find(e => e.id === tres));   // A recibió la capa de B en la vuelta
  // B crea otra pieza; A guarda la suya y se entera de la de B sin bajarse el almacén
  nueva(B, "de B", "fotoB", 1000); await espera(600);
  redA.posts.length = 0;
  A.Ediciones.renombrar(tres, "pieza 3 (final)"); await espera(600);
  salida.a_ve_la_de_b = nombres(A).includes("de B");
  salida.a_vuelta_bytes = max(redA.posts, "vuelta");
  salida.orden_servidor = (await servidor()).map(e => e.nombre);
  salida.orden_a = nombres(A);
  // A borra una pieza: sale del servidor, y B (que aún la tiene) se entera al guardar y no la resucita
  const seis = A.Ediciones.lista().find(e => e.nombre === "pieza 6").id;
  A.Ediciones.borrar(seis); await espera(600);
  B.Ediciones.renombrar(B.Ediciones.lista().find(e => e.nombre === "de B").id, "de B (2)"); await espera(600);
  salida.tras_borrar_servidor = (await servidor()).some(e => e.id === seis);
  salida.tras_borrar_b = B.Ediciones.lista().some(e => e.id === seis);

  // 3) Una pieza que SOLA pasa el tope: se dice por su nombre y con el tope, y no detiene a las demás.
  const redC = {}, C = pestana(new Map(), Infinity, redC); await C.Store.boot();
  nueva(C, "enorme", "fotoX", 1300000); await espera(600);
  salida.aviso_enorme = C._aviso();
  salida.enorme_posts_413 = redC.posts.filter(p => p.estado === 413).length;   // conoce el tope: ni lo intenta
  nueva(C, "chica", "fotoY", 1000); await espera(600);
  const hay = (await servidor()).map(e => e.nombre);
  salida.chica_guardada = hay.includes("chica");
  salida.enorme_guardada = hay.includes("enorme");
  salida.aviso_sigue = C._aviso();

  // 4) El servidor no responde: el aviso lo dice así (y no habla de topes); cuando vuelve, el aviso se retira solo.
  const redD = {}, D = pestana(new Map(), Infinity, redD); await D.Store.boot();
  redD.caida = true;
  nueva(D, "sin servidor", "fotoZ", 1000); await espera(900);
  salida.aviso_caido = D._aviso();
  redD.caida = false;
  D.Ediciones.renombrar(D.Ediciones.actual.id, "con servidor"); await espera(900);
  salida.aviso_tras_volver = D._aviso();
  salida.tras_volver_guardada = (await servidor()).some(e => e.nombre === "con servidor");

  // 5) Contra un servidor de ANTES de este cambio (ni dice su tope ni entiende `parcial`): manda igual solo lo
  //    cambiado y el servidor conserva lo demás, así que el arreglo vale desde que se publica la página.
  const redV = { vieja: true }, V = pestana(new Map(), Infinity, redV); await V.Store.boot();
  const antes = (await servidor()).length;
  redV.posts.length = 0;
  nueva(V, "con servidor viejo", "fotoV", 1000); await espera(700);
  salida.viejo_bytes = max(redV.posts, "bytes");
  salida.viejo_no_borra = (await servidor()).length === antes + 1;
  salida.viejo_estados = [...new Set(redV.posts.map(p => p.estado))];
  salida.viejo_espejo = nombres(V).length === antes + 1;
  console.log(JSON.stringify(salida));
  process.exit(0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
