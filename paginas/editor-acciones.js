/* ============================================================
   editor-acciones.js — E.Acciones: un solo registro de acciones y tres maneras de llegar a ellas
   ------------------------------------------------------------
   Se carga después de editor.html y de editor-avanzado.js. Cada acción se declara una vez
   ({id, grupo, titulo, atajo, icono, cuando, hacer}) y la usan:

     Menú contextual   clic derecho sobre el lienzo o «Más» de la barra flotante: lo que procede
                       con lo seleccionado (o con la página, si no hay nada), con su atajo a la vista
     Barra flotante    sobre la selección: duplicar, bloquear, eliminar y «Más» (como en Canva)
     Buscador          Ctrl+K o «/»: toda acción, panel y plantilla por su nombre, sin tildes
     Buscar y reemplazar  Ctrl+F: el texto de todas las páginas de la pieza, página por página
     Comentarios       Ctrl+Alt+M: un hilo anclado a un elemento o a un punto, con respuestas (panel «Comentarios»)
     Versiones         fotos fijas de la pieza, solas o con nombre, que se ven y se restauran (api/version de ruray)

   No pinta en el lienzo ni añade tipos de objeto: solo llama a lo que ya existe (E.State,
   E.History, E.Avz, E.Ediciones…), así que el contrato lienzo = PNG = SVG editable no cambia.
   ============================================================ */
(function(){
"use strict";
if(typeof E==="undefined"||!E.State)return;
if(new URLSearchParams(location.search).get("prueba"))return;   // modo prueba sin interfaz

const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ic=(n,c)=>(window.icono&&window.icono(n,c||""))||"";
const sinTildes=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const avisar=m=>{ if(typeof toast==="function")toast(m); };
const st=()=>E.State.st;
const sel=()=>E.State.selObjs();
const haySel=()=>sel().length>0;
const libres=()=>sel().filter(o=>!o.locked);
const esMac=/Mac|iPhone|iPad/.test(navigator.platform||"");
const tecla=t=>esMac?t.replace(/Ctrl\+/g,"⌘").replace(/Alt\+/g,"⌥").replace(/Mayús\+/g,"⇧"):t;

/* ---------------------------------------------------------- operaciones (las que aún no existían) */
function marco(objs){
  const x=Math.min(...objs.map(o=>o.x)), y=Math.min(...objs.map(o=>o.y));
  return {x,y,w:Math.max(...objs.map(o=>o.x+o.w))-x,h:Math.max(...objs.map(o=>o.y+(o.h||0)))-y};
}
function alinearPagina(k){
  const objs=libres(); if(!objs.length)return;
  const d=st().doc, b=marco(objs);
  const dx=k==="izq"?-b.x:k==="centro"?Math.round((d.w-b.w)/2)-b.x:k==="der"?d.w-b.w-b.x:0;
  const dy=k==="arriba"?-b.y:k==="medio"?Math.round((d.h-b.h)/2)-b.y:k==="abajo"?d.h-b.h-b.y:0;
  objs.forEach(o=>{ o.x+=dx; o.y+=dy; });
  E.Render.all(); E.History.snap("Alinear a la página"); E.Props.refresh();
}
function ordenar(delta,extremo){
  if(E.Avz&&E.Avz.ordenar)return E.Avz.ordenar(delta,extremo);
}
function agrupar(){ const g=uid(); libres().forEach(o=>o.groupId=g); E.Render.overlay(); E.History.snap("Agrupar"); avisar("Agrupado"); }
function desagrupar(){ sel().forEach(o=>delete o.groupId); E.Render.overlay(); E.History.snap("Desagrupar"); avisar("Desagrupado"); }
function bloquear(){
  const s=sel(); if(!s.length)return; const v=!s[0].locked;
  s.forEach(o=>o.locked=v); E.Render.all(); E.State.setSel(s.map(o=>o.id)); E.History.snap(v?"Bloquear":"Desbloquear");
  avisar(v?"Bloqueado: no se mueve por error (Ctrl+Mayús+L lo suelta)":"Desbloqueado");
}
function ocultar(){
  const s=sel(); if(!s.length)return;
  s.forEach(o=>o.hidden=true); E.State.setSel([]); E.Render.all(); E.History.snap("Ocultar");
  avisar(s.length>1?s.length+" elementos ocultos: se ven de nuevo desde «Capas»":"Elemento oculto: se ve de nuevo desde «Capas»");
}
function mostrarTodo(){
  const ocultos=st().objects.filter(o=>o.hidden); if(!ocultos.length)return;
  ocultos.forEach(o=>o.hidden=false); E.Render.all(); E.State.setSel(ocultos.map(o=>o.id)); E.History.snap("Mostrar todo");
}
function eliminar(){ const ids=libres().map(o=>o.id); if(!ids.length)return; E.State.remove(ids); E.History.snap("Eliminar"); }
function copiar(){ st().clipboard=deep(sel()); avisar("Copiado"); }
function pegar(){
  /* lo mismo que Ctrl+V del editor: copias con grupos propios, desplazadas */
  const c=st().clipboard; if(!c||!c.length)return;
  const grupos={}, cs=c.map(o=>{ const n={...deep(o),id:uid(),x:o.x+30,y:o.y+30};
    if(o.groupId)n.groupId=grupos[o.groupId]||(grupos[o.groupId]=uid()); return n; });
  cs.forEach(o=>st().objects.push(o)); E.Render.all(); E.State.setSel(cs.map(o=>o.id)); E.History.snap("Pegar");
}
function cortar(){ copiar(); eliminar(); }
function centrarEnPagina(){ alinearPagina("centro"); alinearPagina("medio"); }
function llenarPagina(){
  const s=libres(); if(s.length!==1)return; const o=s[0], d=st().doc;
  o.x=0; o.y=0; o.w=d.w; o.h=d.h; o.rot=0; E.Render.all(); E.History.snap("Llenar la página"); E.Props.refresh();
}
function seleccionarTodo(){ E.State.setSel(st().objects.filter(o=>!o.locked&&!o.hidden).map(o=>o.id)); }
function cuadricula(){ const b=$("#btn-grid"); if(b)b.click(); }
function reemplazarFoto(){ const o=sel()[0]; if(!o)return;
  if(E.Avz&&E.Avz.elegirFoto)return E.Avz.elegirFoto((du,n,cr,src)=>{ o.src=src||du; E.Render.all(); E.History.snap("Reemplazar foto"); },"Reemplazar la foto");
  E.Panels.pickImage(src=>{ o.src=src; E.Render.all(); E.History.snap("Reemplazar foto"); }); }
function recortar(){ const o=sel()[0]; if(o&&o.src&&E.Avz&&E.Avz.recorte)E.Avz.recorte.empezar(o); }
function panel(k){ E.Panels.ir(k); }

/* Voltear (Mayús+H, Mayús+V): un elemento se espeja sobre su centro; varios, en conjunto (cada uno cambia de lado
   dentro de la caja de la selección). Espejar en la página invierte también el giro. Un texto no se voltea (se
   leería al revés): dentro de un conjunto solo cambia de lado. */
function voltear(eje){
  const objs=libres(); if(!objs.length)return;
  const b=marco(objs), varios=objs.length>1, h=eje==="h";
  objs.forEach(o=>{
    if(varios){ if(h)o.x=Math.round(2*b.x+b.w-o.x-o.w); else o.y=Math.round(2*b.y+b.h-o.y-(o.h||0)); }
    if(o.type!=="text"){ const k=h?"flipX":"flipY"; if(o[k])delete o[k]; else o[k]=true; }
    if(o.rot)o.rot=-o.rot||0;
  });
  E.Render.all(); E.State.setSel(objs.map(o=>o.id)); E.History.snap(h?"Voltear en horizontal":"Voltear en vertical"); E.Props.refresh();
}
const volteable=()=>libres().length>1||libres().some(o=>o.type!=="text");

/* Listas (2026-12-18): viñetas o números al comienzo de cada renglón, en el mismo texto. Así lo pintan igual el
   lienzo, el PNG y el SVG sin tocar ningún pintor. El espacio que sigue a la marca es duro (no se parte el renglón
   justo después de la viñeta). Intro dentro de una lista sigue la lista; Intro en un renglón vacío la termina. */
const MARCA_LISTA=/^(?:•|\d{1,3}[.)])[ \u00a0]/;
const NB="\u00a0";
function tipoLista(lineas){
  const llenas=lineas.filter(l=>l.trim());
  if(!llenas.length)return null;
  if(llenas.every(l=>/^•[ \u00a0]/.test(l)))return "vinetas";
  if(llenas.every(l=>/^\d{1,3}[.)][ \u00a0]/.test(l)))return "numeros";
  return null;
}
/* Cambia el texto renglón por renglón conservando el formato de cada letra (tramos): lo insertado toma el de la
   letra que le sigue. `fn(lineas)` devuelve, por renglón, {quitar: n letras del comienzo, poner: texto}. */
function cambiarRenglones(segs,fn){
  const texto=segs.map(x=>x.t).join(""), fmt=[];
  segs.forEach(x=>{ const {t,...f}=x; for(let i=0;i<t.length;i++)fmt.push(f); });
  const lineas=texto.split("\n"), cambios=fn(lineas);
  let out="", fo=[], p=0;
  lineas.forEach((l,i)=>{ const c=cambios[i]||{quitar:0,poner:""}, f0=fmt[p+c.quitar]||fmt[p]||{};
    for(const ch of c.poner){ out+=ch; fo.push(f0); }
    for(let k=c.quitar;k<l.length;k++){ out+=l[k]; fo.push(fmt[p+k]||{}); }
    p+=l.length;
    if(i<lineas.length-1){ out+="\n"; fo.push(fmt[p]||{}); p+=1; } });
  const nuevos=[]; for(let i=0;i<out.length;i++){ const u=nuevos[nuevos.length-1];
    if(u&&u.f===fo[i])u.t+=out[i]; else nuevos.push({t:out[i],f:fo[i]}); }
  return nuevos.map(x=>({...x.f,t:x.t}));
}
function alternarLista(segs,tipo){
  return cambiarRenglones(segs,lineas=>{
    const actual=tipoLista(lineas), quitar=actual===tipo; let n=0;
    return lineas.map(l=>{ const m=l.match(MARCA_LISTA), q=m?m[0].length:0;
      if(quitar||!l.trim())return {quitar:q,poner:""};
      n++; return {quitar:q,poner:tipo==="vinetas"?"•"+NB:n+"."+NB}; });
  });
}
/* Numera de nuevo cada tramo seguido de renglones numerados (tras un renglón que no es de la lista, vuelve a 1). */
function renumerar(segs){
  return cambiarRenglones(segs,lineas=>{ let n=0;
    return lineas.map(l=>{ const m=l.match(/^\d{1,3}([.)])[ \u00a0]/);
      if(!m){ if(l.trim()&&!/^•[ \u00a0]/.test(l))n=0; return null; }
      n++; return {quitar:m[0].length,poner:n+m[1]+NB}; }); });
}
function lista(tipo){
  const o=sel()[0]; if(!o||o.type!=="text"||o.locked)return;
  /* con el texto abierto en el editor en el lugar, la barra de formato lo hace sobre lo que se escribe */
  if(typeof TEXTO_EN_EDICION!=="undefined"&&TEXTO_EN_EDICION===o.id&&E.TextoLista)return E.TextoLista(tipo);
  const segs=(Rico.de(o)||[{t:o.text}]).map(x=>({...x}));
  Rico.guardar(o,alternarLista(segs,tipo));
  E.Render.all(); E.History.snap(tipo==="vinetas"?"Lista con viñetas":"Lista numerada"); E.Props.refresh&&E.Props.refresh();
}
const esLista=tipo=>()=>{ const o=sel()[0]; return !!o&&o.type==="text"&&tipoLista(String(o.text||"").split("\n"))===tipo; };

/* ---------------------------------------------------------- el registro */
const un=()=>sel().length===1;
const tipo=t=>()=>un()&&sel()[0].type===t;
const ACCIONES=[
  /* edición */
  {id:"copiar",grupo:"Edición",titulo:"Copiar",atajo:"Ctrl+C",icono:"copiar",cuando:haySel,hacer:copiar},
  {id:"cortar",grupo:"Edición",titulo:"Cortar",atajo:"Ctrl+X",icono:"cortar",cuando:()=>libres().length>0,hacer:cortar},
  {id:"pegar",grupo:"Edición",titulo:"Pegar",atajo:"Ctrl+V",icono:"subir",cuando:()=>!!(st().clipboard&&st().clipboard.length),hacer:pegar},
  {id:"duplicar",grupo:"Edición",titulo:"Duplicar",atajo:"Ctrl+D",icono:"copiar",cuando:haySel,hacer:()=>E.Keys.duplicate()},
  {id:"eliminar",grupo:"Edición",titulo:"Eliminar",atajo:"Supr",icono:"papelera",cuando:()=>libres().length>0,hacer:eliminar},
  {id:"copiar-estilo",grupo:"Estilo",titulo:"Copiar estilo",atajo:"Ctrl+Alt+C",icono:"pincel",cuando:un,hacer:()=>E.Avz.copiarEstilo()},
  {id:"pegar-estilo",grupo:"Estilo",titulo:"Pegar estilo",atajo:"Ctrl+Alt+V",icono:"pincel",cuando:()=>haySel()&&!!(E.Avz&&E.Avz.hayEstilo&&E.Avz.hayEstilo()),hacer:()=>E.Avz.pegarEstilo()},
  /* orden */
  {id:"al-frente",grupo:"Orden",titulo:"Traer al frente",atajo:"Ctrl+Mayús+]",icono:"flecha-arriba",cuando:haySel,hacer:()=>ordenar(1,true)},
  {id:"adelante",grupo:"Orden",titulo:"Traer adelante",atajo:"Ctrl+]",icono:"flecha-arriba",cuando:haySel,hacer:()=>ordenar(1,false)},
  {id:"atras",grupo:"Orden",titulo:"Enviar atrás",atajo:"Ctrl+[",icono:"flecha-abajo",cuando:haySel,hacer:()=>ordenar(-1,false)},
  {id:"al-fondo",grupo:"Orden",titulo:"Enviar al fondo",atajo:"Ctrl+Mayús+[",icono:"flecha-abajo",cuando:haySel,hacer:()=>ordenar(-1,true)},
  /* voltear */
  {id:"voltear-h",grupo:"Voltear",titulo:"Voltear en horizontal",corto:"Horizontal",atajo:"Mayús+H",cuando:volteable,hacer:()=>voltear("h")},
  {id:"voltear-v",grupo:"Voltear",titulo:"Voltear en vertical",corto:"Vertical",atajo:"Mayús+V",cuando:volteable,hacer:()=>voltear("v")},
  /* alinear a la página (en el menú, una rejilla de seis) */
  {id:"pag-izq",grupo:"Alinear a la página",titulo:"Alinear a la izquierda de la página",corto:"Izquierda",cuando:()=>libres().length>0,hacer:()=>alinearPagina("izq")},
  {id:"pag-centro",grupo:"Alinear a la página",titulo:"Centrar en horizontal en la página",corto:"Centro",cuando:()=>libres().length>0,hacer:()=>alinearPagina("centro")},
  {id:"pag-der",grupo:"Alinear a la página",titulo:"Alinear a la derecha de la página",corto:"Derecha",cuando:()=>libres().length>0,hacer:()=>alinearPagina("der")},
  {id:"pag-arriba",grupo:"Alinear a la página",titulo:"Alinear arriba de la página",corto:"Arriba",cuando:()=>libres().length>0,hacer:()=>alinearPagina("arriba")},
  {id:"pag-medio",grupo:"Alinear a la página",titulo:"Centrar en vertical en la página",corto:"Medio",cuando:()=>libres().length>0,hacer:()=>alinearPagina("medio")},
  {id:"pag-abajo",grupo:"Alinear a la página",titulo:"Alinear abajo de la página",corto:"Abajo",cuando:()=>libres().length>0,hacer:()=>alinearPagina("abajo")},
  {id:"centrar",grupo:"Alinear a la página",titulo:"Centrar en la página",cuando:()=>libres().length>0,hacer:centrarEnPagina,soloBuscador:true},
  {id:"llenar",grupo:"Alinear a la página",titulo:"Llenar la página (fondo)",cuando:()=>un()&&!sel()[0].locked&&sel()[0].type!=="text",hacer:llenarPagina},
  /* conjunto */
  {id:"agrupar",grupo:"Conjunto",titulo:"Agrupar",atajo:"Ctrl+G",icono:"capas",cuando:()=>libres().length>1&&new Set(libres().map(o=>o.groupId||o.id)).size>1,hacer:agrupar},
  {id:"desagrupar",grupo:"Conjunto",titulo:"Desagrupar",atajo:"Ctrl+Mayús+G",icono:"capas",cuando:()=>sel().some(o=>o.groupId),hacer:desagrupar},
  {id:"bloquear",grupo:"Conjunto",titulo:()=>sel()[0]&&sel()[0].locked?"Desbloquear":"Bloquear",atajo:"Ctrl+Mayús+L",icono:()=>sel()[0]&&sel()[0].locked?"candado-abierto":"candado",cuando:haySel,hacer:bloquear},
  {id:"ocultar",grupo:"Conjunto",titulo:"Ocultar",icono:"ojo-cerrado",cuando:()=>libres().length>0,hacer:ocultar},
  /* foto */
  {id:"recortar",grupo:"Foto",titulo:"Recortar dentro del marco",atajo:"Doble clic",icono:"recorte",cuando:()=>tipo("image")()&&!!sel()[0].src,hacer:recortar},
  {id:"reemplazar-foto",grupo:"Foto",titulo:"Reemplazar la foto",icono:"imagen",cuando:tipo("image"),hacer:reemplazarFoto},
  {id:"quitar-fondo",grupo:"Foto",titulo:()=>sel()[0]&&sel()[0].sinFondo?"Retocar el recorte del fondo":"Quitar el fondo",icono:"fondo",
    cuando:()=>tipo("image")()&&!!sel()[0].src&&!sel()[0].locked&&!!(E.Avz&&E.Avz.fondo),hacer:()=>E.Avz.fondo.abrir(sel()[0])},
  {id:"restaurar-fondo",grupo:"Foto",titulo:"Restaurar el fondo de la foto",icono:"imagen",
    cuando:()=>tipo("image")()&&!!sel()[0].sinFondo&&!sel()[0].locked,hacer:()=>E.Avz.fondo.restaurar(sel()[0])},
  {id:"revelar",grupo:"Foto",titulo:"Revelar en Medios (brillo, color, recorte…)",icono:"ajustes",cuando:()=>tipo("image")()&&!!sel()[0].src&&typeof E.revelarEnMedios==="function",hacer:()=>E.revelarEnMedios(sel()[0])},
  /* texto */
  {id:"editar-texto",grupo:"Texto",titulo:"Editar el texto",atajo:"Doble clic",icono:"texto",cuando:()=>tipo("text")()&&!sel()[0].locked,hacer:()=>{ const o=sel()[0];
    const el=document.querySelector(`.obj[data-id="${o.id}"]`); if(el)el.dispatchEvent(new MouseEvent("dblclick",{bubbles:true,clientX:el.getBoundingClientRect().left+4,clientY:el.getBoundingClientRect().top+4})); }},
  {id:"lista-vinetas",grupo:"Texto",titulo:()=>esLista("vinetas")()?"Quitar las viñetas":"Lista con viñetas",atajo:"Ctrl+Mayús+8",icono:"texto",cuando:()=>tipo("text")()&&!sel()[0].locked,hacer:()=>lista("vinetas")},
  {id:"lista-numeros",grupo:"Texto",titulo:()=>esLista("numeros")()?"Quitar la numeración":"Lista numerada",atajo:"Ctrl+Mayús+7",icono:"texto",cuando:()=>tipo("text")()&&!sel()[0].locked,hacer:()=>lista("numeros")},
  /* página (sin selección) */
  {id:"seleccionar-todo",grupo:"Página",titulo:"Seleccionar todo",atajo:"Ctrl+A",icono:"seleccion",cuando:()=>st().objects.some(o=>!o.locked&&!o.hidden),hacer:seleccionarTodo},
  {id:"mostrar-todo",grupo:"Página",titulo:"Mostrar los elementos ocultos",icono:"ojo",cuando:()=>st().objects.some(o=>o.hidden),hacer:mostrarTodo},
  {id:"nueva-pagina",grupo:"Página",titulo:"Nueva página en blanco",icono:"mas",cuando:()=>!!E.Ediciones,hacer:()=>E.Ediciones.nuevaPagina(false)},
  {id:"ver-paginas",grupo:"Página",titulo:"Ver todas las páginas",icono:"cuadricula",cuando:()=>!!(E.Ediciones&&E.Ediciones.actual&&E.Avz&&E.Avz.vistaPaginas),hacer:()=>E.Avz.vistaPaginas.abrir()},
  {id:"duplicar-pagina",grupo:"Página",titulo:"Duplicar esta página (variante)",icono:"copiar",cuando:()=>!!E.Ediciones,hacer:()=>E.Ediciones.nuevaPagina(true)},
  {id:"cuadricula",grupo:"Página",titulo:()=>st().grid.on?"Ocultar la cuadrícula":"Mostrar la cuadrícula",icono:"cuadricula",cuando:()=>!!$("#btn-grid"),hacer:cuadricula},
  {id:"ajustar",grupo:"Página",titulo:"Ajustar a la ventana",atajo:"Ctrl+0",icono:"ajustar",cuando:()=>true,hacer:()=>E.View.fit()},
  {id:"buscar-reemplazar",grupo:"Página",titulo:"Buscar y reemplazar texto",atajo:"Ctrl+F",icono:"buscar",cuando:()=>true,hacer:()=>BuscarReemplazar.abrir()},
  /* pieza (solo en el buscador) */
  {id:"deshacer",grupo:"Pieza",titulo:"Deshacer",atajo:"Ctrl+Z",icono:"deshacer",cuando:()=>true,hacer:()=>E.History.undo(),soloBuscador:true},
  {id:"rehacer",grupo:"Pieza",titulo:"Rehacer",atajo:"Ctrl+Mayús+Z",icono:"rehacer",cuando:()=>true,hacer:()=>E.History.redo(),soloBuscador:true},
  {id:"exportar",grupo:"Pieza",titulo:"Exportar (PNG, JPG, PDF, SVG, video)",icono:"descargar",cuando:()=>!!E.Export,hacer:()=>E.Export.openModal(),soloBuscador:true},
  {id:"cambiar-tamano",grupo:"Pieza",titulo:"Cambiar tamaño (adaptar a otros formatos)",icono:"redimensionar",cuando:()=>!!(E.Avz&&E.Avz.cambiarTamano),hacer:()=>E.Avz.cambiarTamano(),soloBuscador:true},
  {id:"inicio",grupo:"Pieza",titulo:"Inicio: crear, recientes y plantillas",icono:"inicio",cuando:()=>!!(E.Avz&&E.Avz.inicioAbrir),hacer:()=>E.Avz.inicioAbrir(),soloBuscador:true},
  {id:"guardar",grupo:"Pieza",titulo:"Guardar la edición",icono:"guardar",cuando:()=>!!E.Ediciones,hacer:()=>{ E.Ediciones.persistir(); avisar("Edición guardada en «Mis ediciones» ✓"); },soloBuscador:true},
  {id:"descargar-edicion",grupo:"Pieza",titulo:"Descargar la edición (.json, con sus fotos)",icono:"descargar",cuando:()=>!!(E.Ediciones&&E.Ediciones.actual),hacer:()=>E.Ediciones.exportarJson(E.Ediciones.actual.id),soloBuscador:true},
  {id:"importar-edicion",grupo:"Pieza",titulo:"Importar una edición (.json)",icono:"subir",cuando:()=>!!E.Ediciones,hacer:()=>E.Ediciones.elegirJson(),soloBuscador:true},
  {id:"grafico",grupo:"Insertar",titulo:"Insertar un gráfico de datos",icono:"grafico",cuando:()=>!!(E.Avz&&E.Avz.grafico),hacer:()=>E.Avz.grafico(),soloBuscador:true},
  {id:"tabla",grupo:"Insertar",titulo:"Insertar una tabla",icono:"tabla",cuando:()=>!!(E.Avz&&E.Avz.tabla),hacer:()=>E.Avz.tabla(),soloBuscador:true},
  {id:"dibujar",grupo:"Insertar",titulo:"Dibujar a mano alzada (bolígrafo, marcador, resaltador)",icono:"pluma",cuando:()=>!!(E.Avz&&E.Avz.dibujo),hacer:()=>E.Panels.ir("dib"),soloBuscador:true},
  {id:"qr",grupo:"Insertar",titulo:"Insertar un código QR",icono:"qr",cuando:()=>!!(E.Avz&&E.Avz.qr),hacer:()=>E.Avz.qr(),soloBuscador:true},
  /* revisión (2026-12-18): comentarios y versiones */
  {id:"animar",grupo:"Animación",titulo:"Animar",icono:"animar",cuando:()=>!!(E.Avz&&E.Avz.animar),hacer:()=>E.Avz.animar.abrirPanel()},
  {id:"reproducir",grupo:"Animación",titulo:"Reproducir la pieza",atajo:"Ctrl+Alt+P",icono:"reproducir",cuando:()=>!!(E.Avz&&E.Avz.animar),hacer:()=>E.Avz.animar.reproducir(),soloBuscador:true},
  {id:"comentar",grupo:"Revisión",titulo:"Comentar",atajo:"Ctrl+Alt+M",icono:"comentario",cuando:haySel,hacer:()=>Comentarios.comentar()},
  {id:"comentar-pagina",grupo:"Página",titulo:"Comentar aquí",atajo:"Ctrl+Alt+M",icono:"comentario",cuando:()=>!!(E.Ediciones&&E.Ediciones.actual),hacer:()=>Comentarios.comentar(Comentarios.puntoMenu())},
  {id:"comentarios",grupo:"Revisión",titulo:"Ver los comentarios de la pieza",icono:"comentario",cuando:()=>true,hacer:()=>E.Panels.ir("com"),soloBuscador:true},
  {id:"versiones",grupo:"Archivo",titulo:"Historial de versiones",icono:"historial",cuando:()=>!!(E.Ediciones&&E.Ediciones.actual),hacer:()=>Versiones.abrir(),soloBuscador:true},
  {id:"guardar-version",grupo:"Archivo",titulo:"Guardar una versión con nombre",icono:"historial",cuando:()=>!!(E.Ediciones&&E.Ediciones.actual),hacer:()=>Versiones.abrir({nombrar:true}),soloBuscador:true},
  {id:"atajos",grupo:"Ayuda",titulo:"Atajos de teclado",atajo:"?",icono:"teclado",cuando:()=>!!(E.Avz&&E.Avz.atajos),hacer:()=>E.Avz.atajos(),soloBuscador:true}
];
const val=(v)=>typeof v==="function"?v():v;
function ejecutar(a){
  if(typeof a==="string")a=ACCIONES.find(x=>x.id===a);
  if(!a||!a.cuando())return false;
  try{ a.hacer(); }catch(err){ console.error("acción "+a.id,err); avisar("No se pudo: "+err.message); }
  Barra.colocar(); return true;
}

