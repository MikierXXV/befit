/**
 * La pantalla final del entreno (`#/fin?de=…`): lo hecho hoy, sin celebraciones.
 *
 * Series, tiempo y la mejor serie salen de `resumen` (entreno.js), con los mismos números que el
 * resto de la app. Sin confeti ni animación: lo que se ve es un resumen, y se lee igual con el
 * movimiento reducido.
 */

import { datos } from '../almacen';
import { hoy, reloj } from '../calculos.js';
import { fichaPorId } from '../contenido';
import { pararDescanso } from '../descanso';
import { resumen } from '../entreno.js';
import { enlace, type Ruta } from '../rutas';
import { t } from '../textos';
import { ejerciciosDe, inicioDe } from './index';

const escapar = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const con = (clave: string, valores: Record<string, string | number>): string =>
  Object.entries(valores).reduce((texto, [k, v]) => texto.replace(`{${k}}`, String(v)), t(clave));

function textoSerie(s: { peso?: number; reps?: number; segundos?: number }): string {
  if (s.segundos !== undefined) return con('registro.formato.segundos', { v: s.segundos });
  return s.peso ? con('registro.formato.peso_reps', { peso: s.peso, reps: s.reps ?? 0 }) : con('registro.formato.reps', { v: s.reps ?? 0 });
}

export function montarFin(el: HTMLElement, ruta: Ruta): void {
  const de = ruta.de ?? 'hoy';
  // Terminado el día, la barra del descanso solo taparía el resumen y el pie.
  pararDescanso();
  const ids = ejerciciosDe(de).map((o) => o.ejercicio);
  const r = resumen(datos().series, hoy(), ids, inicioDe(de));
  const nombre = r.mejor ? fichaPorId(r.mejor.ejercicio)?.nombre ?? r.mejor.ejercicio : '';
  el.innerHTML = r.series === 0
    ? `<p class="ayuda">${t('fin.vacio')}</p>`
    : `<dl class="datos">
        <div class="dato"><dt>${t('fin.series')}</dt><dd>${r.series}</dd></div>
        <div class="dato"><dt>${t('fin.tiempo')}</dt><dd>${reloj(r.segundos)}</dd></div>
        ${r.mejor ? `<div class="dato"><dt>${t('fin.mejor')}</dt><dd>${escapar(nombre)} · <span class="serie">${textoSerie(r.mejor)}</span></dd></div>` : ''}
      </dl>`;
  el.insertAdjacentHTML('beforeend', `<p><a class="boton principal" href="${enlace({ vista: 'hoy', filtros: {} })}">${t('fin.volver')}</a></p>`);
}
