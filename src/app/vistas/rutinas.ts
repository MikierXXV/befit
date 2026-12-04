/**
 * Las rutinas: la lista y una rutina. El editor y la que llega por un enlace van en
 * `rutinas-editor.ts`, que se carga solo al entrar en ellos.
 *
 * Las de inicio se leen y se empiezan; para cambiarlas se copian. Las del visitante se editan en su
 * propia pantalla (`#/rutina/<id>/editar`) y no en la del detalle: mezclar leer y editar en la misma
 * vista dejaba un campo de texto encima de cada número, y en el gimnasio lo que se quiere es ver el
 * día y empezarlo, no un formulario.
 */

import { RUTINAS, etiqueta, fichaPorId } from '../contenido';
import {
  borrarRutina, buscarRutina, copiar, empezarDia, enlaceCompartir, misRutinas, nuevaRutina,
} from '../mis-rutinas';
import { claveRango, type Objetivo, type Rutina } from '../rutinas.js';
import { enlace, irA } from '../rutas';
import { t } from '../textos';

const idioma = (): string => document.documentElement.lang || 'es';
const numero = (n: number): string => new Intl.NumberFormat(idioma()).format(n);
export const escapar = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const plural = (clave: string, n: number): string =>
  t(`${clave}.${new Intl.PluralRules(idioma()).select(n) === 'one' ? 'una' : 'varias'}`).replace('{n}', numero(n));

/** «8–12 rep.» o «30–45 s»: la unidad la pone la ficha, que es la que sabe cómo se mide. */
export function textoRango(o: Objetivo): string {
  const rango = o.min === o.max ? numero(o.min) : `${numero(o.min)}–${numero(o.max)}`;
  const f = fichaPorId(o.ejercicio);
  return t(`rutinas.${claveRango(f?.medida, f?.lateralidad)}`).replace('{rango}', rango);
}

/** «3 × 8–12 rep.» */
export const textoObjetivo = (o: Objetivo): string =>
  t('rutinas.objetivo').replace('{series}', numero(o.series)).replace('{rango}', textoRango(o));

const ejerciciosDe = (r: Rutina): number => r.dias.reduce((n, d) => n + d.ejercicios.length, 0);

/* ------------------------------------------------------------------- lista -- */

export function montarListaRutinas(el: HTMLElement): void {
  const propias = misRutinas();
  el.innerHTML = `
    <section>
      <h2>${t('rutinas.tuyas')}</h2>
      ${propias.length ? `
        <ul class="tarjetas-rutina">${propias.map((r) => `
          <li><a href="${enlace({ vista: 'rutina', id: r.id, filtros: {} })}">
            <span class="nombre">${escapar(r.nombre)}</span>
            <span class="detalle">${plural('rutinas.dias', r.dias.length)} · ${plural('rutinas.ejercicios', ejerciciosDe(r))}</span>
          </a></li>`).join('')}
        </ul>` : `<p class="ayuda">${t('rutinas.sin_propias')}</p>`}
      <div class="fila">
        <button type="button" class="boton" data-nueva>${t('rutinas.nueva')}</button>
        <a class="boton" href="${enlace({ vista: 'calendario', filtros: {} })}">${t('calendario.planificar')}</a>
      </div>
    </section>
    <section>
      <h2>${t('rutinas.de_inicio')}</h2>
      <ul class="tarjetas-rutina">${RUTINAS.map((r) => `
        <li><a href="${enlace({ vista: 'rutina', id: r.id, filtros: {} })}">
          <span class="nombre">${escapar(r.nombre)}</span>
          <span class="resumen">${escapar(r.resumen)}</span>
          <span class="detalle">${escapar(etiqueta('nivel', r.nivel))} · ${plural('rutinas.por_semana', r.frecuencia)}</span>
        </a></li>`).join('')}
      </ul>
    </section>`;

  el.querySelector('[data-nueva]')?.addEventListener('click', () => {
    const r = nuevaRutina(t('rutinas.nombre_nueva'), t('rutinas.dia_n').replace('{n}', '1'));
    irA({ vista: 'rutina', id: r.id, editar: true, filtros: {} });
  });
}

/* ------------------------------------------------------------------ detalle -- */

/** El cuerpo de una rutina, para leer: sus días y sus ejercicios. Lo usan el detalle y la compartida. */
export function dias(r: Rutina, conEmpezar: boolean): string {
  return r.dias.map((d, i) => `
    <section class="dia">
      <div class="dia-cabeza">
        <h2>${escapar(d.nombre)}</h2>
        ${conEmpezar && d.ejercicios.length ? `<button type="button" class="boton" data-empezar="${i}">${t('rutinas.empezar')}</button>` : ''}
      </div>
      ${d.ejercicios.length ? `
        <ol class="objetivos">${d.ejercicios.map((o) => {
          const f = fichaPorId(o.ejercicio);
          return `<li><a href="${enlace({ vista: 'ficha', id: o.ejercicio, de: conEmpezar ? `${r.id}.${i}` : undefined, filtros: {} })}">${escapar(f?.nombre ?? o.ejercicio)}</a>
            <span class="objetivo">${textoObjetivo(o)}</span></li>`;
        }).join('')}
        </ol>` : `<p class="ayuda">${t('rutinas.dia_vacio')}</p>`}
    </section>`).join('');
}