/* ---------------------------------------------------------- menú contextual */
const Menu=(()=>{
  let el=null, alCerrar=null;
  function cerrar(){ if(!el)return; el.remove(); el=null; document.removeEventListener("pointerdown",fuera,true);
    if(alCerrar){ const f=alCerrar; alCerrar=null; f(); } }
  function fuera(e){ if(el&&!el.contains(e.target))cerrar(); }
  function abrir(x,y,{volverA}={}){
    cerrar();
    const conSel=haySel(), disponibles=ACCIONES.filter(a=>!a.soloBuscador&&a.cuando()&&(a.grupo==="Página")!==conSel);
    /* con algo elegido, solo lo de eso (Hick); sin nada, lo de la página (y «Pegar», si hay algo copiado) */
    if(!conSel){ const p=ACCIONES.find(a=>a.id==="pegar"); if(p.cuando())disponibles.unshift(p); }
    if(!disponibles.length)return;
    const grupos=[]; disponibles.forEach(a=>{ let g=grupos.find(g=>g.n===a.grupo); if(!g)grupos.push(g={n:a.grupo,a:[]}); g.a.push(a); });
    el=document.createElement("div"); el.id="ac-menu"; el.className="ac-menu"; el.setAttribute("role","menu");
    el.setAttribute("aria-label",haySel()?"Acciones de lo seleccionado":"Acciones de la página");
    el.innerHTML=grupos.map(g=>{
      if(g.n==="Alinear a la página"||g.n==="Voltear"){
        const rej=g.a.filter(a=>a.corto), resto=g.a.filter(a=>!a.corto);
        return `<div class="ac-titulo">${esc(g.n)}</div><div class="ac-rejilla${rej.length===2?" ac-rejilla--2":""}">`+
          rej.map(a=>`<button type="button" role="menuitem" data-ac="${a.id}" title="${esc(a.titulo)}${a.atajo?" ("+esc(tecla(a.atajo))+")":""}">${esc(a.corto)}</button>`).join("")+`</div>`+
          resto.map(fila).join("");
      }
      return g.a.map(fila).join("");
    }).join(`<div class="ac-sep" role="separator"></div>`);
    document.body.appendChild(el);
    /* dentro de la ventana; un solo cálculo al abrir */
    const r=el.getBoundingClientRect(), W=innerWidth, H=innerHeight;
    el.style.left=Math.max(8,Math.min(x,W-r.width-8))+"px";
    el.style.top=Math.max(8,Math.min(y,H-r.height-8))+"px";
    el.querySelectorAll("[data-ac]").forEach(b=>b.onclick=()=>{ const a=ACCIONES.find(x=>x.id===b.dataset.ac); cerrar(); ejecutar(a); });
    el.addEventListener("keydown",teclas);
    setTimeout(()=>document.addEventListener("pointerdown",fuera,true),0);
    alCerrar=volverA?()=>{ try{ volverA.focus(); }catch(_){} }:null;
    const primero=el.querySelector("[data-ac]"); if(primero)primero.focus();
  }
  function fila(a){
    return `<button type="button" role="menuitem" class="ac-fila" data-ac="${a.id}">`+
      `<span class="ac-ico">${a.icono?ic(val(a.icono),"ico--sm"):""}</span><span class="ac-txt">${esc(val(a.titulo))}</span>`+
      (a.atajo?`<kbd>${esc(tecla(a.atajo))}</kbd>`:"")+`</button>`;
  }
  function teclas(e){
    const bs=[...el.querySelectorAll("[data-ac]")], i=bs.indexOf(document.activeElement);
    if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); cerrar(); }
    else if(e.key==="ArrowDown"||e.key==="ArrowRight"&&document.activeElement.closest(".ac-rejilla")){ e.preventDefault(); e.stopPropagation(); bs[(i+1)%bs.length].focus(); }
    else if(e.key==="ArrowUp"||e.key==="ArrowLeft"&&document.activeElement.closest(".ac-rejilla")){ e.preventDefault(); e.stopPropagation(); bs[(i-1+bs.length)%bs.length].focus(); }
    else if(e.key==="Home"){ e.preventDefault(); bs[0].focus(); }
    else if(e.key==="End"){ e.preventDefault(); bs[bs.length-1].focus(); }
    else if(e.key==="Tab"){ e.preventDefault(); cerrar(); }
  }
  return {abrir,cerrar,abierto:()=>!!el};
})();

/* clic derecho en el lienzo: primero se elige lo que está debajo del puntero (como en Canva) */
function objetoEn(x,y){
  const vistos=new Set();
  for(const n of document.elementsFromPoint(x,y)){
    const box=n.closest&&n.closest(".obj"); if(!box||vistos.has(box))continue; vistos.add(box);
    const o=E.State.byId(box.dataset.id); if(o&&!o.hidden)return o;
  }
  return null;
}
document.addEventListener("contextmenu",e=>{
  const vp=$("#viewport"), ovl=$("#ovl");
  if(!vp||!(vp.contains(e.target)||(ovl&&ovl.contains(e.target))))return;
  if(E.Input.editing&&E.Input.editing())return;          // en el texto, el menú del navegador (ortografía)
  if(E.Avz&&E.Avz.recorte&&E.Avz.recorte.activo&&E.Avz.recorte.activo())return;
  e.preventDefault();
  const o=objetoEn(e.clientX,e.clientY);
  if(o&&!st().sel.includes(o.id))E.State.setSel(E.State.expandGroups([o.id]));
  else if(!o)E.State.setSel([]);
  Menu.abrir(e.clientX,e.clientY);
});

/* ---------------------------------------------------------- barra flotante de la selección */
const Barra=(()=>{
  const el=document.createElement("div"); el.id="ac-barra"; el.className="ac-barra"; el.setAttribute("role","toolbar");
  el.setAttribute("aria-label","Acciones rápidas de lo seleccionado"); el.hidden=true;
  let arrastrando=false, ovl=null, W=0, H=0;
  const DEDO=matchMedia("(pointer:coarse)");
  function pintar(){
    const s=sel(), bloq=s.length&&s.every(o=>o.locked);
    el.innerHTML=(bloq?"":
      `<button type="button" data-ac="duplicar" title="Duplicar (${tecla("Ctrl+D")})" aria-label="Duplicar">${ic("copiar")}</button>`)+
      `<button type="button" data-ac="bloquear" title="${bloq?"Desbloquear":"Bloquear"} (${tecla("Ctrl+Mayús+L")})" aria-label="${bloq?"Desbloquear":"Bloquear"}" aria-pressed="${bloq}">${ic(bloq?"candado":"candado-abierto")}</button>`+
      (bloq?"":`<button type="button" data-ac="eliminar" title="Eliminar (Supr)" aria-label="Eliminar">${ic("papelera")}</button>`)+
      `<button type="button" data-ac="comentar" title="Comentar (${tecla("Ctrl+Alt+M")})" aria-label="Comentar">${ic("comentario")}</button>`+
      `<button type="button" data-mas title="Más acciones (clic derecho)" aria-label="Más acciones" aria-haspopup="menu">${ic("mas-opciones")}</button>`;
    el.querySelectorAll("[data-ac]").forEach(b=>b.onclick=()=>ejecutar(ACCIONES.find(a=>a.id===b.dataset.ac)));
    el.querySelector("[data-mas]").onclick=ev=>{ const r=ev.currentTarget.getBoundingClientRect(); Menu.abrir(r.left,r.bottom+6,{volverA:ev.currentTarget}); };
  }
  function medir(){ if(!ovl)return; W=ovl.clientWidth; H=ovl.clientHeight; }
  function colocar(){
    if(!ovl){ ovl=$("#ovl"); if(!ovl)return; ovl.appendChild(el); medir(); if(window.ResizeObserver)new ResizeObserver(medir).observe(ovl); }
    const s=sel(), ed=E.Input.editing&&E.Input.editing(), rec=E.Avz&&E.Avz.recorte&&E.Avz.recorte.activo&&E.Avz.recorte.activo();
    if(!s.length||ed||rec||arrastrando){ el.hidden=true; return; }
    const firma=s.map(o=>o.id+(o.locked?"!":"")).join(",");
    if(el.dataset.firma!==firma){ el.dataset.firma=firma; pintar(); }
    el.hidden=false;
    /* posición sin medir el DOM: la caja de la selección en coordenadas de la pantalla (la de E.Render.overlay) */
    const bt=DEDO.matches?44:32, z=E.View.zoom, b=marco(s), p=E.View.docToScreen(b.x,b.y),
      ancho=el.childElementCount*(bt+2)+6, alto=bt+8;
    let x=p.x+b.w*z/2-ancho/2, y=p.y+b.h*z+16;                    // debajo: arriba está el asa de girar
    if(y+alto>H-8)y=p.y-28-12-alto;                               // sin sitio abajo, encima del asa
    if(y<8)y=Math.min(H-alto-8,p.y+8);                            // sin sitio en ninguno: dentro de la caja
    el.style.left=Math.round(Math.max(8,Math.min(x,W-ancho-8)))+"px";
    el.style.top=Math.round(y)+"px";
  }
  /* mientras se arrastra, gira o escala, la barra no estorba */
  document.addEventListener("pointerdown",e=>{ const vp=$("#viewport");
    if(!vp||!vp.contains(e.target)||el.contains(e.target))return;
    /* con el foco en «Buscar y reemplazar», el lienzo creería que se escribe (E.Input.editing) y no
       atendería el clic: el campo suelta el foco y el panel queda abierto */
    const a=document.activeElement; if(a&&a.closest&&a.closest("#ac-reemplazar"))a.blur();
    if(e.button===0){ arrastrando=true; el.hidden=true; } },true);
  addEventListener("pointerup",()=>{ if(!arrastrando)return; arrastrando=false; requestAnimationFrame(colocar); },true);
  addEventListener("pointercancel",()=>{ arrastrando=false; },true);
  return {colocar};
})();
/* la barra sigue a la selección: cada repintado del overlay (selección, zoom, paneo, deshacer) */
const _overlay=E.Render.overlay;
E.Render.overlay=function(){ const r=_overlay.apply(this,arguments); try{ Barra.colocar(); }catch(_){} return r; };

