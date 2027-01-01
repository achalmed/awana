/* ============================================================
   editor-avanzado.js — E.Avz: lo que acerca el editor de piezas a un editor tipo Canva
   ------------------------------------------------------------
   Se carga DESPUÉS del script de editor.html y trabaja sobre su modelo (E.State, E.Render,
   E.Ediciones, E.Export…). No introduce tipos de objeto nuevos: gráficos, tablas, QR,
   collages, insignias y marcos se COMPONEN con texto, formas e imágenes, así salen
   iguales en PNG/JPG/WebP, PDF y el SVG editable para Inkscape. Todo color sale de los
   tokens (T(), roles de la paleta o variables CSS --datos-N); el cromo, de estudio-tema.css.

     Inicio        pantalla de inicio: crear por tamaño, diseños recientes, galería de plantillas
     Elementos     formas, líneas y flechas, marcos para fotos, cuadrículas, insignias, gráficos,
                   tablas, código QR e íconos (Tabler del despacho + juego del estudio)
     Marca         kit de marca: colores, tipografías (y las del perfil), estilos, combinaciones, logos
     Fotos         elegir del banco/Fototeca con búsqueda, reemplazar en su marco, recortar dentro
                   del marco (doble clic), filtros
     Texto         estilos de marca, combinaciones, efectos (sombra, contorno, hueco, neón,
                   resaltado), encajar en la caja
     Lienzo        copiar/pegar estilo, atajos (Ctrl+Alt+C/V, Ctrl+[ ], Ctrl+Mayús+L, ?)
     Páginas       tira con miniaturas, reordenar, exportar todas (ZIP de imágenes o PDF)
     Tamaño        «Cambiar tamaño» mágico: reubica por anclas y crea copias
   ============================================================ */
