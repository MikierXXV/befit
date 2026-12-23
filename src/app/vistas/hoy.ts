/**
 * «Hoy»: la sesión en el gimnasio.
 *
 * Arriba, lo hecho hoy —ejercicios en el orden en que se empezaron, series y kilos—; debajo, el
 * ejercicio activo con su maniquí y su registro. Se cambia de ejercicio tocando otro de la lista o
 * añadiendo uno del catálogo, sin salir de la pantalla.
 *
 * UN SOLO MANIQUÍ, el del ejercicio activo (regla 4). Uno por ejercicio de la lista serían cinco o
 * seis contextos WebGL en un móvil de gimnasio, y los navegadores empiezan a matar contextos antes
 * de llegar a diez: el síntoma sería un maniquí en blanco lejos de su causa.
 */

import { ICONOS } from '../iconos';
import { datos } from '../almacen';
import { ejerciciosDelDia, hoy, volumen } from '../calculos.js';
import { fichaPorId, grupoPorId, proporcionDe, type Ficha } from '../contenido';
import { favoritos } from '../favoritos';
import { dejarPlan, planDeHoy } from '../mis-rutinas';
import { mantenerEncendida } from '../pantalla';
import { progreso } from '../rutinas.js';
import { enlace, irA } from '../rutas';
import { temaActual } from '../tema';
import { t } from '../textos';
import { conectarElegir, elegirEjercicio } from './elegir-ejercicio';
import { portada } from './portada-rutina';
import { montarRegistro } from './registro';
import { textoObjetivo, textoRango } from './rutinas';

export interface OpcionesHoy {
  /** El ejercicio que se abre: el de la ruta, o si no el último que se tocó hoy. */
  activo?: string;
  /** Monta el maniquí de una ficha. Lo pone quien sabe si el proyecto lleva el módulo `figura`. */
  montarManiqui: (contenedor: HTMLElement, f: Ficha) => Promise<{ destruir(): void; retemar?(): void } | null>;
}

const idioma = (): string => document.documentElement.lang || 'es';
const numero = (n: number): string => new Intl.NumberFormat(idioma(), { maximumFractionDigits: 1 }).format(n);

/** «1 serie», «3 series»: la regla de plural la pone el idioma, no un `n === 1`. */
const plural = (clave: string, n: number): string =>
  t(`${clave}.${new Intl.PluralRules(idioma()).select(n) === 'one' ? 'una' : 'varias'}`).replace('{n}', numero(n));

