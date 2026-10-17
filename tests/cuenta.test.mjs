/**
 * La cuenta atrás de un estiramiento por lado. Un fallo aquí hace sonar el aviso de cambio de lado
 * en el momento que no es, o anota los segundos de un lado que no se hizo.
 *
 *   npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAMBIO, PREPARACION, estadoEn, fases, objetivoPorDefecto, segundosHechos } from '../src/app/cuenta.js';

test('por lado: preparación, lado izquierdo, cambio y lado derecho', () => {
  const lista = fases(30, true);
  assert.deepEqual(lista.map((f) => [f.tipo, f.lado, f.duracion]), [
    ['preparacion', undefined, PREPARACION], ['lado', 1, 30], ['cambio', undefined, CAMBIO], ['lado', 2, 30],
  ]);
});

test('sin lados: preparación y un solo tramo, sin rótulo de lado', () => {
  const lista = fases(40, false);
  assert.equal(lista.length, 2);
  assert.equal(lista[1].lado, undefined);
});

test('el estado sigue al tiempo: restantes redondeados hacia arriba y cambio de fase en el instante exacto', () => {
  const lista = fases(30, true);
  assert.deepEqual([estadoEn(lista, 0).indice, estadoEn(lista, 0).restante], [0, 5]);
  assert.equal(estadoEn(lista, 4.1).restante, 1);
  const inicio = estadoEn(lista, PREPARACION);
  assert.deepEqual([inicio.fase.lado, inicio.restante], [1, 30]);
  assert.equal(estadoEn(lista, PREPARACION + 29.5).restante, 1);
  assert.equal(estadoEn(lista, PREPARACION + 30).fase.tipo, 'cambio');
  const segundo = estadoEn(lista, PREPARACION + 30 + CAMBIO);
  assert.deepEqual([segundo.indice, segundo.fase.lado, segundo.restante, segundo.fin], [3, 2, 30, false]);
});

test('al acabar el segundo lado la cuenta termina, y pasarse no la reabre', () => {
  const lista = fases(30, true);
  const total = PREPARACION + 30 + CAMBIO + 30;
  assert.equal(estadoEn(lista, total - 0.01).fin, false);
  assert.equal(estadoEn(lista, total).fin, true);
  assert.equal(estadoEn(lista, total + 100).restante, 0);
  assert.equal(estadoEn(lista, -3).indice, 0);
});

test('los segundos que se anotan son los de un lado: el objetivo si acabó o pasó al segundo, lo hecho si paró en el primero', () => {
  const lista = fases(30, true);
  assert.equal(segundosHechos(lista, 2), 0); // aún preparándose
  assert.equal(segundosHechos(lista, PREPARACION + 12.9), 12);
  assert.equal(segundosHechos(lista, PREPARACION + 30 + 1), 30); // en el cambio
  assert.equal(segundosHechos(lista, PREPARACION + 30 + CAMBIO + 8), 30); // a medias en el segundo
  assert.equal(segundosHechos(lista, 999), 30);
  assert.equal(segundosHechos(fases(45, false), PREPARACION + 20), 20);
});

test('el objetivo sale de la rutina, luego de la pauta, luego de lo último anotado y si no 30', () => {
  assert.equal(objetivoPorDefecto({ rutina: 45, pauta: 30, ultimo: 20 }), 45);
  assert.equal(objetivoPorDefecto({ pauta: 40, ultimo: 20 }), 40);
  assert.equal(objetivoPorDefecto({ ultimo: 20 }), 20);
  assert.equal(objetivoPorDefecto({}), 30);
  assert.equal(objetivoPorDefecto({ rutina: 0, pauta: undefined, ultimo: 25 }), 25);
});
