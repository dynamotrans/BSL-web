# bsl-web — Instrucciones para Claude

Web de **BSL · Boutique Student Living**: habitaciones para chicas estudiantes en Calle Canónigo, 41701 Dos Hermanas (Sevilla).
Proyecto independiente de `dynamo-web`: **no mezclar** código ni contexto entre ambos.

## Proyecto
- Sitio estático HTML (`index.html` + `images/`). Local: `python3 -m http.server 3000`.
- **Repo**: `dynamotrans/BSL-web` (privado). **Vercel**: proyecto `bsl-web` → https://bsl-web.vercel.app (cada push a `main` se publica solo).
- La protección "Vercel Authentication" del proyecto debe quedar en *Only Preview Deployments* para que `bsl-web.vercel.app` se vea sin registro.

## Reglas
1. **Nunca hacer push sin preguntar.** Resumir cambios, commit local y preguntar "¿Subo los cambios a GitHub?".
2. Confirmar proyecto + rama antes de tocar nada.
3. Al terminar la sesión, añadir entrada a la Bitácora y actualizar `TODO.md`.
4. Imágenes en JPG (≤ 900 px de ancho, calidad ~78) para que carguen rápido.
5. El número de WhatsApp va en `BSL_CONFIG` de `js/rooms.js`. El acceso al panel se comprueba **en el servidor** (`api/_lib.js`, solo el hash). **Nunca escribir la clave en claro en el repo.**

## Bitácora

