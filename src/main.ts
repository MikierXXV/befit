/**
 * App de catálogo: buscar, filtrar, abrir una ficha, guardar favoritos.
 *
 * Una sola página que se repinta al cambiar la ruta. No hay framework: el catálogo es una lista y
 * una ficha es un formulario de lectura, y para eso el DOM basta. Lo que sí hay es una regla:
 * **todo lo visible sale de ui.json**, que es lo que permite tener dos idiomas sin duplicar código
 * y lo que vigila `scripts/check-idiomas.mjs`.
 *
 * LA PIEZA VISUAL ES OPCIONAL. Si el proyecto se creó con el módulo `figura`, la ficha muestra el
 * maniquí; si no, muestra solo texto. Se detecta con import.meta.glob y no con un import directo,
 * porque un import de un fichero que no existe no es un `undefined`: es un error de compilación.
 */

import './estilos/sitio.css';
import './estilos/app.css';
import { reloj } from './app/calculos.js';
import { FICHAS, GRUPOS, cargarMovimiento, categoriaDe, descansoDe, etiqueta, fichaPorId, grupoPorId, precargarMovimientos, precargarOtroIdioma, proporcionDe, valoresDe, type Ficha } from './app/contenido';
import { suscribir } from './app/almacen';
import { alternar, enlaceCompartir, esFavorito, favoritos, recibirDeEnlace } from './app/favoritos';
import { alCambiarRuta, enlace, irA, rutaActual, type Ruta } from './app/rutas';
import { alCambiarTema, cambiarTema, temaActual } from './app/tema';
import { ICONOS, caja } from './app/iconos';
import { diaPlaneado, planDeHoy } from './app/mis-rutinas';
import { leerOrigen, posicionDe } from './app/posicion.js';
import { contar, normalizar, t } from './app/textos';
import { anunciar } from './app/anunciar';
import { textoObjetivo } from './app/vistas/rutinas';

/** Lo que se monta en una ficha y hay que soltar al salir; el maniquí además se retiñe con el tema. */
export interface Pieza {
  destruir(): void;
  retemar?(): void;
}

const cargarFigura = Object.values(
  import.meta.glob<{ montarFigura: (c: HTMLElement, m: unknown, f: Ficha) => Promise<Pieza> }>('./figura/ficha.ts'),
)[0];

const cargarHoja = Object.values(
  import.meta.glob<{ montarHoja: (c: HTMLElement, m: unknown, titulo: string) => Promise<void> }>('./figura/hoja.ts'),
)[0];

/*
 * LAS VISTAS QUE NO PINTA LA PRIMERA PANTALLA van en trozos aparte y se piden al entrar. Solo la
 * PRIMERA entrada espera: una vez traído el módulo, la vista se pinta en el acto como las demás, y
 * así repintar (tema, datos) no la vacía ni mueve la página.
 */
function perezosa<M>(importar: () => Promise<M>): { traida: M | null; traer(): Promise<M> } {
  const v = {
    traida: null as M | null,
    traer: async (): Promise<M> => (v.traida ??= await importar()),
  };
  return v;
}
const VISTAS = {
  panel: perezosa(() => import('./app/panel')),
  calendario: perezosa(() => import('./app/vistas/calendario')),
  datos: perezosa(() => import('./app/vistas/datos')),
  progreso: perezosa(() => import('./app/vistas/progreso')),
  editor: perezosa(() => import('./app/vistas/rutinas-editor')),
  rutinas: perezosa(() => import('./app/vistas/rutinas-lista')),
  hoy: perezosa(() => import('./app/vistas/hoy')),
  entreno: perezosa(() => import('./app/entreno/index')),
  fin: perezosa(() => import('./app/entreno/fin')),
};

/*
 * Tres contenedores, y la diferencia importa para el LCP: la cabecera y el contenido los repinta la
 * app en cada navegación; la portada NO se toca, solo se le cambia el texto. Ver index.html.
 */
const cabeceraEl = document.querySelector<HTMLElement>('#cabecera')!;
const inferiorEl = document.querySelector<HTMLElement>('#inferior')!;
const portadaEl = document.querySelector<HTMLElement>('.portada')!;
const sitio = document.querySelector<HTMLElement>('#app')!;
let vivo: Pieza | null = null;

const ids = new Set(FICHAS.map((f) => f.id));

function coincide(f: Ficha, ruta: Ruta): boolean {
  const q = normalizar((ruta.busqueda ?? '').trim());
  if (q && !normalizar(`${f.nombre} ${f.resumen}`).includes(q)) return false;
  const { categoria, grupo, material, nivel, modalidad, musculo } = ruta.filtros;
  if (categoria?.length && !categoria.includes(categoriaDe(f))) return false;
  if (modalidad?.length && !(f.modalidad && modalidad.includes(f.modalidad))) return false;
  if (grupo?.length && !grupo.includes(f.grupo_id)) return false;
  if (nivel?.length && !(f.nivel && nivel.includes(f.nivel))) return false;
  if (material?.length && !material.every((m) => f.material?.includes(m))) return false;
  if (musculo?.length) {
    const suyos = Object.values(f.musculos ?? {}).flat();
    if (!musculo.every((m) => suyos.includes(m))) return false;
  }
  return true;
}

/* --------------------------------------------------------------- catálogo -- */

/*
 * Cómo se saca de una ficha el valor de cada faceta. En un solo sitio: estaba repartido entre el
 * filtrado, el recuento y el pintado, y añadir una faceta obligaba a acordarse de los tres.
 */
const VALORES: Record<string, (f: Ficha) => string[]> = {
  categoria: (f) => [categoriaDe(f)],
  modalidad: (f) => (f.modalidad ? [f.modalidad] : []),
  grupo: (f) => [f.grupo_id],
  nivel: (f) => (f.nivel ? [f.nivel] : []),
  material: (f) => f.material ?? [],
  musculo: (f) => Object.values(f.musculos ?? {}).flat(),
};

/*
 * Qué facetas hay y en qué orden. El grupo primero: es el filtro que de verdad se usa, y en la
 * versión anterior quedaba a la misma altura que veintidós músculos.
 */
const FACETAS = [
  { campo: 'categoria', valores: () => valoresDe('categoria'), nombre: (v: string) => etiqueta('categoria', v), punto: false, buscable: false },
  { campo: 'grupo', valores: () => GRUPOS.map((g) => g.id), nombre: (v: string) => grupoPorId(v)?.nombre ?? v, punto: true, buscable: false },
  { campo: 'nivel', valores: () => valoresDe('nivel'), nombre: (v: string) => etiqueta('nivel', v), punto: false, buscable: false },
  { campo: 'modalidad', valores: () => valoresDe('modalidad'), nombre: (v: string) => etiqueta('modalidad', v), punto: false, buscable: false },
  { campo: 'material', valores: () => valoresDe('material'), nombre: (v: string) => etiqueta('material', v), punto: false, buscable: false },
  { campo: 'musculo', valores: () => valoresDe('musculos'), nombre: (v: string) => etiqueta('musculos', v), punto: false, buscable: true },
];

/*
 * Qué facetas están desplegadas y si el cajón del móvil está abierto.
 *
 * Vive FUERA de pintar(): marcar una casilla cambia la ruta y repinta el catálogo entero, y sin
 * guardarlo aquí el panel volvía a su estado inicial a cada clic —en el móvil, el cajón se cerraba
 * en la cara justo al marcar el primer filtro—.
 */
const desplegadas = new Set<string>(['categoria', 'grupo']);
let panelAbierto = false;
let cuentaDicha: string | null = null;