/* ---------------------------------------------------------- buscador de órdenes (Ctrl+K o «/») */
const Buscador=(()=>{
  let capa=null, items=[], i=0, volverA=null;
  function fuentes(){
    const out=[];
    /* lo que no procede ahora también se encuentra, apagado y con el motivo (así se aprende qué hace falta) */
    ACCIONES.forEach(a=>{ const ok=a.cuando();
      out.push({tipo:"Acción",grupo:a.grupo,titulo:val(a.titulo),atajo:a.atajo,icono:val(a.icono),apagado:!ok,
        motivo:ok?"":haySel()?"No procede con lo seleccionado":"Primero selecciona un elemento en el lienzo",
        hacer:()=>{ if(!ejecutar(a))avisar(haySel()?"«"+val(a.titulo)+"» no procede con lo seleccionado":"Para «"+val(a.titulo)+"», primero selecciona un elemento en el lienzo"); }}); });
    document.querySelectorAll("#rail [data-k]").forEach(b=>out.push({tipo:"Panel",grupo:"Paneles",titulo:"Abrir el panel «"+(b.title||b.dataset.k)+"»",icono:"capas",hacer:()=>panel(b.dataset.k)}));
    (E.Tpl&&E.Tpl.brand||[]).forEach((t,n)=>out.push({tipo:"Plantilla",grupo:t.cat||"Plantillas",titulo:t.name,detalle:t.desc,icono:"plantillas",hacer:()=>E.Tpl.loadBrand(n)}));
    try{ (E.Ediciones.lista()||[]).filter(e=>!e.archivado).slice(0,60).forEach(e=>out.push({tipo:"Pieza",grupo:"Mis ediciones",titulo:e.nombre,icono:"carpeta",hacer:()=>E.Ediciones.abrir(e.id)})); }catch(_){}
    return out;
  }
  /* puntaje: todas las palabras deben aparecer; vale más al inicio de una palabra y en el título */
  /* coincidencia: todas las palabras deben aparecer; vale más al inicio de una palabra y en el título (0 = no está) */
  function coincide(it,q){
    const t=sinTildes(it.titulo), d=sinTildes((it.grupo||"")+" "+(it.detalle||"")+" "+it.tipo); let s=0;
    for(const p of q.split(/\s+/).filter(Boolean)){
      const k=t.indexOf(p);
      if(k===0)s+=6; else if(k>0&&/\s|«|\(/.test(t[k-1]))s+=4; else if(k>0)s+=2; else if(d.includes(p))s+=1; else return 0;
    }
    return s;
  }
  /* orden: lo que procede ahora va antes que lo apagado; las acciones, antes que plantillas y piezas */
  function puntuar(it,q){
    if(!q)return it.tipo==="Acción"&&!it.apagado?1:0;
    const c=coincide(it,q); if(!c)return 0;
    return c+(it.tipo==="Acción"?1:0)+(it.apagado?0:20);
  }
  function pintar(){
    const q=sinTildes(capa.querySelector("input").value.trim());
    items=fuentes().map(it=>({it,s:puntuar(it,q)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,40).map(x=>x.it);
    i=Math.min(i,Math.max(0,items.length-1));
    const lista=capa.querySelector(".ac-lista");
    lista.innerHTML=items.length?items.map((it,n)=>`<li role="option" id="ac-op-${n}" aria-selected="${n===i}" aria-disabled="${!!it.apagado}" data-n="${n}" class="ac-op">`+
      `<span class="ac-ico">${it.icono?ic(it.icono,"ico--sm"):""}</span>`+
      `<span class="ac-txt">${esc(it.titulo)}<small>${esc(it.apagado?it.motivo:it.tipo==="Acción"?it.grupo:it.tipo+(it.grupo&&it.grupo!==it.tipo?" · "+it.grupo:""))}</small></span>`+
      (it.atajo?`<kbd>${esc(tecla(it.atajo))}</kbd>`:"")+`</li>`).join("")
      :`<li class="ac-vacio">Nada con ese nombre. Prueba con «centrar», «foto», «página», «tabla» o el nombre de una plantilla.</li>`;
    capa.querySelector("input").setAttribute("aria-activedescendant",items.length?"ac-op-"+i:"");
    lista.querySelectorAll("[data-n]").forEach(li=>{ li.onclick=()=>{ i=+li.dataset.n; elegir(); }; li.onmousemove=()=>{ if(i!==+li.dataset.n){ i=+li.dataset.n; marcar(); } }; });
    marcar();
  }
  function marcar(){ capa.querySelectorAll("[data-n]").forEach(li=>li.setAttribute("aria-selected",String(+li.dataset.n===i)));
    const a=capa.querySelector(`[data-n="${i}"]`); if(a)a.scrollIntoView({block:"nearest"});
    capa.querySelector("input").setAttribute("aria-activedescendant",items.length?"ac-op-"+i:""); }
  function elegir(){ const it=items[i]; if(!it)return; cerrar(); it.hacer(); }
  function cerrar(){ if(!capa)return; capa.remove(); capa=null; if(volverA)try{ volverA.focus(); }catch(_){} }
  function abrir(){
    if(capa){ capa.querySelector("input").focus(); return; }
    Menu.cerrar(); volverA=document.activeElement; i=0;
    capa=document.createElement("div"); capa.className="ac-capa"; capa.id="ac-buscador";
    capa.innerHTML=`<div class="ac-buscador" role="dialog" aria-modal="true" aria-label="Buscar acciones, paneles y plantillas">
      <div class="ac-campo">${ic("buscar")}<input type="text" role="combobox" aria-expanded="true" aria-controls="ac-lista" aria-autocomplete="list"
        placeholder="¿Qué quieres hacer? Alinear, recortar, nueva página, una plantilla…" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div>
      <ul class="ac-lista" id="ac-lista" role="listbox"></ul>
      <div class="ac-pie"><span><kbd>↑</kbd><kbd>↓</kbd> elegir</span><span><kbd>Intro</kbd> hacer</span><span>${esc(sel().length?sel().length+" seleccionado"+(sel().length>1?"s":""):"Nada seleccionado: acciones de la página")}</span></div></div>`;
    document.body.appendChild(capa);
    const inp=capa.querySelector("input");
    inp.oninput=()=>{ i=0; pintar(); };
    inp.onkeydown=e=>{
      if(e.key==="ArrowDown"){ e.preventDefault(); i=Math.min(items.length-1,i+1); marcar(); }
      else if(e.key==="ArrowUp"){ e.preventDefault(); i=Math.max(0,i-1); marcar(); }
      else if(e.key==="Enter"){ e.preventDefault(); elegir(); }
      else if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); cerrar(); }
      e.stopPropagation();   // las teclas del buscador no llegan a los atajos del lienzo
    };
    capa.onpointerdown=e=>{ if(e.target===capa)cerrar(); };
    pintar(); inp.focus();
  }
  return {abrir,cerrar,abierto:()=>!!capa};
})();

/* ---------------------------------------------------------- buscar y reemplazar (Ctrl+F) */
const BuscarReemplazar=(()=>{
  let capa=null, opciones={mayus:false,palabra:false};
  const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  function patron(q){ if(!q)return null;
    const p=escRe(q), f=opciones.mayus?"g":"gi";
    return new RegExp(opciones.palabra?`(?<![\\p{L}\\p{N}])${p}(?![\\p{L}\\p{N}])`:p,f+"u"); }
  function paginas(){
    const a=E.Ediciones&&E.Ediciones.actual;
    if(!a||!a.paginas||!a.paginas.length)return [{i:0,objects:st().objects,actual:true}];
    return a.paginas.map((p,i)=>({i,objects:i===a.pag?st().objects:(p.objects||[]),actual:i===a.pag,nombre:p.nombre}));
  }
  function hallazgos(q){
    const re=patron(q); if(!re)return [];
    const out=[];
    paginas().forEach(pg=>pg.objects.forEach(o=>{ if(o.type!=="text"||!o.text)return;
      const n=(o.text.match(re)||[]).length; if(n)out.push({pag:pg.i,actual:pg.actual,o,n,nombrePag:pg.nombre}); }));
    return out;
  }
  /* reemplaza en el texto y en sus tramos con formato: lo nuevo hereda el formato de donde empieza lo hallado */
  function reemplazarEn(o,re,por){
    const tr=Array.isArray(o.tramos)&&o.tramos.length&&o.tramos.map(s=>s.t).join("")===o.text?o.tramos:null;
    if(!tr){ const antes=o.text; o.text=o.text.replace(re,()=>por); return antes!==o.text; }
    const m=[...o.text.matchAll(re)]; if(!m.length)return false;
    /* posiciones absolutas → editar los tramos de atrás hacia adelante */
    const cortes=[]; let ini=0; tr.forEach(s=>{ cortes.push([ini,ini+s.t.length]); ini+=s.t.length; });
    for(let k=m.length-1;k>=0;k--){
      const a=m[k].index, b=a+m[k][0].length;
      let puesto=false;
      tr.forEach((s,j)=>{ const [ca,cb]=cortes[j]; if(cb<=a||ca>=b){ return; }
        const desde=Math.max(a,ca)-ca, hasta=Math.min(b,cb)-ca;
        s.t=s.t.slice(0,desde)+(puesto?"":por)+s.t.slice(hasta); puesto=true; });
      ini=0; tr.forEach((s,j)=>{ cortes[j]=[ini,ini+s.t.length]; ini+=s.t.length; });
    }
    o.tramos=tr.filter(s=>s.t); o.text=o.tramos.map(s=>s.t).join("");
    if(!o.tramos.length)delete o.tramos;
    return true;
  }
  function reemplazarTodo(q,por){
    const re=patron(q); if(!re)return 0;
    const a=E.Ediciones&&E.Ediciones.actual, origen=a?a.pag:0;
    const porPagina=[...new Set(hallazgos(q).map(h=>h.pag))];
    let total=0;
    /* página por página, con la maquinaria de siempre: cada cambio entra al historial y a la fusión en vivo */
    porPagina.forEach(i=>{
      if(a&&a.pag!==i)E.Ediciones.irPagina(i);
      st().objects.forEach(o=>{ if(o.type==="text"&&o.text&&!o.locked){ const n=(o.text.match(re)||[]).length; if(n&&reemplazarEn(o,re,por)){ total+=n; if(E.Texto&&E.Texto.ajustar&&o.autoW)E.Texto.ajustar(o); } } });
      E.Render.all(); E.History.snap("Reemplazar «"+q+"»");
    });
    if(a&&a.pag!==origen)E.Ediciones.irPagina(origen);
    if(a)E.Ediciones.persistir();
    return total;
  }
  function pintar(){
    const q=capa.querySelector("#br-q").value, hs=hallazgos(q), n=hs.reduce((s,h)=>s+h.n,0);
    const bloq=hs.filter(h=>h.o.locked).reduce((s,h)=>s+h.n,0);
    capa.querySelector("#br-cuenta").textContent=!q?"Escribe lo que buscas":!n?"Sin coincidencias"
      :`${n} coincidencia${n>1?"s":""} en ${new Set(hs.map(h=>h.pag)).size} página${new Set(hs.map(h=>h.pag)).size>1?"s":""}`+(bloq?` · ${bloq} en elementos bloqueados (no se cambian)`:"");
    capa.querySelector("#br-todo").disabled=!n||n===bloq;
    const lista=capa.querySelector("#br-lista"), re=patron(q);
    lista.innerHTML=hs.slice(0,50).map((h,k)=>{
      const t=h.o.text, m=re?re.exec(t):null; if(re)re.lastIndex=0;
      const a=m?Math.max(0,m.index-28):0, frag=m?esc(t.slice(a,m.index))+"<mark>"+esc(m[0])+"</mark>"+esc(t.slice(m.index+m[0].length,m.index+m[0].length+40)):esc(t.slice(0,60));
      return `<li><button type="button" data-k="${k}"><span class="br-pag">Pág. ${h.pag+1}</span><span class="br-frag">${a>0?"…":""}${frag}</span>${h.n>1?`<small>×${h.n}</small>`:""}</button></li>`;
    }).join("");
    lista.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{ const h=hs[+b.dataset.k];
      const a=E.Ediciones&&E.Ediciones.actual; if(a&&a.pag!==h.pag)E.Ediciones.irPagina(h.pag);
      E.State.setSel([h.o.id]); });
  }
  function abrir(){
    if(capa){ capa.querySelector("#br-q").focus(); return; }
    Menu.cerrar();
    const s=sel(), inicial=window.getSelection&&String(window.getSelection()).trim().slice(0,80);
    capa=document.createElement("div"); capa.id="ac-reemplazar"; capa.className="ac-reemplazar"; capa.setAttribute("role","dialog");
    capa.setAttribute("aria-label","Buscar y reemplazar texto");
    capa.innerHTML=`<div class="br-cab"><b>Buscar y reemplazar</b><span class="est-empuje"></span>
        <button type="button" class="est-boton est-boton--icono" data-cerrar title="Cerrar (Esc)" aria-label="Cerrar">${ic("cerrar")}</button></div>
      <label class="br-et">Buscar<input type="text" id="br-q" autocomplete="off" spellcheck="false" value="${esc(inicial||"")}"></label>
      <label class="br-et">Reemplazar por<input type="text" id="br-por" autocomplete="off" spellcheck="false"></label>
      <div class="br-op"><label><input type="checkbox" id="br-mayus"> Mayúsculas exactas</label><label><input type="checkbox" id="br-palabra"> Palabra completa</label></div>
      <p class="br-cuenta" id="br-cuenta" role="status" aria-live="polite"></p>
      <ul class="br-lista" id="br-lista"></ul>
      <div class="br-pie"><button type="button" class="est-boton est-boton--primario" id="br-todo">Reemplazar todo</button></div>`;
    document.body.appendChild(capa);
    const q=capa.querySelector("#br-q");
    q.oninput=pintar;
    capa.querySelector("#br-mayus").onchange=e=>{ opciones.mayus=e.target.checked; pintar(); };
    capa.querySelector("#br-palabra").onchange=e=>{ opciones.palabra=e.target.checked; pintar(); };
    capa.querySelector("#br-mayus").checked=opciones.mayus; capa.querySelector("#br-palabra").checked=opciones.palabra;
    capa.querySelector("[data-cerrar]").onclick=cerrar;
    capa.querySelector("#br-todo").onclick=()=>{ const v=q.value, por=capa.querySelector("#br-por").value;
      const n=reemplazarTodo(v,por); pintar();
      avisar(n?`${n} reemplazo${n>1?"s":""}: «${v}» → «${por}» (Ctrl+Z deshace página por página)`:"Nada que reemplazar"); };
    capa.addEventListener("keydown",e=>{ if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); cerrar(); }
      else if(e.key==="Enter"&&e.target.id==="br-por"){ e.preventDefault(); capa.querySelector("#br-todo").click(); }
      e.stopPropagation(); });
    pintar(); q.focus(); q.select();
    void s;
  }
  function cerrar(){ if(!capa)return; capa.remove(); capa=null; }
  return {abrir,cerrar,abierto:()=>!!capa,reemplazarEn,hallazgos};
})();

/* ---------------------------------------------------------- teclado (antes que los atajos del editor) */
addEventListener("keydown",e=>{
  const mod=e.ctrlKey||e.metaKey, enCampo=e.target&&e.target.matches&&e.target.matches("input,textarea,select,[contenteditable],[contenteditable] *");
  if(Buscador.abierto()||document.querySelector(".av-capa.on"))return;
  if(mod&&!e.altKey&&!e.shiftKey&&e.code==="KeyK"){ e.preventDefault(); e.stopImmediatePropagation(); Buscador.abrir(); return; }
  if(mod&&!e.altKey&&!e.shiftKey&&e.code==="KeyF"&&!(E.Input.editing&&E.Input.editing())){ e.preventDefault(); e.stopImmediatePropagation(); BuscarReemplazar.abrir(); return; }
  if(enCampo||(E.Input.editing&&E.Input.editing()))return;
  if(e.key==="/"&&!mod&&!e.altKey){ e.preventDefault(); e.stopImmediatePropagation(); Buscador.abrir(); return; }
  if(e.shiftKey&&!mod&&!e.altKey&&(e.code==="KeyH"||e.code==="KeyV")&&volteable()){ e.preventDefault(); e.stopImmediatePropagation(); voltear(e.code==="KeyH"?"h":"v"); return; }
  if(mod&&e.shiftKey&&!e.altKey&&(e.code==="Digit8"||e.code==="Digit7")&&tipo("text")()){ e.preventDefault(); e.stopImmediatePropagation(); lista(e.code==="Digit8"?"vinetas":"numeros"); return; }
  if(mod&&!e.altKey&&!e.shiftKey&&e.code==="KeyX"&&libres().length){ e.preventDefault(); e.stopImmediatePropagation(); cortar(); return; }
  /* Mayús+F10 o la tecla de menú: el menú contextual con el teclado, junto a la selección */
  if((e.shiftKey&&e.key==="F10")||e.key==="ContextMenu"){ e.preventDefault(); e.stopImmediatePropagation();
    const b=$("#ac-barra"); const r=b&&!b.hidden?b.getBoundingClientRect():{left:innerWidth/2,bottom:innerHeight/3};
    Menu.abrir(r.left,r.bottom+6); }
},true);

/* ---------------------------------------------------------- que se sepa: atajos y pista en la barra de estado */
try{
  const AT=E.Avz&&E.Avz._ATAJOS;
  if(Array.isArray(AT))AT.splice(AT.length-1,0,["Ctrl+K · /","Buscar cualquier acción, panel o plantilla"],["Ctrl+F","Buscar y reemplazar texto en todas las páginas"],
    ["Clic derecho · Mayús+F10","Menú de acciones de lo seleccionado"],["Ctrl+X","Cortar"],
    ["Mayús+H · Mayús+V","Voltear en horizontal o en vertical"],["Ctrl+Mayús+8 · Ctrl+Mayús+7","Lista con viñetas o numerada"]);
}catch(_){}

/* ---------------------------------------------------------- barra superior según lo seleccionado (2026-12-18)
   Como la de Canva: una franja fija sobre el lienzo con lo que se cambia más de lo elegido. Texto: fuente, tamaño,
   color, negrita, cursiva, subrayado, alineación, lista y mayúsculas; forma: relleno y borde; trazo: color y grosor;
   ícono: color; foto: recortar y reemplazar; varios: agrupar. Siempre, si procede: voltear, transparencia y posición.
   Sin nada elegido, el fondo de la página. No duplica el panel Diseño: escribe en los mismos campos del objeto y
   guarda un paso del historial por cambio. Con el texto abierto en el lienzo, N/I/S y el color van a lo marcado
   (por la barra de formato del editor en el lugar), como en Canva. */
