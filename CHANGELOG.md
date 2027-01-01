---
tipo: changelog
estado: activo
---
# CHANGELOG — awana

## [Unreleased]

### 2027-01-01 · Las pruebas de «Mis ediciones», otra vez en verde

- Desde el 2026-12-19 (`4ff6854`) el arranque del editor lee el almacén con `Response`, que el arnés de Node no ofrecía:
  el editor de la prueba arrancaba «sin servidor» y no guardaba nada (8 fallos y 18 errores). El editor estaba bien.
- `tests/js/editor_en_node.cjs` ya lo ofrece, y avisa si el editor arranca sin servidor cuando el servidor responde.

### 2027-01-01 · Cinco cosas que obligaban a salir a Inkscape

- **Letra al ancho de su caja**: el cuerpo se ajusta solo para que el renglón más largo llene el ancho, también
  mientras se escribe. Cambiar el tamaño a mano lo apaga.
- **Degradados de varios colores** en rellenos, fondos y letra: una barra con asas que se arrastran, se añaden con un
  toque y se quitan. El primer y el último color siguen siendo `c1` y `c2`, así que lo guardado se abre igual.
- **Encaje de la foto**: cubrir el marco, mostrarla entera o estirarla, con nueve puntos de anclaje.
- **Viñeta** sobre la foto, con intensidad, alcance, color y centro.
- **Una edición en un archivo `.json`**: descargarla e importarla desde «Mis ediciones». Lo importado entra como una
  edición nueva; un archivo que no es una edición no entra.
- Las cuentas de todo esto viven en un solo sitio (`PiezaGeo`, dentro de `editor.html`) y de ahí las toman la pantalla,
  la exportación y el SVG. Vienen del editor anterior (`identidad-visual`, commit `cd82df6`), adaptadas al de hoy.
- De paso: el SVG para navegador salía en blanco o sin fotos, y ya sale completo; y los fondos en degradado a 160° o
  165° salían en ese SVG con otra inclinación que en el PNG.
- Comprobado sobre 186 páginas (43 plantillas y 143 de ediciones reales, en copia) y 87 casos de lo nuevo, con 15 de
  ellos también por Inkscape: lo de antes
  se pinta igual salvo esos fondos, y lienzo, PNG y SVG coinciden. Mirado en escritorio y en celular. Sin reinicio.
- Queda igual que antes: un texto centrado de varios renglones se ve algo corrido si el SVG editable se abre en un
  navegador; en Inkscape, su destino, sale bien.

### 2026-12-21 · El almacén de las piezas pesa la mitad: cada foto, una sola vez

- Repartidas las piezas en un archivo cada una (más abajo), guardar ya costaba milisegundos, pero el peso seguía ahí:
  de los **87,8 MB del almacén, 86,8 (el 98,8 %) eran las fotos** que cada pieza lleva dentro. Y muchas eran la misma
  foto repetida: 126 distintas en 220 apariciones, 94 de ellas copias. La pieza más pesada ocupaba 28,7 MB, con 73
  fotos de las que solo 40 eran distintas.
- Había además una segunda copia de cada foto: el historial de versiones ya guardaba las suyas aparte, y sus 45 fotos
  (21,7 MB) estaban **todas** también dentro de alguna pieza. Cada foto del despacho estaba en disco dos veces como
  mínimo.
- Desde hoy cada foto vive **una sola vez**, en un depósito que comparten las piezas y el historial, y la pieza solo
  anota cuál le toca. Sobre una copia del almacén real: **109,8 MB → 52,5 MB, 57,3 MB menos (el 52 %)**. Con el disco
  al 85 % eso importa por sí solo.
- **Y todo va más rápido, nada más lento.** El archivo de la pieza más pesada pasa de 28,7 MB a 177 kB; abrirla, de
  76 a 10 ms; la lista entera, de 1,5 s a 0,2 s. Guardar esa pieza, de 140 a 41 ms.
- **No cambia nada de lo que se ve.** El editor no se tocó: manda y recibe las fotos igual que siempre, y el cambio es
  solo cómo el servidor las acomoda en el disco. Se comprobó sobre los datos de verdad que las 91 piezas vuelven
  idénticas foto por foto, que guardar toca solo su pieza, que dos pestañas sobre la pieza de 18 páginas y 300 capas se
  siguen fusionando sin perder ninguna de sus 73 fotos, y que las seis piezas con historial siguen encontrando las
  suyas. La vuelta atrás se probó entera: deja el almacén exactamente como estaba.
- Lo que no arregla: abrir el editor sigue bajando las fotos igual que antes, porque viajan como hasta ahora. Eso es
  otro cambio, y toca el editor.
- **Hecho de verdad el 2026-12-22**, sobre el almacén del despacho y con respaldo en el SSD por si acaso: las 91 piezas
  bajaron de **87,9 MB a 1,3 MB** y el almacén entero de **105 MB a 54 MB**. Se comprobó después, una por una, que las 91
  vuelven idénticas con todas sus fotos, que las seis con historial encuentran las suyas y que la pieza más pesada se
  entrega completa, con sus 73 fotos, en un tercio de segundo. No hubo que reiniciar nada y nadie tuvo que esperar.

### 2026-12-21 · La pieza abierta ya no se duplica al crear otra

- Crear una pieza con otra abierta podía reguardar la abierta con sus capas DUPLICADAS: las originales con sus ids y
  una copia de cada una con ids nuevos. Se vio en una pieza de 11 capas, que quedó con 22.
- La causa: `nueva()` no anotaba la base de capas, la foto de lo que la pestaña conocía al abrir, cosa que sí hacen
  `abrir()` y las otras cuatro funciones que cambian la pieza actual. Sin esa base `reglaFusion()` deja de mandarla,
  y entonces `E.Vivo.aplicar` da por nueva TODA capa local y la añade a las que llegan, en vez de descartarla.
- Corregido con una línea, probada antes en una copia del editor servida aparte: ahora la base también viaja tras
  crear una pieza, y la que estaba abierta conserva sus capas y sus ids. El camino del selector de formatos, que es
  por donde apareció, quedó comprobado de punta a punta.

### 2026-12-21 · Compartir una pieza en una red

- «Exportar» tiene «Compartir»: abre la hoja de redes de Ruray y la pieza (todas sus páginas) queda en la Mediateca con la
  etiqueta de la elegida. «Guardar en la Mediateca» ya no pone etiquetas por su cuenta.

### 2026-12-21 · Guardar una pieza deja de costar el almacén entero

- Cada vez que el editor guardaba, el servidor reescribía de punta a punta el archivo donde viven TODAS las piezas. El
  2026-11-30 se midió: 64,3 MB, 110 piezas, y el 98,7 % de ese peso eran las fotos que cada pieza lleva dentro. La
  pieza mediana pesa 8 kB, así que acomodar un texto costaba escribir 64 MB y esperar entre 3 y 23 s. Pasaba seis
  veces por minuto.
- Desde hoy cada pieza vive en su propio archivo, con un índice aparte. Guardar una escribe esa pieza y el índice:
  sobre el almacén de hoy (87,8 MB en 91 piezas) se midió **16 ms donde antes eran 18,8 s**, y se comprobó que las
  otras 90 piezas quedan intactas byte a byte.
- **No cambia nada de lo que se ve ni de cómo se trabaja.** Dos pestañas sobre la misma pieza se siguen fusionando por
  capas igual que antes: se probó sobre una pieza de 18 páginas y 16 capas, y lo que agrega una no se pierde cuando
  guarda la otra. El editor no se tocó.
- El archivo de antes se queda donde estaba, por si hubiera que volver.

### 2026-12-19 · Una sola casa arriba en el celular

- La barra de arriba del estudio en el celular ya no trae su propio «Inicio» (Edison: «hay cierta confusión»): justo
  encima está la casa de Qillqa. Crear o abrir otra pieza pasa a la primera fila de «⋯».

### 2026-12-19 · El estudio abre en segundos: las piezas quedan en el equipo

- Antes de dibujar nada, el editor bajaba entera la lista de piezas del equipo (84 MB: 91 piezas, tres de 14 a 27 MB
  por las fotos que llevan dentro). En el celular eran más de cinco minutos con el lienzo en negro y sin aviso.
- Ahora cada equipo guarda una copia de las piezas (IndexedDB) y al abrir pide al servidor solo el índice (unos kB) y
  las piezas que cambiaron desde la última vez; con eso arma la misma lista que mandaría el servidor, en su orden. La
  copia nunca gana al servidor: lo que no casa con su índice se trae.
- Mientras llegan, un aviso dice qué se está trayendo y cuánto va («Trayendo las piezas que cambiaron · 2 de 3»).
- La primera vez en cada equipo se traen todas, una vez. Hasta que se reinicie la API con ruray al día, el servidor
  manda la lista entera como antes y el editor aprovecha para llenar la copia.

### 2026-12-19 · Quitar el fondo con IA

- **Quitar el fondo** usa ahora el modelo de IA del servidor (ISNet, por la ruta `api/quitar-fondo` de Ruray): recorta
  bien fotos con fondo cargado, el pelo y los objetos que la persona sostiene, en unos 3 a 5 s. El pincel sigue
  corrigiendo: un trazo se lleva hasta su borde lo que toca y, lejos de lo pintado, el recorte del modelo no cambia.
  Retocar es inmediato (la máscara queda en memoria y en la caché del servidor). Sin servidor o sin el modelo, recorta
  en el equipo como antes; una nota del diálogo dice cuál de los dos recortó.

### 2026-12-18 · El estudio en el celular y la tableta, a la manera de Canva

Hecho mirando la app de Canva pantalla por pantalla en un celular Android:

- **Celular** (hasta 760 px): barra de arriba con Inicio, deshacer, rehacer, el nombre de la pieza (abre Archivo) y
  Descargar; la página de borde a borde, con la píldora «Página 1 de n» encima de la barra. Abajo, una tira de
  herramientas que cambia con lo elegido: sin nada, los paneles (Plantillas, Elementos, Texto, Fotos, Marca…); con un
  texto, Editar, Fuente, Tamaño, Color, Formato y Efectos; con una foto, Reemplazar, Recortar, Ajustes, Revelar y Quitar fondo; con
  una forma, Color y Borde; y siempre Animar, Voltear, Transparencia, Posición, Capas y Todo. «Listo» suelta la
  selección.
