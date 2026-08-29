# Contexto del Proyecto: Portafolio de Leonardo Diaz Delgado

Este documento está diseñado para proveer contexto técnico a futuras IAs que trabajen en este repositorio.

## 1. Descripción General
Este es un portafolio web altamente interactivo para Leonardo Diaz Delgado. Está diseñado para ofrecer una experiencia similar a una presentación de Apple ("Apple-style presentation"), utilizando scroll-jacking, transiciones de cortina (curtain transitions), y un rendimiento rigurosamente optimizado a 60 FPS.

**Arquitectura:**
- **HTML5 Puro / CSS3 / Vanilla JavaScript** (Sin frameworks como React o Vue).
- **Zero-Dependency**: No usa librerías externas (ni GSAP, ni Three.js), todo está construido con la API nativa del DOM, IntersectionObserver, WebGL nativo, y RequestAnimationFrame.
- **Single Page Application (SPA)**: Todo el contenido vive en `index.html`.

## 2. Sistema de Modos (Día y Noche)
El portafolio soporta `Light Mode` (Golden Sunny Day) y `Dark Mode` (Cosmic Obsidian Night).
El cambio se gestiona añadiendo el atributo `data-theme="light"` o `data-theme="dark"` a la etiqueta `<html>`.

Las variables de CSS se administran en `:root` para el modo oscuro (por defecto) y se sobreescriben en `[data-theme="light"]`.
- `var(--c-bg)` y `var(--surface-raised)` son cruciales.
- El modo de día usa colores soleados (crema, dorado, cielo azul), y el modo noche usa tonos profundos (obsidiana, navy, acentos glow).
- Los elementos del paisaje cambian de acuerdo al modo: el sol vs la luna, cielos estrellados vs nubes de día, y las crestas del terreno.

## 3. Motor de Scroll-Jacking y "Stacking Deck" (Cortinas)
El núcleo de la experiencia visual es cómo las secciones se apilan una sobre otra al scrollear (efecto de baraja de cartas).
Las siguientes secciones utilizan `position: sticky; top: 0;` (o calculadas dinámicamente) y un `z-index` incremental para deslizarse unas sobre otras:

- `.hero` (z-index: 1)
- `.featured-work` (z-index: 10)
- `.showcase-section` (z-index: 11)
- `.testimonials` (z-index: 12)
- `.playground-section` (z-index: 13)
- `.contact-section` (z-index: 14, aunque puede usar `relative` si es la última y solo se desliza sobre la anterior).

**Gestión en JS (`js/main.js`):**
La función `updatePins()` calcula dinámicamente la posición de pinneado para secciones más altas que el viewport usando:
`sec.style.top = Math.min(0, window.innerHeight - sec.offsetHeight) + "px";`
Esto permite que el usuario lea toda la sección antes de que se bloquee y la siguiente sección comience a cubrirla. También se inyectan `divs` negros (`fwShade`, `scShade`, `testiShade`, `labShade`) con `opacity` dinámica basada en el scroll para oscurecer la sección inferior mientras la superior la cubre.

## 4. Reproductores de Audio
- Hay un gran reproductor de música en el Hero (`.hero-sleek-player`).
- Al bajar (cuando el Hero sale de vista), aparece un pequeño reproductor flotante estilo Spotify (`.spotify-player`).
- **Lógica Crítica:** El reproductor pequeño es *arrastrable*. Si el usuario lo arrastra (usando eventos pointer) se le inyectan estilos inline (`left`, `top`). Cuando el usuario regresa al top de la página, el reproductor pequeño se oculta. Para evitar bugs (e.g. dos reproductores visibles), al des-acoplar (`remove('is-docked')`), JS limpia explícitamente esos estilos de posicionamiento inline para que regrese a su estado anclado normal.

## 5. Prevención de Costos de Render (Performance)
- Se evita el uso de `filter: blur()` sobre contenedores enormes para no colapsar el GPU. En su lugar, se inyectan divs de sombra u opacidad simple, o pseudo-elementos (`radial-gradient`) pre-renderizados.
- Todos los cálculos de scroll se agrupan en un ciclo optimizado usando `requestAnimationFrame` que separa las fases de lectura (`getBoundingClientRect`) de las fases de escritura (`style.transform`), evitando el "layout thrashing".

## 6. Integración de Terrenos (Crests)
Las transiciones entre secciones usan bordes orgánicos SVG/PNG (terrenos, montañas, pasto).
- Deben coincidir matemáticamente con el color del bloque inferior y superponerse al superior.
- Ejemplo: `.playground-section` (Lab) usa `var(--surface-raised)` para coincidir perfectamente con la sección de Testimonios subyacente. La transición al Contacto usa la imagen `footer-land.png` en el modo día.

**NOTAS PARA EL AGENTE:** Si un usuario reporta "el scroll se rompió" o "las secciones no se empalman", SIEMPRE verifica que las secciones clave tengan `position: sticky` y que `js/main.js` (la función `initScrollJackingStack`) esté aplicando `updatePins()` correctamente.
