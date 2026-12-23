/**
 * El editor de una rutina propia y la rutina que llega por un enlace. Fuera de `rutinas.ts` para que
 * no pesen en el arranque: `main.ts` los pide al entrar.
 */

import { anunciar } from '../anunciar';
import { caja } from '../iconos';
import { FICHAS, GRUPOS, fichaPorId, type Ficha } from '../contenido';
import { buscarRutina, guardarCompartida, guardarRutina } from '../mis-rutinas';
import { deEnlace, LIMITES, type Rutina } from '../rutinas.js';
import { enlace, irA } from '../rutas';
import { t } from '../textos';
import { escapar } from './rutinas';
import { dias } from './rutinas-lista';

/* --------------------------------------------------------------- compartida -- */

export function montarCompartida(el: HTMLElement, texto: string): { titulo: string } | null {
  const rutina = deEnlace(texto, 'compartida');
  if (!rutina) return null;
  el.innerHTML = `
    <p class="ayuda">${t('rutinas.compartida_texto')}</p>
    <div class="fila acciones-rutina">
      <button type="button" class="boton principal" data-guardar>${t('rutinas.guardar_compartida')}</button>
    </div>
    ${dias(rutina, false)}`;
  el.querySelector('[data-guardar]')?.addEventListener('click', () => {
    const suya = guardarCompartida(rutina);
    irA({ vista: 'rutina', id: suya.id, filtros: {} });
  });
  return { titulo: rutina.nombre };
}

/* ------------------------------------------------------------------- editor -- */

/*
 * Añadir o cambiar un ejercicio es un <select>: en el móvil se abre con la rueda del sistema, y con
 * cincuenta ejercicios agrupados por patrón se encuentra cualquiera sin teclear.
 */
const opcionesAgrupadas = (): string => GRUPOS.map((g) => `<optgroup label="${escapar(g.nombre)}">${FICHAS
  .filter((f) => f.grupo_id === g.id).map((f) => `<option value="${f.id}">${escapar(f.nombre)}</option>`).join('')}</optgroup>`).join('');

/**
 * Las alternativas de un ejercicio: los de su mismo grupo, que en befit es su patrón de movimiento.
 * Cambiar un press de banca por unas flexiones mantiene el empuje horizontal del día; cambiarlo por
 * un curl, no. Por eso no se ofrece el catálogo entero.
 */
const alternativas = (f: Ficha): Ficha[] => FICHAS.filter((x) => x.grupo_id === f.grupo_id && x.id !== f.id);

