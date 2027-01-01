---
tipo: readme
estado: activo
---
# paginas/ — las páginas del editor de piezas

Las sirve la base común de los editores (Ruray) bajo `/api/piezas/editor/` (`Editor.carpeta` de `awana/api.py`):
primero de aquí y, lo común del estudio (`estudio-tema.css`, `estudio-iconos.js`, `estudio-movil.js`, `estudio-banco.js`), desde Ruray.
Piden todo relativo a su carpeta; no se reescriben para el servidor.

| archivo | qué es |
|---|---|
| `editor.html` | publicaciones de diseño: plantillas de marca, paletas por roles, marcos, exportación a redes, SVG editable e imprenta (manual: `editor-de-piezas.md`, en los docs de Unancha) |
| `editor-avanzado.js`, `editor-avanzado.css` | `E.Avz`: inicio (tamaños, recientes, galería), Elementos, kit de Marca, recorte en el marco, efectos de texto, tira de páginas y sus páginas en cuadrícula, arrastrar del panel al lienzo, el dibujo a mano alzada (panel Dibujo), gráficos (columnas, barras, línea, área, circular y anillo, con varias series) y tablas que se editan celda por celda, «Cambiar tamaño», exportar todas las páginas y el panel Animar (animaciones de la página y de cada elemento, transiciones, vista previa en el lienzo, reproductor a pantalla completa y la exportación a MP4 y GIF) |
| `editor-acciones.js` | `E.Acciones`: un solo registro de acciones (título, atajo, cuándo procede) que usan el menú del clic derecho (o Mayús+F10), la barra superior según lo seleccionado, la barra flotante sobre la selección, el buscador de órdenes (Ctrl+K o «/»: acciones, paneles, plantillas y piezas) y «Buscar y reemplazar» (Ctrl+F) en todas las páginas; también los comentarios (pines sobre la pieza, hilos, resolver; Ctrl+Alt+M) y el historial de versiones (automáticas y con nombre, vista previa, restaurar o abrir como copia) |
| `qr.js`, `empaquetar.js` | codificador QR local y escritores de ZIP, PDF de varias páginas (con páginas CMYK, zona de corte, de sangrado y la condición de impresión), MP4 (H.264 de WebCodecs, con su propia conversión a I420 BT.601), GIF animado (paleta por corte de la mediana, tramado ordenado y solo la diferencia de cada cuadro), JPEG de cuatro tintas y TIFF CMYK; la conversión a CMYK y la vista «así sale en papel» usan las tablas que genera `preprensa.py --tablas`; sin red ni dependencias |
| `imgbank.js` | el banco embebido para el modo sin servidor (lo escribe `embeber-foto.py`) |
| `preprensa.py`, `embeber-foto.py` | herramientas de escritorio (no se sirven): PNG de imprenta → CMYK con perfil ICC, y con `--tablas` regenera el bloque `tablas-cmyk` de `empaquetar.js` desde esos mismos perfiles; añadir una foto al banco embebido. Usan la `lib/` del estudio de Ruray |

## Imprenta: de RGB a CMYK

Exportar → Imprenta sale ya en CMYK desde el navegador: PDF (páginas DeviceCMYK, `TrimBox` y `BleedBox`, condición
FOGRA39 o FOGRA47) o TIFF CMYK de 300 ppp, con el papel couché o el mate, y muestra al lado cómo se verá en ese papel.
La conversión es la de `preprensa.py` (mismo perfil ICC, intención perceptual) muestreada en una rejilla de 17³ que
`empaquetar.js` interpola en tetraedros: frente a littleCMS, el error medio es 0,13 de 255. Con «Texto negro en una
sola tinta», el texto casi neutro (croma Lab de 6 o menos) se imprime solo con K. Si se cambian los perfiles:

```bash
python3 paginas/preprensa.py --tablas                              # reescribe el bloque tablas-cmyk de empaquetar.js
```