- **Hojas que suben desde abajo** para cada herramienta, con asa para agrandarlas, achicarlas o cerrarlas; el lienzo se
  encoge encima para que se vea el cambio. Fuente (cada nombre escrito en su letra), tamaño, interlineado y espaciado
  con deslizadores, colores de la pieza, de la marca y recientes, transparencia, grosor, voltear y posición. Efectos
  muestra solo sombra, contorno, relieve, filo y los efectos rápidos. Archivo, Páginas, el menú «…» y los diálogos
  también salen desde abajo, y el Inicio ocupa la pantalla entera.
- **Gestos**: un dedo en el vacío mueve la página, dos dedos acercan y mueven, dos toques encuadran la página entera.
  Los tiradores de la selección son más grandes para el dedo.
- **Tableta** (pantalla táctil de 761 a 1366 px): los paneles flotan sobre el lienzo y entran de lado (el riel abre el
  izquierdo; «Diseño», el derecho); la cabecera guarda solo lo que se toca, para que Guardar y Exportar quepan.
- En la PC no cambia nada. `?vista=celular`, `?vista=tableta` o `?vista=pc` fuerzan una u otra disposición.

### 2026-12-18 · Quitar el fondo de una foto e imprenta en CMYK

Séptima tanda frente a Canva (de siete):

- **Quitar el fondo** (barra de arriba con la foto elegida, panel Imagen, buscador o clic derecho): se calcula en el
  equipo, sin servicios externos, en uno o dos segundos. Si algo sobra o falta, se pinta encima con «Conservar» o
  «Quitar» y el recorte se rehace; hay pincel de tamaño variable, borde suavizable, «Ver la foto original» y Ctrl+Z
  para el último trazo. «Retocar el fondo» reabre con lo pintado y «Restaurar el fondo» devuelve la foto tal cual.
  La foto recortada sale igual en el PNG, el PDF y el SVG editable.
- **Imprenta en CMYK** desde el navegador: PDF listo para la imprenta (zona de corte y de sangrado marcadas,
  condición FOGRA39 o FOGRA47) o TIFF CMYK de 300 ppp, para papel couché o mate, con el mismo perfil de
  `preprensa.py`. Al lado, «así sale en papel» y cuánto de la pieza cambia de color en tinta.
- **Texto negro en una sola tinta**: el texto negro o gris (también el negro cálido de la marca) se imprime solo con
  K, nítido aunque las planchas no calcen. Las marcas de corte salen en las cuatro tintas.
- Corregido: con un elemento elegido, la exportación a imprenta tomaba el ancho del elemento (por ejemplo 800) como
  milímetros; ahora usa siempre el de la ventana.

### 2026-12-18 · Animaciones, transiciones y exportación a MP4 y GIF

Sexta tanda frente a Canva (de siete):

- **Animar** (barra de arriba, riel, buscador o Ctrl+Alt+P para reproducir): la página entera entra con una de once
  animaciones (aparecer, subir, desplazar, saltar, barrido, respirar, caer, girar, rebotar, enfocar, escribir), con
  dirección, velocidad y duración; cada elemento entra en su orden de lectura, uno tras otro, y lo que cubre la página
  queda quieto. Cada muestra del mosaico se mueve al pasar el ratón.
- **Por elemento**: con algo elegido, el panel pasa solo a «Elemento», con su animación al entrar y al salir y un
  efecto mientras se ve (latir, flotar, oscilar). «Escribir» va letra a letra sin mover los renglones.
- **Transiciones entre páginas** (disolver, deslizar, empujar, barrido, círculo) y «Lo mismo en todas las páginas».
  La tira de páginas muestra la duración de cada una y tiene su botón para reproducir.
- **Vista previa en el lienzo** al elegir, y un **reproductor** a pantalla completa con pausa, barra para buscar y
  teclado (Espacio, flechas, Esc). En el teléfono el cajón se cierra para que se vea.
- **Exportar a MP4 y GIF**: el MP4 sale en el equipo con H.264 (1080 × 1920 en unos 9 s para 10 s de pieza, con los
  colores de la marca exactos); el GIF, a 720 px y 15 cuadros por segundo, solo guarda lo que cambia entre cuadros.
  Sin WebCodecs se graba en tiempo real. El último cuadro de cada página es idéntico a su PNG.

### 2026-12-18 · Comentarios sobre la pieza e historial de versiones

Quinta tanda frente a Canva (de siete):

- **Comentarios**, como en Canva: con algo elegido, «Comentar» en la barra flotante, la barra de arriba o el menú del
  clic derecho (Ctrl+Alt+M); sin nada, «Comentar aquí» deja el comentario en el punto del clic. Cada hilo es un pin
  con las iniciales de quien lo abrió, pegado a su elemento (lo sigue al moverlo y con el zoom). En la tarjeta se
  responde (Ctrl+Intro), se resuelve y se reabre, y cada quien borra lo suyo; el nombre se pide una vez. El panel
  «Comentarios» del riel los reúne por página, abiertos o resueltos, con su número en la insignia. Los de otra
  pantalla llegan solos. No entran en lo exportado.
- **Historial de versiones**: la pieza se guarda sola al abrirla, cada diez minutos con cambios y al dejar la pestaña;
  una igual a la anterior no se repite. «Guardar una versión con nombre» la marca para que no se retire. La ventana
  del historial muestra cada versión por día, con su vista previa y sus páginas; se le pone o cambia el nombre, se
  abre como copia (otra pieza, la original intacta) o se restaura (antes se guarda «Antes de restaurar», así que
  restaurar también se deshace). Se abre desde la pestaña Historial, el buscador o «Más».
- Las versiones necesitan las rutas nuevas de Ruray: hasta el reinicio de la API la ventana lo dice y los
  comentarios ya funcionan.

### 2026-12-18 · Gráficos de línea y de área, varias series y tablas que se editan celda por celda

Cuarta tanda frente a Canva (de siete):

- **Gráficos de línea y de área** (Elementos › Datos, o el tipo en el diálogo): guías con una escala redonda a la
  izquierda, un punto por dato y, con una sola serie, su valor encima; el área es translúcida bajo su línea. La línea
  es un trazo recto (el de la tanda 3), así que lienzo, PNG y SVG la dibujan igual.
- **Varias series** en columnas (agrupadas), línea y área, con su leyenda: en «Datos», una columna por serie y sus
  nombres en la primera fila; se puede pegar de una hoja de cálculo. Barras, circular y anillo usan la primera.
- **La barra de arriba con un gráfico elegido**: cambiar el tipo (columnas, barras, línea, área, circular, anillo) sin
  perder los datos, mostrar u ocultar los valores y abrir los datos.
- **Tablas celda por celda**, como en Canva: doble clic en una celda (o Intro con la tabla elegida) y se escribe en
  ella, con su letra y su fondo. Tab y Mayús+Tab pasan de celda (al final, una fila nueva), Intro baja, las flechas
  se mueven entre celdas, un clic en otra celda la abre y un clic fuera, Esc o «Listo» terminan. Pegar un bloque de
  una hoja de cálculo llena las celdas desde la actual y agranda la tabla. Una barra sobre la tabla añade o quita la
  fila o la columna de la celda; la barra de arriba añade filas y columnas, y alterna encabezado y filas alternas.
  Todo lo escrito mientras está abierta es un solo paso del historial.
- Comprobado: las formas de los gráficos nuevos dan cero diferencias grandes entre el PNG y el SVG. Los números de la
  escala van en Inter 600, el peso que el gráfico ya cargaba.

### 2026-12-18 · Barra superior según lo seleccionado y dibujo a mano alzada

Tercera tanda frente a Canva (de siete):

- **Barra superior según lo seleccionado**, fija sobre las reglas como la de Canva. Con un texto: fuente, tamaño (−, el
  número, +), color, negrita, cursiva, subrayado, alineación, lista y mayúsculas, y «Efectos» lleva a la sombra y el
  contorno del panel Diseño. Con el texto abierto, negrita, cursiva, subrayado y color van solo a lo marcado, y la
  fuente, el tamaño y la alineación cambian el cuadro sin cerrar el texto ni perder lo marcado. Con una forma: relleno,
  borde y grosor; con un ícono, su color; con una foto, recortar y reemplazar; con varios, agrupar o desagrupar; con
  algo bloqueado, desbloquear. Siempre que procede: voltear, transparencia y posición (orden y alinear a la página).
  Sin nada elegido, el fondo de la página y todas las páginas. Cada cambio es un paso del historial.
- **Dibujo a mano alzada** (panel Dibujo del riel, o Ctrl+K «dibujar»): bolígrafo, marcador, resaltador (translúcido,
  en multiplicar) y borrador, con los colores de la paleta de la pieza, otro color y el grosor. Se dibuja con el ratón,
  el lápiz o el dedo; Espacio sigue desplazando el lienzo. Cada trazo es un elemento (forma `trazo`): se selecciona, se
  mueve, se recolorea, se voltea o se borra como cualquier otro, y el borrador quita los trazos que toca, enteros. El
  trazo se suaviza con curvas y el grosor no se deforma al estirar la caja. Lienzo, PNG y SVG editable pintan la misma
  curva: comparados píxel a píxel no hay ninguna diferencia mayor que el suavizado del borde (20 píxeles de 518 400,
  todos con menos de 64 niveles de diferencia), también volteado y girado.

### 2026-12-18 · Voltear, listas, arrastrar del panel al lienzo y todas las páginas en cuadrícula

Segunda tanda frente a Canva (de siete):

- **Voltear** en horizontal y en vertical (Mayús+H, Mayús+V, clic derecho o el panel Diseño): una foto, forma o
  ícono se espeja sobre su centro; varios elementos se espejan en conjunto. Un texto suelto no se voltea (se leería
  al revés). Lienzo, PNG y SVG editable dan lo mismo: comparados píxel a píxel, cero diferencias.
- **Listas** con viñetas o numeradas (Ctrl+Mayús+8, Ctrl+Mayús+7, la barra de formato al escribir o el clic
  derecho). Conservan la negrita y el color de cada tramo. Al escribir, Intro abre el siguiente elemento con su marca y
  renumera; Intro en un elemento vacío termina la lista.