### 2026-09-25 — Claude Code web (nube)
- Primera versión de la web: hero con el pasillo de azulejo, datos clave, la vivienda, la habitación, cocinas, ubicación con tiempos "desde la puerta", condiciones y formulario que prepara un mensaje de WhatsApp.
- Paleta sacada del azulejo del pasillo (verde botella + ocre) y banda de "zócalo" como separador. Tipografías Young Serif + Instrument Sans.
- 5 fotos optimizadas en `images/` + `og-bsl.jpg` (1200×630) para compartir por WhatsApp.
- Logo elegido: casa + libro con degradado magenta → coral → amarillo sobre verde azulado. Recortado sin fondo (`logo-bsl.png`, `logo-mark.png`) + `favicon.png`. La paleta de la web pasa a la del logo.
- Animaciones: portada que "entra en la casa" al hacer scroll, zócalo de azulejo con los colores del logo, galería arrastrable con visor, panel de estación con tiempos que cambian letra a letra, contadores, revelado al hacer scroll y botón flotante de WhatsApp. Todo se desactiva con "reducir movimiento".
- Arreglo: fotos de la galería estiradas en móvil (el atributo `height` del `<img>` ganaba al `aspect-ratio`; ahora `img{height:auto}`).
- **Sección "Elige tu habitación"**: las 8 habitaciones con estado Libre / Libre parte del periodo / Ocupada según curso y periodo (curso completo 1 sep–31 jul, 1er cuatri 1 sep–31 ene, 2º cuatri 1 feb–31 jul). Ficha con fotos, equipamiento y disponibilidad. Botón Reservar → ventana con la habitación ya elegida, curso, periodo u "Otro" con fechas, y botón Enviar WhatsApp con el mensaje preparado.
- **Panel `g-a29a9962d7b2.html` (antes admin.html; sin enlace en la web y con noindex)** con clave: publicar/ocultar cada habitación, nombre, precio, gastos, m², cama, descripción, equipamiento, fotos (se reducen solas) y calendario por intervalos de días ocupada/libre (manda el último añadido), con vista de 6 cursos (2 atrás, 3 adelante). Guarda solo.
- Datos y lógica compartidos en `js/rooms.js`. **Versión de prueba: guarda en el navegador**; falta conectar Supabase.
- Arreglo: en móvil, al terminar la animación de entrada (~1 s) la capa oscura de la foto se ponía encima del texto y bloqueaba los botones de la portada. Orden de capas fijado con `z-index`. Portada ajustada para que quepa en móviles pequeños (iPhone SE).
- Panel de tiempos más legible: fondo verde azulado de la marca, números en fichas claras grandes y "min" como texto en amarillo (antes todo en fichas amarillas sobre casi negro).
- **Responsive revisado**: un bloque `@media` del móvil se había roto (las cifras quedaban en 4 columnas de 566 px y la web se desplazaba de lado en el iPhone). Arreglado + ajustes de portada para móvil en horizontal y portátiles de pantalla baja + panel sin desbordes en móvil. Escaneo automático sin desbordes en 320, 390, 844×390, 768, 1024, 1280×720 y 1920.
- "La vivienda": la foto suelta del baño con etiqueta encima pasa a composición de 2 fotos (baño + habitación) escalonadas, con el texto debajo.
- "Tu habitación": la lista pasa a 8 tarjetas de equipamiento (título + detalle), 4 por fila en ordenador, 2 en tablet y 1 en móvil.
- **Reserva simplificada** (decisión de la propietaria): fuera cuatrimestres y fechas libres ("Otro"). Solo 2 opciones: **Curso completo siguiente** (1 sep – 31 jul, principal, sale siempre aunque esté ocupada, indicando fechas libres) y **Resto del curso en marcha** (solo si queda libre desde hoy o desde una fecha hasta el 31 jul). Lógica en `BSL.options()` de `js/rooms.js`. Filtros de la web: "Curso AAAA/AA" y "Para entrar ya".
- Carrusel "Pasa y mira": la primera foto ya no queda pegada al borde (`scroll-padding-inline`).
- Quitado "Hospital Virgen del Rocío · Reina Mercedes" del panel de tiempos.
- Botón del mapa → Google Maps de la casa (`https://maps.app.goo.gl/VNDkkathCcGhzhDj8`).
- **"Solo chicas estudiantes" siempre visible**: etiqueta fija en la barra superior (todas las pantallas), también en la ventana de reserva, y el mensaje de WhatsApp añade "Soy estudiante".
- Publicado en Vercel: `bsl-web.vercel.app` (proyecto creado por la propietaria desde vercel.com/new; el conector de Claude no tiene permiso para crear/editar proyectos).
- Arreglo: la portada fija ("entrar en la casa") dejaba un hueco vacío porque `overflow-x:hidden` en `html` + `body` rompía `position:sticky`. Ahora solo en `body` con `overflow-x:clip`. **No volver a poner overflow en `html`.**
- WhatsApp activo (+34 672 338 922) en el botón flotante, la reserva y el formulario. Enlace discreto "Admin" en el pie → `g-a29a9962d7b2.html` (antes admin.html; sin enlace en la web y con noindex), con usuario + clave (solo hash SHA-256 en el código; quitada la pista de la clave demo).
- **Habitaciones en carrusel** (antes lista/cuadrícula larga): tarjetas de 290 px que se deslizan, puntos para saber por cuál vas, flechas en ordenador y arrastre con ratón.
- **Datos compartidos en Vercel (sin base de datos)**: almacén Vercel Blob `bsl-web-blob` (privado, iad1) conectado al proyecto. Funciones en `api/`: `datos` (GET leer / POST guardar), `subir` (fotos JPG), `foto` (servir fotos), `login` (usuario+clave → sesión firmada de 12 h), `estado` (diagnóstico). Autenticación con OIDC de Vercel (`BLOB_STORE_ID`), sin token.
- El panel guarda para todos; si no hay servidor (vista previa local) usa el navegador como respaldo. Probado con un servidor local que imita Vercel + almacén en memoria.
- Qué incluyen los gastos (agua, luz, fibra + wifi, limpieza semanal de zonas comunes, mantenimiento y reparaciones): en la ventana de reserva, la ficha, las tarjetas, el mensaje de WhatsApp y Condiciones.
- Para las madres/familias: frase de portada ("solo para chicas estudiantes, en su mayoría de la Universidad Loyola y de la Pablo de Olavide") + bloque "Para las familias · Tu hija, en una casa tranquila y segura" con 4 tarjetas (solo chicas, zona segura, cerradura, casa cuidada).
- **Panel de gestión completo** (`js/gestion.js`, pestañas en `g-a29a9962d7b2.html` (antes admin.html; sin enlace en la web y con noindex)): Habitaciones · Inquilinas (ficha, contacto de emergencia, contratos) · Cobros (mensualidades prorrateadas + fianza generadas por contrato, marcar pagado con fecha y forma de pago, resumen del mes y vencidos) · Incidencias (dónde, quién avisa, estado, coste) · Ocupación (cuadro de habitaciones × meses del curso) · Ajustes (cursos visibles en la web, "Para entrar ya", copia de seguridad).
- Datos personales en `privado/gestion.json` del Blob vía `api/gestion` (solo con sesión). Los contratos escriben en la ocupación pública solo fechas (`origen: 'c:<id>'`), nunca nombres. Comprobado: la web pública no expone datos personales y `api/gestion` sin sesión da 401.
- Cursos visibles configurables: `BSL.visibleCourses(ajustes)`; opciones de reserva con claves `curso-AAAA` y `resto`.
- **Responsive del panel en iPhone**: el botón "Ocupada" del calendario compartía la clase `occ` con el cuadro de Ocupación (`min-width:720px`) y ensanchaba toda la página. Renombrado a `.occgrid`. Además: casillas de fecha a prueba de Safari (`appearance:none`), rejillas con `minmax(0,1fr)` y ajustes para pantallas de 320 px. **Lección: prefijar las clases nuevas para no chocar (ya pasó con `.bar` y `.occ`), y al escanear desbordes no dar por bueno lo que recorta el `body`.**
- Botón flotante "volver arriba" (flecha) encima del de WhatsApp; aparece al bajar.
- Paginación (10 por página; inquilinas 12) en Cobros, Inquilinas, Incidencias y en los cobros/incidencias de cada ficha. En móvil los cobros se ven como tarjetas (concepto + importe, vence · inquilina · habitación, estado + botón).
- **Fichas reales de las 8 habitaciones** (`FICHAS` en `js/rooms.js`): Azahar, Jazmín, Dalia, Azucena, Tulipán, Malva, Girasol 330 €, Margarita, con m² con decimales y camas 105/110/140. Se aplican solas: la web pública las muestra si el almacén aún tiene nombres genéricos, y el panel las guarda en el almacén la primera vez que se entra (marca `ajustes.fichas = true`, no se repite). No tocan fotos, equipamiento, gastos ni fechas. Camas admitidas: 90/105/110/120/135/140/150.
- Fotos nuevas: `salon-patio.jpg`, `cocina-planta-baja.jpg`, `cocina-planta-baja-2.jpg`, `cocina-planta-alta.jpg`. "La vivienda" pasa a 4 fotos escalonadas (baños, habitaciones, cocinas, salón). Galería con 9 fotos. Textos: 2 cocinas (una en cada planta), 4 baños (dos en cada planta), salón con salida al patio.
- **Pantalla vacía en iPhone al hacer scroll/recargar**: Safari dejaba de pintar capas por exceso de efectos. Quitadas las animaciones infinitas (brillo difuminado girando en el precio, aro del WhatsApp, estrellas), el `backdrop-filter` de la barra y de las ventanas, y el desenfoque del logo; la foto de la portada va en capa estable (`will-change`, ampliación 1,7× en vez de 2,15×) y `.stage` con `contain:paint` y fondo. **Lección: en iOS evitar animaciones infinitas, `filter:blur` grandes y `backdrop-filter`.**
- Sección comparativa **"BSL o residencia · Vivir como en casa por menos de la mitad"** tras "Para las familias": 8 filas (precio 330 vs desde 800, ubicación, solo chicas vs mixtas, día a día andando, estudio/biblioteca 24 h, 2 cocinas vs comedor, espacio 205 m² + azoteas, trato cercano) con nota de precios orientativos.

