/**
 * Qué músculo cae en cada trozo de piel del maniquí, para teñir los que trabaja un ejercicio.
 *
 * La malla no tiene anatomía: es una piel lisa con huesos. Cada vértice se asigna por el hueso que
 * más lo mueve y por hacia dónde mira en la postura de reposo (en T, mirando a +Z, brazos a lo largo
 * de X, palmas abajo; la izquierda del maniquí es +X). Es APROXIMADO a propósito y no toca la
 * geometría, que es la que usa el validador de movimiento.
 *
 * Los músculos sin región clara (serrato, oblicuos, flexores de cadera, sóleo frente a gemelo) no
 * se devuelven nunca: se quedan solo en el mapa SVG. Mejor no teñir que teñir lo que no es.
 *
 * Puro y sin Three.js, para poder probarlo con `node --test`.
 */

/**
 * @param {string} hueso  nombre del hueso dominante («DEF-thighL»)
 * @param {number[]} p    posición en reposo, en metros
 * @param {number[]} n    normal en reposo
 * @returns {string|null} id de músculo del vocabulario de las fichas
 */
export function musculoDe(hueso, p, n) {
  const [x, y] = p;
  const [nx, ny, nz] = n;
  const parte = hueso.replace(/^DEF-/, '').replace(/[.]?[LR]$/, '');
  // El lado se saca de la posición y no del nombre: los huesos del tronco no tienen lado.
  const lado = x >= 0 ? 1 : -1;
  const delante = nz >= 0;

  switch (parte) {
    case 'thigh':
      // La cara que mira al otro muslo son los aductores.
      if (-nx * lado > Math.abs(nz) && y > 0.62) return 'aductores';
      // Por fuera y arriba, sobre el trocánter, el glúteo medio. Solo con la cadera era una franja
      // por encima de 0,95 m que no se veía en ningún ejercicio tumbado de lado ni en el 90/90.
      if (nx * lado > Math.abs(nz) && y > 0.84) return 'gluteo_medio';
      // El cuádriceps rodea el muslo por fuera: con la mitad justa, de perfil salía una franja.
      if (nz > -0.4) return 'cuadriceps';
      return y > 0.8 ? 'gluteo_mayor' : 'isquiotibiales';
    case 'hips':
      if (nx * lado > Math.abs(nz) && y > 0.95) return 'gluteo_medio';
      if (!delante) return y < 1.06 ? 'gluteo_mayor' : 'erectores';
      return y > 0.97 ? 'abdomen' : null;
    case 'shin':
      return !delante && y > 0.28 ? 'gemelos' : null;
    case 'spine001':
      if (Math.abs(nx) > Math.abs(nz)) return null;
      return delante ? 'abdomen' : 'erectores';
    case 'spine002':
      if (!delante) return Math.abs(x) < 0.06 ? 'erectores' : 'dorsal';
      if (Math.abs(nx) > Math.abs(nz)) return null;
      return y < 1.27 ? 'abdomen' : 'pectoral';
    case 'spine003':
      if (delante) return 'pectoral';
      return y < 1.42 && Math.abs(x) > 0.08 ? 'dorsal' : 'trapecio_medio';
    case 'shoulder':
      if (ny > 0.6 && Math.abs(x) < 0.14) return 'trapecio_superior';
      return delante ? 'pectoral' : 'trapecio_medio';
    case 'neck':
      return delante ? null : 'trapecio_superior';
    case 'upper_arm':
      if (Math.abs(x) < 0.24) {
        if (ny > Math.abs(nz)) return 'deltoides_lateral';
        return delante ? 'deltoides_anterior' : 'deltoides_posterior';
      }
      return delante ? 'biceps' : 'triceps';
    case 'forearm':
      return 'antebrazo';
    default:
      return null;
  }
}

/**
 * Cuánto se tiñe un músculo en un ejercicio: principal fuerte, sinergista suave, y nada para el
 * resto. Los estabilizadores se quedan en el mapa: teñidos, en una sentadilla trabajaba todo el
 * cuerpo y no se distinguía qué mueve el ejercicio.
 */
export function tinteDe(musculo, musculos, opacidad) {
  if (!musculo) return 0;
  if (musculos?.principal?.includes(musculo)) return opacidad.principal;
  if (musculos?.sinergista?.includes(musculo)) return opacidad.sinergista;
  return 0;
}