- **Arrastrar del panel al lienzo**: formas, íconos, textos y elementos caen donde se sueltan; un clic los sigue
  poniendo en el centro. Deshacer los quita de una vez.
- **Todas las páginas en cuadrícula** (botón junto a la tira de páginas, clic derecho o Ctrl+K): abrir una,
  arrastrarla para reordenar, nombrarla, duplicarla, eliminarla o añadir otra.
- Corregido: seleccionar un texto con una parte en negrita o en otro color rompía el panel de propiedades (los
  controles de «Titular con cuerpo» no existen en esos textos y se intentaban enganchar igual).

### 2026-12-18 · Clic derecho, barra sobre la selección, buscador de órdenes y reemplazar en todas las páginas

Edison: «quiero que nuestro estudio de Qillqa tenga las capacidades [...] a nivel de Canva, incluso superarlo». Al
recorrer Canva con el estudio al lado, lo que más faltaba no era una herramienta sino la manera de trabajar sobre lo
seleccionado: casi todo estaba en el panel de la derecha y había que ir a buscarlo. Ahora, como en Canva:

- **Clic derecho** sobre el lienzo (o Mayús+F10): copiar, cortar, pegar, duplicar, eliminar, copiar y pegar estilo,
  el orden de las capas, alinear a la página (izquierda, centro, derecha, arriba, medio, abajo), llenar la página,
  agrupar, bloquear, ocultar y, en una foto, recortar, reemplazar y revelar en Medios. Cada línea muestra su atajo.
  Con algo elegido salen solo sus acciones; sin nada, las de la página.
- **Barra flotante** sobre lo seleccionado: duplicar, bloquear, eliminar y «Más». Se aparta mientras se arrastra o
  se gira, y en el celular sus botones son de 44 px.
- **Buscador de órdenes** (Ctrl+K o «/»): cualquier acción, panel, plantilla o pieza por su nombre, sin importar
  las tildes. Lo que todavía no procede también aparece, apagado y con el motivo («Primero selecciona un elemento»).
- **Buscar y reemplazar** (Ctrl+F): en todas las páginas de la pieza a la vez, con mayúsculas exactas y palabra
  completa. Lo reemplazado conserva el formato del tramo (un HOSPITAL amarillo queda amarillo) y cada página entra
  a su historial; lo bloqueado no se toca.

Todo sale de un solo registro (`E.Acciones`, `paginas/editor-acciones.js`): una acción nueva es una entrada y
aparece sola en el menú y en el buscador. No toca el pintado, así que lienzo, PNG y SVG editable siguen siendo uno.
Medido con 24 capas: repintar el lienzo sigue en unos 2,5 ms y el recuadro de selección en 0,13 ms.

### 2026-12-18 · Mirar una pieza no la sube en Recientes ni la abre sola en otra pantalla

Edison, en Recientes de Prensa: «esa pieza siempre se ve adelante y además siempre se abre sola, a veces otra».
«Fiscalización en territorio» encabezaba Recientes sin que nadie la tocara, y el estudio la abría solo. Había dos causas:

- Al ocultar o cerrar la pestaña, el editor guardaba la pieza abierta aunque no hubiera cambiado nada, y guardar le
  pone la fecha de ahora. Bastaba cambiar de pestaña para que subiera a lo primero. Ahora al salir solo se guarda lo
  que de verdad quedó pendiente (o un texto a medio escribir).
- La pieza en que se trabajaba se anotaba en el almacén del equipo, así que todas las pantallas abrían la última que
  tocó cualquiera. Ahora es de cada navegador.

### 2026-12-16 · Marcos con busto, y los marcos de antes recuperan sus piezas

Edison, al rediseñar el marco de las fotos de actividades: «esos marcos ya quedan como alternativas [...] para yo
elegir cuando yo quiera». En «Marcos de foto/video» hay un grupo nuevo, «Con busto», con los tres estilos aprobados
(los mismos de `identidad-visual/plantillas/marco_foto_video/estilos_busto.py`), como capas editables:

- **Ejecutivo**: una banda blanca con filete vino, el busto a la izquierda y el lema en negro.
- **Veladura vino**: sin banda; un velo vino sube sobre la foto y el busto va a la derecha.
- **Diagonal vino**: un bloque vino en diagonal con filete blanco, el busto a la izquierda y el lema en blanco.
- **Veladura vino · blanco** y **Diagonal vino · blanco**: las mismas, con el nombre todo en blanco (Edison: «de letras
  puro blanco también»).
- Y también **· rosa** (rosa vino claro, puka 200) y **· arena** (neutral 200): Veladura y Diagonal quedan en cuatro
  versiones del nombre de pila, amarillo, rosa, arena y blanco (Edison: «tomo esas alternativas para tener una
  colección de marcos»).

Los tres comparten la firma: el nombre de pila y el apellido en dos colores (Anton) y el cargo espaciado (Inter).
El vino y el q'illu son fijos, no siguen la paleta. El busto y el lema se toman de la Marca de la Mediateca: el
retrato que dice «busto» y el logo «sello consigna».

Al probarlo apareció que, desde que el banco es la Mediateca, todos los marcos pedían sus piezas por rutas del banco
de antes (`banco/_recursos/…`, `logo/isotipo/…`), que daban 404. El 404 entraba a la pieza como imagen rota, así que
el lema, el logo del Congreso, el obelisco y el busto no aparecían. Ahora `aData` acepta solo imágenes, y si la ruta
no trae una, busca en la Marca el activo cuyo título termina con el nombre del archivo. Verificado en producción con
los ocho tipos de pieza: los nueve activos resuelven.

### 2026-12-16 · Abrir una pieza no la sella ni la vuelve a guardar

Medido en producción al probar el deshacer: abrir el flyer del magisterio marcó sus 31 capas con la hora de ese
momento y lo volvió a guardar sin que nadie lo tocara. El primer paso del historial (pila vacía, o el anterior de
otra pieza o página) marcaba todo, y abrir autoguardaba; una pestaña que abría la pieza mientras otra tenía un cambio
en camino lo pisaba con su copia vieja. Ahora solo se marca lo que cambió en la misma página desde el paso anterior,
lo que llega de otra pestaña conserva la marca de quien lo hizo, y abrir no guarda «Mis ediciones» (sí la pieza
abierta, que es otro archivo). Consecuencia: abrir ya no sube la pieza en «Recientes»; la sube editarla. Prueba:
`tests/test_ediciones_abrir.py`.

### 2026-12-16 · Lo deshecho se queda deshecho

Edison, en el flyer del magisterio: cambió la consigna por su versión en blanco y negro, Ctrl+Z, y «al rato regresa la
edición»; pasaba con letras, colores y movimientos. Medido en un ensayo con el servidor del estudio: deshacer reponía
la capa con la marca `mod` de antes y no guardaba; el siguiente guardado (de cualquier otro cambio) llegaba al
servidor, que en la fusión por capa se queda con la marca más reciente, la de lo deshecho, y la «fusión del guardado»
lo pintaba de vuelta. Ahora deshacer y rehacer marcan con la hora de ahora la capa que cambia (la foto se compara
entera, no solo su largo), dejan lápida a la que desaparece y guardan; dos Ctrl+Z seguidos conservan la marca del
primero. Además, deshacer ya no cruza a otra pieza ni a otra página (antes volcaba sus capas en la abierta). Prueba:
`tests/test_ediciones_deshacer.py` (texto, color, mover, foto, añadir, eliminar, pestaña vieja).

### 2026-12-16 · En una pieza unida, lo más reciente primero

Edison: «cuando están agrupadas o cuando agrupe manualmente, primero debe estar el más reciente». Las páginas de una
pieza van de la edición que se trabajó al último a la más antigua, al unir solo por tema y con «Unir aquí». Cada página
guarda al unirse esa fecha (`reciente`), que no cambia al editar. El id no sirve: un guion crea una tanda en el mismo
milisegundo. Quien mueve una página a mano manda: la pieza queda en `orden: "manual"` y lo que se le une después entra
primero. Una pieza cargada por guion no se reordena hasta que el servidor guardó los ids de sus páginas; con una sin id,
Ruray las emparejaba por posición y mezclaba capas. Las piezas unidas antes de hoy reciben su fecha con
`fijarReciente`, desde el respaldo de antes de unir. Prueba: `tests/test_ediciones_un_tema.py`.

### 2026-12-16 · La marca a un toque, lo arrastrado de la Mediateca y «Noticias»

Edison: «a la marca me es difícil acceder» y «jalar imágenes desde la Mediateca». Los accesos del banco van en orden
(Mediateca, Logotipos, Retratos, Recursos, Marcos, Color) y un logotipo se ve entero, sobre damero. Una foto arrastrada
desde la Mediateca en la vista dividida entra donde se suelta (imagen, fondo o reemplazo), sin subir nada. El registro
de piezas de prensa se llama ahora «Noticias» («Nueva noticia»): «Piezas» son las del estudio. `?nueva=1` abre el
editor en su Inicio.

### 2026-12-16 · Las alternativas de Quispillaccta y la Batalla ya no salen oscuras

Edison, tras la unión por tema: «se modificaron algunas piezas… cambiaron de color». No fue la unión: un guion cargó
el 29/11 las diez alternativas de Quispillaccta y el 09/12 dos de la Batalla de Ayacucho con el relleno en `c`
(`{type:"solid", c:…}`), y todo pintor del editor lee `c1`, así que el panel crema salía negro. No se notaba porque
Recientes mostraba las miniaturas que hizo el propio guion; al unirlas, la miniatura de la pieza la pinta el editor.
Ahora `cargarPag` corrige el relleno al entrar al lienzo y `sanearColores` lo corrige en «Mis ediciones» al arrancar y
cuando llega algo del servidor: marca la pieza, la guarda (solo esa) y rehace su miniatura. El borde (`stroke.c`) no se
toca. Prueba: `tests/test_ediciones_colores.py`.

### 2026-12-16 · «Mis ediciones» se guarda por edición, y un guardado que no entra dice por qué