(function(){
"use strict";
if(typeof E==="undefined")return;
if(new URLSearchParams(location.search).get("prueba"))return;   // modo prueba sin interfaz (generar.py comprobar)

const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ic=(n,c)=>(window.icono&&window.icono(n,c||""))||"";
const hoy=()=>new Date().toLocaleDateString("es-PE");
const redondo=v=>Math.round(v);
const roles=()=>E.State.st.palRoles||PALETAS[E.State.st.pal]||E.Pal.rolesDe(E.State.st.pal,E.State.st.palVar||0);
const cssVar=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const Avz={};

/* ---------------------------------------------------------- íconos extra de la interfaz (Lucide, ISC) */
const MAS_ICONOS={
  "fondo":'<path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><circle cx="12" cy="9" r="2.6"/><path d="M7.5 17a4.5 4.5 0 0 1 9 0"/>',
  "animar":'<circle cx="15" cy="12" r="5"/><path d="M3 8h5"/><path d="M2 12h6"/><path d="M3 16h5"/>',
  "comentario":'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  "historial":'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  "restaurar":'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  "linea-grafico":'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m7 15 4-5 3 3 5-6"/>',
  "area-grafico":'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M7 17v-4l4-4 3 3 5-5v10z"/>',
  "inicio":'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  "redimensionar":'<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M14 15H9v-5"/><path d="M16 3h5v5"/><path d="M21 3 9 15"/>',
  "qr":'<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
  "grafico":'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  "torta":'<path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"/><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>',
  "tabla":'<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
  "marca":'<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
  "bloques":'<path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2"/><rect x="14" y="2" width="8" height="8" rx="1"/>',
  "pincel":'<path d="m14.622 17.897-10.68-2.913"/><path d="M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z"/><path d="M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15"/>',
  "buscar":'<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  "izquierda":'<path d="m15 18-6-6 6-6"/>',
  "derecha":'<path d="m9 18 6-6-6-6"/>',
  "teclado":'<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>'
};
if(window.ICONOS_ESTUDIO)Object.entries(MAS_ICONOS).forEach(([k,v])=>{ if(!window.ICONOS_ESTUDIO[k])window.ICONOS_ESTUDIO[k]=v; });

/* El juego del estudio (círculos, rectángulos, líneas…) se pasa a trazados para usarlo como ÍCONO DE PIEZA
   (ICONS: lienzo, PNG y SVG editable pintan solo trazados «d»). Claves «ui-…». */
function aTrazados(cuerpo){
  const doc=new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${cuerpo}</svg>`,"image/svg+xml");
  const out=[], n=v=>+v||0;
  doc.documentElement.querySelectorAll("*").forEach(el=>{
    const t=el.tagName.toLowerCase(), a=x=>el.getAttribute(x);
    if(t==="path")out.push(a("d"));
    else if(t==="circle"||t==="ellipse"){ const cx=n(a("cx")),cy=n(a("cy")),rx=n(a("r")||a("rx")),ry=n(a("r")||a("ry"));
      out.push(`M${cx-rx} ${cy}a${rx} ${ry} 0 1 0 ${2*rx} 0a${rx} ${ry} 0 1 0 ${-2*rx} 0`); }
    else if(t==="line")out.push(`M${n(a("x1"))} ${n(a("y1"))}L${n(a("x2"))} ${n(a("y2"))}`);
    else if(t==="rect"){ const x=n(a("x")),y=n(a("y")),w=n(a("width")),h=n(a("height")),r=Math.min(n(a("rx")||a("ry")),w/2,h/2);
      out.push(r?`M${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w-2*r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h-2*r)}a${r} ${r} 0 0 1 ${r} ${-r}z`
        :`M${x} ${y}h${w}v${h}h${-w}z`); }
    else if(t==="polyline"||t==="polygon"){ const p=(a("points")||"").trim().split(/[\s,]+/); let d="";
      for(let i=0;i+1<p.length;i+=2)d+=(i?"L":"M")+p[i]+" "+p[i+1]; out.push(d+(t==="polygon"?"z":"")); }
  });
  return out.filter(Boolean);
}
try{ Object.entries(window.ICONOS_ESTUDIO||{}).forEach(([k,v])=>{
  const clave="ui-"+k; if(!ICONS[clave])ICONS[clave]={d:aTrazados(v),k:"interfaz estudio "+k.replace(/-/g," ")}; }); }catch(_){}

/* ---------------------------------------------------------- tamaños de diseño */
const PRESETS=[
  {k:"ig-post",n:"Instagram · publicación",cat:"Redes sociales",w:1080,h:1080},
  {k:"ig-4x5",n:"Instagram · vertical 4:5",cat:"Redes sociales",w:1080,h:1350},
  {k:"ig-story",n:"Instagram · historia",cat:"Redes sociales",w:1080,h:1920},
  {k:"wa-estado",n:"WhatsApp · estado",cat:"Redes sociales",w:1080,h:1920},
  {k:"fb-post",n:"Facebook · publicación",cat:"Redes sociales",w:1200,h:630},
  {k:"fb-portada",n:"Facebook · portada",cat:"Redes sociales",w:1640,h:624},
  {k:"x-post",n:"X · publicación",cat:"Redes sociales",w:1600,h:900},
  {k:"x-cabecera",n:"X · cabecera",cat:"Redes sociales",w:1500,h:500},
  {k:"yt-miniatura",n:"YouTube · miniatura",cat:"Video y pantallas",w:1280,h:720},
  {k:"panoramica",n:"Presentación o video 16:9",cat:"Video y pantallas",w:1920,h:1080},
  {k:"banner",n:"Banner web 3:1",cat:"Video y pantallas",w:1920,h:640},
  {k:"a4",n:"A4 vertical",cat:"Impresión",w:794,h:1123,mm:[210,297]},
  {k:"a4h",n:"A4 horizontal",cat:"Impresión",w:1123,h:794,mm:[297,210]},
  {k:"carta",n:"Carta",cat:"Impresión",w:816,h:1056,mm:[216,279]},
  {k:"a5",n:"Volante A5",cat:"Impresión",w:559,h:794,mm:[148,210]},
];
const presetDe=(w,h)=>PRESETS.find(p=>p.w===w&&p.h===h);
const medida=p=>p.mm?`${p.mm[0]} × ${p.mm[1]} mm`:`${p.w} × ${p.h} px`;
/* la forma del tamaño, en pequeño (tarjeta del inicio y del cambio de tamaño) */
function formaDe(w,h,lado){ lado=lado||44; const k=lado/Math.max(w,h);
  return `<span class="av-forma" style="width:${Math.max(6,redondo(w*k))}px;height:${Math.max(6,redondo(h*k))}px"></span>`; }

/* ---------------------------------------------------------- miniaturas (cola única, caché) */
const cache=new Map(); let cola=Promise.resolve();
function huella(p){ let s;
  try{ s=JSON.stringify(p,(k,v)=>k==="src"&&typeof v==="string"?v.length+":"+v.slice(-40):v); }catch(_){ s=String(Math.random()); }
  let h=5381; for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0; return (h>>>0).toString(36)+s.length; }
function miniatura(clave,fabrica,ancho,png){
  if(cache.has(clave))return cache.get(clave);
  const pr=cola=cola.then(async()=>{
    const pz=fabrica(); if(!pz||!pz.doc)return "";
    const objs=(pz.objects||[]).map((o,i)=>({...o,id:o.id||("m"+i)}));
    const cv=await E.Export.renderEstado(pz.doc,objs,Math.min(1,(ancho||200)/pz.doc.w));
    return png?cv.toDataURL("image/png"):cv.toDataURL("image/jpeg",.8);
  }).catch(()=>"");
  cache.set(clave,pr);
  if(cache.size>400)cache.delete(cache.keys().next().value);
  return pr;
}
/* las miniaturas se pintan al entrar en pantalla */
const vigia=("IntersectionObserver" in window)?new IntersectionObserver(ents=>ents.forEach(en=>{
  if(!en.isIntersecting)return; vigia.unobserve(en.target); const f=en.target._fab; if(f)f(); }),{rootMargin:"200px"}):null;
function diferir(el,fn){ if(vigia){ el._fab=fn; vigia.observe(el); } else fn(); }

/* ---------------------------------------------------------- capas modales del estudio */
function capa(id,clase){
  let c=document.getElementById(id);
  if(!c){ c=document.createElement("div"); c.id=id; c.className="av-capa "+(clase||""); document.body.appendChild(c); }
  return c;
}
const capasAbiertas=()=>[...document.querySelectorAll(".av-capa.on")];
function dialogo(titulo,cuerpo,{aceptar="Aceptar",ancho=520,alAceptar,alAbrir}={}){
  const c=capa("av-dialogo","av-capa--dialogo");
  c.innerHTML=`<div class="av-dialogo est-modal" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" style="width:min(${ancho}px,94vw)">
    <div class="av-dialogo__cab"><h3>${esc(titulo)}</h3><span class="est-empuje"></span>
      <button class="est-boton est-boton--icono" data-av="cerrar" title="Cerrar (Esc)" aria-label="Cerrar">${ic("cerrar")}</button></div>
    <div class="av-dialogo__cuerpo">${cuerpo}</div>
    ${alAceptar?`<div class="av-dialogo__pie"><button class="est-boton est-boton--borde" data-av="cerrar">Cancelar</button>
      <button class="est-boton est-boton--primario" data-av="ok">${esc(aceptar)}</button></div>`:""}</div>`;
  c.classList.add("on");
  const cerrar=()=>{ c.classList.remove("on"); c.innerHTML=""; };
  c.querySelectorAll('[data-av="cerrar"]').forEach(b=>b.onclick=cerrar);
  c.onpointerdown=e=>{ if(e.target===c)cerrar(); };
  const ok=c.querySelector('[data-av="ok"]');
  if(ok)ok.onclick=async()=>{ ok.disabled=true; try{ if(await alAceptar(c)!==false)cerrar(); }catch(err){ toast("No se pudo: "+err.message); } finally{ ok.disabled=false; } };
  if(alAbrir)alAbrir(c,cerrar);
  const f=c.querySelector("input,textarea,select"); if(f)setTimeout(()=>f.focus(),30);
  return {capa:c,cerrar};
}

/* ---------------------------------------------------------- crear y agregar */
function centrarYAgregar(objs,nombre,{fondo=false,seleccionar=true,agrupar=true}={}){
  const doc=E.State.st.doc;
  const minX=Math.min(...objs.map(o=>o.x)),minY=Math.min(...objs.map(o=>o.y));
  const maxX=Math.max(...objs.map(o=>o.x+o.w)),maxY=Math.max(...objs.map(o=>o.y+(o.h||60)));
  const dx=redondo((doc.w-(maxX-minX))/2)-minX, dy=redondo((doc.h-(maxY-minY))/2)-minY, gid=uid();
  objs.forEach(o=>{ o.x+=dx; o.y+=dy; if(agrupar&&objs.length>1)o.groupId=gid; o.id=o.id||uid(); });
  if(fondo)E.State.st.objects.unshift(...objs); else E.State.st.objects.push(...objs);
  E.Render.all(); if(seleccionar)E.State.setSel(objs.map(o=>o.id)); E.Layers.refresh();
  E.History.snap(nombre||"Añadir elemento");
  return objs;
}
const base=()=>{ const d=E.State.st.doc; return Math.min(d.w,d.h*1.1); };

/* nuevo diseño en blanco de un tamaño (edición nueva; la anterior queda guardada) */
function crearDiseno(p){
  try{ E.Ediciones.persistir(); }catch(_){}
  const st=E.State.st;
  st.objects=[]; st.guides={v:[],h:[]};
  st.doc={w:p.w,h:p.h,bg:{type:"solid",c1:T("neutral.100"),c2:T("fondos.blanco"),angle:180}};
  if(p.mm)st.doc.mm={w:p.mm[0],h:p.mm[1]};
  /* lienzo papel → paleta «Papel»: los textos y acentos nuevos se leen sobre el fondo */
  if(FAMILIAS["Papel"]){ st.pal="Papel"; st.palVar=0; st.palRoles=E.Pal.rolesDe("Papel",0); }
  E.State.setSel([]); E.View.applyDocSize(); E.Render.all(); E.View.fit(); E.Panels.syncDocSel();
  E.Ediciones.nueva((p.n||"Diseño")+" · "+hoy());
  E.History.snap("Nuevo diseño: "+(p.n||p.w+"×"+p.h));
  if(E.Panels.panelActual()==="edi")E.Panels.paint();
  toast(`Nuevo diseño: ${p.n||"personalizado"} · ${medida(p)}`);
}

/* ============================================================ INICIO */
const Inicio=(()=>{
  let filtroCat="", filtroFmt="", q="";
  const info={};   // formato de cada plantilla de marca (sin pintarla)
  function fmtDe(w,h){ const r=h/w; return r>1.5?"historia":r>1.08?"vertical":r>0.92?"cuadrado":"horizontal"; }
  function plantillas(){
    const out=[];
    E.Tpl.brand.forEach((d,i)=>{
      if(!info[i]){ try{ const p=d.make(); info[i]={w:p.doc.w,h:p.doc.h}; }catch(_){ info[i]={w:1080,h:1080}; } }
      out.push({clave:"t:"+i,nombre:d.name,desc:d.desc||"",cat:d.cat,w:info[i].w,h:info[i].h,abrir:()=>E.Tpl.loadBrand(i),fab:()=>d.make()});
    });
    E.Tpl.mine().forEach((t,i)=>out.push({clave:"m:"+i+":"+huella(t).slice(0,10),nombre:t.name,desc:"Mi plantilla",cat:"Mis plantillas",
      w:t.doc.w,h:t.doc.h,abrir:()=>E.Tpl.loadMine(i),fab:()=>t}));
    return out;
  }
  function tarjeta(it,extra){
    return `<button class="av-tarjeta" data-clave="${esc(it.clave)}" title="${esc(it.nombre)}${it.desc?" · "+esc(it.desc):""}">
      <span class="av-tarjeta__img" style="aspect-ratio:${it.w}/${it.h}"><img alt="" loading="lazy"></span>
      <span class="av-tarjeta__nom">${esc(it.nombre)}</span><span class="av-tarjeta__meta">${esc(extra||"")}</span></button>`;
  }
  function enlazar(cont,items){
    cont.querySelectorAll(".av-tarjeta").forEach(el=>{
      const it=items.find(x=>x.clave===el.dataset.clave); if(!it)return;
      el.onclick=()=>{ cerrar(); it.abrir(); };
      diferir(el,()=>miniatura(it.clave,it.fab,220).then(u=>{ const im=el.querySelector("img"); if(u&&im){im.src=u; el.classList.add("lista");} }));
    });
  }
  function pintar(){
    const c=capa("av-inicio","av-capa--inicio"), act=E.Ediciones.actual;
    const cats=[...new Set(E.Tpl.brand.map(t=>t.cat))];
    const chip=(v,t,on,attr)=>`<button class="est-chip${on?" on":""}" ${attr}="${esc(v)}">${esc(t)}</button>`;
    const grupos=[...new Set(PRESETS.map(p=>p.cat))];
    c.innerHTML=`<div class="av-inicio" role="dialog" aria-modal="true" aria-label="Inicio">
      <header class="av-inicio__cab">
        <span class="av-inicio__titulo">${ic("inicio","ico--lg")}Inicio</span>
        <label class="av-busca">${ic("buscar")}<input type="search" id="av-q" placeholder="Buscar plantillas y diseños: dato, comunicado, historia…" value="${esc(q)}"></label>
        <span class="est-empuje"></span>
        ${act?`<button class="est-boton est-boton--primario" id="av-seguir" title="Volver a la edición abierta (Esc)">Seguir con «${esc(act.nombre.slice(0,38))}»</button>`:""}
        <button class="est-boton est-boton--icono" id="av-cerrar" title="Cerrar (Esc)" aria-label="Cerrar">${ic("cerrar")}</button>
      </header>
      <div class="av-inicio__cuerpo">
        <section class="av-seccion"><h4>Crear un diseño</h4>
          ${grupos.map(g=>`<div class="av-sub">${esc(g)}</div><div class="av-presets">`+
            PRESETS.filter(p=>p.cat===g).map(p=>`<button class="av-preset" data-preset="${p.k}" title="${esc(p.n)} · ${medida(p)}">
              <span class="av-preset__caja">${formaDe(p.w,p.h)}</span><span class="av-preset__nom">${esc(p.n)}</span>
              <span class="av-preset__med">${medida(p)}</span></button>`).join("")+`</div>`).join("")}
          <div class="av-sub">Personalizado</div>
          <div class="av-custom"><input type="number" id="av-w" min="16" max="20000" value="1080" aria-label="Ancho"> ×
            <input type="number" id="av-h" min="16" max="20000" value="1080" aria-label="Alto">
            <select id="av-u" aria-label="Unidad"><option value="px">px</option><option value="mm">mm (impresión)</option></select>
            <button class="est-boton est-boton--borde" id="av-crear">${ic("mas")}Crear diseño</button>
            <button class="est-boton" id="av-svg" title="Abrir un SVG exportado como «SVG editable» y trabajado en Inkscape">${ic("subir")}Importar SVG de Inkscape</button>
            <button class="est-boton" id="av-json" title="Abrir una edición descargada en .json, con sus páginas y sus fotos">${ic("subir")}Importar edición</button></div>
        </section>
        <section class="av-seccion"><h4>Diseños recientes</h4><div class="av-galeria" id="av-rec"></div></section>
        <section class="av-seccion"><h4>Plantillas</h4>
          <div class="av-chips" id="av-cats">${chip("","Todas",!filtroCat,"data-cat")}${cats.map(x=>chip(x,x.replace(/^[^\wÁÉÍÓÚáéíóúÑñ¿¡]+/,"").trim(),filtroCat===x,"data-cat")).join("")}${E.Tpl.mine().length?chip("Mis plantillas","Mis plantillas",filtroCat==="Mis plantillas","data-cat"):""}</div>
          <div class="av-chips" id="av-fmts">${[["","Todos los formatos"],["cuadrado","Cuadrado"],["vertical","Vertical"],["historia","Historia"],["horizontal","Horizontal"]].map(([v,t])=>chip(v,t,filtroFmt===v,"data-fmt")).join("")}</div>
          <div class="av-galeria" id="av-tpl"></div></section>
      </div></div>`;
    c.classList.add("on");
    c.querySelector("#av-cerrar").onclick=cerrar;
    const seguir=c.querySelector("#av-seguir"); if(seguir)seguir.onclick=cerrar;
    c.querySelectorAll("[data-preset]").forEach(b=>b.onclick=()=>{ cerrar(); crearDiseno(PRESETS.find(p=>p.k===b.dataset.preset)); });
    c.querySelector("#av-crear").onclick=()=>{
      const u=c.querySelector("#av-u").value, w=+c.querySelector("#av-w").value, h=+c.querySelector("#av-h").value;
      if(!(w>=16&&h>=16)){ toast("Indica ancho y alto"); return; }
      const p=u==="mm"?{n:`Impresión ${w}×${h} mm`,w:redondo(w*96/25.4),h:redondo(h*96/25.4),mm:[w,h]}:{n:`Personalizado ${w}×${h}`,w:redondo(w),h:redondo(h)};
      cerrar(); crearDiseno(p); };
    c.querySelector("#av-svg").onclick=()=>{ cerrar(); E.SvgImport.elegir(); };
    c.querySelector("#av-json").onclick=()=>{ cerrar(); E.Ediciones.elegirJson(); };
    c.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{ filtroCat=b.dataset.cat; pintar(); });
    c.querySelectorAll("[data-fmt]").forEach(b=>b.onclick=()=>{ filtroFmt=b.dataset.fmt; pintar(); });
    const iq=c.querySelector("#av-q");
    iq.oninput=()=>{ q=iq.value; galerias(c); };
    galerias(c);
  }
  function galerias(c){
    const qq=q.toLowerCase().trim(), coincide=t=>!qq||t.toLowerCase().includes(qq);
    /* recientes: las ediciones guardadas (no archivadas), la más nueva primero */
    const eds=E.Ediciones.lista().filter(e=>!e.archivado&&coincide(e.nombre)).sort((a,b)=>b.fecha-a.fecha).slice(0,12);
    const recItems=eds.map(e=>{ const p=e.paginas[0]||{doc:{w:1080,h:1080}};
      return {clave:"e:"+e.id+":"+e.fecha,nombre:e.nombre,w:p.doc.w,h:p.doc.h,abrir:()=>E.Ediciones.abrir(e.id),fab:()=>p,
        meta:new Date(e.fecha).toLocaleDateString("es-PE",{day:"2-digit",month:"short"})+(e.paginas.length>1?` · ${e.paginas.length} págs.`:"")+(e.favorito?" · ★":"")}; });
    const rec=c.querySelector("#av-rec");
    rec.innerHTML=recItems.length?recItems.map(it=>tarjeta(it,it.meta)).join(""):`<p class="est-nota">${qq?"Ningún diseño con «"+esc(q)+"».":"Aún no hay diseños guardados: crea uno arriba o parte de una plantilla."}</p>`;
    enlazar(rec,recItems);
    let items=plantillas().filter(it=>(!filtroCat||it.cat===filtroCat)&&(!filtroFmt||fmtDe(it.w,it.h)===filtroFmt)&&
      (coincide(it.nombre)||coincide(it.desc)||coincide(it.cat)));
    const g=c.querySelector("#av-tpl");
    g.innerHTML=items.length?items.map(it=>tarjeta(it,`${it.w} × ${it.h}${it.desc?" · "+it.desc:""}`)).join(""):`<p class="est-nota">Sin plantillas para ese filtro.</p>`;
    enlazar(g,items);
  }
  function abrir(){ pintar(); }
  function cerrar(){ const c=document.getElementById("av-inicio"); if(c){ c.classList.remove("on"); c.innerHTML=""; } }
  /* La lista de «Mis ediciones» cambió por debajo (el servidor la unió con la de otra pestaña, E.Store):
     si el Inicio está abierto, sus galerías se repintan sin tocar la búsqueda ni los filtros. */
  function refrescar(){ const c=document.getElementById("av-inicio"); if(c&&c.classList.contains("on")&&c.querySelector("#av-rec"))galerias(c); }
  window.addEventListener("almacen:fusion",ev=>{ if(ev.detail&&ev.detail.clave==="identidad_editor_ediciones_v1")refrescar(); });
  return {abrir,cerrar,refrescar};
})();
Avz.inicio=Inicio;

/* ============================================================ COMPUESTOS: gráficos, tablas, QR */
function serie(i){ const v=cssVar("--datos-"+(i%6+1)); return v||[T("puka.600"),T("qillu.600"),T("neutral.700"),T("puka.300"),T("qillu.400"),T("neutral.500")][i%6]; }
function coloresDe(op,n){ const R=roles();
  if(op.colores==="acento")return Array.from({length:n},(_,i)=>i===0?R.brandA:_mix(R.brandA,R.bg,Math.min(.75,.18*i)));
  return Array.from({length:n},(_,i)=>serie(i)); }
const numero=v=>{ const s=String(v).replace(/\s/g,"").replace(/,(?=\d{1,2}$)/,".").replace(/,/g,""); const x=parseFloat(s); return isFinite(x)?x:0; };
const fmtNum=(v,op)=>(Number.isInteger(v)?v.toLocaleString("es-PE"):v.toLocaleString("es-PE",{maximumFractionDigits:1}))+(op.sufijo||"");
function leerFilas(txt){ return String(txt||"").split(/\n/).map(l=>l.trim()).filter(Boolean)
  .map(l=>l.split(/\t|;|\|/).map(c=>c.trim())); }

/* gráficos: columnas, barras, línea, área, circular y anillo — en coordenadas locales 0..W × 0..H.
   Varias series (2026-12-18): cada dato lleva vs=[v1,v2,…] y op.series sus nombres; columnas, línea y área las dibujan
   todas con su leyenda; barras, circular y anillo usan la primera. */
const valoresDe=d=>d.vs&&d.vs.length?d.vs:[d.v];
const nSeries=(datos,op)=>Math.max(1,(op.series||[]).length,...datos.map(d=>valoresDe(d).length));
function pasoRedondo(t){ const p=Math.pow(10,Math.floor(Math.log10(t||1))), c=t/p; return (c<=1?1:c<=2?2:c<=2.5?2.5:c<=5?5:10)*p; }
function escala(datos){
  const todos=datos.flatMap(valoresDe), lo0=Math.min(0,...todos), hi0=Math.max(0,...todos);
  const paso=pasoRedondo(((hi0-lo0)||1)/4), lo=Math.floor(lo0/paso)*paso, hi=Math.max(lo+paso,Math.ceil(hi0/paso)*paso);
  const marcas=[]; for(let t=lo;t<=hi+paso/1e6;t+=paso)marcas.push(+t.toFixed(10)); return {lo,hi,marcas};
}
function leyenda(o,nombres,col,W,fs,T_){
  /* una fila centrada de cuadritos con el nombre de cada serie */
  const R=roles(), anchos=nombres.map(n=>fs*1.6+Math.min(fs*12,String(n).length*fs*.56)+fs*1.2), total=anchos.reduce((a,b)=>a+b,0);
  let x=Math.max(0,(W-total)/2);
  nombres.forEach((n,k)=>{ o.push(NEW.shape({name:"Leyenda · color "+(k+1),shape:"rect",x,y:fs*.15,w:fs,h:fs,radius:redondo(fs*.2),fill:{type:"solid",c1:col[k],c2:col[k],angle:90}}));
    o.push(T_({name:"Leyenda · "+(k+1),text:String(n),font:"Source Sans 3",weight:600,x:x+fs*1.5,y:-fs*.05,w:anchos[k]-fs*1.5,size:fs,color:R.text}));
    x+=anchos[k]; });
}
function grafico(datos,op,W,H){
  const R=roles(), n=Math.max(1,datos.length), S=nSeries(datos,op), o=[];
  const col=coloresDe(op,Math.max(n,S));
  const T_=p=>NEW.text({font:"Inter",weight:600,color:R.text,palRole:"text",lh:1.15,...p});
  const max=Math.max(...datos.map(d=>d.v),0)||1;
  const nombres=Array.from({length:S},(_,k)=>(op.series&&op.series[k])||"Serie "+(k+1));
  if(op.tipo==="linea"||op.tipo==="area")return lineaOArea(datos,op,W,H,{R,n,S,col,T_,nombres,o});
  if(op.tipo==="columnas"&&S>1){
    const fs=Math.max(12,redondo(Math.min(W/n*.16,H*.055))), legH=fs*2.2, labH=fs*1.9, valH=op.valores?fs*1.5:0, areaH=H-legH-labH-valH;
    const maxS=Math.max(...datos.flatMap(valoresDe),0)||1, gap=W/n*.22, slot=(W-gap*(n-1))/n, sg=Math.max(2,slot*.06), bw=(slot-sg*(S-1))/S;
    leyenda(o,nombres,col,W,fs,T_);
    datos.forEach((d,i)=>{ const x0=i*(slot+gap), vs=valoresDe(d);
      for(let k=0;k<S;k++){ const v=vs[k]||0, bh=Math.max(2,areaH*Math.max(0,v)/maxS), x=x0+k*(bw+sg), y=legH+valH+areaH-bh;
        o.push(NEW.shape({name:`Gráfico · columna ${i+1}.${k+1}`,shape:"rect",x,y,w:bw,h:bh,radius:redondo(Math.min(8,bw*.1)),fill:{type:"solid",c1:col[k],c2:col[k],angle:90}}));
        if(op.valores)o.push(T_({name:`Gráfico · valor ${i+1}.${k+1}`,text:fmtNum(v,op),x:x-sg,y:y-fs*1.3,w:bw+2*sg,size:redondo(fs*.85),weight:700,align:"center"})); }
      o.push(T_({name:"Gráfico · etiqueta "+(i+1),text:d.e,font:"Source Sans 3",weight:600,x:x0,y:legH+valH+areaH+fs*.4,w:slot,size:redondo(fs*.9),align:"center",color:R.muted,palRole:"muted"})); });
    o.push(NEW.shape({name:"Gráfico · eje",shape:"rect",x:0,y:legH+valH+areaH,w:W,h:Math.max(2,redondo(fs*.12)),fill:{type:"solid",c1:R.muted,c2:R.muted,angle:90},palRole:"muted"}));
    return o;
  }
  if(op.tipo==="columnas"){
    const fs=Math.max(12,redondo(Math.min(W/n*.2,H*.065))), labH=fs*1.9, valH=op.valores?fs*1.6:0, areaH=H-labH-valH;
    const gap=W/n*.26, bw=(W-gap*(n-1))/n;
    datos.forEach((d,i)=>{ const bh=Math.max(2,areaH*Math.max(0,d.v)/max), x=i*(bw+gap), y=valH+areaH-bh;
      o.push(NEW.shape({name:"Gráfico · columna "+(i+1),shape:"rect",x,y,w:bw,h:bh,radius:redondo(Math.min(10,bw*.1)),fill:{type:"solid",c1:col[i],c2:col[i],angle:90}}));
      if(op.valores)o.push(T_({name:"Gráfico · valor "+(i+1),text:fmtNum(d.v,op),x:x-gap/2,y:y-fs*1.35,w:bw+gap,size:fs,weight:700,align:"center"}));
      o.push(T_({name:"Gráfico · etiqueta "+(i+1),text:d.e,font:"Source Sans 3",weight:600,x:x-gap/2,y:valH+areaH+fs*.4,w:bw+gap,size:redondo(fs*.9),align:"center",color:R.muted,palRole:"muted"})); });
    o.push(NEW.shape({name:"Gráfico · eje",shape:"rect",x:0,y:valH+areaH,w:W,h:Math.max(2,redondo(fs*.12)),fill:{type:"solid",c1:R.muted,c2:R.muted,angle:90},palRole:"muted"}));
  } else if(op.tipo==="barras"){
    const rowH=H/n, fs=Math.max(12,redondo(Math.min(rowH*.36,W*.045))), labW=W*.3, valW=op.valores?fs*4.2:0, bh=rowH*.62;
    datos.forEach((d,i)=>{ const y=i*rowH+(rowH-bh)/2, bw=Math.max(2,(W-labW-valW)*Math.max(0,d.v)/max);
      o.push(T_({name:"Gráfico · etiqueta "+(i+1),text:d.e,font:"Source Sans 3",weight:600,x:0,y:y+bh/2-fs*.62,w:labW-fs*.6,size:fs,align:"right",color:R.text}));
      o.push(NEW.shape({name:"Gráfico · barra "+(i+1),shape:"rect",x:labW,y,w:bw,h:bh,radius:redondo(Math.min(10,bh*.18)),fill:{type:"solid",c1:col[i],c2:col[i],angle:90}}));
      if(op.valores)o.push(T_({name:"Gráfico · valor "+(i+1),text:fmtNum(d.v,op),x:labW+bw+fs*.5,y:y+bh/2-fs*.62,w:valW,size:fs,weight:700})); });
  } else {   /* circular o anillo */
    const total=datos.reduce((t,d)=>t+Math.max(0,d.v),0)||1, ancho=W>=H*1.3;
    const S=ancho?Math.min(H,W*.55):Math.min(W,H*.64), r0=op.tipo==="anillo"?27:0, f=v=>+v.toFixed(3);
    const pt=(a,r)=>[50+r*Math.cos(a),50+r*Math.sin(a)];
    let a=-Math.PI/2;
    datos.forEach((d,i)=>{ const fr=Math.max(0,d.v)/total; if(fr<=0)return;
      let p;
      if(fr>=.9999){ p=`M50 0A50 50 0 1 1 49.99 0Z`+(r0?`M50 ${50-r0}A${r0} ${r0} 0 1 0 50.01 ${50-r0}Z`:""); }
      else{ const a1=a+fr*Math.PI*2, L=fr>.5?1:0, [x0,y0]=pt(a,50), [x1,y1]=pt(a1,50);
        if(r0){ const [i0,j0]=pt(a,r0), [i1,j1]=pt(a1,r0);
          p=`M${f(x0)} ${f(y0)}A50 50 0 ${L} 1 ${f(x1)} ${f(y1)}L${f(i1)} ${f(j1)}A${r0} ${r0} 0 ${L} 0 ${f(i0)} ${f(j0)}Z`; }
        else p=`M50 50L${f(x0)} ${f(y0)}A50 50 0 ${L} 1 ${f(x1)} ${f(y1)}Z`;
        a=a1; }
      o.push(NEW.shape({name:"Gráfico · sector "+(i+1),shape:"path",d:p,x:0,y:0,w:S,h:S,fill:{type:"solid",c1:col[i],c2:col[i],angle:90}})); });
    /* leyenda con porcentaje */
    const fs=Math.max(12,redondo(S*.065)), paso=fs*1.8;
    const lx=ancho?S+S*.1:0, ly0=ancho?Math.max(0,(S-paso*n)/2):S+fs;
    datos.forEach((d,i)=>{ const y=ly0+i*paso;
      o.push(NEW.shape({name:"Leyenda · color "+(i+1),shape:"rect",x:lx,y:y+fs*.1,w:fs,h:fs,radius:redondo(fs*.2),fill:{type:"solid",c1:col[i],c2:col[i],angle:90}}));
      const pc=Math.round(Math.max(0,d.v)/total*1000)/10;
      o.push(T_({name:"Leyenda · "+(i+1),text:`${d.e} · ${op.valores?fmtNum(d.v,op)+" · ":""}${pc.toLocaleString("es-PE")}%`,font:"Source Sans 3",x:lx+fs*1.6,y:y-fs*.05,w:Math.max(fs*6,(ancho?W-lx:W)-fs*1.6),size:fs})); });
  }
  return o;
}
/* línea y área: guías con escala redonda a la izquierda, un punto por dato y, con una sola serie, su valor encima.
   La línea es un trazo recto (los tres pintores la dibujan igual, tanda 3); el área, un trazado con la forma bajo
   la línea, translúcido. */
function lineaOArea(datos,op,W,H,{R,n,S,col,T_,nombres,o}){
  const fs=Math.max(12,redondo(Math.min(W*.03,H*.055))), legH=S>1?fs*2.2:0, valH=op.valores&&S===1?fs*1.7:fs*.7, labH=fs*2;
  const {lo,hi,marcas}=escala(datos), tickW=fs*.62*Math.max(2,...marcas.map(t=>fmtNum(t,op).length))+fs*.4;
  const px=tickW+fs*.5, pw=Math.max(10,W-px), py=legH+valH, ph=Math.max(10,H-py-labH), pad=Math.min(fs*1.6,pw/(n*2));
  const xDe=i=>px+pad+(n===1?(pw-2*pad)/2:i*(pw-2*pad)/(n-1)), yDe=v=>py+ph*(1-(v-lo)/((hi-lo)||1));
  if(S>1)leyenda(o,nombres,col,W,fs,T_);
  marcas.forEach((t,j)=>{ const y=yDe(t), base=t===0||(j===0&&lo>0);
    o.push(NEW.shape({name:"Gráfico · guía "+(j+1),shape:"rect",x:px,y:y-(base?1:.5),w:pw,h:base?2:1,opacity:base?1:.35,fill:{type:"solid",c1:R.muted,c2:R.muted,angle:90},palRole:"muted"}));
    o.push(T_({name:"Gráfico · escala "+(j+1),text:fmtNum(t,op),font:"Inter",weight:600,x:0,y:y-fs*.55,w:tickW,size:redondo(fs*.8),align:"right",color:R.muted,palRole:"muted"})); });
  const paso=n>1?(pw-2*pad)/(n-1):pw;
  datos.forEach((d,i)=>o.push(T_({name:"Gráfico · etiqueta "+(i+1),text:d.e,font:"Source Sans 3",weight:600,x:xDe(i)-paso/2,y:py+ph+fs*.45,w:paso,size:redondo(fs*.9),align:"center",color:R.muted,palRole:"muted"})));
  const base=yDe(Math.max(lo,Math.min(0,hi))), r4=v=>Math.round(v*10000)/10000, f2=v=>+v.toFixed(2);
  for(let k=0;k<S;k++){
    const pts=datos.map((d,i)=>[xDe(i),yDe(valoresDe(d)[k]||0)]), c=col[k];
    if(op.tipo==="area"){
      const u=([x,y])=>`${f2((x-px)/pw*100)} ${f2((y-py)/ph*100)}`;
      const dd=`M${u([pts[0][0],base])}`+pts.map(q=>"L"+u(q)).join("")+`L${u([pts[pts.length-1][0],base])}Z`;
      o.push(NEW.shape({name:"Gráfico · área "+(k+1),shape:"path",d:dd,x:px,y:py,w:pw,h:ph,opacity:S>1?.22:.28,fill:{type:"solid",c1:c,c2:c,angle:90}}));
    }
    o.push(NEW.shape({name:"Gráfico · línea "+(k+1),shape:"trazo",recto:true,x:px,y:py,w:pw,h:ph,pts:pts.map(([x,y])=>[r4((x-px)/pw),r4((y-py)/ph)]),
      fill:{type:"none",c1:c,c2:c,angle:90},stroke:{c,w:Math.max(3,redondo(fs*.26))}}));
    const m=Math.max(8,redondo(fs*.7));
    pts.forEach(([x,y],i)=>{ o.push(NEW.shape({name:`Gráfico · punto ${i+1}.${k+1}`,shape:"ellipse",x:x-m/2,y:y-m/2,w:m,h:m,fill:{type:"solid",c1:c,c2:c,angle:90},stroke:{c:R.bg,w:Math.max(2,redondo(m*.22))}}));
      if(op.valores&&S===1)o.push(T_({name:"Gráfico · valor "+(i+1),text:fmtNum(valoresDe(datos[i])[0]||0,op),x:x-fs*3,y:y-m/2-fs*1.4,w:fs*6,size:redondo(fs*.9),weight:700,align:"center"})); });
  }
  return o;
}
/* medidas y estilo de una tabla y de cada celda: los usan tabla() y el editor de celdas (que pinta igual) */
function medidasTabla(filas,W){ const nf=filas.length, nc=Math.max(...filas.map(f=>f.length),1);
  const fs=Math.max(12,redondo(Math.min(36,W/nc*.085))); return {nf,nc,fs,rowH:redondo(fs*2.3),cw:W/nc,pad:redondo(fs*.6)}; }
function estiloCelda(op,i,t){
  const R=roles(), cab=op.encabezado&&i===0, alt=op.alternas&&!cab&&(i%2===(op.encabezado?0:1)), num=/^[-+]?[\d.,\s]+%?$/.test(t||"")&&!cab;
  return {cab,fondo:cab?R.brandA:alt?R.soft:R.bg,rol:cab?"brandA":alt?"soft":"bg",font:cab?"Archivo":(num?"Inter":"Source Sans 3"),
    weight:cab?700:(num?600:400),align:num?"right":"left",color:cab?R.ctaText:R.text,palColor:cab?"ctaText":"text",borde:R.muted};
}
function tabla(filas,op,W){
  const {nf,nc,fs,rowH,cw,pad}=medidasTabla(filas,W), o=[];
  filas.forEach((f,i)=>{
    for(let j=0;j<nc;j++){ const x=j*cw, y=i*rowH, t=f[j]||"", e=estiloCelda(op,i,t);
      o.push(NEW.shape({name:`Tabla · celda ${i+1}.${j+1}`,shape:"rect",x,y,w:cw,h:rowH,stroke:{c:e.borde,w:e.cab?0:1},
        fill:{type:"solid",c1:e.fondo,c2:e.fondo,angle:90},palRole:e.rol}));
      if(t)o.push(NEW.text({name:`Tabla · texto ${i+1}.${j+1}`,text:t,font:e.font,weight:e.weight,
        size:fs,lh:1.2,x:x+pad,y:y+(rowH-fs*1.2)/2,w:cw-2*pad,align:e.align,color:e.color,palRole:e.palColor})); }
  });
  return {objs:o,h:nf*rowH};
}
function qr(texto,op,S){
  const R=roles(), m=QR.codificar(texto,op.nivel||"M");
  const oscuro=op.color==="acento"?T("puka.800"):T("neutral.900"), claro=T("fondos.blanco");
  return [NEW.shape({name:"QR · fondo",shape:"rect",x:0,y:0,w:S,h:S,radius:redondo(S*.04),fill:{type:"solid",c1:claro,c2:claro,angle:90}}),
    NEW.shape({name:"Código QR · "+String(texto).slice(0,40),shape:"path",d:QR.trazado(m,3),x:0,y:0,w:S,h:S,fill:{type:"solid",c1:oscuro,c2:oscuro,angle:90}})];
}
/* un compuesto lleva sus datos en cada miembro (comp) para poder editarlo luego */
function componer(comp,W,H){
  if(comp.tipo==="grafico")return {objs:grafico(comp.datos,comp.op,W,H),w:W,h:H};
  if(comp.tipo==="tabla"){ const t=tabla(comp.filas,comp.op,W); return {objs:t.objs,w:W,h:t.h}; }
  if(comp.tipo==="qr"){ const S=Math.min(W,H); return {objs:qr(comp.texto,comp.op,S),w:S,h:S}; }
  return {objs:[],w:W,h:H};
}
function insertarCompuesto(comp,W,H){
  const r=componer(comp,W,H); if(!r.objs.length)return;
  r.objs.forEach(o=>o.comp=deep(comp));
  centrarYAgregar(r.objs,{grafico:"Añadir gráfico",tabla:"Añadir tabla",qr:"Añadir código QR"}[comp.tipo]);
}
/* rehace el compuesto seleccionado en su mismo lugar y orden de capas */
function rehacerCompuesto(gid,comp,{guardar=true}={}){
  const st=E.State.st, miembros=st.objects.filter(o=>o.groupId===gid); if(!miembros.length)return;
  const x=Math.min(...miembros.map(o=>o.x)), y=Math.min(...miembros.map(o=>o.y));
  const w=Math.max(...miembros.map(o=>o.x+o.w))-x, h=Math.max(...miembros.map(o=>o.y+o.h))-y;
  const idx=st.objects.indexOf(miembros[0]);
  const r=componer(comp,w,h);
  r.objs.forEach(o=>{ o.x+=x; o.y+=y; o.groupId=gid; o.comp=deep(comp); o.id=uid(); });
  st.objects=st.objects.filter(o=>o.groupId!==gid); st.objects.splice(Math.min(idx,st.objects.length),0,...r.objs);
  E.Render.all(); E.State.setSel(r.objs.map(o=>o.id)); if(guardar)E.History.snap("Editar datos");
}
/* datos ⇄ texto del diálogo: «etiqueta; v1; v2…»; si la primera fila no trae números, son los nombres de las series */
const esNumero=t=>/^[-+]?[\d.,\s]+%?$/.test(String(t).trim())&&/\d/.test(t);
function textoADatos(txt){
  let filas=leerFilas(txt), series=null;
  if(filas.length>1&&filas[0].length>1&&filas[0].slice(1).every(c=>!esNumero(c))){ series=filas[0].slice(1); filas=filas.slice(1); }
  const datos=filas.map(f=>{ const vs=f.slice(1).map(numero); return {e:f[0]||"",v:vs[0]||0,...(vs.length>1?{vs}:{})}; });
  return {datos,series:series&&series.length>1?series:(series&&series.length===1?series:null)};
}
function datosATexto(datos,op){
  const S=nSeries(datos,op), cab=S>1||(op.series&&op.series.length)?[["Dato",...Array.from({length:S},(_,k)=>(op.series&&op.series[k])||"Serie "+(k+1))].join("; ")]:[];
  return cab.concat(datos.map(d=>[d.e,...valoresDe(d)].join("; "))).join("\n");
}
function dlgGrafico(prev,gid){
  const op=(prev&&prev.op)||{tipo:"columnas",valores:true,sufijo:"",colores:"marca"};
  const datos=(prev&&prev.datos)||[{e:"Ene",v:12},{e:"Feb",v:19},{e:"Mar",v:15},{e:"Abr",v:24}];
  const tipos=[["columnas","Columnas"],["barras","Barras"],["linea","Línea"],["area","Área"],["circular","Circular"],["anillo","Anillo"]];
  const texto=datosATexto(datos,op);
  dialogo(gid?"Editar gráfico":"Gráfico",`
    <div class="est-segmentado av-ancho" id="g-tipo">${tipos.map(([k,t])=>`<button data-t="${k}" class="${op.tipo===k?"on":""}">${t}</button>`).join("")}</div>
    <div class="av-dos">
      <label class="av-campo">Datos: una fila por dato, «etiqueta; valor». Para varias series, una columna por serie y sus nombres en la primera fila (se puede pegar de una hoja de cálculo)
        <textarea id="g-datos" rows="8" spellcheck="false">${esc(texto)}</textarea></label>
      <div class="av-vista" id="g-vista"></div></div>
    <div class="av-fila"><label><input type="checkbox" id="g-val" ${op.valores?"checked":""}> Mostrar valores</label>
      <label>Sufijo <input type="text" id="g-suf" value="${esc(op.sufijo||"")}" placeholder="%, mil, S/" style="width:80px"></label>
      <label>Colores <select id="g-col"><option value="marca" ${op.colores!=="acento"?"selected":""}>Serie de datos de la marca</option>
        <option value="acento" ${op.colores==="acento"?"selected":""}>Tonos del acento de la paleta</option></select></label></div>
    <p class="est-nota">Se arma con formas y textos de la marca: se edita, recolorea y exporta (también al SVG de Inkscape) como el resto. Para cambiar los datos después: selecciónalo y «Editar datos».</p>`,
  {aceptar:gid?"Aplicar":"Insertar gráfico",ancho:680,alAbrir:c=>{
    let tipo=op.tipo;
    const leer=()=>{ const t=textoADatos(c.querySelector("#g-datos").value);
      return {datos:t.datos,op:{tipo,valores:c.querySelector("#g-val").checked,sufijo:c.querySelector("#g-suf").value,colores:c.querySelector("#g-col").value,series:t.series}}; };
    let t; const vista=()=>{ clearTimeout(t); t=setTimeout(async()=>{ const d=leer(); if(!d.datos.length)return;
      const W=640,H=400, objs=grafico(d.datos,d.op,W,H).map((o,i)=>({...o,id:"v"+i}));
      const cv=await E.Export.renderEstado({w:W,h:H,bg:{type:"solid",c1:roles().bg}},objs,.5);
      const v=c.querySelector("#g-vista"); if(v){ v.innerHTML=""; v.appendChild(cv); } },120); };
    c.querySelectorAll("#g-tipo button").forEach(b=>b.onclick=()=>{ tipo=b.dataset.t; c.querySelectorAll("#g-tipo button").forEach(x=>x.classList.toggle("on",x===b)); vista(); });
    c.querySelectorAll("textarea,input,select").forEach(el=>el.addEventListener("input",vista));
    vista();
    c._leer=leer;
  },alAceptar:c=>{ const d=c._leer(); if(!d.datos.length){ toast("Escribe al menos una fila «etiqueta; valor»"); return false; }
    const comp={tipo:"grafico",datos:d.datos,op:d.op};
    if(gid)rehacerCompuesto(gid,comp);
    else { const doc=E.State.st.doc, W=redondo(doc.w*.78), H=redondo(Math.min(doc.h*.5,W*.66)); insertarCompuesto(comp,W,H); } }});
}
function dlgTabla(prev,gid){
  const op=(prev&&prev.op)||{encabezado:true,alternas:true};
  const filas=(prev&&prev.filas)||[["Indicador","2025","2026"],["Escuelas","120","148"],["Postas","34","41"],["Kilómetros","210","265"]];
  dialogo(gid?"Editar tabla":"Tabla",`
    <label class="av-campo">Contenido: una fila por línea; columnas separadas por «;» o tabulación (puedes pegar desde una hoja de cálculo)
      <textarea id="t-datos" rows="9" spellcheck="false">${esc(filas.map(f=>f.join("; ")).join("\n"))}</textarea></label>
    <div class="av-fila"><label><input type="checkbox" id="t-cab" ${op.encabezado?"checked":""}> Primera fila como encabezado</label>
      <label><input type="checkbox" id="t-alt" ${op.alternas?"checked":""}> Filas alternas</label></div>
    <p class="est-nota">Los números se alinean a la derecha en Inter (regla tipográfica de la marca).</p>`,
  {aceptar:gid?"Aplicar":"Insertar tabla",ancho:620,alAceptar:c=>{
    const f=leerFilas(c.querySelector("#t-datos").value); if(!f.length){ toast("La tabla está vacía"); return false; }
    const comp={tipo:"tabla",filas:f,op:{encabezado:c.querySelector("#t-cab").checked,alternas:c.querySelector("#t-alt").checked}};
    if(gid)rehacerCompuesto(gid,comp); else insertarCompuesto(comp,redondo(E.State.st.doc.w*.84),0); }});
}
function dlgQR(prev,gid){
  const op=(prev&&prev.op)||{nivel:"M",color:"tinta"};
  dialogo(gid?"Editar código QR":"Código QR",`
    <div class="av-dos">
      <div><label class="av-campo">Enlace o texto
        <input type="text" id="q-txt" value="${esc((prev&&prev.texto)||"https://")}" spellcheck="false"></label>
        <div class="av-fila"><label>Corrección <select id="q-niv">${["L","M","Q","H"].map(k=>`<option ${op.nivel===k?"selected":""}>${k}</option>`).join("")}</select></label>
          <label>Color <select id="q-col"><option value="tinta" ${op.color!=="acento"?"selected":""}>Tinta</option><option value="acento" ${op.color==="acento"?"selected":""}>Vino</option></select></label></div>
        <p class="est-nota">Se genera aquí mismo, sin servicios externos. Pruébalo con el celular antes de publicar; deja el margen blanco alrededor.</p></div>
      <div class="av-vista av-vista--qr" id="q-vista"></div></div>`,
  {aceptar:gid?"Aplicar":"Insertar código QR",ancho:600,alAbrir:c=>{
    const vista=()=>{ const v=c.querySelector("#q-vista");
      try{ const m=QR.codificar(c.querySelector("#q-txt").value,c.querySelector("#q-niv").value);
        v.innerHTML=`<svg viewBox="0 0 100 100" width="100%" height="100%"><rect width="100" height="100" fill="${T("fondos.blanco")}"/><path d="${QR.trazado(m,3)}" fill="${c.querySelector("#q-col").value==="acento"?T("puka.800"):T("neutral.900")}"/></svg>
          <span class="est-nota">Versión ${m.version} · ${m.tam}×${m.tam} módulos · corrección ${m.nivel}</span>`; }
      catch(err){ v.innerHTML=`<span class="est-nota">${esc(err.message)}</span>`; } };
    c.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",vista)); vista();
  },alAceptar:c=>{ const t=c.querySelector("#q-txt").value.trim(); if(!t){ toast("Escribe el enlace o el texto"); return false; }
    const comp={tipo:"qr",texto:t,op:{nivel:c.querySelector("#q-niv").value,color:c.querySelector("#q-col").value}};
    if(gid)rehacerCompuesto(gid,comp); else { const S=redondo(Math.min(E.State.st.doc.w,E.State.st.doc.h)*.32); insertarCompuesto(comp,S,S); } }});
}
Avz.grafico=dlgGrafico; Avz.tabla=dlgTabla; Avz.qr=dlgQR;
Avz.rehacerCompuesto=rehacerCompuesto;
Avz.editarDatos=(comp,gid)=>comp.tipo==="grafico"?dlgGrafico(comp,gid):comp.tipo==="tabla"?dlgTabla(comp,gid):dlgQR(comp,gid);

/* ============================================================ TABLA: EDITAR CELDA POR CELDA (2026-12-18)
   Como en Canva: doble clic sobre una celda (o Intro con la tabla elegida) y se escribe en ella, en su lugar. Tab y
   Mayús+Tab pasan a la celda siguiente o anterior, Intro baja (en la última fila añade otra), Esc o «Listo» terminan.
   Pegar varias celdas de una hoja de cálculo las llena desde la actual. La barra de arriba de la tabla añade o quita
   filas y columnas. Se escribe en un campo de texto encima de la celda, con su misma letra y su fondo, y al dejar la
   celda se rehace la tabla desde comp.filas (la misma función que «Editar datos»): un paso del historial al terminar. */
const Celdas=(()=>{
  const vp=$("#viewport"); let ed=null, bucle=0;
  const miembros=gid=>E.State.st.objects.filter(o=>o.groupId===gid);
  function caja(gid){ const m=miembros(gid); if(!m.length)return null;
    const x=Math.min(...m.map(o=>o.x)), y=Math.min(...m.map(o=>o.y));
    return {x,y,w:Math.max(...m.map(o=>o.x+o.w))-x,h:Math.max(...m.map(o=>o.y+o.h))-y}; }
  const tablaDe=gid=>{ const m=miembros(gid); return m.length&&m[0].comp&&m[0].comp.tipo==="tabla"?m[0]:null; };
  const nc=f=>Math.max(1,...f.map(x=>x.length));
  function abrir(gid,i=0,j=0){
    const m=tablaDe(gid); if(!m||!vp)return false;
    if(miembros(gid).some(o=>o.rot))return Avz.editarDatos(m.comp,gid),false;   // girada: el diálogo de datos
    cerrar();
    const comp=deep(m.comp); comp.filas=comp.filas.map(f=>f.slice());
    const capa=document.createElement("div"); capa.className="av-celdas";
    const ta=document.createElement("textarea"); ta.className="av-celdas__campo"; ta.rows=1; ta.spellcheck=true; ta.lang="es";
    ta.setAttribute("aria-label","Celda de la tabla"); capa.appendChild(ta);
    const barra=document.createElement("div"); barra.className="av-celdas__barra"; barra.setAttribute("role","toolbar"); barra.setAttribute("aria-label","Tabla");
    barra.innerHTML=`<span class="av-celdas__pos" aria-live="polite"></span>
      <button type="button" data-c="fila">${ic("mas","ico--sm")}Fila</button><button type="button" data-c="col">${ic("mas","ico--sm")}Columna</button>
      <button type="button" data-c="-fila">${ic("menos","ico--sm")}Fila</button><button type="button" data-c="-col">${ic("menos","ico--sm")}Columna</button>
      <button type="button" data-c="listo" class="av-celdas__listo">Listo</button>`;
    vp.append(capa,barra);
    ed={gid,comp,i:0,j:0,ta,capa,barra,cambiado:false,llave:""};
    barra.addEventListener("pointerdown",e=>e.preventDefault());   // el campo no pierde el foco
    barra.addEventListener("click",e=>{ const b=e.target.closest("[data-c]"); if(!b)return; const c=b.dataset.c;
      if(c==="listo")return cerrar();
      guardarCelda(true);
      const F=ed.comp.filas, n=nc(F);
      if(c==="fila"){ F.splice(ed.i+1,0,Array(n).fill("")); ir(ed.i+1,ed.j); }
      else if(c==="col"){ F.forEach(f=>{ while(f.length<n)f.push(""); f.splice(ed.j+1,0,""); }); ir(ed.i,ed.j+1); }
      else if(c==="-fila"&&F.length>1){ F.splice(ed.i,1); ir(Math.min(ed.i,F.length-1),ed.j); }
      else if(c==="-col"&&n>1){ F.forEach(f=>f.splice(ed.j,1)); ir(ed.i,Math.min(ed.j,nc(F)-1)); }
      rehacer(); ubicar(true); });
    ta.addEventListener("keydown",teclas);
    ta.addEventListener("paste",pegar);
    ta.addEventListener("input",()=>{ ed.cambiadoCelda=true; });
    ta.addEventListener("blur",()=>setTimeout(()=>{ if(ed&&document.activeElement!==ed.ta&&!ed.barra.contains(document.activeElement))cerrar(); },0));
    document.addEventListener("pointerdown",fuera,true);
    E.State.setSel(miembros(gid).map(o=>o.id));
    ir(i,j); const seguir=()=>{ if(!ed)return; ubicar(); bucle=requestAnimationFrame(seguir); }; seguir();
    return true;
  }
  function fuera(e){ if(!ed)return; if(e.target===ed.ta||ed.barra.contains(e.target))return;
    /* un clic en otra celda de la misma tabla la abre; fuera de la tabla, termina */
    const r=vp.getBoundingClientRect(), p=E.View.screenToDoc(e.clientX-r.left,e.clientY-r.top), c=celdaEn(ed.gid,p);
    if(c&&vp.contains(e.target)){ e.preventDefault(); e.stopImmediatePropagation(); guardarCelda(true); ir(c[0],c[1]); return; }
    cerrar(); }
  function celdaEn(gid,p){ const b=caja(gid), m=tablaDe(gid); if(!b||!m)return null;
    if(p.x<b.x||p.y<b.y||p.x>b.x+b.w||p.y>b.y+b.h)return null;
    const F=(ed&&ed.gid===gid?ed.comp:m.comp).filas;
    return [Math.min(F.length-1,Math.floor((p.y-b.y)/(b.h/F.length))),Math.min(nc(F)-1,Math.floor((p.x-b.x)/(b.w/nc(F))))]; }
  function ir(i,j){ if(!ed)return; const F=ed.comp.filas;
    ed.i=Math.max(0,Math.min(F.length-1,i)); ed.j=Math.max(0,Math.min(nc(F)-1,j));
    ed.ta.value=(F[ed.i]&&F[ed.i][ed.j])||""; ed.cambiadoCelda=false;
    ed.barra.querySelector(".av-celdas__pos").textContent=`Fila ${ed.i+1} · columna ${ed.j+1}`;
    ubicar(true); ed.ta.focus(); ed.ta.select(); }
  /* la celda escrita pasa a comp.filas; la tabla se rehace sin guardar un paso (el paso es al terminar) */
  function guardarCelda(rehacerYa){ if(!ed)return; const F=ed.comp.filas, v=ed.ta.value.replace(/\r/g,"");
    while(F.length<=ed.i)F.push([]); while(F[ed.i].length<=ed.j)F[ed.i].push("");
    if(F[ed.i][ed.j]===v)return; F[ed.i][ed.j]=v; ed.cambiado=true; if(rehacerYa!==false)rehacer(); }
  function rehacer(){ if(!ed)return; const F=ed.comp.filas, n=nc(F); F.forEach(f=>{ while(f.length<n)f.push(""); });
    rehacerCompuesto(ed.gid,deep(ed.comp),{guardar:false}); ed.cambiado=true; }
  function ubicar(forzar){ if(!ed)return; const b=caja(ed.gid); if(!b)return cerrar();
    const z=E.View.zoom, p=E.View.docToScreen(b.x,b.y), F=ed.comp.filas, M=medidasTabla(F,b.w), n=nc(F);
    const rh=b.h/F.length, cw=b.w/n, llave=[p.x,p.y,z,b.w,b.h,ed.i,ed.j,F.length,n].join(",");
    if(!forzar&&llave===ed.llave)return; ed.llave=llave;
    Object.assign(ed.capa.style,{left:p.x+"px",top:p.y+"px",width:b.w+"px",height:b.h+"px",transform:`scale(${z})`});
    const t=(F[ed.i]&&F[ed.i][ed.j])||ed.ta.value, e=estiloCelda(ed.comp.op,ed.i,t), fs=M.fs*(rh/M.rowH);
    Object.assign(ed.ta.style,{left:(ed.j*cw)+"px",top:(ed.i*rh)+"px",width:cw+"px",height:rh+"px",
      font:`${e.weight} ${fs}px/${1.2} '${e.font}',sans-serif`,color:e.color,background:e.fondo,textAlign:e.align,
      padding:`${Math.max(0,(rh-fs*1.2)/2)}px ${M.pad}px`,outlineWidth:(2/z)+"px",caretColor:e.color});
    const bw=ed.barra.offsetWidth||320, top=p.y-ed.barra.offsetHeight-8;
    ed.barra.style.left=Math.max(4,Math.min(vp.clientWidth-bw-4,p.x))+"px";
    ed.barra.style.top=(top<4?p.y+b.h*z+8:top)+"px"; }
  function teclas(e){ if(!ed)return; const F=ed.comp.filas, n=nc(F);
    if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); return cerrar(); }
    if(e.key==="Tab"){ e.preventDefault(); e.stopPropagation(); guardarCelda(false);
      let i=ed.i, j=ed.j+(e.shiftKey?-1:1);
      if(j>=n){ j=0; i++; } if(j<0){ j=n-1; i--; }
      if(i>=F.length){ F.push(Array(n).fill("")); }
      if(i<0){ i=0; j=0; }
      rehacer(); return ir(i,j); }
    if(e.key==="Enter"&&!e.shiftKey&&!e.altKey){ e.preventDefault(); e.stopPropagation(); guardarCelda(false);
      if(ed.i+1>=F.length)F.push(Array(n).fill("")); rehacer(); return ir(ed.i+1,ed.j); }
    if((e.key==="ArrowUp"||e.key==="ArrowDown")&&!e.shiftKey){ e.preventDefault(); guardarCelda(); return ir(ed.i+(e.key==="ArrowUp"?-1:1),ed.j); }
    const ta=ed.ta, ini=ta.selectionStart===0&&ta.selectionEnd===0, fin=ta.selectionStart===ta.value.length;
    if(e.key==="ArrowLeft"&&ini&&ed.j>0){ e.preventDefault(); guardarCelda(); return ir(ed.i,ed.j-1); }
    if(e.key==="ArrowRight"&&fin&&ed.j<n-1){ e.preventDefault(); guardarCelda(); return ir(ed.i,ed.j+1); }
    e.stopPropagation();   // lo demás es escribir: ningún atajo del lienzo
  }
  /* pegar un bloque de una hoja de cálculo llena las celdas desde la actual y agranda la tabla si hace falta */
  function pegar(e){ const t=(e.clipboardData||window.clipboardData).getData("text"); if(!/[\t\n]/.test(t.trim()))return;
    e.preventDefault(); const bloque=t.replace(/\r/g,"").replace(/\n$/,"").split("\n").map(l=>l.split("\t"));
    const F=ed.comp.filas;
    bloque.forEach((fila,a)=>fila.forEach((v,b)=>{ const i=ed.i+a, j=ed.j+b; while(F.length<=i)F.push([]); while(F[i].length<=j)F[i].push(""); F[i][j]=v.trim(); }));
    rehacer(); ir(ed.i,ed.j); }
  function cerrar(){ if(!ed)return; const e=ed; guardarCelda(true); ed=null; cancelAnimationFrame(bucle);
    document.removeEventListener("pointerdown",fuera,true);
    e.capa.remove(); e.barra.remove();
    if(e.cambiado){ E.History.snap("Editar tabla"); E.Props.refresh(); }
    const m=miembros(e.gid); if(m.length)E.State.setSel(m.map(o=>o.id)); }
  /* entradas: doble clic sobre una celda, Intro con la tabla elegida */
  if(vp)vp.addEventListener("dblclick",e=>{
    if(ed)return; const r=vp.getBoundingClientRect(), p=E.View.screenToDoc(e.clientX-r.left,e.clientY-r.top);
    const st=E.State.st, t=[...st.objects].reverse().find(o=>o.comp&&o.comp.tipo==="tabla"&&o.groupId&&!o.locked&&!o.hidden&&celdaEn(o.groupId,p));
    if(!t)return; e.preventDefault(); e.stopImmediatePropagation();
    const c=celdaEn(t.groupId,p); abrir(t.groupId,c[0],c[1]); },true);
  addEventListener("keydown",e=>{ if(ed||e.key!=="Enter"||e.ctrlKey||e.metaKey||e.altKey)return;
    const a=document.activeElement; if(a&&(a.matches("input,select,textarea,button")||a.isContentEditable))return;
    if(typeof TEXTO_EN_EDICION!=="undefined"&&TEXTO_EN_EDICION!=null)return;
    const s=E.State.selObjs(), g=s[0]&&s[0].groupId; if(!g||!s.every(o=>o.groupId===g)||!tablaDe(g))return;
    e.preventDefault(); e.stopImmediatePropagation(); abrir(g,0,0); },true);
  return {abrir,cerrar,abierta:()=>!!ed};
})();
Avz.celdas=Celdas;

/* ============================================================ ELEMENTOS */
const MARCOS=[
  {n:"Rectángulo",mask:"none"},{n:"Redondeado",mask:"round"},{n:"Círculo",mask:"circle"},
  {n:"Arco",mask:"path",d:"M0 100V50A50 50 0 0 1 100 50V100Z",r:[.75,1]},
  {n:"Hexágono",mask:"path",d:_ngon(6)},{n:"Rombo",mask:"path",d:_ngon(4)},{n:"Triángulo",mask:"path",d:_ngon(3)},
  {n:"Estrella",mask:"path",d:_star(5,.5)},{n:"Destello",mask:"path",d:_star(8,.72)},
  {n:"Corazón",mask:"path",d:(FORMAS.find(f=>f.n==="Corazón")||{}).d},
  {n:"Gota",mask:"path",d:(FORMAS.find(f=>f.n==="Gota")||{}).d},
  {n:"Orgánica",mask:"path",d:(FORMAS.find(f=>f.n==="Blob 2")||{}).d},
  {n:"Sello",mask:"path",d:_burst(16,40)},
  {n:"Escudo",mask:"path",d:(FORMAS.find(f=>f.n==="Escudo")||{}).d},
].filter(m=>m.mask!=="path"||m.d);
const COLLAGES=[
  {n:"Dos columnas",c:[[0,0,.5,1],[.5,0,.5,1]]},
  {n:"Dos filas",c:[[0,0,1,.5],[0,.5,1,.5]]},
  {n:"Tres columnas",c:[[0,0,1/3,1],[1/3,0,1/3,1],[2/3,0,1/3,1]]},
  {n:"Cuadrícula 2×2",c:[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,.5,.5],[.5,.5,.5,.5]]},
  {n:"Destacada + 2",c:[[0,0,.62,1],[.62,0,.38,.5],[.62,.5,.38,.5]]},
  {n:"Destacada + 3",c:[[0,0,1,.62],[0,.62,1/3,.38],[1/3,.62,1/3,.38],[2/3,.62,1/3,.38]]},
  {n:"Mosaico",c:[[0,0,.5,.6],[.5,0,.5,.4],[0,.6,.5,.4],[.5,.4,.5,.6]]},
  {n:"Cuadrícula 3×3",c:[0,1,2].flatMap(i=>[0,1,2].map(j=>[j/3,i/3,1/3,1/3]))},
];
function marcoFoto(m){
  const d=E.State.st.doc, s=redondo(Math.min(d.w,d.h)*.55), r=m.r||[1,1];
  const o=NEW.image({name:"Marco · "+m.n+" (suelta una foto)",w:redondo(s*r[0]),h:redondo(s*r[1]),mask:m.mask,radius:redondo(s*.08)});
  if(m.mask==="path")o.maskD=m.d;
  E.Panels.add(o);
}
function collage(c){
  const d=E.State.st.doc, g=redondo(Math.min(d.w,d.h)*.012), objs=c.c.map(([x,y,w,h],i)=>NEW.image({name:`Collage · celda ${i+1} (suelta una foto)`,
    x:redondo(x*d.w+(x>0?g/2:0)),y:redondo(y*d.h+(y>0?g/2:0)),w:redondo(w*d.w-(x>0?g/2:0)-(x+w<.999?g/2:0)),h:redondo(h*d.h-(y>0?g/2:0)-(y+h<.999?g/2:0))}));
  objs.forEach(o=>o.id=uid()); E.State.st.objects.unshift(...objs);
  E.Render.all(); E.State.setSel(objs.map(o=>o.id)); E.Layers.refresh(); E.History.snap("Collage: "+c.n);
  toast("Collage al fondo: arrastra fotos del banco sobre cada celda (o doble clic)");
}
/* insignias y stickers de la marca (por roles: siguen la paleta) */
const INSIGNIAS=[
  {n:"Sello «Nuevo»",k:"nuevo novedad",hacer:()=>{ const R=roles(), s=redondo(base()*.22);
    return [NEW.shape({name:"Sello",shape:"path",d:_burst(16,40),w:s,h:s,x:0,y:0,fill:{type:"solid",c1:R.brandA,c2:R.brandA,angle:90},palRole:"brandA"}),
      NEW.text({name:"Sello · texto",text:"NUEVO",font:"Archivo",weight:900,size:redondo(s*.2),x:0,y:redondo(s*.38),w:s,align:"center",upper:true,color:R.ctaText,palRole:"ctaText"})]; }},
  {n:"En vivo",k:"en vivo transmision live",hacer:()=>{ const R=roles(), fs=redondo(base()*.034), h=redondo(fs*2.1), w=redondo(fs*7.8);
    return [NEW.shape({name:"En vivo · fondo",shape:"rect",x:0,y:0,w,h,radius:redondo(h/2),fill:{type:"solid",c1:R.brandA,c2:R.brandA,angle:90},palRole:"brandA"}),
      NEW.shape({name:"En vivo · punto",shape:"ellipse",x:redondo(h*.4),y:redondo(h*.32),w:redondo(h*.36),h:redondo(h*.36),fill:{type:"solid",c1:R.ctaText,c2:R.ctaText,angle:90},palRole:"ctaText"}),
      NEW.text({name:"En vivo · texto",text:"EN VIVO",font:"Archivo",weight:800,size:fs,x:redondo(h*.95),y:redondo((h-fs*1.2)/2),w:w-redondo(h*1.1),ls:1.5,upper:true,color:R.ctaText,palRole:"ctaText"})]; }},
  {n:"Hoy",k:"hoy fecha dia",hacer:()=>{ const R=roles(), s=redondo(base()*.16);
    return [NEW.shape({name:"Hoy · círculo",shape:"ellipse",x:0,y:0,w:s,h:s,fill:{type:"solid",c1:R.brandA,c2:R.brandA,angle:90},palRole:"brandA"}),
      NEW.text({name:"Hoy · texto",text:"HOY",font:"Archivo",weight:900,size:redondo(s*.3),x:0,y:redondo(s*.32),w:s,align:"center",color:R.ctaText,palRole:"ctaText"})]; }},
  {n:"Última hora",k:"urgente ultima hora alerta",hacer:()=>{ const R=roles(), fs=redondo(base()*.04), w=redondo(fs*10), h=redondo(fs*2);
    return [NEW.shape({name:"Última hora · banda",shape:"rect",x:0,y:0,w,h,fill:{type:"solid",c1:R.brandA,c2:R.brandA,angle:90},palRole:"brandA"}),
      NEW.text({name:"Última hora · texto",text:"ÚLTIMA HORA",font:"Archivo",weight:900,size:fs,x:redondo(fs*.6),y:redondo((h-fs*1.2)/2),w:w-redondo(fs*1.2),ls:2,upper:true,color:R.ctaText,palRole:"ctaText"})]; }},
  {n:"Desliza",k:"desliza carrusel siguiente flecha",hacer:()=>{ const R=roles(), fs=redondo(base()*.032);
    return [NEW.text({name:"Desliza · texto",text:"Desliza",font:"Archivo",weight:700,size:fs,x:0,y:0,w:redondo(fs*4.4),color:R.text,palRole:"text"}),
      NEW.shape({name:"Desliza · flecha",shape:"arrow",x:redondo(fs*4.6),y:redondo(fs*.1),w:redondo(fs*3),h:redondo(fs),fill:{type:"none",c1:R.brandA,c2:R.brandA,angle:90},stroke:{c:R.brandA,w:redondo(fs*.14)},palRole:"brandA",palRoleEn:"stroke"})]; }},
  {n:"Contador de página",k:"pagina carrusel 1/5 numero",hacer:()=>{ const R=roles(), fs=redondo(base()*.026), h=redondo(fs*1.9), w=redondo(fs*3.6);
    return [NEW.shape({name:"Contador · fondo",shape:"rect",x:0,y:0,w,h,radius:redondo(h/2),fill:{type:"solid",c1:R.soft,c2:R.soft,angle:90},palRole:"soft"}),
      NEW.text({name:"Contador · texto",text:"1/5",font:"Inter",weight:700,size:fs,x:0,y:redondo((h-fs*1.2)/2),w,align:"center",color:R.text,palRole:"text"})]; }},
  {n:"Comillas",k:"cita frase comillas",hacer:()=>{ const R=roles(), fs=redondo(base()*.24);
    return [NEW.text({name:"Comillas",text:"“",font:"Archivo",weight:900,size:fs,x:0,y:0,w:redondo(fs*.6),lh:1,color:R.brandA,palRole:"brandA"})]; }},
  {n:"Dato",k:"dato cifra etiqueta",hacer:()=>{ const R=roles(), fs=redondo(base()*.03), w=redondo(fs*5), h=redondo(fs*2);
    return [NEW.shape({name:"Dato · fondo",shape:"path",d:(FORMAS.find(f=>f.n==="Etiqueta")||{d:"M0 0H100V100H0Z"}).d,x:0,y:0,w,h,fill:{type:"solid",c1:R.brandA,c2:R.brandA,angle:90},palRole:"brandA"}),
      NEW.text({name:"Dato · texto",text:"EL DATO",font:"Archivo",weight:800,size:fs,x:redondo(fs*.5),y:redondo((h-fs*1.2)/2),w:w-fs,ls:1.5,upper:true,color:R.ctaText,palRole:"ctaText"})]; }},
];
const vis=(svg)=>`<svg viewBox="0 0 100 100" aria-hidden="true">${svg}</svg>`;
function elementos(){
  const R=roles();
  const forma=(s,extra)=>()=>{ const b=NEW.shape({shape:s,...(extra||{})});
    if(s==="line"||s==="arrow"){ b.h=40; b.w=420; b.stroke={c:R.brandA,w:6}; b.fill.type="none"; b.palRole="brandA"; b.palRoleEn="stroke"; }
    else { b.fill.c1=b.fill.c2=R.brandA; delete b.fill.stops; b.palRole="brandA"; }
    E.Panels.add(b); };
  const ruta=(nombre,d,w,h)=>()=>E.Panels.add(NEW.shape({name:nombre,shape:"path",d,w:w||320,h:h||320,fill:{type:"solid",c1:R.brandA,c2:R.brandA,angle:90},palRole:"brandA"}));
  const L=[];
  const add=(sec,n,k,prev,hacer)=>L.push({sec,n,k:(n+" "+(k||"")).toLowerCase(),prev,hacer});
  add("Formas","Rectángulo","cuadrado caja",vis('<rect x="14" y="24" width="72" height="52"/>'),forma("rect"));
  add("Formas","Redondeado","pastilla tarjeta",vis('<rect x="14" y="24" width="72" height="52" rx="12"/>'),forma("rect",{radius:28}));
  add("Formas","Círculo","elipse punto",vis('<circle cx="50" cy="50" r="34"/>'),forma("ellipse",{w:300,h:300}));
  add("Formas","Triángulo","",vis('<path d="M50 16 86 82H14Z"/>'),forma("triangle"));
  add("Formas","Estrella","",vis(`<path d="${_star(5,.45)}"/>`),forma("star",{w:300,h:300}));
  add("Formas","Más formas…","biblioteca blob cinta escudo",vis('<path d="M30 30h40v40H30z" opacity=".4"/><path d="M50 18v64M18 50h64" stroke-width="8" stroke="currentColor"/>'),()=>E.Panels.ir("shp"));
  add("Líneas y flechas","Línea","separador",vis('<path d="M12 50h76" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>'),forma("line"));
  add("Líneas y flechas","Línea gruesa","filete barra",vis('<rect x="12" y="44" width="76" height="12"/>'),()=>E.Panels.add(NEW.shape({name:"Filete",shape:"rect",w:420,h:12,fill:{type:"solid",c1:R.brandA,c2:R.brandA,angle:90},palRole:"brandA"})));
  add("Líneas y flechas","Flecha","derecha conector",vis('<path d="M12 50h62" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M90 50 66 34v32Z"/>'),forma("arrow"));
  add("Líneas y flechas","Flecha doble","",vis(`<path d="${(FORMAS.find(f=>f.n==="Doble flecha")||{}).d}"/>`),ruta("Flecha doble",(FORMAS.find(f=>f.n==="Doble flecha")||{}).d,420,200));
  add("Líneas y flechas","Flecha bloque","",vis(`<path d="${(FORMAS.find(f=>f.n==="Flecha bloque")||{}).d}"/>`),ruta("Flecha bloque",(FORMAS.find(f=>f.n==="Flecha bloque")||{}).d,360,240));
  add("Líneas y flechas","Cheurón","avance punta",vis(`<path d="${(FORMAS.find(f=>f.n==="Chevron")||{}).d}"/>`),ruta("Cheurón",(FORMAS.find(f=>f.n==="Chevron")||{}).d,240,280));
  MARCOS.forEach(m=>add("Marcos para fotos",m.n,"marco foto mascara recorte "+m.mask,
    vis(m.mask==="path"?`<path d="${m.d}" opacity=".55"/>`:m.mask==="circle"?'<circle cx="50" cy="50" r="40" opacity=".55"/>':`<rect x="12" y="16" width="76" height="68" rx="${m.mask==="round"?12:0}" opacity=".55"/>`)
      +'<path d="m30 66 14-14 10 10 8-8 10 12" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>',()=>marcoFoto(m)));
  COLLAGES.forEach(c=>add("Cuadrículas y collages",c.n,"collage cuadricula fotos grid",
    vis(c.c.map(([x,y,w,h])=>`<rect x="${8+x*84+1.5}" y="${8+y*84+1.5}" width="${w*84-3}" height="${h*84-3}" rx="2" opacity=".55"/>`).join("")),()=>collage(c)));
  INSIGNIAS.forEach(s=>add("Insignias de la marca",s.n,s.k,null,()=>centrarYAgregar(s.hacer(),"Insignia: "+s.n)));
  add("Datos","Columnas","grafico barras estadistica",ic("grafico","ico--lg"),()=>dlgGrafico({op:{tipo:"columnas",valores:true,colores:"marca"},datos:null}));
  add("Datos","Barras","grafico ranking horizontal",ic("grafico","ico--lg"),()=>dlgGrafico({op:{tipo:"barras",valores:true,colores:"marca"},datos:null}));
  add("Datos","Línea","grafico linea tendencia evolucion serie tiempo",ic("linea-grafico","ico--lg"),()=>dlgGrafico({op:{tipo:"linea",valores:true,colores:"marca"},datos:[{e:"2021",v:38},{e:"2022",v:45},{e:"2023",v:41},{e:"2024",v:57},{e:"2025",v:63}]}));
  add("Datos","Área","grafico area evolucion acumulado series",ic("area-grafico","ico--lg"),()=>dlgGrafico({op:{tipo:"area",valores:false,colores:"marca",series:["Presupuesto","Ejecutado"]},
    datos:[{e:"T1",v:120,vs:[120,64]},{e:"T2",v:150,vs:[150,98]},{e:"T3",v:170,vs:[170,131]},{e:"T4",v:210,vs:[210,176]}]}));
  add("Datos","Circular","grafico torta pastel porcentaje",ic("torta","ico--lg"),()=>dlgGrafico({op:{tipo:"circular",valores:false,colores:"marca"},datos:[{e:"Sí",v:62},{e:"No",v:28},{e:"No sabe",v:10}]}));
  add("Datos","Anillo","grafico dona porcentaje",ic("torta","ico--lg"),()=>dlgGrafico({op:{tipo:"anillo",valores:false,colores:"marca"},datos:[{e:"Ejecutado",v:68},{e:"Pendiente",v:32}]}));
  add("Datos","Tabla","tabla cuadro filas columnas",ic("tabla","ico--lg"),()=>dlgTabla());
  add("Datos","Código QR","qr enlace codigo",ic("qr","ico--lg"),()=>dlgQR());
  return L;
}
function pintarElementos(lp){
  const R=roles(), q=(Avz._eleQ||"").toLowerCase().trim(), items=elementos().filter(it=>!q||it.k.includes(q)||it.sec.toLowerCase().includes(q));
  const secs=[...new Set(items.map(i=>i.sec))];
  lp.innerHTML=`<div class="p-title">Elementos</div>
    <input type="search" id="eleq" placeholder="Buscar: marco, flecha, gráfico, QR, collage…" value="${esc(Avz._eleQ||"")}" style="width:100%;margin-bottom:6px">
    ${secs.map(s=>`<div class="av-ele-sec">${esc(s)}</div><div class="av-ele ${s==="Insignias de la marca"?"av-ele--ancha":""}">`+
      items.filter(i=>i.sec===s).map(it=>`<button class="av-celda" data-ele="${esc(it.sec+"|"+it.n)}" title="${esc(it.n)}" style="--av-color:${R.brandA}">
        ${it.prev?`<span class="av-celda__vis">${it.prev}</span>`:`<span class="av-celda__vis av-celda__vis--img" data-ins="${esc(it.n)}"></span>`}<span class="av-celda__nom">${esc(it.n)}</span></button>`).join("")+`</div>`).join("")}
    <div class="av-ele-sec">Íconos <button class="av-enlace" id="ele-ico">ver todos (${Object.keys(ICONS).length})</button></div>
    <div class="icon-grid" id="ele-icos"></div>
    <p class="note" style="margin-top:10px">Los marcos y las celdas de collage son <b>fotos con forma</b>: arrastra una foto del banco encima para colocarla, doble clic para <b>recortar</b> dentro del marco. Gráficos, tablas y QR se editan con «Editar datos».</p>`;
  const iq=lp.querySelector("#eleq");
  iq.oninput=()=>{ Avz._eleQ=iq.value; pintarElementos(lp); const n=lp.querySelector("#eleq"); n.focus(); n.setSelectionRange(n.value.length,n.value.length); };
  lp.querySelectorAll("[data-ele]").forEach(b=>b.onclick=()=>{ const it=items.find(x=>x.sec+"|"+x.n===b.dataset.ele); if(it)it.hacer(); });
  /* miniaturas reales de las insignias (con la paleta activa) */
  lp.querySelectorAll("[data-ins]").forEach(el=>{ const s=INSIGNIAS.find(x=>x.n===el.dataset.ins); if(!s)return;
    diferir(el,()=>{ const objs=s.hacer(); const W=Math.max(...objs.map(o=>o.x+o.w))+8, H=Math.max(...objs.map(o=>o.y+(o.type==="text"?o.size*1.3:o.h)))+8;
      miniatura("ins:"+s.n+":"+E.State.st.pal+(E.State.st.palVar||0),()=>({doc:{w:W,h:H,bg:{type:"none"}},objects:objs.map(o=>({...o,x:o.x+4,y:o.y+4}))}),160,true)
        .then(u=>{ if(u)el.style.backgroundImage=`url(${u})`; }); }); });
  const qi=q.replace(/\s+/g," ");
  const icos=Object.entries(ICONS).filter(([n,v])=>!qi||n.includes(qi)||(v.k||"").includes(qi)).slice(0,qi?120:24);
  const g=lp.querySelector("#ele-icos");
  g.innerHTML=icos.map(([n])=>`<button class="icon-cell" data-i="${esc(n)}" title="${esc(n)}">${E.Render.iconSvg({icon:n,color:"currentColor",sw:2})}</button>`).join("");
  g.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>E.Panels.add(NEW.icon({icon:b.dataset.i,color:R.brandA,palRole:"brandA",name:"Ícono · "+b.dataset.i})));
  lp.querySelector("#ele-ico").onclick=()=>E.Panels.ir("ico");
}

/* ============================================================ MARCA: colores, tipografías, estilos, logos */
let diseno=null;   // /api/design (con servidor): fuentes y marca del perfil
const fuentesPerfil=[];
async function cargarDiseno(){
  if(!/^https?:$/.test(location.protocol))return null;
  try{ const r=await fetch("api/design",{cache:"no-store"}); if(!r.ok)return null; diseno=await r.json(); }catch(_){ return null; }
  /* tipografías del perfil (archivos locales): se registran con su familia y peso y entran en el selector */
  const PESOS={thin:100,hairline:100,extralight:200,ultralight:200,light:300,regular:400,book:400,normal:400,medium:500,
    semibold:600,demibold:600,bold:700,extrabold:800,ultrabold:800,black:900,heavy:900};
  for(const [nom,url] of Object.entries((diseno&&diseno.fuentes)||{})){
    const partes=nom.replace(/\[.*?\]/g,"").split(/[-_]/), fam=partes[0].replace(/([a-z])([A-Z])/g,"$1 $2").trim();
    const resto=partes.slice(1).join("").toLowerCase(), italica=/italic|oblique/.test(resto), estilo=resto.replace(/italic|oblique/,"");
    const peso=PESOS[estilo]||400;
    try{ const ff=new FontFace(fam,`url("${url}")`,{weight:String(peso),style:italica?"italic":"normal"}); document.fonts.add(ff); ff.load().catch(()=>{});
      if(!FONTS.includes(fam)){ FONTS.push(fam); fuentesPerfil.push(fam); } }catch(_){}
  }
  if(E.Panels.panelActual()==="mar")E.Panels.paint();
  return diseno;
}
const ESTILOS=[
  {k:"titular",n:"Titular",font:"Archivo",weight:900,r:.085,lh:1.06,rol:"text",ej:"Titular de la pieza"},
  {k:"subtitulo",n:"Subtítulo",font:"Archivo",weight:600,r:.046,lh:1.15,rol:"text",ej:"Subtítulo de apoyo"},
  {k:"antetitulo",n:"Antetítulo",font:"Archivo",weight:700,r:.028,lh:1.2,ls:2.4,upper:true,rol:"brandA",ej:"ANTETÍTULO"},
  {k:"cuerpo",n:"Cuerpo",font:"Source Sans 3",weight:400,r:.032,lh:1.4,rol:"text",ej:"Texto corrido, claro y con datos."},
  {k:"cita",n:"Cita",font:"Source Sans 3",weight:600,italic:true,r:.046,lh:1.3,rol:"text",ej:"«Una frase que moviliza.»"},
  {k:"cifra",n:"Cifra",font:"Inter",weight:700,r:.2,lh:1,ls:-2,rol:"brandA",ej:"88%"},
  {k:"pie",n:"Pie de foto",font:"Source Sans 3",weight:400,r:.024,lh:1.35,rol:"muted",ej:"Pie de foto o fuente"},
];
const PARES=[
  {n:"Institucional",t:"Archivo",tw:900,c:"Source Sans 3"},
  {n:"Datos",t:"Inter",tw:700,c:"Source Sans 3"},
  {n:"Editorial",t:"Archivo",tw:800,c:"Inter"},
  {n:"Lectura fácil",t:"Atkinson Hyperlegible",tw:700,c:"Atkinson Hyperlegible"},
];
function aplicarEstilo(o,es){ const R=roles();
  Object.assign(o,{font:es.font,weight:es.weight,italic:!!es.italic,size:Math.max(8,redondo(base()*es.r)),lh:es.lh,ls:es.ls||0,upper:!!es.upper,
    color:R[es.rol],palRole:es.rol}); if(o.colorG)o.colorG.on=false; }
function usarEstilo(es){
  const textos=E.State.selObjs().filter(o=>o.type==="text");
  if(textos.length){ textos.forEach(o=>aplicarEstilo(o,es)); E.Render.all(); E.History.snap("Estilo: "+es.n); E.Props.refresh(); return; }
  const d=E.State.st.doc, o=NEW.text({name:es.n,text:es.ej,w:redondo(d.w*.8)}); aplicarEstilo(o,es); E.Panels.add(o);
}
function usarPar(p){
  const textos=E.State.selObjs().filter(o=>o.type==="text");
  if(textos.length){ const max=Math.max(...textos.map(o=>o.size));
    textos.forEach(o=>{ if(o.size>=max*.75){ o.font=p.t; o.weight=p.tw; } else { o.font=p.c; if(o.weight>600)o.weight=600; } });
    E.Render.all(); E.History.snap("Tipografías: "+p.n); E.Props.refresh(); return; }
  const R=roles(), d=E.State.st.doc, b=base();
  const t=NEW.text({name:"Título",text:"Titular de la pieza",font:p.t,weight:p.tw,size:redondo(b*.075),lh:1.08,w:redondo(d.w*.8),x:0,y:0,color:R.text,palRole:"text"});
  const c=NEW.text({name:"Cuerpo",text:"Texto de apoyo con la tipografía de lectura.",font:p.c,weight:400,size:redondo(b*.032),lh:1.4,w:redondo(d.w*.8),x:0,y:redondo(b*.075*2.4),color:R.text,palRole:"text"});
  centrarYAgregar([t,c],"Combinación: "+p.n,{agrupar:false});
}
function aplicarColor(c){
  const sel=E.State.selObjs();
  if(!sel.length){ E.State.st.doc.bg={type:"solid",c1:c,c2:c,angle:180}; E.Render.all(); E.History.snap("Fondo"); toast("Fondo del lienzo"); return; }
  sel.forEach(o=>{ delete o.palRole;
    if(o.type==="text"){ o.color=c; if(o.colorG)o.colorG.on=false; }
    else if(o.type==="shape"){ if(o.fill.type==="none"||o.shape==="line"||o.shape==="arrow")o.stroke.c=c; else o.fill={...o.fill,type:"solid",c1:c}; }
    else if(o.type==="icon")o.color=c; });
  E.Render.all(); E.History.snap("Color de marca"); E.Props.refresh();
}
async function insertarUrl(url,nombre,anchoRel){
  try{ const du=await E.Banco.fuenteADataURL(url), im=new Image();
    await new Promise((ok,mal)=>{ im.onload=ok; im.onerror=mal; im.src=du; });
    const d=E.State.st.doc, w=redondo(d.w*(anchoRel||.3)), h=redondo(w*(im.height/im.width||1));
    E.Panels.add(NEW.image({src:du,w,h,name:nombre,origen:url}));
  }catch(_){ toast("No se pudo cargar «"+nombre+"»"); }
}
function pintarMarca(lp){
  const R=roles(), etq={bg:"Fondo",deep:"Profundo",brandA:"Acento",text:"Texto",muted:"Tenue",ctaText:"Sobre acento",soft:"Suave"};
  const fam=(g,t)=>`<div class="av-sub">${t}</div><div class="chips">`+Object.entries(TOKENS_COLOR[g]||{}).map(([k,v])=>`<button class="chip" data-col="${v}" title="${g}.${k} · ${v}" style="background:${v}"></button>`).join("")+`</div>`;
  const m=(diseno&&diseno.marca)||{}, logos=[...(m.logos||[])];
  Object.entries((diseno&&diseno.insumos)||{}).forEach(([k,u])=>{ if(!logos.some(l=>l.url===u))logos.push({nombre:k.replace(/_/g," "),url:u}); });
  const tit=m.titular||{};
  lp.innerHTML=`<div class="p-title">Kit de marca</div>
    <p class="note" style="margin-bottom:8px">Un clic aplica a lo seleccionado (texto, forma o ícono); sin selección, al fondo o como elemento nuevo.</p>
    <div class="av-ele-sec">Colores · paleta «${esc(E.State.st.pal)}»</div>
    <div class="av-roles">${Object.entries(etq).map(([k,t])=>`<button class="av-rol" data-col="${R[k]}" title="${t} · ${R[k]}"><i style="background:${R[k]}"></i><span>${t}</span></button>`).join("")}</div>
    ${fam("puka","Puka")}${fam("qillu","Q'illu")}${fam("neutral","Neutros")}${fam("fondos","Fondos")}
    <div class="av-ele-sec">Estilos de texto</div>
    <div class="av-estilos">${ESTILOS.map(es=>`<button class="av-estilo" data-est="${es.k}" style="font-family:'${es.font}';font-weight:${es.weight};${es.italic?"font-style:italic;":""}${es.upper?"text-transform:uppercase;letter-spacing:.06em;":""}font-size:${Math.max(12,Math.min(22,es.r*190))}px">${esc(es.n)}</button>`).join("")}</div>
    <div class="av-ele-sec">Tipografías${fuentesPerfil.length?` · ${fuentesPerfil.length} del perfil`:""}</div>
    <div class="av-fuentes">${FONTS.map(f=>`<button class="av-fuente" data-fuente="${esc(f)}" style="font-family:'${esc(f)}'"><b>Aa</b><span>${esc(f)}${fuentesPerfil.includes(f)?" · perfil":""}</span></button>`).join("")}</div>
    <div class="av-ele-sec">Combinaciones tipográficas</div>
    <div class="av-pares">${PARES.concat(fuentesPerfil.slice(0,2).map(f=>({n:"Perfil · "+f,t:f,tw:700,c:"Source Sans 3"}))).map((p,i)=>`<button class="av-par" data-par="${i}">
      <span style="font-family:'${esc(p.t)}';font-weight:${p.tw}">${esc(p.n)}</span><small style="font-family:'${esc(p.c)}'">${esc(p.t)} + ${esc(p.c)}</small></button>`).join("")}</div>
    <div class="av-ele-sec">Logos y recursos del perfil</div>
    ${logos.length?`<div class="av-logos">${logos.map((l,i)=>`<button class="av-logo" data-logo="${i}" title="${esc(l.nombre)}"><img src="${esc(l.url)}" alt="" loading="lazy"></button>`).join("")}</div>`
      :`<p class="note">${E.Banco.activo()?"El perfil no tiene logos en su carpeta (<code>rutas.logos</code>).":"Abre el editor con su servidor para traer los logos y tipografías del perfil."}</p>`}
    ${tit.nombre?`<div class="av-ele-sec">Firma</div><button class="p-btn" id="mar-firma" style="width:100%">${esc(tit.nombre)}<br><small class="note">${esc(tit.rol||"")}</small></button>`:""}`;
  lp.querySelectorAll("[data-col]").forEach(b=>b.onclick=()=>aplicarColor(b.dataset.col));
  lp.querySelectorAll("[data-est]").forEach(b=>b.onclick=()=>usarEstilo(ESTILOS.find(e=>e.k===b.dataset.est)));
  const pares=PARES.concat(fuentesPerfil.slice(0,2).map(f=>({n:"Perfil · "+f,t:f,tw:700,c:"Source Sans 3"})));
  lp.querySelectorAll("[data-par]").forEach(b=>b.onclick=()=>usarPar(pares[+b.dataset.par]));
  lp.querySelectorAll("[data-fuente]").forEach(b=>b.onclick=()=>{ const f=b.dataset.fuente, textos=E.State.selObjs().filter(o=>o.type==="text");
    if(textos.length){ textos.forEach(o=>o.font=f); E.Render.all(); E.History.snap("Fuente: "+f); E.Props.refresh(); }
    else { const o=NEW.text({name:"Texto · "+f,text:"Texto en "+f,font:f,size:redondo(base()*.05),w:redondo(E.State.st.doc.w*.7),color:roles().text,palRole:"text"}); E.Panels.add(o); } });
  lp.querySelectorAll("[data-logo]").forEach(b=>b.onclick=()=>{ const l=logos[+b.dataset.logo]; insertarUrl(l.url,"Logo · "+l.nombre,.28); });
  const fb=lp.querySelector("#mar-firma");
  if(fb)fb.onclick=()=>{ const R2=roles(), b2=base();
    centrarYAgregar([NEW.text({name:"Firma · nombre",text:tit.nombre,font:"Archivo",weight:900,size:redondo(b2*.034),x:0,y:0,w:redondo(b2*.7),ls:1,upper:true,color:R2.text,palRole:"text"}),
      NEW.text({name:"Firma · cargo",text:tit.rol||"",font:"Archivo",weight:600,size:redondo(b2*.024),x:0,y:redondo(b2*.05),w:redondo(b2*.7),ls:1.5,upper:true,color:R2.muted,palRole:"muted"})],"Firma"); };
}
/* sección extra del panel Texto */
function textoExtra(lp){
  const div=document.createElement("div");
  div.innerHTML=`<div class="av-ele-sec">Estilos de la marca</div>
    <div class="av-estilos">${ESTILOS.map(es=>`<button class="av-estilo" data-est="${es.k}" style="font-family:'${es.font}';font-weight:${es.weight};${es.italic?"font-style:italic;":""}${es.upper?"text-transform:uppercase;letter-spacing:.06em;":""}font-size:${Math.max(12,Math.min(22,es.r*190))}px">${esc(es.n)}</button>`).join("")}</div>
    <div class="av-ele-sec">Combinaciones tipográficas</div>
    <div class="av-pares">${PARES.map((p,i)=>`<button class="av-par" data-par="${i}"><span style="font-family:'${esc(p.t)}';font-weight:${p.tw}">${esc(p.n)}</span><small style="font-family:'${esc(p.c)}'">${esc(p.t)} + ${esc(p.c)}</small></button>`).join("")}</div>
    <p class="note">Con un texto seleccionado, el estilo se le aplica; sin selección, se añade uno nuevo.</p>`;
  lp.appendChild(div);
  div.querySelectorAll("[data-est]").forEach(b=>b.onclick=()=>usarEstilo(ESTILOS.find(e=>e.k===b.dataset.est)));
  div.querySelectorAll("[data-par]").forEach(b=>b.onclick=()=>usarPar(PARES[+b.dataset.par]));
}
Avz.textoExtra=textoExtra;

/* ============================================================ FOTOS: elegir del banco, reemplazar, recortar */
function elegirFoto(cb,titulo){
  let carpeta="", q="";
  const d=dialogo(titulo||"Elegir una foto",`
    <div class="av-fila"><label class="av-busca av-busca--ancha">${ic("buscar")}<input type="search" id="f-q" placeholder="Buscar: título, pie, lugar, etiqueta, álbum…"></label>
      <button class="est-boton est-boton--borde" id="f-subir">${ic("subir")}Subir del equipo…</button></div>
    <div class="av-chips" id="f-cats"></div><div class="av-fotos" id="f-grid"></div>
    <p class="est-nota">${E.Banco.activo()?(E.Banco.fototeca()?"La Mediateca (lo que ella muestra en «Todas», por día) y lo subido al editor.":"Banco de fotos del perfil."):"Banco embebido (sin servidor)."} El crédito de cada foto CC es obligatorio al publicar.</p>`,{ancho:900});
  const c=d.capa, todas=E.Banco.items();
  const pintar=()=>{
    // En el orden de la Mediateca: Mediateca, la marca por categoría (Logotipos, Marcos…), lo del editor.
    const cs=window.EstudioBanco?EstudioBanco.carpetas(todas).map(x=>x.valor):[...new Set(todas.map(f=>f.carpeta||"General"))].sort();
    c.querySelector("#f-cats").innerHTML=cs.length<2?"":[["","Todas"],...cs.map(x=>[x,x])].map(([v,t])=>`<button class="est-chip${carpeta===v?" on":""}" data-c="${esc(v)}">${esc(t)}</button>`).join("");
    c.querySelectorAll("#f-cats [data-c]").forEach(b=>b.onclick=()=>{ carpeta=b.dataset.c; pintar(); });
    /* como el panel Imagen: la búsqueda y los días de la Mediateca, miniaturas y pintado por partes (estudio-banco.js) */
    const EB=window.EstudioBanco||{coincide:(f,t)=>!t||((f.name||"")+" "+(f.credito||"")+" "+(f.carpeta||"")).toLowerCase().includes(t.toLowerCase()),
      agrupar:l=>[{nombre:"",items:l.slice(0,240)}],titulo:f=>f.name||"",miniatura:u=>u,
      pintar:(caja,gr,o)=>{ caja.innerHTML=gr[0].items.map(o.celda).join(""); o.alPintar([...caja.children]); }};
    const vis=todas.filter(f=>(!carpeta||(f.carpeta||"General")===carpeta)&&EB.coincide(f,q.trim()));
    vis.forEach((f,i)=>{ f.__v=i; });
    const g=c.querySelector("#f-grid");
    EB.pintar(g,EB.agrupar(vis),{lote:72,
      celda:f=>`<button class="av-foto" data-f="${f.__v}" title="${esc(EB.titulo(f))}${f.credito?" · "+esc(f.credito):""}"><img src="${esc(EB.miniatura(f.src))}" alt=""${EB.esMarca&&EB.esMarca(f)?' class="est-banco-marca"':""} loading="lazy" decoding="async"></button>`,
      vacio:`<p class="est-nota">${todas.length?"Ninguna foto coincide.":"El banco está vacío: sube una foto del equipo."}</p>`,
      alPintar:nodos=>nodos.forEach(b=>{ if(b.dataset.f==null)return;
        b.onclick=async()=>{ const f=vis[+b.dataset.f];
          try{ const du=await E.Banco.fuenteADataURL(f.src); d.cerrar(); cb(du,f.credito?f.name+" · "+f.credito:f.name,f.credito||"",f.src); }
          catch(_){ toast("No se pudo cargar la foto"); } }; })});
  };
  c.querySelector("#f-q").oninput=e=>{ q=e.target.value; pintar(); };
  c.querySelector("#f-subir").onclick=()=>E.Panels.pickImage((src,file)=>{ d.cerrar(); cb(src,(file&&file.name)||"Imagen","",""); });
  pintar();
}
function ponerFotoEn(o,du,nombre,credito,origen){
  o.src=du; o.name=nombre||o.name;
  o.origen=origen&&!String(origen).startsWith("data:")?origen:""; o.mejora=null; o.ox=0; o.oy=0; o.scale=1;
  E.Render.one(o.id); E.Layers.refresh(); E.State.setSel([o.id]); E.History.snap("Reemplazar imagen");
  toast("Foto en su marco ✓; doble clic para recortar"+(credito?" · crédito: "+credito:""));
  E.Mejora.auto(o);
}
Avz.elegirFoto=elegirFoto;

/* recorte dentro del marco: arrastrar desplaza, rueda o deslizador acerca; Intro/Esc o «Listo» terminan */
const Recorte=(()=>{
  let o=null, cap=null, inicio=null;
  function acotar(){ const l=PiezaGeo.limites(o); o.ox=clamp(o.ox,l.x0,l.x1); o.oy=clamp(o.oy,l.y0,l.y1); }
  function pintar(){
    if(!o||!cap)return;
    const z=E.View.zoom, p=E.View.docToScreen(o.x,o.y), w=o.w*z, h=o.h*z, s=o.scale||1;
    const caja=cap.querySelector(".av-recorte__caja");
    Object.assign(caja.style,{left:p.x+"px",top:p.y+"px",width:w+"px",height:h+"px",transform:`rotate(${o.rot||0}deg)${volteoCss(o)}`});
    const fa=cap.querySelector(".av-recorte__fantasma"), im=fa.firstElementChild;
    Object.assign(fa.style,{width:w+"px",height:h+"px",left:0,top:0});
    im.style.cssText=PiezaGeo.cssFoto(o)+`filter:brightness(${o.filters.br}%) contrast(${o.filters.ct}%) saturate(${o.filters.sat}%);outline-width:${1/s}px`;
    const r=cap.querySelector("#rec-zoom"); if(r){ r.value=Math.round(s*100); r.style.setProperty("--valor",((s-1)/3*100)+"%"); }
    E.Render.one(o.id); E.Render.overlay();
  }
  function empezar(obj){
    if(!obj||obj.type!=="image"||!obj.src||obj.locked)return;
    terminar(true); o=obj; o.scale=o.scale||1; o.ox=o.ox||0; o.oy=o.oy||0;
    E.State.setSel([o.id]);
    cap=document.createElement("div"); cap.className="av-recorte";
    cap.innerHTML=`<div class="av-recorte__caja"><div class="av-recorte__fantasma"><img alt="" draggable="false" src="${o.src}"></div></div>
      <div class="av-recorte__barra est-grupo">${ic("recorte")}<b>Recortar</b>
        <input type="range" id="rec-zoom" min="100" max="400" value="${Math.round(o.scale*100)}" title="Acercar dentro del marco" aria-label="Acercar">
        <button class="est-boton est-boton--sm" id="rec-reset">Restablecer</button>
        <button class="est-boton est-boton--sm est-boton--primario" id="rec-ok">${ic("hecho","ico--sm")}Listo</button></div>`;
    $("#viewport").appendChild(cap);
    cap.querySelector("#rec-zoom").oninput=e=>{ o.scale=e.target.value/100; acotar(); pintar(); };
    cap.querySelector("#rec-reset").onclick=()=>{ o.scale=1; o.ox=0; o.oy=0; pintar(); };
    cap.querySelector("#rec-ok").onclick=()=>terminar();
    /* el recorte se queda con el puntero: nada llega al lienzo (selección, rueda, doble clic) */
    ["pointerdown","pointermove","pointerup","dblclick","click"].forEach(t=>cap.addEventListener(t,e=>e.stopPropagation()));
    cap.addEventListener("wheel",e=>{ e.preventDefault(); e.stopPropagation(); o.scale=clamp(o.scale*(e.deltaY<0?1.06:1/1.06),1,4); acotar(); pintar(); },{passive:false});
    cap.addEventListener("pointerdown",e=>{
      if(e.target.closest(".av-recorte__barra"))return;
      if(!e.target.closest(".av-recorte__caja")&&!e.target.closest(".av-recorte__fantasma")){ terminar(); return; }
      e.preventDefault(); inicio={x:e.clientX,y:e.clientY,ox:o.ox,oy:o.oy}; cap.setPointerCapture(e.pointerId); });
    cap.addEventListener("pointermove",e=>{ if(!inicio)return;
      const z=E.View.zoom, a=-(o.rot||0)*Math.PI/180, dx=e.clientX-inicio.x, dy=e.clientY-inicio.y;
      const lx=(dx*Math.cos(a)-dy*Math.sin(a))/z*(o.flipX?-1:1), ly=(dx*Math.sin(a)+dy*Math.cos(a))/z*(o.flipY?-1:1);
      o.ox=inicio.ox+lx/o.w*100; o.oy=inicio.oy+ly/o.h*100; acotar(); pintar(); });
    cap.addEventListener("pointerup",()=>{ inicio=null; });
    let ult="";
    const seguir=()=>{ if(!cap)return; const p=E.View.docToScreen(0,0), k=E.View.zoom+","+p.x+","+p.y;
      if(k!==ult){ ult=k; pintar(); } requestAnimationFrame(seguir); };
    pintar(); requestAnimationFrame(seguir);
    toast("Recorte: arrastra la foto, rueda para acercar · Intro o «Listo» para terminar");
  }
  function terminar(silencio){
    if(!cap)return; cap.remove(); cap=null; const fue=o; o=null; inicio=null;
    if(fue&&!silencio){ E.Render.one(fue.id); E.History.snap("Recortar en el marco"); E.Props.refresh(); }
  }
  return {empezar,terminar,activo:()=>!!cap,pintar};
})();
Avz.recorte=Recorte;

/* ============================================================ TEXTO: efectos, resaltado, encajar */
function quitarResalte(t){ const st=E.State.st; st.objects=st.objects.filter(o=>o.resalteDe!==t.id); }
function sincronizarResaltes(){
  const st=E.State.st;
  st.objects.forEach(r=>{ if(!r.resalteDe)return;
    /* su texto: el de su id dentro de su grupo; si se duplicó, el texto de su mismo grupo */
    const t=st.objects.find(o=>o.id===r.resalteDe&&o.groupId===r.groupId)||st.objects.find(o=>o.type==="text"&&o.groupId&&o.groupId===r.groupId);
    if(!t)return; r.resalteDe=t.id;
    const px=redondo(t.size*.32), py=redondo(t.size*.14);
    const nv={x:t.x-px,y:t.y-py,w:t.w+2*px,h:(t.h||t.size*t.lh)+2*py,rot:t.rot||0};
    if(nv.x!==r.x||nv.y!==r.y||nv.w!==r.w||nv.h!==r.h||nv.rot!==r.rot){ Object.assign(r,nv); E.Render.one(r.id); } });
}
function efecto(t,k){
  const R=roles(), oscuroTxt=_lum(t.color&&t.color.startsWith("#")?t.color:T("neutral.900"))<.4;
  if(t.color==="transparent"&&t.colorHueco){ t.color=t.colorHueco; delete t.colorHueco; }
  t.shadow={...(t.shadow||{}),on:false}; t.outline={w:0,color:(t.outline&&t.outline.color)||T("neutral.900")};
  quitarResalte(t);
  if(k==="sombra")t.shadow={on:true,x:0,y:Math.max(1,redondo(t.size*.06)),blur:Math.max(2,redondo(t.size*.18)),color:TA("excepcionales.negro",".45")};
  if(k==="contorno")t.outline={w:Math.max(1,redondo(t.size*.035)),color:oscuroTxt?T("fondos.blanco"):T("neutral.900")};
  if(k==="hueco"){ t.colorHueco=t.color; t.outline={w:Math.max(1,redondo(t.size*.03)),color:t.color}; t.color="transparent"; }
  if(k==="neon")t.shadow={on:true,x:0,y:0,blur:Math.max(4,redondo(t.size*.35)),color:R.brandA};
  if(k==="resaltado"){
    const st=E.State.st, i=st.objects.indexOf(t), gid=t.groupId||uid(); t.groupId=gid;
    const r=NEW.shape({name:"Resaltado de «"+String(t.text).slice(0,18)+"»",shape:"rect",x:t.x,y:t.y,w:t.w,h:t.h,radius:redondo(t.size*.18),
      fill:{type:"solid",c1:R.brandA,c2:R.brandA,angle:90},palRole:"brandA",resalteDe:t.id,groupId:gid});
    r.id=uid(); st.objects.splice(i,0,r); t.color=R.ctaText; t.palRole="ctaText"; if(t.colorG)t.colorG.on=false;
    sincronizarResaltes();
  }
  E.Render.all(); E.History.snap("Efecto de texto: "+k); E.Props.refresh();
}
function medirTexto(o,size){
  const d=document.createElement("div");
  d.style.cssText=E.Render.textStyle({...o,size})+`position:absolute;left:-99999px;top:0;width:${o.w}px;white-space:pre-wrap;word-wrap:break-word;visibility:hidden;margin:0;padding:0`;
  d.textContent=o.text; document.body.appendChild(d); const h=d.offsetHeight; d.remove();
  const cv=document.createElement("canvas").getContext("2d");
  cv.font=`${o.italic?"italic ":""}${o.weight} ${size}px '${o.font}', sans-serif`;
  const palabras=(o.upper?o.text.toUpperCase():o.text).split(/\s+/).filter(Boolean);
  const ancho=Math.max(0,...palabras.map(p=>cv.measureText(p).width+Math.max(0,o.ls||0)*p.length));
  return {h,cabe:ancho<=o.w};
}
function encajar(o,altoMax){
  let a=6,b=Math.max(8,Math.min(900,o.size*4));
  for(let i=0;i<18;i++){ const m=(a+b)/2, r=medirTexto(o,m); if(r.h<=altoMax&&r.cabe)a=m; else b=m; }
  E.Texto.alAncho(o,false); o.size=Math.max(6,Math.floor(a)); E.Render.all(); E.History.snap("Encajar texto"); E.Props.refresh();
  toast(`Texto encajado: ${o.size} px en ${redondo(altoMax)} px de alto`);
}

/* ============================================================ COPIAR / PEGAR ESTILO */
const CAMPOS={text:["font","weight","italic","underline","color","colorG","align","lh","ls","upper","shadow","outline","size","arco"],
  shape:["fill","stroke","radius","shadow"],icon:["color","sw"],image:["filters","mask","maskD","radius","fit","ancla"]};
let estilo=null;
function colorDe(o){ return o.type==="text"?o.color:o.type==="shape"?(o.fill.type==="none"?o.stroke.c:o.fill.c1):o.type==="icon"?o.color:null; }
function copiarEstilo(){ const o=E.State.selObjs()[0]; if(!o){ toast("Selecciona un elemento para copiar su estilo"); return; }
  estilo={type:o.type,opacity:o.opacity??1,color:colorDe(o),campos:Object.fromEntries((CAMPOS[o.type]||[]).map(k=>[k,deep(o[k]??null)]))};
  toast("Estilo copiado: Ctrl+Alt+V para pegarlo"); E.Props.refresh(); }
function pegarEstilo(){ if(!estilo){ toast("Primero copia un estilo (Ctrl+Alt+C)"); return; }
  const sel=E.State.selObjs(); if(!sel.length)return;
  sel.forEach(o=>{ o.opacity=estilo.opacity;
    if(o.type===estilo.type)Object.entries(estilo.campos).forEach(([k,v])=>{ if(v!==null)o[k]=deep(v); else if(k==="fit"||k==="ancla")delete o[k]; });
    else if(estilo.color){ if(o.type==="text")o.color=estilo.color; else if(o.type==="icon")o.color=estilo.color;
      else if(o.type==="shape"){ if(o.fill.type==="none")o.stroke.c=estilo.color; else o.fill={...o.fill,type:"solid",c1:estilo.color}; } }
    delete o.palRole; });
  E.Render.all(); E.History.snap("Pegar estilo"); E.Props.refresh(); }
Avz.copiarEstilo=copiarEstilo; Avz.pegarEstilo=pegarEstilo; Avz.hayEstilo=()=>!!estilo;

/* ============================================================ PROPIEDADES: secciones extra */
const FILTROS=[["Original",{br:100,ct:100,sat:100,blur:0}],["Vívido",{br:104,ct:112,sat:135,blur:0}],["Cálido",{br:104,ct:104,sat:112,blur:0}],
  ["Mate",{br:108,ct:86,sat:84,blur:0}],["Dramático",{br:94,ct:132,sat:88,blur:0}],["Suave",{br:106,ct:92,sat:96,blur:1}],
  ["B/N",{br:104,ct:108,sat:0,blur:0}],["B/N intenso",{br:98,ct:140,sat:0,blur:0}]];
function propsExtra(body,sel){
  const sec=(titulo,html)=>`<div class="av-props"><div class="p-title" style="margin-top:12px">${titulo}</div>${html}</div>`;
  let h="";
  if(!sel.length){
    const d=E.State.st.doc, p=presetDe(d.w,d.h);
    h+=sec("Diseño",`<p class="note" style="margin-bottom:8px">${p?esc(p.n)+" · ":""}${d.mm?d.mm.w+" × "+d.mm.h+" mm · ":""}${d.w} × ${d.h} px</p>
      <div class="av-botones"><button class="p-btn" data-av="tam">${ic("redimensionar","ico--sm")} Cambiar tamaño…</button>
      <button class="p-btn" data-av="inicio">${ic("inicio","ico--sm")} Inicio</button>
      <button class="p-btn" data-av="atajos">${ic("teclado","ico--sm")} Atajos</button></div>`);
    body.insertAdjacentHTML("beforeend",h); enlazarProps(body,sel); return;
  }
  const gid=sel[0].groupId, comp=sel[0].comp;
  if(comp&&gid&&sel.every(o=>o.groupId===gid)){
    const nom={grafico:"gráfico",tabla:"tabla",qr:"código QR"}[comp.tipo]||"elemento";
    h+=sec("Datos",`<button class="p-btn av-ancho" data-av="comp">${ic(comp.tipo==="qr"?"qr":comp.tipo==="tabla"?"tabla":"grafico","ico--sm")} Editar datos del ${nom}…</button>`);
  }
  h+=sec("Estilo",`<div class="av-botones"><button class="p-btn" data-av="copiar" title="Ctrl+Alt+C">${ic("pincel","ico--sm")} Copiar estilo</button>
    <button class="p-btn" data-av="pegar" title="Ctrl+Alt+V" ${estilo?"":"disabled"}>${ic("pincel","ico--sm")} Pegar estilo</button></div>`);
  const o=sel.length===1?sel[0]:null;
  if(o&&o.type==="text"){
    const fx=o.color==="transparent"?"hueco":E.State.st.objects.some(r=>r.resalteDe===o.id)?"resaltado":o.outline&&o.outline.w>0?"contorno":o.shadow&&o.shadow.on?(o.shadow.x===0&&o.shadow.y===0?"neon":"sombra"):"ninguno";
    h+=sec("Estilo de marca",`<select data-av="estilo" class="av-ancho"><option value="">Aplicar un estilo…</option>${ESTILOS.map(es=>`<option value="${es.k}">${es.n} · ${es.font}</option>`).join("")}</select>`);
    h+=sec("Efectos",`<div class="av-efectos">${[["ninguno","Ninguno"],["sombra","Sombra"],["contorno","Contorno"],["hueco","Hueco"],["neon","Neón"],["resaltado","Resaltado"]]
      .map(([k,t])=>`<button class="mini-btn${fx===k?" on":""}" data-fx="${k}">${t}</button>`).join("")}</div>`);
    const ar=o.arco||{on:false,radio:400,angulo:0};
    h+=sec("Texto en arco",`<label class="f-row" style="gap:6px"><input type="checkbox" data-arco="on" ${ar.on?"checked":""}> Curvar el texto (una línea)</label>
      <div class="f-row"><label>Hacia</label><select data-arco="sentido" ${ar.on?"":"disabled"}><option value="1" ${(ar.radio||0)>=0?"selected":""}>Arriba (arco)</option><option value="-1" ${(ar.radio||0)<0?"selected":""}>Abajo (sonrisa)</option></select></div>
      <div class="f-row"><label>Radio</label><input type="range" data-arco="radio" min="40" max="2400" step="10" value="${Math.abs(ar.radio||400)}" ${ar.on?"":"disabled"} style="flex:1"><output>${Math.abs(ar.radio||400)} px</output></div>
      <div class="f-row"><label>Ángulo</label><input type="range" data-arco="angulo" min="-180" max="180" step="1" value="${ar.angulo||0}" ${ar.on?"":"disabled"} style="flex:1"><output>${ar.angulo||0}°</output></div>
      <p class="note">El radio mínimo es el que da una vuelta completa. Sale igual en PNG, PDF y el SVG editable (texto en trayecto de Inkscape).</p>`);
    h+=sec("Encajar en la caja",`<div class="f-row"><label>Alto máx.</label><input type="number" id="av-alto" value="${redondo(o.h)}" min="10" style="width:72px">
      <button class="mini-btn" data-av="encajar" style="flex:1" title="El mayor tamaño que cabe en el ancho y el alto, sin partir palabras">Encajar</button></div>
      <p class="note">Ajusta el tamaño de letra al ancho de la caja y a ese alto.</p>`);
  }
  if(o&&o.type==="image"){
    h+=sec("Foto en el marco",`<div class="av-botones">
        <button class="p-btn" data-av="recortar" ${o.src?"":"disabled"} title="También con doble clic sobre la foto">${ic("recorte","ico--sm")} Recortar</button>
        <button class="p-btn" data-av="banco">${ic("imagen","ico--sm")} Elegir del banco…</button></div>
      <div class="av-marcos">${MARCOS.map((m,i)=>`<button class="av-marco${(o.mask===m.mask&&(m.mask!=="path"||o.maskD===m.d))?" on":""}" data-marco="${i}" title="${esc(m.n)}">${
        vis(m.mask==="path"?`<path d="${m.d}"/>`:m.mask==="circle"?'<circle cx="50" cy="50" r="42"/>':`<rect x="10" y="10" width="80" height="80" rx="${m.mask==="round"?16:0}"/>`)}</button>`).join("")}</div>
      <div class="p-title" style="margin-top:10px">Filtros</div>
      <div class="av-filtros">${FILTROS.map(([n,f],i)=>`<button class="av-filtro" data-filtro="${i}" title="${n}"><span style="filter:brightness(${f.br}%) contrast(${f.ct}%) saturate(${f.sat}%) blur(${f.blur*.3}px)"></span><small>${n}</small></button>`).join("")}</div>`);
  }
  body.insertAdjacentHTML("beforeend",h); enlazarProps(body,sel);
  if(o&&o.type==="image"&&o.src)miniFoto(o.src).then(u=>{ if(u)body.querySelectorAll(".av-filtro span").forEach(sp=>sp.style.backgroundImage=`url(${u})`); });
}
const fotosMini=new Map();
function miniFoto(src){
  const k=src.length+":"+src.slice(-48);
  if(!fotosMini.has(k))fotosMini.set(k,new Promise(ok=>{ const im=new Image();
    im.onload=()=>{ const cv=document.createElement("canvas"), r=72/Math.max(im.width,im.height); cv.width=Math.max(1,Math.round(im.width*r)); cv.height=Math.max(1,Math.round(im.height*r));
      cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height); try{ ok(cv.toDataURL("image/jpeg",.7)); }catch(_){ ok(""); } };
    im.onerror=()=>ok(""); im.src=src; }));
  if(fotosMini.size>60)fotosMini.delete(fotosMini.keys().next().value);
  return fotosMini.get(k);
}
function enlazarProps(body,sel){
  const B=s=>body.querySelector(s), o=sel.length===1?sel[0]:null;
  body.querySelectorAll('[data-av="tam"]').forEach(b=>b.onclick=()=>cambiarTamano());
  body.querySelectorAll('[data-av="inicio"]').forEach(b=>b.onclick=()=>Inicio.abrir());
  body.querySelectorAll('[data-av="atajos"]').forEach(b=>b.onclick=()=>atajos());
  if(B('[data-av="comp"]'))B('[data-av="comp"]').onclick=()=>{ const c=sel[0].comp, g=sel[0].groupId;
    if(c.tipo==="grafico")dlgGrafico(c,g); else if(c.tipo==="tabla")dlgTabla(c,g); else dlgQR(c,g); };
  if(B('[data-av="copiar"]'))B('[data-av="copiar"]').onclick=copiarEstilo;
  if(B('[data-av="pegar"]'))B('[data-av="pegar"]').onclick=pegarEstilo;
  if(B('[data-av="estilo"]'))B('[data-av="estilo"]').onchange=e=>{ const es=ESTILOS.find(x=>x.k===e.target.value); if(es&&o){ aplicarEstilo(o,es); E.Render.all(); E.History.snap("Estilo: "+es.n); E.Props.refresh(); } };
  body.querySelectorAll("[data-fx]").forEach(b=>b.onclick=()=>o&&efecto(o,b.dataset.fx));
  body.querySelectorAll("[data-arco]").forEach(el=>{
    const k=el.dataset.arco;
    const aplicar=final=>{ if(!o)return;
      const ar=o.arco||(o.arco={on:false,radio:400,angulo:0});
      if(k==="on"){ ar.on=el.checked; }
      else if(k==="sentido"){ ar.radio=Math.abs(ar.radio||400)*(+el.value<0?-1:1); }
      else if(k==="radio"){ ar.radio=(+el.value)*((ar.radio||0)<0?-1:1); el.nextElementSibling.textContent=el.value+" px"; }
      else if(k==="angulo"){ ar.angulo=+el.value; el.nextElementSibling.textContent=el.value+"°"; }
      E.Render.one(o.id); E.Render.overlay();
      if(final){ E.History.snap(k==="on"?(ar.on?"Texto en arco":"Texto recto"):"Arco del texto"); if(k==="on")E.Props.refresh(); }
    };
    if(el.type==="range"){ el.oninput=()=>aplicar(false); el.onchange=()=>aplicar(true); }
    else el.onchange=()=>aplicar(true);
  });
  if(B('[data-av="encajar"]'))B('[data-av="encajar"]').onclick=()=>o&&encajar(o,Math.max(10,+B("#av-alto").value||o.h));
  if(B('[data-av="recortar"]'))B('[data-av="recortar"]').onclick=()=>Recorte.empezar(o);
  if(B('[data-av="banco"]'))B('[data-av="banco"]').onclick=()=>elegirFoto((du,n,cr,src)=>ponerFotoEn(o,du,n,cr,src),"Reemplazar la foto (se queda en su marco)");
  body.querySelectorAll("[data-marco]").forEach(b=>b.onclick=()=>{ const m=MARCOS[+b.dataset.marco]; o.mask=m.mask;
    if(m.mask==="path")o.maskD=m.d; E.Render.one(o.id); E.History.snap("Marco: "+m.n); E.Props.refresh(); });
  body.querySelectorAll("[data-filtro]").forEach(b=>b.onclick=()=>{ const v=(o.filters||{}).vineta; o.filters={...FILTROS[+b.dataset.filtro][1],...(v?{vineta:v}:{})}; E.Render.one(o.id); E.History.snap("Filtro: "+FILTROS[+b.dataset.filtro][0]); E.Props.refresh(); });
}
Avz.propsExtra=propsExtra;

/* ============================================================ PÁGINAS: tira con miniaturas */
function tiraPaginas(bar,act){
  bar.classList.add("av-tira");
  const n=act.paginas.length;
  const pa=act.paginas[act.pag];
  bar.innerHTML=`<button class="av-tira__nom" id="pg-nom" title="${esc(act.nombre)} · clic para renombrar la edición"><span>${esc(act.nombre)}</span>${n>1?`<span class="av-tira__var">${act.pag+1}/${n}${pa&&pa.nombre?" · "+esc(pa.nombre):""}</span>`:""}</button>
    <span class="pg-sep"></span>
    <div class="av-tira__pags">${act.paginas.map((p,i)=>`<button class="av-pag${i===act.pag?" on":""}" data-pg="${i}" draggable="true" title="Página ${i+1}${p.nombre?" · "+esc(p.nombre):""} · doble clic para nombrarla · arrastra para reordenar">
      <span class="av-pag__img" style="aspect-ratio:${p.doc.w}/${p.doc.h}"><img alt=""></span><span class="av-pag__n">${i+1}</span>${Animar.durTira(p)?`<span class="av-pag__dur">${Animar.durTira(p)}</span>`:""}</button>`).join("")}</div>
    <button class="pg-ic" id="pg-rep" title="Reproducir la pieza (${/Mac/.test(navigator.platform)?"⌘":"Ctrl"}+Alt+P)">${ic("reproducir","ico--sm")}</button>
    <button class="pg-ic" id="pg-todas" title="Ver todas las páginas en cuadrícula">${ic("cuadricula","ico--sm")}</button>
    <button class="pg-ic" id="pg-add" title="Nueva página en blanco">${ic("mas","ico--sm")}</button>
    <button class="pg-ic" id="pg-dup" title="Duplicar esta página">${ic("copiar","ico--sm")}</button>
    ${n>1?`<button class="pg-ic" id="pg-izq" title="Mover la página a la izquierda" ${act.pag===0?"disabled":""}>${ic("izquierda","ico--sm")}</button>
    <button class="pg-ic" id="pg-der" title="Mover la página a la derecha" ${act.pag===n-1?"disabled":""}>${ic("derecha","ico--sm")}</button>
    <button class="pg-ic" id="pg-sep" title="Separar: esta página pasa a ser una pieza aparte">${ic("cortar","ico--sm")}</button>
    <button class="pg-ic" id="pg-del" title="Eliminar esta página">${ic("papelera","ico--sm")}</button>`:""}
    <span class="pg-sep"></span>
    <button class="pg-ic av-tira__exp" id="pg-exp" title="Exportar ${n>1?"todas las páginas (ZIP o PDF)":"la página"}">${ic("descargar","ico--sm")}${n>1?" "+n:""}</button>`;
  bar.querySelector("#pg-nom").onclick=()=>{ const v=prompt("Nombre de la edición:",act.nombre); if(v)E.Ediciones.renombrar(act.id,v); };
  bar.querySelector("#pg-add").onclick=()=>E.Ediciones.nuevaPagina(false);
  bar.querySelector("#pg-todas").onclick=()=>VistaPaginas.abrir();
  bar.querySelector("#pg-rep").onclick=()=>Animar.reproducir();
  bar.querySelector("#pg-dup").onclick=()=>E.Ediciones.nuevaPagina(true);
  const B=s=>bar.querySelector(s);
  if(B("#pg-izq"))B("#pg-izq").onclick=()=>E.Ediciones.moverPagina(act.pag,act.pag-1);
  if(B("#pg-der"))B("#pg-der").onclick=()=>E.Ediciones.moverPagina(act.pag,act.pag+1);
  if(B("#pg-sep"))B("#pg-sep").onclick=()=>{ const p=act.paginas[act.pag];
    if(confirm("¿Separar la página "+(act.pag+1)+(p&&p.nombre?" («"+p.nombre+"»)":"")+" en una pieza aparte?"))E.Ediciones.separarPagina(); };
  if(B("#pg-del"))B("#pg-del").onclick=()=>{ if(confirm("¿Eliminar la página "+(act.pag+1)+"?"))E.Ediciones.borrarPagina(); };
  B("#pg-exp").onclick=()=>E.Export.openModal();
  let de=null;
  bar.querySelectorAll("[data-pg]").forEach(b=>{ const i=+b.dataset.pg;
    b.onclick=()=>E.Ediciones.irPagina(i);
    b.ondblclick=()=>{ const p=act.paginas[i], v=prompt("Nombre de la página "+(i+1)+" (la variante):",(p&&p.nombre)||""); if(v!=null)E.Ediciones.nombrarPagina(i,v); };
    b.ondragstart=e=>{ de=i; e.dataTransfer.effectAllowed="move"; e.dataTransfer.setData("text/plain","pg"+i); };
    b.ondragover=e=>{ if(de==null||de===i)return; e.preventDefault(); b.classList.add("destino"); };
    b.ondragleave=()=>b.classList.remove("destino");
    b.ondrop=e=>{ e.preventDefault(); b.classList.remove("destino"); if(de!=null&&de!==i)E.Ediciones.moverPagina(de,i); de=null; };
    const p=act.paginas[i];
    miniatura("p:"+huella(p),()=>p,120).then(u=>{ const im=b.querySelector("img"); if(u&&im)im.src=u; });
  });
  const on=bar.querySelector(".av-pag.on"); if(on)on.scrollIntoView({block:"nearest",inline:"nearest"});
}
Avz.tiraPaginas=tiraPaginas;

/* ============================================================ PÁGINAS EN CUADRÍCULA (2026-12-18)
   Todas las páginas de la pieza a la vista, grandes, como la vista de cuadrícula de Canva: abrir una, arrastrarla para
   reordenar, duplicarla, nombrarla o eliminarla, y añadir otra. Lee y cambia solo por E.Ediciones (el mismo camino de
   la tira de abajo), así que el guardado, el historial por página y la edición en vivo no cambian. */
const VistaPaginas=(()=>{
  let c=null, de=null;
  const abierta=()=>!!(c&&c.classList.contains("on"));
  function cerrar(){ if(!c)return; c.classList.remove("on"); c.innerHTML=""; }
  function abrir(){
    const act=E.Ediciones&&E.Ediciones.actual; if(!act){ toast("Abre o crea una pieza para ver sus páginas"); return; }
    c=capa("av-paginas","av-capa--dialogo"); c.classList.add("on"); pintar(true);
  }
  function pintar(foco){
    const act=E.Ediciones.actual; if(!act||!c){ cerrar(); return; }
    if(E.Ediciones.sincronizar)E.Ediciones.sincronizar();
    const n=act.paginas.length;
    c.innerHTML=`<div class="av-pgs est-modal" role="dialog" aria-modal="true" aria-label="Todas las páginas">
      <div class="av-pgs__cab"><h3>${esc(act.nombre)}</h3><span class="av-pgs__n">${n} ${n===1?"página":"páginas"}</span><span class="est-empuje"></span>
        <button class="est-boton est-boton--borde" data-pv="nueva">${ic("mas","ico--sm")}Nueva página</button>
        <button class="est-boton est-boton--icono" data-pv="cerrar" title="Cerrar (Esc)" aria-label="Cerrar">${ic("cerrar")}</button></div>
      <div class="av-pgs__rejilla">${act.paginas.map((p,i)=>`
        <div class="av-pgs__carta${i===act.pag?" on":""}" data-pg="${i}" draggable="true">
          <button class="av-pgs__ver" data-pv="ir" title="Abrir la página ${i+1} · arrastra para reordenar" aria-label="Abrir la página ${i+1}${p.nombre?", "+esc(p.nombre):""}">
            <span class="av-pgs__img" style="aspect-ratio:${p.doc.w}/${p.doc.h};${p.doc.w/p.doc.h>4/3?"width:100%":"height:100%"}"><img alt=""></span></button>
          <div class="av-pgs__pie"><span class="av-pgs__num">${i+1}</span>
            <button class="av-pgs__nom" data-pv="nombre" title="Nombrar la página">${p.nombre?esc(p.nombre):"Sin nombre"}</button>
            <button class="est-boton est-boton--icono est-boton--sm" data-pv="dup" title="Duplicar la página ${i+1}" aria-label="Duplicar la página ${i+1}">${ic("copiar","ico--sm")}</button>
            ${n>1?`<button class="est-boton est-boton--icono est-boton--sm" data-pv="borrar" title="Eliminar la página ${i+1}" aria-label="Eliminar la página ${i+1}">${ic("papelera","ico--sm")}</button>`:""}</div>
        </div>`).join("")}</div>
      <p class="av-pgs__nota">Clic para abrir · arrastra para cambiar el orden · Esc para volver al lienzo</p></div>`;
    c.onpointerdown=e=>{ if(e.target===c)cerrar(); };
    c.querySelectorAll('[data-pv="cerrar"]').forEach(b=>b.onclick=cerrar);
    c.querySelector('[data-pv="nueva"]').onclick=()=>{ E.Ediciones.nuevaPagina(false); pintar(); };
    c.querySelectorAll("[data-pg]").forEach(carta=>{ const i=+carta.dataset.pg, p=act.paginas[i];
      carta.querySelector('[data-pv="ir"]').onclick=()=>{ if(i!==E.Ediciones.actual.pag)E.Ediciones.irPagina(i); cerrar(); };
      carta.querySelector('[data-pv="nombre"]').onclick=()=>{ const v=prompt("Nombre de la página "+(i+1)+":",p.nombre||""); if(v!=null){ E.Ediciones.nombrarPagina(i,v); pintar(); } };
      carta.querySelector('[data-pv="dup"]').onclick=()=>{ E.Ediciones.irPagina(i); E.Ediciones.nuevaPagina(true); pintar(); };
      const bo=carta.querySelector('[data-pv="borrar"]');
      if(bo)bo.onclick=()=>{ if(!confirm("¿Eliminar la página "+(i+1)+(p.nombre?" («"+p.nombre+"»)":"")+"?"))return;
        E.Ediciones.irPagina(i); E.Ediciones.borrarPagina(); pintar(); };
      carta.ondragstart=e=>{ de=i; e.dataTransfer.effectAllowed="move"; e.dataTransfer.setData("text/plain","pg"+i); carta.classList.add("arrastrada"); };
      carta.ondragend=()=>{ de=null; carta.classList.remove("arrastrada"); };
      carta.ondragover=e=>{ if(de==null||de===i)return; e.preventDefault(); carta.classList.add("destino"); };
      carta.ondragleave=()=>carta.classList.remove("destino");
      carta.ondrop=e=>{ e.preventDefault(); carta.classList.remove("destino"); if(de!=null&&de!==i){ const d=de; de=null; E.Ediciones.moverPagina(d,i); pintar(); } };
      miniatura("pv:"+huella(p),()=>p,360).then(u=>{ const im=carta.querySelector("img"); if(u&&im)im.src=u; });
    });
    if(foco){ const on=c.querySelector(".av-pgs__carta.on .av-pgs__ver")||c.querySelector(".av-pgs__ver");
      if(on){ on.focus(); on.scrollIntoView({block:"nearest"}); } }
  }
  return {abrir,cerrar,abierta};
})();
Avz.vistaPaginas=VistaPaginas;

/* ============================================================ ARRASTRAR DESDE EL PANEL (2026-12-18)
   Formas, íconos, textos y elementos se arrastran del panel al lugar del lienzo donde se sueltan, como en Canva; un
   clic los sigue poniendo en el centro. El arrastre no inserta por su cuenta: hace el mismo clic del botón (así cada
   panel conserva su manera de crear) y luego lleva lo nuevo a donde se soltó, en el mismo paso del historial
   (deshacer lo quita de una vez). Con el ratón o el lápiz; con el dedo, el panel se desliza y un toque inserta.
   Las fotos del banco ya se arrastraban (E.Drop) y siguen igual. */
const Arrastre=(()=>{
  const ITEMS='[data-tt],[data-s],[data-f],[data-i],[data-ele],.av-estilo[data-est],.av-par[data-par]';
  const lp=$("#leftpanel"), vp=$("#viewport"); if(!lp||!vp)return null;
  let ini=null, fan=null, anular=false;
  const enLienzo=(x,y)=>{ const r=vp.getBoundingClientRect(); return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom; };
  lp.addEventListener("pointerdown",e=>{
    if(e.button!==0||e.pointerType==="touch")return;
    const b=e.target.closest(ITEMS); if(!b||!lp.contains(b))return;
    ini={x:e.clientX,y:e.clientY,id:e.pointerId,b};
  });
  addEventListener("pointermove",e=>{
    if(!ini||e.pointerId!==ini.id)return;
    if(!fan){ if(Math.hypot(e.clientX-ini.x,e.clientY-ini.y)<6)return;
      const r=ini.b.getBoundingClientRect(); fan=ini.b.cloneNode(true); fan.removeAttribute("id"); fan.className+=" av-fantasma";
      fan.setAttribute("aria-hidden","true"); fan.style.width=r.width+"px"; fan.style.height=r.height+"px";
      fan.style.marginLeft=-r.width/2+"px"; fan.style.marginTop=-r.height/2+"px";
      document.body.appendChild(fan); document.body.classList.add("av-arrastrando"); }
    fan.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;
    fan.classList.toggle("fuera",!enLienzo(e.clientX,e.clientY));
  });
  function fin(e,soltar){
    if(!ini||e.pointerId!==ini.id)return;
    const b=ini.b, f=fan; ini=null; fan=null; if(!f)return;   // sin arrastre fue un clic: lo hace el botón
    f.remove(); document.body.classList.remove("av-arrastrando");
    if(soltar&&enLienzo(e.clientX,e.clientY))poner(b,e.clientX,e.clientY);
    anular=true; setTimeout(()=>{ anular=false; },0);          // el clic que sigue al soltar sobre el panel no inserta
  }
  addEventListener("pointerup",e=>fin(e,true));
  addEventListener("pointercancel",e=>fin(e,false));
  lp.addEventListener("click",e=>{ if(anular){ e.stopPropagation(); e.preventDefault(); anular=false; } },true);
  function poner(b,x,y){
    const st=E.State.st, antes=new Set(st.objects.map(o=>o.id));
    b.click();
    const nuevos=st.objects.filter(o=>!antes.has(o.id)); if(!nuevos.length)return;
    const r=vp.getBoundingClientRect(), p=E.View.screenToDoc(x-r.left,y-r.top), d=st.doc;
    const bx=Math.min(...nuevos.map(o=>o.x)), by=Math.min(...nuevos.map(o=>o.y));
    const bw=Math.max(...nuevos.map(o=>o.x+o.w))-bx, bh=Math.max(...nuevos.map(o=>o.y+(o.h||0)))-by;
    const cx=clamp(p.x,0,d.w), cy=clamp(p.y,0,d.h), dx=Math.round(cx-(bx+bw/2)), dy=Math.round(cy-(by+bh/2));
    nuevos.forEach(o=>{ o.x+=dx; o.y+=dy; });
    E.Render.all(); E.State.setSel(nuevos.map(o=>o.id)); E.History.enmendar(); E.Props.refresh();
  }
  return {};
})();

/* ============================================================ EXPORTAR VARIAS PÁGINAS */
function paginas(){ const a=E.Ediciones.actual; if(!a)return [E.Ediciones.snapPag()]; E.Ediciones.sincronizar(); return a.paginas.map(p=>deep(p)); }
function renderPagina(p,{scale=1,transparent=false}={}){
  const objs=(p.objects||[]).map((o,i)=>({...o,id:o.id||("x"+i)}));
  return E.Export.renderEstado(transparent?{...p.doc,bg:{type:"none"}}:p.doc,objs,scale);
}
/* sangrado por overscan y marcas de corte (mismo criterio que renderCanvas de E.Export) */
function sangrar(art,b,mk){
  b=Math.round(b); mk=Math.round(mk); if(b<=0&&mk<=0)return art;
  const P=b+mk, aw=art.width, ah=art.height, cv=document.createElement("canvas"); cv.width=aw+2*P; cv.height=ah+2*P;
  const c=cv.getContext("2d"); c.fillStyle=T("fondos.blanco"); c.fillRect(0,0,cv.width,cv.height);
  if(b>0){ c.imageSmoothingEnabled=false;
    c.drawImage(art,0,0,aw,1,P,P-b,aw,b); c.drawImage(art,0,ah-1,aw,1,P,P+ah,aw,b);
    c.drawImage(art,0,0,1,ah,P-b,P,b,ah); c.drawImage(art,aw-1,0,1,ah,P+aw,P,b,ah);
    c.drawImage(art,0,0,1,1,P-b,P-b,b,b); c.drawImage(art,aw-1,0,1,1,P+aw,P-b,b,b);
    c.drawImage(art,0,ah-1,1,1,P-b,P+ah,b,b); c.drawImage(art,aw-1,ah-1,1,1,P+aw,P+ah,b,b); c.imageSmoothingEnabled=true; }
  c.drawImage(art,P,P);
  if(mk>0){ c.strokeStyle=T("excepcionales.negro"); c.lineWidth=Math.max(1,mk/12); c.beginPath();
    [[P,P,-1,-1],[P+aw,P,1,-1],[P,P+ah,-1,1],[P+aw,P+ah,1,1]].forEach(([x,y,sx,sy])=>{
      c.moveTo(x,y+sy*b); c.lineTo(x,y+sy*(b+mk)); c.moveTo(x+sx*b,y); c.lineTo(x+sx*(b+mk),y); }); c.stroke(); }
  return cv;
}
const ptDe=p=>p.doc.mm?[p.doc.mm.w*72/25.4,p.doc.mm.h*72/25.4]:[p.doc.w*.75,p.doc.h*.75];
async function exportarPaginas({fmt,scale,q,tr,todas,nombre}){
  const lista=todas?paginas():[E.Ediciones.snapPag()], ed=E.Ediciones.actual, titulo=(ed&&ed.nombre)||nombre;
  const NN=i=>String(i+1).padStart(2,"0");
  if(fmt==="pdf"){
    const hojas=[];
    for(let i=0;i<lista.length;i++){ const cv=await renderPagina(lista[i],{scale});
      hojas.push({jpeg:await Empaquetar.bytes(cv,"image/jpeg",Math.max(.8,q)),px:[cv.width,cv.height],pt:ptDe(lista[i])}); }
    Empaquetar.descargar(Empaquetar.pdf(hojas,titulo),nombre+".pdf");
    toast(`PDF de ${lista.length} página${lista.length>1?"s":""} ✓`); return;
  }
  const archivos=[];
  for(let i=0;i<lista.length;i++){ const p=lista[i];
    if(fmt==="svg-ink"){ const r=await E.SvgEditable.generar({doc:p.doc,objects:p.objects,pal:p.pal,palVar:p.palVar,palRoles:p.palRoles});
      archivos.push({nombre:`${nombre}_${NN(i)}-inkscape.svg`,datos:new TextEncoder().encode(r.svg)}); continue; }
    const mime=fmt==="jpg"?"image/jpeg":fmt==="webp"?"image/webp":"image/png";
    const cv=await renderPagina(p,{scale,transparent:tr&&fmt!=="jpg"});
    archivos.push({nombre:`${nombre}_${NN(i)}.${fmt}`,datos:await Empaquetar.bytes(cv,mime,q)});
  }
  if(archivos.length===1){ Empaquetar.descargar(new Blob([archivos[0].datos]),archivos[0].nombre); }
  else Empaquetar.descargar(Empaquetar.zip(archivos),nombre+".zip");
  toast(archivos.length>1?`ZIP con ${archivos.length} páginas ✓`:"Exportado ✓");
}
/* Imprenta (2026-12-18): PDF o TIFF en CMYK con el perfil del papel (las mismas tablas de preprensa.py), PNG en RGB.
   color: "couche" | "mate" | "rgb". El texto negro o gris va en una sola tinta (K) si soloNegro; las marcas de corte,
   en color de registro (las cuatro tintas), para que salgan en todas las planchas. El PDF lleva TrimBox (el corte),
   BleedBox (el sangrado) y la condición de impresión (FOGRA39 o FOGRA47). */
async function imprimirPaginas({fmt,Wmm,bleedMm,marksOn,nombre,color="couche",soloNegro=true,todas=true}){
  const lista=todas?paginas():[E.Ediciones.snapPag()], hojas=[], archivos=[], ed=E.Ediciones.actual;
  const cmyk=color!=="rgb"&&fmt!=="png", papel=cmyk?Empaquetar.papeles()[color]:null, NN=i=>String(i+1).padStart(2,"0");
  for(let i=0;i<lista.length;i++){ const p=lista[i], d=p.doc;
    if(lista.length>1)toast(`Preparando la página ${i+1} de ${lista.length}…`);
    const W=d.mm&&lista.length>1?d.mm.w:Wmm, H=W*d.h/d.w;
    const scale=Math.max(1,Math.ceil(W/25.4*300/d.w)), pxMm=d.w*scale/W, b=bleedMm*pxMm, mk=marksOn?3*pxMm:0;
    const cv=sangrar(await renderPagina(p,{scale}),b,mk);
    const totW=W+2*bleedMm+(marksOn?6:0), totH=H+2*bleedMm+(marksOn?6:0), pt=v=>v*72/25.4;
    if(!cmyk){
      if(fmt==="pdf")hojas.push({jpeg:await Empaquetar.bytes(cv,"image/jpeg",.95),px:[cv.width,cv.height],pt:[pt(totW),pt(totH)],
        ...cajas(totW,totH,bleedMm,marksOn,pt)});
      else archivos.push({nombre:`${nombre}-imprenta-${NN(i)}-${W}mm.png`,datos:await Empaquetar.bytes(cv,"image/png")});
      continue;
    }
    const px=cv.getContext("2d").getImageData(0,0,cv.width,cv.height).data;
    let texto=null;
    if(soloNegro&&(p.objects||[]).some(o=>o.type==="text"&&!o.hidden)){
      const solo=await renderPagina({...p,objects:(p.objects||[]).filter(o=>o.type==="text")},{scale,transparent:true});
      const m=document.createElement("canvas"); m.width=cv.width; m.height=cv.height;
      const P=Math.round(b)+Math.round(mk); m.getContext("2d").drawImage(solo,P,P);
      texto=m.getContext("2d").getImageData(0,0,m.width,m.height).data;
    }
    const tintas=Empaquetar.aCmyk(px,cv.width,cv.height,color,{texto,soloNegro});
    if(marksOn)registro(tintas,cv.width,cv.height,Math.round(mk));
    if(fmt==="tiff")archivos.push({nombre:`${nombre}-imprenta-${NN(i)}-${W}mm-CMYK.tif`,datos:await Empaquetar.tiffCmyk(tintas,cv.width,cv.height,300)});
    else hojas.push({jpeg:Empaquetar.jpegCmyk(tintas,cv.width,cv.height,.95),px:[cv.width,cv.height],cmyk:true,
      pt:[pt(totW),pt(totH)],...cajas(totW,totH,bleedMm,marksOn,pt)});
    await new Promise(r=>setTimeout(r,0));
  }
  const sufijo=cmyk?"-CMYK":"";
  if(fmt==="pdf")Empaquetar.descargar(Empaquetar.pdf(hojas,(ed&&ed.nombre)||nombre,{intencion:papel}),nombre+"-imprenta"+sufijo+".pdf");
  else if(archivos.length===1)Empaquetar.descargar(new Blob([archivos[0].datos]),archivos[0].nombre);
  else Empaquetar.descargar(Empaquetar.zip(archivos),nombre+"-imprenta"+sufijo+".zip");
}
/* cajas del PDF en pt: el corte (TrimBox) y el sangrado (BleedBox), dentro del margen de las marcas */
function cajas(totW,totH,bleedMm,marksOn,pt){
  const m=marksOn?3:0, c=m+bleedMm;
  return {bleed:[pt(m),pt(m),pt(totW-m),pt(totH-m)],trim:[pt(c),pt(c),pt(totW-c),pt(totH-c)]};
}
/* las marcas de corte, fuera del sangrado, pasan a color de registro (100 % de las cuatro tintas) */
function registro(t,w,h,mk){
  if(mk<=0)return;
  for(let y=0;y<h;y++){ const borde=y<mk||y>=h-mk;
    for(let x=0;x<w;x++){ if(!borde&&x>=mk&&x<w-mk)continue;
      const j=(y*w+x)*4, s=t[j]+t[j+1]+t[j+2]+t[j+3]; if(s>60){ const v=Math.min(255,Math.round(s/2.6)); t[j]=t[j+1]=t[j+2]=t[j+3]=v; } } }   // el negro pleno suma ~765
}
/* «Así sale en papel»: la página en pequeño, en pantalla y simulada en el papel, y cuánto de ella cambia a la vista */
async function pruebaPapel(papel,ancho=220){
  const doc=E.State.st.doc, cv=await E.Export.renderCanvas({scale:ancho/doc.w});
  const papelCv=document.createElement("canvas"); papelCv.width=cv.width; papelCv.height=cv.height;
  const c=papelCv.getContext("2d"), id=cv.getContext("2d").getImageData(0,0,cv.width,cv.height), a=id.data.slice();
  Empaquetar.pruebaCmyk(id.data,papel); c.putImageData(id,0,0);
  const lab=(r,g,b)=>{ const f=v=>{ v/=255; return v<=.04045?v/12.92:((v+.055)/1.055)**2.4; };
    const R=f(r),G=f(g),B=f(b), X=(R*.4124+G*.3576+B*.1805)/.95047, Y=R*.2126+G*.7152+B*.0722, Z=(R*.0193+G*.1192+B*.9505)/1.08883;
    const h=t=>t>.008856?Math.cbrt(t):7.787*t+16/116; return [116*h(Y)-16,500*(h(X)-h(Y)),200*(h(Y)-h(Z))]; };
  let cambia=0, total=0;
  for(let j=0;j<a.length;j+=16){ const p=lab(a[j],a[j+1],a[j+2]), q=lab(id.data[j],id.data[j+1],id.data[j+2]); total++;
    if(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>8)cambia++; }
  return {pantalla:cv,papel:papelCv,cambia:total?cambia/total:0};
}
Object.assign(Avz,{paginas,renderPagina,exportarPaginas,imprimirPaginas,pruebaPapel,conPagina:async(p,fn)=>fn()});

/* ============================================================ CAMBIAR TAMAÑO (mágico) */
/* Reubica una página en W2×H2: cada grupo (o elemento suelto) se ancla por tercios a su borde o al centro;
   lo que cubre el ancho o el alto se estira; el resto escala con s=min(sx,sy) y los textos anchos ganan ancho. */
function reubicar(pag,W2,H2,mm){
  const W1=pag.doc.w,H1=pag.doc.h,sx=W2/W1,sy=H2/H1,s=Math.min(sx,sy);
  const objs=deep(pag.objects), unidades=new Map();
  objs.forEach(o=>{ const k=o.groupId||o.id; if(!unidades.has(k))unidades.set(k,[]); unidades.get(k).push(o); });
  for(const us of unidades.values()){
    const alto=o=>o.type==="text"?(o.h||o.size*o.lh):o.h;
    const bx=Math.min(...us.map(o=>o.x)), by=Math.min(...us.map(o=>o.y));
    const bw=Math.max(1,Math.max(...us.map(o=>o.x+o.w))-bx), bh=Math.max(1,Math.max(...us.map(o=>o.y+alto(o)))-by);
    const anchoTotal=bw>=W1*.9&&bx<=W1*.06, altoTotal=bh>=H1*.9&&by<=H1*.06;
    const textoAncho=us.length===1&&us[0].type==="text"&&bw>=W1*.55;
    let fx=s,fy=s,nx,ny,nw,nh;
    if(anchoTotal){ fx=sx; nx=bx*sx; nw=bw*sx; }
    else if(textoAncho){ const izq=bx*s, der=(W1-bx-bw)*s; nx=izq; nw=Math.max(bw*s,W2-izq-der); fx=nw/bw; }
    else { nw=bw*s; const cx=(bx+bw/2)/W1;
      nx=cx<.36?bx*s:cx>.64?W2-(W1-bx-bw)*s-nw:cx*W2-nw/2; }
    if(altoTotal){ fy=sy; ny=by*sy; nh=bh*sy; }
    else { nh=bh*s; const cy=(by+bh/2)/H1;
      ny=cy<.3?by*s:cy>.7?H2-(H1-by-bh)*s-nh:cy*H2-nh/2; }
    const fs=anchoTotal&&altoTotal?Math.min(sx,sy):s;
    us.forEach(o=>{
      o.x=redondo(nx+(o.x-bx)*fx); o.y=redondo(ny+(o.y-by)*fy);
      o.w=Math.max(4,redondo(o.w*fx));
      if(o.type==="text"){ o.size=Math.max(6,redondo(o.size*fs)); o.ls=+(o.ls*fs).toFixed(2); if(o.outline)o.outline.w=+(o.outline.w*fs).toFixed(2); }
      else o.h=Math.max(4,redondo(o.h*fy));
      if(o.type==="icon"){ const k=Math.min(o.w,o.h); o.w=o.h=k; }
      if(o.type==="shape"&&o.stroke)o.stroke.w=+(o.stroke.w*fs).toFixed(2);
      if(o.radius)o.radius=redondo(o.radius*fs);
      if(o.shadow&&o.shadow.on){ o.shadow={...o.shadow,x:o.shadow.x*fs,y:o.shadow.y*fs,blur:o.shadow.blur*fs}; }
    });
  }
  const doc={...deep(pag.doc),w:W2,h:H2}; if(mm)doc.mm={w:mm[0],h:mm[1]}; else delete doc.mm;
  return {...deep(pag),doc,objects:objs};
}
function cambiarTamano(){
  const d=E.State.st.doc, n=(E.Ediciones.actual&&E.Ediciones.actual.paginas.length)||1;
  const grupos=[...new Set(PRESETS.map(p=>p.cat))];
  dialogo("Cambiar tamaño",`
    <p class="est-nota" style="margin-bottom:10px">Ahora: <b>${d.w} × ${d.h} px</b>${n>1?` · ${n} páginas (se adaptan todas)`:""}. Elige uno o varios tamaños: cada elemento se reubica según su ancla (bordes, centro) y se escala; los fondos a sangre se estiran.</p>
    <div class="av-tamanos">${grupos.map(g=>`<div class="av-sub">${esc(g)}</div>`+PRESETS.filter(p=>p.cat===g).map(p=>`<label class="av-tam${p.w===d.w&&p.h===d.h?" actual":""}">
      <input type="checkbox" value="${p.k}" ${p.w===d.w&&p.h===d.h?"disabled":""}>${formaDe(p.w,p.h,28)}<span>${esc(p.n)}<small>${medida(p)}</small></span></label>`).join("")).join("")}
      <div class="av-sub">Personalizado</div>
      <label class="av-tam av-tam--libre"><input type="checkbox" value="custom" id="rt-custom"><span>Ancho <input type="number" id="rt-w" value="${d.w}" style="width:76px"> × alto <input type="number" id="rt-h" value="${d.h}" style="width:76px"> px</span></label></div>
    <div class="av-fila"><label><input type="radio" name="rt-modo" value="copias" checked> Crear una copia por tamaño (ediciones nuevas)</label>
      <label><input type="radio" name="rt-modo" value="esta"> Redimensionar esta edición</label></div>`,
  {aceptar:"Cambiar tamaño",ancho:720,alAceptar:c=>{
    const elegidos=[...c.querySelectorAll(".av-tamanos input[type=checkbox]:checked")].map(i=>i.value==="custom"
      ?{k:"custom",n:"Personalizado",w:+c.querySelector("#rt-w").value,h:+c.querySelector("#rt-h").value}:PRESETS.find(p=>p.k===i.value)).filter(p=>p&&p.w>=16&&p.h>=16);
    if(!elegidos.length){ toast("Elige al menos un tamaño"); return false; }
    const modo=c.querySelector("input[name=rt-modo]:checked").value;
    aplicarTamanos(elegidos,modo==="esta"?"esta":"copias");
  }});
}
function aplicarTamanos(elegidos,modo){
  if(!E.Ediciones.actual)E.Ediciones.nueva();
  E.Ediciones.persistir();
  const act=E.Ediciones.actual, pags=act.paginas.map(p=>deep(p));
  if(modo==="esta"){ const p=elegidos[0];
    const nuevas=pags.map(pg=>reubicar(pg,p.w,p.h,p.mm));
    act.paginas=nuevas; const cur=nuevas[act.pag];
    E.State.st.doc=deep(cur.doc); E.State.st.objects=deep(cur.objects);
    E.Ediciones.persistir(); E.Ediciones.abrir(act.id);
    toast(`Redimensionado a ${p.n} · ${medida(p)}`); return; }
  const LSK="identidad_editor_ediciones_v1", lista=E.Ediciones.lista(); let primera=null;
  elegidos.forEach(p=>{ const e={id:"e"+Date.now()+"-"+Math.floor(Math.random()*1e5),
      nombre:act.nombre.replace(/ \[[^\]]*\]$/,"")+` [${p.n}]`,fecha:Date.now(),favorito:false,archivado:false,
      paginas:pags.map(pg=>reubicar(pg,p.w,p.h,p.mm)),pag:0};
    lista.unshift(e); if(!primera)primera=e; });
  E.Store.set(LSK,JSON.stringify(lista));
  E.Ediciones.abrir(primera.id);
  toast(elegidos.length>1?`${elegidos.length} copias creadas en «Mis ediciones»; abierta: ${elegidos[0].n}`:`Copia en ${elegidos[0].n} creada y abierta (la original sigue en «Mis ediciones»)`);
  if(E.Panels.panelActual()==="edi")E.Panels.paint();
}
Avz.cambiarTamano=cambiarTamano; Avz.reubicar=reubicar; Avz.aplicarTamanos=aplicarTamanos;

/* ============================================================ ATAJOS */
const ATAJOS=[["Ctrl+Z / Ctrl+Mayús+Z","Deshacer / rehacer"],["Ctrl+C / Ctrl+V","Copiar / pegar"],["Ctrl+D","Duplicar"],
  ["Ctrl+G / Ctrl+Mayús+G","Agrupar / desagrupar"],["Ctrl+Alt+C / Ctrl+Alt+V","Copiar / pegar estilo"],
  ["Ctrl+] / Ctrl+[","Traer adelante / enviar atrás (con Mayús: al frente / al fondo)"],["Ctrl+Mayús+L","Bloquear o desbloquear"],
  ["Flechas (Mayús ×10)","Mover 1 px (10 px)"],["Mayús al arrastrar","Mover solo en horizontal o vertical; escalar proporcional"],
  ["Mayús al girar","Girar de 15° en 15° (sin Mayús, imán a 0°/45°/90°)"],["Doble clic en una foto","Recortar dentro del marco"],
  ["Ctrl+A","Seleccionar todo"],["Ctrl+0 · Ctrl+rueda","Ajustar a la ventana · zoom"],["Espacio+arrastrar","Mover la vista"],
  ["Ctrl+S","Guardar como plantilla"],["?","Esta ayuda"]];
function atajos(){ dialogo("Atajos de teclado",`<table class="av-atajos">${ATAJOS.map(([k,t])=>`<tr><td>${k.split(" / ").map(x=>x.split(" · ").map(y=>`<kbd>${esc(y)}</kbd>`).join(" · ")).join(" / ")}</td><td>${esc(t)}</td></tr>`).join("")}</table>`,{ancho:620}); }
Avz.atajos=atajos; Avz._ATAJOS=ATAJOS;

function ordenar(delta,extremo){
  const st=E.State.st, ids=new Set(st.sel); if(!ids.size)return;
  const sel=st.objects.filter(o=>ids.has(o.id)), resto=st.objects.filter(o=>!ids.has(o.id));
  if(extremo){ st.objects=delta>0?[...resto,...sel]:[...sel,...resto]; }
  else { const arr=st.objects.slice();
    const orden=delta>0?[...arr.keys()].reverse():[...arr.keys()];
    orden.forEach(i=>{ const j=i+delta; if(!ids.has(arr[i].id)||j<0||j>=arr.length||ids.has(arr[j].id))return; [arr[i],arr[j]]=[arr[j],arr[i]]; });
    st.objects=arr; }
  E.Render.all(); E.Layers.refresh(); E.History.snap(extremo?(delta>0?"Al frente":"Al fondo"):(delta>0?"Adelante":"Atrás"));
}
Avz.ordenar=ordenar;

/* ============================================================ DIBUJO A MANO ALZADA (2026-12-18)
   Como «Dibujar» de Canva: con el panel Dibujo a la vista, el lienzo es papel. Bolígrafo, marcador y resaltador dejan
   cada trazo como un elemento (forma `trazo`: se mueve, se recolorea, se voltea o se borra como cualquier otro) y el
   borrador quita trazos enteros que toca, como en Canva. Con el ratón, el lápiz o el dedo; un paso del historial por
   trazo. Lo pintan igual el lienzo, el PNG y el SVG (trazoD en editor.html). */
const Dibujo=(()=>{
  const PLUMAS={
    boligrafo:{n:"Bolígrafo",w:6,op:1,blend:"normal",ico:'<path d="M4 20l1.5-5.5L16 4l4 4L9.5 18.5z"/><path d="M14 6l4 4"/>'},
    marcador:{n:"Marcador",w:16,op:1,blend:"normal",ico:'<path d="M5 19l2-6 9-9 4 4-9 9z"/><path d="M4 21h7" stroke-width="3"/>'},
    resaltador:{n:"Resaltador",w:32,op:.45,blend:"multiply",ico:'<path d="M6 15l7-7 4 4-7 7H6z"/><path d="M3 21h10" stroke-width="4" opacity=".5"/>'},
    borrador:{n:"Borrador",ico:'<path d="M8 20h12"/><path d="M4.5 15.5l9-9a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3l-8 8.5H8z"/><path d="M9 11l5 5"/>'}};
  let pluma="boligrafo", color=null; const grosor={boligrafo:6,marcador:16,resaltador:32};
  const vp=$("#viewport"), lp=$("#leftpanel"); if(!vp||!lp)return {pintar(){}};
  const activo=()=>!!lp.querySelector(".av-dibujo");
  const marcar=()=>{ vp.classList.toggle("av-dibujando",activo()&&pluma!=="borrador"); vp.classList.toggle("av-borrando",activo()&&pluma==="borrador"); };
  new MutationObserver(marcar).observe(lp,{childList:true});   // al cambiar de panel, el lienzo vuelve a ser lienzo
  const colorDe=()=>color||T("neutral.900");
  const svgIco=d=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  function pintar(panel){
    const R=roles(), vistos=new Set(), cs=[T("neutral.900"),T("fondos.blanco"),R.brandA,R.bg,R.deep,R.soft,R.muted,T("puka.600"),T("qillu.400")]
      .filter(c=>c&&!vistos.has(String(c).toUpperCase())&&vistos.add(String(c).toUpperCase()));
    const pl=PLUMAS[pluma], borr=pluma==="borrador";
    panel.innerHTML=`<div class="av-dibujo">
      <div class="p-title">Dibujo</div>
      <div class="av-plumas" role="radiogroup" aria-label="Herramienta">${Object.entries(PLUMAS).map(([k,v])=>
        `<button type="button" role="radio" aria-checked="${k===pluma}" class="av-pluma${k===pluma?" on":""}" data-pluma="${k}">${svgIco(v.ico)}<span>${v.n}</span></button>`).join("")}</div>
      ${borr?`<p class="note">El borrador quita los trazos que toca, enteros. Lo demás de la pieza no se borra con él.</p>`:`
      <div class="p-title">Color</div>
      <div class="av-dib-colores">${cs.map(c=>`<button type="button" class="av-dib-color${String(c).toUpperCase()===String(colorDe()).toUpperCase()?" on":""}" data-c="${esc(c)}" style="--c:${esc(c)}" title="${esc(c)}" aria-label="Color ${esc(c)}"></button>`).join("")}<span id="dib-otro" title="Otro color"></span></div>
      <div class="p-title">Grosor</div>
      <div class="av-dib-grosor"><input type="range" id="dib-w" min="1" max="80" value="${grosor[pluma]}" aria-label="Grosor"><b id="dib-wv">${grosor[pluma]} px</b></div>
      <svg class="av-dib-muestra" viewBox="0 0 220 40" aria-hidden="true"><path d="M10 28 C 60 4, 110 40, 160 14 S 205 18, 210 16" fill="none" stroke="${esc(colorDe())}" stroke-width="${Math.min(30,grosor[pluma])}" stroke-linecap="round" opacity="${pl.op}"/></svg>`}
      <p class="note">Dibuja sobre el lienzo con el ratón, el lápiz o el dedo. Cada trazo es un elemento: se mueve, se cambia de color o se borra como cualquier otro.</p>
      <button type="button" class="est-boton est-boton--borde av-ancho" id="dib-listo">Listo</button></div>`;
    panel.querySelectorAll("[data-pluma]").forEach(b=>b.onclick=()=>{ pluma=b.dataset.pluma; pintar(panel); marcar(); });
    panel.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{ color=b.dataset.c; pintar(panel); });
    const otro=panel.querySelector("#dib-otro"); if(otro)otro.appendChild(E.Color.swatchBtn(colorDe(),false,c=>{ color=c; pintar(panel); }));
    const r=panel.querySelector("#dib-w"); if(r)r.oninput=()=>{ grosor[pluma]=+r.value; panel.querySelector("#dib-wv").textContent=r.value+" px";
      const m=panel.querySelector(".av-dib-muestra path"); if(m)m.setAttribute("stroke-width",Math.min(30,+r.value)); };
    panel.querySelector("#dib-listo").onclick=()=>E.Panels.ir("ele");
    marcar();
  }

  /* ---- el trazo ---- */
  let tr=null, vivo=null, cuadro=0, borrados=null, espacio=false;
  /* con Espacio pulsado el lienzo se desplaza (editor.html): no es un trazo */
  addEventListener("keydown",e=>{ if(e.code==="Space")espacio=true; },true);
  addEventListener("keyup",e=>{ if(e.code==="Space")espacio=false; },true);
  addEventListener("blur",()=>{ espacio=false; });
  const relativo=e=>{ const r=vp.getBoundingClientRect(); return {sx:e.clientX-r.left, sy:e.clientY-r.top}; };
  function pintarVivo(){ cuadro=0; if(!tr||!vivo)return;
    vivo.firstChild.setAttribute("d",trazoD({pts:tr.pan},1,1)); }
  vp.addEventListener("pointerdown",e=>{
    if(!activo()||e.button!==0||espacio)return;
    if(tr&&e.pointerId!==tr.id){ cancelar(); return; }   // un segundo dedo: es un gesto de zoom, no un trazo
    if(e.target.closest("#ac-barra,#ac-contexto,.av-recorte"))return;
    e.preventDefault(); e.stopImmediatePropagation(); try{ vp.setPointerCapture(e.pointerId); }catch(_){}
    if(pluma==="borrador"){ borrados=new Set(); borrar(e); return; }
    const {sx,sy}=relativo(e), z=E.View.zoom, pl=PLUMAS[pluma];
    tr={id:e.pointerId, pan:[[sx,sy]], doc:[E.View.screenToDoc(sx,sy)]};
    vivo=document.createElementNS("http://www.w3.org/2000/svg","svg"); vivo.setAttribute("class","av-dib-vivo");
    vivo.innerHTML=`<path fill="none" stroke="${esc(colorDe())}" stroke-width="${grosor[pluma]*z}" stroke-linecap="round" stroke-linejoin="round" opacity="${pl.op}" style="mix-blend-mode:${pl.blend}"/>`;
    vp.appendChild(vivo); pintarVivo();
  },true);
  vp.addEventListener("pointermove",e=>{
    if(borrados&&activo()){ borrar(e); return; }
    if(!tr||e.pointerId!==tr.id)return;
    e.stopImmediatePropagation();
    const juntos=e.getCoalescedEvents?e.getCoalescedEvents():[];   // vacío en algunos navegadores y en eventos sintéticos
    for(const ev of (juntos.length?juntos:[e])){
      const {sx,sy}=relativo(ev), u=tr.pan[tr.pan.length-1];
      if(Math.hypot(sx-u[0],sy-u[1])<1.5)continue;
      tr.pan.push([sx,sy]); tr.doc.push(E.View.screenToDoc(sx,sy)); }
    if(!cuadro)cuadro=requestAnimationFrame(pintarVivo);
  },true);
  function cancelar(){ tr=null; if(vivo){ vivo.remove(); vivo=null; } }
  function terminar(e){
    if(borrados){ const n=borrados.size; borrados=null;
      if(n){ E.History.snap(n>1?"Borrar trazos":"Borrar trazo"); } return; }
    if(!tr||(e&&e.pointerId!==tr.id))return;
    const t=tr; cancelar();
    const w0=grosor[pluma], pl=PLUMAS[pluma], pad=w0/2;
    const xs=t.doc.map(p=>p.x), ys=t.doc.map(p=>p.y);
    const x=Math.min(...xs)-pad, y=Math.min(...ys)-pad, w=Math.max(1,Math.max(...xs)-Math.min(...xs)+2*pad), h=Math.max(1,Math.max(...ys)-Math.min(...ys)+2*pad);
    const r4=v=>Math.round(v*10000)/10000;
    const o=NEW.shape({name:pl.n,shape:"trazo",x:Math.round(x*10)/10,y:Math.round(y*10)/10,w:Math.round(w*10)/10,h:Math.round(h*10)/10,
      pts:t.doc.map(p=>[r4((p.x-x)/w),r4((p.y-y)/h)]),fill:{type:"none",c1:colorDe(),c2:colorDe(),angle:90},
      stroke:{c:colorDe(),w:w0},opacity:pl.op,blend:pl.blend});
    E.State.addObj(o,false); E.History.snap("Dibujar");
  }
  addEventListener("pointerup",terminar,true);
  addEventListener("pointercancel",()=>{ cancelar(); borrados=null; },true);
  /* ---- el borrador: la distancia al trazo de verdad, no a su caja ---- */
  function borrar(e){
    const {sx,sy}=relativo(e), p=E.View.screenToDoc(sx,sy), tol=8/E.View.zoom, st=E.State.st;
    const tocados=st.objects.filter(o=>o.type==="shape"&&o.shape==="trazo"&&!o.locked&&!o.hidden&&!borrados.has(o.id)&&toca(o,p,tol));
    if(!tocados.length)return;
    tocados.forEach(o=>borrados.add(o.id)); E.State.remove(tocados.map(o=>o.id)); E.Render.all();
  }
  function toca(o,p,tol){
    const cx=o.x+o.w/2, cy=o.y+o.h/2, a=-(o.rot||0)*Math.PI/180;
    let dx=p.x-cx, dy=p.y-cy; [dx,dy]=[dx*Math.cos(a)-dy*Math.sin(a), dx*Math.sin(a)+dy*Math.cos(a)];
    if(o.flipX)dx=-dx; if(o.flipY)dy=-dy;
    const lx=dx+o.w/2, ly=dy+o.h/2, lim=o.stroke.w/2+tol, q=(o.pts||[]).map(([u,v])=>[u*o.w,v*o.h]);
    if(lx<-lim||ly<-lim||lx>o.w+lim||ly>o.h+lim)return false;
    if(q.length===1)return Math.hypot(lx-q[0][0],ly-q[0][1])<=lim;
    for(let i=1;i<q.length;i++){ const [x1,y1]=q[i-1],[x2,y2]=q[i], vx=x2-x1, vy=y2-y1, L=vx*vx+vy*vy;
      const t=L?Math.max(0,Math.min(1,((lx-x1)*vx+(ly-y1)*vy)/L)):0;
      if(Math.hypot(lx-(x1+t*vx),ly-(y1+t*vy))<=lim)return true; }
    return false;
  }
  return {pintar,activo};
})();
Avz.dibujo=Dibujo;

/* ============================================================ ARRANQUE DEL MÓDULO */
function iniciar(){
  /* paneles nuevos del riel */
  E.Panels.registrar("ele","Elementos","bloques",pintarElementos,4);
  E.Panels.registrar("mar","Marca","marca",pintarMarca,3);
  E.Panels.registrar("dib","Dibujo","pluma",Dibujo.pintar,6);
  E.Panels.registrar("anim","Animar","animar",Animar.pintarPanel,7);
  /* cabecera: Inicio y Cambiar tamaño */
  const tb=$("#topbar"), titulo=tb.querySelector(".brand");
  const bIni=document.createElement("button"); bIni.className="est-boton"; bIni.id="btn-inicio"; bIni.title="Inicio: crear, recientes y plantillas";
  bIni.innerHTML=ic("inicio")+"Inicio"; titulo.after(bIni); bIni.onclick=()=>Inicio.abrir();
  const sel=$("#docsize");
  const bTam=document.createElement("button"); bTam.className="est-boton"; bTam.id="btn-tamano"; bTam.title="Cambiar tamaño: adapta el diseño a otros formatos y crea copias";
  bTam.innerHTML=ic("redimensionar")+"Cambiar tamaño"; sel.after(bTam); bTam.onclick=()=>cambiarTamano();
  /* el selector de tamaño conoce los formatos nuevos */
  const og=document.createElement("optgroup"); og.label="Más formatos";
  PRESETS.forEach(p=>{ const v=p.w+"x"+p.h; if(![...sel.options].some(o=>o.value===v)){ const op=document.createElement("option"); op.value=v; op.textContent=`${p.n} ${p.w}×${p.h}`; og.appendChild(op); } });
  sel.insertBefore(og,sel.querySelector('option[value="custom"]'));
  sel.addEventListener("change",()=>{ const p=presetDe(E.State.st.doc.w,E.State.st.doc.h);
    if(p&&p.mm)E.State.st.doc.mm={w:p.mm[0],h:p.mm[1]}; else delete E.State.st.doc.mm; });
  E.Panels.syncDocSel();

  /* doble clic sobre una foto: recortar dentro del marco (con foto) o elegir del banco (marco vacío) */
  const vp=$("#viewport");
  vp.addEventListener("dblclick",e=>{
    if(E.Input.editing()||Recorte.activo())return;
    let obj=null; const vistos=new Set();
    for(const el of document.elementsFromPoint(e.clientX,e.clientY)){
      const box=el.closest&&el.closest(".obj"); if(!box||vistos.has(box))continue; vistos.add(box);
      const o=E.State.byId(box.dataset.id); if(o&&!o.locked&&(o.type==="text"||o.type==="image")){ obj=o; break; } }
    if(!obj||obj.type!=="image")return;
    e.stopPropagation(); e.preventDefault();
    if(obj.src)Recorte.empezar(obj);
    else elegirFoto((du,n,cr,src)=>ponerFotoEn(obj,du,n,cr,src),"Foto para el marco");
  },true);

  /* el resaltado de texto sigue a su texto en cada paso del historial */
  const _snap=E.History.snap; E.History.snap=function(){ try{ sincronizarResaltes(); }catch(_){} return _snap.apply(this,arguments); };

  /* teclado: antes que los atajos del editor (fase de captura) */
  addEventListener("keydown",e=>{
    const k=e.key, mod=e.ctrlKey||e.metaKey, enCampo=e.target&&e.target.matches&&e.target.matches("input,textarea,select,[contenteditable]");
    if(Recorte.activo()){ if(k==="Enter"||k==="Escape"){ e.preventDefault(); Recorte.terminar(); } e.stopImmediatePropagation(); return; }
    const capas=capasAbiertas();
    if(capas.length){
      const arriba=capas[capas.length-1]; if(arriba._teclas&&k!=="Escape"&&!enCampo&&arriba._teclas(e)){ e.stopImmediatePropagation(); return; }
      if(k==="Escape"){ e.preventDefault(); const top=capas[capas.length-1];
        if(top.id==="av-inicio")Inicio.cerrar(); else { top.classList.remove("on"); top.innerHTML=""; } }
      if(!enCampo||k==="Escape")e.stopImmediatePropagation();
      return;
    }
    if($("#modal-bg")&&$("#modal-bg").style.display==="flex"){
      if(k==="Escape"){ e.preventDefault(); $("#modal-bg").style.display="none"; }
      if(!enCampo)e.stopImmediatePropagation(); return; }
    if(E.Input.editing())return;
    if(mod&&e.altKey&&e.code==="KeyC"){ e.preventDefault(); e.stopImmediatePropagation(); copiarEstilo(); }
    else if(mod&&e.altKey&&e.code==="KeyV"){ e.preventDefault(); e.stopImmediatePropagation(); pegarEstilo(); }
    else if(mod&&(e.code==="BracketRight"||e.code==="BracketLeft")){ e.preventDefault(); e.stopImmediatePropagation(); ordenar(e.code==="BracketRight"?1:-1,e.shiftKey); }
    else if(mod&&e.shiftKey&&e.code==="KeyL"){ e.preventDefault(); e.stopImmediatePropagation();
      const s=E.State.selObjs(); if(s.length){ const v=!s[0].locked; s.forEach(o=>o.locked=v); E.Render.all(); E.History.snap(v?"Bloquear":"Desbloquear"); toast(v?"Bloqueado":"Desbloqueado"); } }
    else if(k==="?"&&!mod){ e.preventDefault(); e.stopImmediatePropagation(); atajos(); }
  },true);

  E.Ediciones.pintarPaginas();
  cargarDiseno();
}
/* ============================================================ ANIMAR (2026-12-18)
   Animaciones como las de Canva, y la pieza en video (MP4) o en GIF.
     Modelo  la página guarda en doc.mov {anim, dur, trans}: la animación de toda la página (cada elemento entra
             por su orden de lectura, uno tras otro), cuánto dura (5 s) y la transición a la siguiente. Un elemento
             guarda en o.mov {ent, sal, dir, vel, efecto}: su entrada y su salida propias, la dirección, la velocidad
             y un efecto continuo (latir, flotar, oscilar); ent "ninguna" lo deja quieto aunque la página se anime.
             En un grupo manda el primero que lo diga, y todo el grupo se mueve como una sola cosa.
     Reloj   u = segundos dentro de la página. Las entradas empiezan en 0 (con transición, el elemento espera a
             que la página haya llegado), las salidas terminan cuando empieza la transición de salida.
     Pintor  E.Export.pintarFotograma: el mismo drawObj del PNG, envuelto en lo que la animación diga en ese
             instante (desplazamiento, escala, giro, recorte, desenfoque, letras). El video es el PNG en movimiento.
     Salidas vista previa sobre el lienzo, reproductor a pantalla completa, MP4 (WebCodecs + Empaquetar.mp4) y GIF
             (Empaquetar.Gif). Nada pasa por el servidor. */
const Animar=(()=>{
  const DUR=5, TRANS=.6, BASE=.6, ESCALON=.12, FPS_MP4=30, FPS_GIF=15;
  /* [id, nombre, admite dirección, factor de duración] */
  const ENTRADAS=[["aparecer","Aparecer"],["subir","Subir"],["desplazar","Desplazar",true],["saltar","Saltar"],
    ["barrido","Barrido",true],["respirar","Respirar",false,1.7],["caer","Caer"],["girar","Girar",false,1.2],
    ["rebotar","Rebotar",false,1.5],["enfocar","Enfocar",false,1.3],["escribir","Escribir"]];
  const POR_ID=Object.fromEntries(ENTRADAS.map(e=>[e[0],e]));
  const EFECTOS=[["","Ninguno"],["latir","Latir"],["flotar","Flotar"],["oscilar","Oscilar"]];
  const TRANSICIONES=[["","Ninguna"],["disolver","Disolver"],["deslizar","Deslizar"],["empujar","Empujar"],["barrido","Barrido"],["circulo","Círculo"]];
  const VELOCIDADES=[[.6,"Lenta"],[1,"Normal"],[1.6,"Rápida"]];
  const DIRECCIONES=[["izq","Desde la izquierda"],["der","Desde la derecha"],["arriba","Desde arriba"],["abajo","Desde abajo"]];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const sal3=p=>1-Math.pow(1-p,3);
  const atras=p=>{ const c1=1.70158, c3=c1+1; return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2); };
  const rebote=p=>{ const n=7.5625,d=2.75; if(p<1/d)return n*p*p; if(p<2/d)return n*(p-=1.5/d)*p+.75; if(p<2.5/d)return n*(p-=2.25/d)*p+.9375; return n*(p-=2.625/d)*p+.984375; };
  const segundos=v=>(Math.round(v*10)/10).toLocaleString("es-PE",{minimumFractionDigits:1,maximumFractionDigits:1})+" s";
  const reloj=v=>{ v=Math.max(0,v); const m=Math.floor(v/60), s=Math.floor(v%60); return m+":"+String(s).padStart(2,"0"); };

  /* ---------- la forma de cada entrada: p = 0 (antes) a 1 (en su lugar); medidas en px del documento */
  function forma(id,p,dir,doc){
    const e=sal3(p), H=doc.h, W=doc.w, m={a:1,dx:0,dy:0,k:1,rot:0};
    const lado=(dist)=>{ if(dir==="der")m.dx=dist; else if(dir==="arriba")m.dy=-dist; else if(dir==="abajo")m.dy=dist; else m.dx=-dist; };
    switch(id){
      case "subir": m.a=clamp(p*1.6,0,1); m.dy=(1-e)*H*.05; break;
      case "desplazar": m.a=clamp(p*1.6,0,1); lado((1-e)*(dir==="arriba"||dir==="abajo"?H:W)*.09); break;
      case "saltar": m.a=clamp(p*3,0,1); m.k=.5+.5*atras(p); break;
      case "barrido": m.barrido={f:e,dir:dir||"izq"}; break;
      case "respirar": m.a=clamp(p*1.4,0,1); m.k=1.12-.12*e; break;
      case "caer": m.a=clamp(p*2.5,0,1); m.k=1.6-.6*sal3(clamp(p*1.15,0,1)); break;
      case "girar": m.a=clamp(p*2,0,1); m.rot=-28*(1-e); m.k=.7+.3*e; break;
      case "rebotar": m.a=clamp(p*4,0,1); m.dy=-(1-rebote(p))*Math.min(H*.28,460); break;
      case "enfocar": m.a=clamp(p*1.5,0,1); m.desenfoque=(1-e)*24; if(!E.Export.filtro)m.k=1.04-.04*e; break;
      case "escribir": m.letrasF=p; break;
      default: m.a=e;   // aparecer
    }
    return m;
  }
  function efecto(id,u,doc,m){
    if(id==="latir")m.k*=1+.035*Math.sin(2*Math.PI*u/1.1);
    else if(id==="flotar")m.dy+=-doc.h*.006*Math.sin(2*Math.PI*u/3);
    else if(id==="oscilar")m.rot+=3*Math.sin(2*Math.PI*u/1.6);
  }

  /* ---------- unidades: un elemento suelto o un grupo, con su caja y su movimiento */
  const letrasDe=o=>((o.upper?String(o.text||"").toUpperCase():String(o.text||"")).replace(/\n/g," ")).length;
  const escribible=o=>o.type==="text"&&!Rico.de(o)&&!(Arco.activo&&Arco.activo(o));
  function unidades(objs,doc){
    const m=new Map(), us=[];
    objs.forEach(o=>{ if(o.hidden)return; const k=o.groupId||o.id; if(!m.has(k)){ const u={id:k,objs:[]}; m.set(k,u); us.push(u); } m.get(k).objs.push(o); });
    us.forEach(u=>{ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
      u.objs.forEach(o=>{ x0=Math.min(x0,o.x); y0=Math.min(y0,o.y); x1=Math.max(x1,o.x+o.w); y1=Math.max(y1,o.y+(o.h||0)); });
      Object.assign(u,{x0,y0,x1,y1,cx:(x0+x1)/2,cy:(y0+y1)/2});
      u.mov=(u.objs.find(o=>o.mov)||{}).mov||null;
      u.fondo=(x1-x0)*(y1-y0)>=.9*doc.w*doc.h;   // lo que cubre la página es su fondo: no entra con la página
      u.letras=Math.max(0,...u.objs.filter(escribible).map(letrasDe)); });
    return us;
  }
  function duracion(id,u,vel){
    const f=(POR_ID[id]&&POR_ID[id][3])||1;
    if(id==="escribir"&&u.letras)return clamp(u.letras*.045,.6,3.2)/vel;
    return BASE*f/vel;
  }
  /* cuándo entra y sale cada unidad de una página */
  function plan(p,dur,trSal){
    const doc=p.doc, mv=doc.mov||{}, us=unidades(p.objects||[],doc);
    const orden=[...us].sort((a,b)=>Math.abs(a.y0-b.y0)>24?a.y0-b.y0:a.x0-b.x0);
    const animadas=[];
    orden.forEach(u=>{ const own=u.mov&&u.mov.ent, ent=own?(own==="ninguna"?null:own):(mv.anim&&!u.fondo?mv.anim:null);
      u.ent=ent; u.vel=(u.mov&&u.mov.vel)||mv.vel||1; u.dir=(u.mov&&u.mov.dir)||mv.dir||"izq";
      u.sal=u.mov&&u.mov.sal&&u.mov.sal!=="ninguna"?u.mov.sal:null; u.efecto=(u.mov&&u.mov.efecto)||"";
      if(ent)animadas.push(u); });
    const fin=Math.max(.5,dur-trSal);
    let esc=ESCALON;
    const ultimo=()=>animadas.reduce((t,u,i)=>Math.max(t,i*esc+duracion(u.ent,u,u.vel)),0);
    while(animadas.length>1&&esc>.02&&ultimo()>fin-.4)esc*=.8;
    animadas.forEach((u,i)=>{ u.ini=i*esc; u.d=duracion(u.ent,u,u.vel); });
    us.forEach(u=>{ if(u.sal){ u.dS=duracion(u.sal,u,u.vel); u.fin=fin; } });
    return {us,doc,dur,fin};
  }
  /* lo que hay que hacerle a cada objeto en el instante u (segundos dentro de la página) */
  function ajuste(pl,u,solo){
    const porObj=new Map();
    pl.us.forEach(un=>{
      if(solo&&!solo.has(un.id))return;
      let m={a:1,dx:0,dy:0,k:1,rot:0}, tocado=false, barrido=null, letrasF=null, desenfoque=0;
      const aplicar=(f,salida)=>{ const s=salida?-1:1; m.a*=f.a; m.dx+=f.dx*s; m.dy+=f.dy*s; m.k*=f.k; m.rot+=f.rot*s;
        if(f.barrido)barrido=f.barrido; if(f.letrasF!=null)letrasF=f.letrasF; if(f.desenfoque)desenfoque=f.desenfoque; tocado=true; };
      if(un.ent){
        if(u<un.ini){ un.objs.forEach(o=>porObj.set(o.id,false)); return; }
        if(u<un.ini+un.d)aplicar(forma(un.ent,(u-un.ini)/un.d,un.dir,pl.doc),false);
      }
      if(un.sal){
        if(u>=un.fin){ un.objs.forEach(o=>porObj.set(o.id,false)); return; }
        if(u>un.fin-un.dS)aplicar(forma(un.sal,(un.fin-u)/un.dS,un.dir,pl.doc),true);
      }
      if(un.efecto){ efecto(un.efecto,u,pl.doc,m); tocado=true; }
      if(!tocado)return;
      const pad=Math.max(24,pl.doc.w*.02), X=un.x0-pad, Y=un.y0-pad, Wb=un.x1-un.x0+2*pad, Hb=un.y1-un.y0+2*pad;
      let recorte=null;
      if(barrido){ const f=barrido.f, d=barrido.dir;
        recorte=d==="der"?[X+Wb*(1-f),Y,Wb*f,Hb]:d==="arriba"?[X,Y,Wb,Hb*f]:d==="abajo"?[X,Y+Hb*(1-f),Wb,Hb*f]:[X,Y,Wb*f,Hb]; }
      un.objs.forEach(o=>{
        const r={...m,cx:un.cx,cy:un.cy,recorte,desenfoque};
        if(letrasF!=null){ if(escribible(o))r.letras=Math.floor(letrasF*letrasDe(o)); else r.a*=sal3(letrasF); }
        porObj.set(o.id,r); });
    });
    return o=>porObj.has(o.id)?porObj.get(o.id):null;
  }

  /* ---------- la línea de tiempo de varias páginas */
  function linea(pags){
    let t=0;
    const L=pags.map((p,i)=>{ const mv=p.doc.mov||{}, dur=clamp(+mv.dur||DUR,1,60);
      const tr=i<pags.length-1&&mv.trans?{tipo:mv.trans,dur:Math.min(TRANS,dur*.4)}:null;
      const r={p,i,ini:t,dur,tr}; t+=dur; return r; });
    L.total=t;
    L.forEach(r=>{ r.pl=plan(r.p,r.dur,r.tr?r.tr.dur:0); });
    return L;
  }
  function paginasDe(todas){
    const act=E.Ediciones.actual;
    const lista=(E.Avz&&E.Avz.paginas?E.Avz.paginas():[E.Ediciones.snapPag()]).map(p=>({...p,objects:(p.objects||[]).map((o,i)=>({...o,id:o.id||("x"+i)}))}));
    return todas?lista:[lista[act?act.pag:0]||lista[0]];
  }
  async function preparar(L){ for(const r of L)r.imgs=await E.Export.prepararFotogramas(r.p.objects); return L; }
  const lienzos=new Map();
  function lienzo(k,w,h){ let c=lienzos.get(k); if(!c){ c=document.createElement("canvas"); lienzos.set(k,c); }
    if(c.width!==w||c.height!==h){ c.width=w; c.height=h; } return c; }
  /* una página en el instante u, dentro de un lienzo de W×H (si la página es de otra proporción, centrada) */
  function pintarPagina(ctx,r,u,solo){
    const W=ctx.canvas.width, H=ctx.canvas.height, d=r.p.doc, e=Math.min(W/d.w,H/d.h);
    const aj=ajuste(r.pl,u,solo);
    if(Math.abs(d.w*e-W)<1.5&&Math.abs(d.h*e-H)<1.5){ E.Export.pintarFotograma(ctx,d,r.p.objects,e,r.imgs,aj); return; }
    const b=lienzo("pag",Math.round(d.w*e),Math.round(d.h*e)), bc=b.getContext("2d");
    E.Export.pintarFotograma(bc,d,r.p.objects,e,r.imgs,aj);
    ctx.fillStyle=T("fondos.tinta"); ctx.fillRect(0,0,W,H); ctx.drawImage(b,(W-b.width)/2,(H-b.height)/2);
  }
  /* el fotograma del instante t de toda la línea */
  function pintarEn(ctx,L,t,solo){
    t=clamp(t,0,Math.max(0,L.total-1e-4));
    let i=0; while(i<L.length-1&&t>=L[i].ini+L[i].dur)i++;
    const r=L[i], u=t-r.ini;
    pintarPagina(ctx,r,u,solo);
    if(!(r.tr&&u>r.dur-r.tr.dur&&L[i+1]))return;
    const q=sal3(clamp((u-(r.dur-r.tr.dur))/r.tr.dur,0,1)), W=ctx.canvas.width, H=ctx.canvas.height;
    const B=lienzo("trB",W,H); pintarPagina(B.getContext("2d"),L[i+1],u-r.dur,solo);
    ctx.save();
    switch(r.tr.tipo){
      case "deslizar": ctx.drawImage(B,W*(1-q),0); break;
      case "empujar": { const A=lienzo("trA",W,H), ac=A.getContext("2d"); ac.clearRect(0,0,W,H); ac.drawImage(ctx.canvas,0,0);
        ctx.clearRect(0,0,W,H); ctx.drawImage(A,-W*q,0); ctx.drawImage(B,W*(1-q),0); break; }
      case "barrido": ctx.beginPath(); ctx.rect(0,0,W*q,H); ctx.clip(); ctx.drawImage(B,0,0); break;
      case "circulo": ctx.beginPath(); ctx.arc(W/2,H/2,Math.hypot(W,H)/2*q,0,2*Math.PI); ctx.clip(); ctx.drawImage(B,0,0); break;
      default: ctx.globalAlpha=q; ctx.drawImage(B,0,0);   // disolver
    }
    ctx.restore();
  }
  const hayAnimacion=pags=>pags.some(p=>(p.doc.mov&&(p.doc.mov.anim||p.doc.mov.trans))||(p.objects||[]).some(o=>o.mov&&((o.mov.ent&&o.mov.ent!=="ninguna")||o.mov.sal||o.mov.efecto)));

  /* ---------- vista previa sobre el lienzo: la página actual, una vez, en su lugar */
  let previa=null;
  async function previsualizar({solo=null}={}){
    parar();
    const ovl=$("#ovl"); if(!ovl)return;
    /* en el teléfono el panel es un cajón que tapa el lienzo: se cierra para que la vista previa se vea */
    if(document.documentElement.classList.contains("est-movil")){ const c=document.body.dataset.movilIzq&&$(document.body.dataset.movilIzq); if(c)c.classList.remove("abierto"); }
    const L=await preparar(linea(paginasDe(false)));
    const d=L[0].p.doc, a=E.View.docToScreen(0,0), b=E.View.docToScreen(d.w,d.h);
    const cv=document.createElement("canvas"); cv.className="an-previa"; cv.setAttribute("aria-hidden","true");
    const dpr=Math.min(2,window.devicePixelRatio||1), w=b.x-a.x, h=b.y-a.y;
    cv.width=Math.max(2,Math.round(w*dpr)); cv.height=Math.max(2,Math.round(h*dpr));
    Object.assign(cv.style,{left:a.x+"px",top:a.y+"px",width:w+"px",height:h+"px"});
    ovl.appendChild(cv);
    const ctx=cv.getContext("2d"), r=L[0];
    const fin=Math.min(r.dur,Math.max(1,...r.pl.us.filter(u=>u.ent&&(!solo||solo.has(u.id))).map(u=>u.ini+u.d))+.5);
    const t0=performance.now();
    const cuadro=()=>{ if(!previa)return; const u=(performance.now()-t0)/1000;
      pintarPagina(ctx,r,Math.min(u,fin),solo);
      if(u>=fin)return parar(); previa.raf=requestAnimationFrame(cuadro); };
    const cortar=()=>parar();
    previa={cv,raf:0,cortar};
    addEventListener("pointerdown",cortar,true); addEventListener("wheel",cortar,{capture:true,passive:true});
    cuadro();
  }
  function parar(){ if(!previa)return; cancelAnimationFrame(previa.raf); previa.cv.remove();
    removeEventListener("pointerdown",previa.cortar,true); removeEventListener("wheel",previa.cortar,{capture:true}); previa=null; }

  /* ---------- reproductor: toda la pieza, a pantalla completa */
  let rep=null;
  async function reproducir(){
    parar(); if(rep)return;
    const el=document.createElement("div"); el.className="an-rep"; el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-label","Reproducir la pieza");
    el.innerHTML=`<div class="an-rep__escena"><canvas></canvas><p class="an-rep__cargando">Preparando…</p></div>
      <div class="an-rep__barra">
        <button type="button" class="an-rep__b" data-r="play" aria-label="Pausar">${ic("pausa")}</button>
        <span class="an-rep__t" aria-live="off">0:00 / 0:00</span>
        <input type="range" class="an-rep__linea" min="0" max="1000" value="0" aria-label="Momento de la pieza">
        <span class="an-rep__pag"></span>
        <button type="button" class="an-rep__b" data-r="cerrar" aria-label="Cerrar (Esc)" title="Cerrar (Esc)">${ic("cerrar")}</button>
      </div>`;
    document.body.appendChild(el);
    const L=await preparar(linea(paginasDe(true)));
    el.querySelector(".an-rep__cargando").remove();
    const cv=el.querySelector("canvas"), ctx=cv.getContext("2d"), escena=el.querySelector(".an-rep__escena");
    const linea_=el.querySelector(".an-rep__linea"), tEl=el.querySelector(".an-rep__t"), pEl=el.querySelector(".an-rep__pag"), bPlay=el.querySelector('[data-r="play"]');
    const d=L[0].p.doc;
    const medir=()=>{ const r=escena.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1),
      e=Math.min(r.width/d.w,r.height/d.h); cv.style.width=Math.round(d.w*e)+"px"; cv.style.height=Math.round(d.h*e)+"px";
      cv.width=Math.max(2,Math.round(d.w*e*dpr)); cv.height=Math.max(2,Math.round(d.h*e*dpr)); };
    medir();
    let t=0, corriendo=true, previo=performance.now();
    const pintar=()=>{ pintarEn(ctx,L,t);
      tEl.textContent=reloj(t)+" / "+reloj(L.total); linea_.value=Math.round(t/L.total*1000);
      let i=0; while(i<L.length-1&&t>=L[i].ini+L[i].dur)i++; pEl.textContent=L.length>1?`Página ${i+1} de ${L.length}`:""; };
    const marcarPlay=()=>{ bPlay.innerHTML=ic(corriendo?"pausa":"reproducir"); bPlay.setAttribute("aria-label",corriendo?"Pausar":"Reproducir"); };
    const cuadro=now=>{ if(!rep)return; if(corriendo){ t+=(now-previo)/1000; if(t>=L.total){ t=L.total; corriendo=false; marcarPlay(); } }
      previo=now; pintar(); rep.raf=requestAnimationFrame(cuadro); };
    const alternar=()=>{ if(!corriendo&&t>=L.total-1e-3)t=0; corriendo=!corriendo; previo=performance.now(); marcarPlay(); };
    const cerrar=()=>{ if(!rep)return; cancelAnimationFrame(rep.raf); removeEventListener("keydown",tecla,true); removeEventListener("resize",medir); el.remove(); rep=null; };
    const tecla=e=>{ if(e.key==="Escape"){ e.preventDefault(); e.stopImmediatePropagation(); cerrar(); }
      else if(e.key===" "||e.key==="k"){ e.preventDefault(); e.stopImmediatePropagation(); alternar(); }
      else if(e.key==="ArrowRight"||e.key==="ArrowLeft"){ e.preventDefault(); e.stopImmediatePropagation(); t=clamp(t+(e.key==="ArrowRight"?1:-1),0,L.total); pintar(); } };
    bPlay.onclick=alternar; el.querySelector('[data-r="cerrar"]').onclick=cerrar;
    linea_.oninput=()=>{ t=+linea_.value/1000*L.total; corriendo=false; marcarPlay(); pintar(); };
    escena.onclick=alternar;
    addEventListener("keydown",tecla,true); addEventListener("resize",medir);
    rep={raf:0,cerrar}; marcarPlay(); bPlay.focus(); rep.raf=requestAnimationFrame(cuadro);
  }

  /* ---------- exportar: MP4 (WebCodecs, sin servidor) o GIF */
  function medidas(fmt,escala,doc){
    let W=doc.w*(escala||1), H=doc.h*(escala||1);
    const largo=fmt==="gif"?(escala>=1?720:480):1920, k=Math.min(1,largo/Math.max(W,H)); W*=k; H*=k;
    if(fmt!=="gif"){ const mb=Math.ceil(W/16)*Math.ceil(H/16); if(mb>8192){ const f=Math.sqrt(8192/mb)*.995; W*=f; H*=f; } }   // nivel 4.0 de H.264
    return {W:Math.max(2,Math.round(W/2)*2),H:Math.max(2,Math.round(H/2)*2)};
  }
  function notaExportar(fmt,escala,todas){
    const pags=paginasDe(todas), L=linea(pags), {W,H}=medidas(fmt,escala,pags[0].doc);
    const quieta=!hayAnimacion(pags)?" La pieza no tiene animaciones: cada página se muestra quieta su tiempo (Animar, en la barra de arriba).":"";
    return fmt==="gif"
      ?`GIF de ${segundos(L.total)}${pags.length>1?` (${pags.length} páginas)`:""}, ${W} × ${H} px, ${FPS_GIF} cuadros por segundo. Para más nitidez y menos peso, el MP4.${quieta}`
      :`Video MP4 de ${segundos(L.total)}${pags.length>1?` (${pags.length} páginas)`:""}, ${W} × ${H} px, ${FPS_MP4} cuadros por segundo, sin sonido. Se arma en este equipo.${quieta}`;
  }
  async function exportar({fmt,escala=1,calidad=.92,todas=false,nombre="pieza",boton}={}){
    const pags=paginasDe(todas), L=await preparar(linea(pags)), {W,H}=medidas(fmt,escala,pags[0].doc);
    const cv=document.createElement("canvas"); cv.width=W; cv.height=H; const ctx=cv.getContext("2d",{willReadFrequently:true});
    const texto0=boton&&boton.textContent, avance=p=>{ if(boton){ boton.disabled=true; boton.textContent=(fmt==="gif"?"GIF… ":"Video… ")+Math.round(p*100)+" %"; } };
    const ceder=()=>new Promise(r=>setTimeout(r,0));
    try{
      if(fmt==="gif"){
        const n=Math.max(1,Math.ceil(L.total*FPS_GIF));
        const muestras=[]; for(let k=0;k<8;k++){ pintarEn(ctx,L,(k+.5)/8*L.total); muestras.push(ctx.getImageData(0,0,W,H).data); }
        const pal=Empaquetar.paleta(muestras,255), gif=Empaquetar.Gif(W,H,pal);
        let prev=null;
        for(let f=0;f<n;f++){
          pintarEn(ctx,L,f/FPS_GIF);
          const ind=Empaquetar.indexar(ctx.getImageData(0,0,W,H).data,W,H,pal), cs=Math.round((f+1)*100/FPS_GIF)-Math.round(f*100/FPS_GIF);
          const dif=Empaquetar.diferencia(ind,prev,W,H);
          if(dif.igual)gif.alargar(cs); else gif.cuadro(dif.indices,cs,dif.caja);
          prev=ind; if(f%3===0){ avance(f/n); await ceder(); } }
        Empaquetar.descargar(gif.blob(),nombre+".gif");
        toast("GIF listo ✓"); return true;
      }
      const blob=await video(L,ctx,W,H,calidad,avance,ceder);
      Empaquetar.descargar(blob,nombre+(blob.type.includes("webm")?".webm":".mp4"));
      toast(blob.type.includes("webm")?"Video listo (WebM: este navegador no arma MP4) ✓":"Video listo ✓"); return true;
    }catch(err){ console.error(err); toast("No se pudo exportar: "+err.message); return false; }
    finally{ if(boton){ boton.disabled=false; boton.textContent=texto0; } }
  }
  async function codecMp4(W,H,bitrate){
    if(!window.VideoEncoder)return null;
    for(const codec of ["avc1.640028","avc1.4d0028","avc1.42e028","avc1.640033"]){
      try{ const cfg={codec,width:W,height:H,bitrate,framerate:FPS_MP4,avc:{format:"avc"}}; if((await VideoEncoder.isConfigSupported(cfg)).supported)return cfg; }catch(_){ } }
    return null;
  }
  async function video(L,ctx,W,H,calidad,avance,ceder){
    const bitrate=Math.round(W*H*FPS_MP4*(.05+.15*clamp((calidad-.5)*2,0,1)));
    const n=Math.max(1,Math.ceil(L.total*FPS_MP4)), cfg=await codecMp4(W,H,bitrate);
    if(!cfg)return grabar(L,ctx,W,H,bitrate,avance);
    const muestras=[]; let avcC=null, fallo=null;
    const enc=new VideoEncoder({output:(ch,meta)=>{ const d=new Uint8Array(ch.byteLength); ch.copyTo(d); muestras.push({datos:d,clave:ch.type==="key"});
      if(meta&&meta.decoderConfig&&meta.decoderConfig.description)avcC=new Uint8Array(meta.decoderConfig.description); },error:e=>{ fallo=e; }});
    enc.configure(cfg);
    for(let f=0;f<n;f++){
      if(fallo)throw fallo;
      pintarEn(ctx,L,f/FPS_MP4);
      const yuv=Empaquetar.i420(ctx.getImageData(0,0,W,H).data,W,H);
      const vf=new VideoFrame(yuv,{format:"I420",codedWidth:W,codedHeight:H,timestamp:Math.round(f*1e6/FPS_MP4),duration:Math.round(1e6/FPS_MP4),
        colorSpace:{matrix:"smpte170m",primaries:"bt709",transfer:"bt709",fullRange:false}});
      enc.encode(vf,{keyFrame:f%(FPS_MP4*2)===0}); vf.close();
      while(enc.encodeQueueSize>4)await new Promise(r=>setTimeout(r,4));
      if(f%2===0){ avance(f/n); await ceder(); }
    }
    await enc.flush(); enc.close(); if(fallo)throw fallo;
    if(!avcC)throw new Error("el codificador no dio su configuración");
    return Empaquetar.mp4({ancho:W,alto:H,fps:FPS_MP4,avcC,muestras});
  }
  /* sin WebCodecs (navegadores viejos): se graba la reproducción en tiempo real con MediaRecorder */
  async function grabar(L,ctx,W,H,bitrate,avance){
    if(!window.MediaRecorder||!ctx.canvas.captureStream)throw new Error("este navegador no puede armar video; prueba con Chrome, Edge o Firefox al día");
    const tipo=["video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9","video/webm"].find(m=>MediaRecorder.isTypeSupported(m));
    const flujo=ctx.canvas.captureStream(FPS_MP4), rec=new MediaRecorder(flujo,{mimeType:tipo,videoBitsPerSecond:bitrate}), trozos=[];
    rec.ondataavailable=e=>{ if(e.data.size)trozos.push(e.data); };
    const listo=new Promise(r=>rec.onstop=r); rec.start();
    const t0=performance.now();
    await new Promise(fin=>{ const paso=()=>{ const t=(performance.now()-t0)/1000; pintarEn(ctx,L,t); avance(Math.min(1,t/L.total));
      if(t>=L.total)return fin(); requestAnimationFrame(paso); }; paso(); });
    rec.stop(); await listo; flujo.getTracks().forEach(k=>k.stop());
    return new Blob(trozos,{type:tipo.split(";")[0]});
  }

  /* ---------- panel «Animar» */
  let pestana="pagina", ranura="ent";
  const st=()=>E.State.st;
  const unidadesSel=()=>{ const s=E.State.selObjs(); return s; };
  function abrirPanel(cual){ pestana=cual||(E.State.selObjs().length?"elemento":"pagina"); E.Panels.ir("anim"); }
  function guardarPagina(cambio,etiqueta,{previa=true}={}){
    const d=st().doc; d.mov={...(d.mov||{})}; cambio(d.mov);
    Object.keys(d.mov).forEach(k=>{ if(d.mov[k]===""||d.mov[k]==null)delete d.mov[k]; }); if(!Object.keys(d.mov).length)delete d.mov;
    E.History.snap(etiqueta); E.Panels.paint(); if(E.Ediciones.pintarPaginas)E.Ediciones.pintarPaginas();
    if(previa)previsualizar();
  }
  function guardarElemento(cambio,etiqueta,{previa=true}={}){
    const s=E.State.selObjs(); if(!s.length)return;
    s.forEach(o=>{ o.mov={...(o.mov||{})}; cambio(o.mov);
      Object.keys(o.mov).forEach(k=>{ if(o.mov[k]===""||o.mov[k]==null)delete o.mov[k]; }); if(!Object.keys(o.mov).length)delete o.mov; });
    E.History.snap(etiqueta); E.Panels.paint();
    if(previa)previsualizar({solo:new Set(s.map(o=>o.groupId||o.id))});
  }
  const mosaico=(sel,{conNinguna=true,soloTexto=false}={})=>`<div class="an-mosaico" role="radiogroup" aria-label="Animación">`+
    (conNinguna?`<button type="button" class="an-t${!sel||sel==="ninguna"?" on":""}" data-an="ninguna" role="radio" aria-checked="${!sel||sel==="ninguna"}"><span class="an-t__m an-t__m--nada"></span><span>Ninguna</span></button>`:"")+
    ENTRADAS.map(([id,n])=>`<button type="button" class="an-t${sel===id?" on":""}" data-an="${id}" role="radio" aria-checked="${sel===id}" title="${esc(n)}${id==="escribir"&&!soloTexto?" (en los textos; lo demás aparece)":""}"><span class="an-t__m an-t__m--${id}">${id==="escribir"?"Abc":""}</span><span>${n}</span></button>`).join("")+`</div>`;
  const opciones=(lista,val)=>lista.map(([v,n])=>`<option value="${v}" ${String(v)===String(val)?"selected":""}>${esc(n)}</option>`).join("");
  const seg=(nombre,lista,val,clave)=>`<div class="an-seg" role="radiogroup" aria-label="${esc(nombre)}">${lista.map(([v,n])=>`<button type="button" data-${clave}="${v}" role="radio" aria-checked="${String(v)===String(val)}" class="${String(v)===String(val)?"on":""}">${esc(n)}</button>`).join("")}</div>`;
  function pintarPanel(lp){
    const s=E.State.selObjs(), act=E.Ediciones.actual, n=act?act.paginas.length:1, ultima=!act||act.pag>=n-1;
    if(!s.length&&pestana==="elemento")pestana="pagina";
    const mv=st().doc.mov||{};
    let h=`<div class="p-title">Animar</div>`+
      seg("Qué se anima",[["pagina","Página"],["elemento",s.length?"Elemento":"Elemento (elige uno)"]],pestana,"pes");
    if(pestana==="pagina"){
      h+=`<p class="an-nota">Cada elemento entra por su orden de lectura, uno tras otro. Lo que cubre la página entera queda quieto.</p>`+
        mosaico(mv.anim||"")+
        (POR_ID[mv.anim]&&POR_ID[mv.anim][2]?`<label class="an-campo"><span>Dirección</span><select data-pdir>${opciones(DIRECCIONES,mv.dir||"izq")}</select></label>`:"")+
        `<div class="an-campo"><span>Velocidad</span>${seg("Velocidad",VELOCIDADES,mv.vel||1,"pvel")}</div>`+
        `<label class="an-campo"><span>Duración de la página</span><span class="an-dur"><input type="number" data-pdur min="1" max="60" step="0.5" value="${+mv.dur||DUR}" inputmode="decimal"> s</span></label>`+
        `<label class="an-campo"><span>Transición a la siguiente</span><select data-ptrans ${ultima?"disabled":""}>${opciones(TRANSICIONES,mv.trans||"")}</select></label>`+
        (ultima&&n>1?`<p class="an-nota">La última página no tiene siguiente.</p>`:"")+
        (n>1?`<button type="button" class="btn an-todas" data-todas>Lo mismo en todas las páginas</button>`:"");
    } else {
      const m=(s.find(o=>o.mov)||{}).mov||{}, actual=ranura==="ent"?(m.ent||""):(m.sal||""), id=actual==="ninguna"?"":actual;
      const soloTexto=s.every(escribible);
      h+=seg("Cuándo",[["ent","Al entrar"],["sal","Al salir"]],ranura,"ran")+
        mosaico(id,{soloTexto})+
        (POR_ID[id]&&POR_ID[id][2]?`<label class="an-campo"><span>Dirección</span><select data-edir>${opciones(DIRECCIONES,m.dir||"izq")}</select></label>`:"")+
        `<div class="an-campo"><span>Velocidad</span>${seg("Velocidad",VELOCIDADES,m.vel||1,"evel")}</div>`+
        `<label class="an-campo"><span>Mientras se ve</span><select data-efecto>${opciones(EFECTOS,m.efecto||"")}</select></label>`+
        (s.some(o=>o.mov)?`<button type="button" class="an-quitar" data-quitar>Quitar la animación de lo elegido</button>`:"")+
        (!m.ent&&mv.anim?`<p class="an-nota">Sin una propia, entra con la de la página (${esc(POR_ID[mv.anim]?POR_ID[mv.anim][1]:mv.anim)}).</p>`:"");
    }
    h+=`<div class="an-pie"><button type="button" class="btn an-previa-b" data-previa>${ic("reproducir")}<span>Ver en el lienzo</span></button>`+
      `<button type="button" class="btn an-rep-b" data-rep>${ic("reproducir")}<span>Reproducir la pieza</span></button></div>`;
    lp.innerHTML=h;
    const Q=q=>lp.querySelector(q);
    lp.querySelectorAll("[data-pes]").forEach(b=>b.onclick=()=>{ if(b.dataset.pes==="elemento"&&!E.State.selObjs().length)return toast("Elige un elemento en el lienzo"); pestana=b.dataset.pes; pintarPanel(lp); });
    lp.querySelectorAll("[data-ran]").forEach(b=>b.onclick=()=>{ ranura=b.dataset.ran; pintarPanel(lp); });
    lp.querySelectorAll("[data-an]").forEach(b=>b.onclick=()=>{ const v=b.dataset.an, nom=v==="ninguna"?"Ninguna":POR_ID[v][1];
      if(pestana==="pagina")guardarPagina(m=>{ m.anim=v==="ninguna"?"":v; },"Animación de la página: "+nom,{previa:v!=="ninguna"});
      else guardarElemento(m=>{ m[ranura]=v==="ninguna"?(ranura==="ent"?"ninguna":""):v; },(ranura==="ent"?"Entrada: ":"Salida: ")+nom,{previa:v!=="ninguna"}); });
    if(Q("[data-pdir]"))Q("[data-pdir]").onchange=e=>guardarPagina(m=>m.dir=e.target.value,"Dirección de la animación");
    if(Q("[data-edir]"))Q("[data-edir]").onchange=e=>guardarElemento(m=>m.dir=e.target.value,"Dirección de la animación");
    lp.querySelectorAll("[data-pvel]").forEach(b=>b.onclick=()=>guardarPagina(m=>m.vel=+b.dataset.pvel===1?"":+b.dataset.pvel,"Velocidad de la animación"));
    lp.querySelectorAll("[data-evel]").forEach(b=>b.onclick=()=>guardarElemento(m=>m.vel=+b.dataset.evel===1?"":+b.dataset.evel,"Velocidad de la animación"));
    if(Q("[data-pdur]"))Q("[data-pdur]").onchange=e=>{ const v=clamp(+String(e.target.value).replace(",",".")||DUR,1,60); guardarPagina(m=>m.dur=v===DUR?"":v,"Duración de la página",{previa:false}); };
    if(Q("[data-ptrans]"))Q("[data-ptrans]").onchange=e=>guardarPagina(m=>m.trans=e.target.value,"Transición",{previa:false});
    if(Q("[data-efecto]"))Q("[data-efecto]").onchange=e=>guardarElemento(m=>m.efecto=e.target.value,"Efecto continuo");
    if(Q("[data-quitar]"))Q("[data-quitar]").onclick=()=>{ E.State.selObjs().forEach(o=>delete o.mov); E.History.snap("Quitar la animación"); pintarPanel(lp); };
    if(Q("[data-todas]"))Q("[data-todas]").onclick=()=>todasLasPaginas();
    Q("[data-previa]").onclick=()=>previsualizar(pestana==="elemento"&&E.State.selObjs().length?{solo:new Set(E.State.selObjs().map(o=>o.groupId||o.id))}:{});
    Q("[data-rep]").onclick=()=>reproducir();
  }
  /* lo de la página abierta (animación, duración y transición) en todas: la última no tiene transición */
  function todasLasPaginas(){
    const act=E.Ediciones.actual; if(!act)return;
    E.Ediciones.sincronizar&&E.Ediciones.sincronizar();
    const mv=deep(st().doc.mov||{}), ahora=Date.now();
    act.paginas.forEach((p,i)=>{ if(i===act.pag)return; const m={...mv}; if(i===act.paginas.length-1)delete m.trans;
      p.doc={...p.doc}; if(Object.keys(m).length)p.doc.mov=m; else delete p.doc.mov; p.mod=ahora; });
    E.Ediciones.persistir(); E.History.snap("Animación en todas las páginas");
    if(E.Ediciones.pintarPaginas)E.Ediciones.pintarPaginas(); toast(`Lo mismo en las ${act.paginas.length} páginas ✓`);
  }
  /* el panel sigue a la selección (al elegir algo, la pestaña Elemento; al soltar, Página) y a la página abierta */
  let firma="", firmaPag="";
  const _ov=E.Render.overlay; E.Render.overlay=function(){ const r=_ov.apply(this,arguments);
    if(E.Panels.panelActual&&E.Panels.panelActual()==="anim"){
      const f=E.State.selObjs().map(o=>o.id).join(","), act=E.Ediciones.actual, fp=act?act.id+":"+act.pag+"/"+act.paginas.length:"";
      const otraSel=f!==firma, otraPag=fp!==firmaPag;
      if(otraSel)pestana=f?"elemento":"pagina";
      firma=f; firmaPag=fp;
      if(otraSel||otraPag)E.Panels.paint(); }
    return r; };

  /* duración que muestra la tira de páginas (solo si la pieza se anima o alguna página tiene la suya) */
  function durTira(p){ const mv=p.doc&&p.doc.mov; return mv&&(+mv.dur||mv.anim||mv.trans)?segundos(+mv.dur||DUR):""; }

  return {abrirPanel,pintarPanel,previsualizar,parar,reproducir,exportar,notaExportar,durTira,hayAnimacion,
    _linea:linea,_pintarEn:pintarEn,_preparar:preparar,_paginasDe:paginasDe,ENTRADAS};
})();
Avz.animar=Animar;
/* ==========================================================================================================
   Quitar el fondo (2026-12-18, séptima tanda frente a Canva). Sin red, sin modelos y sin servidor:
   GrabCut (Rother, Kolmogorov y Blake, 2004) sobre la foto reducida a 400 px de lado. Dos mezclas de gaussianas
   (figura y fondo, cinco componentes de covarianza completa), el corte mínimo de Boykov y Kolmogorov (2004) sobre
   la rejilla y unas vueltas en que cada mezcla se reajusta a lo que el corte le dio. El borde de la foto es fondo
   probable, no seguro: un torso que toca el borde de abajo sigue siendo figura si su color lo es.
   El borde fino sale del filtro guiado (He, Sun y Tang, 2013) a la resolución de la foto, y el color del borde se
   limpia del fondo que lo teñía. «Conservar» y «Quitar» son restricciones duras: el corte se rehace con ellas.
   La foto original queda en o.sinFondo.orig con los trazos, así que «Retocar» reabre lo mismo y «Restaurar» lo deshace.
   ========================================================================================================== */
const Fondo=(()=>{
  const LADO=400, MAX_FOTO=2400, K=5, GAMMA=50, ESC=64, INF=1<<29, BORDE=2.2, REG=6, PESO_IA=4, RADIO_IA=.25, LADO_IA=1024;

  /* ---------- mezclas de gaussianas ---------- */
  function ajustar(z,idx,comp){
    const s=new Float64Array(K*10), M=[], total=idx.length||1;
    for(let t=0;t<idx.length;t++){ const i=idx[t]*3, c=comp[t]*10, r=z[i], g=z[i+1], b=z[i+2];
      s[c]++; s[c+1]+=r; s[c+2]+=g; s[c+3]+=b; s[c+4]+=r*r; s[c+5]+=r*g; s[c+6]+=r*b; s[c+7]+=g*g; s[c+8]+=g*b; s[c+9]+=b*b; }
    for(let c=0;c<K;c++){ const o=c*10, n=s[o]; if(n<2)continue;
      const mr=s[o+1]/n, mg=s[o+2]/n, mb=s[o+3]/n;
      const a=s[o+4]/n-mr*mr+REG, b=s[o+5]/n-mr*mg, cc=s[o+6]/n-mr*mb, d=s[o+7]/n-mg*mg+REG, e=s[o+8]/n-mg*mb, f=s[o+9]/n-mb*mb+REG;
      const A=d*f-e*e, B=cc*e-b*f, C=b*e-cc*d, det=a*A+b*B+cc*C;
      if(!(det>1e-9))continue;
      M.push({m:[mr,mg,mb],i:[A/det,B/det,C/det,(a*f-cc*cc)/det,(b*cc-a*e)/det,(a*d-b*b)/det],
        k:Math.log(n/total)-.5*Math.log(det)-2.7568});
    }
    return M;
  }
  const logc=(M,c,r,g,b)=>{ const m=M[c].m, i=M[c].i, x=r-m[0], y=g-m[1], w=b-m[2];
    return M[c].k-.5*(i[0]*x*x+i[3]*y*y+i[5]*w*w+2*(i[1]*x*y+i[2]*x*w+i[4]*y*w)); };
  function logp(M,r,g,b){ let mx=-Infinity; const v=[];
    for(let c=0;c<M.length;c++){ const l=logc(M,c,r,g,b); v.push(l); if(l>mx)mx=l; }
    let s=0; for(const l of v)s+=Math.exp(l-mx); return mx+Math.log(s); }
  function mejor(M,r,g,b){ let mx=-Infinity, k=0; for(let c=0;c<M.length;c++){ const l=logc(M,c,r,g,b); if(l>mx){ mx=l; k=c; } } return k; }
  /* primeras componentes: k-medias con semillas repartidas (sin azar, para que retocar dé lo mismo) */
  function kmedias(z,idx){
    const paso=Math.max(1,Math.floor(idx.length/20000)), mu=[];
    for(let c=0;c<K;c++){ const i=idx[Math.floor((c+.5)*idx.length/K)]*3; mu.push([z[i],z[i+1],z[i+2]]); }
    const comp=new Uint8Array(idx.length);
    for(let it=0;it<6;it++){ const s=new Float64Array(K*4);
      for(let t=0;t<idx.length;t+=(it<5?paso:1)){ const i=idx[t]*3; let mj=0, md=Infinity;
        for(let c=0;c<K;c++){ const d=(z[i]-mu[c][0])**2+(z[i+1]-mu[c][1])**2+(z[i+2]-mu[c][2])**2; if(d<md){ md=d; mj=c; } }
        comp[t]=mj; const o=mj*4; s[o]++; s[o+1]+=z[i]; s[o+2]+=z[i+1]; s[o+3]+=z[i+2]; }
      for(let c=0;c<K;c++){ const o=c*4; if(s[o])mu[c]=[s[o+1]/s[o],s[o+2]/s[o],s[o+3]/s[o]]; } }
    return comp;
  }

  /* ---------- corte mínimo de Boykov y Kolmogorov en una rejilla de 4 vecinos ---------- */
  function corte(w,h,cap,tr){
    const N=w*h, TERM=4, NADA=-1, arbol=new Uint8Array(N), padre=new Int8Array(N).fill(NADA);
    const ts=new Int32Array(N), dist=new Int32Array(N), activo=new Uint8Array(N); let reloj=0;
    const vec=(i,d)=>d===0?(i%w?i-1:-1):d===1?((i+1)%w?i+1:-1):d===2?(i>=w?i-w:-1):(i+w<N?i+w:-1);
    const op=d=>d^1;
    let cola=[], cab=0, huerf=[];
    const meter=i=>{ if(!activo[i]){ activo[i]=1; cola.push(i); } };
    for(let i=0;i<N;i++){ if(tr[i]>0){ arbol[i]=1; padre[i]=TERM; meter(i); } else if(tr[i]<0){ arbol[i]=2; padre[i]=TERM; meter(i); } }
    const origen=q=>{ let d=0, x=q;
      for(;;){ if(ts[x]===reloj){ d+=dist[x]; break; } const p=padre[x]; if(p===NADA)return -1; d++; if(p===TERM)break; x=vec(x,p); }
      x=q; let dd=d; while(x>=0&&ts[x]!==reloj){ ts[x]=reloj; dist[x]=dd--; const p=padre[x]; if(p===TERM)break; x=vec(x,p); }
      return d; };
    for(;;){
      /* crecer hasta tocar el otro árbol */
      let s=-1, t=-1, dir=-1;
      while(cab<cola.length){ const p=cola[cab];
        if(!arbol[p]){ cab++; activo[p]=0; continue; }
        for(let d=0;d<4;d++){ const q=vec(p,d); if(q<0)continue;
          if(arbol[p]===1){ if(cap[p*4+d]<=0)continue;
            if(!arbol[q]){ arbol[q]=1; padre[q]=op(d); ts[q]=ts[p]; dist[q]=dist[p]+1; meter(q); }
            else if(arbol[q]===2){ s=p; t=q; dir=d; break; } }
          else { if(cap[q*4+op(d)]<=0)continue;
            if(!arbol[q]){ arbol[q]=2; padre[q]=op(d); ts[q]=ts[p]; dist[q]=dist[p]+1; meter(q); }
            else if(arbol[q]===1){ s=q; t=p; dir=op(d); break; } } }
        if(s>=0)break;
        cab++; activo[p]=0;
      }
      if(s<0)break;
      if(cab>4096&&cab*2>cola.length){ cola=cola.slice(cab); cab=0; }
      /* aumentar por el camino fuente → s → t → sumidero */
      reloj++;
      let f=cap[s*4+dir], x=s;
      while(padre[x]!==TERM){ const d=padre[x], y=vec(x,d); f=Math.min(f,cap[y*4+op(d)]); x=y; } f=Math.min(f,tr[x]);
      x=t; while(padre[x]!==TERM){ const d=padre[x]; f=Math.min(f,cap[x*4+d]); x=vec(x,d); } f=Math.min(f,-tr[x]);
      cap[s*4+dir]-=f; cap[t*4+op(dir)]+=f;
      x=s; while(padre[x]!==TERM){ const d=padre[x], y=vec(x,d); cap[y*4+op(d)]-=f; cap[x*4+d]+=f;
        if(cap[y*4+op(d)]<=0){ padre[x]=NADA; huerf.push(x); } x=y; }
      tr[x]-=f; if(tr[x]<=0){ padre[x]=NADA; huerf.push(x); }
      x=t; while(padre[x]!==TERM){ const d=padre[x], y=vec(x,d); cap[x*4+d]-=f; cap[y*4+op(d)]+=f;
        if(cap[x*4+d]<=0){ padre[x]=NADA; huerf.push(x); } x=y; }
      tr[x]+=f; if(tr[x]>=0){ padre[x]=NADA; huerf.push(x); }
      /* adoptar a los huérfanos o soltarlos */
      while(huerf.length){ const p=huerf.pop(), a=arbol[p]; let mejorD=-1, md=Infinity;
        for(let d=0;d<4;d++){ const q=vec(p,d); if(q<0||arbol[q]!==a)continue;
          if(a===1?cap[q*4+op(d)]<=0:cap[p*4+d]<=0)continue;
          const o=origen(q); if(o>=0&&o<md){ md=o; mejorD=d; } }
        if(mejorD>=0){ padre[p]=mejorD; ts[p]=reloj; dist[p]=md+1; continue; }
        for(let d=0;d<4;d++){ const q=vec(p,d); if(q<0||arbol[q]!==a)continue;
          if(a===1?cap[q*4+op(d)]>0:cap[p*4+d]>0)meter(q);
          const pq=padre[q]; if(pq>=0&&pq<4&&vec(q,pq)===p){ padre[q]=NADA; huerf.push(q); } }
        arbol[p]=0; padre[p]=NADA;
      }
    }
    return arbol;   // 1 = lado de la fuente (figura)
  }

  /* ---------- GrabCut ---------- */
  /* z: rgb Float32 (0..255) de w·h; semillas: Int8Array (1 conservar, −1 quitar, 0 libre). → Uint8Array 1 = figura */
  /* vecinos de 4: lo que cuesta separar dos píxeles, γ·exp(−β‖Δz‖²), con β = 1 / (2 ⟨‖Δz‖²⟩) */
  function vecinos(z,w,h,gamma){
    const N=w*h; let suma=0, cuenta=0;
    for(let i=0;i<N;i++){ const x=i%w;
      if(x<w-1){ suma+=(z[i*3]-z[i*3+3])**2+(z[i*3+1]-z[i*3+4])**2+(z[i*3+2]-z[i*3+5])**2; cuenta++; }
      if(i+w<N){ const j=(i+w)*3; suma+=(z[i*3]-z[j])**2+(z[i*3+1]-z[j+1])**2+(z[i*3+2]-z[j+2])**2; cuenta++; } }
    const beta=1/(2*Math.max(1e-6,suma/Math.max(1,cuenta)));
    const nl=new Int32Array(N*4);
    for(let i=0;i<N;i++){ const x=i%w;
      if(x<w-1){ const v=Math.round(ESC*gamma*Math.exp(-beta*((z[i*3]-z[i*3+3])**2+(z[i*3+1]-z[i*3+4])**2+(z[i*3+2]-z[i*3+5])**2))); nl[i*4+1]=v; nl[(i+1)*4]=v; }
      if(i+w<N){ const j=(i+w)*3, v=Math.round(ESC*gamma*Math.exp(-beta*((z[i*3]-z[j])**2+(z[i*3+1]-z[j+1])**2+(z[i*3+2]-z[j+2])**2))); nl[i*4+3]=v; nl[(i+w)*4+2]=v; } }
    return nl;
  }
  /* Con el modelo del servidor (ISNet): su probabilidad p es el punto de partida. Sin trazos, va tal cual (con sus
     grises, que el filtro guiado afina). Con trazos, un solo corte mínimo cuyo costo por píxel es el logit de p y cuyos
     trazos son semillas fijas: lejos de lo pintado sigue mandando el modelo; cerca, el corte busca los bordes de la foto.
     Donde el corte coincide con el modelo se conserva su gris; donde lo contradice, manda el corte. */
  function conModelo(z,w,h,p,semillas,radio=RADIO_IA){
    const N=w*h, tr=new Int32Array(N);
    if(!semillas.some(v=>v!==0))return Float32Array.from(p);
    /* cerca de lo pintado el modelo pesa menos (cero en el trazo, entero a `radio` del lado mayor): ahí decide el
       contorno de la foto, y un trazo dentro de un objeto se lleva el objeto hasta su borde */
    const d=distancia(semillas,w,h), R=radio*Math.max(w,h);
    for(let i=0;i<N;i++){
      if(semillas[i]>0){ tr[i]=INF; continue; } if(semillas[i]<0){ tr[i]=-INF; continue; }
      const q=Math.min(.995,Math.max(.005,p[i])), f=Math.min(1,d[i]/R);
      tr[i]=Math.round(ESC*PESO_IA*f*f*Math.log(q/(1-q))); }
    const cut=corte(w,h,vecinos(z,w,h,GAMMA),tr), out=new Float32Array(N);
    for(let i=0;i<N;i++){ const l=cut[i]===1?1:0; out[i]=l===(p[i]>=.5?1:0)?p[i]:l; }
    return out;
  }
  /* distancia (en píxeles, chaflán 3-4) de cada píxel a la semilla más cercana */
  function distancia(semillas,w,h){
    const N=w*h, d=new Float32Array(N);
    for(let i=0;i<N;i++)d[i]=semillas[i]?0:1e9;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){ const i=y*w+x; let v=d[i];
      if(x>0)v=Math.min(v,d[i-1]+1); if(y>0){ v=Math.min(v,d[i-w]+1); if(x>0)v=Math.min(v,d[i-w-1]+1.4); if(x<w-1)v=Math.min(v,d[i-w+1]+1.4); } d[i]=v; }
    for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){ const i=y*w+x; let v=d[i];
      if(x<w-1)v=Math.min(v,d[i+1]+1); if(y<h-1){ v=Math.min(v,d[i+w]+1); if(x<w-1)v=Math.min(v,d[i+w+1]+1.4); if(x>0)v=Math.min(v,d[i+w-1]+1.4); } d[i]=v; }
    return d;
  }
  function segmentar(z,w,h,semillas,{vueltas=5,inicial=null}={}){
    const N=w*h, banda=Math.max(2,Math.round(Math.min(w,h)*.04));
    const borde=new Uint8Array(N);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<banda||y<banda||x>=w-banda||y>=h-banda)borde[y*w+x]=1;
    const toca=figuraEnBorde(z,w,h,banda); for(let i=0;i<N;i++)if(toca[i])borde[i]=0;
    let lab=new Uint8Array(N);
    if(inicial)lab.set(inicial); else for(let i=0;i<N;i++)lab[i]=borde[i]?0:1;
    for(let i=0;i<N;i++){ if(semillas[i]>0)lab[i]=1; else if(semillas[i]<0)lab[i]=0; }
    const nl=vecinos(z,w,h,GAMMA);
    let idxF, idxB;
    const listas=()=>{ let nf=0; for(let i=0;i<N;i++)nf+=lab[i];
      idxF=new Int32Array(nf); idxB=new Int32Array(N-nf); let a=0, b=0;
      for(let i=0;i<N;i++){ if(lab[i])idxF[a++]=i; else idxB[b++]=i; } };
    const asignar=(M,idx)=>{ const c=new Uint8Array(idx.length); for(let t=0;t<idx.length;t++){ const i=idx[t]*3; c[t]=mejor(M,z[i],z[i+1],z[i+2]); } return c; };
    listas(); if(idxF.length<8||idxB.length<8)return limpiar(lab,w,h,semillas);
    let compF=kmedias(z,idxF), compB=kmedias(z,idxB);
    for(let v=0;v<vueltas;v++){
      const MF=ajustar(z,idxF,compF), MB=ajustar(z,idxB,compB);
      if(!MF.length||!MB.length)break;
      const tr=new Int32Array(N);
      for(let i=0;i<N;i++){
        if(semillas[i]>0){ tr[i]=INF; continue; } if(semillas[i]<0){ tr[i]=-INF; continue; }
        const r=z[i*3], g=z[i*3+1], b=z[i*3+2];
        const dF=-logp(MF,r,g,b)+(borde[i]?BORDE:0), dB=-logp(MB,r,g,b);
        tr[i]=Math.round(ESC*(Math.min(60,dB)-Math.min(60,dF)));   // > 0: más barato llamarlo figura (lado de la fuente)
      }
      const nuevo=corte(w,h,nl.slice(),tr);
      let cambios=0; for(let i=0;i<N;i++){ const l=nuevo[i]===1?1:0; if(l!==lab[i])cambios++; lab[i]=l; }
      listas(); if(idxF.length<8||idxB.length<8)break;
      if(cambios<N*.001)break;
      compF=asignar(MF,idxF); compB=asignar(MB,idxB);   // cada píxel a su componente más probable, para reajustar
    }
    return limpiar(lab,w,h,semillas);
  }
  /* Lo que toca el borde sin ser fondo (un torso abajo, un brazo a un lado): en cada lado, los píxeles cuyo color no
     se ve en los otros tres. Si son al menos un 15 % de ese lado, no cuentan como fondo probable. */
  function figuraEnBorde(z,w,h,banda){
    const N=w*h, out=new Uint8Array(N), lados=[i=>(i/w|0)<banda,i=>(i/w|0)>=h-banda,i=>i%w<banda,i=>i%w>=w-banda];
    const enBorde=[]; for(let i=0;i<N;i++){ const x=i%w, y=i/w|0; if(x<banda||y<banda||x>=w-banda||y>=h-banda)enBorde.push(i); }
    for(const lado of lados){
      const otros=Int32Array.from(enBorde.filter(i=>!lado(i))), propios=enBorde.filter(lado);
      if(otros.length<40||!propios.length)continue;
      const M=ajustar(z,otros,kmedias(z,otros)); if(!M.length)continue;
      const sc=Array.from(otros,i=>-logp(M,z[i*3],z[i*3+1],z[i*3+2])).sort((a,b)=>a-b), lim=sc[Math.floor(sc.length*.95)]+4;
      const raros=propios.filter(i=>-logp(M,z[i*3],z[i*3+1],z[i*3+2])>lim);
      if(raros.length>=propios.length*.15)raros.forEach(i=>{ out[i]=1; });
    }
    return out;
  }
  /* islas sueltas de figura y agujeros chicos del fondo: fuera, salvo que un trazo los pida */
  function limpiar(lab,w,h,semillas){
    const N=w*h, comp=new Int32Array(N).fill(-1), tam=[], pila=new Int32Array(N);
    for(let i=0;i<N;i++){ if(comp[i]>=0)continue; const v=lab[i], id=tam.length; let n=0, sp=0, toca=0, semilla=0;
      pila[sp++]=i; comp[i]=id;
      while(sp){ const p=pila[--sp]; n++; const x=p%w, y=(p/w)|0; if(x===0||y===0||x===w-1||y===h-1)toca=1; if(semillas[p])semilla=1;
        for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(q>=0&&comp[q]<0&&lab[q]===v){ comp[q]=id; pila[sp++]=q; } }
      tam.push({v,n,toca,semilla}); }
    const mayor=tam.reduce((m,t)=>t.v===1&&t.n>m?t.n:m,0);
    const fuera=tam.map(t=>t.v===1?(!t.semilla&&t.n<Math.max(mayor*.02,N*.002)):(!t.semilla&&!t.toca&&t.n<N*.003));
    const out=new Uint8Array(N); for(let i=0;i<N;i++){ const t=tam[comp[i]]; out[i]=fuera[comp[i]]?1-t.v:t.v; }
    return out;
  }

  /* ---------- el borde a resolución de la foto ---------- */
  function caja(src,w,h,r){   // media en una ventana (2r+1)², separable, con los bordes bien contados
    const tmp=new Float32Array(w*h), out=new Float32Array(w*h);
    for(let y=0;y<h;y++){ const o=y*w; let s=0;
      for(let x=0;x<=Math.min(r,w-1);x++)s+=src[o+x];
      for(let x=0;x<w;x++){ const a=x-r-1, b=x+r; tmp[o+x]=s/(Math.min(w-1,b)-Math.max(0,x-r)+1);
        if(b+1<w)s+=src[o+b+1]; if(a+1>=0)s-=src[o+a+1]; } }
    for(let x=0;x<w;x++){ let s=0;
      for(let y=0;y<=Math.min(r,h-1);y++)s+=tmp[y*w+x];
      for(let y=0;y<h;y++){ const a=y-r-1, b=y+r; out[y*w+x]=s/(Math.min(h-1,b)-Math.max(0,y-r)+1);
        if(b+1<h)s+=tmp[(b+1)*w+x]; if(a+1>=0)s-=tmp[(a+1)*w+x]; } }
    return out;
  }
  /* alfa a w·h desde la etiqueta de trabajo (ww·hh), guiado por la foto; suave: px de difuminado; limpia el color del borde */
  function alfa(rgba,w,h,lab,ww,hh,{suave=0}={}){
    const N=w*h, I=new Float32Array(N), p=new Float32Array(N), sx=ww/w, sy=hh/h;
    for(let y=0;y<h;y++){ const fy=Math.min(hh-1,Math.max(0,(y+.5)*sy-.5)), y0=fy|0, y1=Math.min(hh-1,y0+1), dy=fy-y0;
      for(let x=0;x<w;x++){ const i=y*w+x, fx=Math.min(ww-1,Math.max(0,(x+.5)*sx-.5)), x0=fx|0, x1=Math.min(ww-1,x0+1), dx=fx-x0;
        p[i]=(lab[y0*ww+x0]*(1-dx)+lab[y0*ww+x1]*dx)*(1-dy)+(lab[y1*ww+x0]*(1-dx)+lab[y1*ww+x1]*dx)*dy;
        I[i]=(rgba[i*4]*.299+rgba[i*4+1]*.587+rgba[i*4+2]*.114)/255; } }
    const r=Math.max(2,Math.round(1.6*w/ww)), eps=1e-3;
    const mI=caja(I,w,h,r), mp=caja(p,w,h,r), Ip=new Float32Array(N), II=new Float32Array(N);
    for(let i=0;i<N;i++){ Ip[i]=I[i]*p[i]; II[i]=I[i]*I[i]; }
    const mIp=caja(Ip,w,h,r), mII=caja(II,w,h,r), A=new Float32Array(N), B=new Float32Array(N);
    for(let i=0;i<N;i++){ const v=mII[i]-mI[i]*mI[i], c=mIp[i]-mI[i]*mp[i]; A[i]=c/(v+eps); B[i]=mp[i]-A[i]*mI[i]; }
    const mA=caja(A,w,h,r), mB=caja(B,w,h,r);
    let a=new Float32Array(N);
    for(let i=0;i<N;i++){ const q=mA[i]*I[i]+mB[i]; a[i]=Math.min(1,Math.max(0,(q-.1)/.8)); }
    if(suave>0){ const s=Math.max(1,Math.round(suave*w/1000)); a=caja(caja(a,w,h,s),w,h,s); }
    return a;
  }
  /* la foto con su alfa; el color de los bordes semitransparentes, sin el fondo que lo teñía */
  function componer(rgba,w,h,a){
    const N=w*h, out=new Uint8ClampedArray(N*4), rd=Math.max(3,Math.round(w/200)), inv=new Float32Array(N);
    for(let i=0;i<N;i++)inv[i]=1-a[i];
    const fondo=[0,1,2].map(k=>{ const v=new Float32Array(N); for(let i=0;i<N;i++)v[i]=rgba[i*4+k]*inv[i]; return caja(v,w,h,rd); });
    const peso=caja(inv,w,h,rd);
    for(let i=0;i<N;i++){ const al=a[i], j=i*4;
      for(let k=0;k<3;k++){ let c=rgba[j+k];
        if(al>.02&&al<.98&&peso[i]>.02){ const bk=fondo[k][i]/peso[i]; c=(c-(1-al)*bk)/al; c=c*.7+rgba[j+k]*.3; }
        out[j+k]=c; }
      out[j+3]=Math.round(al*rgba[j+3]); }
    return out;
  }

  /* ---------- imágenes ---------- */
  const cargar=src=>new Promise((ok,mal)=>{ const im=new Image(); im.crossOrigin="anonymous"; im.onload=()=>ok(im);
    im.onerror=()=>mal(new Error("No se pudo leer la foto")); im.src=src; });
  function pixeles(im,lado){
    const k=Math.min(1,lado/Math.max(im.naturalWidth,im.naturalHeight)), w=Math.max(1,Math.round(im.naturalWidth*k)), h=Math.max(1,Math.round(im.naturalHeight*k));
    const c=document.createElement("canvas"); c.width=w; c.height=h; const x=c.getContext("2d",{willReadFrequently:true});
    x.drawImage(im,0,0,w,h); return {w,h,rgba:x.getImageData(0,0,w,h).data};
  }
  /* trazos (en 0..1 de la foto; r en fracción del ancho) a semillas de la rejilla de trabajo */
  function sembrar(trazos,w,h){
    const s=new Int8Array(w*h);
    for(const t of trazos){ const r=Math.max(1,t.r*w), r2=r*r;
      const sello=(cx,cy)=>{ for(let y=Math.max(0,Math.floor(cy-r));y<=Math.min(h-1,Math.ceil(cy+r));y++)
        for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(w-1,Math.ceil(cx+r));x++)if((x-cx)**2+(y-cy)**2<=r2)s[y*w+x]=t.modo; };
      for(let k=0;k<t.pts.length;k++){ const [x1,y1]=t.pts[k], [x0,y0]=t.pts[Math.max(0,k-1)];
        const ax=x0*w, ay=y0*h, bx=x1*w, by=y1*h, n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/(r*.5)));
        for(let j=0;j<=n;j++)sello(ax+(bx-ax)*j/n,ay+(by-ay)*j/n); } }
    return s;
  }
  /* todo el cálculo: la foto, sus trazos → etiqueta de trabajo */
  function calcular(trabajo,trazos,prob=null){
    const {w,h,rgba}=trabajo, z=new Float32Array(w*h*3);
    for(let i=0;i<w*h;i++){ z[i*3]=rgba[i*4]; z[i*3+1]=rgba[i*4+1]; z[i*3+2]=rgba[i*4+2]; }
    const semillas=sembrar(trazos,w,h);
    for(let i=0;i<w*h;i++)if(rgba[i*4+3]<16)semillas[i]=-1;   // lo que ya era transparente sigue siéndolo
    return prob?conModelo(z,w,h,prob,semillas):segmentar(z,w,h,semillas);
  }
  /* La máscara del modelo (servidor: api/quitar-fondo, ISNet) a la resolución de trabajo, o null si no hay servidor,
     modelo o respuesta: entonces recorta el equipo. Se guarda por foto mientras dura la página. */
  const memoria=new Map();
  async function delModelo(original,trabajo,clave){
    if(!(E.Banco&&E.Banco.activo&&E.Banco.activo()))return null;
    let m=memoria.get(clave);
    if(m===undefined){
      m=null;
      try{
        const k=Math.min(1,LADO_IA/Math.max(original.naturalWidth,original.naturalHeight)), c=document.createElement("canvas");
        c.width=Math.max(1,Math.round(original.naturalWidth*k)); c.height=Math.max(1,Math.round(original.naturalHeight*k));
        const x=c.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(original,0,0,c.width,c.height);
        const r=await fetch("api/quitar-fondo",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({dataURL:c.toDataURL("image/jpeg",.92)})});
        const j=r.ok?await r.json():null;
        if(j&&j.ok&&j.mascara)m={img:await cargar(j.mascara),modelo:j.modelo||"IA"};
      }catch(err){ m=null; }
      if(memoria.size>8)memoria.delete(memoria.keys().next().value);
      memoria.set(clave,m);
    }
    if(!m)return null;
    const c=document.createElement("canvas"); c.width=trabajo.w; c.height=trabajo.h;
    const x=c.getContext("2d",{willReadFrequently:true}); x.imageSmoothingQuality="high"; x.drawImage(m.img,0,0,trabajo.w,trabajo.h);
    const d=x.getImageData(0,0,trabajo.w,trabajo.h).data, p=new Float32Array(trabajo.w*trabajo.h);
    for(let i=0;i<p.length;i++)p[i]=d[i*4]/255;
    return {p,modelo:m.modelo};
  }
  async function resultado(original,lab,ww,hh,suave){
    const f=pixeles(original,MAX_FOTO), a=alfa(f.rgba,f.w,f.h,lab,ww,hh,{suave}), px=componer(f.rgba,f.w,f.h,a);
    const c=document.createElement("canvas"); c.width=f.w; c.height=f.h; c.getContext("2d").putImageData(new ImageData(px,f.w,f.h),0,0);
    let url=c.toDataURL("image/webp",.92); if(!url.startsWith("data:image/webp"))url=c.toDataURL("image/png");
    let vis=0; for(let i=0;i<a.length;i+=7)if(a[i]>.5)vis++;
    return {url,visible:vis/Math.ceil(a.length/7)};
  }

  /* ---------- la ventana ---------- */
  async function abrir(o){
    if(!o||o.type!=="image"||!o.src)return toast("Elige una foto en el lienzo");
    if(o.locked)return toast("La foto está bloqueada");
    const origSrc=o.sinFondo?o.sinFondo.orig:o.src;
    let original; try{ original=await cargar(origSrc); }catch(err){ return toast(err.message); }
    const trabajo=pixeles(original,LADO), ancho=Math.max(240,Math.min(720,Math.round(window.innerWidth*.94)-(window.innerWidth>760?320:40)));
    const kDisp=Math.min(ancho/trabajo.w,Math.max(220,window.innerHeight*(window.innerWidth>760?.62:.42))/trabajo.h);
    const disp=pixeles(original,Math.round(Math.max(trabajo.w,trabajo.h)*kDisp));
    const trazos=o.sinFondo&&Array.isArray(o.sinFondo.trazos)?JSON.parse(JSON.stringify(o.sinFondo.trazos)):[];
    let modo=1, pincel=.035, suave=o.sinFondo?+o.sinFondo.suave||0:0, lab=null, ver=false, ocupado=true, prob=null;
    const cuerpo=`<div class="qf">
      <div class="qf-lienzo"><div class="qf-marco" style="aspect-ratio:${disp.w}/${disp.h};--qf-r:${(disp.w/disp.h).toFixed(4)}">
        <canvas class="qf-img" width="${disp.w}" height="${disp.h}"></canvas><canvas class="qf-trazos" width="${disp.w}" height="${disp.h}"></canvas>
        <span class="qf-pincel" aria-hidden="true"></span></div>
        <p class="qf-estado" role="status" aria-live="polite">Quitando el fondo…</p></div>
      <div class="qf-lado">
        <p class="qf-nota">Si algo sobra o falta, pinta encima: lo que pintes con «Conservar» se queda y lo de «Quitar» se va.</p>
        <div class="qf-seg" role="radiogroup" aria-label="Pincel">
          <button type="button" role="radio" data-m="1" aria-checked="true"><span class="qf-punto qf-punto--si"></span>Conservar</button>
          <button type="button" role="radio" data-m="-1" aria-checked="false"><span class="qf-punto qf-punto--no"></span>Quitar</button></div>
        <label class="qf-campo">Tamaño del pincel <input type="range" data-q="pincel" min="1" max="12" step=".5" value="${pincel*100}"></label>
        <label class="qf-campo">Suavizar el borde <input type="range" data-q="suave" min="0" max="12" step="1" value="${suave}"></label>
        <label class="qf-ver"><input type="checkbox" data-q="ver"> Ver la foto original</label>
        <div class="qf-acc"><button type="button" class="est-boton est-boton--borde" data-q="deshacer">Deshacer el trazo</button>
          <button type="button" class="est-boton est-boton--borde" data-q="limpiar">Empezar de nuevo</button></div>
        <p class="qf-ayuda">Ctrl+Z deshace el último trazo; [ y ] cambian el pincel.</p>
        <p class="qf-motor" data-q="motor"></p>
      </div></div>`;
    const {capa,cerrar}=dialogo(o.sinFondo?"Retocar el recorte":"Quitar el fondo",cuerpo,{aceptar:"Aplicar",ancho:ancho+320,
      alAceptar:async()=>{
        if(!lab||ocupado)return false;
        const b=capa.querySelector('[data-av="ok"]'); b.textContent="Aplicando…";
        await new Promise(r=>setTimeout(r,30));
        const r=await resultado(original,lab,trabajo.w,trabajo.h,suave);
        if(r.visible<.002){ toast("No quedó nada de la foto: pinta con «Conservar» lo que va"); b.textContent="Aplicar"; return false; }
        o.sinFondo={orig:origSrc,trazos,suave,...(prob?{ia:prob.modelo}:{})}; o.src=r.url;
        E.Render.all(); E.History.snap(trazos.length?"Quitar el fondo (retocado)":"Quitar el fondo");
        toast("Fondo quitado ✓ · «Restaurar el fondo» lo devuelve");
      }});
    const $q=s=>capa.querySelector(s), img=$q(".qf-img"), cap2=$q(".qf-trazos"), estado=$q(".qf-estado"), cx=img.getContext("2d"), tx=cap2.getContext("2d");
    const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const colSi=css("--est-exito"), colNo=css("--est-peligro");
    const pintarTrazos=()=>{ tx.clearRect(0,0,cap2.width,cap2.height); if(ver)return;
      tx.lineCap=tx.lineJoin="round"; tx.globalAlpha=.45;
      for(const t of trazos){ tx.strokeStyle=t.modo>0?colSi:colNo; tx.fillStyle=tx.strokeStyle; tx.lineWidth=t.r*2*cap2.width;
        tx.beginPath(); t.pts.forEach(([x,y],k)=>k?tx.lineTo(x*cap2.width,y*cap2.height):tx.moveTo(x*cap2.width,y*cap2.height));
        if(t.pts.length===1){ tx.arc(t.pts[0][0]*cap2.width,t.pts[0][1]*cap2.height,t.r*cap2.width,0,7); tx.fill(); } else tx.stroke(); }
      tx.globalAlpha=1; };
    let vista=null;
    const pintar=()=>{ cx.clearRect(0,0,img.width,img.height);
      if(ver||!vista)cx.putImageData(new ImageData(new Uint8ClampedArray(disp.rgba),disp.w,disp.h),0,0); else cx.putImageData(vista,0,0);
      pintarTrazos(); };
    const rehacer=async()=>{ ocupado=true; estado.textContent=trazos.length?"Rehaciendo el recorte…":"Quitando el fondo…"; estado.hidden=false;
      capa.querySelector(".qf").classList.add("qf--ocupado");
      await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
      const t0=performance.now();
      lab=calcular(trabajo,trazos,prob&&prob.p);
      const a=alfa(disp.rgba,disp.w,disp.h,lab,trabajo.w,trabajo.h,{suave});
      vista=new ImageData(componer(disp.rgba,disp.w,disp.h,a),disp.w,disp.h);
      ocupado=false; capa.querySelector(".qf").classList.remove("qf--ocupado");
      let fig=0; for(let i=0;i<lab.length;i++)fig+=lab[i];
      estado.textContent=fig<lab.length*.005?"No encontré una figura clara: pinta con «Conservar» lo que va.":"";
      estado.hidden=!estado.textContent; capa.dataset.ms=Math.round(performance.now()-t0);
      pintar(); };
    /* pintar trazos */
    const marco=$q(".qf-marco"), circulo=$q(".qf-pincel");
    let actual=null;
    const punto=e=>{ const r=cap2.getBoundingClientRect(); return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]; };
    const moverCirculo=e=>{ const r=cap2.getBoundingClientRect(), d=pincel*2*r.width;
      circulo.style.width=circulo.style.height=d+"px"; circulo.style.left=(e.clientX-r.left)+"px"; circulo.style.top=(e.clientY-r.top)+"px";
      circulo.dataset.m=modo; circulo.hidden=false; };
    cap2.addEventListener("pointerdown",e=>{ if(ocupado||ver)return; e.preventDefault(); cap2.setPointerCapture(e.pointerId);
      actual={modo,r:pincel,pts:[punto(e)]}; trazos.push(actual); pintarTrazos(); });
    cap2.addEventListener("pointermove",e=>{ moverCirculo(e); if(!actual)return;
      const p=punto(e), u=actual.pts[actual.pts.length-1]; if(Math.hypot(p[0]-u[0],p[1]-u[1])>.004){ actual.pts.push(p); pintarTrazos(); } });
    const soltar=()=>{ if(!actual)return; actual.pts=actual.pts.map(([x,y])=>[+x.toFixed(4),+y.toFixed(4)]); actual=null; rehacer(); };
    cap2.addEventListener("pointerup",soltar); cap2.addEventListener("pointercancel",soltar);
    cap2.addEventListener("pointerleave",()=>{ circulo.hidden=true; });
    /* controles */
    const elegir=m=>{ modo=m; capa.querySelectorAll(".qf-seg [data-m]").forEach(b=>b.setAttribute("aria-checked",String(+b.dataset.m===m))); };
    capa.querySelectorAll(".qf-seg [data-m]").forEach(b=>b.onclick=()=>elegir(+b.dataset.m));
    $q('[data-q="pincel"]').oninput=e=>{ pincel=+e.target.value/100; };
    $q('[data-q="suave"]').onchange=e=>{ suave=+e.target.value; if(lab)rehacer(); };
    $q('[data-q="ver"]').onchange=e=>{ ver=e.target.checked; pintar(); };
    const deshacer=()=>{ if(ocupado||!trazos.length)return; trazos.pop(); rehacer(); };
    $q('[data-q="deshacer"]').onclick=deshacer;
    $q('[data-q="limpiar"]').onclick=()=>{ if(ocupado||!trazos.length)return; trazos.length=0; rehacer(); };
    capa._teclas=e=>{ const mod=e.ctrlKey||e.metaKey;
      if(mod&&!e.shiftKey&&e.key.toLowerCase()==="z"){ e.preventDefault(); deshacer(); return true; }
      if(e.key==="["||e.key==="]"){ const v=Math.min(12,Math.max(1,pincel*100+(e.key==="]"?1:-1))); pincel=v/100; $q('[data-q="pincel"]').value=v; return true; }
      if(e.key==="Enter"&&!e.target.matches("button")){ e.preventDefault(); $q('[data-av="ok"]').click(); return true; }
      return false; };
    void cerrar; setTimeout(()=>{ const b=capa.querySelector('.qf-seg [aria-checked="true"]'); if(b)b.focus(); },40);   // no la barra del pincel: un ← la movería
    pintar(); capa.querySelector(".qf").classList.add("qf--ocupado");
    if(E.Banco&&E.Banco.activo&&E.Banco.activo())estado.textContent="Quitando el fondo con IA…";
    prob=await delModelo(original,trabajo,origSrc);
    if(!capa.isConnected)return;                          // se cerró mientras el servidor respondía
    $q('[data-q="motor"]').textContent=prob?"Recortado con IA (ISNet); el pincel lo corrige."
      :"Recortado en este equipo, sin IA; el pincel lo corrige.";
    rehacer();
  }
  function restaurar(o){
    if(!o||!o.sinFondo)return;
    o.src=o.sinFondo.orig; delete o.sinFondo;
    E.Render.all(); E.History.snap("Restaurar el fondo");
    toast("Fondo restaurado ✓");
  }
  return {abrir,restaurar,_segmentar:segmentar,_corte:corte,_calcular:calcular,_conModelo:conModelo,_pixeles:pixeles,_alfa:alfa};
})();
Avz.fondo=Fondo;

Avz.alArrancar=function(){
  if(Avz._arrancado)return; Avz._arrancado=true;
  if(/tpl=|edicion=/.test(location.hash))return;   // acceso directo a una plantilla o a una edición: sin pantalla de inicio
  Inicio.abrir();
};
Avz.inicioAbrir=()=>Inicio.abrir();
Avz.PRESETS=PRESETS;
E.Avz=Avz;
iniciar();
if(E.arrancado)Avz.alArrancar();
})();
