/**
 * El recorrido del modo entreno, como valores: qué ejercicio y qué serie tocan, y el resumen final.
 *
 * Puro, para probarlo sin navegador. Lo que pinta y navega está en `entreno/`.
 */

import { mejorMarca } from './calculos.js';

/**
 * @typedef {{ ejercicio: string, series?: number }} Prevista
 * @typedef {{ ejercicio: string, fecha: string, creada: number, peso?: number, reps?: number, segundos?: number }} Hecha
 */

/**
 * Cómo va el día: por cada ejercicio, las series previstas y las hechas HOY.
 *
 * Un ejercicio sin `series` previstas pide una: sin objetivo no hay manera de decir «terminado», y
 * con cero el día entero se daba por hecho antes de empezar. Si se hacen más de las previstas, sigue
 * completo: la serie de más no deshace lo hecho.
 *
 * `actual` es el primer ejercicio sin completar, o -1 si ya están todos. No es «el siguiente al
 * último anotado»: quien salta atrás a rematar uno y vuelve se encuentra donde lo dejó.
 *
 * @param {Prevista[]} ejercicios
 * @param {Hecha[]} series
 * @param {string} fecha
 */
export function recorrido(ejercicios, series, fecha) {
  const items = ejercicios.map((o) => {
    const previstas = Math.max(1, Math.floor(o.series ?? 1) || 1);
    const hechas = series.filter((s) => s.fecha === fecha && s.ejercicio === o.ejercicio).length;
    return { ejercicio: o.ejercicio, previstas, hechas, completo: hechas >= previstas };
  });
  const actual = items.findIndex((i) => !i.completo);
  return { items, total: items.length, hechos: items.filter((i) => i.completo).length, actual, terminado: items.length > 0 && actual === -1 };
}

/** La serie que toca de un ejercicio: «2 de 3». Pasada la última, se queda en ella. */
export const serieQueToca = (item) => ({ n: Math.min(item.hechas + 1, item.previstas), de: item.previstas });

/**
 * El ejercicio al que se va desde `indice`, o null si se sale del día por ese lado.
 * @param {number} indice
 * @param {1 | -1} paso
 * @param {number} total
 */
export function vecinoDe(indice, paso, total) {
  const i = indice + paso;
  return i >= 0 && i < total ? i : null;
}

/**
 * Lo hecho hoy en los ejercicios del día: series, ejercicios tocados, tiempo y mejor serie.
 *
 * El tiempo va del inicio del entreno a la ÚLTIMA serie anotada, no a «ahora»: así la pantalla final
 * dice lo mismo al abrirla mañana. Sin inicio —un enlace abierto en otro dispositivo—, de la primera
 * serie a la última, que es menos pero no inventa.
 *
 * La mejor es la de más 1RM si hay pesos y, si no, la de más repeticiones; solo si no hay ninguna de
 * esas, la de más segundos. No se mezclan kilos y segundos en una misma escala.
 *
 * @param {Hecha[]} series
 * @param {string} fecha
 * @param {string[]} ejercicios  los del día
 * @param {number | null} [inicio]  ms
 */
export function resumen(series, fecha, ejercicios, inicio = null) {
  const hoy = series.filter((s) => s.fecha === fecha && ejercicios.includes(s.ejercicio)).sort((a, b) => a.creada - b.creada);
  const primera = hoy[0]?.creada;
  const ultima = hoy[hoy.length - 1]?.creada;
  const desde = inicio !== null && primera !== undefined && inicio <= primera ? inicio : primera;
  return {
    series: hoy.length,
    ejercicios: new Set(hoy.map((s) => s.ejercicio)).size,
    segundos: desde === undefined || ultima === undefined ? 0 : Math.round((ultima - desde) / 1000),
    mejor: mejorMarca(hoy, 'reps') ?? mejorMarca(hoy, 'tiempo'),
  };
}