- El almacén de «Mis ediciones» del despacho llegó a 113 MB el 2026-12-10 (cada pieza lleva sus fotos incrustadas, de 1 a 3,7 MB; hoy, tras retirar lo
  descartado, pesa 82,6 MB, a 1,3 MB del tope) y el servidor rechazó 186 guardados seguidos con 413: el editor mandaba la lista ENTERA en cada guardado
  (`E.Store._enviar`) y el servidor admite 80 MB por envío. La copia del navegador no cubre ese tamaño, así que lo
  acomodado a mano vivía solo en la pestaña y se perdió al recargar. El aviso decía «revisa que el servidor siga
  encendido», y el servidor estaba encendido.
- Ahora la lista viaja **por edición** (`PARCIAL` en `E.Store`): cada guardado manda solo las ediciones cuya marca
  (`mod` o `fecha`) cambió desde lo que el servidor confirmó, en lotes de hasta 8 MB y de uno en uno, y recibe solo lo
  que esta pestaña no tiene (lo que la fusión por capa le añadió, lo que agregó o borró otra pestaña). Abrir, mover,
  duplicar o renombrar mandan una edición; borrar, ninguna (viaja la lápida); sin cambios no viaja nada. El tope mide
  una pieza, no el almacén: nadie se queda sin guardar por el peso de las ajenas. La fusión por id y por capa, las
  lápidas y las dos pestañas siguen igual (`tests/js/dos_pestanas.cjs`).
- Vale desde que se publica la página, también contra un servidor que aún no entiende `parcial` (Ruray sin
  reiniciar): manda igual solo lo cambiado y lee la lista unida que ese servidor devuelve.
- El aviso rojo dice el motivo: una pieza que sola pasa el tope se nombra («… pesa 85,2 MB y pasa el tope de 80 MB
  del servidor por guardado»), la sesión vencida, el error del servidor y el servidor que no responde se dicen
  distinto. Un fallo pasajero se reintenta solo (20 s, 40 s… hasta 2 min) y, cuando el guardado entra, el aviso se
  retira. Una pieza que no cabe no detiene a las demás.
- De paso: tras un guardado propio la pestaña ya no vuelve a descargar la edición que acaba de guardar (`E.Vivo`
  no sabía que era suya), y una clave que cambió mientras viajaba ya no se da por confirmada antes de tiempo.
- Pruebas: `tests/test_ediciones_guardado_por_edicion.py` (el almacén pasa el tope, de 1 MB en la prueba, y cada
  edición igual se guarda; dos personas en la misma pieza; la pieza que sola no cabe; el servidor caído; el servidor
  de antes). Usan el arnés común `tests/js/editor_en_node.cjs`, que ahora también tuerce la red (servidor caído o de antes) y lee el aviso rojo.
- Medido el 2026-12-16 con una copia del almacén del despacho (77 ediciones, 82,6 MB) y el tope en 40 MB: renombrar la
  Batalla de Ayacucho manda esa pieza (18 MB, 9 páginas) y recibe 6 kB; las otras 76 quedan idénticas byte a byte;
  sin cambios no viaja nada. Tras «un tema, una pieza» las más pesadas son Huanta (27,4 MB, 18 páginas), la Batalla y
  Quispillaccta (17,8 MB): cada guardado de esas pesa eso, un tercio de lo de antes y lejos del tope.
- Queda propuesto, sin hacer: sacar las fotos incrustadas a archivos por huella. Medido el 2026-12-10 sobre el
  almacén del despacho: de 74,4 MB, 73,5 son fotos (99 %) y sin repetir serían 43,8; la lista sin fotos pesa 0,9 MB.

### 2026-12-15 · El banco del Estudio es la Mediateca

El panel Imagen y «Elegir una foto» muestran lo que la Mediateca muestra en «Todas», por día, con su búsqueda (título,
pie, lugar, etiqueta, álbum) y pintado por partes (`estudio-banco.js` de Ruray); el modo lote selecciona un día entero.
Cada celda pinta la miniatura: antes pedía la foto entera, y cada una se copiaba completa al banco.

### 2026-12-15 · Un tema, una pieza: las alternativas son páginas, no piezas sueltas

Edison, mirando Recientes de Prensa: «que las piezas del mismo tema sean una sola pieza pero con diferentes páginas…
eso debe ser una regla». Había nueve ediciones sueltas de la Batalla de Ayacucho, diez de Quispillaccta, dieciocho de
Huanta y nueve carruseles del pronunciamiento del 20-11. Ahora el editor las une solo:

- El **tema** de una edición es su campo `tema` o, si no lo tiene, lo que dice su nombre con la forma de siempre,
  «Tipo · tema · variante… · fecha» (las dos primeras partes). Las ediciones vivas del mismo tema se unen en la más
  antigua, y cada una pasa a ser una **página** con la variante como nombre («alternativa W · paso de vencedores»; sin
  variante, su fecha). Las copias de una plantilla, que se llaman como ella («El Dato · 1,000 · 13/11/2026»), no se
  juntan; las archivadas tampoco.
- Se aplica al abrir el editor, al renombrar y cuando llega del servidor una edición nueva (un guion de carga o una
  pestaña vieja): no depende de acordarse. Un enlace viejo de Recientes (`#edicion=<id>`) abre la pieza en su página.
- Control a mano: **Separar** (tijera en la tira de páginas) saca la página a su propia pieza, que ya no se vuelve a
  unir; **Unir aquí** en «Mis ediciones» mete otra edición en la abierta; doble clic en una miniatura nombra la página.
  La tira dice debajo del nombre de la pieza en qué página estás («5/9 · alternativa E · relieve sobre el pueblo»).
- **Las páginas tienen `id`** y su `mod`: el servidor de Ruray las empareja por id (antes, por posición, una pestaña que
  guardaba mientras otra separaba una página cruzaba las capas de una con otra). Lo que se une va siempre al final y
  todo es determinista, así que dos pestañas que unen a la vez escriben lo mismo; una pestaña vieja que sigue editando
  una edición ya unida la resucita, y la próxima unión reemplaza sus páginas en vez de repetirlas.
- «Duplicar» una edición entera da otra pieza a propósito (nace sin tema); para una variante, «Duplicar página».
- Las acciones de las tarjetas de «Mis ediciones» bajan de fila en vez de cortarse.

Pruebas: `tests/test_ediciones_un_tema.py` corre el `E.Store` y el `E.Ediciones` reales en Node contra el servidor del
estudio (unión, nombres, capas que chocan, pestaña vieja, separar, dos pestañas a la vez, una edición que llega
después); el arnés común de esas pruebas pasó a `tests/js/editor_en_node.cjs`.

### 2026-12-09 · Buscar una pieza: cada palabra, sin tildes y sin trozos de otra

Edison, sobre los buscadores del sistema: «pongo una palabra y muestra documentos que nada tienen que ver». El
listado de piezas metía TODO lo escrito dentro de un solo `%…%` y además las tildes contaban, así que «minería
ayacucho» no hallaba nada si las dos palabras no estaban pegadas y en ese orden, «minería» no hallaba «mineria» y
«mina» salía en «determinación». Ahora `q` se parte en palabras (todas, en cualquier orden), se comparan sin tildes
y por el PRINCIPIO de una palabra, en el titular o en el cuerpo. El filtro de ámbito no cambia: ahí «Huanta» es un
valor que se contiene, no una búsqueda libre.

### 2026-11-30 · Una foto dentro de un titular ancho ya no arranca en el peor encuadre

- Edison, por tercera vez hoy sobre lo mismo: «otra sigue saliendo negro». Su titular mide 738×179, o sea **4,1
  veces más ancho que alto**, y la foto es un aéreo de 1440×1800. Con «Llenar» y zoom 1, la foto se encoge al 51 %
  y de su altura solo se ve **un tercio**: una franja horizontal del centro. En un aéreo de tejados esa franja es
  una mancha parda, y la letra parece negra. Zoom 1 era justo el peor caso, y era lo que el editor dejaba puesto al
  poner una foto.
- Ahora, al poner o cambiar la foto, el editor propone el zoom que la deja **a su tamaño natural, sin encogerla**
  (`zoomSugerido`), y solo cuando la caja es **al menos el doble de alargada que la foto**; una caja de proporción
  parecida no se toca, porque ahí «Llenar» ya hace lo correcto. Tope de 3, para no acabar mirando cuatro píxeles.
  En su caja da **1,95**, muy cerca del 1,76 que él mismo había encontrado a ojo esta mañana.
- «Centrar» vuelve al mismo encuadre de partida en vez de a zoom 1: pulsarlo en un titular ancho devolvía
  exactamente la franja ilegible. Su rótulo ahora lo dice.
- Comprobado con una foto 1440×1800: caja 738×373 → 1,95; **caja 400×373 (vertical) → 1, no se toca**; faja
  1000×186 → 1,44. Y las 43 plantillas dan la misma huella que antes: esto solo decide el arranque de una foto
  nueva, nunca reencuadra una pieza ya guardada.

### 2026-11-30 · El editor arrastraba toda la máquina: un bucle entre pestañas

- Edison: «qué cosa tendrá el editor, lagea a todo el sistema operativo». Medido en vez de supuesto: con el editor
  **en reposo**, la API de Qillqa quemaba el **94 % de un núcleo** y el navegador el 60 %, con la carga del sistema
  en 4,7.
- La causa: `aplicar` de `E.Sync` termina en `E.History.snap(...)`, y `snap` dispara el autoguardado. Así, un cambio
  que **venía** del servidor se devolvía. Con dos pestañas sobre la misma pieza eso es un bucle: A guarda, B se trae
  el cambio, al aplicarlo guarda, A se lo trae, y vuelta a empezar. No hacía falta tocar nada.
- Lo que costaba cada vuelta: el almacén del despacho pesa **64 MB** (las fotos viajan incrustadas en la pieza), así
  que cada vuelta era mandar 64 MB, que el servidor los analizara, los fusionara y los reescribiera enteros, y que
  la siguiente consulta de versión tuviera que analizarlos otra vez porque el `mtime` había cambiado. Medido: un
  POST cada 5 s y el archivo con **el mismo sha256 durante 19 segundos**. Se reescribían 64 MB para no cambiar nada,
  unos 45 GB al día sobre el SSD.
- El arreglo: `snap(label, ajeno)`. Un cambio que viene del servidor se apunta en el historial (se puede deshacer)
  pero **no se devuelve**. Comprobado: un cambio mío pide 1 autoguardado, uno ajeno pide 0, y el siguiente mío
  vuelve a pedir 1; deshacer y rehacer siguen funcionando.