function pintarCatalogo(ruta: Ruta, lista: Ficha[]): void {
  const puestos = Object.entries(ruta.filtros).flatMap(([campo, vs]) => (vs ?? []).map((v) => [campo, v] as [string, string]));
  const sinGuardados = ruta.vista === 'favoritos' && favoritos().length === 0;
  const universo = ruta.vista === 'favoritos' ? FICHAS.filter((f) => esFavorito(f.id)) : FICHAS;

  /*
   * Cuántos resultados daría cada valor contando los demás filtros pero NO los de su propia faceta.
   * Es lo que convierte una lista de casillas en algo utilizable: se ve de antemano que "avanzado"
   * no lleva a ninguna parte, en vez de descubrirlo marcándolo y quedándose con la pantalla vacía.
   */
  const cuantasCon = (campo: string, valor: string): number => {
    const otros = { ...ruta.filtros };
    delete otros[campo];
    return universo.filter((f) => coincide(f, { ...ruta, filtros: otros }) && (VALORES[campo]?.(f) ?? []).includes(valor)).length;
  };

  const faceta = (f: (typeof FACETAS)[number]): string => {
    const valores = f.valores();
    if (!valores.length) return '';
    const marcados = ruta.filtros[f.campo] ?? [];
    // Con a lo sumo una opción que lleve a algo (movilidad es un solo grupo) la faceta solo estorba:
    // dieciséis casillas apagadas y una que repite el filtro de arriba.
    if (!marcados.length && valores.filter((v) => cuantasCon(f.campo, v) > 0).length < 2) return '';
    const opciones = valores.map((v) => {
      const n = cuantasCon(f.campo, v);
      const nombre = f.nombre(v);
      const acento = f.punto ? acentoDe(v) : undefined;
      return `<li><label data-vacia="${n ? 'no' : 'si'}" data-texto="${escapar(normalizar(nombre))}">
        <input type="checkbox" data-campo="${f.campo}" data-valor="${escapar(v)}" ${marcados.includes(v) ? 'checked' : ''} />
        ${acento ? `<span class="punto" data-acento="${v}" style="--acento-chip: ${acento}"></span>` : ''}
        <span class="nombre">${escapar(nombre)}</span>
        <span class="cuantas">${n}</span>
      </label></li>`;
    }).join('');
    return `
      <details class="faceta" data-faceta="${f.campo}" ${desplegadas.has(f.campo) ? 'open' : ''}>
        <summary>${t(`catalogo.campo.${f.campo}`)}${marcados.length ? `<span class="insignia">${marcados.length}</span>` : ''}</summary>
        ${f.buscable ? `<input class="buscar-faceta" type="search" data-filtra="${f.campo}" placeholder="${t('catalogo.buscar_en')}" aria-label="${t('catalogo.buscar_en')}" />` : ''}
        <ul class="opciones${valores.length > 8 ? ' larga' : ''}">${opciones}</ul>
      </details>`;
  };

  ponerPortada(
    ruta.vista === 'favoritos' ? t('favoritos.titulo') : t('sitio.titular'),
    ruta.vista === 'favoritos' ? t('favoritos.entradilla') : '',
  );

  /*
   * Sin nada guardado, no se pinta ni buscador ni filtros ni cuenta. Estaban: un buscador, cuatro
   * facetas y un "0 resultados" encima de un mensaje que dice que no hay nada. Filtrar una lista
   * vacía no lleva a ninguna parte, y toda esa maquinaria delante hace que la pantalla parezca rota
   * en vez de recién empezada.
   */
  // Marcar un chip repinta el catálogo entero: sin esto la fila volvía al principio y el foco se perdía.
  const desplazado = sitio.querySelector('.chips')?.scrollLeft ?? 0;
  const enfocado = (document.activeElement as HTMLElement | null)?.dataset.chip;

  // Los grupos van como chips en la fila, así que de los demás filtros puestos se pinta un «quitar».
  const grupos = ruta.filtros.grupo ?? [];
  const chipGrupo = (g: (typeof GRUPOS)[number]): string => {
    const puesto = grupos.includes(g.id);
    const acento = acentoDe(g.id);
    return `<button type="button" class="boton chip" data-chip="${g.id}" aria-pressed="${puesto}"
              data-vacia="${puesto || cuantasCon('grupo', g.id) ? 'no' : 'si'}">
      ${acento ? `<span class="punto" data-acento="${g.id}" style="--acento-chip: ${acento}"></span>` : ''}${escapar(g.nombre)}</button>`;
  };

  sitio.innerHTML = `
    <a class="saltar boton" href="#catalogo">${t('catalogo.saltar')}</a>
    ${sinGuardados ? '' : `
    <div class="reparto">
      <dialog class="panel" id="panel-filtros" aria-label="${t('catalogo.filtros')}">
        <div class="panel-cabeza">
          <h2>${t('catalogo.filtros')}</h2>
          <button type="button" class="boton plano" data-accion="cerrar-filtros" aria-label="${t('catalogo.cerrar')}">
            ${caja('cerrar')}
          </button>
        </div>
        <div class="panel-grupos">${FACETAS.map(faceta).join('')}</div>
        <div class="panel-pie">
          <button type="button" class="boton principal" data-accion="cerrar-filtros">
            ${contar('catalogo.ver_resultados', lista.length)}
          </button>
        </div>
      </dialog>
      <div class="resultados">
        <form class="buscador" role="search">
          <label class="oculto" for="q">${t('catalogo.buscar')}</label>
          <input id="q" type="search" name="q" value="${escapar(ruta.busqueda ?? '')}" placeholder="${t('catalogo.buscar')}" />
        </form>
        <div class="chips" role="group" aria-label="${t('catalogo.filtros')}">
          <button type="button" class="boton abrir-filtros" data-accion="abrir-filtros">
            ${caja('filtro')}${t('catalogo.filtrar')}
            ${puestos.length ? `<span class="insignia">${puestos.length}</span>` : ''}
          </button>
          ${puestos.filter(([campo]) => campo !== 'grupo').map(([campo, valor]) => {
            const cual = FACETAS.find((x) => x.campo === campo);
            const nombre = cual ? cual.nombre(valor) : valor;
            return `<button type="button" class="quitar" data-campo="${campo}" data-valor="${escapar(valor)}"
                      aria-label="${t('catalogo.quitar').replace('{valor}', escapar(nombre))}">
              ${escapar(nombre)}${caja('cerrar')}
            </button>`;
          }).join('')}
          ${puestos.length || ruta.busqueda ? `<button type="button" class="boton plano" data-accion="limpiar">${t('catalogo.limpiar')}</button>` : ''}
          ${GRUPOS.map(chipGrupo).join('')}
        </div>
        <p class="cuenta">${contar('catalogo.resultados', lista.length)}</p>
        ${ruta.vista === 'favoritos' ? `<button type="button" class="boton compartir" data-accion="compartir">${t('favoritos.compartir')}</button>` : ''}
        ${lista.length
          ? `<ul class="rejilla" id="catalogo" tabindex="-1">${lista.map((f, n) => tarjeta(f, n, ruta)).join('')}</ul>`
          : `<div class="vacio" id="catalogo" tabindex="-1"><p>${t('catalogo.sin_resultados')}</p>
               <a class="boton" href="${enlace({ vista: ruta.vista, filtros: {} })}">${t('catalogo.limpiar')}</a></div>`}
      </div>
    </div>`}
    ${sinGuardados ? `<div class="vacio" id="catalogo" tabindex="-1"><p>${t('favoritos.vacio')}</p>
         <a class="boton principal" href="${enlace({ vista: 'catalogo', filtros: {} })}">${t('catalogo.ver_todos')}</a></div>` : ''}
    ${aviso()}`;

  // La cuenta se anuncia solo cuando cambia: repintar por una estrella o el tema no dice nada nuevo.
  const cuenta = sinGuardados ? '' : contar('catalogo.resultados', lista.length);
  if (cuentaDicha !== null && cuenta !== cuentaDicha) anunciar(cuenta);
  cuentaDicha = cuenta;

  // B08: el fragmento es la ruta, así que seguir el enlace tal cual borraba búsqueda y filtros.
  sitio.querySelector('.saltar')?.addEventListener('click', (e) => {
    e.preventDefault();
    const destino = sitio.querySelector<HTMLElement>('#catalogo');
    destino?.focus({ preventScroll: true });
    destino?.scrollIntoView({ block: 'start' });
  });

  // B11: Escape y el gesto de atrás cierran el diálogo sin pasar por `cerrarPanel()`, y el siguiente
  // repintado lo reabría. Y tocar fuera (el fondo del diálogo) lo cierra.
  const panel = panelEl();
  panel?.addEventListener('close', () => { panelAbierto = false; });
  panel?.addEventListener('click', (e) => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cerrarPanel();
  });

  const fila = sitio.querySelector('.chips');
  if (fila) fila.scrollLeft = desplazado;
  if (enfocado) sitio.querySelector<HTMLElement>(`[data-chip="${enfocado}"]`)?.focus({ preventScroll: true });

  // Puede no haber buscador: en favoritos vacío no se pinta. Lo que sigue solo tiene sentido si lo hay.
  const buscador = sitio.querySelector<HTMLInputElement>('#q');
  let temporizador = 0;
  buscador?.addEventListener('input', () => {
    // Se espera a que pare de teclear: cada pulsación cambia la ruta, y sin esto el historial se
    // llena de una entrada por letra y el botón de atrás deja de servir para nada.
    clearTimeout(temporizador);
    temporizador = window.setTimeout(() => {
      const anterior = rutaActual();
      const donde = buscador.selectionStart;
      history.replaceState(null, '', enlace({ ...anterior, busqueda: buscador.value }));
      pintar();
      // Y se devuelve el foco con el cursor donde estaba: repintar la lista no puede echar de la
      // caja a quien está escribiendo.
      const nuevo = sitio.querySelector<HTMLInputElement>('#q')!;
      nuevo.focus();
      nuevo.setSelectionRange(donde ?? nuevo.value.length, donde ?? nuevo.value.length);
    }, 250);
  });

  // Marcar o desmarcar una casilla es cambiar de ruta: así el filtro se comparte con un enlace y el
  // botón de atrás lo deshace, que es lo que espera cualquiera que haya usado un navegador.
  sitio.querySelectorAll<HTMLInputElement>('.opciones input').forEach((casilla) => {
    casilla.addEventListener('change', () => {
      const { campo, valor } = casilla.dataset as { campo: string; valor: string };
      const actuales = ruta.filtros[campo] ?? [];
      const siguientes = casilla.checked ? [...actuales, valor] : actuales.filter((v) => v !== valor);
      irA({ ...ruta, filtros: { ...ruta.filtros, [campo]: siguientes } });
    });
  });

  // Recordar qué facetas quedan desplegadas, para que el repintado no las cierre todas.
  sitio.querySelectorAll<HTMLDetailsElement>('.faceta').forEach((det) => {
    det.addEventListener('toggle', () => {
      const campo = det.dataset.faceta!;
      if (det.open) desplegadas.add(campo);
      else desplegadas.delete(campo);
    });
  });

  /*
   * Buscar dentro de una faceta esconde opciones SIN repintar: si esto cambiara la ruta, cada letra
   * volvería a pintar el panel entero y el campo perdería el foco a la primera.
   */
  sitio.querySelectorAll<HTMLInputElement>('.buscar-faceta').forEach((campo) => {
    campo.addEventListener('input', () => {
      const q = normalizar(campo.value.trim());
      campo.closest('.faceta')!.querySelectorAll<HTMLElement>('.opciones label').forEach((op) => {
        (op.parentElement as HTMLElement).hidden = q !== '' && !(op.dataset.texto ?? '').includes(q);
      });
    });
  });

  // El cajón del móvil se vuelve a abrir tras el repintado si estaba abierto.
  if (panelAbierto) abrirPanel();
}