const Contexto=(()=>{
  const stage=$("#stage"); if(!stage)return {pintar(){}};
  const el=document.createElement("div"); el.id="ac-contexto"; el.setAttribute("role","toolbar"); el.setAttribute("aria-label","Opciones de lo seleccionado");
  stage.prepend(el); stage.classList.add("con-contexto");
  let firma="", pendiente=0, pop=null;
  const ALIN=[["left","Izquierda",'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'],["center","Centro",'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'],
    ["right","Derecha",'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'],["justify","Justificado",'<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>']];
  const svg=(d,t)=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`+(t?`<span>${t}</span>`:"");
  const OPAC=svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 20L20 4M9 20l11-11M14 20l6-6"/>');
  const POS=svg('<rect x="3" y="3" width="10" height="10" rx="1.5"/><rect x="11" y="11" width="10" height="10" rx="1.5"/>',"Posición");
  const VOLT=svg('<path d="M12 3v18"/><path d="M8 7L3 12l5 5z"/><path d="M16 7l5 5-5 5z"/>',"Voltear");
  const ANIM=svg('<circle cx="15" cy="12" r="5"/><path d="M3 8h5"/><path d="M2 12h6"/><path d="M3 16h5"/>',"Animar");
  const animable=()=>!!(E.Avz&&E.Avz.animar);
  const editando=()=>typeof TEXTO_EN_EDICION!=="undefined"&&TEXTO_EN_EDICION!=null;
  const btn=(k,cont,titulo,on)=>`<button type="button" class="ac-cx-b${on?" on":""}" data-cx="${k}" title="${esc(titulo)}" aria-label="${esc(titulo)}"${on!=null?` aria-pressed="${!!on}"`:""}>${cont}</button>`;
  const sep='<span class="ac-cx-sep" aria-hidden="true"></span>';
  const guardar=(l)=>{ E.Render.all(); if(editando()&&E.Input.restilar)E.Input.restilar(); E.History.snap(l||"Editar"); E.Props.refresh(); };

  function firmaActual(){
    const s=sel(), o=s.length===1?s[0]:null;
    return s.map(x=>x.id).join(",")+"|"+(editando()?"e":"")+"|"+(o?JSON.stringify([o.font,o.size,o.weight,o.italic,o.underline,o.upper,o.align,o.color,
      o.fill,o.stroke,o.opacity,o.flipX,o.flipY,o.locked,o.text&&o.text.slice(0,24),!!o.sinFondo]):s.map(x=>x.groupId||"").join(",")+(s[0]&&s[0].comp?JSON.stringify(s[0].comp.op)+(s[0].comp.filas||[]).length:""))+"|"+JSON.stringify(st().doc.bg);
  }
  function pedir(){ if(pendiente)return; pendiente=requestAnimationFrame(()=>{ pendiente=0;
    const a=document.activeElement; if(a&&el.contains(a)&&a.matches("input,select"))return;   // no pisar lo que se escribe
    const f=firmaActual(); if(f===firma)return; firma=f; pintar(); }); }

  function pintar(){
    cerrarPop();
    const s=sel(), o=s.length===1?s[0]:null, libre=s.some(x=>!x.locked);
    let h="";
    if(!s.length){
      h=`<span class="ac-cx-tit">Página</span><span class="ac-cx-campo" title="Fondo de la página"><span id="cx-fondo"></span>Fondo</span>`+sep+
        (animable()?btn("animar",ANIM,"Animar la página")+sep:"")+
        btn("paginas",svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',"Todas las páginas"),"Ver todas las páginas");
    } else if(o&&o.locked){
      h=`<span class="ac-cx-tit">${esc(o.name||"Elemento")}</span><span class="ac-cx-nota">Bloqueado</span>`+btn("bloquear",ic("candado-abierto")+"<span>Desbloquear</span>","Desbloquear (Ctrl+Mayús+L)");
    } else if(o&&o.type==="text"){
      const neg=(o.weight||400)>=600, al=ALIN.find(a=>a[0]===(o.align||"left"))||ALIN[0], lst=esLista("vinetas")()||esLista("numeros")();
      h=`<input class="ac-cx-fuente" id="cx-font" list="lista-fuentes" value="${esc(o.font)}" aria-label="Fuente" title="Fuente" spellcheck="false">`+
        `<span class="ac-cx-tam">${btn("menos","−","Reducir el tamaño")}<input id="cx-size" type="number" min="6" max="999" value="${Math.round(o.size)}" aria-label="Tamaño (px)" title="Tamaño (px)">${btn("mas","+","Aumentar el tamaño")}</span>`+sep+
        `<span class="ac-cx-campo" title="${editando()?"Color de lo marcado":"Color del texto"}"><span id="cx-color"></span></span>`+
        btn("w","<b>N</b>","Negrita (Ctrl+B)",editando()?null:neg)+btn("i",'<i style="font-family:Georgia,serif">I</i>',"Cursiva (Ctrl+I)",editando()?null:!!o.italic)+
        btn("u","<u>S</u>","Subrayado (Ctrl+U)",editando()?null:!!o.underline)+sep+
        btn("alinear",svg(al[2]),"Alineación: "+al[1].toLowerCase()+" (clic para cambiar)")+
        btn("lista",svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>'),lst?"Quitar la lista":"Lista con viñetas (Ctrl+Mayús+8)",!!lst)+
        btn("upper","aA","Mayúsculas",!!o.upper)+sep+btn("efectos",svg('<path d="M12 3l1.8 4.7L19 9l-4 3.3L16.2 18 12 15l-4.2 3L9 12.3 5 9l5.2-1.3z"/>',"Efectos"),"Sombra, contorno y espaciado, en el panel Diseño");
    } else if(o&&o.type==="shape"&&o.shape==="trazo"){
      h=`<span class="ac-cx-tit">Trazo</span><span class="ac-cx-campo" title="Color del trazo"><span id="cx-trazo"></span></span>`+
        `<label class="ac-cx-campo">Grosor <input id="cx-grosor" type="number" min="1" max="200" value="${Math.round(o.stroke.w)}" aria-label="Grosor (px)"></label>`;
    } else if(o&&o.type==="shape"){
      h=`<span class="ac-cx-campo" title="Relleno"><span id="cx-relleno"></span>Relleno</span>`+
        `<span class="ac-cx-campo" title="Color del borde"><span id="cx-borde"></span>Borde</span>`+
        `<label class="ac-cx-campo">Grosor <input id="cx-grosor" type="number" min="0" max="200" value="${Math.round(o.stroke.w)}" aria-label="Grosor del borde (px)"></label>`;
    } else if(o&&o.type==="icon"){
      h=`<span class="ac-cx-tit">${esc(o.name||"Ícono")}</span><span class="ac-cx-campo" title="Color del ícono"><span id="cx-icono"></span>Color</span>`;
    } else if(o&&o.type==="image"){
      h=btn("recortar",ic("recorte")+"<span>Recortar</span>","Recortar (doble clic)")+btn("reemplazar",ic("imagen")+"<span>Reemplazar</span>","Reemplazar la foto")+
        (E.Avz&&E.Avz.fondo&&o.src?sep+btn("fondo",ic("fondo")+`<span>${o.sinFondo?"Retocar el fondo":"Quitar el fondo"}</span>`,o.sinFondo?"Retocar el recorte o restaurar el fondo":"Quitar el fondo de la foto"):"");
    } else if(s.length>1&&compDe(s)){
      /* un compuesto (tabla, gráfico o QR): lo suyo, como en Canva */
      const c=compDe(s);
      if(c.tipo==="tabla"){ const nf=c.filas.length, nc=Math.max(...c.filas.map(f=>f.length));
        h=`<span class="ac-cx-tit">Tabla</span><span class="ac-cx-nota">${nf} × ${nc}</span>`+
          btn("celdas",svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',"Editar celdas"),"Editar celda por celda (Intro o doble clic)")+sep+
          btn("fila",svg('<path d="M3 9h18M3 15h18"/><rect x="3" y="3" width="18" height="18" rx="2"/>',"Añadir fila"),"Añadir una fila al final")+
          btn("col",svg('<path d="M9 3v18M15 3v18"/><rect x="3" y="3" width="18" height="18" rx="2"/>',"Añadir columna"),"Añadir una columna al final")+sep+
          btn("cab",svg('<rect x="3" y="3" width="18" height="6" rx="1" fill="currentColor" stroke="none" opacity=".5"/><rect x="3" y="3" width="18" height="18" rx="2"/>',"Encabezado"),"Primera fila como encabezado",!!c.op.encabezado)+
          btn("alt",svg('<rect x="3" y="9" width="18" height="6" fill="currentColor" stroke="none" opacity=".35"/><rect x="3" y="3" width="18" height="18" rx="2"/>',"Alternas"),"Filas alternas",!!c.op.alternas)+sep+
          btn("datos",svg('<path d="M4 6h16M4 12h16M4 18h10"/>',"Datos…"),"Todo el contenido como texto (pegar de una hoja de cálculo)");
      } else if(c.tipo==="grafico"){
        const TIPOS=[["columnas","Columnas"],["barras","Barras"],["linea","Línea"],["area","Área"],["circular","Circular"],["anillo","Anillo"]];
        h=`<span class="ac-cx-tit">Gráfico</span><select id="cx-gtipo" aria-label="Tipo de gráfico" title="Tipo de gráfico">${TIPOS.map(([k,t])=>`<option value="${k}" ${c.op.tipo===k?"selected":""}>${t}</option>`).join("")}</select>`+
          btn("valores","123","Mostrar los valores",!!c.op.valores)+sep+btn("datos",svg('<path d="M4 6h16M4 12h16M4 18h10"/>',"Editar datos…"),"Editar los datos del gráfico");
      } else h=`<span class="ac-cx-tit">Código QR</span>`+btn("datos",svg('<path d="M4 6h16M4 12h16M4 18h10"/>',"Editar enlace…"),"Cambiar el enlace o el texto del código");
    } else if(s.length>1){
      const grupo=s[0].groupId&&s.every(x=>x.groupId===s[0].groupId);
      h=`<span class="ac-cx-tit">${s.length} elementos</span>`+btn(grupo?"desagrupar":"agrupar",svg('<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 3"/><rect x="7" y="7" width="10" height="10" rx="1"/>',grupo?"Desagrupar":"Agrupar"),grupo?"Desagrupar (Ctrl+Mayús+G)":"Agrupar (Ctrl+G)");
    } else if(o){
      h=`<span class="ac-cx-tit">${esc(o.name||"Elemento")}</span>`;
    }
    if(s.length&&libre){
      const der=[];
      if(animable())der.push(btn("animar",ANIM,"Animar lo elegido"));
      if(volteableCx())der.push(btn("voltear",VOLT,"Voltear"));
      der.push(btn("opacidad",OPAC,"Transparencia"),btn("posicion",POS,"Posición: orden y alineación"));
      h+=`<span class="ac-cx-der">${der.join("")}</span>`;
    }
    el.innerHTML=h; enganchar(s,o);
  }
  function compDe(s){ const g=s[0]&&s[0].groupId, c=s[0]&&s[0].comp; return g&&c&&E.Avz&&E.Avz.rehacerCompuesto&&s.every(x=>x.groupId===g&&!x.locked)?c:null; }
  function rehacerCon(cambio,etiqueta){ const s=sel(), c=deep(compDe(s)); if(!c)return; cambio(c);
    E.Avz.rehacerCompuesto(s[0].groupId,c,{guardar:false}); E.History.snap(etiqueta); E.Props.refresh(); }
  const volteableCx=()=>{ const l=libres(); return l.length>1||l.some(o=>o.type!=="text"); };

  function enganchar(s,o){
    const q=id=>el.querySelector("#"+id);
    if(q("cx-fondo")){ const bg=st().doc.bg;
      q("cx-fondo").appendChild(E.Color.swatchBtn(bg.type==="gradient"?deep(bg):bg.c1,true,v=>{
        if(typeof v==="string")Object.assign(st().doc.bg,{type:"solid",c1:v}); else st().doc.bg=v; E.Render.all(); })); }
    if(o&&o.type==="text"){
      q("cx-font").onchange=e=>{ const v=e.target.value.trim(); if(!v)return; Fuentes.cargar(v).then(()=>{ o.font=v; guardar("Fuente"); pedir(); }); };
      const tam=v=>{ v=Math.max(6,Math.min(999,Math.round(v))); if(!v||v===o.size)return; E.Texto.aMano(o,v); guardar("Tamaño"); };
      q("cx-size").onchange=e=>{ tam(+e.target.value); e.target.blur(); };
      q("cx-size").onkeydown=e=>{ if(e.key==="Enter")e.target.blur(); };
      q("cx-color").appendChild(E.Color.swatchBtn(o.color,false,v=>{
        if(editando()&&E.Input.colorMarcado&&E.Input.colorMarcado(v))return;   // lo marcado, como la barra de formato
        o.color=v; if(o.colorG)o.colorG.on=false; E.Render.all(); if(editando()&&E.Input.restilar)E.Input.restilar(); }));
    }
    if(o&&o.type==="shape"){
      if(q("cx-relleno"))q("cx-relleno").appendChild(E.Color.swatchBtn(o.fill.type==="gradient"?deep(o.fill):o.fill.c1,true,v=>{
        if(typeof v==="string")Object.assign(o.fill,{type:"solid",c1:v}); else o.fill=v; E.Render.all(); }));
      const cb=q("cx-borde")||q("cx-trazo");
      if(cb)cb.appendChild(E.Color.swatchBtn(o.stroke.c,false,v=>{ o.stroke.c=v; if(q("cx-borde")&&!o.stroke.w)o.stroke.w=4; E.Render.all(); }));
      if(q("cx-grosor"))q("cx-grosor").onchange=e=>{ o.stroke.w=Math.max(o.shape==="trazo"?1:0,+e.target.value||0); e.target.blur(); guardar("Grosor"); };
    }
    if(o&&o.type==="icon")q("cx-icono").appendChild(E.Color.swatchBtn(o.color,false,v=>{ o.color=v; E.Render.all(); }));
    const gt=q("cx-gtipo"); if(gt)gt.onchange=()=>{ const v=gt.value; gt.blur(); rehacerCon(c=>c.op.tipo=v,"Tipo de gráfico"); };
    el.querySelectorAll("input[type=number]").forEach(i=>i.addEventListener("blur",()=>setTimeout(pedir,0)));
  }

  /* con el texto abierto, N/I/S van a lo marcado: la barra del editor en el lugar ya sabe hacerlo */
  const enEditor=f=>{ const b=document.querySelector(`#barra-texto [data-f="${f}"]`); if(b){ b.click(); return true; } return false; };
  el.addEventListener("pointerdown",e=>{ if(editando()&&!e.target.closest("input,label"))e.preventDefault(); });   // no robar el foco al texto
  el.addEventListener("click",e=>{
    const b=e.target.closest("[data-cx]"); if(!b)return;
    const k=b.dataset.cx, o=sel().length===1?sel()[0]:null;
    if(k==="paginas")return E.Avz&&E.Avz.vistaPaginas&&E.Avz.vistaPaginas.abrir();
    if(k==="animar")return E.Avz.animar.abrirPanel(sel().length?"elemento":"pagina");
    if(k==="bloquear"||k==="agrupar"||k==="desagrupar"||k==="recortar")return ejecutar(k);
    if(k==="reemplazar")return ejecutar("reemplazar-foto");
    if(k==="fondo")return ejecutar("quitar-fondo");
    if(k==="celdas"){ const s=sel(); return E.Avz.celdas&&E.Avz.celdas.abrir(s[0].groupId,0,0); }
    if(k==="datos"){ const s=sel(); return E.Avz.editarDatos(compDe(s),s[0].groupId); }
    if(k==="fila")return rehacerCon(c=>{ const n=Math.max(...c.filas.map(f=>f.length)); c.filas.push(Array(n).fill("")); },"Añadir fila");
    if(k==="col")return rehacerCon(c=>c.filas.forEach(f=>f.push("")),"Añadir columna");
    if(k==="cab")return rehacerCon(c=>c.op.encabezado=!c.op.encabezado,"Encabezado de la tabla");
    if(k==="alt")return rehacerCon(c=>c.op.alternas=!c.op.alternas,"Filas alternas");
    if(k==="valores")return rehacerCon(c=>c.op.valores=!c.op.valores,"Valores del gráfico");
    if(k==="voltear")return abrirPop(b,[["voltear-h","Horizontal","Mayús+H"],["voltear-v","Vertical","Mayús+V"]]);
    if(k==="posicion")return abrirPop(b,[["al-frente","Al frente"],["adelante","Adelante"],["atras","Atrás"],["al-fondo","Al fondo"],null,
      ["pag-izq","Izquierda"],["pag-centro","Centro"],["pag-der","Derecha"],["pag-arriba","Arriba"],["pag-medio","Medio"],["pag-abajo","Abajo"]]);
    if(k==="opacidad")return abrirOpacidad(b);
    if(!o||o.type!=="text")return;
    if(k==="w"||k==="i"||k==="u"){
      if(editando()&&enEditor(k))return;
      if(k==="w")o.weight=(o.weight||400)>=600?400:700; else if(k==="i")o.italic=!o.italic; else o.underline=!o.underline;
      return guardar(k==="w"?"Negrita":k==="i"?"Cursiva":"Subrayado");
    }
    if(k==="menos"||k==="mas"){
      if(editando()&&enEditor(k)){ E.History.snap("Tamaño"); return pedir(); }
      const paso=o.size>=48?4:o.size>=24?2:1; E.Texto.aMano(o,o.size+(k==="mas"?paso:-paso)); return guardar("Tamaño");
    }
    if(k==="alinear"){ const i=ALIN.findIndex(a=>a[0]===(o.align||"left")); o.align=ALIN[(i+1)%ALIN.length][0]; return guardar("Alinear"); }
    if(k==="lista")return lista(esLista("numeros")()?"numeros":"vinetas");
    if(k==="upper"){ o.upper=!o.upper; return guardar("Mayúsculas"); }
    if(k==="efectos"){ const rp=$("#rightpanel"); const t=rp&&[...rp.querySelectorAll(".p-title")].find(x=>/sombra|efecto|contorno/i.test(x.textContent))||rp&&rp.querySelector("#t-shadow");
      if(t){ t.scrollIntoView({block:"start",behavior:"smooth"}); const c=t.closest(".row,div")||t; c.classList.add("ac-cx-resalte"); setTimeout(()=>c.classList.remove("ac-cx-resalte"),1200); } }
  });

  /* ---- ventanitas: voltear, posición y transparencia ---- */
  function cerrarPop(){ if(pop){ pop.remove(); pop=null; document.removeEventListener("pointerdown",fuera,true); } }
  function fuera(e){ if(pop&&!pop.contains(e.target)&&!e.target.closest("#ac-contexto [aria-expanded=true]"))cerrarPop(); }
  function ubicar(ancla){ const r=ancla.getBoundingClientRect(), w=pop.offsetWidth;
    pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+"px"; pop.style.top=(r.bottom+6)+"px"; }
  function abrirPop(ancla,items){
    const ya=pop&&pop.dataset.de===ancla.dataset.cx; cerrarPop(); if(ya)return;
    pop=document.createElement("div"); pop.className="ac-cx-pop"; pop.dataset.de=ancla.dataset.cx; pop.setAttribute("role","menu");
    let h="", grupo=[];
    const vaciar=()=>{ if(grupo.length)h+=`<div class="ac-rejilla ac-rejilla--${grupo.length>3?3:2}">${grupo.join("")}</div>`; grupo=[]; };
    items.forEach(it=>{ if(!it){ vaciar(); h+=`<div class="ac-cx-pop-tit">Alinear a la página</div>`; return; }
      const a=ACCIONES.find(x=>x.id===it[0]); const ok=a&&a.cuando();
      grupo.push(`<button type="button" role="menuitem" data-id="${it[0]}" ${ok?"":"disabled"} title="${esc(it[1]+(a&&a.atajo?" ("+tecla(a.atajo)+")":""))}">${a?ic(a.icono):""}<span>${esc(it[1])}</span></button>`); });
    vaciar();
    if(ancla.dataset.cx==="posicion")h=`<div class="ac-cx-pop-tit">Orden</div>`+h;
    pop.innerHTML=h; document.body.appendChild(pop); ubicar(ancla);
    pop.addEventListener("click",e=>{ const b=e.target.closest("[data-id]"); if(!b||b.disabled)return; ejecutar(b.dataset.id); cerrarPop(); });
    setTimeout(()=>document.addEventListener("pointerdown",fuera,true),0);
  }
  function abrirOpacidad(ancla){
    const ya=pop&&pop.dataset.de==="opacidad"; cerrarPop(); if(ya)return;
    const objs=libres(); if(!objs.length)return;
    const v=Math.round((objs[0].opacity??1)*100);
    pop=document.createElement("div"); pop.className="ac-cx-pop ac-cx-pop--opac"; pop.dataset.de="opacidad";
    pop.innerHTML=`<label class="ac-cx-pop-tit" for="cx-opac">Transparencia</label><div class="ac-cx-opac"><input id="cx-opac" type="range" min="0" max="100" value="${v}"><input id="cx-opac-n" type="number" min="0" max="100" value="${v}" aria-label="Opacidad en por ciento"></div>`;
    document.body.appendChild(pop); ubicar(ancla);
    const r=pop.querySelector("#cx-opac"), n=pop.querySelector("#cx-opac-n");
    const poner=(x,fin)=>{ x=Math.max(0,Math.min(100,Math.round(+x||0))); r.value=n.value=x; objs.forEach(o=>o.opacity=x/100); E.Render.all(); if(fin){ E.History.snap("Transparencia"); E.Props.refresh(); } };
    r.oninput=()=>poner(r.value,false); r.onchange=()=>poner(r.value,true); n.onchange=()=>poner(n.value,true);
    setTimeout(()=>document.addEventListener("pointerdown",fuera,true),0);
  }

  /* se repinta cuando cambia lo elegido o lo que muestra (una firma, a lo sumo una vez por cuadro) */
  const _ov=E.Render.overlay; E.Render.overlay=function(){ const r=_ov.apply(this,arguments); pedir(); return r; };
  const _sn=E.History.snap; E.History.snap=function(){ const r=_sn.apply(this,arguments); pedir(); return r; };
  ["undo","redo"].forEach(k=>{ const f=E.History[k]; if(f)E.History[k]=function(){ const r=f.apply(this,arguments); pedir(); return r; }; });
  document.addEventListener("selectionchange",pedir);
  addEventListener("resize",cerrarPop);
  pedir();
  return {pintar,pedir};
})();

/* ---------------------------------------------------------- comentarios (2026-12-18)
   Como en Canva: un comentario se ancla a un elemento (o a un punto de la página) y lleva su hilo de respuestas; se
   resuelve y se reabre. Viven en su propia clave del almacén, que el servidor FUSIONA por id (FUSION de E.Store): dos
   personas que comentan a la vez no se pisan, y cada respuesta es un elemento aparte (`padre`) por la misma razón. Lo
   que escriben otras pantallas llega preguntando por la versión de la clave (unos bytes) y trayendo solo lo que cambió.
   Los pines van en #ovl, en px de pantalla: no son parte de la pieza y no salen en el PNG ni en el SVG. */