- El otro lado del mismo problema va en `ruray`: el servidor tampoco reescribe el archivo si la fusión no cambia
  nada. Son dos arreglos independientes a propósito: el del editor corta el bucle, y el del servidor protege de
  cualquier cliente que mande lo mismo, incluida una pestaña vieja que no se haya recargado.
- Lo que esto NO arregla, y hay que decirlo: el diseño de guardar todas las piezas en **un solo archivo** con las
  fotos dentro. Mientras sea así, cualquier guardado de verdad mueve 64 MB. Eso es una reforma aparte.

### 2026-11-30 · Girar la foto que va dentro del texto

- El giro de antes era para un objeto imagen. Edison quería el otro: «lo que quiero rotar es la imagen del
  **cuerpo del texto**», la foto que rellena las letras del titular. Ahora `relleno.giro`, con su regla y los
  mismos cuatro botones, en el panel de relleno del texto, debajo de Zoom y Posición.
- **Se cuece en los píxeles, no en los pintores.** Una foto recortada a la letra viaja como fondo CSS
  (`background-clip:text`) y un fondo no se puede girar. Así que el giro entra en `fotoLista`, el único sitio
  donde ya se cocía el revelado: el navegador, el lienzo y el SVG reciben la foto ya girada y no hay forma de
  que discrepen. `encaje` recalcula el encuadre solo, porque la foto horneada mide otra cosa.
- El lienzo horneado es la caja que ocupa la foto girada: en 90°, 180° y 270° es la foto exacta con los lados
  cambiados, sin perder nada. En los ángulos intermedios la foto se agranda `1 + 2·|cos g|·|sen g|·max(h/w, w/h)`
  para tapar las esquinas, factor que vale exactamente 1 en los múltiplos de 90°.
- **Con giro no vale medir la foto original.** `cssRelleno` y `recorte` caían en `CACHE.get(r.origen)` cuando
  la horneada aún no estaba; con giro eso daba un encuadre equivocado **para siempre**, porque esa rama no
  vuelve a pedir la horneada. Con giro solo se acepta la horneada, y si falta se pide.
- Arrastrar la regla cocía la foto entera en cada ángulo: 516 ms por ángulo, inservible. Mientras se arrastra
  se cuece en pequeño y en JPEG (320 px, 30,8 ms) y al soltar en grande y en PNG. Lo que se exporta nunca sale
  de un borrador: `precargar` apaga la bandera. Y la caché se vacía pasadas 60 entradas, o un arrastre largo
  dejaría decenas de data URL dentro.
- Comprobado: la foto horneada mide 1200×800 sin giro, 801×1200 a 90°, 1200×801 a 180° y 1440×1362 a 37°, y el
  navegador usa esa misma URL en los cuatro casos. Navegador contra lienzo con la foto girada: 4,31 % de
  píxeles por encima del umbral, contra **3,60 % de la misma palabra sin girar** — la diferencia es el dentado
  de las letras, que ya estaba. Y las 43 plantillas siguen dando la misma huella.

### 2026-11-30 · Girar la foto dentro de su marco

- Pedido de Edison: poder girar la imagen de fondo. Una foto a sangre es un objeto imagen como cualquier
  otro, así que el giro entra para **toda** foto, no solo para la del fondo: `o.giro` en grados, con una
  regla de deslizar (−180° a 180°) y cuatro botones (↺ 90°, ↻ 90°, 180°, «Sin giro») en el panel de Imagen.
- Es el giro de la **foto dentro de su marco**: el marco no se mueve. Eso lo distingue de «Rotación», que
  gira el objeto entero. Al girar, una foto que cubría el marco dejaría las esquinas al aire, así que se
  agranda sola lo justo para seguir cubriéndolo: `cubreGiro(o) = |cos g| + max(h/w, w/h)·|sen g|`. Es exacto
  en 0°, 90°, 180° y 270° (a 90° vale exactamente el lado largo entre el corto) y en los ángulos
  intermedios se pasa un pelo, que es preferible a un filo vacío.
- **Un solo cálculo para los tres pintores** (navegador, lienzo y SVG editable), que es la lección de esta
  misma mañana: cuando cada pintor hace su cuenta, acaban discrepando y lo que se exporta no es lo que se
  edita. `cubreGiro` es una función suelta al lado de `filtroCss`, visible desde los tres.
- Comprobado: en 0°, ±90°, 180°, 37° y −128°, la matriz que calcula el navegador es exactamente
  rotación × cobertura, el SVG lleva su `rotate(...)` y el PNG exportado **no deja ni un píxel del fondo
  a la vista** (prueba con un fondo verde chillón y recuento de píxeles). Navegador contra lienzo a 37°:
  diferencia media de 1,08 sobre 255 y un 0,087 % de píxeles por encima del umbral, todos en los bordes
  dentados de las diagonales.
- Y lo que no cambia: con el código de antes y con el de ahora, las **43 plantillas** dan la misma huella,
  píxel por píxel (`cubreGiro` devuelve exactamente 1 sin giro, y multiplicar por 1 es exacto).
- Aviso de método: el primer barrido dio «43 de 43 cambian» y era falso. La página del código nuevo
  conservaba mi pieza de prueba con el fondo verde, porque `loadBrand` repone los objetos pero **no**
  `doc.bg`. Comparar dos versiones exige el mismo origen y la página recién cargada.

### 2026-11-30 · El titular con foto salía quemado: faltaba medir la foto

- Seguía quemado después de darlo por resuelto. La causa no era el trazo ni el revelado: `cssRelleno` solo
  aplica el encuadre guardado (escala y desplazamiento) **si la foto ya está medida en la caché**; si no, se
  queda con el `background-size:cover` de emergencia. Y esa caché solo la llenaba `precargar`, que corre al
  **exportar**. Editando no se medía nunca: el lienzo mostraba la foto estirada hasta llenar la caja del
  texto, que en un titular ancho y bajo la amplía muchísimo y enseña una franja del centro. Con un aéreo de
  tejados, esa franja es una mancha parda, y de ahí lo «quemado». Ahora, cuando falta la medida, se pide la
  foto una sola vez y se repinta al llegar (`pedirMedida`). Comprobado en la pieza real del despacho: el
  titular pasa de `cover` a `660×751` en su posición, que es el encuadre que Edison había elegido.
- Lo que esto NO arregla, y conviene decirlo: aunque el encuadre ya sea el correcto, un aéreo de tejados
  dentro de unas letras sigue compitiendo con el mismo aéreo que hay detrás. Si el titular tiene que leerse
  de lejos, o va una mancha grande (cielo, un muro) o va una letra de un color.
- Método: el fallo se vio abriendo la pieza de Edison en el editor y mirando el estilo que de verdad calcula
  el navegador. Comprobar la sintaxis no bastaba: `node --check` no ve un encaje que nunca se aplica.

### 2026-11-30 · Un solo pintor: el lienzo se pinta con la máquina que exporta

- La cura de fondo de lo de hoy. Había **dos pintores** para el mismo diseño —el navegador para el lienzo y la
  máquina del PNG para lo exportado— y cada propiedad nueva había que enseñársela a los dos; el día que uno
  aprendía distinto del otro, aparecía una sorpresa como la del filo. Ahora el lienzo lo pinta la MISMA máquina que
  exporta: lo que se ve es lo que va a salir **por construcción**, no por acuerdo entre dos códigos.
- El HTML de los objetos sigue ahí, con opacidad cero: es lo que sabe medir un texto, dar con la tinta bajo el
  cursor y escribir en el lugar. **Pinta el canvas; mide el DOM.** Opacidad cero y no `visibility:hidden`, porque
  lo invisible por visibilidad deja de existir para el ratón y con él se irían el clic y el arrastre.
- Se pudo porque **las fotos se descodifican una sola vez**: antes cada exportación las volvía a descodificar
  enteras, y eso era casi todo el coste. Medido en una pieza de 16 capas con dos fotos grandes: pintarla entera a
  resolución completa pasó de **91 ms a 4,4 ms**, menos que los 11 ms que tardaba el navegador. El pintor bueno
  salió más rápido que el que había.
- Un pintado por fotograma como mucho (los cambios seguidos se funden), y al acercar el zoom se pinta con más
  detalle. Mientras se escribe un texto, el pintor lo omite: lo muestra el editor en el lugar, sin verse doble.
- Puesto por omisión, con un interruptor en la barra de estado para volver al pintor de antes si algo se tuerce.
  Comprobado: las 43 plantillas de marca siguen exportando idénticas al píxel, y selección, arrastre y edición de
  texto funcionan con el pintor puesto.

### 2026-11-30 · Un titular con foto salía quemado

- Al rellenar las letras con una foto, salían negras y apelmazadas. La capa de la cara llevaba además el trazo del
  filo, y un fondo recortado a la letra se pinta por DEBAJO del trazo: con un filo grueso, el trazo se comía la
  letra entera. Ahora una cara con relleno no lleva trazo —su filo lo pintan las capas de atrás— y la foto se ve
  limpia.
- Aviso que conviene decir en voz alta: una foto **densa** (un aéreo de tejados, por ejemplo) nunca va a quedar
  elegante dentro de unas letras, por bien que se revele. El relleno con foto luce con imágenes de manchas
  grandes: cielo, un muro, un campo. Con una foto apretada, la letra de un color gana siempre.

### 2026-11-30 · Lo que se exporta y lo que se edita, por fin lo mismo

- **El trazo de una letra se pintaba al revés en la pantalla que en la exportación.** CSS pone
  `-webkit-text-stroke` ENCIMA del relleno, así que un filo grueso se comía el interior y la letra salía hueca; la
  exportación traza primero y rellena después, y salía maciza. El mismo diseño, dos dibujos distintos. Edison lo
  resumió mejor que nadie: «no está bien que lo que exporto se vea diferente a lo que estoy editando». Ahora el
  lienzo lleva `paint-order:stroke fill` y pinta como el PNG.
- Costó una mañana entera encontrarlo porque el síntoma engañaba: el título se veía mal en el editor, bien en la
  exportación, y cada vez que se comparaba una captura del PNG con la pantalla parecía que el cambio «no había
  llegado». Se buscó en el código viejo de la pestaña, en la caché, en el servidor y en el archivo; el fallo estaba
  en dos líneas que pintan la misma letra de dos maneras.