export function montarRutina(el: HTMLElement, id: string): { titulo: string; entradilla: string } | null {
  const encontrada = buscarRutina(id);
  if (!encontrada) return null;
  const { rutina, deInicio } = encontrada;
  let estado = '';
  let confirmando = false;

  function pintar(): void {
    el.innerHTML = `
      <dl class="datos">
        ${deInicio ? `<div class="dato"><dt>${t('ficha.nivel')}</dt><dd>${escapar(etiqueta('nivel', deInicio.nivel))}</dd></div>
          <div class="dato"><dt>${t('rutinas.frecuencia')}</dt><dd>${plural('rutinas.por_semana', deInicio.frecuencia)}</dd></div>` : ''}
        <div class="dato"><dt>${t('rutinas.sesiones')}</dt><dd>${plural('rutinas.dias', rutina.dias.length)}</dd></div>
      </dl>
      <div class="fila acciones-rutina">
        ${deInicio
          ? `<button type="button" class="boton principal" data-copiar>${t('rutinas.copiar')}</button>`
          : confirmando
            ? `<button type="button" class="boton peligro" data-borrar-si>${t('rutinas.borrar_si')}</button>
               <button type="button" class="boton" data-borrar-no>${t('datos.cancelar')}</button>`
            : `<a class="boton principal" href="${enlace({ vista: 'rutina', id: rutina.id, editar: true, filtros: {} })}">${t('rutinas.editar')}</a>
               <button type="button" class="boton" data-compartir>${t('rutinas.compartir')}</button>
               <button type="button" class="boton" data-borrar>${t('rutinas.borrar')}</button>`}
      </div>
      <p class="estado" role="status">${estado}</p>
      ${dias(rutina, true)}
      ${deInicio?.matices ? `<section class="matices"><h2>${t('ficha.matices')}</h2><p>${escapar(deInicio.matices)}</p></section>` : ''}
      ${deInicio?.fuentes?.length ? `<section class="fuentes"><h2>${t('ficha.fuentes')}</h2><ul>${deInicio.fuentes.map(
        (s) => `<li>${s.url ? `<a href="${escapar(s.url)}" rel="noreferrer">${escapar(s.titulo)}</a>` : escapar(s.titulo)}${s.autor ? ` · ${escapar(s.autor)}` : ''}</li>`,
      ).join('')}</ul></section>` : ''}
      <p><a class="boton" href="${enlace({ vista: 'rutinas', filtros: {} })}"><span class="icono" aria-hidden="true">←</span>${t('rutinas.todas')}</a></p>`;
  }

  el.addEventListener('click', async (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!boton) return;
    const d = boton.dataset;
    if (d.empezar !== undefined) {
      empezarDia(rutina.id, Number(d.empezar));
      // Directo al primer ejercicio del día, con su maniquí: empezar el día ES abrir ese ejercicio.
      irA({ vista: 'hoy', id: rutina.dias[Number(d.empezar)]?.ejercicios[0]?.ejercicio, filtros: {} });
    }
    if ('copiar' in d) {
      const copia = copiar(rutina, t('rutinas.nombre_copia').replace('{nombre}', rutina.nombre));
      irA({ vista: 'rutina', id: copia.id, editar: true, filtros: {} });
    }
    if ('compartir' in d) {
      const url = enlaceCompartir(rutina);
      /*
       * La hoja de compartir del sistema si la hay —en el móvil es lo que se espera: WhatsApp,
       * mensajes, correo—, y si no, al portapapeles. Cancelar la hoja lanza un AbortError que no es
       * un fallo: no se cae al portapapeles por eso.
       */
      try {
        if (navigator.share) { await navigator.share({ title: rutina.nombre, url }); return; }
        await navigator.clipboard.writeText(url);
        estado = t('rutinas.copiado');
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        estado = t('rutinas.no_copiado');
      }
      pintar();
    }
    if ('borrar' in d) { confirmando = true; pintar(); el.querySelector<HTMLButtonElement>('[data-borrar-no]')?.focus(); }
    if ('borrarNo' in d) { confirmando = false; pintar(); el.querySelector<HTMLButtonElement>('[data-borrar]')?.focus(); }
    if ('borrarSi' in d) { borrarRutina(rutina.id); irA({ vista: 'rutinas', filtros: {} }); }
  });

  pintar();
  return { titulo: rutina.nombre, entradilla: deInicio?.resumen ?? '' };
}
