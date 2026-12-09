/**
 * La hoja de la ficha: cómo se abre y se cierra. En estrecho sube y baja (flecha o deslizando); en
 * ancho es la columna lateral, que arranca RECOGIDA y aparece con la flecha o bajando con la rueda.
 * Cuál de las dos toca lo dice el CSS (`--lateral`), que es quien conoce el ancho del contenedor.
 */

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
   * El gesto, como en las hojas de los mapas: la hoja SIGUE AL DEDO (pointer events) y al soltar se
   * encaja abierta o cerrada según la distancia o la velocidad. Sirve desde el asa, la cabecera y el
   * bloque del entreno; el texto desplegable se lee y se desplaza con el dedo, así que ahí no se
   * arrastra: bajar desde el texto solo cierra si YA estaba arriba del todo (más abajo).
   *
   * Mientras se arrastra, la hoja deja el flujo (`.arrastrando`, en `estilos/app.css`) y solo se le
   * cambia `translate`: no se vuelve a maquetar nada y el maniquí no cambia de tamaño. La escena
   * conserva su alto con un relleno inferior igual al de la hoja plegada. Al encajar se pone la clase
   * de verdad (`abierta`/`llena`) o se deja como estaba.
   */
  const reducido = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Dónde queda el borde de arriba de la hoja plegada, en la ventana: de donde parte y a donde vuelve. */
  let cierreY = 0;
  const medirCierre = (): void => {
    if (!lateral() && !ficha.classList.contains('llena') && !ficha.classList.contains('arrastrando')) cierreY = hoja.getBoundingClientRect().top;
  };
  medirCierre();
  new ResizeObserver(medirCierre).observe(ficha);

  type Arrastre = { id: number; x0: number; y0: number; activo: boolean; desdeAbierta: boolean; recorrido: number; y: number; ultimoY: number; ultimoT: number; v: number };
  let arr: Arrastre | null = null;
  /** Tras arrastrar no debe llegar el clic del asa (o del botón del entreno) que cierra el gesto. */
  let arrastrado = false;
  hoja.addEventListener('click', (e) => {
    if (!arrastrado) return;
    arrastrado = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);

  const poner_y = (y: number): void => { hoja.style.translate = `0 ${y}px`; };
  const limpiar = (): void => {
    ficha.classList.remove('arrastrando', 'encajando');
    hoja.style.translate = '';
    ficha.style.paddingBottom = '';
  };

  const empezar = (a: Arrastre): void => {
    a.activo = true;
    arrastrado = true;
    a.desdeAbierta = abierta();
    if (!a.desdeAbierta) {
      medirCierre();
      ficha.style.paddingBottom = `${hoja.offsetHeight}px`;
    }
    ficha.classList.add('arrastrando');
    const tope = ficha.getBoundingClientRect().top;
    a.recorrido = Math.max(60, cierreY - tope);
    a.y = a.desdeAbierta ? 0 : a.recorrido;
    poner_y(a.y);
    hoja.setPointerCapture(a.id);
  };

  const encajar = (abrir: boolean): void => {
    if (!arr) return;
    const { recorrido, desdeAbierta } = arr;
    arr = null;
    const fin = (): void => {
      limpiar();
      if (abrir !== desdeAbierta) poner(abrir);
    };
    const destino = abrir ? 0 : recorrido;
    if (reducido() || Math.abs(destino - (hoja.getBoundingClientRect().top - ficha.getBoundingClientRect().top)) < 2) { fin(); return; }
    ficha.classList.add('encajando');
    poner_y(destino);
    let hecho = false;
    const una = (): void => { if (hecho) return; hecho = true; hoja.removeEventListener('transitionend', una); fin(); };
    hoja.addEventListener('transitionend', una);
    setTimeout(una, 450);
  };

  hoja.addEventListener('pointerdown', (e) => {
    arrastrado = false;
    const objetivo = e.target as Element;
    if (lateral() || !e.isPrimary || e.button !== 0 || ficha.classList.contains('arrastrando')) return;
    if (cuerpo.contains(objetivo) || objetivo.closest('input, select, textarea')) return;
    arr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, activo: false, desdeAbierta: false, recorrido: 0, y: 0, ultimoY: e.clientY, ultimoT: e.timeStamp, v: 0 };
  });
  hoja.addEventListener('pointermove', (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    const dy = e.clientY - arr.y0;
    if (!arr.activo) {
      if (Math.abs(dy) < 8 && Math.abs(e.clientX - arr.x0) < 8) return;
      // Horizontal, o en el sentido que no existe (abierta no sube más, cerrada no baja): no es de la hoja.
      if (Math.abs(e.clientX - arr.x0) > Math.abs(dy) || (abierta() ? dy < 0 : dy > 0)) { arr = null; return; }
      empezar(arr);
    }
    const base = arr.desdeAbierta ? 0 : arr.recorrido;
    arr.y = Math.min(arr.recorrido, Math.max(0, base + (e.clientY - arr.y0)));
    poner_y(arr.y);
    // Velocidad suavizada (px/ms, positiva hacia abajo): un tirón corto también cuenta.
    const dt = e.timeStamp - arr.ultimoT;
    if (dt > 0) arr.v = 0.6 * ((e.clientY - arr.ultimoY) / dt) + 0.4 * arr.v;
    arr.ultimoY = e.clientY;
    arr.ultimoT = e.timeStamp;
  });
  const soltar = (e: PointerEvent): void => {
    if (!arr || e.pointerId !== arr.id) return;
    if (!arr.activo) { arr = null; return; }
    const recorrido = Math.abs(arr.y - (arr.desdeAbierta ? 0 : arr.recorrido));
    const umbral = Math.min(arr.recorrido * 0.3, 90);
    const rapido = Math.abs(arr.v) > 0.4 && recorrido >= 16;
    const mueve = recorrido >= umbral || (rapido && (arr.v > 0) === arr.desdeAbierta);
    // Si el gesto no llega al umbral, la hoja vuelve adonde estaba; si llega, cambia de estado.
    encajar(arr.desdeAbierta ? !mueve : mueve);
  };
  hoja.addEventListener('pointerup', soltar);
  hoja.addEventListener('pointercancel', (e) => {
    if (arr?.activo && e.pointerId === arr.id) encajar(arr.desdeAbierta);
    else arr = null;
  });

  // Teclado: el asa ya es un botón (Intro y Espacio); las flechas hacen lo que dibuja su flecha, y
  // Escape repliega la hoja abierta y devuelve el foco al asa.
  hoja.addEventListener('keydown', (e) => {
    if (lateral()) return;
    if (e.key === 'ArrowUp' && e.target === asa && !abierta()) { e.preventDefault(); poner(true); }
    else if (e.key === 'ArrowDown' && e.target === asa && abierta()) { e.preventDefault(); poner(false); }
    else if (e.key === 'Escape' && abierta()) { e.preventDefault(); poner(false); asa.focus(); }
  });

  // Desde el texto, el dedo no sigue la hoja (lo está leyendo): bajar desde arriba del todo, con
  // recorrido de sobra, la repliega. Con el texto a medio leer —o con la inercia— no hace nada.
  let desde: { x: number; y: number; arriba: boolean } | null = null;
  cuerpo.addEventListener('touchstart', (e) => {
    desde = e.touches.length === 1
      ? { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY, arriba: cuerpo.scrollTop <= 0 }
      : null;
  }, { passive: true });
  cuerpo.addEventListener('touchcancel', () => { desde = null; }, { passive: true });
  cuerpo.addEventListener('touchend', (e) => {
    if (!desde || lateral()) return;
    const dx = e.changedTouches[0]!.clientX - desde.x;
    const dy = e.changedTouches[0]!.clientY - desde.y;
    if (Math.abs(dy) > Math.abs(dx) && dy > GESTO_TEXTO && abierta() && desde.arriba && cuerpo.scrollTop <= 0) poner(false);
    desde = null;
  }, { passive: true });
}
