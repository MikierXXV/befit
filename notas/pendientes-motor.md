# Pendientes del motor del maniquí

- Ampliar `mano_plana` a cualquier orientación (no solo palma al suelo) y quitar la excepción `PULGAR_EN_PARED_PENDIENTES` de `scripts/validar-movimiento.mjs` (hoy: estiramiento-biceps-pared, pulgar 2-6 cm dentro de la pared). De paso, girar los pies en ese estiramiento, que hoy no giran (t-773cd6, 2026-12-08).
  Es lo que falta para que el apoyo SE VEA: tras t-bf465a el ejercicio ya mira a +Z, se ve de perfil (`camara.giro` -25) y el brazo va atrás, pero la mano libre no se aplana contra la pared y en la ficha y el cartel parece al aire. Probado también reflejado, con la pared translúcida delante: se leía peor.
