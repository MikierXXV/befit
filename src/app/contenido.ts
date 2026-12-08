/**
 * Carga de contenido de una app de catálogo.
 *
 * Dos capas, y la separación es la decisión de diseño de esta variante:
 *
 *  - **fichas y grupos** están en `content/<idioma>/`: son texto, y se traducen;
 *  - **movimientos** están en `content/movimientos/`: son geometría, y NO se traducen.
 *
 * Meter el movimiento dentro de la ficha parece más simple hasta que hay dos idiomas: entonces cada
 * pose vive por duplicado, alguien corrige una rodilla en español y la versión inglesa se queda con
 * la rodilla vieja. Nadie lo ve, porque nadie revisa el idioma que no habla.
 */

import proporciones from 'virtual:proporciones';
import type { Rutina } from './rutinas.js';
import { t } from './textos';

export interface Grupo {
  id: string;
  nombre: string;
  descripcion?: string;
  orden: number;
  /** Descanso por defecto entre series de sus ejercicios, en segundos. */
  descanso?: number;
  /** Un color por tema. El modo oscuro no es invertir; lo exige AA en los dos, ver check-contraste.mjs. */
  color_acento?: { claro: string; oscuro: string };
}

/** Una rutina de inicio: contenido, con fuentes, como una ficha. Ver content/schema/rutina.schema.json. */
export interface RutinaDeInicio extends Rutina {
  resumen: string;
  nivel: 'inicial' | 'intermedio' | 'avanzado';
  /** Días de entrenamiento por semana. */
  frecuencia: number;
  matices?: string;
  fuentes?: Array<{ titulo: string; url?: string; autor?: string }>;
}

export type Rol = 'principal' | 'sinergista' | 'estabilizador';

export interface Ficha {
  id: string;
  grupo_id: string;
  orden: number;
  nombre: string;
  resumen: string;
  ejecucion?: string[];
  material?: string[];
  nivel?: 'inicial' | 'intermedio' | 'avanzado';
  /** Qué se anota en el registro. Sin el campo, repeticiones; `tiempo` en los que se sostienen. */
  medida?: 'reps' | 'tiempo';
  /** Descanso entre series si no es el del grupo, en segundos. */
  descanso?: number;
  /** Sin el campo, fuerza. La movilidad no cuenta como volumen de entrenamiento. */
  categoria?: 'fuerza' | 'movilidad';
  /** Estático: se sostiene. Dinámico: se repite controlado. */
  modalidad?: 'estatico' | 'dinamico';
  /** `por_lado`: una serie es un lado y luego el otro. `alterno`: se alternan dentro de la serie. */
  lateralidad?: 'ambos' | 'por_lado' | 'alterno';
  /** Dosis sugerida, en la unidad de `medida` y por lado si la lateralidad no es `ambos`. */
  pauta?: { series: number; min: number; max: number };
  /** Avisos específicos del ejercicio; el genérico de salud sigue en el pie. */
  precauciones?: string[];
  musculos?: Partial<Record<Rol, string[]>>;
  /** Lo que las fuentes no cierran. Se pinta aparte, no mezclado con lo que sí se sostiene. */
  matices?: string;
  /** Fichero de content/movimientos/. Sin él, la ficha es solo texto. */
  movimiento_id?: string;
  fuentes?: Array<{ titulo: string; url?: string; autor?: string }>;
}

/*
 * Solo se carga el idioma activo: el otro es un chunk aparte (ver vite.config.ts) que no se pide. El
 * idioma se fija en index.html antes del módulo y cambiarlo recarga la página, así que basta con
 * esperarlo una vez al arrancar. Con `eager` los dos idiomas viajaban en el chunk crítico.
 */
const ficherosGrupos = import.meta.glob<{ grupos: Grupo[] }>('../../content/*/grupos.json', { import: 'default' });
const ficherosFichas = import.meta.glob<Ficha>('../../content/*/fichas/*.json', { import: 'default' });
const ficherosRutinas = import.meta.glob<RutinaDeInicio>('../../content/*/rutinas/*.json', { import: 'default' });
// Sin `eager`: cada movimiento es un trozo aparte que se pide al abrir su ficha. Ver vite.config.ts.
const ficherosMovimientos = import.meta.glob<unknown>('../../content/movimientos/*.json', { import: 'default' });

const idioma = () => document.documentElement.lang || 'es';
const delIdioma = <T>(ficheros: Record<string, () => Promise<T>>): Promise<T[]> =>
  Promise.all(Object.entries(ficheros).filter(([ruta]) => ruta.includes(`/${idioma()}/`)).map(([, cargar]) => cargar()));

/** Pide el otro idioma, para que la app instalada pueda cambiar de idioma sin conexión. */
export function precargarOtroIdioma(): void {
  for (const ficheros of [ficherosGrupos, ficherosFichas, ficherosRutinas]) {
    for (const [ruta, cargar] of Object.entries(ficheros)) if (!ruta.includes(`/${idioma()}/`)) void cargar().catch(() => undefined);
  }
}

