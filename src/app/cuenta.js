// @ts-check
/**
 * La cuenta atrás de un estiramiento: preparación, un lado, cambio de lado y el otro lado. Puro y
 * con test; el reloj, el pitido y la pantalla viven en `vistas/registro.ts`.
 *
 * Decide QUÉ TOCA AHORA a partir del tiempo transcurrido, no con un contador que se decrementa: un
 * `setInterval` en una pestaña en segundo plano se retrasa, y la hora de inicio no.
 */

/** Segundos para colocarse antes del primer lado. */
export const PREPARACION = 5;
/** Segundos para pasar al otro lado: cambiar de postura, no descansar. */
export const CAMBIO = 5;

/**
 * @typedef {{ tipo: 'preparacion' | 'lado' | 'cambio', duracion: number, lado?: 1 | 2 }} Fase
 * @typedef {{ indice: number, fase: Fase, restante: number, fin: boolean }} Estado
 */

/**
 * Las fases de una serie. Con `porLado`, el lado 1 (el izquierdo), un cambio y el lado 2; sin él, un
 * solo tramo sin rótulo de lado.
 *
 * @param {number} segundos  Duración de cada lado.
 * @param {boolean} porLado
 * @returns {Fase[]}
 */
export function fases(segundos, porLado) {
  /** @type {Fase[]} */
  const lista = [{ tipo: 'preparacion', duracion: PREPARACION }];
  if (porLado) {
    lista.push({ tipo: 'lado', duracion: segundos, lado: 1 }, { tipo: 'cambio', duracion: CAMBIO }, { tipo: 'lado', duracion: segundos, lado: 2 });
  } else {
    lista.push({ tipo: 'lado', duracion: segundos });
  }
  return lista;
}

/**
 * Dónde va la cuenta tras `transcurrido` segundos: la fase, los segundos que le quedan (redondeados
 * hacia arriba, como el reloj) y si ya acabó todo. Una fase empieza en el instante exacto en que
 * acaba la anterior, de modo que el cambio de fase se detecta por el cambio de `indice`.
 *
 * @param {Fase[]} lista
 * @param {number} transcurrido
 * @returns {Estado}
 */
export function estadoEn(lista, transcurrido) {
  let resto = Math.max(0, transcurrido);
  for (let indice = 0; indice < lista.length; indice++) {
    const fase = /** @type {Fase} */ (lista[indice]);
    if (resto < fase.duracion) return { indice, fase, restante: Math.ceil(fase.duracion - resto), fin: false };
    resto -= fase.duracion;
  }
  const ultima = /** @type {Fase} */ (lista[lista.length - 1]);
  return { indice: lista.length - 1, fase: ultima, restante: 0, fin: true };
}

/**
 * Los segundos que se anotan: los de UN lado, que es lo que dice la ficha, hecha la cuenta entera.
 * Si se para antes de acabar el primer lado, lo transcurrido de él; si se pasó al segundo, el
 * objetivo completo (el segundo lado puede estar a medias, pero el primero no lo estaba).
 *
 * @param {Fase[]} lista
 * @param {number} transcurrido
 */
export function segundosHechos(lista, transcurrido) {
  const lados = lista.filter((f) => f.tipo === 'lado');
  const objetivo = lados[0]?.duracion ?? 0;
  const e = estadoEn(lista, transcurrido);
  if (e.fin) return objetivo;
  if (e.fase.tipo === 'preparacion') return 0;
  if (e.fase.tipo === 'lado' && e.indice === lista.findIndex((f) => f.tipo === 'lado')) {
    return Math.min(objetivo, Math.floor(transcurrido - PREPARACION));
  }
  return objetivo;
}

/**
 * El objetivo por defecto de la cuenta, por orden: el de la rutina de hoy, la pauta de la ficha, lo
 * último que se anotó y 30 s (la mitad baja de lo que recomienda el ACSM, un punto de partida).
 *
 * @param {{ rutina?: number, pauta?: number, ultimo?: number }} fuentes
 */
export function objetivoPorDefecto({ rutina, pauta, ultimo }) {
  return [rutina, pauta, ultimo].find((n) => typeof n === 'number' && n > 0) ?? 30;
}