/** El panel de filtros: columna fija en escritorio, cajón modal en móvil. */
const panelEl = (): HTMLDialogElement | null => sitio.querySelector<HTMLDialogElement>('#panel-filtros');

function abrirPanel(): void {
  const el = panelEl();
  // `showModal` sobre un diálogo ya abierto lanza una excepción. Tras un repintado el elemento es
  // otro y no lo está, pero esta comprobación es la diferencia entre eso y un error por cada filtro.
  if (el && !el.open) el.showModal();
  panelAbierto = true;
}

function cerrarPanel(): void {
  panelEl()?.close();
  panelAbierto = false;
}

/**
 * Ir al anterior y al siguiente del mismo grupo.
 *
 * Un catálogo no solo se busca: se recorre. Sin esto, ver el segundo ejercicio de un patrón obliga
 * a volver atrás, encontrar la tarjeta y entrar otra vez, y con el catálogo filtrado además hay que
 * acordarse de por dónde iba uno.
 */
function vecinos(f: Ficha, ruta: Ruta): string {
  const hermanas = FICHAS.filter((x) => x.grupo_id === f.grupo_id);
  const n = hermanas.findIndex((x) => x.id === f.id);
  const anterior = hermanas[n - 1];
  const siguiente = hermanas[n + 1];
  if (!anterior && !siguiente) return '';
  const enlaceA = (x: Ficha, flecha: 'izquierda' | 'derecha') =>
    `<a class="boton" href="${enlace({ vista: 'ficha', id: x.id, filtros: ruta.filtros, busqueda: ruta.busqueda, de: ruta.de === 'favoritos' ? ruta.de : undefined })}">
       ${caja(flecha)}${escapar(x.nombre)}</a>`;
  return `<nav class="vecinos" aria-label="${escapar(grupoPorId(f.grupo_id)?.nombre ?? '')}">
    ${anterior ? enlaceA(anterior, 'izquierda') : '<span></span>'}
    ${siguiente ? enlaceA(siguiente, 'derecha') : ''}
  </nav>`;
}

/** El acento del grupo en el tema activo, para atar el color del catálogo al de la ficha. */
function acentoDe(grupoId: string): string | undefined {
  return grupoPorId(grupoId)?.color_acento?.[temaActual()];
}

/*
 * El cartel puede no existir: el contenido va por delante de la animación a propósito, y una ficha
 * sin maniquí se publica igual. El hueco se reserva siempre —si no, la rejilla salta al cargar— y la
 * imagen rota se esconde en vez de dejar el icono de imagen rota del navegador.
 */
function tarjeta(f: Ficha, n: number, ruta: Ruta): string {
  /*
   * Los primeros carteles no van en carga diferida. `loading="lazy"` retrasa la petición hasta que
   * el navegador sabe dónde cae la imagen, o sea hasta después de pintar la rejilla: el primer
   * cartel era el elemento más grande de la portada y marcaba un LCP de 2,8 s en el móvil de gama
   * baja, cuando el texto llevaba en pantalla desde los 0,8 s.
   */
  const primeros = n < 4;
  return `
    <li class="tarjeta">
      <a href="${enlace({ vista: 'ficha', id: f.id, filtros: ruta.filtros, busqueda: ruta.busqueda, de: ruta.vista === 'favoritos' ? 'favoritos' : undefined })}">
        <span class="cartel">
          <img src="${import.meta.env.BASE_URL}carteles/${f.id}.png" alt="" decoding="async"
               loading="${primeros ? 'eager' : 'lazy'}" ${primeros ? 'fetchpriority="high"' : ''}
               width="340" height="476" onerror="this.hidden = true" />
          ${f.movimiento_id ? '' : `<span class="pendiente">${t('catalogo.sin_maniqui')}</span>`}
        </span>
        <span class="nombre" ${palabra(f.nombre)}>${escapar(f.nombre)}</span>
        <span class="etiqueta-grupo" data-acento="${f.grupo_id}" ${acentoDe(f.grupo_id) ? `style="--acento-chip: ${acentoDe(f.grupo_id)}"` : ''}>${escapar(grupoPorId(f.grupo_id)?.nombre ?? '')}</span>
      </a>
      ${botonFavorito(f)}
    </li>`;
}

/*
 * El favorito. En la tarjeta es un icono en una esquina; en la ficha, un botón con su palabra.
 *
 * El mismo icono suelto en los dos sitios era el problema: en la ficha, una estrella hueca sin
 * texto al lado del título no dice qué hace, y era el control que más se pulsaba sin querer.
 * La etiqueta accesible describe la ACCIÓN, no el estado, que es lo que un lector de pantalla
 * necesita anunciar al llegar al botón.
 */