const [DATOS_GRUPOS, DATOS_FICHAS, DATOS_RUTINAS] = await Promise.all([
  delIdioma(ficherosGrupos),
  delIdioma(ficherosFichas),
  delIdioma(ficherosRutinas),
]);

const GRUPOS_TODOS: Grupo[] = (DATOS_GRUPOS[0]?.grupos ?? []).slice().sort((a, b) => a.orden - b.orden);

/*
 * Orden del catálogo: primero el grupo, después la ficha dentro del grupo. Con solo `orden`, dos
 * fichas de grupos distintos empatan y el catálogo sale en el orden en que el empaquetador leyó los
 * ficheros, que es alfabético y no significa nada para quien lo lee.
 */
export const FICHAS: Ficha[] = DATOS_FICHAS
  .slice()
  .sort((a, b) => (ordenDeGrupo(a.grupo_id) - ordenDeGrupo(b.grupo_id)) || (a.orden - b.orden));

export const GRUPOS: Grupo[] = GRUPOS_TODOS;

function ordenDeGrupo(id: string): number {
  return GRUPOS_TODOS.find((g) => g.id === id)?.orden ?? Number.MAX_SAFE_INTEGER;
}

const cargadores: Record<string, () => Promise<unknown>> = Object.fromEntries(
  Object.entries(ficherosMovimientos).map(([ruta, cargar]) => [ruta.split('/').pop()!.replace('.json', ''), cargar]),
);

/** El movimiento de una ficha, cargado al pedirlo. `undefined` si la ficha no tiene maniquí. */
export async function cargarMovimiento(id: string | undefined): Promise<unknown> {
  return id && cargadores[id] ? cargadores[id]() : undefined;
}

/**
 * Pide todos los movimientos, para que la app instalada abra cualquier ficha sin conexión. Desde
 * que van aparte, una ficha que nunca se abrió con red no tenía su movimiento en la caché.
 */
export function precargarMovimientos(): void {
  for (const cargar of Object.values(cargadores)) void cargar().catch(() => undefined);
}

/** La proporción del lienzo de un movimiento, sin cargarlo: para reservar su hueco antes. */
export const proporcionDe = (id: string | undefined): string | undefined => (id ? proporciones[id] : undefined);

export const fichaPorId = (id: string): Ficha | undefined => FICHAS.find((f) => f.id === id);
export const grupoPorId = (id: string): Grupo | undefined => GRUPOS_TODOS.find((g) => g.id === id);

/** Sin el campo, fuerza: las fichas de siempre no se tocan. */
export const categoriaDe = (f: Ficha): 'fuerza' | 'movilidad' => f.categoria ?? 'fuerza';

/** Valores presentes en el catálogo para un campo de lista, para construir los filtros. */
export function valoresDe(campo: 'material' | 'nivel' | 'musculos' | 'categoria' | 'modalidad'): string[] {
  const vistos = new Set<string>();
  for (const f of FICHAS) {
    if (campo === 'categoria') { vistos.add(categoriaDe(f)); continue; }
    if (campo === 'modalidad') { if (f.modalidad) vistos.add(f.modalidad); continue; }
    if (campo === 'nivel') { if (f.nivel) vistos.add(f.nivel); continue; }
    if (campo === 'material') { (f.material ?? []).forEach((m) => vistos.add(m)); continue; }
    for (const lista of Object.values(f.musculos ?? {})) lista.forEach((m) => vistos.add(m));
  }
  return [...vistos].sort((a, b) => etiqueta(campo, a).localeCompare(etiqueta(campo, b)));
}

/**
 * Nombre visible de un valor de catálogo (`barra` → «Barra»).
 *
 * Pasa por ui.json y no por el JSON de la ficha a propósito: si el nombre visible viviera en cada
 * ficha, «mancuerna» estaría escrito ochenta veces y traducido ochenta veces.
 */
export function etiqueta(campo: string, valor: string): string {
  return t(`catalogo.${campo}.${valor}`) === `catalogo.${campo}.${valor}` ? valor : t(`catalogo.${campo}.${valor}`);
}

/**
 * El descanso que propone el contenido para una ficha: el suyo, o el de su grupo, o 90 s.
 *
 * El último recurso existe para que el temporizador no se quede sin valor si un grupo nuevo se
 * publica sin el campo; el esquema no lo exige para no romper los proyectos que salen de la plantilla.
 */
export const descansoDe = (f: Ficha): number => f.descanso ?? grupoPorId(f.grupo_id)?.descanso ?? 90;

/** Las rutinas de inicio del idioma, en el orden de su nivel: primero la de quien empieza. */
export const RUTINAS: RutinaDeInicio[] = DATOS_RUTINAS
  .slice()
  .sort((a, b) => ['inicial', 'intermedio', 'avanzado'].indexOf(a.nivel) - ['inicial', 'intermedio', 'avanzado'].indexOf(b.nivel) || a.frecuencia - b.frecuencia);
