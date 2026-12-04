/**
 * La hoja de la ficha: cómo se abre y se cierra. En estrecho sube y baja (flecha o deslizando); en
 * ancho es la columna lateral, que se recoge con la flecha y vuelve con ella o con la rueda.
 * Cuál de las dos toca lo dice el CSS (`--lateral`), que es quien conoce el ancho del contenedor.
 */

/** Píxeles de arrastre a partir de los cuales es un gesto y no un dedo que tiembla. */
const GESTO = 40;

export function montarPanel(ficha: HTMLElement): void {
  const hoja = ficha.querySelector<HTMLElement>('.hoja')!;
  const asa = hoja.querySelector<HTMLButtonElement>('.asa')!;
  const cuerpo = hoja.querySelector<HTMLElement>('.cuerpo')!;
  const lateral = () => getComputedStyle(asa).getPropertyValue('--lateral').trim() === '1';
  const abierta = () => (lateral() ? !ficha.classList.contains('recogida') : ficha.classList.contains('abierta'));
  const anunciar = () => asa.setAttribute('aria-expanded', String(abierta()));
  const poner = (si: boolean) => {
    if (lateral()) ficha.classList.toggle('recogida', !si);
    else ficha.classList.toggle('abierta', si);
    anunciar();
  };

  asa.addEventListener('click', () => poner(!abierta()));
  anunciar();
  // Al girar el móvil o ensanchar la ventana, «abierta» pasa a significar la otra cosa.
  new ResizeObserver(anunciar).observe(ficha);

  // Bajar con la rueda en cualquier punto de la ficha trae el contenido. Con Ctrl es el zoom del
  // navegador, que no se toca.
  ficha.addEventListener('wheel', (e) => { if (e.deltaY > 0 && !e.ctrlKey && !abierta()) poner(true); }, { passive: true });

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