/*
 * El favorito: SOLO la estrella, en la tarjeta y en la ficha.
 *
 * Llevó la palabra «Guardar» al lado en la ficha, y sobraba: la estrella es el símbolo universal de
 * esto y el botón acababa midiendo lo que una frase. Lo que sí hace falta es que se vea y que se
 * acierte con el dedo, así que es más grande que el resto de controles —de los pocos sitios donde
 * romper la retícula de alturas está justificado— y tiene fondo propio, no medio transparente.
 *
 * La palabra sigue existiendo para quien no ve el icono: va en la etiqueta accesible y describe la
 * ACCIÓN —guardar o quitar—, que es lo que un lector de pantalla necesita anunciar.
 */
const botonFavorito = (f: Ficha): string => {
  const guardado = esFavorito(f.id);
  return `
  <button type="button" class="favorito" data-favorito="${f.id}" aria-pressed="${guardado}"
          aria-label="${escapar(t('favoritos.guardar').replace('{nombre}', f.nombre))}">
    ${caja(guardado ? 'estrellaLlena' : 'favorito')}
  </button>`;
};

/* ------------------------------------------------------------------ ficha -- */

/** La dosis sugerida en palabras: «2 series de 30-45 s por lado». */
function textoPauta(f: Ficha): string {
  const p = f.pauta!;
  const rango = p.min === p.max ? `${p.min}` : `${p.min}-${p.max}`;
  const base = contar(f.medida === 'tiempo' ? 'ficha.pauta_tiempo' : 'ficha.pauta_reps', p.series, 'series').replace('{rango}', rango);
  return f.lateralidad && f.lateralidad !== 'ambos' ? `${base} ${t(`ficha.lateralidad.${f.lateralidad}`)}` : base;
}

/** «2 de 8» y lo que toca hacer: del día de rutina del que se viene, o del grupo. */
function situacion(f: Ficha, ruta: Ruta): string {
  const origen = leerOrigen(ruta.de);
  const plan = !origen ? null : origen.tipo === 'hoy' ? planDeHoy() : diaPlaneado(origen);
  const { n, m, objetivo } = posicionDe(f.id, plan?.ejercicios ?? [], FICHAS.filter((x) => x.grupo_id === f.grupo_id).map((x) => x.id));
  const toca = objetivo ? textoObjetivo(objetivo) : f.pauta ? textoPauta(f) : t(f.medida === 'tiempo' ? 'ficha.por_tiempo' : 'ficha.por_reps');
  return `<p class="posicion"><span>${t('ficha.posicion').replace('{n}', String(n)).replace('{m}', String(m))}</span><span>${escapar(toca)}</span></p>`;
}

/** «Volver» lleva a donde se estaba: a «Hoy», a la rutina, a favoritos o al catálogo como quedó. */
function volver(ruta: Ruta): { destino: string; texto: string } {
  const origen = leerOrigen(ruta.de);
  if (origen?.tipo === 'hoy') return { destino: enlace({ vista: 'hoy', filtros: {} }), texto: t('ficha.volver_hoy') };
  if (origen) return { destino: enlace({ vista: 'rutina', id: origen.rutina, filtros: {} }), texto: t('ficha.volver_rutina') };
  const vista = ruta.de === 'favoritos' ? 'favoritos' : 'catalogo';
  return {
    destino: enlace({ vista, filtros: ruta.filtros, busqueda: ruta.busqueda }),
    texto: t(vista === 'favoritos' ? 'ficha.volver_favoritos' : 'ficha.volver'),
  };
}

async function pintarFicha(ruta: Ruta, { montarPanel }: typeof import('./app/panel')): Promise<void> {
  const f = fichaPorId(ruta.id!);
  if (!f) { irA({ vista: 'catalogo', filtros: {} }); return; }
  const grupo = grupoPorId(f.grupo_id);
  // La proporción del lienzo se pone en el hueco ANTES de montar la pieza: así el sitio reservado y
  // el lienzo miden lo mismo, y el maniquí no empuja el texto al aparecer. Sale del índice generado
  // al compilar, no del movimiento, que aún no se ha cargado.
  const proporcion = proporcionDe(f.movimiento_id);

  portadaEl.hidden = true;
  /*
   * LA FICHA FIJA: la escena ocupa la pantalla y todo lo demás vive en un panel —hoja inferior en
   * el móvil, columna a la derecha en ancho— que se desplaza por dentro. La página no se desplaza:
   * el maniquí no se pierde de vista mientras se leen los pasos o se anota una serie.
   */
  sitio.innerHTML = `
    <article class="ficha" data-acento="${f.grupo_id}" data-acento-en="--acento-grupo" style="--acento-grupo: ${acentoDe(f.grupo_id) ?? 'var(--accion)'}">
    <div class="ficha-fija">
      <div class="escena">
      <!--
        Volver y guardar, la misma fila y en los dos extremos: son las dos acciones de la pantalla
        y estaban a alturas distintas, una arriba del todo y la otra flotando junto al título.
      -->
      <div class="acciones">
        <a class="boton" href="${volver(ruta).destino}">
          ${caja('izquierda')}${volver(ruta).texto}
        </a>
        ${botonFavorito(f)}
      </div>
      <!--
        EL MANIQUÍ VA PRIMERO.

        Es a lo que se entra: quien abre un ejercicio viene a ver cómo se hace, no a leer cómo se
        llama. Con el encabezado delante, en un móvil había que bajar para encontrar el movimiento,
        y el nombre ya venía leído desde la tarjeta del catálogo.
      -->
      <div class="figura" ${proporcion ? `style="--proporcion-lienzo: ${proporcion}"` : ''}></div>
      </div>
      <div class="hoja">
      <button type="button" class="asa" aria-expanded="false" aria-controls="hoja-cuerpo"><span class="oculto">${t('ficha.detalles')}</span></button>
      <header>
        <p class="grupo" data-acento="${f.grupo_id}" ${acentoDe(f.grupo_id) ? `style="--acento-chip: ${acentoDe(f.grupo_id)}"` : ''}>${escapar(grupo?.nombre ?? '')}</p>
        <h1 ${palabra(f.nombre)}>${escapar(f.nombre)}</h1>
        ${situacion(f, ruta)}
      </header>
      <div class="cuerpo" id="hoja-cuerpo">
      <p class="resumen">${escapar(f.resumen)}</p>
      <!--
        ORDEN DE LECTURA: qué necesitas, cómo se hace, qué no está cerrado, de dónde sale.

        Material y nivel van ANTES de los pasos porque son lo que decide si el ejercicio te sirve
        hoy: enterarte de que hace falta un rack después de leerte siete pasos es tarde. Y matices y
        fuentes van después, que es cuando importan: primero se aprende el gesto y luego se
        pregunta qué hay detrás. Estaban los tres en una columna lateral, leyéndose en paralelo a
        los pasos y sin orden ninguno.
      -->
      <dl class="datos">
        ${f.material?.length ? `<div class="dato"><dt>${t('ficha.material')}</dt><dd>${f.material.map((m) => escapar(etiqueta('material', m))).join(', ')}</dd></div>` : ''}
        ${f.nivel ? `<div class="dato"><dt>${t('ficha.nivel')}</dt><dd>${escapar(etiqueta('nivel', f.nivel))}</dd></div>` : ''}
        ${f.pauta ? `<div class="dato"><dt>${t('ficha.pauta')}</dt><dd>${escapar(textoPauta(f))}</dd></div>` : ''}
        <div class="dato"><dt>${t('ficha.descanso')}</dt><dd>${t('ficha.descanso_valor').replace('{v}', reloj(descansoDe(f)))}</dd></div>
      </dl>
      <!--
        El registro, después de material y nivel y antes de los pasos: en el gimnasio es a lo que se
        viene entre serie y serie, y tener que bajar por siete pasos y las fuentes para anotar cada
        una lo convertía en algo que nadie usaría dos veces. Quien viene a aprender el ejercicio lo
        pasa de largo en un gesto.
      -->
      <section class="registro"></section>
      ${f.ejecucion?.length ? `<section><h2>${t('ficha.ejecucion')}</h2>
        <ol class="pasos">${f.ejecucion.map((p) => `<li>${escapar(p)}</li>`).join('')}</ol></section>` : ''}
      <div class="musculos-ranura figura-aparte"></div>
      ${f.precauciones?.length ? `<section class="precauciones"><h2>${t('ficha.precauciones')}</h2>
        <ul>${f.precauciones.map((p) => `<li>${escapar(p)}</li>`).join('')}</ul></section>` : ''}
      ${f.matices ? `<section class="matices"><h2>${t('ficha.matices')}</h2><p>${escapar(f.matices)}</p></section>` : ''}
      ${f.fuentes?.length ? `<section class="fuentes"><h2>${t('ficha.fuentes')}</h2><ul>${f.fuentes.map(
        // Con el autor y el año a la vista: una fuente sin ellos obliga a abrir el enlace para saber
        // si es de este año o de hace veinte, y una fuente que hay que abrir para valorarla no se abre.
        (s) => `<li>${s.url ? `<a href="${escapar(s.url)}" rel="noreferrer">${escapar(s.titulo)}</a>` : escapar(s.titulo)}${s.autor ? ` · ${escapar(s.autor)}` : ''}</li>`,
      ).join('')}</ul></section>` : ''}
      ${vecinos(f, ruta)}
      ${aviso()}
      </div>
      </div>
    </div>
    </article>`;

  montarPanel(sitio.querySelector<HTMLElement>('.ficha-fija')!, { entreno: Boolean(ruta.entreno) });

  // El modo entreno es un trozo aparte: solo se trae con `modo=entreno`.
  const fija = sitio.querySelector<HTMLElement>('.ficha-fija')!;
  const modulo = ruta.entreno ? await VISTAS.entreno.traer() : null;
  // Si se cambió de ruta mientras llegaba el trozo, esta ficha ya no está: no se monta sobre la vieja.
  const entreno = modulo && fija.isConnected ? modulo.montarEntreno(fija, f, ruta) : null;
  const hueco = sitio.querySelector<HTMLElement>('.registro');
  try {
    const { montarRegistro } = await import('./app/vistas/registro');
    if (hueco?.isConnected) montarRegistro(hueco, f, { alCambiar: () => entreno?.actualizar() });
  } catch {
    if (hueco) hueco.innerHTML = sinCargar();
  }

  // El entreno se registra YA como lo vivo: si se cambia de ruta mientras llega el maniquí, el
  // bloqueo de pantalla se suelta igualmente.
  const mio = entreno ? { destruir: () => entreno.destruir() } : null;
  vivo = mio;
  const maniqui = await montarManiqui(sitio.querySelector<HTMLElement>('.figura')!, f);
  if (!mio) vivo = maniqui;
  else if (vivo === mio) vivo = { destruir: () => { maniqui?.destruir(); mio.destruir(); }, retemar: () => maniqui?.retemar?.() };
  else maniqui?.destruir();
}