Desde el escritorio, un PNG de imprenta también se pasa a CMYK con perfil ICC:

```bash
python3 paginas/preprensa.py <pieza-imprenta.png>                  # papel couché (ISO Coated v2 300 %)
python3 paginas/preprensa.py <pieza-imprenta.png> --papel mate     # papel no estucado (PSO Uncoated)
python3 paginas/preprensa.py <pieza-imprenta.png> --dpi 300 --salida <dir>
```

Escribe `<nombre>-CMYK.tif` y `<nombre>-CMYK.pdf` en la salida de impresos del perfil (o en `--salida`). Requiere
Pillow con littleCMS y los perfiles ICC instalados. Antes de enviar: sangrado de 3 mm y marcas activas, 300 ppp o
más, CMYK con el perfil del papel real, textos a 4 mm o más del corte, y se envía el TIFF o el PDF, no el PNG.

## Arquitectura del editor de piezas

Un solo archivo con módulos en la cabecera del script: `E.State`, `E.History` (instantáneas y autoguardado),
`E.Render`, `E.View`, `E.Input`, `E.Color`, `E.Pal`, `E.Panels`, `E.Props`, `E.Layers`, `E.Tpl`, `E.Export`,
`E.SvgEditable`, `E.SvgImport`, `E.Vivo` (los cambios de otra persona, en vivo: ver
`identidad-visual/editor/servidor/README.md` §Dos personas en la misma pieza), `E.Keys`.
`editor-avanzado.js` añade `E.Avz` sobre ese modelo (paneles por
`E.Panels.registrar`, secciones de Diseño por `E.Avz.propsExtra`, tira por `E.Avz.tiraPaginas`) sin tipos de
objeto nuevos; `editor-acciones.js` añade `E.Acciones` (una acción nueva es una entrada en `ACCIONES`: aparece sola
en el menú, en la barra si se la nombra y en el buscador); un gráfico o una tabla es un grupo de formas y textos con sus datos en `comp` (se rehace entero desde ahí: `rehacerCompuesto`); un trazo a mano alzada es una forma `shape:"trazo"` con sus puntos en 0..1 de la caja (`o.pts`), y los tres pintores dibujan la misma cadena (`trazoD`); voltear es `flipX`/`flipY` del objeto, que los tres pintores
aplican sobre el centro después del giro (CSS `scale`, `ctx.scale`, `matrix` en el SVG); una lista es el mismo texto
con «•» o «1.» y un espacio duro al comienzo de cada renglón (no hay pintor que tocar); los marcos con forma son imágenes con `mask:"path"` y `maskD` (trazado 0..100), que pintan igual el
lienzo, el canvas de exportación y el SVG editable.

Quitar el fondo de una foto tampoco crea un tipo nuevo: la imagen cambia su `src` por un WebP con transparencia y
guarda en `o.sinFondo` la foto original, los trazos del pincel (en 0..1 de la foto) y el suavizado, así que «Retocar»
vuelve a abrir con lo pintado y «Restaurar el fondo» devuelve la original. El recorte es GrabCut en el equipo, sin
modelo ni red: una mezcla de gaussianas por lado y un corte mínimo (Boykov–Kolmogorov) a 400 px, y el borde a tamaño
completo con un filtro guiado; con los mismos trazos da el mismo resultado.

Una animación es un dato de la pieza, no un tipo de objeto: la página lleva `doc.mov` (`anim`, `dur`, `trans`, `dir`,
`vel`) y cada elemento puede llevar `o.mov` (`ent`, `sal`, `dir`, `vel`, `efecto`; `ent:"ninguna"` lo deja quieto aunque
la página anime). Lo que se mueve son unidades (un objeto suelto o un grupo entero), en su orden de lectura, y lo que
cubre la página no se mueve. Cada cuadro se pinta con `E.Export.pintarFotograma`, el mismo `drawObj` del PNG con un
ajuste por objeto (opacidad, desplazamiento, escala, giro, recorte, desenfoque y, en «Escribir», cuántas letras se ven
sin volver a partir los renglones): por eso el último cuadro de una página es idéntico a su PNG y una pieza sin
animación exporta cuadros iguales. La vista previa en el lienzo, el reproductor y los dos formatos usan esa misma
línea de tiempo.

