import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recorrido, resumen, serieQueToca, vecinoDe } from '../src/app/entreno.js';

const dia = [{ ejercicio: 'press', series: 3 }, { ejercicio: 'remo', series: 2 }, { ejercicio: 'plancha' }];
const s = (ejercicio, creada, extra = {}, fecha = '2026-12-06') => ({ ejercicio, fecha, creada, ...extra });

test('sin series hechas toca el primero, su primera serie', () => {
  const r = recorrido(dia, [], '2026-12-06');
  assert.equal(r.actual, 0);
  assert.equal(r.hechos, 0);
  assert.equal(r.terminado, false);
  assert.deepEqual(serieQueToca(r.items[0]), { n: 1, de: 3 });
});

test('solo cuentan las series de hoy y de ese ejercicio', () => {
  const r = recorrido(dia, [s('press', 1), s('press', 2, {}, '2026-12-05'), s('remo', 3)], '2026-12-06');
  assert.equal(r.items[0].hechas, 1);
  assert.deepEqual(serieQueToca(r.items[0]), { n: 2, de: 3 });
  assert.equal(r.items[1].hechas, 1);
});

test('toca el primero sin completar, aunque se hayan hecho otros después', () => {
  const r = recorrido(dia, [s('remo', 1), s('remo', 2), s('press', 3)], '2026-12-06');
  assert.equal(r.items[1].completo, true);
  assert.equal(r.actual, 0);
  assert.equal(r.hechos, 1);
});

test('un ejercicio sin series previstas pide una; de más no deshace', () => {
  const r = recorrido(dia, [s('plancha', 1), s('press', 2), s('press', 3), s('press', 4), s('press', 5)], '2026-12-06');
  assert.equal(r.items[2].previstas, 1);
  assert.equal(r.items[2].completo, true);
  assert.equal(r.items[0].completo, true);
  assert.deepEqual(serieQueToca(r.items[0]), { n: 3, de: 3 });
});

test('terminado cuando están todos, y un día vacío no está terminado', () => {
  const todo = [s('press', 1), s('press', 2), s('press', 3), s('remo', 4), s('remo', 5), s('plancha', 6)];
  const r = recorrido(dia, todo, '2026-12-06');
  assert.equal(r.terminado, true);
  assert.equal(r.actual, -1);
  assert.equal(recorrido([], [], '2026-12-06').terminado, false);
});

test('anterior y siguiente no se salen del día', () => {
  assert.equal(vecinoDe(0, -1, 3), null);
  assert.equal(vecinoDe(0, 1, 3), 1);
  assert.equal(vecinoDe(2, 1, 3), null);
  assert.equal(vecinoDe(2, -1, 3), 1);
});

test('el resumen cuenta lo de hoy en los ejercicios del día', () => {
  const series = [
    s('press', 1000, { peso: 60, reps: 8 }), s('press', 61000, { peso: 70, reps: 5 }),
    s('remo', 121000, { peso: 50, reps: 10 }), s('otro', 130000, { peso: 999, reps: 1 }), s('press', 5, { peso: 1, reps: 1 }, '2026-12-05'),
  ];
  const r = resumen(series, '2026-12-06', ['press', 'remo'], 0);
  assert.equal(r.series, 3);
  assert.equal(r.ejercicios, 2);
  assert.equal(r.segundos, 121);
  assert.equal(r.mejor.ejercicio, 'press');
  assert.equal(r.mejor.peso, 70);
});

test('el tiempo parte de la primera serie si no hay inicio, o si el inicio es posterior', () => {
  const series = [s('press', 10000, { reps: 8 }), s('press', 70000, { reps: 9 })];
  assert.equal(resumen(series, '2026-12-06', ['press']).segundos, 60);
  assert.equal(resumen(series, '2026-12-06', ['press'], 99999).segundos, 60);
  assert.equal(resumen(series, '2026-12-06', ['press'], 0).segundos, 70);
});

test('sin series el resumen es cero y sin mejor; de solo segundos, la de más segundos', () => {
  const vacio = resumen([], '2026-12-06', ['press']);
  assert.deepEqual([vacio.series, vacio.segundos, vacio.mejor], [0, 0, null]);
  const t = resumen([s('plancha', 1, { segundos: 30 }), s('plancha', 2, { segundos: 45 })], '2026-12-06', ['plancha']);
  assert.equal(t.mejor.segundos, 45);
});