/**
 * Monta el maniquí de una ficha en su hueco, o quita el hueco si no hay maniquí que poner.
 *
 * Si al terminar de cargar el hueco ya no está en la página —se cambió de ruta mientras llegaban
 * Three.js y el modelo—, se desmonta en el acto: ese maniquí se quedaba con su contexto WebGL vivo
 * y sin nadie que lo liberara, porque `pintar()` ya había pasado por `vivo?.destruir()`.
 */
async function montarManiqui(hueco: HTMLElement, f: Ficha): Promise<Pieza | null> {
  if (!f.movimiento_id || !cargarFigura) { hueco.remove(); return null; }
  try {
    // El movimiento y el módulo del maniquí se piden a la vez: son dos descargas independientes.
    const [movimiento, { montarFigura }] = await Promise.all([cargarMovimiento(f.movimiento_id), cargarFigura()]);
    if (!movimiento) { hueco.remove(); return null; }
    if (!hueco.isConnected) return null;
    const montado = await montarFigura(hueco, movimiento, f);
    if (!hueco.isConnected) { montado.destruir(); return null; }
    return montado;
  } catch {
    // Sin red y sin copia guardada: se dice, no se deja el hueco en blanco.
    if (hueco.isConnected) hueco.innerHTML = sinCargar();
    return null;
  }
}

/** Lo que no llegó, dicho en su sitio y con cómo reintentar. */
const sinCargar = (): string => `<div class="vacio" role="alert"><p>${t('ui.sin_cargar')}</p>
  <button type="button" class="boton" data-accion="recargar">${t('ui.reintentar')}</button></div>`;

/* ----------------------------------------------------------------- común -- */

/*
 * El pie, en TODAS las pantallas. No solo en el catálogo: a una ficha se llega por enlace directo
 * —es lo que hace el botón de compartir— y quien entra así no pasa por ninguna portada.
 *
 * Lleva tres cosas y las tres tienen que estar: el aviso de salud, de quién es esto, y de quién es
 * lo que no es nuestro. Lo último no es cortesía: el maniquí es CC0, el mapa muscular Apache 2.0 y
 * las tipografías OFL, y las tres licencias piden que se diga.
 *
 * El año se calcula, no se escribe: un pie que dice 2026 en 2028 es la señal más barata de que un
 * sitio está abandonado.
 */
const aviso = (): string => `
  <footer class="pie">
    <p class="salud">${t('aviso.salud')}</p>
    <p class="legal">
      <span>${t('pie.derechos').replace('{anio}', String(new Date().getFullYear()))}</span>
      <a href="${enlace({ vista: 'progreso', filtros: {} })}">${t('progreso.titulo')}</a>
      <a href="${enlace({ vista: 'datos', filtros: {} })}">${t('datos.titulo')}</a>
      <span class="creditos">${t('pie.creditos')}</span>
    </p>
  </footer>`;

/*
 * LA BARRA. Lo de entrenar —Hoy, Rutinas, favoritos— va siempre a la vista y con su palabra. Lo
 * demás —progreso, tus datos, idioma y tema— son iconos en la barra cuando caben, y en el móvil van
 * en un menú que se despliega desde el botón de tres rayas.
 *
 * Idioma y tema estuvieron un tiempo en el pie, en el móvil, porque en la barra no cabían: con
 * «Rutinas», en inglés medía 394 px en una pantalla de 390. Ahí abajo no los encontraba nadie. El
 * menú los devuelve arriba sin volver a desbordarla.
 *
 * Los iconos solos llevan su nombre en `aria-label` y en `title`: el lector de pantalla lo dice y
 * el ratón lo enseña al pasar por encima.
 */