- Lección para lo que venga: cuando una pieza se vea distinta en la pantalla y en lo exportado, **el sospechoso es
  el orden de pintado**, no el dato. Y una captura del PNG no vale para juzgar lo que se ve en el lienzo.
- **«Ver como saldrá»**, en la barra de estado: pinta el lienzo con la MÁQUINA DE EXPORTAR, así que lo que se ve
  es, píxel a píxel, lo que va a salir. Sirve para revisar una pieza antes de publicarla y para que una
  diferencia nueva entre los dos pintores salte a la vista en un clic, en vez de aparecer cuando ya es tarde.
  Es un puente: la cura de fondo es que el lienzo y la exportación tengan **un solo pintor**, como los editores
  que no padecen esto, y eso es un cambio de otra talla.

### 2026-11-30 · El editor avisa cuando la pestaña se quedó atrás

- Pasó más de una vez: Edison tenía el editor abierto desde antes de un cambio y lo que se guardaba con la versión
  nueva —un relieve, un filo— la pestaña vieja ni lo entendía; lo ignoraba y el diseño se veía plano, como si
  estuviera mal guardado. Buscar el fallo en el archivo no llevaba a ningún sitio, porque el archivo estaba bien.
  Y la respuesta «recarga» no vale: nadie tiene por qué acordarse.
- El editor se sirve como un archivo suelto, sin compilación ni nombre con huella que delate que cambió, así que
  ahora **la página se vigila a sí misma**: pide su propia dirección con `HEAD` y compara el sello que devuelve el
  servidor (`ETag` o `Last-Modified`) con el que tenía al abrirse. Mira al arrancar, cada tres minutos, al volver a
  la pestaña y al recuperar el foco, que es justo cuando alguien retoma el trabajo tras un despliegue.
- Si cambió, saca una banda arriba con «Recargar ahora» y «Ahora no». **No recarga sola**: el trabajo es de quien
  está delante y decide cuándo. Sin servidor (el editor abierto con doble clic) no hay nada que vigilar y calla.
- Y el sello **a la vista**, en la barra de estado («editor 30/11 12:19»): saber qué versión corre una pestaña era
  una discusión a ciegas entre quien publica y quien tiene la pantalla delante. Ahora se lee y se acabó. Muestra
  la FECHA (`Last-Modified`) y no el `ETag`, que puesto a la vista es un churro de letras.
- Sirvió el mismo día: el registro de la API enseñaba las peticiones `HEAD …editor.html?v=…` del navegador de
  Edison, que solo hace la versión nueva. Su pestaña estaba al día y mi diagnóstico de «código viejo» era falso;
  lo que fallaba era el diseño. Un dato observable zanja en diez segundos lo que la conjetura no cerraba.

### 2026-11-30 · «Que resalte sobre la foto», en un clic

- El diputado pidió que el nombre del pueblo resaltara en el saludo de aniversario. Un nombre sobre una foto movida
  se pierde por tres cosas a la vez: el relleno compite con el fondo, no hay filo que lo recorte y nada lo despega.
  El botón las arregla juntas sobre **ese solo texto**, sin tocar el resto de la pieza: quita el relleno de foto,
  pone filo y un relieve corto del color contrario, y encima un **halo** ancho y suave, que es lo que de verdad lo
  separa del fondo.
- **El color de la letra no se toca**: es el de la pieza y el diseño se hizo con él. Lo que va al revés que ella es
  lo que se le pone alrededor, y de ahí sale el recorte. La primera versión invertía la letra y la dejaba oscura con
  halo blanco: parecía una pegatina y rompía la paleta del flyer.

### 2026-11-30 · La foto dentro de las letras, con mando

- Edison probó el relleno con foto y pidió poder manejarla. Ahora el titular lleva **encuadre** —llenar, encajar o
  estirar, con zoom y posición— y **revelado** —brillo, contraste, color y un velo de cualquier color para que la
  letra se lea sobre una foto movida—.
- **Ventana**: las letras dejan ver, en su sitio exacto, la foto que tienen detrás en la pieza. La línea del cerro
  sigue dentro de la letra como si el titular fuese un recorte del paisaje. La foto la encuentra solo (la imagen de
  debajo que se cruza con el texto), sin elegirla a mano.
- El revelado se cuece UNA vez en la propia imagen y queda en caché; no es un filtro de CSS. Dos razones: un filtro
  de CSS mancharía también el filo y el relieve, que van en otras capas, y la exportación usa así exactamente los
  mismos píxeles que la pantalla.
- El encuadre son cuatro cifras que calcula una sola función y usan los dos: el navegador como `background-size` y
  `background-position`, y la exportación como las cuatro de `drawImage`. No hay forma de que salgan distintos.
- Comprobado: las 43 plantillas siguen exportando idénticas al píxel y pintar sigue en 2,4 ms.

### 2026-11-30 · El titular, al nivel del afiche: un ornamento por letra

- Edison, comparando con el flyer de aniversario: «ninguna se parece a la foto». No era el dibujo: era que el suyo va
  **por letra**. Cada letra lleva su ornamento entero, ajustado a ella; el mío corría por encima de la palabra como un
  papel pintado y a cada letra le tocaba un recorte cualquiera. Ahora cada letra se pinta en su propio span con su
  motivo estirado a su caja, y **la paleta gira una posición por letra**, así dos seguidas nunca salen iguales.
- Ocho motivos nuevos, **multicolor** y en bandas horizontales —tejido, flores, rombos, grecas, estrellas, zigzag,
  puntos, chakana—: un tejido no tiene dos colores, y las bandas aguantan el estirón igual en el palo fino de una I
  que en la panza de una O.
- **Filo doble**: el claro y grueso de siempre y, por fuera, una línea oscura que lo recorta contra el fondo. Y el
  **relieve deja de ser plano**: va del tono de arriba al del fondo, como un canto de verdad.
- **«★ Dejarlo como un afiche de fiesta»**: un botón que deja el titular con todo eso puesto y a la medida de su
  cuerpo de letra.
- Dónde caen las letras ya no se calcula: se le **pregunta al navegador**, maquetando la misma cara en una caja
  oculta del mismo ancho y leyendo el sitio de cada span. Sumar los avances a mano dejaba el renglón corrido unos
  píxeles entre la pantalla y el PNG, porque el ancho de una línea no es la suma de los anchos de sus letras.
  Medido: desfase **0 px** en las trece letras de «QUISPILLACCTA». De paso, los saltos de renglón los decide quien
  los va a pintar.
- En el SVG editable cada letra sale con su propio `<pattern>` puesto sobre su caja y su propio `<text>`: sigue
  siendo vectorial y editable en Inkscape, letra por letra.
- Comprobado: las 43 plantillas de marca siguen exportando idénticas al píxel, pintar 24 textos normales sigue en
  4 ms y tres titulares con cuerpo cuestan 8 ms.

### 2026-11-30 · Titulares con cuerpo: las letras rellenas y levantadas del papel

- Edison, señalando un flyer de aniversario: «¿podemos lograr este nivel de edición?». Un titular de afiche no es
  letra de un color: lleva las letras **rellenas** —con un tejido, una greca o una foto— y **relieve**, el cuerpo que
  las levanta del papel. Las dos cosas salen de lo mismo, la silueta del texto: se dibuja una vez en un lienzo aparte
  y de ahí salen las capas del relieve (la silueta repetida hacia atrás) y el molde del relleno (la imagen recortada
  con la silueta). Así el lienzo, el PNG y el SVG dicen lo mismo sin tres implementaciones distintas.
- Ocho dibujos en el panel del texto (rombos, chakana, grecas, zigzag, rayas, cuadros, puntos, olas), con sus dos
  colores y el tamaño del dibujo a elección; o «Con una foto…», que rellena las letras con una imagen. El relieve
  lleva hondura, hacia dónde cae y de qué color.
- **En el navegador no se pueden juntar `background-clip:text` y `text-shadow`**: el fondo recortado a la letra se
  pinta en la capa del FONDO, por debajo de las sombras, así que el relieve tapaba el relleno. Un titular con las dos
  cosas se pinta en dos divs superpuestos —el de atrás con el relieve y la sombra, el de delante con el relleno—, que
  es justo el orden con que lo compone la exportación. Un texto sin eso sigue pintándose en un solo div.
- El estilo viaja dentro de `style="…"` del HTML: la `url()` del relleno va con comillas SIMPLES, porque unas dobles
  cortaban el atributo y el navegador tiraba la declaración entera.
- En el SVG editable el relleno es un `<pattern>` de verdad (vectorial, recoloreable en Inkscape) y el relieve son
  copias del mismo texto corridas hacia atrás, cada una editable.
- Solo para texto de una sola pieza: con tramos de formato propio o en arco no se aplica, y el panel lo dice.
  Comprobado: las 43 plantillas de marca siguen exportando idénticas al píxel y pintar sigue en 2,4 ms.

### 2026-11-30 · El editor se trababa: medir cuesta un reflujo de la página

- Edison: «el editor se congela o hace congelar todo el sistema operativo, se lentea feo». Era el ajuste «a la medida»
  del mismo día: medía un texto cada vez que se pintaba el lienzo, y cada medida fuerza un reflujo de la página
  entera. Con 24 textos, pintar pasaba de **1,1 ms a 42 ms**, y el lienzo se pinta en cada clic. Ahora cada texto
  recuerda su última medida (un `WeakMap`, no el objeto: lo que se guarda en la pieza es su diseño) y solo se vuelve a
  medir cuando cambia algo que la afecta —texto, familia, cuerpo, peso, cursiva, espaciado, mayúsculas, tope o las
  fuentes cargadas—. Medido otra vez: 24 textos y 6 fondos con acabado, **3,9 ms**. El acabado de un fondo tampoco se
  regenera si la caja no cambió.

### 2026-11-30 · Los acabados, con pintura de verdad

- Edison, sobre los primeros acabados: «están exageradamente feos y horribles». Lo estaban: eran ondas suaves con
  cuadraditos de mosca y rectángulos blancos. Un trazo de pintura no es una ola. Ahora el borde se come a **mordiscos
  finos y de canto vivo** —casi todos superficiales, unos pocos hondos y por zonas—, saltan **motas** pegadas al borde
  (casi todas diminutas, y más cuanto más comió) y la brocha seca deja los **claros** de la cerda sin carga, en cuña y
  no en rectángulo. El papel rasgado tiene tramos rectos largos y desgarros por zonas, como la fibra que se rompe.
