/**
 * La portada de una rutina o de un día: «45 min • 6 ejercicios • Barra, Banco».
 *
 * La usan la lista, el detalle y «Hoy», todas perezosas: no entra en la primera carga.
 */

import { descansoDe, etiqueta, fichaPorId } from '../contenido';
import { resumenDia, type Dia } from '../rutinas.js';
import { t } from '../textos';
import { escapar, plural } from './rutinas';

const ficha = (id: string): { medida?: string; material?: string[]; descanso: number } | undefined => {
  const f = fichaPorId(id);
  return f && { medida: f.medida, material: f.material, descanso: descansoDe(f) };
};

/** Con varios días, de menos a más: «35–45 min». Sin ejercicios no hay nada que resumir. */
export function portada(dias: Array<Pick<Dia, 'ejercicios'>>, etiquetaHtml: 'p' | 'span'): string {
  const resumenes = dias.filter((d) => d.ejercicios.length).map((d) => resumenDia(d, ficha));
  if (!resumenes.length) return '';
  const rango = (clave: string, valores: number[]): string => {
    const [min, max] = [Math.min(...valores), Math.max(...valores)];
    return min === max ? plural(clave, min) : t(`${clave}.varias`).replace('{n}', `${min}–${max}`);
  };
  const material = [...new Set(resumenes.flatMap((r) => r.material))];
  const partes = [
    rango('rutinas.minutos', resumenes.map((r) => r.minutos)),
    rango('rutinas.ejercicios', resumenes.map((r) => r.ejercicios)),
    (material.length ? material : ['ninguno']).map((m) => etiqueta('material', m)).join(', '),
  ];
  return `<${etiquetaHtml} class="portada-rutina">${partes.map(escapar).join(' • ')}</${etiquetaHtml}>`;
}