function cabecera(ruta: Ruta): string {
  const oscuro = temaActual() === 'oscuro';
  const tema = t(oscuro ? 'sitio.tema_claro' : 'sitio.tema_oscuro');
  const idioma = t('ui.cambiar_idioma');
  const codigo = document.documentElement.lang === 'es' ? 'EN' : 'ES';
  const actual = (si: boolean): string => (si ? 'aria-current="page"' : '');
  return `
    <header class="barra">
      <div>
      <a class="marca" href="${enlace({ vista: 'catalogo', filtros: {} })}" aria-label="befit"><span class="marca-texto">befit</span></a>
      <nav aria-label="${t('ui.navegacion')}">
        <a class="solo-ancho" href="${enlace({ vista: 'hoy', filtros: {} })}" ${actual(ruta.vista === 'hoy')}>${t('hoy.titulo')}</a>
        <a class="solo-ancho" href="${enlace({ vista: 'rutinas', filtros: {} })}" ${actual(ruta.vista === 'rutinas' || ruta.vista === 'rutina')}>${t('rutinas.titulo')}</a>
        <a class="solo-amplio" href="${enlace({ vista: 'calendario', filtros: {} })}" ${actual(ruta.vista === 'calendario')}>${t('calendario.titulo')}</a>
        <a class="solo-amplio" href="${enlace({ vista: 'progreso', filtros: {} })}" ${actual(ruta.vista === 'progreso')}>${t('progreso.titulo')}</a>
        <!--
          En el móvil, favoritos se queda en la estrella. El nombre va en aria-label, con la cuenta, y
          la palabra se quita del todo en vez de esconderla recortada: recortada seguía ocupando su
          sitio y dejaba la estrella 27 px descentrada en su botón.
        -->
        <a class="solo-ancho" href="${enlace({ vista: 'favoritos', filtros: {} })}" ${actual(ruta.vista === 'favoritos')}
           aria-label="${t('favoritos.titulo')}${favoritos().length ? ` (${favoritos().length})` : ''}">
          ${caja('estrellaLlena')}<span class="texto-nav">${t('favoritos.titulo')}</span>
          ${favoritos().length ? `<span class="insignia">${favoritos().length}</span>` : ''}
        </a>
        <a class="solo-amplio solo-icono" href="${enlace({ vista: 'datos', filtros: {} })}" ${actual(ruta.vista === 'datos')}
           aria-label="${t('datos.titulo')}" title="${t('datos.titulo')}">${ICONOS.documento}</a>
        <button type="button" class="solo-amplio solo-icono con-codigo" data-accion="idioma" aria-label="${idioma}" title="${idioma}">
          ${ICONOS.idioma}<span class="codigo" aria-hidden="true">${codigo}</span>
        </button>
        <button type="button" class="solo-amplio solo-icono" data-accion="tema" aria-label="${tema}" title="${tema}">
          ${oscuro ? ICONOS.sol : ICONOS.luna}
        </button>
        <button type="button" class="solo-estrecho solo-icono" data-accion="menu" aria-expanded="false"
                aria-controls="menu-app" aria-label="${t('ui.menu')}" title="${t('ui.menu')}">${ICONOS.menu}</button>
      </nav>
      </div>
      <div class="menu-app" id="menu-app" hidden>
        <ul>
          <li><a href="${enlace({ vista: 'calendario', filtros: {} })}" ${actual(ruta.vista === 'calendario')}>${ICONOS.calendario}<span>${t('calendario.titulo')}</span></a></li>
          <li><a href="${enlace({ vista: 'progreso', filtros: {} })}" ${actual(ruta.vista === 'progreso')}>${ICONOS.progreso}<span>${t('progreso.titulo')}</span></a></li>
          <li><a href="${enlace({ vista: 'datos', filtros: {} })}" ${actual(ruta.vista === 'datos')}>${ICONOS.documento}<span>${t('datos.titulo')}</span></a></li>
          <li><button type="button" data-accion="idioma">${ICONOS.idioma}<span>${t('ui.otro_idioma')}</span></button></li>
          <li><button type="button" data-accion="tema">${oscuro ? ICONOS.sol : ICONOS.luna}<span>${tema}</span></button></li>
        </ul>
      </div>
    </header>`;
}

/*
 * LA BARRA INFERIOR, solo bajo 720 px (el CSS la esconde por encima): los destinos que se usan de pie
 * en el gimnasio, al alcance del pulgar. Es un elemento propio y no un hijo de `.barra`: ese lleva
 * `backdrop-filter`, y un hijo `fixed` de un elemento con filtro se fija a él, no a la ventana.
 */
function inferior(ruta: Ruta): string {
  const destinos: { vista: Ruta['vista']; activa: boolean; icono: keyof typeof ICONOS; texto: string }[] = [
    { vista: 'hoy', activa: ruta.vista === 'hoy', icono: 'hoy', texto: t('hoy.titulo') },
    { vista: 'rutinas', activa: ruta.vista === 'rutinas' || ruta.vista === 'rutina', icono: 'rutinas', texto: t('rutinas.titulo') },
    { vista: 'catalogo', activa: ruta.vista === 'catalogo' || ruta.vista === 'ficha', icono: 'catalogo', texto: t('ui.ejercicios') },
    { vista: 'progreso', activa: ruta.vista === 'progreso', icono: 'progreso', texto: t('progreso.titulo') },
    { vista: 'favoritos', activa: ruta.vista === 'favoritos', icono: 'favorito', texto: t('favoritos.titulo') },
  ];
  return `<nav class="barra-inferior" aria-label="${t('ui.navegacion_inferior')}">
    ${destinos.map((d) => `<a href="${enlace({ vista: d.vista, filtros: {} })}" ${d.activa ? 'aria-current="page"' : ''}>
      ${ICONOS[d.icono]}<span>${d.texto}</span></a>`).join('')}
  </nav>`;
}

/**
 * Abre o cierra el menú del móvil. Al abrirlo el foco va a su primera opción, y al cerrarlo con
 * Escape vuelve al botón: sin eso, quien navega con teclado o lector de pantalla abría el menú y se
 * quedaba en el botón sin saber que debajo había algo.
 */
function menu(abrir: boolean, devolverFoco = false): void {
  const boton = cabeceraEl.querySelector<HTMLButtonElement>('[data-accion="menu"]');
  const panel = cabeceraEl.querySelector<HTMLElement>('#menu-app');
  if (!boton || !panel) return;
  panel.hidden = !abrir;
  boton.setAttribute('aria-expanded', String(abrir));
  boton.innerHTML = abrir ? ICONOS.cerrar : ICONOS.menu;
  if (abrir) panel.querySelector<HTMLElement>('a, button')?.focus();
  else if (devolverFoco) boton.focus();
}

// Escape o un toque fuera de la barra cierran el menú, como cualquier menú desplegable.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !cabeceraEl.querySelector('#menu-app')?.hasAttribute('hidden')) menu(false, true);
});
/*
 * «Fuera» se mira en la RUTA del evento y no con `contains(e.target)`: al abrir el menú, el icono
 * del botón se cambia por el aspa, el elemento tocado deja de estar en la página, y `contains`
 * respondía que el toque había sido fuera, así que el menú se cerraba en el mismo toque que lo abría.
 * La ruta se fija al empezar el evento y no cambia aunque el elemento desaparezca.
 */
document.addEventListener('click', (e) => {
  if (!e.composedPath().includes(cabeceraEl)) menu(false);
});

/*
 * Cambia el texto de la portada sin reemplazar el elemento, que es lo que arruinaba el LCP.
 *
 * La entradilla puede venir vacía, y entonces el párrafo se esconde: en el catálogo, el titular ya
 * dice de qué va el sitio y debajo iba una frase que repetía lo mismo con otras palabras.
 */
function ponerPortada(titulo: string, entradilla: string): void {
  portadaEl.hidden = false;
  const h1 = portadaEl.querySelector('h1')!;
  const p = portadaEl.querySelector('p')!;
  if (h1.textContent !== titulo) h1.textContent = titulo;
  if (p.textContent !== entradilla) p.textContent = entradilla;
  p.hidden = entradilla === '';
}

/*
 * DÓNDE QUEDA LA PANTALLA AL CAMBIAR DE RUTA.
 *
 * La app repinta en el mismo documento, así que el desplazamiento de la página anterior se quedaba
 * puesto: tocar una tarjeta a media lista del catálogo abría la ficha 2 400 px más abajo de su
 * maniquí, y pasar de una ficha a otra abría la segunda con el maniquí cortado. Lo destapó una
 * simulación de un entreno en móvil: el maniquí se pintaba bien las veinte veces, pero solo se VEÍA
 * en la primera.
 *
 * Tres reglas:
 *  - un EJERCICIO (una ficha, o uno de «Hoy») se abre con el maniquí a la vista: arriba del todo, o
 *    en «Hoy» con el ejercicio activo al principio de la pantalla;
 *  - una LISTA recuerda dónde se dejó: volver de una ficha al catálogo deja en la tarjeta que se
 *    tocó, no al principio de cincuenta;
 *  - repintar la MISMA página —un filtro, una estrella— no mueve nada.
 */
const posiciones = new Map<string, number>();
let claveAnterior = '';
const LISTAS = new Set(['catalogo', 'favoritos', 'rutinas', 'progreso', 'datos']);
const claveDe = (r: Ruta): string => (LISTAS.has(r.vista) ? r.vista : `${r.vista}/${r.id ?? ''}${r.editar ? '/editar' : ''}${r.compartida ?? ''}`);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function colocar(ruta: Ruta): void {
  const clave = claveDe(ruta);
  if (clave === claveAnterior) return;
  claveAnterior = clave;
  if (ruta.vista === 'hoy' && ruta.id) {
    sitio.querySelector('.activo')?.scrollIntoView({ block: 'start' });
  } else if (LISTAS.has(ruta.vista) && posiciones.has(clave)) {
    scrollTo(0, posiciones.get(clave)!);
  } else {
    scrollTo(0, 0);
  }
}

