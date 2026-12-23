/**
 * El bloque «Tu registro» de la ficha: anotar una serie, las de hoy, la mejor marca, el 1RM
 * estimado, la evolución y las sesiones anteriores.
 *
 * SE REPINTA SOLO ÉL, nunca la ficha entera. Anotar una serie entre dos del ejercicio es lo que más
 * se va a hacer, y repintar la ficha destruiría y volvería a montar el maniquí —un contexto WebGL,
 * Three.js y el modelo— a cada toque, con la pantalla parpadeando en mitad del gimnasio.
 */

import { seGuardo } from '../almacen';
import { anunciar } from '../anunciar';
import { caja } from '../iconos';
import { pitar, prepararAudio, vibrar } from '../avisos';
import { evolucion, hoy, mejorMarca, queSeSigue, reloj, REPS_FIABLES, sesiones, unoRM } from '../calculos.js';
import { descansoDe, type Ficha } from '../contenido';
import { estadoEn, fases, objetivoPorDefecto, segundosHechos, type Fase } from '../cuenta.js';
import { avisoDeAnotacion, type Serie } from '../datos.js';
import { descansoPara, iniciarDescanso } from '../descanso';
import { mantenerEncendida } from '../pantalla';
import { anotar, borrar, restaurar, seriesDe } from '../registro';
import { enlace } from '../rutas';
import { t } from '../textos';

const idioma = (): string => document.documentElement.lang || 'es';
const numero = (n: number): string => new Intl.NumberFormat(idioma(), { maximumFractionDigits: 1 }).format(n);
const con = (clave: string, valores: Record<string, string | number>): string =>
  Object.entries(valores).reduce((texto, [k, v]) => texto.replaceAll(`{${k}}`, typeof v === 'number' ? numero(v) : v), t(clave));

/*
 * La fecha se reconstruye con año, mes y día, no con `new Date('2026-09-24')`: esa forma se lee
 * como medianoche UTC, y en cualquier huso al oeste de Greenwich la sesión salía rotulada con el
 * día anterior.
 */
