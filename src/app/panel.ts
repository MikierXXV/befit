/**
 * La hoja de la ficha: cómo se abre y se cierra. En estrecho sube y baja (flecha o deslizando); en
 * ancho es la columna lateral, que arranca RECOGIDA y aparece con la flecha o bajando con la rueda.
 * Cuál de las dos toca lo dice el CSS (`--lateral`), que es quien conoce el ancho del contenedor.
 */

/** Píxeles de arrastre a partir de los cuales es un gesto y no un dedo que tiembla. */
const GESTO = 40;
/** El mismo, tirando desde el texto para replegar la hoja. */
const GESTO_TEXTO = 70;
/** Recorrido de rueda, en píxeles, para traer el panel: un roce del panel táctil no basta. */
const RUEDA = 60;
/** Si la columna lateral se dejó abierta. De la sesión, no de los datos del visitante. */
const CLAVE = 'befit.panel';
const guardada = (): string | null => { try { return sessionStorage.getItem(CLAVE); } catch { return null; } };
const recordar = (si: boolean): void => { try { sessionStorage.setItem(CLAVE, si ? '1' : '0'); } catch {} };

/**
 * `entreno`: en el modo entreno la columna arranca ABIERTA, porque lleva «Anterior» y «Siguiente».
 * Recogida no enseña nada más que el asa (antes asomaba el botón cortado por el borde); si el
 * visitante la recoge a propósito, se respeta en los ejercicios siguientes.
 */
export function montarPanel(ficha: HTMLElement, { entreno = false } = {}): void {
  const recordada = (): boolean => guardada() === '1' || (entreno && guardada() !== '0');
  const hoja = ficha.querySelector<HTMLElement>('.hoja')!;
  const asa = hoja.querySelector<HTMLButtonElement>('.asa')!;
  const cuerpo = hoja.querySelector<HTMLElement>('.cuerpo')!;
  const lateral = () => getComputedStyle(asa).getPropertyValue('--lateral').trim() === '1';
  const abierta = () => (lateral() ? !ficha.classList.contains('recogida') : ficha.classList.contains('abierta'));
  // `llena`: desplegada en estrecho, la hoja es toda la pantalla (`estilos/app.css`).
  const anunciar = () => {
    asa.setAttribute('aria-expanded', String(abierta()));
    ficha.classList.toggle('llena', abierta() && !lateral());
  };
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

  /*
   * El gesto, como en las hojas de los mapas: subiendo se despliega; bajando se repliega, pero desde
   * el texto solo si YA estaba arriba del todo al poner el dedo. Con el texto a medio leer (o aún con
   * la inercia), bajar el dedo es volver al principio y ahí se queda: sin rebotes.
   */
  let desde: { x: number; y: number; texto: boolean; arriba: boolean } | null = null;
  hoja.addEventListener('touchstart', (e) => {
    const texto = cuerpo.contains(e.target as Node);
    desde = e.touches.length === 1
      ? { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY, texto, arriba: !texto || cuerpo.scrollTop <= 0 }
      : null;
  }, { passive: true });
  hoja.addEventListener('touchcancel', () => { desde = null; }, { passive: true });
  hoja.addEventListener('touchend', (e) => {
    if (!desde || lateral()) return;
    const dx = e.changedTouches[0]!.clientX - desde.x;
    const dy = e.changedTouches[0]!.clientY - desde.y;
    const vertical = Math.abs(dy) > Math.abs(dx);
    if (vertical && dy < -GESTO && !abierta()) poner(true);
    // Desde el texto pide más recorrido: un dedo que solo recoloca la lectura no cierra nada.
    else if (vertical && dy > (desde.texto ? GESTO_TEXTO : GESTO) && abierta() && desde.arriba && cuerpo.scrollTop <= 0) poner(false);
    desde = null;
  }, { passive: true });
}
