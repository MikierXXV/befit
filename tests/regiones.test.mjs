import { test } from 'node:test';
import assert from 'node:assert/strict';
import { musculoDe, tinteDe } from '../src/figura/regiones.js';

const opacidad = { principal: 0.9, sinergista: 0.45 };
const sentadilla = {
  principal: ['cuadriceps', 'gluteo_mayor'],
  sinergista: ['aductores', 'soleo'],
  estabilizador: ['erectores', 'abdomen', 'isquiotibiales'],
};

test('muslo: cuádriceps delante, isquios detrás y aductores por dentro, en las dos piernas', () => {
  for (const [hueso, lado] of [['DEF-thighL', 1], ['DEF-thighR', -1]]) {
    assert.equal(musculoDe(hueso, [lado * 0.09, 0.75, 0.07], [0, 0, 1]), 'cuadriceps');
    assert.equal(musculoDe(hueso, [lado * 0.09, 0.7, -0.06], [0, 0, -1]), 'isquiotibiales');
    assert.equal(musculoDe(hueso, [lado * 0.03, 0.75, 0], [-lado, 0, 0]), 'aductores');
    assert.equal(musculoDe(hueso, [lado * 0.16, 0.75, 0.02], [lado, 0, 0.1]), 'cuadriceps');
  }
});

test('el glúteo está detrás de la cadera y en lo alto del muslo', () => {
  assert.equal(musculoDe('DEF-hips', [0.07, 0.93, -0.11], [0, 0, -1]), 'gluteo_mayor');
  assert.equal(musculoDe('DEF-thighR', [-0.09, 0.93, -0.08], [0, 0, -1]), 'gluteo_mayor');
});

test('el glúteo medio cubre la cara de fuera de la cadera y lo alto del muslo, no el muslo entero', () => {
  for (const [lado, s] of [[1, 'L'], [-1, 'R']]) {
    assert.equal(musculoDe(`DEF-thigh${s}`, [lado * 0.17, 0.88, 0], [lado, 0, 0.1]), 'gluteo_medio');
    assert.equal(musculoDe('DEF-hips', [lado * 0.16, 0.97, 0], [lado, 0, 0]), 'gluteo_medio');
    assert.equal(musculoDe(`DEF-thigh${s}`, [lado * 0.16, 0.75, 0.02], [lado, 0, 0.1]), 'cuadriceps');
  }
});

test('sóleo, oblicuos y cabeza no se tiñen nunca', () => {
  assert.equal(musculoDe('DEF-shinL', [0.09, 0.2, -0.08], [0, 0, -1]), null);
  assert.equal(musculoDe('DEF-spine001', [0.12, 1.1, 0], [1, 0, 0]), null);
  assert.equal(musculoDe('DEF-head', [0, 1.7, 0.1], [0, 0, 1]), null);
});

test('solo se tiñen principal (fuerte) y sinergista (suave)', () => {
  assert.equal(tinteDe('cuadriceps', sentadilla, opacidad), 0.9);
  assert.equal(tinteDe('aductores', sentadilla, opacidad), 0.45);
  assert.equal(tinteDe('erectores', sentadilla, opacidad), 0);
  assert.equal(tinteDe('pectoral', sentadilla, opacidad), 0);
  assert.equal(tinteDe(null, sentadilla, opacidad), 0);
});