## Cómo preparar cambios de datos (Claude no puede escribir en el almacén desde la sesión)
La red de la sesión bloquea `bsl-web.vercel.app`, así que los cambios de datos se preparan en **`api/_cambios.js`** (privado: solo se sirve con sesión por `api/cambios.js`, puede llevar datos personales). Al entrar al panel, la propietaria ve **"Cambios preparados por Claude"** con Aplicar / Descartar, uno a uno.
- Cada cambio: `{ id: 'AAAA-MM-DD-n' (único, nunca reutilizar), fecha, resumen, ops: [...] }`. Tipos de operación documentados en la cabecera de `api/_cambios.js` (habitacion, intervalo, inquilina, contrato, fin-contrato, cobro-pagado, incidencia, ajustes).
- Se aplica todo o nada (si una operación falla, se deshace y queda pendiente con el motivo). Lo aplicado/descartado queda registrado en `gestion.cambios`, así que los cambios ya resueltos pueden quedarse en el archivo o borrarse.
- Antes de preparar un cambio, leer el estado actual con `web_fetch_vercel_url` de `/api/datos` (público, sin datos personales). Los datos personales (`/api/gestion`) no se pueden leer desde la sesión.
- Calendario de cada habitación: el formulario de "añadir intervalo" pasa a **asistente por pasos** (1 ¿Ocupada o libre? → 2 ¿Qué fechas? curso completo / desde un día hasta fin de curso / otras → 3 fechas si hace falta → resumen en una frase + Guardar). Pulsar un mes del cuadro rellena "otras fechas" con ese mes.