Los comentarios son una lista más del almacén (`identidad_editor_comentarios_v1`, fusionada por id): cada uno sabe su
pieza, su página y su elemento (o su punto), y una respuesta nombra a su `padre`. No entran en la pieza, así que no
salen en el PNG ni en el SVG; los de otra pantalla llegan cada 20 s por `almacen-version` y `almacen-edicion`. Las
versiones, en cambio, no viven en el almacén (el arranque se lo trae entero): van por `api/versiones` y
`api/version` de Ruray, con cada foto como `@img:<sha256>` una sola vez. Restaurar guarda antes «Antes de restaurar»,
renueva la marca de cada página y capa y apunta como borradas las capas que la versión no tiene, para que la fusión
del servidor no traiga de vuelta lo de ahora.

- **Añadir una plantilla**: un objeto `{cat, name, make(){ return B("<paleta>")…done() }}` en `E.Tpl`. «Pronunciamiento institucional · A4» usa el perfil para titular, cargo, despacho y logotipo; la foto queda como marco editable y vacío hasta elegir una imagen oficial. El PDF se exporta con las opciones existentes. Después,
  `generar.py actualizar --aplicar` (adaptadores de Unancha) la lleva también a Inkscape.
- **Añadir una paleta**: una entrada en `FAMILIAS` (variantes `[fondo, acento]`); `PALETAS` conserva los roles
  base con que se construyen las plantillas.
- **Añadir una forma**: una entrada en `FORMAS`.
- **Colores**: solo por el bloque generado `TOKENS_COLOR`; la regresión de `generar.py comprobar` (adaptadores de Unancha)
  falla si un color de token se escribe a mano.

### Las cuentas de la pieza: `PiezaGeo`

El bloque `<script id="pieza-geometria">` de `editor.html` calcula, sin tocar la página, lo que los tres pintores (CSS,
canvas y SVG) dibujan: nadie más hace esas cuentas (`tests/test_pieza_geometria.py`).

- **Degradados**: `fill.stops`, `bg.stops` o `colorG.stops` = `[{off,color}]`, solo con más de dos colores; `c1` y `c2`
  son siempre el primero y el último. Se escriben con `conParadas` y se leen con `paradas`.
- **Foto**: `fit` (`cubrir`, `contener`, `estirar`) y `ancla` (nueve puntos). Lo de omisión no se guarda.
- **Viñeta**: `filters.vineta = {i, r, cx, cy, color}`.
- **Letra al ancho**: `ajuste = {on, min, max}`; `size` guarda el cuerpo ya calculado. Quien cambie el cuerpo a mano
  pasa por `E.Texto.aMano`, que lo apaga.
- **Edición en `.json`**: `{tipo:"identidad-edicion", version:1, fecha, edicion}`; `edicionesDe` lee y sanea lo que entra.

## Límite honesto

- La interfaz no tiene pruebas automáticas: los botones y paneles se comprueban abriendo el editor. Sí hay una
  regresión automática del modelo y de la exportación: `generar.py comprobar` (adaptadores de Unancha) abre
  `editor.html` sin interfaz en Chrome, exporta el SVG editable, lo pasa por Inkscape, lo importa de vuelta y
  compara (sale con 1 si algo falla), y comprueba que ningún color de token esté escrito a mano.
- Fuera de Chrome o Chromium la exportación de video puede fallar.
- Las plantillas nativas llevan marcadores (`{{titular}}`, `{{region}}`, `{{sede}}`…) que se llenan con
  `marca.textos` de `/api/design` (el perfil); sin perfil quedan textos neutros.
