/**
 * La pieza que el módulo `figura` aporta a una ficha: maniquí, controles y mapa muscular.
 *
 * Es el único punto de contacto con la app. La app no sabe de Three.js ni de poses: llama a
 * `montarFigura` y recibe algo con `destruir()`. Así el mismo módulo sirve a una app de catálogo y
 * a un sitio de contenido, que son variantes distintas de la plantilla.
 *
 * UN CONTEXTO WebGL VIVO: `destruir()` libera el renderer de verdad (ver visor.ts). La app lo llama
 * al salir de la ficha, y el presupuesto de auditar.mjs lo comprueba sobre el sitio compilado.
 */

import '../estilos/figura.css';
import { t } from '../app/textos';
import { pintarMapa, pintarMinimapa, porRol, type Rol } from './musculos';
import { crearVisor, vistasDe, type Movimiento, type Vista } from './visor';

interface Ficha {
  nombre: string;
  musculos?: Partial<Record<Rol, string[]>>;
}

export async function montarFigura(
  contenedor: HTMLElement,
  movimiento: unknown,
  ficha: Ficha,
): Promise<{ destruir(): void; retemar?(): void }> {
  const mov = movimiento as Movimiento;
  /*
   * `?cartel` congela la primera pose y esconde los controles: es como se saca la imagen fija del
   * catálogo (scripts/generar-carteles.mjs). Sin congelar, cada cartel salía en un punto distinto
   * del movimiento —uno arriba, otro a medio bajar— y la rejilla parecía un montón de fotos sueltas.
   * `?vista` elige desde dónde se mira, porque la vista buena para reproducir no siempre es la que
   * mejor identifica el ejercicio en una miniatura.
   */
  const parametros = new URLSearchParams(location.search);
  const cartel = parametros.has('cartel');
  if (cartel) {
    contenedor.classList.add('cartel');
    /*
     * Y la página entera sin fondo. `omitBackground` de Playwright solo recorta lo que el navegador
     * no ha pintado: con el `background` del body puesto, el PNG sale con el color del tema en el
     * que se generó, y esos carteles claros sobre el tema oscuro eran nueve rectángulos blancos.
     */
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
  }

  contenedor.innerHTML = `
    <div class="caja">
    <div class="escenario">
      <canvas class="lienzo" aria-label="${ficha.nombre}"></canvas>
      <!--
        La etapa NO va aquí como rótulo suelto: se enciende sobre la línea de tiempo, que es donde
        significa algo. Una palabra en una esquina dice en qué punto está; encendida sobre la línea
        dice además dónde cae ese punto dentro del ciclo y qué viene después.
        El aria-live va en la propia marca, para que un lector de pantalla siga anunciando el cambio.
      -->
      <!--
        LA FASE DEL MOVIMIENTO, EN UNA LÍNEA DE TIEMPO.

        Antes era una palabra suelta en una esquina del lienzo —«Abajo»— y no decía lo que de verdad
        se quiere saber: por dónde va el ciclo, cuánto falta para el punto bajo, y dónde estaba eso
        que acaba de pasar. Aquí las etapas están marcadas sobre la línea y el cursor va por ella.
        Y se puede arrastrar: parar el movimiento justo en el punto que interesa es media razón por
        la que alguien mira esto.

        Es un input de tipo range de verdad, no una barra dibujada: así se maneja con el teclado y
        lo anuncia un lector de pantalla sin escribir una línea para ello. (Y sin comillas
        invertidas en este comentario: está dentro de una plantilla de texto, donde una sola cierra
        la cadena. Ya costó un error de compilación una vez.)
      -->
      <div class="tiempo">
        <input class="cursor" type="range" min="0" max="1000" step="1" value="0"
               aria-label="${t('figura.fase')}" />
        <div class="etapas"></div>
      </div>
      <div class="controles">
        <button type="button" class="reproducir" data-accion="pausa" aria-pressed="false"
                aria-label="${t('figura.pausa')}"><span class="icono" aria-hidden="true"></span></button>
        <span class="grupo" role="group" aria-label="${t('figura.velocidad')}">
          <span class="rotulo">${t('figura.velocidad')}</span>
          <span class="segmentado">
            <button type="button" data-velocidad="0.5">½×</button>
            <button type="button" data-velocidad="1" aria-pressed="true">1×</button>
          </span>
        </span>
        <span class="grupo vistas" role="group" aria-label="${t('figura.vista')}">
          <span class="rotulo">${t('figura.vista')}</span>
          <span class="segmentado"></span>
        </span>
      </div>
    </div>
    <div class="musculos">
      <h2>${t('figura.musculos')}</h2>
      <div class="mapas"></div>
      <ul class="leyenda"></ul>
    </div>
    </div>`;

  /*
   * Las marcas son las poses que llevan etiqueta, y solo esas: una pose intermedia sin nombre no es
   * un hito del movimiento, es un fotograma de paso. La etiqueta es una CLAVE, no texto: el
   * movimiento es común a los dos idiomas y la traducción vive en ui.json.
   */
  const hitos = (mov.poses as Array<{ t: number; etiqueta?: string }>).filter((x) => x.etiqueta);
  contenedor.querySelector('.etapas')!.innerHTML = hitos
    // Solo se alinean por dentro las que caen de verdad en un extremo del ciclo. Con `:last-child`,
    // «CONTRAÍDO» en t=0,5 —la última etiqueta del remo con barra— se iba entera a la izquierda de
    // su marca y chocaba con «ESTIRADO».
    .map((x) => `<span style="--t: ${x.t}" class="${x.t <= 0.1 ? 'inicio' : x.t >= 0.9 ? 'final' : ''}" data-clave="${x.etiqueta}" aria-live="polite">${t(`figura.etapas.${x.etiqueta}`)}</span>`)
    .join('');

  const lienzo = contenedor.querySelector<HTMLCanvasElement>('.lienzo')!;
  const grupoVistas = contenedor.querySelector('.vistas')!;
  // El cartel puede pedir su propia vista: un cuerpo tumbado, de tres cuartos, sale ancho y diminuto en un cartel vertical.
  let vista: Vista = (cartel && mov.cartel?.vista) || (parametros.get('vista') as Vista) || mov.camara.vista;
  // Se conserva el rótulo del grupo al rellenarlo con los botones de vista.
  const segmentoVistas = grupoVistas.querySelector('.segmentado')!;
  segmentoVistas.replaceChildren(...vistasDe(mov).map((v) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.vista = v;
    b.textContent = t(`figura.vistas.${v}`);
    b.setAttribute('aria-pressed', String(v === vista));
    return b;
  }));
  pintarMapa(contenedor.querySelector<HTMLElement>('.mapas')!, ficha.musculos ?? {});
  // B07: la leyenda dice qué músculos tiene cada papel; el tono del color solo no bastaba.
  contenedor.querySelector('.leyenda')!.innerHTML = porRol(ficha.musculos ?? {})
    .map(({ rol, texto }) => `<li><span class="muestra ${rol}" aria-hidden="true"></span><span>${texto}</span></li>`).join('');
  /*
   * De dónde salen los roles, dicho una vez y en todas las fichas. Sin esta línea, un reparto de
   * manual puesto al lado de una fuente de electromiografía se lee como si fuera una medición, y
   * ninguna ficha lo desmiente salvo la que se acordó de escribirlo en su texto.
   */
  contenedor.querySelector('.musculos')!.insertAdjacentHTML('beforeend',
    `<p class="nota-roles">${t('figura.roles_origen')}</p>`);

  /*
   * El mapa muscular va donde la página le haga sitio: en la ficha fija, dentro del panel, para que
   * la escena sea solo escena. Sin ranura —«Hoy», la plantilla base— se queda bajo el maniquí.
   */
  const mapaMuscular = contenedor.querySelector<HTMLElement>('.musculos')!;
  contenedor.closest('.ficha')?.querySelector('.musculos-ranura')?.replaceChildren(mapaMuscular);

  /*
   * El minimapa: las dos siluetas con solo los principales, en la cabecera de la hoja, que es lo que
   * se ve plegada. Tocarlo trae el mapa completo: despliega la hoja si estaba plegada y baja hasta él.
   * Vive aquí, en el trozo perezoso de la ficha, y no en el JS crítico.
   */
  let minimapa: HTMLButtonElement | undefined;
  const cabecera = contenedor.closest('.ficha')?.querySelector<HTMLElement>('.hoja header');
  if (cabecera && !cartel) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'minimapa';
    const nombres = pintarMinimapa(boton, ficha.musculos ?? {});
    if (nombres.length) {
      boton.setAttribute('aria-label', t('figura.trabaja').replace('{v}', nombres.join(', ')));
      boton.addEventListener('click', () => {
        const asa = cabecera.closest('.hoja')!.querySelector<HTMLButtonElement>('.asa')!;
        if (asa.getAttribute('aria-expanded') !== 'true') asa.click();
        mapaMuscular.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
      cabecera.append(boton);
      minimapa = boton;
    }
  }

  let visor: Awaited<ReturnType<typeof crearVisor>>;
  try {
    visor = await crearVisor(lienzo, ficha.musculos);
    visor.cargar(mov);
  } catch {
    const escena = contenedor.querySelector<HTMLElement>('.escenario')!;
    let otro: { destruir(): void; retemar?(): void } | null = null;
    let fuera = false;
    escena.innerHTML = `<div class="sin-3d" role="alert"><p>${t('figura.sin_3d')}</p>
      <button type="button" class="boton">${t('ui.reintentar')}</button></div>`;
    const soltar = (): void => {
      contenedor.replaceChildren();
      mapaMuscular.remove();
      minimapa?.remove();
    };
    escena.querySelector('button')!.addEventListener('click', () => {
      soltar();
      void montarFigura(contenedor, movimiento, ficha).then((m) => { if (fuera) m.destruir(); else otro = m; });
    });
    return {
      destruir() { fuera = true; if (otro) otro.destruir(); else soltar(); },
      retemar() { otro?.retemar?.(); },
    };
  }

  // Interruptor del tinte muscular: solo si hay algo que señalar en el maniquí.
  if (visor.hayTinte) {
    contenedor.querySelector('.controles')!.insertAdjacentHTML('beforeend',
      `<span class="grupo tinte"><button type="button" data-tinte aria-pressed="true">${t('figura.tinte')}</button></span>`);
  }

  /*
   * El lado. El movimiento declara el que hace el maniquí (`lado`) y la ficha lo rotula; «ver el
   * otro lado» espeja el lienzo con CSS, que es gratis y exacto, en vez de duplicar la animación.
   */
  if (mov.lado && !cartel) {
    const rotulo = document.createElement('span');
    rotulo.className = 'lado-rotulo';
    rotulo.setAttribute('aria-live', 'polite');
    contenedor.querySelector('.escenario')!.append(rotulo);
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.dataset.espejo = '';
    boton.setAttribute('aria-pressed', 'false');
    boton.textContent = t('figura.lado.otro');
    const grupo = document.createElement('span');
    grupo.className = 'grupo';
    grupo.append(boton);
    contenedor.querySelector('.controles')!.append(grupo);
    const pintarLado = (espejo: boolean): void => {
      const lado = espejo ? (mov.lado === 'd' ? 'i' : 'd') : mov.lado!;
      rotulo.textContent = t(`figura.lado.${mov.lado_rotulo ? `${mov.lado_rotulo}_` : ''}${lado}`);
      lienzo.classList.toggle('espejo', espejo);
      boton.setAttribute('aria-pressed', String(espejo));
    };
    pintarLado(false);
    boton.addEventListener('click', () => pintarLado(boton.getAttribute('aria-pressed') !== 'true'));
  }

  let velocidad = 1;
  let pausado = cartel || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reproducir = contenedor.querySelector<HTMLButtonElement>('.reproducir')!;
  const rotularPausa = (): void => {
    reproducir.setAttribute('aria-label', t(pausado ? 'figura.seguir' : 'figura.pausa'));
    reproducir.setAttribute('aria-pressed', String(pausado));
  };
  rotularPausa();
  // El cartel se saca del punto que el movimiento diga, no siempre del principio.
  let fase = cartel ? (mov.cartel?.fase ?? 0) : 0;
  let claveAnterior: string | undefined;
  let anterior = performance.now();
  let animacion = 0;
  const marcas = [...contenedor.querySelectorAll<HTMLElement>('.etapas span')];
  const cursor = contenedor.querySelector<HTMLInputElement>('.cursor')!;

  /*
   * Dos filas de rótulos cuando no caben en una. Cada rótulo va en el punto del ciclo de su pose, y
   * en el móvil dos poses cercanas dejaban las palabras encima unas de otras: «RECOGIDO» y
   * «EXTENDIDO» en el bicho muerto, «ABAJO» y «ARRIBA» en el hollow hold, y en inglés hasta las
   * dominadas. Se reparten en orden: cada uno va a la primera fila donde no pisa al anterior. Se mide
   * en el navegador porque depende del ancho y del idioma, y se repite si cambia el ancho.
   */
  const filaEtapas = contenedor.querySelector<HTMLElement>('.etapas')!;
  const HUECO = 8;
  function colocarEtapas(): void {
    for (const m of marcas) m.classList.remove('segunda');
    // Todas medidas como la encendida, que va en seminegrita y es más ancha: si no, dos que cabían
    // justas se pisaban al encenderse una.
    filaEtapas.classList.add('midiendo');
    let finPrimera = -Infinity;
    for (const m of [...marcas].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)) {
      const r = m.getBoundingClientRect();
      if (r.left >= finPrimera + HUECO) finPrimera = r.right;
      else m.classList.add('segunda');
    }
    filaEtapas.classList.remove('midiendo');
    filaEtapas.classList.toggle('dos-filas', marcas.some((m) => m.classList.contains('segunda')));
  }
  const observador = new ResizeObserver(colocarEtapas);
  observador.observe(filaEtapas);
  // Y otra vez con la fuente ya cargada: medidos con la de respaldo, más estrecha, «SOSTENER» y
  // «TOQUE» cabían en una fila y con la buena se pisaban, sin que cambiara ningún ancho.
  void document.fonts.ready.then(colocarEtapas);

  cursor.addEventListener('input', () => {
    fase = Number(cursor.value) / 1000;
    /*
     * Arrastrar PARA el movimiento. Si siguiera corriendo, el bucle devolvería el cursor a su sitio
     * en el siguiente fotograma y sería imposible dejarlo donde uno quiere: se pelean los dos.
     */
    pausado = true;
    rotularPausa();
    visor.posar(fase);
    visor.pintar(vista, lienzo.clientWidth, lienzo.clientHeight);
  });

  contenedor.querySelector('.controles')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.accion === 'pausa') {
      pausado = !pausado;
      /*
       * El icono lo dibuja el CSS a partir de `aria-pressed`, y la palabra vive en la etiqueta
       * accesible. Con el texto dentro, el botón cambiaba de ancho al pulsarlo —«Pausa» y «Seguir»
       * no miden lo mismo— y la fila de controles daba un salto lateral cada vez.
       */
      rotularPausa();
    }
    if (b.dataset.velocidad) {
      velocidad = Number(b.dataset.velocidad);
      b.parentElement!.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }
    if (b.dataset.tinte !== undefined) {
      const si = b.getAttribute('aria-pressed') !== 'true';
      visor.tintar(si);
      b.setAttribute('aria-pressed', String(si));
    }
    if (b.dataset.vista) {
      vista = b.dataset.vista as Vista;
      grupoVistas.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }
  });

  // La hoja a pantalla completa tapa la escena: no se pinta lo que no se ve (batería del móvil).
  const hoja = contenedor.closest<HTMLElement>('.ficha-fija');

  function bucle(ahora: number): void {
    const dt = Math.min((ahora - anterior) / 1000, 0.1);
    anterior = ahora;
    if (!pausado) fase = (fase + (dt * velocidad) / mov.duracion) % 1;
    if (!hoja?.classList.contains('llena')) {
      visor.posar(fase);
      visor.pintar(vista, lienzo.clientWidth, lienzo.clientHeight);
    }
    // La etiqueta del movimiento es una CLAVE ("abajo"), no texto: el movimiento es común a los dos
    // idiomas. La traducción vive en ui.json, donde el validador de idiomas puede vigilarla.
    const clave = [...mov.poses].reverse().find((p) => p.t <= fase && p.etiqueta)?.etiqueta;
    // Solo se toca el DOM cuando cambia de etapa: esto corre sesenta veces por segundo.
    if (clave !== claveAnterior) {
      claveAnterior = clave;
      for (const m of marcas) m.classList.toggle('activa', m.dataset.clave === clave);
    }
    // El cursor solo se escribe cuando el movimiento corre: si no, pisa lo que se está arrastrando.
    if (!pausado) cursor.value = String(Math.round(fase * 1000));
    animacion = requestAnimationFrame(bucle);
  }
  animacion = requestAnimationFrame(bucle);

  return {
    retemar() { visor.retemar(); },
    destruir() {
      cancelAnimationFrame(animacion);
      observador.disconnect();
      visor.destruir();
      contenedor.replaceChildren();
      mapaMuscular.remove();
      minimapa?.remove();
    },
  };
}