const Comentarios=(()=>{
  const K="identidad_editor_comentarios_v1", DEDO=matchMedia("(pointer:coarse)");
  let verResueltos=false, pop=null, capa=null, vistos=null, punto=null;
  const pines=new Map();
  const todos=()=>{ try{ const a=JSON.parse(E.Store.get(K)); return Array.isArray(a)?a.filter(c=>c&&c.id):[]; }catch(_){ return []; } };
  const pieza=()=>E.Ediciones&&E.Ediciones.actual;
  const pagina=()=>{ const e=pieza(); return e&&e.paginas&&e.paginas[e.pag]; };
  const deLaPieza=()=>{ const e=pieza(); return e?todos().filter(c=>c.ed===e.id):[]; };
  const raices=()=>deLaPieza().filter(c=>!c.padre).sort((a,b)=>a.fecha-b.fecha);
  const respuestas=id=>deLaPieza().filter(c=>c.padre===id).sort((a,b)=>a.fecha-b.fecha);
  const marca=c=>Math.max(+c.mod||0,+c.fecha||0);
  function autor(){ try{ return (localStorage.getItem("estudio_autor")||localStorage.getItem("qillqa_nombre")||"").trim(); }catch(_){ return ""; } }
  function fijarAutor(n){ try{ localStorage.setItem("estudio_autor",n); }catch(_){} }
  const iniciales=n=>String(n||"?").trim().split(/\s+/).slice(0,2).map(p=>p[0]||"").join("").toUpperCase()||"?";
  function hace(t){
    const m=Math.round((Date.now()-t)/60000), f=new Date(t), hoy=new Date(), ayer=new Date(Date.now()-864e5);
    const hora=f.toLocaleTimeString("es-PE",{hour:"2-digit",minute:"2-digit"});
    if(m<1)return "ahora";
    if(m<60)return "hace "+m+" min";
    if(f.toDateString()===hoy.toDateString())return "hoy, "+hora;
    if(f.toDateString()===ayer.toDateString())return "ayer, "+hora;
    return f.toLocaleDateString("es-PE",{day:"numeric",month:"short"})+", "+hora;
  }
  function guardar(a){ E.Store.set(K,JSON.stringify(a)); repintar(); }
  /* dónde va el pin: en la esquina de arriba a la derecha de su elemento (lo sigue si se mueve) o en su punto */
  function ancla(c){ const o=c.obj&&E.State.byId(c.obj); return o&&!o.hidden?{x:o.x+o.w,y:o.y}:{x:+c.x||0,y:+c.y||0}; }
  function enPantalla(a){ const ovl=$("#ovl"), r=ovl?ovl.getBoundingClientRect():{left:0,top:0}, p=E.View.docToScreen(a.x,a.y);
    return {x:r.left+p.x,y:r.top+p.y}; }

  /* ---- los pines de la página ---- */
  function pintarPines(){
    const ovl=$("#ovl"); if(!ovl)return;
    if(!capa){ capa=document.createElement("div"); capa.className="ac-pines"; ovl.appendChild(capa); }
    const pg=pagina(), lista=pg?raices().filter(c=>c.pg===pg.id&&(verResueltos||!c.resuelto)):[], ids=new Set(lista.map(c=>c.id));
    pines.forEach((b,id)=>{ if(!ids.has(id)){ b.remove(); pines.delete(id); } });
    const t=DEDO.matches?40:28, abierto=pop&&pop.dataset.hilo;
    lista.forEach(c=>{
      let b=pines.get(c.id);
      if(!b){ b=document.createElement("button"); b.type="button"; b.className="ac-pin"; b.dataset.c=c.id;
        b.onclick=ev=>{ ev.stopPropagation(); pop&&pop.dataset.hilo===c.id?cerrar():abrirHilo(c.id); };
        capa.appendChild(b); pines.set(c.id,b); }
      const n=respuestas(c.id).length, txt=iniciales(c.autor);
      if(b.textContent!==txt)b.textContent=txt;
      b.setAttribute("aria-label","Comentario de "+(c.autor||"alguien")+(n?", "+n+(n===1?" respuesta":" respuestas"):"")+": "+c.texto);
      b.title=(c.autor||"")+": "+c.texto;
      b.classList.toggle("ac-pin--resuelto",!!c.resuelto); b.classList.toggle("on",abierto===c.id);
      const p=E.View.docToScreen(ancla(c).x,ancla(c).y);
      b.style.transform=`translate(${Math.round(p.x)}px,${Math.round(p.y-t)}px)`;
    });
  }
  function insignia(){
    const b=document.querySelector('#rail .rail-btn[data-k="com"]'); if(!b)return;
    const n=raices().filter(c=>!c.resuelto).length; let s=b.querySelector(".ac-insignia");
    if(!n){ if(s)s.remove(); return; }
    if(!s){ s=document.createElement("span"); s.className="ac-insignia"; s.setAttribute("aria-hidden","true"); b.appendChild(s); }
    s.textContent=n>99?"99+":String(n);
    b.setAttribute("aria-label","Comentarios ("+n+" abiertos)");
  }
  function repintar(){
    pintarPines(); insignia();
    if(E.Panels.panelActual&&E.Panels.panelActual()==="com")E.Panels.paint();
    if(pop&&pop.dataset.hilo){                      // un hilo abierto se pone al día sin perder lo que se escribe
      const ta=pop.querySelector("textarea"), v=ta?ta.value:"", foco=document.activeElement===ta;
      if(!deLaPieza().some(c=>c.id===pop.dataset.hilo)){ cerrar(); return; }
      abrirHilo(pop.dataset.hilo,{conservar:true});
      const nt=pop&&pop.querySelector("textarea"); if(nt){ nt.value=v; if(foco)nt.focus(); }
    }
  }

  /* ---- la tarjeta de un hilo (o de uno nuevo) ---- */
  function cerrar(){ if(!pop)return; pop.remove(); pop=null; document.removeEventListener("pointerdown",fuera,true); pintarPines(); }
  function fuera(e){ if(pop&&!pop.contains(e.target)&&!(e.target.closest&&e.target.closest(".ac-pin")))cerrar(); }
  function ubicar(a){
    const p=enPantalla(a), r=pop.getBoundingClientRect(), W=innerWidth, H=innerHeight;
    let x=p.x+14, y=p.y-24;
    if(x+r.width>W-8)x=p.x-r.width-14;
    pop.style.left=Math.max(8,Math.min(x,W-r.width-8))+"px";
    pop.style.top=Math.max(8,Math.min(y,H-r.height-8))+"px";
  }
  function mensaje(m,yo){
    return `<div class="ac-hilo__msg"><span class="ac-av" aria-hidden="true">${esc(iniciales(m.autor))}</span><div class="ac-hilo__cuerpo">`+
      `<div class="ac-hilo__quien"><b>${esc(m.autor||"Sin nombre")}</b><time datetime="${new Date(m.fecha).toISOString()}">${esc(hace(m.fecha))}</time>`+
      (m.padre&&yo&&m.autor===yo?`<button type="button" class="ac-hilo__quitar" data-quitar="${esc(m.id)}">Borrar</button>`:"")+`</div>`+
      `<p>${esc(m.texto).replace(/\n/g,"<br>")}</p></div></div>`;
  }
  function tarjeta({titulo,mensajes,placeholder,boton,raiz}){
    const yo=autor();
    return `<div class="ac-hilo__cab"><b>${esc(titulo)}</b>`+
      (raiz?`<button type="button" class="ac-hilo__ic" data-h="resolver" aria-pressed="${!!raiz.resuelto}" title="${raiz.resuelto?"Reabrir":"Resolver"}" aria-label="${raiz.resuelto?"Reabrir el comentario":"Resolver el comentario"}">${ic("hecho")}</button>`:"")+
      (raiz&&yo&&raiz.autor===yo?`<button type="button" class="ac-hilo__ic" data-h="borrar" title="Borrar el comentario" aria-label="Borrar el comentario y sus respuestas">${ic("papelera")}</button>`:"")+
      `<button type="button" class="ac-hilo__ic" data-h="cerrar" title="Cerrar (Esc)" aria-label="Cerrar">${ic("cerrar")}</button></div>`+
      (mensajes.length?`<div class="ac-hilo__lista">${mensajes.map(m=>mensaje(m,yo)).join("")}</div>`:"")+
      `<form class="ac-hilo__form">`+
      (yo?"":`<input class="ac-hilo__nombre" name="nombre" placeholder="Tu nombre (se pide una vez)" autocomplete="name" maxlength="80" aria-label="Tu nombre">`)+
      `<textarea name="texto" rows="${mensajes.length?2:3}" placeholder="${esc(placeholder)}" maxlength="2000" aria-label="${esc(placeholder)}"></textarea>`+
      `<div class="ac-hilo__pie"><kbd>${esc(tecla("Ctrl+Intro"))}</kbd><button type="submit" class="ac-hilo__enviar">${esc(boton)}</button></div></form>`;
  }
  function crearPop(etiqueta){
    cerrar(); pop=document.createElement("div"); pop.className="ac-hilo"; pop.setAttribute("role","dialog"); pop.setAttribute("aria-label",etiqueta);
    pop.addEventListener("keydown",e=>{ if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); cerrar(); } });
    pop.addEventListener("pointerdown",e=>e.stopPropagation());
    document.body.appendChild(pop); return pop;
  }
  function abrirHilo(id,{conservar}={}){
    const c=deLaPieza().find(x=>x.id===id); if(!c)return;
    const resp=respuestas(id);
    if(!conservar||!pop){ crearPop("Comentario de "+(c.autor||"alguien")); }
    pop.dataset.hilo=id;
    pop.innerHTML=tarjeta({titulo:c.resuelto?"Comentario resuelto":"Comentario",mensajes:[c,...resp],
      placeholder:c.resuelto?"Responder (lo reabre)":"Responder",boton:"Responder",raiz:c});
    ubicar(ancla(c)); conectar({padre:c},!conservar); pintarPines();
    const l=pop.querySelector(".ac-hilo__lista"); if(l)l.scrollTop=l.scrollHeight;
  }
  function nuevo(a){
    if(!pieza()||!pagina())return avisar("Abre una pieza para comentarla.");
    crearPop("Nuevo comentario");
    pop.innerHTML=tarjeta({titulo:"Nuevo comentario",mensajes:[],placeholder:"Escribe un comentario",boton:"Comentar"});
    ubicar(a); conectar({nuevo:a},true);
  }
  function conectar(ctx,enfocar){
    const f=pop.querySelector("form"), ta=f.elements.texto, nom=f.elements.nombre;
    pop.querySelectorAll("[data-h]").forEach(b=>b.onclick=()=>{
      const h=b.dataset.h; if(h==="cerrar")cerrar(); else if(h==="resolver")resolver(ctx.padre.id); else if(h==="borrar")borrarHilo(ctx.padre.id); });
    pop.querySelectorAll("[data-quitar]").forEach(b=>b.onclick=()=>quitar(b.dataset.quitar));
    ta.addEventListener("keydown",e=>{ if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); f.requestSubmit(); } });
    f.onsubmit=ev=>{
      ev.preventDefault(); const texto=ta.value.trim();
      if(nom){ const n=nom.value.trim(); if(!n){ nom.focus(); return; } fijarAutor(n); }
      if(!texto){ ta.focus(); return; }
      const t=Date.now(), e=pieza(), pg=pagina(); if(!e||!pg)return;
      const c={id:"c"+t.toString(36)+uid(),ed:e.id,pg:ctx.padre?ctx.padre.pg:pg.id,texto,autor:autor(),fecha:t,mod:t};
      if(ctx.padre)c.padre=ctx.padre.id;
      else Object.assign(c,{x:Math.round(ctx.nuevo.x),y:Math.round(ctx.nuevo.y),obj:ctx.nuevo.obj||null,resuelto:false});
      const a=todos(); a.push(c);
      if(ctx.padre&&ctx.padre.resuelto){ const r=a.find(x=>x.id===ctx.padre.id); if(r){ r.resuelto=false; r.mod=t; } }   // responder reabre
      E.Store.set(K,JSON.stringify(a));
      abrirHilo(ctx.padre?ctx.padre.id:c.id); repintar();
      const nt=pop&&pop.querySelector("textarea"); if(nt)nt.focus();
    };
    if(enfocar)setTimeout(()=>{ document.addEventListener("pointerdown",fuera,true); (nom&&!nom.value?nom:ta).focus(); },0);
    else document.addEventListener("pointerdown",fuera,true);
  }
  function resolver(id){
    const a=todos(), c=a.find(x=>x.id===id); if(!c)return;
    c.resuelto=!c.resuelto; c.mod=Date.now(); E.Store.set(K,JSON.stringify(a));
    if(c.resuelto){ cerrar(); avisar("Comentario resuelto: está en «Resueltos» del panel Comentarios"); repintar(); }
    else { repintar(); abrirHilo(id); }
  }
  function borrarHilo(id){
    if(!confirm("¿Borrar el comentario y sus respuestas?"))return;
    const fuera_=new Set([id,...respuestas(id).map(r=>r.id)]);
    fuera_.forEach(i=>E.Store.borrarElemento(K,i));
    cerrar(); guardar(todos().filter(c=>!fuera_.has(c.id)));
  }
  function quitar(id){
    const c=todos().find(x=>x.id===id); E.Store.borrarElemento(K,id);
    E.Store.set(K,JSON.stringify(todos().filter(x=>x.id!==id)));
    if(c&&c.padre)abrirHilo(c.padre); repintar();
  }
  /* «Comentar»: sobre lo elegido (anclado a él si es uno solo), en el punto del clic derecho o en el centro */
  function comentar(p){
    const s=sel();
    if(s.length&&!p){ const b=marco(s); return nuevo({x:b.x+b.w,y:b.y,obj:s.length===1?s[0].id:null}); }
    const d=st().doc; nuevo(p||{x:d.w/2,y:d.h/2});
  }
  document.addEventListener("contextmenu",e=>{
    const ovl=$("#ovl"); if(!ovl||!E.View)return;
    const r=ovl.getBoundingClientRect(), o=E.View.docToScreen(0,0), z=E.View.zoom||1;
    punto={x:(e.clientX-r.left-o.x)/z,y:(e.clientY-r.top-o.y)/z,t:Date.now()};
  },true);
  const puntoMenu=()=>{ const p=punto; punto=null; return p&&Date.now()-p.t<20000?{x:p.x,y:p.y}:null; };

  /* ---- el panel ---- */
  function pintarPanel(lp){
    const e=pieza(), rs=raices(), abiertos=rs.filter(c=>!c.resuelto), resueltos=rs.filter(c=>c.resuelto);
    const lista=verResueltos?resueltos:abiertos, pags=e?e.paginas:[], porPag=new Map();
    lista.forEach(c=>{ const i=pags.findIndex(p=>p&&p.id===c.pg); if(!porPag.has(i))porPag.set(i,[]); porPag.get(i).push(c); });
    lp.innerHTML=`<div class="p-title">Comentarios</div>`+
      `<button type="button" class="btn ac-com-nuevo" data-nuevo>${ic("comentario")}<span>${haySel()?"Comentar lo elegido":"Comentar en esta página"}</span></button>`+
      `<div class="ac-com-filtro" role="group" aria-label="Qué comentarios ver">`+
        `<button type="button" data-f="0" aria-pressed="${!verResueltos}">Abiertos <span>${abiertos.length}</span></button>`+
        `<button type="button" data-f="1" aria-pressed="${verResueltos}">Resueltos <span>${resueltos.length}</span></button></div>`+
      (!e?`<p class="ac-com-vacio">Abre una pieza para ver sus comentarios.</p>`:lista.length?[...porPag.keys()].sort((a,b)=>a-b).map(i=>
        `<div class="ac-com-pag">${i<0?"Página quitada":"Página "+(i+1)+(pags[i].nombre?" · "+esc(pags[i].nombre):"")}</div>`+
        porPag.get(i).map(c=>{ const n=respuestas(c.id).length;
          return `<button type="button" class="ac-com-item${e.pag===i?" ac-com-item--aqui":""}" data-c="${esc(c.id)}" data-i="${i}">`+
            `<span class="ac-com-quien"><span class="ac-av" aria-hidden="true">${esc(iniciales(c.autor))}</span><b>${esc(c.autor||"Sin nombre")}</b><time>${esc(hace(c.fecha))}</time></span>`+
            `<span class="ac-com-texto">${esc(c.texto)}</span>`+(n?`<span class="ac-com-resp">${n} ${n===1?"respuesta":"respuestas"}</span>`:"")+`</button>`; }).join("")).join("")
      :`<p class="ac-com-vacio">${verResueltos?"No hay comentarios resueltos.":"Aún no hay comentarios en esta pieza. Elige algo del diseño y pulsa «Comentar», o usa "+esc(tecla("Ctrl+Alt+M"))+"."}</p>`);
    lp.querySelector("[data-nuevo]").onclick=()=>comentar();
    lp.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{ verResueltos=b.dataset.f==="1"; repintar(); });
    lp.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{
      const i=+b.dataset.i, id=b.dataset.c, e2=pieza();
      if(e2&&i>=0&&i!==e2.pag)E.Ediciones.irPagina(i);
      requestAnimationFrame(()=>abrirHilo(id)); });
  }
  E.Panels.registrar("com","Comentarios","comentario",pintarPanel);

  /* ---- lo que comentan las otras pantallas ---- */
  async function traer(){
    if(document.visibilityState==="hidden"||!pieza()||!(E.Store.servidorActivo&&E.Store.servidorActivo()))return;
    let v=null;
    try{ const r=await fetch("api/almacen-version?"+new URLSearchParams({clave:K}),{cache:"no-store"}); if(r.ok)v=await r.json(); }catch(_){ }
    if(!v||!v.ok)return;
    const mods=v.mods||{}, m=new Map(todos().map(c=>[c.id,c]));
    const pedir=Object.keys(mods).filter(id=>!m.has(id)||+mods[id]>marca(m.get(id)));
    const idos=vistos?[...vistos].filter(id=>!(id in mods)&&m.has(id)):[];   // estaban en el servidor y ya no: los borró alguien
    vistos=new Set(Object.keys(mods));
    if(!pedir.length&&!idos.length)return;
    const llegan=await Promise.all(pedir.slice(0,60).map(id=>
      fetch("api/almacen-edicion?"+new URLSearchParams({clave:K,id}),{cache:"no-store"})
        .then(r=>r.ok?r.json():null).then(j=>j&&j.edicion).catch(()=>null)));
    const a=todos().filter(c=>!idos.includes(c.id));
    llegan.forEach(c=>{ if(!c||!c.id)return; const i=a.findIndex(x=>x.id===c.id);
      if(i<0)a.push(c); else if(marca(c)>marca(a[i]))a[i]=c; });
    guardar(a);
  }
  setInterval(traer,20000);
  document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible")traer(); });
  addEventListener("almacen:fusion",e=>{ if(e.detail&&e.detail.clave===K)repintar(); });
  addEventListener("resize",()=>{ if(pop)cerrar(); });
  /* el pin sigue a su elemento: se recoloca cuando se pinta el lienzo, la selección o la vista (zoom, desplazamiento);
     `all` no pasa por `overlay` (deshacer, lo que llega de otra pantalla), así que se engancha aparte, a un cuadro */
  let cuadro=0; const pedirPines=()=>{ if(!cuadro)cuadro=requestAnimationFrame(()=>{ cuadro=0; try{ pintarPines(); }catch(_){} }); };
  const _ov=E.Render.overlay; E.Render.overlay=function(){ const r=_ov.apply(this,arguments); try{ pintarPines(); }catch(_){} return r; };
  const _all=E.Render.all; E.Render.all=function(){ const r=_all.apply(this,arguments); pedirPines(); return r; };
  if(E.View.apply){ const _ap=E.View.apply; E.View.apply=function(){ const r=_ap.apply(this,arguments); pedirPines(); return r; }; }
  setTimeout(()=>{ insignia(); pintarPines(); },0);
  return {comentar,puntoMenu,abrirHilo,cerrar,autor,repintar,traer,todos,abierto:()=>!!pop};
})();

/* ---------------------------------------------------------- historial de versiones (2026-12-18)
   Fotos fijas de la pieza entera, como el «historial de versiones» de Canva: se guardan solas (al abrir la pieza y
   cada diez minutos de trabajo) o con nombre, se ven página por página y se restauran o se abren como copia. Van al
   servidor (api/version, de ruray), NO al almacén: el arranque se trae todas sus claves y cada versión repetiría las
   fotos. Por eso cada foto viaja como «@img:<sha256>» y solo las que el servidor no tiene (409 `faltan`).
   Restaurar es un guardado normal de la pieza: la pestaña da por conocido todo lo de ahora (anotarBase), así lo que
   la versión no trae se borra, y cada capa restaurada lleva la hora de ahora (`mod`), así gana a la copia viva y
   vuelve aunque alguien la hubiera borrado. */