/*
 * B15: cada vista pone su título en la pestaña y en el historial, y al llegar a otra el foco va a su
 * titular. Repintar la misma —filtrar, buscar— no toca el foco.
 */
let vistaAnunciada: string | null = null;
function anunciarVista(ruta: Ruta): void {
  const titular = ruta.vista === 'ficha' ? sitio.querySelector<HTMLElement>('.ficha h1')
    : portadaEl.hidden ? null : portadaEl.querySelector<HTMLElement>('h1');
  const nombre = ruta.vista === 'catalogo' ? '' : titular?.textContent;
  document.title = nombre ? `${nombre} · ${t('sitio.titulo')}` : t('sitio.titulo');
  const vista = claveDe(ruta);
  const llega = vistaAnunciada !== null && vista !== vistaAnunciada;
  vistaAnunciada = vista;
  if (!llega || !titular) return;
  titular.tabIndex = -1;
  titular.focus({ preventScroll: true });
}

/* «Último gana»: cada repintado tiene su turno, y lo que llega tarde no pinta. */
let turno = 0;
// Mientras una vista está llegando, la pantalla no es de ninguna ruta: su desplazamiento no se guarda.
let pintada = false;

function pintar(): void {
  const ruta = rutaActual();
  // Se guarda dónde estaba la página que se deja, antes de repintar encima.
  if (pintada && claveAnterior && claveDe(ruta) !== claveAnterior) posiciones.set(claveAnterior, scrollY);
  cabeceraEl.innerHTML = cabecera(ruta);
  inferiorEl.innerHTML = inferior(ruta);
  vivo?.destruir();
  vivo = null;
  const mio = ++turno;
  const terminar = (): void => {
    pintada = true;
    colocar(ruta);
    anunciarVista(ruta);
  };
  const espera = pintarVista(ruta, mio);
  if (!espera) { terminar(); return; }
  pintada = false;
  void espera.then(() => { if (mio === turno) terminar(); });
}

/** Pinta con el módulo de una vista perezosa: en el acto si ya está, y si no, cuando llegue. */
function conVista<M>(vista: { traida: M | null; traer(): Promise<M> }, mio: number, pintarla: (m: M) => void): void | Promise<void> {
  if (vista.traida) return pintarla(vista.traida);
  return vista.traer().then(
    (m) => { if (mio === turno) pintarla(m); },
    () => {
      if (mio !== turno) return;
      // Sin red y sin copia guardada, o una versión nueva publicada: se dice, no se deja la anterior.
      portadaEl.hidden = true;
      sitio.innerHTML = `<div class="vacio" role="alert"><p>${t('ui.sin_cargar')}</p>
        <button type="button" class="boton principal" data-accion="recargar">${t('ui.reintentar')}</button></div>${aviso()}`;
    },
  );
}

function pintarVista(ruta: Ruta, mio: number): void | Promise<void> {

  if (ruta.vista === 'ficha') {
    // La hoja llega antes de pintar: con la ficha puesta y sin ella, el primer toque se perdía.
    return conVista(VISTAS.panel, mio, (m) => void pintarFicha(ruta, m));
  } else if (ruta.vista === 'hoy') {
    return conVista(VISTAS.hoy, mio, ({ fechaDeHoy, montarHoy }) => {
      ponerPortada(t('hoy.titulo'), fechaDeHoy());
      sitio.innerHTML = `<div class="hoy"></div>${aviso()}`;
      vivo = montarHoy(sitio.querySelector<HTMLElement>('.hoy')!, { activo: ruta.id, montarManiqui });
    });
  } else if (ruta.vista === 'fin') {
    return conVista(VISTAS.fin, mio, ({ montarFin }) => {
      ponerPortada(t('fin.titulo'), t('fin.entradilla'));
      sitio.innerHTML = `<div class="fin"></div>${aviso()}`;
      montarFin(sitio.querySelector<HTMLElement>('.fin')!, ruta);
    });
  } else if (ruta.vista === 'progreso') {
    return conVista(VISTAS.progreso, mio, ({ montarProgreso }) => {
      ponerPortada(t('progreso.titulo'), t('progreso.entradilla'));
      sitio.innerHTML = `<div class="progreso"></div>${aviso()}`;
      montarProgreso(sitio.querySelector<HTMLElement>('.progreso')!);
    });
  } else if (ruta.vista === 'calendario') {
    return conVista(VISTAS.calendario, mio, ({ montarCalendario }) => {
      ponerPortada(t('calendario.titulo'), t('calendario.entradilla'));
      sitio.innerHTML = `<div class="agenda"></div>${aviso()}`;
      montarCalendario(sitio.querySelector<HTMLElement>('.agenda')!, ruta);
    });
  } else if (ruta.vista === 'rutinas') {
    return conVista(VISTAS.rutinas, mio, ({ montarListaRutinas }) => {
      ponerPortada(t('rutinas.titulo'), t('rutinas.entradilla'));
      sitio.innerHTML = `<div class="rutinas"></div>${aviso()}`;
      montarListaRutinas(sitio.querySelector<HTMLElement>('.rutinas')!);
    });
  } else if (ruta.vista === 'rutina') {
    const pintarRutina = (montar: (el: HTMLElement) => { titulo: string; entradilla?: string } | null): void => {
      sitio.innerHTML = `<div class="rutinas"></div>${aviso()}`;
      const montada = montar(sitio.querySelector<HTMLElement>('.rutinas')!);
      // Una rutina que no existe —borrada, o un enlace roto— lleva a la lista, no a una página vacía.
      if (!montada) { irA({ vista: 'rutinas', filtros: {} }); return; }
      ponerPortada(
        ruta.editar ? t('rutinas.editando').replace('{nombre}', montada.titulo) : montada.titulo,
        montada.entradilla ?? (ruta.compartida !== undefined ? t('rutinas.compartida_entradilla') : ''),
      );
    };
    if (ruta.compartida === undefined && !ruta.editar) {
      return conVista(VISTAS.rutinas, mio, ({ montarRutina }) => pintarRutina((el) => montarRutina(el, ruta.id ?? '')));
    } else {
      return conVista(VISTAS.editor, mio, ({ montarCompartida, montarEditor }) => pintarRutina((el) => (
        ruta.compartida !== undefined ? montarCompartida(el, ruta.compartida) : montarEditor(el, ruta.id ?? '')
      )));
    }
  } else if (ruta.vista === 'datos') {
    return conVista(VISTAS.datos, mio, ({ montarDatos }) => {
      ponerPortada(t('datos.titulo'), t('datos.entradilla'));
      sitio.innerHTML = `<div class="tus-datos"></div>${aviso()}`;
      montarDatos(sitio.querySelector<HTMLElement>('.tus-datos')!);
    });
  } else if (ruta.vista === 'favoritos') {
    if (ruta.ids?.length) recibirDeEnlace(ruta.ids, ids);
    pintarCatalogo(ruta, FICHAS.filter((f) => esFavorito(f.id) && coincide(f, ruta)));
  } else {
    pintarCatalogo(ruta, FICHAS.filter((f) => coincide(f, ruta)));
  }

}