function fecha(dia: string, largo = false): string {
  const [a, m, d] = dia.split('-').map(Number) as [number, number, number];
  return new Intl.DateTimeFormat(idioma(), largo ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' })
    .format(new Date(a, m - 1, d));
}

/** Una serie en una línea: «60 kg × 8», «12 rep.», «45 s». El RIR aparte, si se anotó. */
function textoSerie(s: Serie): string {
  const partes: string[] = [];
  if (s.segundos !== undefined) {
    partes.push(con('registro.formato.segundos', { v: s.segundos }));
    if (s.peso) partes.unshift(con('registro.formato.kg', { v: s.peso }));
    return partes.join(' · ');
  }
  return s.peso ? con('registro.formato.peso_reps', { peso: s.peso, reps: s.reps ?? 0 }) : con('registro.formato.reps', { v: s.reps ?? 0 });
}

const textoRir = (s: Serie): string => (s.rir === undefined ? '' : con('registro.formato.rir', { v: s.rir }));

/**
 * La evolución, en SVG hecho a mano. Sin librería: una línea y unos puntos no justifican 50 kB en
 * un presupuesto de JS que vigila `auditar.mjs`.
 *
 * El SVG se estira con `preserveAspectRatio="none"` para llenar el ancho, y por eso NO lleva texto
 * dentro —las letras se deformarían con él—: los rótulos de los ejes son HTML alrededor. Los puntos
 * son trazos de longitud cero con remate redondo y `non-scaling-stroke`: un <circle> estirado se
 * vuelve un óvalo, un remate redondo sigue siendo un círculo.
 *
 * El eje horizontal es el calendario, no el número de sesión: dos sesiones separadas por un mes de
 * parón no son vecinas, y dibujarlas juntas escondería justo el parón.
 */
function grafica(puntos: Array<{ fecha: string; valor: number }>, tipo: string): string {
  const dia = (f: string): number => {
    const [a, m, d] = f.split('-').map(Number) as [number, number, number];
    return Date.UTC(a, m - 1, d);
  };
  const x0 = dia(puntos[0]!.fecha);
  const x1 = dia(puntos[puntos.length - 1]!.fecha);
  const valores = puntos.map((p) => p.valor);
  const bajo = Math.min(...valores);
  const alto = Math.max(...valores);
  // Un margen del 10 % por arriba y por abajo, para que el punto más alto no quede cortado por la
  // mitad contra el borde. Con todos iguales, la línea va por el centro y no por el suelo.
  const holgura = alto === bajo ? Math.max(1, alto * 0.1) : (alto - bajo) * 0.1;
  const [ymin, ymax] = [bajo - holgura, alto + holgura];
  const px = (f: string): number => 2 + ((dia(f) - x0) / Math.max(1, x1 - x0)) * 96;
  const py = (v: number): number => 38 - ((v - ymin) / (ymax - ymin)) * 36;
  const traza = puntos.map((p) => `${px(p.fecha).toFixed(2)},${py(p.valor).toFixed(2)}`).join(' ');
  const unidad = (v: number): string => con(`registro.formato.${tipo === '1rm' ? 'kg' : tipo}`, { v });
  const resumen = con('registro.grafica_resumen', {
    desde: unidad(puntos[0]!.valor),
    hasta: unidad(puntos[puntos.length - 1]!.valor),
    sesiones: String(puntos.length),
  });

  return `
    <figure class="evolucion">
      <figcaption>${t(`registro.evolucion.${tipo}`)}</figcaption>
      <div class="lienzo">
        <div class="eje-y" aria-hidden="true"><span>${unidad(alto)}</span><span>${unidad(bajo)}</span></div>
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="${escapar(resumen)}">
          <line class="guia" x1="0" x2="100" y1="${py(alto)}" y2="${py(alto)}" />
          <line class="guia" x1="0" x2="100" y1="${py(bajo)}" y2="${py(bajo)}" />
          <polyline class="linea" points="${traza}" />
          ${puntos.map((p) => `<path class="punto" d="M${px(p.fecha).toFixed(2)} ${py(p.valor).toFixed(2)}h0" />`).join('')}
        </svg>
        <span></span>
        <div class="eje-x" aria-hidden="true"><span>${fecha(puntos[0]!.fecha)}</span><span>${fecha(puntos[puntos.length - 1]!.fecha)}</span></div>
      </div>
    </figure>`;
}

export interface OpcionesRegistro {
  /**
   * En la pantalla «Hoy»: sin título propio —ya lleva el del ejercicio—, sin gráfica y, de las
   * sesiones anteriores, solo la última. Entre dos series lo que se consulta es «qué hice la otra
   * vez», no la evolución de dos meses.
   */
  compacto?: boolean;
  /** Avisa de que cambió alguna serie, para que quien lo contiene actualice lo suyo. */
  alCambiar?: () => void;
  /** Segundos por lado que pide la rutina de hoy para este ejercicio: manda sobre la pauta de la ficha. */
  objetivo?: number;
}

/** Segundos de preparación antes de que arranque el cronómetro: lo que se tarda en ponerse en plancha. */
const PREPARACION = 5;

/**
 * Monta el bloque en `el`. No hay nada que desmontar: vive y muere con el HTML que lo contiene, y
 * el cronómetro se para solo en cuanto ve que su bloque ya no está en la página.
 */
export function montarRegistro(el: HTMLElement, f: Ficha, opciones: OpcionesRegistro = {}): void {
  const { compacto = false, alCambiar } = opciones;
  const porLado = f.lateralidad === 'por_lado';
  const medida = f.medida ?? 'reps';
  const sinMaterial = f.material?.includes('ninguno') ?? false;
  // La movilidad no lleva carga: se anotan segundos o repeticiones, y por lado si la ficha lo dice.
  const sinCarga = f.categoria === 'movilidad';
  let deshacer: Serie | null = null;
  let estado = '';
  /*
   * La movilidad que se sostiene no cronometra hacia arriba: no hay marca que batir, hay una dosis.
   * Cuenta hacia atrás desde el objetivo, y con `por_lado` avisa del cambio al otro lado. Ver cuenta.js.
   */
  const cuentaAtras = sinCarga && medida === 'tiempo';
  let objetivo = objetivoPorDefecto({ rutina: opciones.objetivo, pauta: f.pauta?.max, ultimo: seriesDe(f.id).slice().sort((a, b) => b.creada - a.creada)[0]?.segundos });
  let cuenta: { lista: Fase[]; desde: number; indice: number; intervalo: number } | null = null;

  /*
   * El cronómetro de los isométricos: unos segundos para colocarse, un pitido, y a contar. Al
   * pararlo, el tiempo pasa al campo de segundos y el foco al botón de anotar: se revisa y se anota,
   * en vez de tener que mirar un reloj durante la plancha y acordarse del número al acabar.
   */
  let crono: { fase: 'preparando' | 'corriendo'; desde: number; intervalo: number } | null = null;

  const segundosCuenta = (): number => (cuenta ? (Date.now() - cuenta.desde) / 1000 : 0);

  function textoCrono(): string {
    if (cuenta) return reloj(estadoEn(cuenta.lista, segundosCuenta()).restante);
    if (cuentaAtras) return reloj(objetivo);
    if (!crono) return reloj(0);
    const pasados = (Date.now() - crono.desde) / 1000;
    return crono.fase === 'preparando' ? reloj(PREPARACION - pasados) : reloj(Math.floor(pasados));
  }

  /** El rótulo de la fase de la cuenta atrás: «Colócate», «Lado izquierdo», «Cambia de lado»… */
  function rotuloCuenta(): string {
    if (!cuenta) return '';
    const { fase } = estadoEn(cuenta.lista, segundosCuenta());
    return t(fase.tipo === 'preparacion' ? 'crono.preparando' : fase.tipo === 'cambio' ? 'crono.cambio'
      : fase.lado ? `crono.lado_${fase.lado}` : 'crono.sostener');
  }

  const htmlCrono = (): string => `
      <div class="crono" data-fase="${cuenta ? estadoEn(cuenta.lista, segundosCuenta()).fase.tipo : crono?.fase ?? 'parado'}">
        <span class="tiempo" role="timer">${textoCrono()}</span>
        <span class="fase">${cuenta ? rotuloCuenta() : crono ? t(`crono.${crono.fase}`) : ''}</span>
        <button type="button" class="boton" data-crono>${t(crono || cuenta ? 'crono.parar' : 'crono.empezar')}</button>
      </div>`;

  /*
   * Al cambiar de fase se repinta SOLO el cronómetro, no el bloque: repintarlo entero devolvía el
   * formulario a los valores de la última serie y se perdía el lastre recién escrito.
   */
  function pintarCrono(): void {
    const actual = el.querySelector('.crono');
    if (!actual) return;
    actual.outerHTML = htmlCrono();
    el.querySelector<HTMLButtonElement>('[data-crono]')?.focus();
  }

  function ticCuenta(): void {
    if (!cuenta) return;
    if (!el.isConnected) { pararCuenta(false); return; }
    const e = estadoEn(cuenta.lista, segundosCuenta());
    if (e.fin) { terminarCuenta(); return; }
    if (e.indice !== cuenta.indice) {
      cuenta.indice = e.indice;
      // El cambio de lado suena distinto del arranque: se oye sin mirar, con el cuerpo ya colocado.
      if (e.fase.tipo === 'cambio') { pitar([1320, 1320]); vibrar([300, 100, 300]); }
      else { pitar([1320]); vibrar([150]); }
      pintarCrono();
      anunciar(rotuloCuenta());
      return;
    }
    const cifra = el.querySelector('.crono .tiempo');
    if (cifra) cifra.textContent = textoCrono();
  }

  function pararCuenta(apuntar: boolean): void {
    if (!cuenta) return;
    clearInterval(cuenta.intervalo);
    const hechos = segundosHechos(cuenta.lista, segundosCuenta());
    cuenta = null;
    mantenerEncendida('crono', false);
    if (!apuntar) return;
    pintarCrono();
    const campo = el.querySelector<HTMLInputElement>('input[name=segundos]');
    if (campo && hechos > 0) campo.value = String(hechos);
    el.querySelector<HTMLButtonElement>('.anotar button[type=submit]')?.focus();
  }

  /** Acabó el último lado: aviso, los segundos del objetivo en el campo y el foco en «Anotar». */
  function terminarCuenta(): void {
    pitar();
    vibrar();
    pararCuenta(false);
    estado = t('crono.hecho');
    anunciar(estado);
    pintar();
    el.querySelector<HTMLButtonElement>('.anotar button[type=submit]')?.focus();
  }

  function ticCrono(): void {
    if (!crono) return;
    // Si el bloque ya no está en la página —se cambió de ruta—, el cronómetro se para solo.
    if (!el.isConnected) { pararCrono(false); return; }
    if (crono.fase === 'preparando' && Date.now() - crono.desde >= PREPARACION * 1000) {
      crono = { ...crono, fase: 'corriendo', desde: Date.now() };
      pitar([1320]);
      pintarCrono();
      return;
    }
    const cifra = el.querySelector('.crono .tiempo');
    if (cifra) cifra.textContent = textoCrono();
  }

  function pararCrono(apuntar: boolean): void {
    if (!crono) return;
    clearInterval(crono.intervalo);
    const segundos = crono.fase === 'corriendo' ? Math.floor((Date.now() - crono.desde) / 1000) : 0;
    crono = null;
    mantenerEncendida('crono', false);
    if (!apuntar) return;
    pintarCrono();
    const campo = el.querySelector<HTMLInputElement>('input[name=segundos]');
    if (campo && segundos > 0) campo.value = String(segundos);
    el.querySelector<HTMLButtonElement>('.anotar button[type=submit]')?.focus();
  }

  function pintar(): void {
    const todas = seriesDe(f.id);
    const porDia = sesiones(todas);
    const deHoy = porDia[0]?.fecha === hoy() ? porDia[0].series : [];
    const anteriores = porDia.filter((s) => s.fecha !== hoy()).slice(0, compacto ? 1 : 5);
    // La última serie rellena el formulario: la siguiente suele ser igual, y en el gimnasio se
    // anota con una mano y el móvil sudado. Cambiar un número es más rápido que escribir dos.
    const ultima = todas.slice().sort((a, b) => b.creada - a.creada)[0];
    const mejor = mejorMarca(todas, medida);
    const tipo = queSeSigue(todas, medida);
    const rm = tipo === '1rm' ? todas.map(unoRM).filter((r) => r !== null).sort((a, b) => b.kilos - a.kilos)[0] : null;
    const { puntos } = evolucion(todas, medida);

    const campoPeso = sinCarga ? '' : `
      <label class="campo">
        <span>${t(sinMaterial ? 'registro.lastre' : 'registro.peso')}</span>
        <input name="peso" type="number" inputmode="decimal" min="0" max="999" step="0.5"
               value="${ultima?.peso ?? ''}" placeholder="${sinMaterial ? '0' : ''}" />
      </label>`;
    const lado = sinCarga && porLado ? '_lado' : '';
    const campoCantidad = medida === 'tiempo'
      ? `<label class="campo"><span>${t(`registro.segundos${lado}`)}</span>
           <input name="segundos" type="number" inputmode="numeric" min="1" max="3600" step="1" required value="${cuentaAtras ? objetivo : ultima?.segundos ?? ''}" /></label>`
      : `<label class="campo"><span>${t(`registro.reps${lado}`)}</span>
           <input name="reps" type="number" inputmode="numeric" min="1" max="100" step="1" required value="${ultima?.reps ?? ''}" /></label>`;
    const campoRir = medida === 'tiempo' || sinCarga ? '' : `
      <label class="campo">
        <span>${t('registro.rir')}</span>
        <select name="rir">
          <option value="">${t('registro.rir_sin')}</option>
          ${[0, 1, 2, 3, 4, 5].map((n) => `<option value="${n}">${n}</option>`).join('')}
        </select>
      </label>`;

    const bloqueCrono = medida === 'tiempo' ? htmlCrono() : '';

    el.innerHTML = `
      ${compacto ? '' : `<h2>${t('registro.titulo')}</h2>`}
      ${bloqueCrono}
      <form class="anotar" aria-label="${t('registro.titulo')}">
        <div class="campos">${campoPeso}${campoCantidad}${campoRir}</div>
        <button type="submit" class="boton${compacto ? '' : ' principal'}">${t('registro.anotar')}</button>
      </form>
      ${medida === 'tiempo' || sinCarga ? '' : `<p class="ayuda">${t('registro.rir_ayuda')}</p>`}
      ${sinCarga && porLado ? `<p class="ayuda">${t('registro.por_lado')}</p>` : ''}
      <p class="estado">${estado}${deshacer ? ` <button type="button" class="boton plano" data-deshacer>${t('registro.deshacer')}</button>` : ''}</p>

      ${deHoy.length ? `
        ${compacto ? '' : `<h3>${t('registro.hoy')}</h3>`}
        <ol class="series">${deHoy.map((s, n) => `
          <li>
            <span class="n">${n + 1}</span>
            <span class="valor">${textoSerie(s)}</span>
            <span class="rir">${textoRir(s)}</span>
            <button type="button" class="boton plano" data-borrar="${s.id}" aria-label="${escapar(con('registro.borrar', { n: String(n + 1) }))}">
              ${caja('cerrar')}
            </button>
          </li>`).join('')}
        </ol>` : ''}

      ${todas.length ? `
        <dl class="datos marcas">
          ${mejor ? `<div class="dato"><dt>${t('registro.mejor')}</dt><dd>${textoSerie(mejor)}</dd></div>` : ''}
          ${rm ? `<div class="dato"><dt>${t('registro.unorm')}</dt><dd>${con('registro.formato.kg', { v: rm.kilos })}${rm.fiable ? '' : ' *'}</dd></div>` : ''}
        </dl>
        ${rm ? `<p class="ayuda">${t('registro.unorm_nota')}${rm.fiable ? '' : ` * ${con('registro.unorm_aviso', { n: String(REPS_FIABLES) })}`}</p>` : ''}
        ${puntos.length >= 2 && !compacto ? grafica(puntos, tipo) : ''}
      ` : `<p class="ayuda">${t('registro.vacio')}</p>`}

      ${anteriores.length ? `
        <h3>${t(compacto ? 'registro.ultima_vez' : 'registro.anteriores')}</h3>
        <ul class="sesiones">${anteriores.map((s) => `
          <li><span class="dia">${fecha(s.fecha, true)}</span>
              <span class="lista">${s.series.map(textoSerie).join(', ')}</span></li>`).join('')}
        </ul>` : ''}

      ${compacto ? '' : `<p class="enlace-datos"><a href="${enlace({ vista: 'datos', filtros: {} })}">${t('registro.tus_datos')}</a></p>`}`;
  }

  el.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const leer = (nombre: string): number | undefined => {
      const campo = form.elements.namedItem(nombre) as HTMLInputElement | HTMLSelectElement | null;
      if (!campo || campo.value === '') return undefined;
      const n = Number(campo.value);
      return Number.isFinite(n) ? n : undefined;
    };
    const serie = anotar({ ejercicio: f.id, peso: leer('peso') || undefined, reps: leer('reps'), segundos: leer('segundos'), rir: leer('rir') });
    deshacer = null;
    if (cuentaAtras && serie?.segundos) objetivo = serie.segundos;
    const aviso = avisoDeAnotacion(Boolean(serie), seGuardo());
    estado = t(aviso);
    // Sin almacenamiento la serie vive en esta pestaña: la salida es llevársela en un fichero.
    if (aviso === 'registro.sin_guardar') estado += ` <a class="boton plano" href="${enlace({ vista: 'datos', filtros: {} })}">${t('registro.exportar')}</a>`;
    anunciar(t(aviso));
    // Anotar arranca el descanso: es el momento exacto en que empieza, y es un toque que ya se hace.
    if (serie) iniciarDescanso(f.id, f.nombre, descansoPara(f.id, descansoDe(f)));
    pintar();
    if (serie) alCambiar?.();
    // El foco vuelve al botón, no se pierde en el <body>: la siguiente serie es otro toque en el
    // mismo sitio, y con lector de pantalla perder el foco es perder el sitio en la página.
    el.querySelector<HTMLButtonElement>('.anotar button')?.focus();
  });

  el.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!boton) return;
    if ('crono' in boton.dataset) {
      if (cuenta) { pararCuenta(true); return; }
      if (crono) { pararCrono(true); return; }
      prepararAudio();
      if (cuentaAtras) {
        // El campo manda: se puede cambiar el objetivo antes de empezar sin tocar nada más.
        const escrito = Number(el.querySelector<HTMLInputElement>('input[name=segundos]')?.value);
        if (Number.isFinite(escrito) && escrito > 0) objetivo = Math.round(escrito);
        cuenta = { lista: fases(objetivo, porLado), desde: Date.now(), indice: 0, intervalo: window.setInterval(ticCuenta, 200) };
        mantenerEncendida('crono', true);
        pintarCrono();
        anunciar(rotuloCuenta());
        return;
      }
      crono = { fase: 'preparando', desde: Date.now(), intervalo: window.setInterval(ticCrono, 200) };
      mantenerEncendida('crono', true);
      pintarCrono();
    } else if (boton.dataset.borrar) {
      deshacer = borrar(boton.dataset.borrar);
      estado = t('registro.borrada');
      anunciar(estado);
      pintar();
      alCambiar?.();
      el.querySelector<HTMLButtonElement>('[data-deshacer]')?.focus();
    } else if ('deshacer' in boton.dataset && deshacer) {
      restaurar(deshacer);
      deshacer = null;
      estado = '';
      pintar();
      alCambiar?.();
      el.querySelector<HTMLButtonElement>('.anotar button')?.focus();
    }
  });

  pintar();
}

const escapar = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