const escapar = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** La fecha de hoy, larga, para la entradilla: «jueves, 24 de septiembre». */
export const fechaDeHoy = (): string =>
  new Intl.DateTimeFormat(idioma(), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

export function montarHoy(el: HTMLElement, opciones: OpcionesHoy): { destruir(): void; retemar(): void } {
  let destruido = false;
  let maniqui: { destruir(): void; retemar?(): void } | null = null;
  // La pantalla encendida mientras se está aquí: es la que queda abierta en el banco entre series.
  mantenerEncendida('hoy', true);

  const delDia = (): ReturnType<typeof ejerciciosDelDia> => ejerciciosDelDia(datos().series, hoy());
  const ultimoTocado = (): string | undefined =>
    datos().series.filter((s) => s.fecha === hoy()).sort((a, b) => b.creada - a.creada)[0]?.ejercicio;
  const plan = planDeHoy();
  const avance = (): ReturnType<typeof progreso> =>
    plan ? progreso({ nombre: plan.nombreDia, ejercicios: plan.ejercicios }, datos().series.filter((s) => s.fecha === hoy())) : [];
  /*
   * El activo: el que pida la ruta; si no, con plan, el primero que aún no está completo —abrir
   * «Hoy» en mitad de la sesión deja justo en lo que toca—; y si no, el último que se tocó.
   */
  const activo = fichaPorId(opciones.activo ?? '')
    ?? fichaPorId(avance().find((o) => !o.completo)?.ejercicio ?? '')
    ?? fichaPorId(ultimoTocado() ?? '');

  /*
   * Añadir un ejercicio abre los carteles del catálogo (elegir-ejercicio.ts). Fue un <select>
   * agrupado por patrón: con cincuenta ejercicios valía, con más de cien era una rueda de nombres.
   */
  const selector = (): string =>
    `<div class="anadir">${elegirEjercicio((id) => enlace({ vista: 'hoy', id, filtros: {} }))}</div>`;

  function cabeza(): string {
    const dia = delDia();
    const planeado = avance();
    const enPlan = new Set(planeado.map((o) => o.ejercicio));
    /*
     * Con plan, la lista es el plan en su orden, y detrás lo hecho fuera de él. Sin plan, lo hecho
     * en el orden en que se empezó. El activo sale aunque no tenga series: acaba de elegirse y es
     * donde se está.
     */
    const hechos = dia.filter((e) => !enPlan.has(e.ejercicio));
    const filas: Array<{ ejercicio: string; texto: string; completo?: boolean }> = [
      ...planeado.map((o) => ({
        ejercicio: o.ejercicio,
        texto: `${t('hoy.hechas').replace('{hechas}', numero(o.hechas)).replace('{total}', numero(o.series))} · ${textoRango(o)}`,
        completo: o.completo,
      })),
      ...hechos.map((e) => ({ ejercicio: e.ejercicio, texto: plural('hoy.series', e.series.length) })),
    ];
    if (activo && !filas.some((f) => f.ejercicio === activo.id)) filas.push({ ejercicio: activo.id, texto: plural('hoy.series', 0) });
    const lista = filas;
    const series = dia.flatMap((e) => e.series);
    const kilos = volumen(series);
    return `
      ${plan ? `
        <div class="plan">
          <p><span class="rutina">${escapar(plan.rutina.nombre)}</span> · <strong>${escapar(plan.nombreDia)}</strong></p>
          ${planeado.length ? `<a class="boton principal" href="${enlace({ vista: 'ficha', id: (planeado.find((o) => !o.completo) ?? planeado[0])!.ejercicio, de: 'hoy', entreno: true, filtros: {} })}">${t('entreno.entrenar')}</a>` : ''}
          <button type="button" class="boton plano" data-dejar-plan>${t('hoy.dejar_plan')}</button>
          ${portada([plan], 'p')}
        </div>` : ''}
      ${series.length ? `
        <dl class="datos">
          <div class="dato"><dt>${t('hoy.ejercicios')}</dt><dd>${numero(dia.length)}</dd></div>
          <div class="dato"><dt>${t('hoy.series_total')}</dt><dd>${numero(series.length)}</dd></div>
          ${kilos ? `<div class="dato"><dt>${t('hoy.volumen')}</dt><dd>${t('registro.formato.kg').replace('{v}', numero(kilos))}</dd></div>` : ''}
        </dl>` : ''}
      ${lista.length ? `
        <nav aria-label="${t('hoy.lista')}">
          <ol class="ejercicios-hoy">${lista.map(({ ejercicio, texto, completo }) => {
            const f = fichaPorId(ejercicio);
            const acento = f ? grupoPorId(f.grupo_id)?.color_acento?.[temaActual()] : undefined;
            return `<li><a href="${enlace({ vista: 'hoy', id: ejercicio, filtros: {} })}" ${ejercicio === activo?.id ? 'aria-current="true"' : ''} ${completo ? 'data-completo' : ''}>
              <span class="miniatura"><img src="${import.meta.env.BASE_URL}carteles/${ejercicio}.png" alt="" decoding="async" loading="lazy" width="340" height="476" onerror="this.hidden = true" /></span>
              <span class="nombre">${completo ? `<span class="icono hecho" aria-hidden="true">${ICONOS.marca}</span>` : ''}<span class="punto" aria-hidden="true" data-acento="${f?.grupo_id ?? ''}" ${acento ? `style="--acento-chip: ${acento}"` : ''}></span>${escapar(f?.nombre ?? ejercicio)}</span>
              <span class="cuantas">${texto}</span></a></li>`;
          }).join('')}
          </ol>
        </nav>` : ''}
      ${selector()}
      ${dia.length ? `<p class="enlace-progreso"><a href="${enlace({ vista: 'progreso', filtros: {} })}">${t('hoy.ver_progreso')}</a></p>` : ''}`;
  }

  function pintarCabeza(): void {
    const sitioCabeza = el.querySelector<HTMLElement>('.hoy-cabeza');
    if (sitioCabeza) sitioCabeza.innerHTML = cabeza();
  }

  const objetivoDe = (id: string): ReturnType<typeof avance>[number] | undefined => avance().find((o) => o.ejercicio === id);

  const proporcion = (f: Ficha): string | undefined =>
    proporcionDe(f.movimiento_id);

  el.innerHTML = `
    <div class="hoy-cabeza">${cabeza()}</div>
    ${activo ? `
      <section class="activo" aria-labelledby="activo-titulo">
        <h2 id="activo-titulo"><a href="${enlace({ vista: 'ficha', id: activo.id, de: 'hoy', filtros: {} })}">${escapar(activo.nombre)}</a></h2>
        ${objetivoDe(activo.id) ? `<p class="objetivo">${t('hoy.objetivo').replace('{objetivo}', textoObjetivo(objetivoDe(activo.id)!))}</p>` : ''}
        <!--
          El maniquí primero, como en la ficha: abrir un ejercicio es verlo. Pero COMPACTO y sin el
          mapa muscular, que aquí se queda solo en la ficha. Estuvo debajo del registro porque con
          el maniquí entero y su mapa delante el formulario quedaba a dos pantallas; y debajo, al
          abrir un ejercicio no se veía el maniquí. Compacto caben los dos en una pantalla de móvil.
        -->
        <div class="figura" ${proporcion(activo) ? `style="--proporcion-lienzo: ${proporcion(activo)}"` : ''}></div>
        <div class="registro"></div>
      </section>` : `
      <div class="vacio">
        <p>${t('hoy.vacio')}</p>
        <div class="fila">
          <a class="boton" href="${enlace({ vista: 'rutinas', filtros: {} })}">${t('hoy.seguir_rutina')}</a>
          <a class="boton" href="${enlace({ vista: 'calendario', filtros: {} })}">${t('calendario.titulo')}</a>
        </div>
        ${favoritos().length ? `
          <p>${t('hoy.desde_favoritos')}</p>
          <ul class="atajos">${favoritos().map((id) => fichaPorId(id)).filter((f): f is Ficha => !!f)
            .map((f) => `<li><a class="boton" href="${enlace({ vista: 'hoy', id: f.id, filtros: {} })}">${escapar(f.nombre)}</a></li>`).join('')}</ul>` : ''}
      </div>`}`;

  el.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-dejar-plan]')) {
      dejarPlan();
      irA({ vista: 'hoy', id: activo?.id, filtros: {} });
    }
  });

  conectarElegir(el);

  if (activo) {
    montarRegistro(el.querySelector<HTMLElement>('.registro')!, activo, { compacto: true, alCambiar: pintarCabeza, objetivo: objetivoDe(activo.id)?.max });
    const hueco = el.querySelector<HTMLElement>('.figura')!;
    void opciones.montarManiqui(hueco, activo).then((m) => {
      // Si se salió de la pantalla mientras cargaba, el maniquí nace ya sobrando: se libera en el
      // acto. Si no, se quedaba un contexto WebGL vivo sin página que lo enseñara.
      if (destruido) m?.destruir();
      else maniqui = m;
    });
  }

  return {
    retemar(): void { maniqui?.retemar?.(); },
    destruir(): void {
      destruido = true;
      maniqui?.destruir();
      maniqui = null;
      mantenerEncendida('hoy', false);
    },
  };
}
