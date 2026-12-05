/**
 * La hoja de la ficha: cómo se abre y se cierra. En estrecho sube y baja (flecha o deslizando); en
 * ancho es la columna lateral, que arranca RECOGIDA y aparece con la flecha o bajando con la rueda.
 * Cuál de las dos toca lo dice el CSS (`--lateral`), que es quien conoce el ancho del contenedor.
 */

/** Píxeles de arrastre a partir de los cuales es un gesto y no un dedo que tiembla. */
const GESTO = 40;
/** Recorrido de rueda, en píxeles, para traer el panel: un roce del panel táctil no basta. */
const RUEDA = 60;
/** Si la columna lateral se dejó abierta. De la sesión, no de los datos del visitante. */
const CLAVE = 'befit.panel';
const recordada = (): boolean => { try { return sessionStorage.getItem(CLAVE) === '1'; } catch { return false; } };
const recordar = (si: boolean): void => { try { sessionStorage.setItem(CLAVE, si ? '1' : '0'); } catch {} };

export function montarPanel(ficha: HTMLElement): void {
  const hoja = ficha.querySelector<HTMLElement>('.hoja')!;
  const asa = hoja.querySelector<HTMLButtonElement>('.asa')!;
  const cuerpo = hoja.querySelector<HTMLElement>('.cuerpo')!;
  const lateral = () => getComputedStyle(asa).getPropertyValue('--lateral').trim() === '1';
  const abierta = () => (lateral() ? !ficha.classList.contains('recogida') : ficha.classList.contains('abierta'));
  const anunciar = () => asa.setAttribute('aria-expanded', String(abierta()));
  const poner = (si: boolean) => {
    if (lateral()) { ficha.classList.toggle('recogida', !si); recordar(si); }
    else ficha.classList.toggle('abierta', si);
    anunciar();
  };

  asa.addEventListener('click', () => poner(!abierta()));
  // Solo cuenta en ancho (lo dice el CSS), así que se pone ya: al ensanchar la ventana, vale.
  ficha.classList.toggle('recogida', !recordada());
  anunciar();
  // Al girar el móvil o ensanchar la ventana, «abierta» pasa a significar la otra cosa.
  new ResizeObserver(anunciar).observe(ficha);

  // Bajar con la rueda en cualquier punto de la ficha trae el contenido; abierta, la rueda es del
  // texto y aquí no se toca. Con Ctrl es el zoom del navegador.
  let bajado = 0;
  let ultima = 0;
  ficha.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.deltaY <= 0 || abierta()) { bajado = 0; return; }
    if (e.timeStamp - ultima > 300) bajado = 0;
    ultima = e.timeStamp;
    // Firefox puede contar en líneas y no en píxeles.
    bajado += e.deltaY * (e.deltaMode === 1 ? 20 : 1);
    if (bajado >= RUEDA) { bajado = 0; poner(true); }
  }, { passive: true });

  let desde: { y: number; arriba: boolean } | null = null;
  hoja.addEventListener('touchstart', (e) => {
    // Con el texto a medio leer, bajar el dedo es volver arriba, no cerrar la hoja.
    desde = e.touches.length === 1 ? { y: e.touches[0]!.clientY, arriba: !cuerpo.contains(e.target as Node) || cuerpo.scrollTop <= 0 } : null;
  }, { passive: true });
  hoja.addEventListener('touchend', (e) => {
    if (!desde || lateral()) return;
    const dy = e.changedTouches[0]!.clientY - desde.y;
    if (dy < -GESTO && !abierta()) poner(true);
    else if (dy > GESTO && abierta() && desde.arriba) poner(false);
    desde = null;
  }, { passive: true });
}
