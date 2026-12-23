/**
 * El temporizador de una serie por tiempo (plancha, isométricos): cuenta atrás de `segundos`, aviso
 * al llegar a cero y la propuesta de anotarla.
 *
 * Cuenta con la HORA DE FIN, como `descanso.ts`: un intervalo en una pestaña en segundo plano se
 * frena, y restar un segundo por tic dejaba el reloj atrasado al volver.
 */

import { pitar, prepararAudio, vibrar } from '../avisos';
import { reloj } from '../calculos.js';
import { mantenerEncendida } from '../pantalla';
import { anunciar } from '../anunciar';
import { t } from '../textos';

export interface Temporizador {
  destruir(): void;
}

/** @param alAnotar  recibe los segundos de la serie cuando se acepta la propuesta */
export function montarTemporizador(el: HTMLElement, segundos: number, alAnotar: (segundos: number) => void): Temporizador {
  let fin = 0;
  let intervalo = 0;
  let fase: 'parado' | 'corriendo' | 'listo' = 'parado';

  const quedan = (): number => (fin - Date.now()) / 1000;

  function pintar(): void {
    el.innerHTML = `
      <span class="tiempo" role="timer">${reloj(fase === 'corriendo' ? quedan() : fase === 'listo' ? 0 : segundos)}</span>
      <span class="fase">${fase === 'listo' ? t('entreno.serie_lista') : ''}</span>
      ${fase === 'listo'
        ? `<button type="button" class="boton principal" data-anotar>${t('entreno.anotar_serie').replace('{s}', String(segundos))}</button>`
        : `<button type="button" class="boton" data-serie>${t(fase === 'corriendo' ? 'entreno.parar_serie' : 'entreno.empezar_serie')}</button>`}`;
  }

  function parar(): void {
    clearInterval(intervalo);
    mantenerEncendida('entreno-serie', false);
  }

  function tic(): void {
    if (!el.isConnected) { parar(); return; }
    if (quedan() <= 0) {
      parar();
      fase = 'listo';
      pitar();
      vibrar();
      pintar();
      anunciar(t('entreno.serie_lista'));
      el.querySelector<HTMLButtonElement>('[data-anotar]')?.focus();
      return;
    }
    const cifra = el.querySelector('.tiempo');
    if (cifra) cifra.textContent = reloj(quedan());
  }

  el.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!boton) return;
    if ('anotar' in boton.dataset) {
      fase = 'parado';
      pintar();
      alAnotar(segundos);
    } else if ('serie' in boton.dataset) {
      if (fase === 'corriendo') { parar(); fase = 'parado'; pintar(); return; }
      prepararAudio();
      fin = Date.now() + segundos * 1000;
      fase = 'corriendo';
      mantenerEncendida('entreno-serie', true);
      intervalo = window.setInterval(tic, 250);
      pintar();
      el.querySelector<HTMLButtonElement>('[data-serie]')?.focus();
    }
  });

  pintar();
  return { destruir: parar };
}