### 2026-10-14 — Copia nocturna en el Blob
- `api/copia.js` + cron en `vercel.json` (02:00 UTC ≈ 3-4 h en España): copia todos los `.json` del almacén a `copias/AAAA-MM-DD/` (se guardan 30 días) y archiva una vez cada foto/documento en `copias/archivos/`. Solo una copia por día aunque se llame varias veces. Si se define `CRON_SECRET` en Vercel, el cron lo usa; si no, se admite el `user-agent` `vercel-cron/`.
- Panel → Ajustes → «Copias automáticas»: lista de días con descarga (mismo formato que `_COPIA_RESTAURAR.json`) y botón «Hacer copia ahora» (solo admin).

### 2026-10-27 — Páginas de sección con URL propia
- **Fuente única: `tools/generar_paginas.py`.** Genera `habitaciones.html` (→ `/habitaciones`), `404.html`, `css/bsl.css` y `sitemap.xml`. Cabecera, pie, botón de contacto (bloque `/* MARCO:fab */` de `index.html`), selector de idiomas y estilos se copian de `index.html`: **si cambias la portada, vuelve a ejecutar el script**. No editar a mano los HTML generados.
- Precios, m², cama, equipamiento, fotos y disponibilidad: el script los pone desde `/api/datos` (o `tools/datos-publicos.json` sin red) y `js/seccion.js` los actualiza en directo. El script también refresca en `index.html` los valores de respaldo («Desde N €», camas, descripción para buscadores).
- Reglas de contenido (no duplicar): las páginas se escriben, no se copian de la portada. Medir con `node tools/medir_duplicados.mjs <url-base> /habitaciones` (8 palabras; copiado ≤ 10 %, propio ≥ 50 %, ≥ 500 palabras propias). No inventar datos.
- `vercel.json` con `cleanUrls`: las URLs van sin `.html` (el panel queda en `/g-a29a9962d7b2`). `/?reservar=hN` abre la reserva de esa habitación en la portada.
- **Cada vez que se cree o cambie una página pública: Search Console → Sitemaps → reenviar `sitemap.xml`** y pedir indexación de la URL. Sin eso Google puede tardar meses en enterarse.
- Páginas publicadas: `/habitaciones`, `/la-casa`, `/ubicacion`, `/precios-y-condiciones` (datos de la web + respuestas de la propietaria del 27/10: 1 lavadora y 1 secadora, fibra 1 Gb Digi, limpieza los jueves, normas, pago del 1 al 5, estancia mínima 1 semestre según habitación, visitas o vídeos, justificante del centro; línea 5 hasta la Olavide según web de la UPO). Medición: 0 % copiado de la portada; propias 1422 / 783 / 577 / 677 palabras. «Fotos» sigue como ancla de la portada (galería sin texto; sus fotos ya están en /la-casa). La portada enlaza cada una desde el final de su sección (`.ix-more`).
- Menú de la cabecera: en escritorio enlaza a las páginas (La casa, Fotos → ancla, Habitaciones, Ubicación, Precios); en móvil, botón ☰ (`.mn-btn` / `.mn-panel`, `js/menu.js`) con las mismas secciones y la actual resaltada. Está en `index.html` y el generador lo copia a las páginas.

### 2026-11-25 — Acceso al panel con Google Authenticator
- Aviso de Google de contraseña comprometida → acceso en dos pasos. `api/_lib.js`: `privado/acceso.json` del Blob guarda por rol (`admin`, `lectura`) usuario, clave con **scrypt**, secreto **TOTP** (Google Authenticator, RFC 6238) y SHA-256 de 8 códigos de emergencia; también el **secreto de firma de sesiones** (al cambiar clave o activar/quitar el código se genera otro → se cierran todas las sesiones). Mientras una cuenta no tenga clave propia, vale la de siempre (hash en `_lib.js`).
- `isAuthed`/`canWrite` son **async** (`await`) en todas las funciones. `api/login`: clave → `{need2fa:true}` → clave + código (o código de emergencia, de un solo uso); bloqueo a los 10 códigos fallidos en 15 min.
- Panel → Ajustes → «Acceso y seguridad» (solo admin): cambiar usuario y clave, activar Authenticator con QR (`js/vendor/qrcode-generator.js`, MIT) para cada cuenta, códigos de emergencia nuevos y quitar.
- **Clave olvidada (admin):** crear en Vercel la variable `BSL_RECUPERAR_CLAVE` (mín. 10 caracteres) y volver a publicar. Sirve como clave del administrador solo si tiene Authenticator (el código sigue siendo obligatorio). Ajustes avisa mientras está activa; después se cambia la clave en Ajustes y se **borra la variable**.
