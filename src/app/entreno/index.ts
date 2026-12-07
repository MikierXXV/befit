/**
 * El modo entreno de una ficha: por dónde va el día, y anterior/siguiente al alcance del pulgar.
 *
 * Es un trozo aparte que solo se trae con `modo=entreno`: quien mira el catálogo no paga por él.
 * La cuenta —qué ejercicio, qué serie, si está terminado— es de `entreno.js`; aquí solo se pinta
 * y se navega.
 */

import { hoy } from '../calculos.js';
import { datos } from '../almacen';
import type { Ficha } from '../contenido';
import { recorrido, serieQueToca, vecinoDe } from '../entreno.js';
import { diaPlaneado, planDeHoy } from '../mis-rutinas';
import { mantenerEncendida } from '../pantalla';
import { leerOrigen } from '../posicion.js';
import { montarTemporizador, type Temporizador } from './serie';
import { irA, type Ruta } from '../rutas';
import { t } from '../textos';

export interface Entreno {
  /** Repinta el recorrido: se anotó o se borró una serie. */
  actualizar(): void;
  destruir(): void;
}

const CLAVE = 'befit.entreno';

/**
 * Cuándo empezó este entreno, de la sesión: sirve para el tiempo total de la pantalla final.
 * Cambiar de día o de rutina lo reinicia; navegar entre ejercicios, no.
 */
export function inicioDe(de: string): number | null {
  try {
    const g = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null') as { de: string; fecha: string; inicio: number } | null;
    return g && g.de === de && g.fecha === hoy() ? g.inicio : null;
  } catch {
    return null;
  }
}

function marcarInicio(de: string): void {
  if (inicioDe(de) !== null) return;
  try { sessionStorage.setItem(CLAVE, JSON.stringify({ de, fecha: hoy(), inicio: Date.now() })); } catch { /* sin sesión, el tiempo sale de las series */ }
}

/** Los ejercicios del día del que se viene (por defecto, el plan de hoy). */
export function ejerciciosDe(de: string | undefined) {
  const origen = leerOrigen(de ?? 'hoy');
  const plan = origen?.tipo === 'dia' ? diaPlaneado(origen) : planDeHoy();
  return plan?.ejercicios ?? [];
}

export function montarEntreno(ficha: HTMLElement, f: Ficha, ruta: Ruta): Entreno | null {
  const de = ruta.de ?? 'hoy';
  const ejercicios = ejerciciosDe(de);
  if (!ejercicios.some((o) => o.ejercicio === f.id)) return null;

  marcarInicio(de);
  mantenerEncendida('entreno', true);
  ficha.classList.add('en-entreno');

  const el = document.createElement('div');
  el.className = 'entreno';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', t('entreno.progreso'));
  ficha.querySelector('.hoja')!.insertBefore(el, ficha.querySelector('.hoja header'));
  const info = document.createElement('div');
  info.className = 'entreno-info';
  el.append(info);

  /*
   * En una ficha por tiempo, la serie se cronometra: cuenta atrás desde el máximo del objetivo
   * (o, sin objetivo, de la pauta de la ficha) y, al llegar a cero, propone anotarla. Anotar es
   * rellenar el campo de segundos del registro y enviarlo: pasa por la misma puerta que a mano y
   * arranca el descanso igual. En repeticiones no hay reloj: la cuenta «Serie 2 de 3» basta.
   */
  const objetivo = ejercicios.find((o) => o.ejercicio === f.id);
  const segundosSerie = objetivo?.max ?? f.pauta?.max;
  let temporizador: Temporizador | null = null;
  if (f.medida === 'tiempo' && segundosSerie) {
    const hueco = document.createElement('div');
    hueco.className = 'entreno-serie';
    el.append(hueco);
    temporizador = montarTemporizador(hueco, segundosSerie, (segundos) => {
      const form = ficha.querySelector<HTMLFormElement>('.registro form');
      const campo = form?.elements.namedItem('segundos') as HTMLInputElement | null;
      if (!form || !campo) return;
      campo.value = String(segundos);
      form.requestSubmit();
    });
  }

  const ir = (id: string | null): void => {
    if (id) irA({ vista: 'ficha', id, de, entreno: true, filtros: {} });
    else irA({ vista: 'fin', de, filtros: {} });
  };

  function pintar(): void {
    const r = recorrido(ejercicios, datos().series, hoy());
    const i = r.items.findIndex((x) => x.ejercicio === f.id);
    const item = r.items[i]!;
    const serie = serieQueToca(item);
    const antes = vecinoDe(i, -1, r.total);
    const despues = vecinoDe(i, 1, r.total);
    el.dataset.indice = String(i);
    info.innerHTML = `
      <p class="entreno-cuenta">
        <strong>${t('ficha.posicion').replace('{n}', String(i + 1)).replace('{m}', String(r.total))}</strong>
        <span>${item.completo ? t('entreno.hecho') : t('entreno.serie').replace('{n}', String(serie.n)).replace('{m}', String(serie.de))}</span>
      </p>
      <ol class="entreno-barra">${r.items.map((x, n) => {
        const estado = x.completo ? 'hecho' : n === i ? 'actual' : 'pendiente';
        // A medias, el tramo se llena en proporción a las series hechas: una de tres ya se nota.
        const parte = x.completo ? 1 : x.previstas ? x.hechas / x.previstas : 0;
        return `<li data-estado="${estado}" style="--parte: ${parte}"><span class="oculto">${t('entreno.ejercicio_n').replace('{n}', String(n + 1)).replace('{estado}', t(estado === 'hecho' ? 'entreno.hecho_estado' : `entreno.${estado}`))}</span></li>`;
      }).join('')}</ol>
      <div class="entreno-mandos">
        <button type="button" class="boton" data-paso="-1" ${antes === null ? 'disabled' : ''}><span class="icono" aria-hidden="true">←</span>${t('entreno.anterior')}</button>
        <button type="button" class="boton principal" data-paso="1">${t(despues === null ? 'entreno.terminar' : 'entreno.siguiente')}${despues === null ? '' : '<span class="icono" aria-hidden="true">→</span>'}</button>
      </div>`;
  }

  el.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-paso]');
    if (!boton) return;
    const i = Number(el.dataset.indice);
    const n = vecinoDe(i, Number(boton.dataset.paso) as 1 | -1, ejercicios.length);
    ir(n === null ? null : ejercicios[n]!.ejercicio);
  });

  pintar();
  return {
    actualizar: pintar,
    destruir() {
      temporizador?.destruir();
      mantenerEncendida('entreno', false);
    },
  };
}