async function alPulsar(e: MouseEvent): Promise<void> {
  const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!boton) return;
  if (boton.dataset.favorito) {
    alternar(boton.dataset.favorito);
    // En la ficha solo cambia la estrella: repintar destruía el maniquí y lo escrito en el registro.
    // La cabecera y su insignia se refrescan solas con la suscripción a los datos.
    if (rutaActual().vista === 'ficha') boton.outerHTML = botonFavorito(fichaPorId(boton.dataset.favorito)!);
    else { pintar(); }
    sitio.querySelector<HTMLElement>(`[data-favorito="${boton.dataset.favorito}"]`)?.focus({ preventScroll: true });
  }
  if (boton.dataset.accion === 'limpiar') irA({ vista: rutaActual().vista, filtros: {} });
  if (boton.dataset.accion === 'abrir-filtros') abrirPanel();
  if (boton.dataset.accion === 'cerrar-filtros') cerrarPanel();
  if (boton.dataset.chip) {
    const ruta = rutaActual();
    const id = boton.dataset.chip;
    const puestos = ruta.filtros.grupo ?? [];
    const grupo = puestos.includes(id) ? puestos.filter((x) => x !== id) : [...puestos, id];
    irA({ ...ruta, filtros: { ...ruta.filtros, grupo } });
  }
  if (boton.classList.contains('quitar')) {
    const { campo, valor } = boton.dataset as { campo: string; valor: string };
    const ruta = rutaActual();
    irA({ ...ruta, filtros: { ...ruta.filtros, [campo]: (ruta.filtros[campo] ?? []).filter((v) => v !== valor) } });
  }
  if (boton.dataset.accion === 'menu') menu(boton.getAttribute('aria-expanded') !== 'true');
  if (boton.dataset.accion === 'tema') cambiarTema();
  if (boton.dataset.accion === 'recargar') location.reload();
  if (boton.dataset.accion === 'idioma') {
    // Recarga a propósito: las cadenas se resuelven una vez al arrancar, y repintar con el idioma
    // viejo a medias es peor que un parpadeo.
    try {
      localStorage.setItem('idioma', document.documentElement.lang === 'es' ? 'en' : 'es');
      location.reload();
    } catch {
      // Sin almacenamiento no hay dónde recordarlo, y recargar devolvería el mismo idioma.
      anunciar(t('ui.sin_guardar_idioma'));
    }
  }
  if (boton.dataset.accion === 'compartir') {
    try {
      await navigator.clipboard.writeText(enlaceCompartir());
      boton.textContent = t('favoritos.copiado');
      anunciar(boton.textContent);
    } catch {
      // Sin permiso o sin portapapeles: el enlace a la vista, para copiarlo a mano.
      const campo = document.createElement('input');
      campo.readOnly = true;
      campo.value = enlaceCompartir();
      campo.className = 'compartir';
      campo.setAttribute('aria-label', t('favoritos.compartir'));
      boton.replaceWith(campo);
      campo.focus();
      campo.select();
      anunciar(t('rutinas.no_copiado'));
    }
  }
}

const escapar = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/**
 * Letras de la palabra más larga de un título, para el CSS (`--palabra`): el titular póster baja de
 * tamaño hasta que esa palabra cabe entera, en vez de partirse («ESTIRAMIENT / O»). Tras un guion
 * ya se puede cortar, así que «Chest-supported» cuenta como «supported».
 */
const palabra = (s: string): string =>
  `style="--palabra: ${Math.max(1, ...s.split(/\s+|(?<=-)/).map((p) => p.length))}"`;

/**
 * Modo hoja de revisión: `?hoja=<id>` pinta todas las vistas del movimiento en una sola imagen, para
 * revisarlo de un vistazo. Solo existe si el proyecto lleva el módulo `figura`, y no es una ruta
 * (`#/…`) a propósito: no es una pantalla del sitio, es una herramienta de trabajo.
 */
const revisar = new URLSearchParams(location.search).get('hoja');

if (revisar && cargarHoja) {
  // Envuelto en una función y no con await arriba del módulo: el objetivo de compilación no admite
  // await de primer nivel y el fallo aparece en `vite build`, no en desarrollo.
  void (async () => {
    const ficha = fichaPorId(revisar);
    const movimiento = await cargarMovimiento(ficha?.movimiento_id);
    if (!ficha || !movimiento) return;
    const { montarHoja } = await cargarHoja();
    await montarHoja(sitio, movimiento, `${ficha.nombre} — ${ficha.id}`);
  })();
} else {
  /*
   * Un solo oyente por contenedor que sobrevive al repintado. Registrarlo dentro de pintar() sumaría
   * uno por navegación y acabaría alternando el favorito dos veces.
   *
   * Y SON DOS, no uno: la cabecera es hermana de `#sitio`, no hija. Estuvo dentro, se sacó fuera
   * para que el navegador pudiera pintarla antes de ejecutar nada, y el oyente se quedó atrás: los
   * botones de idioma y de tema dejaron de hacer absolutamente nada. Sin error en consola, sin
   * fallo de compilación y sin que lo viera ninguna comprobación, porque ninguna los pulsaba.
   */
  sitio.addEventListener('click', alPulsar);
  cabeceraEl.addEventListener('click', alPulsar);
  alCambiarRuta(pintar);
  // Al cambiar de tema NO se repinta: eso destruía el maniquí, el cronómetro y lo escrito. Solo se
  // cambia lo que resuelve JavaScript: los iconos de la barra, los acentos de grupo y la escena 3D.
  alCambiarTema(() => {
    cabeceraEl.innerHTML = cabecera(rutaActual());
    document.querySelectorAll<HTMLElement>('[data-acento]').forEach((el) => {
      const color = acentoDe(el.dataset.acento!);
      if (!color) return;
      el.style.setProperty(el.dataset.acentoEn ?? '--acento-chip', color);
    });
    vivo?.retemar?.();
  });
  /*
   * La cabecera se refresca cuando cambian los datos, sin repintar la página: la insignia de
   * favoritos seguía diciendo 3 después de borrarlo todo en «Tus datos», porque esa pantalla no
   * repinta la cabecera y hasta cambiar de ruta nadie lo hacía.
   */
  suscribir(() => { cabeceraEl.innerHTML = cabecera(rutaActual()); inferiorEl.innerHTML = inferior(rutaActual()); });
  pintar();
}

/*
 * APP INSTALABLE Y SIN CONEXIÓN. En el gimnasio no siempre hay cobertura, y una app que se queda en
 * blanco en el sótano no sirve para lo que se abre allí. El service worker (public/sw.js) guarda lo
 * que se va pidiendo.
 *
 * Se registra DESPUÉS de cargar la página y solo en producción: registrarlo antes compite con la
 * primera pintura por la red —y eso es el LCP que vigila auditar.mjs—, y en desarrollo cachearía
 * los módulos de Vite y taparía cada cambio con la versión anterior.
 */
if (import.meta.env.PROD && 'serviceWorker' in navigator && !revisar) {
  addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Sin service worker la app funciona igual, solo que no sin conexión.
    });

    /*
     * LAS VISTAS PEREZOSAS, a la caché. El service worker guarda lo que se pide, así que una pantalla
     * que no se había abierto con red no abriría sin ella. Con la página ya usable y el service
     * worker al mando, se piden en un rato libre; y se vuelve a pedir lo que se cargó antes de que
     * tomara el control, que no pasó por él.
     */
    const guardarVistas = (): void => {
      void Promise.allSettled(Object.values(VISTAS).map((v) => v.traer())).then(() => {
        for (const r of performance.getEntriesByType('resource')) {
          if (r.name.startsWith(location.origin) && r.name.includes('/assets/') && r.name.endsWith('.js')) {
            void fetch(r.name).catch(() => undefined);
          }
        }
      });
    };
    const enReposo = (tarea: () => void): void => {
      if ('requestIdleCallback' in window) requestIdleCallback(tarea);
      else setTimeout(tarea, 2000);
    };
    if (navigator.serviceWorker.controller) enReposo(guardarVistas);
    else navigator.serviceWorker.addEventListener('controllerchange', () => enReposo(guardarVistas), { once: true });

    /*
     * Instalada, se trae YA lo que hace falta para abrir cualquier ficha: el visor, Three.js y el
     * modelo. Si no, una ficha nunca abierta con red no abriría sin ella, y eso es justo lo que se
     * descubre en el sótano. En una pestaña normal NO se hace: serían 150 kB de Three.js para
     * alguien que quizá solo mira el catálogo. Lo mismo el otro idioma: instalada tiene que poder
     * cambiar de idioma sin conexión, pero en una pestaña serían casi 100 kB que no se leen.
     */
    if (matchMedia('(display-mode: standalone)').matches) {
      const precargar = (): void => {
        void cargarFigura?.();
        precargarMovimientos();
        precargarOtroIdioma();
        void fetch(`${import.meta.env.BASE_URL}modelos/maniqui.glb`).catch(() => undefined);
      };
      enReposo(precargar);
    }
  });
}
