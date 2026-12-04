/**
 * El «N de M» de una ficha: por dónde se va en lo que se está recorriendo.
 *
 * Si se llega desde un día de rutina o desde el plan de hoy, la posición es la de ese día y el
 * objetivo (series y rango) es el suyo; desde el catálogo, o si el ejercicio no está en ese día, es
 * la posición dentro de su grupo. Puro, para poder probarlo sin navegador.
 */

/**
 * Lee el `de=` de la ruta: «hoy», «<rutina>.<día>» o nada.
 * @returns {{tipo: 'hoy'} | {tipo: 'dia', rutina: string, dia: number} | null}
 */
export function leerOrigen(de) {
  if (de === 'hoy') return { tipo: 'hoy' };
  const [, rutina, dia] = /^(.+)\.(\d+)$/.exec(de ?? '') ?? [];
  return rutina ? { tipo: 'dia', rutina, dia: Number(dia) } : null;
}

/**
 * @template {{ejercicio: string}} O
 * @param {string} id          ejercicio abierto
 * @param {O[]} delDia         ejercicios del día de origen (vacío si no hay)
 * @param {string[]} delGrupo  ids del grupo, en su orden
 * @returns {{n: number, m: number, objetivo: O | null}}
 */
export function posicionDe(id, delDia, delGrupo) {
  const i = delDia.findIndex((o) => o.ejercicio === id);
  if (i >= 0) return { n: i + 1, m: delDia.length, objetivo: delDia[i] };
  return { n: delGrupo.indexOf(id) + 1, m: delGrupo.length, objetivo: null };
}