export function montarEditor(el: HTMLElement, id: string): { titulo: string } | null {
  const encontrada = buscarRutina(id);
  // Solo las del visitante se editan; a una de inicio se llega aquí por un enlace escrito a mano.
  if (!encontrada || encontrada.deInicio) return null;
  const rutina: Rutina = structuredClone(encontrada.rutina);

  const guardar = (): void => guardarRutina(rutina);

  const campoNumero = (d: number, e: number, campo: 'series' | 'min' | 'max', valor: number, etiquetaCampo: string): string => `
    <label class="campo">
      <span>${etiquetaCampo}</span>
      <input type="number" inputmode="numeric" min="1" max="${campo === 'series' ? LIMITES.series : LIMITES.valor}" step="1"
             value="${valor}" data-d="${d}" data-e="${e}" data-campo="${campo}" />
    </label>`;

  function pintar(): void {
    el.innerHTML = `
      <form class="editor" novalidate>
        <label class="campo nombre-rutina">
          <span>${t('rutinas.nombre')}</span>
          <input name="nombre" maxlength="${LIMITES.nombre}" value="${escapar(rutina.nombre)}" required />
        </label>
        ${rutina.dias.map((dia, d) => `
          <fieldset class="dia-editor">
            <legend class="oculto">${escapar(dia.nombre)}</legend>
            <div class="dia-cabeza">
              <label class="campo">
                <span>${t('rutinas.nombre_dia')}</span>
                <input maxlength="${LIMITES.nombre}" value="${escapar(dia.nombre)}" data-dia-nombre="${d}" required />
              </label>
              ${rutina.dias.length > 1 ? `<button type="button" class="boton plano" data-quitar-dia="${d}">${t('rutinas.quitar_dia')}</button>` : ''}
            </div>
            <ol class="filas">${dia.ejercicios.map((o, e) => {
              const f = fichaPorId(o.ejercicio);
              const unidad = t(f?.medida === 'tiempo' ? 'rutinas.unidad_tiempo' : 'rutinas.unidad_reps');
              const nombre = escapar(f?.nombre ?? o.ejercicio);
              return `
                <li>
                  <div class="fila-cabeza">
                    <span class="nombre">${nombre}</span>
                    <span class="orden">
                      <button type="button" class="boton plano" data-mover="${d},${e},-1" ${e === 0 ? 'disabled' : ''}
                              aria-label="${escapar(t('rutinas.subir').replace('{nombre}', f?.nombre ?? o.ejercicio))}">${caja('arriba')}</button>
                      <button type="button" class="boton plano" data-mover="${d},${e},1" ${e === dia.ejercicios.length - 1 ? 'disabled' : ''}
                              aria-label="${escapar(t('rutinas.bajar').replace('{nombre}', f?.nombre ?? o.ejercicio))}">${caja('abajo')}</button>
                      <button type="button" class="boton plano" data-quitar="${d},${e}"
                              aria-label="${escapar(t('rutinas.quitar').replace('{nombre}', f?.nombre ?? o.ejercicio))}">${caja('cerrar')}</button>
                    </span>
                  </div>
                  <div class="numeros">
                    ${campoNumero(d, e, 'series', o.series, t('rutinas.series'))}
                    ${campoNumero(d, e, 'min', o.min, t('rutinas.minimo').replace('{unidad}', unidad))}
                    ${campoNumero(d, e, 'max', o.max, t('rutinas.maximo').replace('{unidad}', unidad))}
                  </div>
                  ${f && alternativas(f).length ? `
                    <label class="campo cambiar">
                      <span>${t('rutinas.cambiar')}</span>
                      <select data-cambiar="${d},${e}">
                        <option value="">${t('rutinas.cambiar_elige')}</option>
                        ${alternativas(f).map((x) => `<option value="${x.id}">${escapar(x.nombre)}</option>`).join('')}
                      </select>
                    </label>` : ''}
                </li>`;
            }).join('')}
            </ol>
            ${dia.ejercicios.length < LIMITES.ejercicios ? `
              <label class="anadir">
                <span>${t('hoy.anadir')}</span>
                <select data-anadir-a="${d}"><option value="">${t('hoy.elegir')}</option>${opcionesAgrupadas()}</select>
              </label>` : ''}
          </fieldset>`).join('')}
        <div class="fila">
          ${rutina.dias.length < LIMITES.dias ? `<button type="button" class="boton" data-anadir-dia>${t('rutinas.anadir_dia')}</button>` : ''}
          <a class="boton principal" href="${enlace({ vista: 'rutina', id: rutina.id, filtros: {} })}">${t('rutinas.listo')}</a>
        </div>
      </form>`;
  }

  /*
   * Repintar solo tras un cambio de ESTRUCTURA —añadir, quitar, mover, cambiar—, nunca al escribir
   * un número o un nombre. Repintar en el `change` de un número pasaba al siguiente campo con el
   * tabulador... y el repintado se llevaba el foco de ese campo nuevo: había que volver a tocarlo.
   */
  /* Quitar un ejercicio o un día es un toque: se puede volver atrás hasta el siguiente. */
  let deshacer: { texto: string; rehacer: () => string } | null = null;

  function ofrecer(texto: string, rehacer: () => string): void {
    deshacer = { texto, rehacer };
    anunciar(texto);
  }

  function repintar(foco?: string): void {
    pintar();
    if (deshacer) {
      el.insertAdjacentHTML('beforeend', `<p class="estado deshacer">${escapar(deshacer.texto)}
        <button type="button" class="boton" data-deshacer>${t('registro.deshacer')}</button></p>`);
    }
    if (foco) el.querySelector<HTMLElement>(foco)?.focus();
  }

  el.addEventListener('submit', (e) => e.preventDefault());

  el.addEventListener('change', (e) => {
    const campo = e.target as HTMLInputElement | HTMLSelectElement;
    const ds = campo.dataset;

    if (campo.name === 'nombre') {
      // Un nombre vacío no se guarda: se devuelve el que había, en vez de dejar una rutina sin título.
      if (campo.value.trim()) { rutina.nombre = campo.value.trim(); guardar(); } else campo.value = rutina.nombre;
      // El titular de la página dice qué se edita; con el nombre viejo parecía que no se había guardado.
      const titular = document.querySelector('.portada')?.querySelector('h1');
      if (titular) titular.textContent = t('rutinas.editando').replace('{nombre}', rutina.nombre);
      return;
    }
    if (ds.diaNombre !== undefined) {
      const dia = rutina.dias[Number(ds.diaNombre)]!;
      if (campo.value.trim()) { dia.nombre = campo.value.trim(); guardar(); } else campo.value = dia.nombre;
      return;
    }
    if (ds.campo) {
      const o = rutina.dias[Number(ds.d)]!.ejercicios[Number(ds.e)]!;
      const clave = ds.campo as 'series' | 'min' | 'max';
      const n = Math.round(Number(campo.value));
      const tope = clave === 'series' ? LIMITES.series : LIMITES.valor;
      // Un número que no vale se deshace en el campo, no se guarda: guardar «0 series» haría que la
      // normalización quitara el ejercicio entero de la rutina sin decir nada.
      if (!Number.isFinite(n) || n < 1 || n > tope) { campo.value = String(o[clave]); return; }
      o[clave] = n;
      /*
       * Un rango al revés se endereza AQUÍ y en pantalla, no solo al guardar. Solo al guardar, lo
       * guardado era «10–15» mientras los campos seguían diciendo mínimo 15 y máximo 10, y al
       * volver a tocar uno se guardaba lo que se veía, no lo que había.
       */
      if (o.min > o.max) {
        [o.min, o.max] = [o.max, o.min];
        el.querySelector<HTMLInputElement>(`[data-d="${ds.d}"][data-e="${ds.e}"][data-campo="min"]`)!.value = String(o.min);
        el.querySelector<HTMLInputElement>(`[data-d="${ds.d}"][data-e="${ds.e}"][data-campo="max"]`)!.value = String(o.max);
      }
      guardar();
      return;
    }
    if (ds.cambiar && campo.value) {
      const [d, e] = ds.cambiar.split(',').map(Number) as [number, number];
      rutina.dias[d]!.ejercicios[e]!.ejercicio = campo.value;
      guardar();
      repintar(`[data-cambiar="${d},${e}"]`);
      return;
    }
    if (ds.anadirA !== undefined && campo.value) {
      const d = Number(ds.anadirA);
      const f = fichaPorId(campo.value);
      // El objetivo inicial, del tipo de ejercicio: 3 × 8-12, o 3 × 20-40 s si se sostiene.
      rutina.dias[d]!.ejercicios.push({ ejercicio: campo.value, series: 3, min: f?.medida === 'tiempo' ? 20 : 8, max: f?.medida === 'tiempo' ? 40 : 12 });
      guardar();
      repintar(`[data-anadir-a="${d}"]`);
    }
  });

  el.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!boton) return;
    const ds = boton.dataset;
    if (ds.mover) {
      const [d, i, paso] = ds.mover.split(',').map(Number) as [number, number, number];
      const lista = rutina.dias[d]!.ejercicios;
      [lista[i], lista[i + paso]] = [lista[i + paso]!, lista[i]!];
      guardar();
      // El foco sigue al ejercicio, no al hueco: pulsar ↓ tres veces baja el mismo tres puestos.
      const destino = `[data-mover="${d},${i + paso},${paso}"]`;
      repintar(el.querySelector(destino) ? destino : `[data-mover="${d},${i + paso},${-paso}"]`);
    }
    if (ds.quitar) {
      const [d, i] = ds.quitar.split(',').map(Number) as [number, number];
      const [quitado] = rutina.dias[d]!.ejercicios.splice(i, 1);
      const dia = rutina.dias[d]!;
      ofrecer(t('rutinas.quitado').replace('{nombre}', fichaPorId(quitado!.ejercicio)?.nombre ?? quitado!.ejercicio), () => {
        dia.ejercicios.splice(i, 0, quitado!);
        return `[data-quitar="${rutina.dias.indexOf(dia)},${i}"]`;
      });
      guardar();
      repintar('[data-deshacer]');
    }
    if (ds.quitarDia !== undefined) {
      const d = Number(ds.quitarDia);
      const [quitado] = rutina.dias.splice(d, 1);
      ofrecer(t('rutinas.quitado').replace('{nombre}', quitado!.nombre), () => {
        rutina.dias.splice(d, 0, quitado!);
        return `[data-dia-nombre="${d}"]`;
      });
      guardar();
      repintar('[data-deshacer]');
    }
    if ('deshacer' in ds && deshacer) {
      const foco = deshacer.rehacer();
      deshacer = null;
      guardar();
      repintar(foco);
    }
    if ('anadirDia' in ds) {
      rutina.dias.push({ nombre: t('rutinas.dia_n').replace('{n}', String(rutina.dias.length + 1)), ejercicios: [] });
      guardar();
      repintar(`[data-dia-nombre="${rutina.dias.length - 1}"]`);
    }
  });

  pintar();
  return { titulo: rutina.nombre };
}
