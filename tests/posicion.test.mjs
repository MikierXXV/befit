import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerOrigen, posicionDe } from '../src/app/posicion.js';

const dia = [{ ejercicio: 'press', series: 3 }, { ejercicio: 'sentadilla', series: 4 }];
const grupo = ['goblet', 'sentadilla', 'frontal'];

test('el origen sale de la ruta, y lo que no se entiende no es origen', () => {
  assert.deepEqual(leerOrigen('hoy'), { tipo: 'hoy' });
  assert.deepEqual(leerOrigen('torso-pierna.2'), { tipo: 'dia', rutina: 'torso-pierna', dia: 2 });
  for (const malo of [undefined, '', 'torso-pierna', '.1', 'x.y']) assert.equal(leerOrigen(malo), null);
});

test('desde un día: su posición y su objetivo', () => {
  assert.deepEqual(posicionDe('sentadilla', dia, grupo), { n: 2, m: 2, objetivo: dia[1] });
});

test('desde el catálogo, o fuera del día: la posición en el grupo', () => {
  assert.deepEqual(posicionDe('sentadilla', [], grupo), { n: 2, m: 3, objetivo: null });
  assert.deepEqual(posicionDe('goblet', dia, grupo), { n: 1, m: 3, objetivo: null });
});