- Motas y claros son subtrazados del mismo `d`; los claros van al revés para que la regla «nonzero» los vacíe, así el
  lienzo, el PNG y el SVG los pintan igual sin una línea más de código.
- Los mordiscos de la misma hondura se funden en un tramo con tolerancia de medio píxel: sin eso, una erosión de 300
  mordiscos deja un trazado de 25 KB en la pieza. Cada tramo guarda **desde y hasta** dónde llega; guardar solo el
  final le quitaba al borde de abajo su arranque y el cierre del trazado dejaba una cuña diagonal.
- Catálogo al día: entran **Con filo** (píldora con contorno), **Etiqueta** (recta por un lado y redonda por el otro,
  con el arco de radios distintos para que salga circular al estirarse) y **Pintado**; sale «Ondulado». Una pieza
  guardada con un acabado que ya no está conserva su trazado.

### 2026-11-30 · El color de la letra sigue al del fondo

- Cambiar el fondo de un titular dejaba la letra ilegible. Al cambiar el relleno de una forma, los textos que van
  encima y dentro de ella pasan al claro o al oscuro de la paleta, el que contraste (WCAG ≥ 4,5), y un aviso dice
  cuántos se ajustaron; lo mismo al cambiar el fondo de la página, con los textos que no tienen nada opaco debajo.
  Automatismo con su ajuste a mano: el color se puede volver a cambiar, y una letra con degradado no se toca porque
  ya es una decisión tomada.

### 2026-11-30 · Titulares de impacto

- Veinte familias a un clic en el panel del texto, cada botón escrito con su propia letra: las texturadas de afiche
  (Rubik Distressed, Spray Paint, Burned, Puddles), las condensadas de cartel (Anton, Bebas Neue, Oswald, Fjalla One,
  Staatliches, Archivo Black), las pesadas (Alfa Slab One, Ultra, Titan One, Luckiest Guy, Bowlby One, Passion One),
  las de mano (Permanent Marker, Rock Salt) y las de rótulo (Bungee, Shrikhand). Las 1634 familias de Google seguían
  estando, pero había que saberse el nombre.

### 2026-11-30 · Un clic ya no mueve lo que no era

- Edison, sobre el saludo a Quispillaccta: «quiero hacer clic en la foto y me toma la letra… mueve el elemento que no
  pensaba mover». La caja de un texto es tan ancha como su ancho de salto de línea, no como sus letras, y ese aire
  invisible se llevaba los clics de la foto que tenía debajo. Ahora el clic mira si cae **sobre lo escrito**: si cae en
  el aire de la caja, pasa al objeto de abajo. Un texto ya seleccionado sigue agarrándose por toda su caja, para que
  mover lo que se está trabajando no exija puntería.
- Un clic sin intención de arrastre dejaba el elemento corrido un píxel y una entrada «Mover» en el historial. Mover,
  escalar y rotar esperan ahora a que el puntero pase un umbral de 4 px; por debajo, un clic es solo un clic.
- Un texto nace **a la medida** y puede apagarse (botón «⇔ A la medida» en su panel): la caja se pega a la letra y la
  sigue mientras se escribe, sin mover lo escrito (el anclaje es el de su alineación, así que la tinta no se corre ni
  un píxel). Nunca pasa de su **tope**, el ancho con que nació o con el que se encendió: un párrafo sigue cortando
  donde lo diseñaron y un titular largo sigue bajando de renglón. «Ajustar ahora» lo hace una sola vez; arrastrar el
  tirador lateral o escribir el ancho a mano lo apaga, y la esquina escala el tope con la letra. Quedan fuera el texto
  justificado, que estira sus renglones hasta el ancho de la caja, y el texto en arco, donde `o.w` es el largo del arco.
  Una pieza ya guardada no lo trae y sigue igual hasta que se encienda.
- Que ajustar la caja **no cambie el dibujo** costó dos arreglos de medición, los dos del mismo tipo: el ancho natural
  se medía con `max-content`, que se queda uno o dos píxeles corto del que pide el modo con que se pinta (`pre-wrap`
  con ancho fijo), y la exportación a PNG parte los renglones con las medidas del canvas, no con las del navegador.
  Con cualquiera de los dos, la última palabra se caía al renglón de abajo y se montaba sobre el texto siguiente. Ahora
  el ancho se comprueba contra los dos modos antes de aplicarse. Comprobado plantilla por plantilla: las 43 de marca
  exportan el PNG **idéntico al píxel** con «a la medida» encendido y apagado (258 de sus 296 textos encogen su caja),
  y el SVG editable parte los renglones igual.
- **Igualar medidas**: al escalar, el ancho o el alto se imanta al de otro objeto y queda marcado con un corchete sobre
  los dos y una ficha («mismo ancho que Fondo dorado 1 · 700 px»). Así dos fondos de texto se dejan del mismo tamaño
  sin tipear números. En una esquina proporcional no se imanta: pisaría la proporción que el tirador conserva.

### 2026-11-30 · El fondo de un titular ya no tiene que ser un rectángulo

- Doce **acabados del fondo** en la galería del panel de una forma: recto, suave, píldora, bisel, cinta, recortado,
  ondulado, rasgado, rasgado fino, brocha, brocha seca y marcador. Cada miniatura pinta el trazado tal como saldrá
  estirado a la caja.
- El trazado se genera en el espacio 0–100 que la caja estira (`shape:"path"`, el mismo riel de las bandas rasgadas de
  las plantillas, que el PNG y el SVG ya exportan) y **se regenera en cada pintado** con un número de dientes sacado de
  la proporción: al estirar una banda de 700 a 1800 px el rasgado no se deforma, se hace más largo.
- Los dientes son deterministas: la misma semilla, el mismo diseño. «↻ Otra variante» cambia la semilla, de modo que
  ningún rasgado ni ninguna pincelada se repite. «Degradado» lleva el color a un tono más hondo y «Fundido» al aire,
  sin borde duro.
- La brocha cae de golpe al entrar, se levanta en punta al salir, su eje no va recto y el borde lleva la huella de las
  cerdas; la seca añade las mordidas donde se acabó la carga de pintura.

### 2026-11-23 · La exportación pinta los degradados como el lienzo

- Edison exportó el saludo a Huanta y los velos (degradados de un color a transparente) salieron como franjas con
  corte duro. La exportación medía la línea del degradado con el lado mayor de la caja: un velo vertical de 1080×470
  se estiraba a 1080 y solo se veía su tramo del medio. Ahora `lineaGradiente` la mide como CSS (pasa por el centro,
  |w·sen θ|+|h·cos θ|), igual que el lienzo; vale para formas, formas con trazado y el fondo de la página.
  Prueba: `tests/test_degradados.py`.

### 2026-11-23 · «Recientes» abría otra edición

- Edison, desde «Recientes» de Prensa: la tarjeta del saludo a Huanta abría «Fiscalización en territorio». Al salir del
  editor la lista de ediciones queda pendiente (flush la manda y no la da por confirmada) y, al arrancar, lo pendiente
  gana con la copia del navegador; esa copia era vieja porque la lista (13 MB) ya no cabe en el localStorage (~5 MB) y
  el guardado local fallaba sin borrarla. La edición pedida (`#edicion=<id>`) no estaba y se abría la última.
- Ahora el arranque espera la lista que el servidor devuelve unida antes de abrir nada; una clave pendiente sin copia
  local toma la del servidor, y si el navegador no puede guardar una clave borra la copia que tenía en vez de dejarla
  vieja. Prueba: `test_recientes_abre_una_edicion_de_otra_pestana` (dos pestañas reales y la cuota simulada).

### 2026-11-21 · «Recientes» de Prensa: miniatura de cada edición y abrir una edición por enlace

- Al guardar o abrir una edición, el editor manda en segundo plano la miniatura de su primera página (JPEG de 360 px)
  a `api/miniatura-edicion` de Ruray, como mucho una cada 15 s por edición: la pantalla «Recientes» de Prensa la
  muestra. `renderEstado` carga antes las familias del catálogo de Google que use la página.
- `#edicion=<id>` abre esa edición sin la pantalla de inicio; `EditorPiezas` reenvía `?edicion=<id>` de Qillqa.
- Al abrir sin la edición anterior se abre la más reciente, no una copia nueva de la 1.ª plantilla (había 9
  «Fiscalización en territorio» iguales; se dejó una).

### 2026-11-21 · Escribir sobre el lienzo sin texto doble, y formato al seleccionar

- Edison, en el carrusel «Pronunciamiento 20-11»: al escribir en un párrafo justificado, una línea se veía dos veces y
  desfasada. El editor en el lugar se ponía encima del texto pintado, que seguía visible con lo de antes; además
  tomaba otro estilo (el tamaño ya multiplicado por el zoom, sin degradado, contorno ni sombra), así que partía las
  líneas en otro sitio. Ahora usa el mismo estilo que el lienzo, a tamaño de documento y escalado con el zoom (también
  la rotación); el lienzo no pinta ese texto mientras se escribe, y el editor sigue al zoom y al paneo. Cuando el
  navegador desplazaba el visor para mostrar el cursor, las reglas y la selección quedaban corridas: ese
  desplazamiento ahora se vuelve paneo.
- **Formato de una parte del texto.** Al seleccionar dentro del texto aparece una barra flotante (blanca, con sombra,
  encima de la selección; con el dedo, debajo y con botones de 44 px): negrita, cursiva, subrayado, color (los de la
  marca, los recientes y cualquier otro), quitar formato y el tamaño de todo el texto. También responde a Ctrl+B,
  Ctrl+I y Ctrl+U. Se guarda en `o.tramos` (solo lo que difiere del estilo del cuadro; si todo el texto queda igual,
  pasa al cuadro y el panel lo muestra). Se ve igual en el lienzo, en PNG, JPG y PDF (cada palabra en la posición que
  mide el navegador, justificado incluido) y en el SVG editable (un `tspan` por tramo). Si el texto cambia por otro
  camino (el lote, un SVG importado), los tramos se ignoran y el texto se pinta con el estilo del cuadro.