function sha256(m){        // por si la página no es un contexto seguro (http por la red local): ahí no hay crypto.subtle
  const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,
    0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,
    0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,
    0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,
    0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const l=m.length, n=((l+9+63)>>6)<<6, b=new Uint8Array(n); b.set(m); b[l]=0x80;
  const dv=new DataView(b.buffer); dv.setUint32(n-4,(l*8)>>>0); dv.setUint32(n-8,Math.floor(l/0x20000000));
  const w=new Uint32Array(64), ro=(x,k)=>(x>>>k)|(x<<(32-k));
  for(let i=0;i<n;i+=64){
    for(let t=0;t<16;t++)w[t]=dv.getUint32(i+t*4);
    for(let t=16;t<64;t++){ const a=w[t-15], c=w[t-2];
      w[t]=(w[t-16]+(ro(a,7)^ro(a,18)^(a>>>3))+w[t-7]+(ro(c,17)^ro(c,19)^(c>>>10)))|0; }
    let [a,b2,c,d,e,f,g,h]=H;
    for(let t=0;t<64;t++){
      const t1=(h+(ro(e,6)^ro(e,11)^ro(e,25))+((e&f)^(~e&g))+K[t]+w[t])|0, t2=((ro(a,2)^ro(a,13)^ro(a,22))+((a&b2)^(a&c)^(b2&c)))|0;
      h=g; g=f; f=e; e=(d+t1)|0; d=c; c=b2; b2=a; a=(t1+t2)|0; }
    H[0]=(H[0]+a)|0; H[1]=(H[1]+b2)|0; H[2]=(H[2]+c)|0; H[3]=(H[3]+d)|0; H[4]=(H[4]+e)|0; H[5]=(H[5]+f)|0; H[6]=(H[6]+g)|0; H[7]=(H[7]+h)|0;
  }
  return H.map(x=>(x>>>0).toString(16).padStart(8,"0")).join("");
}
const Versiones=(()=>{
  const AUTO_MS=10*60e3;
  let disponible=null, sucio=false, ultima=0, guardando=null, vista=null, elegida=null, pagVista=0;
  const abiertas=new Set(), huellas=new Map(), cache=new Map();
  const pieza=()=>E.Ediciones&&E.Ediciones.actual;
  const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
  async function sha(s){
    let h=huellas.get(s); if(h)return h;
    const bytes=new TextEncoder().encode(s);
    h=(window.crypto&&crypto.subtle)?hex(await crypto.subtle.digest("SHA-256",bytes)):sha256(bytes);
    huellas.set(s,h); return h;
  }
  async function empacar(x,imgs){
    if(typeof x==="string"){
      if(x.length>2048&&x.startsWith("data:")){ const h=await sha(x); imgs[h]=x; return "@img:"+h; }
      return x; }
    if(Array.isArray(x)){ const o=new Array(x.length); for(let i=0;i<x.length;i++)o[i]=await empacar(x[i],imgs); return o; }
    if(x&&typeof x==="object"){ const o={}; for(const k in x)o[k]=await empacar(x[k],imgs); return o; }
    return x;
  }
  async function enviar(cuerpo){
    const r=await fetch("api/version",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(cuerpo)});
    let j=null; try{ j=await r.json(); }catch(_){ }
    return {estado:r.status,j:j||{}};
  }
  /* guarda una versión de la pieza abierta; null si el servidor aún no tiene el historial (404) */
  function guardar({nombre="",auto=false,motivo=""}={}){
    const e=pieza(); if(!e||disponible===false)return Promise.resolve(null);
    if(guardando)return guardando.then(()=>guardar({nombre,auto,motivo}));
    guardando=(async()=>{
      try{
        E.Ediciones.sincronizar();
        const imgs={}, paginas=await empacar(e.paginas,imgs);
        const cuerpo={ed:e.id,version:{paginas,nombre,auto,motivo,autor:Comentarios.autor(),edicion_nombre:e.nombre||""}};
        let r=await enviar(cuerpo);
        if(r.estado===409&&Array.isArray(r.j.faltan)){
          cuerpo.imagenes={}; r.j.faltan.forEach(h=>{ if(imgs[h])cuerpo.imagenes[h]=imgs[h]; }); r=await enviar(cuerpo); }
        if(r.estado===404||r.estado===405){ disponible=false; return null; }
        if(r.estado!==200||!r.j.ok)throw new Error(r.j.error||("el servidor respondió "+r.estado));
        disponible=true; sucio=false; ultima=Date.now(); return r.j.version;
      } finally{ guardando=null; }
    })();
    return guardando;
  }
  /* solas: una al abrir cada pieza (si cambió desde la última, el servidor no repite) y otra cada diez minutos de trabajo */
  const _sn=E.History.snap; E.History.snap=function(etq,ajeno){ const r=_sn.apply(this,arguments); if(!ajeno)sucio=true; return r; };
  setInterval(()=>{
    const e=pieza(); if(!e||disponible===false||document.visibilityState==="hidden")return;
    if(!abiertas.has(e.id)){ abiertas.add(e.id); ultima=Date.now(); sucio=false;
      setTimeout(()=>guardar({auto:true,motivo:"Al abrir"}).catch(()=>{}),800); return; }
    if(sucio&&Date.now()-ultima>=AUTO_MS)guardar({auto:true}).catch(()=>{});
  },5000);
  document.addEventListener("visibilitychange",()=>{
    if(document.visibilityState==="hidden"&&sucio&&pieza()&&disponible!==false&&Date.now()-ultima>60e3)guardar({auto:true}).catch(()=>{}); });

  /* ---- la ventana del historial ---- */
  const hora=t=>new Date(t).toLocaleTimeString("es-PE",{hour:"2-digit",minute:"2-digit"});
  function dia(t){ const f=new Date(t), hoy=new Date(), ayer=new Date(Date.now()-864e5);
    if(f.toDateString()===hoy.toDateString())return "Hoy";
    if(f.toDateString()===ayer.toDateString())return "Ayer";
    const s=f.toLocaleDateString("es-PE",{weekday:"long",day:"numeric",month:"long"}); return s[0].toUpperCase()+s.slice(1); }
  const queEs=v=>v.id==="actual"?"Versión actual":v.nombre||v.motivo||(v.auto?"Guardada sola":"Versión");
  function cerrarVista(){ if(!vista)return; vista.remove(); vista=null; elegida=null; document.removeEventListener("keydown",teclasVista,true); }
  function teclasVista(e){ if(e.key==="Escape"&&vista&&!e.target.closest(".ac-ver__nombrar")){ e.preventDefault(); e.stopPropagation(); cerrarVista(); } }
  async function abrir({nombrar}={}){
    const e=pieza(); if(!e)return avisar("Abre una pieza para ver su historial.");
    cerrarVista(); Comentarios.cerrar(); E.Ediciones.sincronizar();
    vista=document.createElement("div"); vista.className="ac-ver"; vista.setAttribute("role","dialog"); vista.setAttribute("aria-modal","true");
    vista.setAttribute("aria-label","Historial de versiones de «"+(e.nombre||"la pieza")+"»");
    vista.innerHTML=`<section class="ac-ver__vista"><div class="ac-ver__cab"><b class="ac-ver__titulo"></b><span class="ac-ver__sub"></span></div>`+
      `<div class="ac-ver__lienzo"></div><div class="ac-ver__tira" role="group" aria-label="Páginas de esta versión"></div></section>`+
      `<aside class="ac-ver__lado"><div class="ac-ver__lado-cab"><b>Historial de versiones</b>`+
      `<button type="button" class="ac-ver__x" data-x title="Cerrar (Esc)" aria-label="Cerrar">${ic("cerrar")}</button></div>`+
      `<div class="ac-ver__lista" role="listbox" aria-label="Versiones"><p class="ac-ver__nota">Cargando…</p></div>`+
      `<div class="ac-ver__acciones"></div></aside>`;
    document.body.appendChild(vista);
    vista.querySelector("[data-x]").onclick=cerrarVista;
    document.addEventListener("keydown",teclasVista,true);
    const actual={id:"actual",fecha:Date.now(),autor:Comentarios.autor(),n_paginas:e.paginas.length};
    cache.set("actual",{...actual,paginas:e.paginas});
    let lista=[];
    try{
      const r=await fetch("api/versiones?"+new URLSearchParams({ed:e.id}),{cache:"no-store"});
      if(r.status===404||r.status===405)disponible=false;
      else if(r.ok){ const j=await r.json(); lista=j.versiones||[]; disponible=true; }
    }catch(_){ }
    if(!vista)return;
    pintarLista([actual,...lista]);
    elegir("actual");
    if(nombrar&&disponible)pedirNombre(null);
  }
  function pintarLista(items){
    const l=vista.querySelector(".ac-ver__lista"); let d="";
    l.innerHTML=(disponible===false?`<p class="ac-ver__nota">El historial de versiones se activa con el próximo reinicio del sistema. `+
      `Mientras tanto, la pestaña «Historial» del panel de la derecha guarda los pasos de esta sesión.</p>`:"")+
      items.map(v=>{ const g=dia(v.fecha), cab=g!==d?`<div class="ac-ver__dia">${esc(g)}</div>`:""; d=g;
        return cab+`<button type="button" role="option" class="ac-ver__item${v.nombre?" ac-ver__item--nombre":""}" data-v="${esc(v.id)}" aria-selected="false">`+
          `<span class="ac-ver__hora">${v.id==="actual"?"Ahora":esc(hora(v.fecha))}</span>`+
          `<span class="ac-ver__que">${esc(queEs(v))}</span>`+
          `<span class="ac-ver__quien">${esc([v.autor,v.n_paginas?(v.n_paginas+(v.n_paginas===1?" página":" páginas")):""].filter(Boolean).join(" · "))}</span></button>`; }).join("")+
      (disponible&&items.length===1?`<p class="ac-ver__nota">Todavía no hay versiones guardadas: se guardan solas al abrir la pieza y cada diez minutos de trabajo.</p>`:"");
    l.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>elegir(b.dataset.v));
    l.addEventListener("keydown",ev=>{
      if(ev.key!=="ArrowDown"&&ev.key!=="ArrowUp")return; ev.preventDefault();
      const bs=[...l.querySelectorAll("[data-v]")], i=bs.indexOf(document.activeElement);
      const s=bs[Math.max(0,Math.min(bs.length-1,i+(ev.key==="ArrowDown"?1:-1)))]; if(s){ s.focus(); elegir(s.dataset.v); } });
    vista._items=items;
  }
  async function cargar(id){
    if(cache.has(id))return cache.get(id);
    const e=pieza(); const r=await fetch("api/version?"+new URLSearchParams({ed:e.id,id}),{cache:"no-store"});
    if(!r.ok)throw new Error("no se pudo traer la versión ("+r.status+")");
    const v=(await r.json()).version; cache.set(id,v); return v;
  }
  async function elegir(id){
    if(!vista)return; elegida=id; pagVista=0;
    vista.querySelectorAll("[data-v]").forEach(b=>{ const on=b.dataset.v===id; b.setAttribute("aria-selected",String(on)); b.classList.toggle("on",on); });
    const item=(vista._items||[]).find(v=>v.id===id)||{};
    vista.querySelector(".ac-ver__titulo").textContent=queEs(item);
    vista.querySelector(".ac-ver__sub").textContent=id==="actual"?"Así está la pieza ahora":dia(item.fecha)+", "+hora(item.fecha)+(item.autor?" · "+item.autor:"");
    pintarAcciones(item);
    const lz=vista.querySelector(".ac-ver__lienzo"); lz.innerHTML=`<p class="ac-ver__nota">Cargando…</p>`;
    try{ const v=await cargar(id); if(!vista||elegida!==id)return; await pintarVista(v); }
    catch(err){ if(vista&&elegida===id)lz.innerHTML=`<p class="ac-ver__nota">${esc(err.message)}</p>`; }
  }
  async function lienzo(p,ancho){
    const objs=(p.objects||[]).map((o,i)=>({...o,id:o.id||("v"+i)}));
    return E.Export.renderEstado(p.doc,objs,Math.min(1,ancho/p.doc.w));
  }
  async function pintarVista(v){
    const lz=vista.querySelector(".ac-ver__lienzo"), tira=vista.querySelector(".ac-ver__tira"), pags=v.paginas||[];
    const p=pags[pagVista]; if(!p||!p.doc){ lz.innerHTML=`<p class="ac-ver__nota">Esta versión no tiene páginas.</p>`; return; }
    const c=await lienzo(p,1200); if(!vista)return;
    c.className="ac-ver__img"; c.setAttribute("role","img"); c.setAttribute("aria-label","Página "+(pagVista+1)+" de "+pags.length);
    lz.replaceChildren(c);
    if(pags.length<2){ tira.replaceChildren(); return; }
    if(tira.dataset.de!==v.id+"|"+pags.length){
      tira.dataset.de=v.id+"|"+pags.length; tira.replaceChildren();
      for(let i=0;i<pags.length;i++){
        const b=document.createElement("button"); b.type="button"; b.className="ac-ver__pag"; b.setAttribute("aria-label","Página "+(i+1));
        b.onclick=()=>{ pagVista=i; pintarVista(v); };
        tira.appendChild(b);
        if(pags[i]&&pags[i].doc)lienzo(pags[i],160).then(m=>{ m.className="ac-ver__mini"; b.replaceChildren(m); }).catch(()=>{ b.textContent=String(i+1); });
      }
    }
    [...tira.children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===pagVista)));
  }
  function pintarAcciones(item){
    const a=vista.querySelector(".ac-ver__acciones");
    if(disponible===false){ a.replaceChildren(); return; }
    a.innerHTML=item.id==="actual"
      ?`<button type="button" class="ac-ver__principal" data-a="nombrar">Guardar esta versión con nombre</button>`
      :`<button type="button" data-a="nombrar">${item.nombre?"Cambiar el nombre":"Ponerle nombre"}</button>`+
       `<button type="button" data-a="copia">Abrir como copia</button>`+
       `<button type="button" class="ac-ver__principal" data-a="restaurar">${ic("restaurar","ico--sm")}Restaurar esta versión</button>`;
    a.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{
      const k=b.dataset.a;
      if(k==="nombrar")pedirNombre(item.id==="actual"?null:item);
      else if(k==="copia")abrirCopia(item.id).catch(err=>avisar("No se pudo: "+err.message));
      else if(k==="restaurar")restaurar(item.id).catch(err=>avisar("No se pudo restaurar: "+err.message)); });
  }
  function pedirNombre(item){
    const a=vista.querySelector(".ac-ver__acciones");
    a.innerHTML=`<form class="ac-ver__nombrar"><label for="ac-ver-nombre">${item?"Nombre de la versión":"Nombre de la versión que se guarda"}</label>`+
      `<input id="ac-ver-nombre" maxlength="120" placeholder="Por ejemplo: aprobada por el despacho" value="${esc(item&&item.nombre||"")}">`+
      `<div><button type="button" data-a="no">Cancelar</button><button type="submit" class="ac-ver__principal">Guardar</button></div></form>`;
    const f=a.querySelector("form"), inp=f.querySelector("input"); inp.focus(); inp.select();
    f.querySelector('[data-a="no"]').onclick=()=>pintarAcciones(item||{id:"actual"});
    f.addEventListener("keydown",ev=>{ if(ev.key==="Escape"){ ev.preventDefault(); ev.stopPropagation(); pintarAcciones(item||{id:"actual"}); } });
    f.onsubmit=async ev=>{
      ev.preventDefault(); const nombre=inp.value.trim(); if(!nombre){ inp.focus(); return; }
      try{
        if(item){
          const r=await enviar({ed:pieza().id,id:item.id,nombre,renombrar:true}); if(!r.j.ok)throw new Error(r.j.error||r.estado);
        } else {
          const v=await guardar({nombre}); if(!v)throw new Error("el historial aún no está activo");
        }
        avisar("Versión guardada: "+nombre); abrir();
      }catch(err){ avisar("No se pudo guardar: "+err.message); }
    };
  }
  async function restaurar(id){
    const v=await cargar(id), e=pieza(); if(!v||!e)return;
    await guardar({auto:true,motivo:"Antes de restaurar"});
    E.Ediciones.sincronizar(); E.Ediciones.anotarBase(e);
    const ahora=Date.now(), pags=deep(v.paginas).map(p=>({...p,mod:ahora,objects:(p.objects||[]).map(o=>({...o,mod:ahora}))}));
    const quedan=new Set(); pags.forEach(p=>p.objects.forEach(o=>o&&o.id&&quedan.add(o.id)));
    const quitar=[]; e.paginas.forEach(p=>(p&&p.objects||[]).forEach(o=>{ if(o&&o.id&&!quedan.has(o.id))quitar.push(o.id); }));
    E.Ediciones.apuntarCapasBorradas(quitar);
    e.paginas=pags; e.mod=ahora; e.pag=-1;            // -1: irPagina no guarda el lienzo de ahora sobre lo restaurado
    E.Ediciones.irPagina(0); E.History.snap("Versión restaurada");
    cerrarVista(); Comentarios.repintar();
    avisar("Versión restaurada. La de antes quedó en el historial como «Antes de restaurar».");
  }
  async function abrirCopia(id){
    const v=await cargar(id), e=pieza(); if(!v||!e)return;
    E.Ediciones.persistir();
    const pags=deep(v.paginas).map(p=>({...p,id:"pg"+uid(),objects:(p.objects||[]).map(o=>({...o,id:uid()}))}));
    const f=new Date(v.fecha), cuando=f.toLocaleDateString("es-PE",{day:"numeric",month:"short"})+", "+hora(v.fecha);
    /* `nueva` y `persistir` copian el LIENZO en la página abierta (sincronizar): primero se suelta la pieza de ahora y
       se pone en el lienzo la página 1 de la versión; así la copia nunca se guarda con el contenido de la original */
    E.Ediciones.actual=null;
    const p0=pags[0], S=E.State.st;
    S.doc=deep(p0.doc); S.objects=deep(p0.objects||[]); S.sel=[];
    ["pal","palVar","palRoles"].forEach(k=>{ if(p0[k]!==undefined)S[k]=deep(p0[k]); });
    E.Render.all();
    const n=E.Ediciones.nueva((e.nombre||"Pieza").replace(/ \(versión .*\)$/,"")+" (versión del "+cuando+")",p0);
    n.paginas=[n.paginas[0],...pags.slice(1)]; n.pag=0; E.Ediciones.persistir(); E.Ediciones.abrir(n.id,0);
    cerrarVista(); Comentarios.repintar();
    avisar("Se abrió una copia con la versión del "+cuando+". La pieza original no cambió.");
  }
  return {abrir,guardar,cerrar:cerrarVista,disponible:()=>disponible,abierta:()=>!!vista};
})();

/* Ctrl+Alt+M comenta (como en Docs y en Canva) */
document.addEventListener("keydown",e=>{
  if(!(e.ctrlKey||e.metaKey)||!e.altKey||e.code!=="KeyM")return;
  if(E.Input.editing&&E.Input.editing())return;
  e.preventDefault(); ejecutar(haySel()?"comentar":"comentar-pagina");
});
/* Ctrl+Alt+P reproduce la pieza (como «Presentar» en Canva) */
document.addEventListener("keydown",e=>{
  if(!(e.ctrlKey||e.metaKey)||!e.altKey||e.code!=="KeyP")return;
  if(E.Input.editing&&E.Input.editing())return;
  e.preventDefault(); ejecutar("reproducir");
});

/* ---------------------------------------------------------- celular y tableta (2026-12-18)
   El estudio en un teléfono como la app de Canva (capturas del Samsung A57, 2026-12-18), y en una tableta táctil.

   Celular (≤ 760 px):  arriba, una barra corta (inicio, deshacer, rehacer, el nombre de la pieza, «…» y Descargar);
                        el lienzo ocupa todo el ancho; debajo, la píldora de páginas; abajo, una barra que se
                        desliza de lado con íconos y nombre: sin nada elegido, los paneles (Plantillas, Elementos,
                        Texto, Fotos, Marca…); con algo elegido, lo suyo (en un texto: Editar, Fuente, Tamaño,
                        Color, Formato, Efectos, Animar, Transparencia, Posición…) y «Listo» para soltarlo.
                        Cada herramienta abre una HOJA que sube desde abajo, con asa, título y ✓; el lienzo se
                        encoge encima de ella para que lo elegido siga a la vista. Los paneles de siempre
                        (#leftpanel, #rightpanel, #pagesbar) se PRESTAN a la hoja y vuelven a su sitio al cerrarla:
                        no hay una segunda copia de ningún control.
   Tableta (761 a 1366 px con dedo): la distribución de escritorio sin reglas ni barra de estado; los paneles
                        flotan sobre el lienzo en vez de quitarle ancho, y el panel Diseño se abre y se cierra.
   Las dos:             dos dedos acercan, alejan y mueven la vista; un dedo sobre el vacío mueve la vista; un toque
                        en el vacío suelta la selección y dos toques ajustan la página a la pantalla.

   ?vista=celular|tableta|pc fuerza una distribución (para probarla en el escritorio). No pinta en el lienzo ni
   cambia la pieza: llama a lo que ya existe (ACCIONES, E.Panels, E.Props, E.Color, Fuentes, E.Ediciones). */
