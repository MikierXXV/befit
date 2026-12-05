/**
 * Cómo se escribe una rutina: escapar, plurales y el objetivo de un ejercicio. Es lo único que
 * necesita la primera carga; la lista y el detalle van en `rutinas-lista.ts`, que llega al entrar.
 */

import { fichaPorId } from '../contenido';
import { claveRango, type Objetivo } from '../rutinas.js';
import { t } from '../textos';

const idioma = (): string => document.documentElement.lang || 'es';
const numero = (n: number): string => new Intl.NumberFormat(idioma()).format(n);
export const escapar = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const plural = (clave: string, n: number): string =>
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