### 2026-11-21 · Una pestaña vieja ya no borra «Mis ediciones»

- A las 09:36 una pestaña del editor abierta desde antes autoguardó su copia de la lista y borró diez ediciones que otra
  persona había agregado (se reinsertaron a mano). El editor reescribía la lista entera desde su copia.
- Ahora `E.Store` manda «Mis ediciones» con `fusion` y el almacén de Ruray la une por id con la guardada: lo que la
  pestaña no conocía se queda, de cada edición gana la que cambió después (`mod`, que marcan renombrar, favorito y
  archivar; `fecha` en cada autoguardado) y la lista unida vuelve al espejo de la pestaña (el panel abierto se repinta).
- Borrar deja una lápida (`E.Store.borrarElemento`, pendiente en `identidad_store_lapidas_v1` hasta que el servidor la
  confirma): otra pestaña que aún tenía esa edición no la resucita. Si alguien siguió editándola después, se conserva.
- El Inicio abierto repinta «Diseños recientes» cuando llega la lista unida (antes quedaba la vieja hasta
  recargar; así lo vio Edison a las 10:03).
- `tests/test_ediciones_dos_pestanas.py` corre el `E.Store` y el `E.Ediciones` de la página en dos contextos de Node
  contra el servidor del estudio: la pestaña vieja guarda y lo nuevo sobrevive; con el editor de antes, falla.

### 2026-11-21 · El editor de piezas, sin límites de letra, efectos ni formas

- Edison: «debo tener todas las herramientas disponibles, no limitarse a nada». **Todo Google Fonts** en el selector
  de fuentes (un buscador con 1 634 familias de alfabeto latino, `paginas/fuentes-google.json`, generado por
  `scripts/generar_fuentes_google.py`): la familia se carga al vuelo, con todos sus pesos y cursivas, al elegirla
  o al abrir una pieza que la usa, y la exportación la espera. **Fuentes propias**: el botón ＋ instala archivos
  .ttf, .otf, .woff o .woff2, que se guardan en el almacén (`identidad_editor_fuentes_v1`) y se registran al abrir.
- Pesos de 100 a 900; sombra del texto con color, desplazamiento y desenfoque; contorno con color.
- Filtros de imagen completos: brillo, contraste y saturación de 0 a 300 %, tono, grises, sepia, invertir y
  desenfoque hasta 60 px (las piezas viejas, sin esos campos, se ven igual).
- Modos de mezcla para todo objeto (multiplicar, trama, superponer, luz fuerte, color, luminosidad…), en el lienzo
  y al exportar en PNG o PDF.
- Formas «Calle y lucha»: cinco brochazos y tres papeles rasgados, del estilo volante de movilización.

### 2026-11-21 · Cinco tipografías nuevas y texto justificado en el editor de piezas

- El editor ofrece Anton, Instrument Serif, Space Grotesk, Newsreader y Permanent Marker (Google Fonts, OFL y
  Apache), además de las de la marca: el despacho las pidió para piezas de redes con dirección propia (el
  pronunciamiento del 20-11). Se cargan en el mismo enlace de Google Fonts y aparecen en `FONTS`.
- Alineación justificada (botón ☰ junto a izquierda, centro y derecha): al exportar en PNG o PDF el espacio que
  sobra en cada línea se reparte entre las palabras y la última línea de cada párrafo queda a la izquierda; la
  vista del lienzo usa `text-align: justify`. El SVG editable todavía la saca alineada a la izquierda.

### 2026-11-16 · La fuente de una pieza, en APA 7

- Edison: «las fuentes deben ser estrictamente en sistema APA, en todo el sistema Qillqa y sus brazos»
  (qillqa/docs/decisiones.md §Toda fuente, en APA 7). La tarjeta, el detalle y el alta de una pieza muestran su fuente
  como referencia de noticia (`referenciaNoticia` de `@qillqa/tiqsi/apa`): «Titular. (2026, 16 de noviembre). *Medio*.
  https://…», con el enlace entero; el campo se llama «Medio o fuente» y el alta enseña cómo se citará.
- «prensa.pieza_registrada» lleva además `fecha` y `enlace`, para que Qillqa cite la pieza en APA en el chat.

### 2026-11-14 · Diseño medido en el editor

- 2026-11-14 · **Texto tenue de las piezas a 4,5:1** (WCAG 2.2, 1.4.3). El rol `muted` (fuente, lugar, cargo, pie de foto) daba 3,43:1 en «Papel», 3,86 en «Blanco», 3,08 en «Amarillo aviso» y de 2,2 a 4,3 en las variaciones derivadas: las paletas fijas pasan a `neutral.700` (como `texto_secundario` de la marca desde hoy), `qillu.900` en el amarillo y `neutral.400` en «Luto» (`neutral.500` coincidía con su acento y el recoloreo lo habría tomado por él); `_tenueLegible` acerca el tenue al texto hasta 4,5:1 sobre el fondo y el fondo profundo, sin llegar a igualarlo. `derivarRoles` decide si un fondo es oscuro por el texto que lleva: «Amarillo aviso» 4 (`qillu.500`) dejaba el texto tinta a 2,9:1 sobre su fondo profundo. Las «Vívida» sobre rojo vivo o puro siguen bajo 4,5 (ni el texto llega). Sin rayas como inciso en avisos, títulos y textos de las plantillas («Lun a Vie · 9:00 a. m. a 5:00 p. m.», «{{cargo}} · GESTIÓN 2026»); el enlace de la ficha de una pieza, siempre subrayado.
- 2026-11-14 · Diseño medido en el editor de piezas: la letra de las miniaturas de plantilla se elige por contraste (`tintaSobre`; «INVE» daba 3,86:1 sobre el gris medio), pesos 500 y 800 del cromo a 400 y 600, letra en la escala (10, 10,5, 15 px y el `<small>` de 10,83 salen), el nombre de la edición a 24 px de alto. Las muestras de estilos de texto conservan sus pesos 800 y 900: enseñan cómo sale el texto en la pieza.

### 2026-11-12 · Escala de diseño de Qillqa

- Tamaños y pesos escritos a mano llevados a la escala de `qillqa/frontend/src/diseno.ts` (letra 11 a 24 px; pesos
  400, 600 y 700; el 500 pasa a 400); colores fijos y controles de menos de 24 px corregidos donde la medición los
  encontró (qillqa/docs/plataforma/rediseno-macos.md §Tercera fase).

- **El cambio de estado de una pieza, contado a las reglas** (2026-11-12, «funciones que faltan en los contratos» de
  Qillqa): `piezas.cambiar_estado` con su sesión emite «prensa.pieza_estado» (titular, clase, estado, estado_anterior,
  estado_texto, responsable_id); lo usan el `PATCH /api/piezas/N` (después de los demás campos) y `piezas.v1`. La clave
  lleva la hora: una pieza que va y vuelve entre estados cuenta cada paso.

- **`piezas.v1` filtra por ámbito** (2026-11-12, «Asistente · funciones que faltan en los contratos» de Qillqa):
  `listar(ambito="Huanta")`, sin distinguir mayúsculas.

### Cambiado

- **Sin «Cerrar» abajo donde está la X** (2026-11-12, Edison: «quita el botón Cerrar de abajo donde ya está la X»): las ventanas con título ya no repiten el cierre abajo; la X de la barra de arriba (Tiqsi web, `ventanaZen`) hace lo mismo. Donde el botón decía «Cerrar» o «Cancelar» según el caso, queda solo «Cancelar».

- **Nada de nubes de pastillas** (2026-11-08, Edison; `../qillqa/docs/decisiones.md` §Nada de nubes de pastillas): los temas, la acción sugerida y el responsable de una pieza van en una línea de texto, en la tarjeta y en la ficha.

- **Con el tema de Qillqa** (2026-10-27, Prensa como una pantalla de Qillqa, editores siempre oscuros): `editor.html` cargan
  `estudio-anfitrion.js` de Ruray (y la API lo sirve), así que dentro de un anfitrión toman su paleta oscura, su tinta y
  su letra, sin título propio y con sus avisos. El aviso de guardado, los botones elegidos, las miniaturas y los velos van con los tokens del estudio, y la interfaz sin emojis (la categoría «Denuncia y Fiscalización», sin él; las piezas ya guardadas conservan el valor viejo). El contenido de las plantillas no cambia.

### Añadido

- **Lo que el bot pregunta y hace, en «piezas.v1»** (2026-11-10; `awana/contrato.py`): `listar(estado, tipo, texto, desde,
  hasta, limite)` → {total, piezas}; `ficha(pieza_id)`, con lo que un editor exportó para la pieza en la Mediateca
  (`exportados`, por `medios_de_uso` de «medios.v2» con el ámbito «prensa»: sin la foto de la que partió el editor,
  que lleva el mismo uso) y su `adjunto` con la ruta del archivo si lo hay; y
  `cambiar_estado(pieza_id, estado, usuario_id)`, con la cuenta comprobada en «identidad.v1» (la de invitado solo
  consulta). Rechazan con `ValueError` o `PermissionError` y un mensaje para la persona. La consulta del listado, los
  nombres de los responsables y el paso de estado salen a `awana/piezas.py`, y la pantalla (`/api/piezas`) usa los
  mismos: nada se duplica y nada cambia en ella. El cambio de estado sigue sin contar nada a las reglas y sin
  restringir el paso de un estado a otro. Una pieza sin fecha escrita se filtra por el día en que se registró en la
  hora del despacho (`ZONA_HORARIA`, America/Lima de fábrica; la sesión de la base está en UTC). Pruebas en
  `tests/test_awana_contrato_bot.py`.

- **Awana nace** (2026-10-21, fase 10.3 de Qillqa): el editor de piezas y el registro de las piezas de prensa salen de
  Qillqa (commit `b6ecc4d`) con su backend (`awana/`: API sobre Ruray, modelos, base propia, contrato «piezas.v1»), sus
  pruebas, su paquete web `@qillqa/awana` y su página sola, y se lleva de Ruray (`6ab8f57`) sus páginas
  (`paginas/editor.html` y sus scripts, `preprensa.py`, `embeber-foto.py`) con sus pruebas (`tests/test_paginas.py`);
  la receta de su demo (`demo/`, sobre `tiqsi.demo`); su prueba de fronteras exige que no importe nada de Qillqa.