const Movil=(()=>{
  const raiz=document.documentElement, vp=$("#viewport"), stage=$("#stage"), app=$("#app");
  if(!vp||!stage||!app)return {modo:()=>"pc"};
  const MQ_CEL=matchMedia("(max-width:760px)"), MQ_TAB=matchMedia("(min-width:761px) and (max-width:1366px) and (pointer:coarse)");
  const forzada=(new URLSearchParams(location.search).get("vista")||"").toLowerCase();
  let modo="pc";
  /* estudio-movil.js (cajones laterales, común a los editores) no rige aquí: este editor tiene su propio celular.
     Corre después (defer), así que basta con quitarle los paneles que declara la página. */
  delete document.body.dataset.movilIzq; delete document.body.dataset.movilDer;

  /* íconos que faltan en el juego del estudio (trazos de Lucide, como los demás) */
  const MAS={"mv-atras":'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    "mv-efectos":'<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    "mv-formato":'<path d="M15 5H3"/><path d="M21 12H3"/><path d="M15 19H3"/><path d="M19 5h2"/><path d="M19 19h2"/>',
    "mv-transparencia":'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/><path d="M3 3h9v9H3zM12 12h9v9h-9z" fill="currentColor" stroke="none" opacity=".45"/>',
    "mv-posicion":'<rect x="3" y="3" width="11" height="11" rx="1.5"/><rect x="10" y="10" width="11" height="11" rx="1.5"/>',
    "mv-voltear":'<path d="M12 3v18"/><path d="M8 7 3 12l5 5z"/><path d="M16 7l5 5-5 5z"/>',
    "mv-borde":'<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="4 3"/>',
    "mv-relleno":'<path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"/>',
    "mv-alinear":'<path d="M3 3v18"/><rect x="7" y="5" width="12" height="5" rx="1"/><rect x="7" y="14" width="7" height="5" rx="1"/>',
    "mv-agrupar":'<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 3"/><rect x="7" y="7" width="10" height="10" rx="1"/>',
    "mv-datos":'<path d="M4 6h16M4 12h16M4 18h10"/>',
    "mv-paginas":'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'};
  if(window.ICONOS_ESTUDIO)Object.entries(MAS).forEach(([k,v])=>{ if(!window.ICONOS_ESTUDIO[k])window.ICONOS_ESTUDIO[k]=v; });
  const icono=(n,alt)=>ic(n)||ic(alt||"")||"";
  const glifo=(t,est)=>`<span class="mv-glifo"${est?` style="${est}"`:""} aria-hidden="true">${t}</span>`;
  const editando=()=>typeof TEXTO_EN_EDICION!=="undefined"&&TEXTO_EN_EDICION!=null;
  const guardar=l=>{ E.Render.all(); if(editando()&&E.Input.restilar)E.Input.restilar(); E.History.snap(l||"Editar"); E.Props.refresh(); };
  const una=()=>{ const s=sel(); return s.length===1?s[0]:null; };

  /* ============ la barra de arriba (celular) ============ */
  const arriba=document.createElement("div"); arriba.id="mv-arriba"; arriba.setAttribute("role","toolbar"); arriba.setAttribute("aria-label","Pieza");
  /* sin «Inicio» aquí (2026-12-19, Edison: «hay cierta confusión, el inicio de abajo no va»): justo encima está la casa
     de Qillqa; crear o abrir otra pieza sigue en «⋯» (hojaArchivo) */
  arriba.innerHTML=`<button type="button" class="mv-ic" data-mv="deshacer" aria-label="Deshacer" title="Deshacer">${icono("deshacer")}</button>
    <button type="button" class="mv-ic" data-mv="rehacer" aria-label="Rehacer" title="Rehacer">${icono("rehacer")}</button>
    <button type="button" class="mv-nombre" data-mv="archivo" title="Archivo: guardar, páginas, versiones…"><span></span></button>
    <button type="button" class="mv-ic" data-mv="archivo" aria-label="Archivo y más opciones" title="Más">${icono("mas-opciones")}</button>
    <button type="button" class="mv-ic mv-ic--acento" data-mv="exportar" aria-label="Descargar o compartir" title="Descargar">${icono("descargar")}</button>`;
  app.insertBefore(arriba,app.firstChild);
  function pintarArriba(){
    const a=E.Ediciones&&E.Ediciones.actual, n=a&&a.nombre||"Pieza sin guardar";
    arriba.querySelector(".mv-nombre span").textContent=n;
    const h=E.History; arriba.querySelector('[data-mv="deshacer"]').disabled=!!(h&&h.puedeDeshacer&&!h.puedeDeshacer());
  }
  arriba.addEventListener("click",e=>{ const b=e.target.closest("[data-mv]"); if(!b)return; const k=b.dataset.mv;
    if(k==="archivo")return hojaArchivo();
    Hoja.cerrar(); ejecutar(k); });

  /* ============ la píldora de páginas (debajo del lienzo) ============ */
  const pildora=document.createElement("button"); pildora.type="button"; pildora.id="mv-paginas"; pildora.title="Páginas de la pieza";
  stage.appendChild(pildora);
  pildora.onclick=()=>hojaPaginas();
  function pintarPildora(){
    const a=E.Ediciones&&E.Ediciones.actual, n=a?a.paginas.length:1, i=a?a.pag:0;
    pildora.innerHTML=(n>1&&n<=8?`<span class="mv-puntos" aria-hidden="true">${Array.from({length:n},(_,k)=>`<i${k===i?' class="on"':""}></i>`).join("")}</span>`:"")+
      `<span>${n>1?"Página "+(i+1)+" de "+n:"1 página"}</span>`;
    pildora.setAttribute("aria-label",(n>1?"Página "+(i+1)+" de "+n:"Una página")+": ver y ordenar las páginas");
  }

  /* ============ la HOJA que sube desde abajo ============ */
  const Hoja=(()=>{
    const el=document.createElement("section"); el.id="mv-hoja"; el.setAttribute("role","dialog"); el.setAttribute("aria-modal","false"); el.hidden=true;
    el.innerHTML=`<div class="mv-hoja__asa" title="Arrastra para agrandar o cerrar"><i></i></div>
      <header class="mv-hoja__cab"><h2 class="mv-hoja__tit" id="mv-hoja-tit"></h2><button type="button" class="mv-hoja__listo" aria-label="Listo: cerrar" title="Listo">${icono("hecho")}</button></header>
      <div class="mv-hoja__cuerpo"></div>`;
    el.setAttribute("aria-labelledby","mv-hoja-tit");
    document.body.appendChild(el);
    const cuerpo=el.querySelector(".mv-hoja__cuerpo");
    let prestado=null, alCerrar=null, clave="", alto="media", obs=null;
    function devolver(){
      if(obs){ obs.disconnect(); obs=null; }
      if(!prestado)return;
      const {nodo,padre,sig}=prestado; prestado=null;
      nodo.classList.remove("mv-prestado","mv-sin-pestanas"); nodo.querySelectorAll(".mv-oculto").forEach(n=>n.classList.remove("mv-oculto"));
      padre.insertBefore(nodo,sig&&sig.parentNode===padre?sig:null);
    }
    function fijarAlto(a){ alto=a; el.dataset.alto=a; requestAnimationFrame(medir); }
    /* el lienzo se encoge encima de la hoja (como Canva) y se reajusta cuando termina de subir */
    let tAjuste=0;
    function medir(){
      const h=el.hidden||alto==="alta"?0:Math.round(el.getBoundingClientRect().height);   // la alta tapa el lienzo, no lo encoge
      raiz.style.setProperty("--mv-hoja",h+"px");
      clearTimeout(tAjuste); tAjuste=setTimeout(()=>{ try{ E.View.fit(); }catch(_){} },230);
    }
    /* abrir({titulo, clave, nodo|html|pintar, alto:"baja"|"media"|"alta", alCerrar}) */
    function abrir(op){
      cerrar(true);
      clave=op.clave||op.titulo||""; el.querySelector(".mv-hoja__tit").textContent=op.titulo||"";
      cuerpo.innerHTML=""; cuerpo.scrollTop=0; el.dataset.clave=clave;
      if(op.nodo){ prestado={nodo:op.nodo,padre:op.nodo.parentNode,sig:op.nodo.nextSibling}; op.nodo.classList.add("mv-prestado"); cuerpo.appendChild(op.nodo); }
      else if(op.html!=null)cuerpo.innerHTML=op.html;
      if(op.pintar)op.pintar(cuerpo);
      alCerrar=op.alCerrar||null; el.hidden=false; raiz.classList.add("mv-con-hoja"); fijarAlto(op.alto||"media");
      requestAnimationFrame(()=>el.classList.add("abierta"));
      Barra2.marcar(clave);
    }
    function cerrar(sinAjuste){
      if(el.hidden)return;
      el.classList.remove("abierta"); el.hidden=true; devolver(); cuerpo.innerHTML=""; clave=""; el.dataset.clave="";
      raiz.classList.remove("mv-con-hoja"); raiz.style.setProperty("--mv-hoja","0px");
      const f=alCerrar; alCerrar=null; if(f)try{ f(); }catch(_){}
      Barra2.marcar(""); if(!sinAjuste){ clearTimeout(tAjuste); tAjuste=setTimeout(()=>{ try{ E.View.fit(); }catch(_){} },260); }   // tras la transición del lienzo
    }
    /* muestra solo las secciones del panel prestado cuyo título casa con «re» (las demás, ocultas); se vuelve
       a aplicar si el panel se repinta (E.Props.refresh rehace el HTML a cada cambio) */
    function filtrar(contenedor,re){
      if(obs)obs.disconnect();
      /* cada fila del panel se juzga por su propia etiqueta (el <label> o el .p-title que la abre); una fila sin
         etiqueta (botones sueltos) sigue la suerte de la anterior; un título suelto de sección no se muestra:
         la hoja ya trae el suyo, y un título como «Titulares de impacto» no debe arrastrar su galería */
      const etiqueta=h=>{
        if(h.classList.contains("p-title"))return {suelto:true};
        const p=h.firstElementChild;
        if(p&&(p.tagName==="LABEL"||p.classList.contains("p-title")))return {texto:p.textContent||""};
        return null;
      };
      const aplicar=()=>{
        if(!re)return;
        const hijos=[...contenedor.children]; let dentro=false, alguno=false;
        hijos.forEach(h=>{ const e=etiqueta(h);
          if(e&&e.suelto){ dentro=false; h.classList.add("mv-oculto"); return; }
          if(e)dentro=re.test(e.texto); if(dentro)alguno=true; h.classList.toggle("mv-oculto",!dentro); });
        if(!alguno)hijos.forEach(h=>h.classList.remove("mv-oculto"));   // si nada casa, todo a la vista
      };
      aplicar(); obs=new MutationObserver(()=>{ obs.disconnect(); aplicar(); obs.observe(contenedor,{childList:true}); });
      obs.observe(contenedor,{childList:true});
    }
    el.querySelector(".mv-hoja__listo").onclick=()=>cerrar();
    /* el asa: arrastrar arriba agranda, abajo achica o cierra; un toque alterna media y alta */
    const asa=el.querySelector(".mv-hoja__asa");
    let y0=null, h0=0;
    asa.addEventListener("pointerdown",e=>{ y0=e.clientY; h0=el.getBoundingClientRect().height; asa.setPointerCapture(e.pointerId); el.classList.add("arrastrando"); });
    asa.addEventListener("pointermove",e=>{ if(y0==null)return; el.style.height=Math.max(80,h0+(y0-e.clientY))+"px"; });
    asa.addEventListener("pointerup",e=>{ if(y0==null)return; const d=y0-e.clientY; y0=null; el.classList.remove("arrastrando"); el.style.height="";
      if(Math.abs(d)<6)return fijarAlto(alto==="alta"?"media":"alta");
      if(d<-60&&alto!=="alta")return cerrar(); if(d<-60)return fijarAlto("media"); if(d>40)return fijarAlto("alta"); fijarAlto(alto); });
    addEventListener("keydown",e=>{ if(e.key==="Escape"&&!el.hidden&&!editando()){ e.stopPropagation(); cerrar(); } },true);
    return {abrir,cerrar,filtrar,medir,fijarAlto,abierta:()=>!el.hidden,clave:()=>clave,cuerpo:()=>cuerpo};
  })();

  /* ============ la barra de abajo (celular) ============ */
  const ETIQ={tpl:"Plantillas",ele:"Elementos",txt:"Texto",img:"Fotos",mar:"Marca",edi:"Proyectos",pal:"Colores",bg:"Fondo",
    dib:"Dibujo",anim:"Animar",com:"Comentarios",shp:"Formas",ico:"Íconos"};
  const ORDEN=["tpl","ele","txt","img","mar","edi","pal","bg","dib","anim","shp","ico","com"];
  const Barra2=(()=>{
    const el=document.createElement("nav"); el.id="mv-barra"; el.setAttribute("aria-label","Herramientas");
    el.innerHTML=`<div class="mv-barra__fila" role="toolbar"></div><button type="button" class="mv-listo" hidden aria-label="Listo: soltar la selección" title="Listo">${icono("hecho")}</button>`;
    document.body.appendChild(el);
    const fila=el.querySelector(".mv-barra__fila"), listo=el.querySelector(".mv-listo");
    let items=[], firma="";
    const boton=(it,i)=>`<button type="button" class="mv-b${it.on?" on":""}" data-i="${i}" data-clave="${esc(it.clave||it.k)}"${it.apagado?" disabled":""} aria-label="${esc(it.titulo||it.label)}">`+
      `<span class="mv-b__ic">${it.icono}</span><span class="mv-b__t">${esc(it.label)}</span></button>`;
    function pintar(){
      items=elementos();
      fila.innerHTML=items.map(boton).join("");
      listo.hidden=!sel().length&&!editando();
      marcar(Hoja.clave());
      pintarArriba(); pintarPildora();
    }
    function marcar(c){ fila.querySelectorAll(".mv-b").forEach(b=>b.classList.toggle("on",!!c&&b.dataset.clave===c)); }
    fila.addEventListener("click",e=>{ const b=e.target.closest(".mv-b"); if(!b)return; const it=items[+b.dataset.i]; if(!it)return;
      if(Hoja.abierta()&&Hoja.clave()===(it.clave||it.k)&&it.alternar!==false)return Hoja.cerrar();   // el mismo botón la cierra
      it.hacer(b); });
    listo.onclick=()=>{
      if(editando()){ const a=document.activeElement; if(a&&a.blur)a.blur(); document.body.focus(); setTimeout(()=>Hoja.cerrar(),0); return; }
      Hoja.cerrar(); E.State.setSel([]);
    };
    function firmaActual(){ const s=sel(); return modo+"|"+s.map(o=>o.id+":"+o.type+(o.locked?"!":"")+(o.groupId?"g":"")).join(",")+"|"+(editando()?"e":"")+"|"+
      (E.Ediciones&&E.Ediciones.actual?E.Ediciones.actual.id+":"+E.Ediciones.actual.pag+"/"+E.Ediciones.actual.paginas.length+":"+E.Ediciones.actual.nombre:"")+"|"+document.querySelectorAll("#rail .rail-btn").length; }
    let pend=0;
    function pedir(){ if(modo!=="celular"||pend)return; pend=requestAnimationFrame(()=>{ pend=0; const f=firmaActual(); if(f===firma)return; firma=f; pintar(); }); }
    return {pintar,pedir,marcar,el};
  })();

  /* lo que muestra la barra de abajo según lo elegido */
  function elementos(){
    const s=sel(), o=una();
    if(!s.length&&!editando()){
      const rail=[...document.querySelectorAll("#rail .rail-btn")].map(b=>({k:b.dataset.k,titulo:b.title,svg:b.innerHTML}));
      rail.sort((a,b)=>(ORDEN.indexOf(a.k)+1||99)-(ORDEN.indexOf(b.k)+1||99));
      return [...rail.map(r=>({k:r.k,clave:"panel:"+r.k,label:ETIQ[r.k]||r.titulo,titulo:r.titulo,icono:r.svg,hacer:()=>hojaPanel(r.k,ETIQ[r.k]||r.titulo)})),
        {k:"capas",clave:"capas",label:"Capas",icono:icono("capas"),hacer:()=>hojaDerecha("layers","Capas","capas")},
        {k:"paginas",clave:"paginas",label:"Páginas",icono:icono("mv-paginas"),hacer:()=>hojaPaginas()},
        {k:"tamano",clave:"tamano",label:"Tamaño",icono:icono("redimensionar","ajustar"),titulo:"Cambiar el tamaño de la pieza",hacer:()=>{ Hoja.cerrar(); ejecutar("cambiar-tamano"); }}];
    }
    const L=[];
    const comun=()=>{ if(!s.some(x=>!x.locked))return;
      if(E.Avz&&E.Avz.animar)L.push({k:"animar",clave:"panel:anim",label:"Animar",icono:icono("animar","pelicula"),hacer:()=>{ hojaPanel("anim","Animar"); E.Avz.animar.abrirPanel("elemento"); }});
      if(ACCIONES.find(a=>a.id==="voltear-h").cuando())L.push({k:"voltear",label:"Voltear",icono:icono("mv-voltear"),hacer:()=>hojaVoltear()});
      L.push({k:"opacidad",label:"Transparencia",icono:icono("mv-transparencia"),hacer:()=>hojaOpacidad()},
        {k:"posicion",label:"Posición",icono:icono("mv-posicion"),hacer:()=>hojaPosicion()},
        {k:"capas",label:"Capas",icono:icono("capas"),hacer:()=>hojaDerecha("layers","Capas","capas")},
        {k:"diseno",clave:"diseno",label:"Todo",titulo:"Todas las opciones (panel Diseño)",icono:icono("propiedades","ajustes"),hacer:()=>hojaDerecha("props","Diseño","diseno")}); };
    if(o&&o.locked)return [{k:"desbloquear",label:"Desbloquear",icono:icono("candado-abierto"),hacer:()=>ejecutar("bloquear")}];
    if(o&&o.type==="text"){
      if(!editando())L.push({k:"editar",label:"Editar",icono:icono("teclado","texto"),hacer:()=>{ Hoja.cerrar(); ejecutar("editar-texto"); }});
      L.push({k:"fuente",label:"Fuente",icono:glifo("Ff","font-family:Georgia,serif;font-style:italic"),hacer:()=>hojaFuente(o)},
        {k:"tam",label:"Tamaño",icono:glifo(`<small>a</small>A`),hacer:()=>hojaTamano(o)},
        {k:"color",label:"Color",icono:`<span class="mv-color-a" aria-hidden="true">A<i style="background:${esc(o.color||"#000")}"></i></span>`,hacer:()=>hojaColor("texto")},
        {k:"formato",label:"Formato",icono:icono("mv-formato"),hacer:()=>hojaFormato(o)},
        {k:"efectos",clave:"efectos",label:"Efectos",icono:icono("mv-efectos"),hacer:()=>hojaDerecha("props","Efectos","efectos",/^(sombra|contorno|relieve|filo|efectos|texto en arco|fondo del texto|resplandor)/i)});
      if(!editando())comun();
      return L;
    }
    if(o&&o.type==="image"){
      L.push({k:"reemplazar",label:"Reemplazar",icono:icono("imagen"),hacer:()=>{ Hoja.cerrar(); ejecutar("reemplazar-foto"); }},
        {k:"recortar",label:"Recortar",icono:icono("recorte"),hacer:()=>{ Hoja.cerrar(); ejecutar("recortar"); }},
        {k:"filtros",clave:"filtros",label:"Ajustes",icono:icono("ajustes"),hacer:()=>hojaDerecha("props","Ajustes y filtros","filtros",/filtro|ajuste|mejora|imagen|marco|encaje|viñeta|alcance|centro/i)});
      if(ACCIONES.find(a=>a.id==="revelar").cuando())L.push({k:"revelar",label:"Revelar",icono:icono("varita"),hacer:()=>{ Hoja.cerrar(); ejecutar("revelar"); }});
      const qf=ACCIONES.find(a=>a.id==="quitar-fondo");
      if(qf&&qf.cuando())L.push({k:"fondo",label:o.sinFondo?"Retocar fondo":"Quitar fondo",icono:icono("fondo"),hacer:()=>{ Hoja.cerrar(); ejecutar("quitar-fondo"); }});
      comun(); return L;
    }
    if(o&&o.type==="shape"&&o.shape==="trazo"){
      L.push({k:"color",label:"Color",icono:icono("pluma"),hacer:()=>hojaColor("trazo")},{k:"grosor",label:"Grosor",icono:icono("mv-borde"),hacer:()=>hojaGrosor(o)});
      comun(); return L;
    }
    if(o&&o.type==="shape"){
      L.push({k:"color",label:"Color",icono:`<span class="mv-muestra" style="background:${esc(E.Render.bgCss?E.Render.bgCss(o.fill):(o.fill&&o.fill.c1)||"")}"></span>`,hacer:()=>hojaColor("relleno")},
        {k:"borde",label:"Borde",icono:icono("mv-borde"),hacer:()=>hojaGrosor(o)});
      comun(); return L;
    }
    if(o&&o.type==="icon"){ L.push({k:"color",label:"Color",icono:`<span class="mv-muestra" style="background:${esc(o.color||"")}"></span>`,hacer:()=>hojaColor("icono")}); comun(); return L; }
    if(s.length>1){
      const g=s[0].groupId, c=s[0].comp, comp=g&&c&&s.every(x=>x.groupId===g&&!x.locked)?c:null;
      if(comp&&comp.tipo==="tabla")L.push({k:"celdas",label:"Celdas",icono:icono("tabla"),hacer:()=>{ Hoja.cerrar(); E.Avz.celdas.abrir(g,0,0); }});
      if(comp)L.push({k:"datos",label:"Datos",icono:icono("mv-datos"),hacer:()=>{ Hoja.cerrar(); E.Avz.editarDatos(comp,g); }});
      const grupo=g&&s.every(x=>x.groupId===g);
      L.push({k:"agrupar",label:grupo?"Desagrupar":"Agrupar",icono:icono("mv-agrupar"),hacer:()=>ejecutar(grupo?"desagrupar":"agrupar")},
        {k:"alinear",clave:"alinear",label:"Alinear",icono:icono("mv-alinear"),hacer:()=>hojaDerecha("props","Alinear","alinear",/alinear/i)});
      comun(); return L;
    }
    comun(); return L;
  }

  /* ============ las hojas ============ */
  function hojaPanel(k,titulo){
    const lp=$("#leftpanel"); if(!lp)return;
    Hoja.abrir({titulo,clave:"panel:"+k,nodo:lp,alto:k==="edi"||k==="com"?"alta":"media"});
    E.Panels.ir(k);
  }
  function hojaDerecha(tab,titulo,clave,re){
    const rp=$("#rightpanel"); if(!rp)return;
    Hoja.abrir({titulo,clave,nodo:rp,alto:re?"media":"alta",alCerrar:()=>{ const t=document.querySelector('.rtab[data-rt="props"]'); if(t&&!t.classList.contains("on"))t.click(); }});
    const t=document.querySelector(`.rtab[data-rt="${tab}"]`); if(t)t.click();
    rp.classList.toggle("mv-sin-pestanas",clave!=="diseno");   // solo «Todo» deja saltar entre Diseño, Capas e Historial
    if(tab==="props"){ E.Props.refresh(); if(re)Hoja.filtrar($("#rbody"),re); }
  }
  function hojaPaginas(){
    const pb=$("#pagesbar");
    if(!pb||!E.Ediciones||!E.Ediciones.actual){
      return Hoja.abrir({titulo:"Páginas",clave:"paginas",alto:"baja",html:`<p class="mv-nota">Guarda la pieza para tener varias páginas.</p>
        <div class="mv-lista">${filaAccion("guardar")}</div>`,pintar:engancharAcciones});
    }
    Hoja.abrir({titulo:"Páginas",clave:"paginas",nodo:pb,alto:"baja",pintar:c=>{
      c.insertAdjacentHTML("beforeend",`<div class="mv-lista">${["ver-paginas","nueva-pagina","duplicar-pagina","reproducir"].map(id=>filaAccion(id)).join("")}</div>`); engancharAcciones(c); }});
  }
  function filaAccion(id,titulo){
    const a=ACCIONES.find(x=>x.id===id); if(!a)return "";
    const ok=a.cuando();
    return `<button type="button" class="mv-fila" data-ac="${id}"${ok?"":" disabled"}><span class="mv-fila__ic">${a.icono?ic(val(a.icono)):""}</span><span>${esc(titulo||val(a.titulo))}</span></button>`;
  }
  function engancharAcciones(c){ c.querySelectorAll("[data-ac]").forEach(b=>b.onclick=()=>{ const id=b.dataset.ac; Hoja.cerrar(); ejecutar(id); }); }
  function hojaArchivo(){
    const a=E.Ediciones&&E.Ediciones.actual, d=st().doc;
    Hoja.abrir({titulo:a&&a.nombre||"Pieza",clave:"archivo",alto:"alta",html:
      `<p class="mv-nota">${d.w} × ${d.h} px${a?" · "+a.paginas.length+(a.paginas.length>1?" páginas":" página"):""}</p>
      <div class="mv-acciones">${["copiar","pegar","duplicar","eliminar"].map(id=>{ const x=ACCIONES.find(y=>y.id===id); const ok=x&&x.cuando();
        return x?`<button type="button" data-ac="${id}"${ok?"":" disabled"}>${ic(val(x.icono))}<span>${esc(val(x.titulo))}</span></button>`:""; }).join("")}</div>
      <div class="mv-lista"><button type="button" class="mv-fila" data-ac="inicio"><span class="mv-fila__ic">${icono("plantillas")}</span><span>Crear o abrir otra pieza</span></button>
        ${filaAccion("guardar")}${a?`<button type="button" class="mv-fila" data-mv="renombrar"><span class="mv-fila__ic">${ic("pluma")}</span><span>Cambiar el nombre</span></button>`:""}
        ${filaAccion("exportar","Descargar o compartir")}${filaAccion("cambiar-tamano")}</div>
      <div class="mv-lista">${["ver-paginas","nueva-pagina","duplicar-pagina","reproducir"].map(id=>filaAccion(id)).join("")}</div>
      <div class="mv-lista">${["comentarios","versiones","guardar-version","buscar-reemplazar","cuadricula","seleccionar-todo","mostrar-todo"].map(id=>filaAccion(id)).join("")}
        <button type="button" class="mv-fila" data-mv="buscador"><span class="mv-fila__ic">${ic("buscar")}</span><span>Buscar una acción o plantilla</span></button>
        <button type="button" class="mv-fila" data-mv="fiel"><span class="mv-fila__ic">${ic("vista-previa")}</span><span>Ver como se exporta</span></button>
        <a class="mv-fila" href="media.html"><span class="mv-fila__ic">${ic("video")}</span><span>Fotos y videos</span></a></div>`,
      pintar:c=>{ engancharAcciones(c);
        const r=c.querySelector('[data-mv="renombrar"]'); if(r)r.onclick=()=>{ const v=prompt("Nombre de la pieza:",a.nombre); if(v){ E.Ediciones.renombrar(a.id,v); Hoja.cerrar(); } };
        c.querySelector('[data-mv="buscador"]').onclick=()=>{ Hoja.cerrar(); Buscador.abrir(); };
        c.querySelector('[data-mv="fiel"]').onclick=()=>{ Hoja.cerrar(); const f=$("#est-fiel"); if(f)f.click(); }; }});
  }

  /* ---- Fuente: las de la pieza, las del estudio y todo Google Fonts, cada una escrita con su letra ---- */
  function hojaFuente(o){
    const dePieza=[...new Set(st().objects.filter(x=>x.type==="text").map(x=>x.font))];
    Hoja.abrir({titulo:"Fuente",clave:"fuente",alto:"media",html:`<label class="mv-buscar">${ic("buscar")}<input type="search" placeholder="Busca una fuente: Archivo, Anton, serif…" aria-label="Buscar una fuente" autocomplete="off" spellcheck="false"></label><div class="mv-fuentes" role="listbox" aria-label="Fuentes"></div>`,
      pintar:c=>{
        const lista=c.querySelector(".mv-fuentes"), q=c.querySelector("input");
        const fila=f=>`<button type="button" role="option" class="mv-fuente${f===o.font?" on":""}" data-f="${esc(f)}" aria-selected="${f===o.font}"><span style="font-family:'${esc(f)}',sans-serif">${esc(f)}</span>${f===o.font?ic("hecho"):""}</button>`;
        const grupo=(t,fs)=>fs.length?`<div class="mv-sub">${t}</div>`+fs.map(fila).join(""):"";
        function pintarLista(){
          const t=sinTildes(q.value.trim());
          if(!t){ lista.innerHTML=grupo("De esta pieza",dePieza)+grupo("Del estudio",FONTS.filter(f=>!dePieza.includes(f))); return; }
          Fuentes.catalogo().then(cat=>{ const todas=[...new Set([...dePieza,...FONTS,...cat.map(r=>r[0])])];
            const hay=todas.filter(f=>sinTildes(f).includes(t)).slice(0,60);
            lista.innerHTML=hay.length?grupo("Resultados",hay):`<p class="mv-nota">Ninguna fuente se llama así.</p>`;
            hay.forEach(f=>{ if(!FONTS.includes(f))Fuentes.cargar(f).catch(()=>{}); }); });
        }
        q.oninput=pintarLista; pintarLista();
        lista.addEventListener("click",e=>{ const b=e.target.closest("[data-f]"); if(!b)return; const f=b.dataset.f;
          Fuentes.cargar(f).then(()=>{ o.font=f; guardar("Fuente"); lista.querySelectorAll(".mv-fuente").forEach(x=>{ const on=x.dataset.f===f; x.classList.toggle("on",on); x.setAttribute("aria-selected",on); }); }); });
      }});
  }
  /* ---- deslizador con − y + (tamaño, transparencia, grosor) ---- */
  function deslizador(c,{etiqueta,min,max,valor,paso,unidad,poner,fin}){
    c.insertAdjacentHTML("beforeend",`<div class="mv-desl"><span class="mv-desl__t">${esc(etiqueta)}</span>
      <button type="button" class="mv-ic" data-d="-1" aria-label="Menos">${ic("menos")}</button>
      <input type="range" min="${min}" max="${max}" step="${paso||1}" value="${valor}" aria-label="${esc(etiqueta)}">
      <button type="button" class="mv-ic" data-d="1" aria-label="Más">${ic("mas")}</button>
      <input type="number" min="${min}" max="${max}" value="${valor}" aria-label="${esc(etiqueta)}${unidad?" ("+unidad+")":""}"></div>`);
    const d=c.lastElementChild, r=d.querySelector("[type=range]"), n=d.querySelector("[type=number]");
    const ir=(v,cierra)=>{ v=Math.max(min,Math.min(max,Math.round(+v||0))); r.value=n.value=v; poner(v); if(cierra)fin(v); };
    r.oninput=()=>ir(r.value,false); r.onchange=()=>ir(r.value,true); n.onchange=()=>ir(n.value,true);
    d.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>ir(+n.value+(+b.dataset.d)*(paso||1),true));
  }
  function hojaTamano(o){
    Hoja.abrir({titulo:"Tamaño de la fuente",clave:"tam",alto:"baja",html:"",pintar:c=>{
      deslizador(c,{etiqueta:"Tamaño",min:6,max:400,valor:Math.round(o.size),unidad:"px",poner:v=>{ E.Texto.aMano(o,v); E.Render.all(); marcarAncho(); if(editando()&&E.Input.restilar)E.Input.restilar(); },fin:()=>guardar("Tamaño")});
      if(!(o.arco&&o.arco.on)){ c.insertAdjacentHTML("beforeend",`<div class="mv-lista"><button type="button" class="mv-fila" data-ancho><span class="mv-fila__ic">${icono("redimensionar","ajustar")}</span><span>Letra al ancho de la caja</span><span class="mv-fila__ok"></span></button></div>`);
      c.querySelector("[data-ancho]").onclick=()=>{ E.Texto.alAncho(o,!E.Texto.conAjuste(o)); E.Render.all(); guardar("Letra al ancho"); hojaTamano(o); }; }
      deslizador(c,{etiqueta:"Interlineado",min:50,max:300,valor:Math.round((o.lh||1.2)*100),unidad:"%",poner:v=>{ o.lh=v/100; E.Render.all(); },fin:()=>guardar("Interlineado")});
      deslizador(c,{etiqueta:"Espaciado",min:-20,max:100,valor:Math.round(o.ls||0),unidad:"px",poner:v=>{ o.ls=v; E.Render.all(); },fin:()=>guardar("Espaciado")});
      marcarAncho(); }});
    function marcarAncho(){ const b=document.querySelector("[data-ancho]"); if(!b)return; const on=E.Texto.conAjuste(o); b.setAttribute("aria-pressed",on); b.lastElementChild.innerHTML=on?ic("hecho"):""; }
  }
  function hojaOpacidad(){
    const objs=libres(); if(!objs.length)return;
    Hoja.abrir({titulo:"Transparencia",clave:"opacidad",alto:"baja",html:"",pintar:c=>deslizador(c,{etiqueta:"Opacidad",min:0,max:100,valor:Math.round((objs[0].opacity??1)*100),unidad:"%",
      poner:v=>{ objs.forEach(x=>x.opacity=v/100); E.Render.all(); },fin:()=>guardar("Transparencia")})});
  }
  function hojaGrosor(o){
    const trazo=o.shape==="trazo";
    Hoja.abrir({titulo:trazo?"Grosor del trazo":"Borde",clave:"grosor",alto:"baja",html:"",pintar:c=>{
      deslizador(c,{etiqueta:"Grosor",min:trazo?1:0,max:120,valor:Math.round(o.stroke.w||0),unidad:"px",poner:v=>{ o.stroke.w=v; E.Render.all(); },fin:()=>guardar("Grosor")});
      if(!trazo){ c.insertAdjacentHTML("beforeend",`<div class="mv-sub">Color del borde</div><div class="mv-colores"></div>`);
        pintarColores(c.lastElementChild,o.stroke.c,v=>{ o.stroke.c=v; if(!o.stroke.w)o.stroke.w=4; E.Render.all(); E.History.snap("Color del borde"); }); } }});
  }
  function hojaVoltear(){
    Hoja.abrir({titulo:"Voltear",clave:"voltear",alto:"baja",html:`<div class="mv-acciones mv-acciones--2">${["voltear-h","voltear-v"].map(id=>{ const a=ACCIONES.find(x=>x.id===id);
      return `<button type="button" data-ac2="${id}">${ic(val(a.icono))}<span>${id==="voltear-h"?"Horizontal":"Vertical"}</span></button>`; }).join("")}</div>`,
      pintar:c=>c.querySelectorAll("[data-ac2]").forEach(b=>b.onclick=()=>ejecutar(b.dataset.ac2))});
  }
  function hojaPosicion(){
    const rej=(ids,n)=>`<div class="mv-acciones${n?" mv-acciones--"+n:""}">${ids.map(([id,t])=>{ const a=ACCIONES.find(x=>x.id===id); const ok=a&&a.cuando();
      return a?`<button type="button" data-ac2="${id}"${ok?"":" disabled"}>${ic(val(a.icono))}<span>${esc(t)}</span></button>`:""; }).join("")}</div>`;
    Hoja.abrir({titulo:"Posición",clave:"posicion",alto:"media",html:`<div class="mv-sub">Orden</div>`+rej([["al-frente","Al frente"],["adelante","Adelante"],["atras","Atrás"],["al-fondo","Al fondo"]],4)+
      `<div class="mv-sub">Alinear a la página</div>`+rej([["pag-izq","Izquierda"],["pag-centro","Centro"],["pag-der","Derecha"],["pag-arriba","Arriba"],["pag-medio","Medio"],["pag-abajo","Abajo"]],3)+
      rej([["centrar","Centrar"],["llenar","Llenar la página"]],2),
      pintar:c=>c.querySelectorAll("[data-ac2]").forEach(b=>b.onclick=()=>{ ejecutar(b.dataset.ac2); c.querySelectorAll("[data-ac2]").forEach(x=>{ const a=ACCIONES.find(y=>y.id===x.dataset.ac2); x.disabled=!(a&&a.cuando()); }); })});
  }
  function hojaFormato(o){
    const b=(k,cont,t,on)=>`<button type="button" class="mv-tog${on?" on":""}" data-fm="${k}" aria-pressed="${!!on}" aria-label="${esc(t)}" title="${esc(t)}">${cont}</button>`;
    const AL=[["left","Izquierda",'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'],["center","Centro",'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'],
      ["right","Derecha",'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'],["justify","Justificado",'<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>']];
    const svg=d=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
    const pintar=c=>{
      c.innerHTML=`<div class="mv-sub">Estilo</div><div class="mv-togs">${b("w","<b>N</b>","Negrita",(o.weight||400)>=600)}${b("i",'<i style="font-family:Georgia,serif">I</i>',"Cursiva",!!o.italic)}${b("u","<u>S</u>","Subrayado",!!o.underline)}${b("upper","aA","Mayúsculas",!!o.upper)}</div>
        <div class="mv-sub">Alineación</div><div class="mv-togs">${AL.map(([k,t,d])=>b("al:"+k,svg(d),t,(o.align||"left")===k)).join("")}</div>
        <div class="mv-sub">Listas</div><div class="mv-togs">${b("vinetas",svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>'),"Lista con viñetas",esLista("vinetas")())}${b("numeros","1.","Lista numerada",esLista("numeros")())}</div>`;
      c.querySelectorAll("[data-fm]").forEach(x=>x.onclick=()=>{ const k=x.dataset.fm;
        if(editando()&&(k==="w"||k==="i"||k==="u")){ const t=document.querySelector(`#barra-texto [data-f="${k}"]`); if(t)t.click(); return; }
        if(k==="w")o.weight=(o.weight||400)>=600?400:700; else if(k==="i")o.italic=!o.italic; else if(k==="u")o.underline=!o.underline; else if(k==="upper")o.upper=!o.upper;
        else if(k.startsWith("al:"))o.align=k.slice(3);
        else if(k==="vinetas"||k==="numeros"){ lista(k); return pintar(c); }
        guardar("Formato"); pintar(c); });
    };
    Hoja.abrir({titulo:"Formato",clave:"formato",alto:"baja",html:"",pintar});
  }
  /* ---- Color: los de la pieza, los de la marca y los recientes; «+» abre el selector completo ---- */
  function coloresDePieza(){
    const out=new Set(), add=c=>{ if(typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c))out.add(c.toUpperCase()); };
    const d=st().doc; if(d.bg)add(d.bg.c1);
    st().objects.forEach(x=>{ add(x.color); if(x.fill){ add(x.fill.c1); if(x.fill.type==="gradient")PiezaGeo.paradas(x.fill).forEach(s=>add(s.color)); } if(x.stroke&&x.stroke.w)add(x.stroke.c); });
    return [...out].slice(0,24);
  }
  function pintarColores(c,actual,poner,deg){
    const act=String(actual||"").toUpperCase();
    const fila=(t,cs)=>cs.length?`<div class="mv-sub">${t}</div><div class="mv-muestras">${cs.map(x=>`<button type="button" class="mv-sw${x.toUpperCase()===act?" on":""}" data-c="${x}" style="background:${x}" aria-label="${x}" title="${x}"></button>`).join("")}</div>`:"";
    c.innerHTML=`<div class="mv-muestras"><button type="button" class="mv-sw mv-sw--mas" data-mas aria-label="Otro color: degradado, RGB, gotero" title="Otro color">${ic("mas")}</button>
        <label class="mv-sw mv-sw--nativo" title="Elegir con el selector del teléfono"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(act)?act.toLowerCase():"#000000"}" aria-label="Elegir con el selector del teléfono"></label></div>`+
      fila("Colores de la pieza",coloresDePieza())+fila("Rojo de la marca",Object.values(BRAND.puka))+fila("Amarillo de la marca",Object.values(BRAND.qillu))+
      fila("Neutros",[...Object.values(BRAND.neutro),BRAND.extra.blanco,"#000000"])+(st().recent&&st().recent.length?fila("Recientes",st().recent):"");
    const elegir=v=>{ E.State.pushRecent&&E.State.pushRecent(v); poner(v); c.querySelectorAll(".mv-sw[data-c]").forEach(x=>x.classList.toggle("on",x.dataset.c.toUpperCase()===String(v).toUpperCase())); Barra2.pedir(); };
    c.querySelectorAll("[data-c]").forEach(x=>x.onclick=()=>elegir(x.dataset.c));
    const n=c.querySelector("input[type=color]"); n.oninput=()=>poner(n.value.toUpperCase()); n.onchange=()=>elegir(n.value.toUpperCase());
    c.querySelector("[data-mas]").onclick=ev=>deg?E.Color.open(ev.currentTarget,{value:deg.v(),gradient:true},v=>poner(v.type==="gradient"?v:v.c1))
      :E.Color.open(ev.currentTarget,{value:actual||"#000000"},v=>poner(v));
  }
  function hojaColor(que){
    const o=una(), d=st().doc;
    const deGrad=f=>({angle:90,c2:T("fondos.blanco"),...deep(f),c1:f.c1||T("fondos.blanco"),type:f.type==="gradient"?"gradient":"solid"});
    const ponTexto=v=>{ if(v.type){ o.color=v.c1; o.colorG={on:true,c2:v.c2,angle:v.angle,...(v.stops?{stops:v.stops}:{})}; } else { o.color=v; if(o.colorG)o.colorG.on=false; } };
    const cfg={texto:{t:"Color del texto",v:o&&o.color,p:v=>{ if(editando()&&E.Input.colorMarcado&&E.Input.colorMarcado(v))return; ponTexto(v); E.Render.all(); if(editando()&&E.Input.restilar)E.Input.restilar(); },
        deg:editando()?null:{v:()=>o.colorG&&o.colorG.on?PiezaGeo.deTexto(o):{type:"solid",c1:o.color,c2:(o.colorG||{}).c2||T("fondos.blanco"),angle:90}}},
      relleno:{t:"Color",v:o&&o.fill&&o.fill.c1,p:v=>{ if(v.type)o.fill=v; else Object.assign(o.fill,{type:"solid",c1:v}); E.Render.all(); },deg:{v:()=>deGrad(o.fill)}},
      trazo:{t:"Color del trazo",v:o&&o.stroke&&o.stroke.c,p:v=>{ o.stroke.c=v; E.Render.all(); }},
      icono:{t:"Color del ícono",v:o&&o.color,p:v=>{ o.color=v; E.Render.all(); }},
      fondo:{t:"Fondo de la página",v:d.bg&&d.bg.c1,p:v=>{ if(v.type)d.bg=v; else Object.assign(d.bg,{type:"solid",c1:v}); E.Render.all(); },deg:{v:()=>deGrad(d.bg)}}}[que];
    if(!cfg)return;
    let cambio=false;
    Hoja.abrir({titulo:cfg.t,clave:"color",alto:"media",html:"",alCerrar:()=>{ if(cambio){ E.History.snap(cfg.t); E.Props.refresh(); } Barra2.pedir(); },
      pintar:c=>pintarColores(c,cfg.v,v=>{ cambio=true; cfg.p(v); },cfg.deg)});
  }

  /* ============ gestos con el dedo (celular y tableta) ============ */
  const Gestos=(()=>{
    const toques=new Map(); let pinza=null, paneo=null, foto=null, tUltimo=0, primero=null;
    const tactil=e=>e.pointerType==="touch"&&modo!=="pc";
    /* ¿el dedo cae sobre algo que el lienzo atiende (un elemento, un tirador, la barra)? si no, es «vacío» */
    function vacio(x,y){
      for(const n of document.elementsFromPoint(x,y)){
        if(!n.closest)continue;
        if(n.closest(".hnd,#ac-barra,#txtedit,#barra-texto,.uguide,#mv-paginas"))return false;
        const c=n.closest(".obj"); if(c){ const o=E.State.byId(c.dataset.id); if(o&&!o.locked&&!o.hidden)return false; }
        if(n===vp)break;
      }
      return true;
    }
    const mover=(dx,dy)=>vp.dispatchEvent(new WheelEvent("wheel",{deltaX:-dx,deltaY:-dy,bubbles:true,cancelable:true}));   // el paneo de E.View
    const centro=()=>{ const [a,b]=[...toques.values()]; return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}; };
    vp.addEventListener("pointerdown",e=>{
      if(!tactil(e))return;
      toques.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(toques.size===1){
        primero=e.pointerId;
        /* lo que pueda mover el primer dedo, por si resulta ser una pinza */
        foto=st().objects.map(o=>({id:o.id,x:o.x,y:o.y,w:o.w,h:o.h,rot:o.rot,size:o.size}));
        if(vacio(e.clientX,e.clientY)&&!editando()){ e.stopImmediatePropagation(); paneo={x:e.clientX,y:e.clientY,movio:false}; vp.setPointerCapture(e.pointerId); }
        return;
      }
      if(toques.size===2){
        e.stopImmediatePropagation(); e.preventDefault();
        if(!paneo){
          /* el primer dedo había empezado a mover o escalar: se deshace y el lienzo suelta ese gesto */
          const f=toques.get(primero)||{x:e.clientX,y:e.clientY};
          vp.dispatchEvent(new PointerEvent("pointerup",{pointerId:primero,pointerType:"touch",clientX:f.x,clientY:f.y,bubbles:true}));
          let cambio=false;
          (foto||[]).forEach(g=>{ const o=E.State.byId(g.id); if(o&&(o.x!==g.x||o.y!==g.y||o.w!==g.w||o.h!==g.h||o.rot!==g.rot||o.size!==g.size)){ Object.assign(o,g); cambio=true; } });
          if(cambio){ E.Render.all(); E.History.snap("Mover"); }
        }
        paneo=null; pinza=centro();
      }
    },true);
    vp.addEventListener("pointermove",e=>{
      if(!tactil(e)||!toques.has(e.pointerId))return;
      toques.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pinza&&toques.size>=2){
        e.stopImmediatePropagation();
        const c=centro(), r=vp.getBoundingClientRect();
        if(pinza.d>10&&c.d>10)E.View.setZoom(E.View.zoom*c.d/pinza.d,pinza.x-r.left,pinza.y-r.top);
        mover(c.x-pinza.x,c.y-pinza.y); pinza=c; return;
      }
      if(paneo){ e.stopImmediatePropagation();
        const dx=e.clientX-paneo.x, dy=e.clientY-paneo.y;
        if(!paneo.movio&&Math.hypot(dx,dy)<6)return; paneo.movio=true; mover(dx,dy); paneo.x=e.clientX; paneo.y=e.clientY; }
    },true);
    function fin(e){
      if(!tactil(e)||!toques.has(e.pointerId))return;
      toques.delete(e.pointerId);
      if(pinza){ e.stopImmediatePropagation(); if(toques.size<2)pinza=null; if(!toques.size)paneo=null; return; }
      if(paneo){ e.stopImmediatePropagation(); const tocó=!paneo.movio; paneo=null;
        if(tocó&&e.type==="pointerup"){
          const ahora=Date.now();
          if(ahora-tUltimo<320){ tUltimo=0; E.View.fit(); return; }   // dos toques en el vacío: la página entera
          tUltimo=ahora; if(sel().length)E.State.setSel([]); else if(Hoja.abierta())Hoja.cerrar();
        } }
    }
    vp.addEventListener("pointerup",fin,true); vp.addEventListener("pointercancel",fin,true);
    return {};
  })();

  /* ============ tableta: los paneles flotan y se cierran ============ */
  function tabletaPreparar(){
    if($("#mv-diseno"))return;
    const b=document.createElement("button"); b.type="button"; b.id="mv-diseno"; b.className="tb-btn est-boton";
    b.innerHTML=icono("propiedades","ajustes")+"Diseño"; b.title="Mostrar u ocultar el panel Diseño (capas e historial)";
    b.setAttribute("aria-pressed","false");
    const ex=$("#btn-export"); if(ex&&ex.parentNode)ex.parentNode.insertBefore(b,ex);
    b.onclick=()=>{ const on=!raiz.classList.contains("mv-der-abierto"); raiz.classList.toggle("mv-der-abierto",on); b.setAttribute("aria-pressed",on); };
    /* el riel abre el panel; el mismo botón otra vez, o un toque en el lienzo, lo cierra */
    $("#rail").addEventListener("click",e=>{ if(modo!=="tableta")return; const k=e.target.closest(".rail-btn"); if(!k)return;
      const ya=raiz.classList.contains("mv-izq-abierto")&&k.dataset.k===tabletaPreparar.k;
      raiz.classList.toggle("mv-izq-abierto",!ya); tabletaPreparar.k=ya?null:k.dataset.k; },true);
    vp.addEventListener("pointerdown",()=>{ if(modo!=="tableta")return; raiz.classList.remove("mv-izq-abierto"); tabletaPreparar.k=null; },true);
  }

  /* ============ elegir la distribución ============ */
  function aplicar(){
    const nuevo=forzada==="celular"||forzada==="tableta"||forzada==="pc"?forzada:MQ_CEL.matches?"celular":MQ_TAB.matches?"tableta":"pc";
    if(nuevo===modo)return;
    if(modo==="celular")Hoja.cerrar(true);
    modo=nuevo;
    raiz.classList.toggle("mv-cel",modo==="celular"); raiz.classList.toggle("mv-tab",modo==="tableta"); raiz.classList.toggle("mv-tactil",modo!=="pc");
    raiz.classList.remove("mv-izq-abierto","mv-der-abierto");
    if(modo==="tableta")tabletaPreparar();
    if(modo==="celular")Barra2.pedir();
    setTimeout(()=>{ try{ E.View.fit(); }catch(_){} },60);
  }
  [MQ_CEL,MQ_TAB].forEach(m=>m.addEventListener?m.addEventListener("change",aplicar):m.addListener(aplicar));
  /* la barra de abajo sigue a la selección, a la edición del texto, a la página y al deshacer */
  const _ovM=E.Render.overlay; E.Render.overlay=function(){ const r=_ovM.apply(this,arguments); Barra2.pedir(); return r; };
  const _snM=E.History.snap; E.History.snap=function(){ const r=_snM.apply(this,arguments); Barra2.pedir(); return r; };
  /* un panel que se abre desde otro lado (el inicio, «Animar» de la barra flotante…) en el celular sube como hoja */
  const _irM=E.Panels.ir; E.Panels.ir=function(k){ const r=_irM.apply(this,arguments);
    if(modo==="celular"&&!(Hoja.abierta()&&Hoja.clave()==="panel:"+k)){ const b=document.querySelector(`#rail .rail-btn[data-k="${k}"]`);
      if(b&&!Hoja.abierta()){ Hoja.abrir({titulo:ETIQ[k]||b.title,clave:"panel:"+k,nodo:$("#leftpanel"),alto:"alta"}); } }
    else if(modo==="tableta"){ raiz.classList.add("mv-izq-abierto"); tabletaPreparar.k=k; }
    return r; };
  /* con el dedo, la página casi de borde a borde (E.View.fit deja 45 px por lado, pensado para el escritorio):
     tras ajustar, se acerca sobre el centro de la vista, que es el centro de la página */
  const _fitM=E.View.fit; E.View.fit=function(){ const r=_fitM.apply(this,arguments); if(modo==="pc")return r;
    const v=vp.getBoundingClientRect(), d=st().doc, m=modo==="celular"?14:28;
    const z=Math.min((v.width-2*m)/d.w,(v.height-2*m)/d.h);
    if(z>0&&isFinite(z))E.View.setZoom(Math.min(z,4),v.width/2,v.height/2); return r; };
  addEventListener("resize",()=>{ if(Hoja.abierta())Hoja.medir(); });
  aplicar();
  return {modo:()=>modo,hoja:Hoja,barra:Barra2,aplicar};
})();

E.Acciones={lista:ACCIONES,ejecutar,contexto:Contexto,comentarios:Comentarios,versiones:Versiones,marcaLista:MARCA_LISTA,alternarLista,cambiarRenglones,renumerar,voltear,menu:Menu,barra:Barra,buscador:Buscador,reemplazar:BuscarReemplazar,alinearPagina,movil:Movil};
Barra.colocar();
})();
