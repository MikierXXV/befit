/**
 * Visor del maniquí: escena, implementos, vistas fijas y reproducción de un ejercicio.
 *
 * UN SOLO RENDERER para todo. Cambiar de ejercicio cambia la ficha, no el contexto WebGL; y la hoja
 * de capturas pinta sus doce viñetas con este mismo renderer, copiándolas a un canvas 2D. Es la
 * regla de la plantilla —un contexto vivo a la vez— llevada a una app donde el 3D está en cada ficha.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { musculoDe, tinteDe } from './regiones.js';
import { aplicarPose, geometriaBanco, geometriaKettlebell, geometriaMaquina, geometriaParalelas, poseEn, prepararEsqueleto } from './cinematica.js';

export type Vista = 'frontal' | 'lateral' | 'tres_cuartos' | 'detalle';
export const VISTAS: Vista[] = ['frontal', 'lateral', 'tres_cuartos'];

/**
 * Las vistas de un ejercicio: las tres de siempre, más un primer plano si la ficha dice de qué.
 * El agarre no se puede juzgar en un plano entero: la mano ocupa treinta píxeles.
 */
export function vistasDe(mov: Movimiento): Vista[] {
  return mov.camara.detalle ? [...VISTAS, 'detalle'] : VISTAS;
}

export interface Movimiento {
  /* En qué punto del ciclo se le ve mejor, para la imagen fija del catálogo. Por defecto el
     principio, que es lo que vale para casi todos; pero hay movimientos cuyo primer fotograma no
     dice nada —el press Pallof empieza con las manos pegadas al pecho, igual que estar de pie—. */
  cartel?: { vista?: Vista; fase?: number; encuadre?: 'ciclo' | 'fase' | 'cuerpo' };
  duracion: number;
  /* Qué lado hace el maniquí: 'd' o 'i'. `lado_rotulo: 'brazo'` lo nombra como brazo. Sin él, no se rotula. */
  lado?: 'd' | 'i';
  lado_rotulo?: 'brazo';
  camara: { vista: Vista; detalle?: string; proporcion?: string; margen?: Partial<Record<Vista, number>>; desplazar?: [number, number, number]; giro?: number };
  implementos?: Record<string, { tipo: string; [k: string]: unknown }>;
  poses: Array<{ t: number; etiqueta?: string; [k: string]: unknown }>;
}

/*
 * Metal y acolchado, neutros. El maniquí, la escena y el material de entreno salen de los tokens
 * (`colorDelTema`): lo único vivo en la escena es el naranja de la marca.
 */
/*
 * El material de entreno pone buena parte de su color por sí mismo: solo con las luces, el naranja de
 * la marca salía a la sombra y en tema claro se leía como óxido, otro color que el de los botones.
 */
const PROPIO = { difuso: 0.35, emisivo: 0.72 };
/** Ancho del aro de un disco hueco, en partes de su radio. */
const ARO = 0.15;
/** Y lo mínimo, en metros: el 15 % del disco de una mancuerna son 9 mm y no se leía como disco. */
const ARO_MINIMO = 0.022;
/** A partir de este coseno la cámara mira de lado, y el disco de canto a ella: tapa lo de detrás. */
const DE_LADO = 0.85;
/** Opacidad de la sombra: la de una barra con discos, entera, pesaba más que el maniquí. */
const SOMBRA = 0.45;

/**
 * Con el suelo oscuro (tema oscuro) el metal de 0x3b3f45 —y más con metalicidad 0,8— se perdía contra el
 * fondo: la barra de dominadas, las máquinas y el remo invertido salían como un poste negro casi
 * invisible. Se aclara según la luminosidad del suelo del tema, sin tocar el tema claro.
 */
const COLOR = {
  get metal() { return sueloOscuro() ? 0xa3a9b1 : 0x3b3f45; },
  get banco() { return sueloOscuro() ? 0x6f7680 : 0x4a4f57; },
};
function sueloOscuro(): boolean {
  const c = getComputedStyle(document.documentElement).getPropertyValue('--escena-suelo').trim();
  return (c ? new THREE.Color(c) : new THREE.Color(0x2c2c38)).getHSL({ h: 0, s: 0, l: 0 }).l < 0.35;
}

type Musculos = Partial<Record<'principal' | 'sinergista' | 'estabilizador', string[]>>;

/**
 * El suelo se toma del tema, no de una constante.
 *
 * Con un color fijo claro, en tema oscuro quedaba una mancha blanca bajo el maniquí que parecía un
 * fallo de carga. Se lee del token en vez de duplicar la paleta aquí: si el sitio cambia de fondo,
 * la escena cambia con él.
 */
function colorDelTema(token: string, respaldo: number): THREE.Color {
  const valor = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return valor ? new THREE.Color(valor) : new THREE.Color(respaldo);
}

export async function crearVisor(lienzo: HTMLCanvasElement, musculos: Musculos = {}) {
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'low-power', alpha: true });
  /*
   * SE DIBUJA A MÁS RESOLUCIÓN DE LA QUE TIENE LA PANTALLA, y luego el navegador lo reduce.
   *
   * En un monitor normal —un píxel de pantalla por píxel de CSS— el maniquí salía dentado: es un
   * modelo de pocos polígonos, con lo que los bordes son rectas largas, y ahí el antialias del
   * propio WebGL no llega. Dibujando a 1,6× y dejando que el navegador encoja, cada píxel final es
   * la media de dos y medio: es supermuestreo de toda la vida y se nota muchísimo.
   *
   * El tope de 2 sigue mandando, así que en una pantalla de alta densidad —los móviles— no se
   * dibuja ni un píxel de más: ahí ya sobra resolución y lo que falta es batería.
   */
  render.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.6), 2));
  // ?sombras=0 para medir su coste. Ver scripts/medir.mjs.
  render.shadowMap.enabled = new URLSearchParams(location.search).get('sombras') !== '0';
  render.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(35, 1, 0.05, 30);

  /*
   * Estudio: un relleno suave, la clave de siempre (la única que hace sombra), un contraluz que
   * recorta la silueta contra el fondo y una rasante que da el brillo del suelo. Luces y no un
   * reflejo de verdad: un `Reflector` pintaría la escena dos veces por fotograma.
   */
  escena.add(new THREE.HemisphereLight(0xffffff, 0x8f887e, 1.2));
  const contraluz = new THREE.DirectionalLight(0xffffff, 1.6);
  contraluz.position.set(2, 2.5, -2.5);
  const rasante = new THREE.DirectionalLight(0xffffff, 0.7);
  rasante.position.set(0.5, 0.35, -3);
  escena.add(contraluz, rasante);
  const sol = new THREE.DirectionalLight(0xffffff, 2.2);
  sol.position.set(-1.5, 4, 2.5);
  sol.castShadow = true;
  sol.shadow.intensity = SOMBRA;
  // Mapa de sombra de 1024 y cámara de sombra ajustada al maniquí: la sombra solo tiene que decir
  // dónde está el suelo. Pendiente de medir en el móvil de gama baja si compensa o se quita.
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -1.5, right: 1.5, top: 2.2, bottom: -1, near: 0.5, far: 8 });
  escena.add(sol);

  /*
   * El suelo, con el color del tema. Y SIN suelo cuando se genera un cartel: el cartel se hace una
   * vez, en el tema que toque, y se mira en los dos. Con suelo, los carteles hechos en claro
   * enseñaban una mancha blanca bajo el maniquí en todo el catálogo en oscuro.
   */
  const paraCartel = new URLSearchParams(location.search).has('cartel');
  let matSuelo: THREE.MeshStandardMaterial | null = null;
  if (!paraCartel) {
    const suelo = new THREE.Mesh(
      new THREE.CircleGeometry(1.8, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: colorDelTema('--escena-suelo', 0x2c2c38),
        // 0,35 dejaba un foco blanco (el brillo de la luz rasante) descentrado en el suelo de varias fichas,
        // y 0,62 lo seguía dejando en el tema oscuro bajo los ejercicios tumbados (E7c).
        roughness: 0.9,
        // El borde se desvanece en el fondo en degradado, que lo pone el CSS detrás del lienzo.
        alphaMap: desvanecido(),
        transparent: true,
        depthWrite: false,
      }),
    );
    suelo.receiveShadow = true;
    matSuelo = suelo.material;
    escena.add(suelo);
  }
  render.shadowMap.enabled = render.shadowMap.enabled && !paraCartel;

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  // Si el modelo no llega, el contexto WebGL se suelta antes de avisar: si no, cada reintento
  // dejaba uno vivo.
  const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}modelos/maniqui.glb`).catch((error: unknown) => {
    render.dispose();
    render.forceContextLoss();
    throw error;
  });
  const modelo = gltf.scene;
  /*
   * Los músculos que trabajan, teñidos sobre la propia piel: un atributo por vértice y dos líneas en
   * el sombreado del material de siempre. Ni textura, ni segunda pasada, ni geometría nueva. El
   * cartel va sin teñir: es la imagen del catálogo, no la ficha.
   */
  const estilos = getComputedStyle(document.documentElement);
  const numero = (token: string, respaldo: number) => Number(estilos.getPropertyValue(token)) || respaldo;
  const opacidad = { principal: numero('--tinte-principal', 0.9), sinergista: numero('--tinte-sinergista', 0.45) };
  const tinte = { value: paraCartel ? 0 : 1 };
  const colorTinte = { value: colorDelTema('--entreno-implemento', 0xff7a1a) };
  let hayTinte = false;
  const yeso = colorDelTema('--maniqui-cuerpo', 0xd8cebf);
  const junta = colorDelTema('--maniqui-articulacion', 0xa99c8b);

  modelo.updateMatrixWorld(true);
  modelo.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    const articulacion = (o.material as THREE.Material).name === 'M_Joints';
    // Un material por pieza: `despejar` y la caché de three.js cuentan con ello.
    const mat = new THREE.MeshStandardMaterial({ color: articulacion ? junta : yeso, roughness: 0.55 });
    mat.onBeforeCompile = (sombra) => {
      sombra.uniforms.uTinte = tinte;
      sombra.uniforms.uColorTinte = colorTinte;
      sombra.vertexShader = `attribute float trabajo;\nvarying float vTrabajo;\n${sombra.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTrabajo = trabajo;')}`;
      sombra.fragmentShader = `uniform float uTinte;\nuniform vec3 uColorTinte;\nvarying float vTrabajo;\n${sombra.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uColorTinte, vTrabajo * uTinte);')}`;
    };
    mat.userData.articulacion = articulacion;
    o.material = mat;
    const trabajo = tintePorVertice(o, musculos, opacidad);
    hayTinte ||= trabajo.some((v) => v > 0);
    o.geometry.setAttribute('trabajo', new THREE.BufferAttribute(trabajo, 1));
    o.castShadow = true;
    // La caja de recorte de una malla con piel se calcula en reposo (en T). Al agacharse, el cuerpo
    // sale de ella, y three.js descarta lo que cree fuera de cámara: sin esto, riesgo de maniquí a trozos.
    o.frustumCulled = false;
  });
  escena.add(modelo);
  const esq = prepararEsqueleto(modelo);

  let implementos = new THREE.Group();
  escena.add(implementos);
  let mallas: Record<string, THREE.Object3D> = {};
  let movimiento: Movimiento | null = null;

  function montarImplementos(mov: Movimiento) {
    escena.remove(implementos);
    liberar(implementos);
    implementos = new THREE.Group();
    mallas = {};
    for (const [nombre, def] of Object.entries(mov.implementos ?? {})) {
      const malla = crearImplemento(def, colorTinte.value);
      mallas[nombre] = malla;
      implementos.add(malla);
    }
    escena.add(implementos);
  }

  /**
   * Encuadre calculado, no escrito en la ficha. Con distancias a mano, la primera hoja de la
   * sentadilla cortaba la cabeza en las viñetas de pie: la ficha no sabe cuánto mide el maniquí.
   * Se recorre el ciclo entero, así la cámara no se mueve durante el ejercicio.
   */
  let centro = new THREE.Vector3(0, 0.9, 0);
  let medio = new THREE.Vector3(0.5, 0.9, 0.5);
  /* Lo más alto y lo más cercano a la cámara lateral (−X) que llega un disco en el ciclo. */
  let discos = new THREE.Box3();
  function medirCiclo(mov: Movimiento) {
    const caja = new THREE.Box3();
    discos = new THREE.Box3();
    /*
     * El cartel de un movimiento que cruza mucho espacio se encuadra solo por su fase. El turkish
     * get-up va de tumbado a de pie con la kettlebell arriba: encuadrado por el ciclo entero, el
     * maniquí ocupaba el 2 % del cartel y el generador lo daba por vacío. Solo en el cartel: en la
     * ficha la cámara sigue quieta todo el ciclo, que es lo que evita que se mueva al animar.
     */
    const soloFase = paraCartel && mov.cartel?.encuadre === 'fase';
    // `cuerpo`: el cartel se encuadra por el maniquí y no por sus implementos. Una pared de 1,2 m
    // delante del maniquí corría el centro hacia ella y lo dejaba medio fuera.
    const soloCuerpo = paraCartel && mov.cartel?.encuadre === 'cuerpo';
    const fases = soloFase ? [mov.cartel?.fase ?? 0] : Array.from({ length: 8 }, (_, n) => n / 8);
    for (const f of fases) {
      posar(f);
      modelo.updateMatrixWorld(true);
      implementos.updateMatrixWorld(true);
      implementos.traverse((o) => {
        if (o.userData.disco) discos.expandByObject(o);
      });
      modelo.traverse((o) => {
        if (!(o instanceof THREE.SkinnedMesh)) return;
        o.computeBoundingBox();
        caja.union(o.boundingBox!.clone().applyMatrix4(o.matrixWorld));
      });
    }
    /*
     * Los implementos cuentan, con dos excepciones, y las dos por lo mismo: encuadrar por algo muy
     * largo deja al maniquí del tamaño de un sello.
     *
     *  - La barra olímpica entera, con sus 2,2 m.
     *  - El cable de una polea, que llega hasta el anclaje: a metro y medio en el press Pallof y a
     *    dos metros y medio de altura en el jalón. Los carteles de los dos salían en blanco.
     */
    for (const [nombre, malla] of soloCuerpo ? [] : Object.entries(mallas)) {
      if ((mov.implementos?.[nombre]?.tipo) === 'barra') continue;
      for (const pieza of malla.children) {
        if (pieza.name !== 'cable') caja.expandByObject(pieza);
      }
    }
    caja.getCenter(centro);
    // Se guardan las medias medidas de la caja, no el radio de una esfera: una plancha mide 1,9 m de
    // largo y 0,4 de alto, y encuadrarla por su esfera dejaba medio lienzo vacío arriba y abajo.
    caja.getSize(medio).multiplyScalar(0.5);
  }

  /**
   * Lo que se interpone se quita de en medio. De perfil, un disco de 45 cm tapa justo el tronco y las
   * caderas. El metal y el acolchado se velan; el material de entreno va siempre opaco: translúcido
   * parecía un halo, y sin pintarlo la barra se quedaba sin disco. Un disco que se interpone, con la
   * cámara de lado, se queda en su borde (aro) y por el centro se ven las manos y el apoyo; y entonces
   * el del otro lado no se pinta, que asomando por el hueco parecía un disco doble. Sin ningún aro
   * delante (un remo a una mano con el otro brazo) el de atrás se queda.
   */
  const torax = esq.huesos.columna[2];
  function despejar() {
    const referencia = camara.position.distanceTo(torax.getWorldPosition(new THREE.Vector3())) - 0.1;
    const mirada = camara.getWorldDirection(new THREE.Vector3());
    const deLado = Math.abs(mirada.x) > DE_LADO;
    const delanteDe = (o: THREE.Object3D) => camara.position.distanceTo(o.getWorldPosition(new THREE.Vector3())) < referencia;
    const deCanto = (o: THREE.Object3D) => {
      const eje = new THREE.Vector3(1, 0, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
      return deLado && Math.abs(eje.dot(mirada)) > DE_LADO;
    };
    let hayAro = false;
    implementos.traverse((o) => {
      if (o.userData.disco && deCanto(o) && delanteDe(o)) hayAro = true;
    });
    implementos.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (o.userData.disco) {
        const canto = deCanto(o);
        const delante = delanteDe(o);
        o.visible = !(canto && (delante || hayAro));
        const aro = o.userData.aro as THREE.Object3D | undefined;
        if (aro) aro.visible = canto && delante;
        return;
      }
      if (!o.userData.despejable) return;
      const m = o.material as THREE.MeshStandardMaterial;
      if (m.userData.entreno) return;
      const delante = delanteDe(o);
      // Cambiar `transparent` cambia el programa de sombreado, y three.js no se entera solo: sin
      // needsUpdate, la primera versión dejaba las piezas opacas en todas las viñetas laterales.
      if (m.transparent !== delante) m.needsUpdate = true;
      m.transparent = delante;
      m.opacity = delante ? 0.22 : 1;
      m.depthWrite = !delante;
    });
  }

  function posar(fase: number) {
    if (!movimiento) return;
    const r = aplicarPose(esq, poseEn(movimiento, fase), movimiento);
    for (const [nombre, estado] of Object.entries(r.implementos) as Array<[string, { posicion: THREE.Vector3; orientacion: THREE.Quaternion }]>) {
      const malla = mallas[nombre];
      if (!malla) continue;
      malla.position.copy(estado.posicion);
      malla.quaternion.copy(estado.orientacion);
      if (malla.userData.maquina) moverMaquina(malla, estado as unknown as Record<string, unknown>);
      estirarCable(malla, movimiento.implementos?.[nombre]?.ancla as number[] | undefined, estado.posicion);
    }
  }

  /*
   * El cable de una polea va del agarre al anclaje, y su largo cambia en cada fotograma. Se estira
   * una geometría de largo 1 en vez de rehacerla: el cilindro se crea mirando a +Y y con su centro
   * en el origen, así que hay que llevarlo a la mitad del recorrido y girarlo hacia el anclaje.
   *
   * Todo en coordenadas LOCALES del implemento, porque el cable es hijo suyo: el agarre ya está
   * colocado y girado, y el anclaje está en el mundo.
   */
  const estirarCable = (malla: THREE.Object3D, puntoAncla: number[] | undefined, donde: THREE.Vector3) => {
    const cable = malla.getObjectByName('cable');
    if (!cable || !puntoAncla) return;
    const ancla = new THREE.Vector3(puntoAncla[0], puntoAncla[1], puntoAncla[2]);
    const largo = ancla.distanceTo(donde);
    cable.scale.set(1, largo, 1);
    const medio = ancla.clone().add(donde).multiplyScalar(0.5);
    cable.position.copy(malla.worldToLocal(medio));
    const haciaAncla = ancla.clone().sub(donde).normalize().applyQuaternion(malla.quaternion.clone().invert());
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), haciaAncla);
  };

  function encuadrar(vista: Vista, ancho: number, alto: number) {
    if (!movimiento) return;
    // esq.huesos se rellena en bucle desde JS, así que TypeScript solo ve las claves fijas.
    const huesos = esq.huesos as unknown as Record<string, THREE.Object3D>;
    const detalle = vista === 'detalle' ? huesos[movimiento.camara.detalle!] : null;
    // `desplazar` corre el punto al que mira, en metros: la caja de una máquina puede no estar
    // centrada en lo que se mira (el curl femoral quedaba un 9 % a la derecha).
    const objetivo = (detalle ? detalle.getWorldPosition(new THREE.Vector3()) : centro.clone())
      .add(new THREE.Vector3(...(movimiento.camara.desplazar ?? [0, 0, 0])));
    // El maniquí mira a +Z. "Lateral" es desde su derecha (−X): así la cara queda a la derecha de la
    // pantalla, que es como se lee de izquierda a derecha el avance de un movimiento.
    const desde = {
      frontal: new THREE.Vector3(0, 0.12, 1),
      lateral: new THREE.Vector3(-1, 0.12, 0),
      tres_cuartos: new THREE.Vector3(-0.72, 0.38, 0.72),
      detalle: new THREE.Vector3(-0.6, 0.45, 0.66),
    }[vista].clone();
    /*
     * `giro`, en grados alrededor de la vertical, gira TODAS las vistas juntas (negativo: hacia la
     * espalda). Un perfil exacto deja una pared que está al costado del maniquí como telón de fondo,
     * y la mano apoyada en ella parecía al aire; 25° más atrás la pared se ve sesgada y el apoyo se lee.
     */
    if (movimiento.camara.giro) desde.applyAxisAngle(new THREE.Vector3(0, 1, 0), (movimiento.camara.giro * Math.PI) / 180);
    camara.aspect = ancho / alto;

    /*
     * Distancia: la que hace que la caja del movimiento quepa justo, mirada desde donde toca. Se
     * proyectan las medias medidas de la caja sobre los ejes de la cámara y se toma la que manda.
     * Ajustar la cara cercana de una caja honda —una cuadrupedia vista de frente— deja la cabeza y
     * los hombros pegados a la lente y el gesto fuera de cuadro: el movimiento lo aleja con
     * `camara.margen` por vista (1,08 si no lo dice).
     */
    const haciaCamara = desde.clone().normalize();
    const derecha = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), haciaCamara).normalize();
    const arriba = new THREE.Vector3().crossVectors(haciaCamara, derecha).normalize();
    const proyectar = (eje: THREE.Vector3) =>
      Math.abs(eje.x) * medio.x + Math.abs(eje.y) * medio.y + Math.abs(eje.z) * medio.z;
    const tanY = Math.tan((camara.fov / 2) * (Math.PI / 180));
    const tanX = tanY * camara.aspect;
    // En detalle, `margen.detalle` también aleja: la mano que hace círculos se salía del cuadro.
    const distancia = detalle
      ? (0.17 * (movimiento.camara.margen?.detalle ?? 1)) / tanY
      : Math.max(proyectar(arriba) / tanY, proyectar(derecha) / tanX) * (movimiento.camara.margen?.[vista] ?? 1.08) +proyectar(haciaCamara);

    /*
     * De lado, los discos de una barra quedan fuera de la caja (no cuenta, por sus 2,2 m) y por
     * delante del cuerpo: en el press de banca el aro rozaba el borde de arriba, bajo los botones.
     */
    const paraDiscos = vista === 'lateral' && !discos.isEmpty()
      ? ((discos.max.y - objetivo.y) * 1.2) / tanY + objetivo.x - discos.min.x
      : 0;

    camara.position.copy(objetivo).addScaledVector(haciaCamara, Math.max(distancia, paraDiscos));
    camara.lookAt(objetivo);
    camara.updateProjectionMatrix();
  }

  return {
    /** El tema cambió con la escena montada: se releen sus colores sin volver a cargar nada. */
    retemar() {
      matSuelo?.color.copy(colorDelTema('--escena-suelo', 0x2c2c38));
      colorTinte.value.copy(colorDelTema('--entreno-implemento', 0xff7a1a));
      const cuerpo = colorDelTema('--maniqui-cuerpo', 0xd8cebf);
      const articulaciones = colorDelTema('--maniqui-articulacion', 0xa99c8b);
      modelo.traverse((o) => {
        if (!(o instanceof THREE.SkinnedMesh)) return;
        const m = o.material as THREE.MeshStandardMaterial;
        m.color.copy(m.userData.articulacion ? articulaciones : cuerpo);
      });
      // Los implementos eligen metal y cojín según el suelo del tema: se vuelven a hacer.
      if (movimiento) montarImplementos(movimiento);
    },
    render,
    /** Si el ejercicio tiene algún músculo que se pueda señalar en el maniquí. */
    hayTinte: hayTinte && !paraCartel,
    tintar(si: boolean) { tinte.value = si ? 1 : 0; },
    cargar(mov: Movimiento) {
      movimiento = mov;
      montarImplementos(mov);
      medirCiclo(mov);
      posar(0);
    },
    posar,
    pintar(vista: Vista, ancho: number, alto: number) {
      // Solo si cambia: setSize asigna canvas.width, y asignarlo —aunque sea el mismo valor— vacía y
      // vuelve a reservar el búfer de dibujo. (Se midió: no era la causa de los fotogramas lentos del
      // móvil, pero es trabajo tirado en cada fotograma.)
      const actual = render.getSize(new THREE.Vector2());
      if (actual.x !== ancho || actual.y !== alto) render.setSize(ancho, alto, false);
      encuadrar(vista, ancho, alto);
      despejar();
      render.render(escena, camara);
    },
    destruir() {
      liberar(escena);
      render.dispose();
      render.forceContextLoss();
    },
  };
}

export type Visor = Awaited<ReturnType<typeof crearVisor>>;

/* ------------------------------------------------------------------------ implementos -- */

function material(color: number, rugosidad = 0.5, metal = 0.2) {
  return new THREE.MeshStandardMaterial({ color, roughness: rugosidad, metalness: metal });
}

function cilindroX(radio: number, largo: number, mat: THREE.Material, x = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, largo, 24).rotateZ(Math.PI / 2), mat);
  m.position.x = x;
  m.castShadow = true;
  return m;
}

/**
 * Un disco de peso y, si se le pide, su aro: el mismo borde sin el centro. `despejar` enseña uno u
 * otro. Sin aro (el disco pequeño de la barra, que cae dentro del grande), al hacer hueco desaparece.
 */
function disco(g: THREE.Group, radio: number, largo: number, mat: THREE.Material, x: number, conAro = true) {
  const m = cilindroX(radio, largo, mat, x);
  m.userData.disco = true;
  g.add(m);
  if (!conAro) return;
  // El perfil del aro, un rectángulo, girado alrededor del eje; sin índices, para que los cantos
  // queden vivos y no redondeados por el sombreado.
  const [dentro, medio] = [radio - Math.max(radio * ARO, ARO_MINIMO), largo / 2];
  const perfil = [[dentro, -medio], [radio, -medio], [radio, medio], [dentro, medio], [dentro, -medio]];
  const geo = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), 48).toNonIndexed();
  geo.computeVertexNormals();
  const aro = new THREE.Mesh(geo.rotateZ(-Math.PI / 2), mat);
  aro.position.x = x;
  aro.castShadow = true;
  aro.visible = false;
  m.userData.aro = aro;
  g.add(aro);
}

/** Degradado radial para que el suelo no acabe en un canto: blanco en el centro, nada en el borde. */
function desvanecido(): THREE.Texture {
  const lienzo = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const g = lienzo.getContext('2d')!;
  const degradado = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  degradado.addColorStop(0, '#fff');
  degradado.addColorStop(0.55, '#ddd');
  degradado.addColorStop(1, '#000');
  g.fillStyle = degradado;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(lienzo);
}

/** Cuánto se tiñe cada vértice: el músculo de su hueso dominante y de hacia dónde mira en reposo. */
function tintePorVertice(malla: THREE.SkinnedMesh, musculos: Musculos, opacidad: { principal: number; sinergista: number }) {
  const huesos = malla.geometry.getAttribute('skinIndex');
  const pesos = malla.geometry.getAttribute('skinWeight');
  const normales = malla.geometry.getAttribute('normal');
  const salida = new Float32Array(huesos.count);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let v = 0; v < huesos.count; v++) {
    let mayor = 0;
    for (let k = 1; k < 4; k++) if (pesos.getComponent(v, k) > pesos.getComponent(v, mayor)) mayor = k;
    const hueso = malla.skeleton.bones[huesos.getComponent(v, mayor)]!.name;
    // En metros y en reposo: la posición cruda del atributo viene cuantizada.
    malla.getVertexPosition(v, p).applyMatrix4(malla.matrixWorld);
    n.fromBufferAttribute(normales, v).normalize();
    salida[v] = tinteDe(musculoDe(hueso, p.toArray(), n.toArray()), musculos, opacidad);
  }
  return salida;
}

function crearImplemento(def: { tipo: string; [k: string]: unknown }, entreno: THREE.Color): THREE.Object3D {
  const g = new THREE.Group();
  /* El material de entreno —lo que pesa o lo que se empuja— va en el naranja de la marca. */
  const peso = () => {
    const m = new THREE.MeshStandardMaterial({
      color: entreno.clone().multiplyScalar(PROPIO.difuso),
      emissive: entreno.clone().multiplyScalar(PROPIO.emisivo),
      roughness: 0.55,
    });
    m.userData.entreno = true;
    return m;
  };
  const metal = material(COLOR.metal, 0.35, 0.8);
  if (def.tipo === 'barra') {
    // Barra olímpica: 2,2 m, 28 mm de grosor. Los discos, de 45 cm: más pequeños y la barra en el
    // suelo del peso muerto quedaría a una altura que no es la real.
    g.add(cilindroX(0.014, 2.2, metal));
    for (const s of [-1, 1]) {
      g.add(cilindroX(0.025, 0.42, metal, s * 0.88));
      disco(g, 0.225, 0.045, peso(), s * 0.72);
      disco(g, 0.19, 0.035, peso(), s * 0.765, false);
    }
  } else if (def.tipo === 'barra_fija') {
    /*
     * Barra fija: la de las dominadas. Es otro tipo y no una barra con `discos: 0` porque no es una
     * barra a la que le falten discos: es más corta, más gruesa y está sujeta por arriba. Con la
     * barra olímpica de siempre, la dominada salía con dos discos de 45 cm colgando a los lados.
     */
    const ancho = (def.ancho as number) ?? 1.2;
    g.add(cilindroX(0.018, ancho, metal));
    for (const s of [-1, 1]) {
      const poste = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), metal);
      poste.position.set((s * ancho) / 2, 0.25, 0);
      poste.castShadow = true;
      g.add(poste);
    }
  } else if (def.tipo === 'polea') {
    /*
     * POLEA: un agarre atado por un cable a un punto fijo. Es lo que abre los ejercicios que no
     * caben con pesos libres —el jalón, el press Pallof— y de paso los únicos huecos que quedaban
     * en el catálogo: un tirón vertical para quien no hace dominadas, y un antirrotación de core.
     *
     * El cable se dibuja aquí con largo 1 y se ESTIRA en cada fotograma, porque su largo cambia con
     * el movimiento: es lo único de la escena que no es un sólido rígido. La alternativa —recalcular
     * su geometría cada vez— reserva memoria sesenta veces por segundo para nada.
     */
    const mango = (def.mango as string) ?? 'barra';
    const ancho = (def.ancho as number) ?? (mango === 'barra' ? 1.1 : 0.2);
    g.add(cilindroX(mango === 'barra' ? 0.016 : 0.014, ancho, metal));
    if (mango === 'barra') {
      // Los extremos caídos de una barra de jalón: es lo que la distingue de una barra olímpica.
      for (const s2 of [-1, 1]) {
        const punta = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 16), metal);
        punta.position.set((s2 * ancho) / 2, -0.06, 0);
        punta.rotation.z = (s2 * Math.PI) / 5;
        punta.castShadow = true;
        g.add(punta);
      }
    }
    /* 9 mm y no 6: a 6 el cable se veía como un pelo y el press Pallof parecía alguien sujetando un
       palo. Un cable de gimnasio es grueso de verdad, y aquí además tiene que contar algo. */
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 8), material(COLOR.metal, 0.4, 0.6));
    cable.name = 'cable';
    g.add(cable);
  } else if (def.tipo === 'mancuerna') {
    g.add(cilindroX(0.016, 0.14, metal));
    for (const s of [-1, 1]) disco(g, 0.06, 0.08, peso(), s * 0.11);
  } else if (def.tipo === 'banco') {
    // La forma sale de `geometriaBanco`, la misma que usa el validador: ver allí qué es cada medida.
    const { ancho, alto, asiento, respaldo } = geometriaBanco(def);
    const largo = asiento.z1 - asiento.z0;
    const cojin = material(COLOR.banco, 0.9, 0);
    const piezas: THREE.Mesh[] = [];
    const acolchado = new THREE.Mesh(new THREE.BoxGeometry(ancho, 0.08, largo), cojin);
    acolchado.position.set(0, alto - 0.04, (asiento.z0 + asiento.z1) / 2);
    const pata = new THREE.Mesh(new THREE.BoxGeometry(0.08, alto - 0.08, largo * 0.8), metal);
    pata.position.set(0, (alto - 0.08) / 2, (asiento.z0 + asiento.z1) / 2);
    piezas.push(acolchado, pata);
    if (respaldo) {
      /*
       * El respaldo: una caja girada alrededor de X. Girar `inclinacion` lleva su largo (el Z de la
       * caja) a la dirección en que sube y su cara de arriba (el Y) a la normal, hacia la espalda.
       * Se centra medio largo más allá del pivote y medio grosor por debajo de la superficie.
       */
      const { largo: lr, pivote, d, n, inclinacion } = respaldo;
      const tabla = new THREE.Mesh(new THREE.BoxGeometry(ancho, 0.08, lr), cojin);
      tabla.rotation.x = inclinacion * (Math.PI / 180);
      tabla.position.set(0, pivote.y + d.y * lr / 2 - n.y * 0.04, pivote.z + d.z * lr / 2 - n.z * 0.04);
      /*
       * Y lo que lo sostiene: un poste del suelo a la cara de abajo del respaldo, a poco más de la
       * mitad de su largo, y un larguero por el suelo desde la pata del asiento hasta el poste. Sin
       * él, un respaldo a 30° parecía flotar detrás del maniquí.
       */
      const u = lr * 0.55;
      const apoyoY = pivote.y + d.y * u - n.y * 0.08;
      const apoyoZ = pivote.z + d.z * u - n.z * 0.08;
      const poste = new THREE.Mesh(new THREE.BoxGeometry(0.06, apoyoY, 0.06), metal);
      poste.position.set(0, apoyoY / 2, apoyoZ);
      const larguero = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, asiento.z0 - apoyoZ + 0.06), metal);
      larguero.position.set(0, 0.025, (asiento.z0 + apoyoZ) / 2);
      piezas.push(tabla, poste, larguero);
    }
    for (const m of piezas) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  } else if (def.tipo === 'paralelas') {
    /*
     * PARALELAS: dos barras a lo largo de Z sobre cuatro postes. La forma sale de
     * `geometriaParalelas`, la misma que usan la cinemática para llevar cada mano a su barra y el
     * validador para saber dónde son sólidas: ver allí qué es cada medida.
     */
    const { radio, alto, largo, barras, postes } = geometriaParalelas(def);
    for (const b of Object.values(barras) as Array<{ x: number; y: number }>) {
      const barra = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, largo, 24).rotateX(Math.PI / 2), metal);
      barra.position.set(b.x, b.y, 0);
      barra.castShadow = true;
      g.add(barra);
    }
    for (const p of postes as Array<{ x: number; z: number; radio: number }>) {
      // Del suelo a la cara de abajo de la barra: si asomara por encima, la mano lo agarraría.
      const poste = new THREE.Mesh(new THREE.CylinderGeometry(p.radio, p.radio, alto - radio, 16), metal);
      poste.position.set(p.x, (alto - radio) / 2, p.z);
      poste.castShadow = true;
      g.add(poste);
    }
  } else if (def.tipo === 'kettlebell') {
    /*
     * KETTLEBELL: una bola con la base aplanada y un asa en arco encima. La forma sale de
     * `geometriaKettlebell`, la misma que usan la cinemática para llevar las manos al asa o a los
     * cuernos y el validador para saber dónde es sólida: ver allí qué es cada medida y por qué el
     * origen está en el asa y no en el suelo.
     */
    const { radio, bola, base, asa } = geometriaKettlebell(def);
    const hierro = peso();
    // La esfera, abierta por abajo donde la corta la base (el ángulo se cuenta desde el polo de arriba).
    const corte = Math.acos((base - bola.y) / bola.radio);
    const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(bola.radio, 32, 20, 0, Math.PI * 2, 0, corte), hierro);
    cuerpo.position.y = bola.y;
    const suela = new THREE.Mesh(
      new THREE.CircleGeometry(bola.radio * Math.sin(corte), 32).rotateX(Math.PI / 2),
      hierro,
    );
    suela.position.y = base;
    const curva = new THREE.CatmullRomCurve3(asa as THREE.Vector3[]);
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 48, radio, 14, false), metal);
    for (const m of [cuerpo, suela, tubo]) { m.castShadow = true; g.add(m); }
  } else if (def.tipo === 'maquina') {
    /*
     * MÁQUINA GUIADA: una lista de cajas y cilindros que sale de `geometriaMaquina`, la misma que usan
     * la cinemática para llevar las manos a las asas y el validador para saber dónde es sólida, dónde
     * se apoya el cuerpo y dónde tiene que tocarlo la parte móvil. Ver allí cada modelo.
     *
     * Acolchado con el material del banco y bastidor de metal. Las piezas móviles (palanca y rodillo,
     * o carro y plataforma) se recolocan en cada fotograma con `moverMaquina`. Las `despejable` se
     * hacen translúcidas cuando quedan delante, como los discos: la columna y el asa derecha, en la
     * vista lateral, taparían justo la cadera y la rodilla; el carril de la prensa, los muslos; y
     * su plataforma, en la frontal, el tronco entero.
     */
    const cojin = material(COLOR.banco, 0.9, 0);
    for (const p of geometriaMaquina(def).piezas as PiezaMaquina[]) {
      const geo = p.forma === 'caja'
        ? new THREE.BoxGeometry(p.medio!.x * 2, p.medio!.y * 2, p.medio!.z * 2)
        : new THREE.CylinderGeometry(p.radio!, p.radio!, p.medio_largo! * 2, 24).rotateZ(Math.PI / 2);
      // Un material por pieza: `despejar` cambia la opacidad de cada una por separado.
      const rodillo = p.movil && p.material === 'acolchado' && p.forma === 'cilindro';
      const m = new THREE.Mesh(geo, rodillo ? peso() : p.material === 'acolchado' ? cojin.clone() : metal.clone());
      m.name = p.nombre;
      m.position.copy(p.centro);
      m.quaternion.copy(p.q);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.despejable = Boolean(p.despejable);
      g.add(m);
    }
    g.userData.maquina = true;
  } else if (def.tipo === 'pared') {
    /*
     * Una pared es una caja de pie, y hace falta como tipo propio: usar un banco puesto vertical
     * dibuja su tablero horizontal a la altura `alto` más una pata, y de perfil parece una farola.
     * Se apoya en el suelo, así que crece hacia arriba desde `posicion`.
     */
    const { ancho, alto, grosor } = def as unknown as { ancho: number; alto: number; grosor: number };
    const muro = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, grosor), material(COLOR.banco, 0.95, 0));
    muro.position.y = alto / 2;
    muro.castShadow = true;
    muro.receiveShadow = true;
    // Delante del maniquí lo tapa entero: se hace translúcida cuando la cámara queda de ese lado.
    muro.userData.despejable = true;
    g.add(muro);
  }
  return g;
}

interface PiezaMaquina {
  nombre: string;
  forma: 'caja' | 'cilindro';
  centro: THREE.Vector3;
  q: THREE.Quaternion;
  medio?: THREE.Vector3;
  radio?: number;
  medio_largo?: number;
  material: string;
  movil?: boolean;
  despejable?: boolean;
}

/**
 * Recoloca las piezas móviles de una máquina con el `angulo` o el `recorrido` de este fotograma. Se
 * rehace la lista entera —son veinte piezas, y es la misma cuenta que hace el validador— en vez de
 * girar aquí la palanca a mano: una segunda versión del giro acabaría no coincidiendo con la suya.
 */
function moverMaquina(g: THREE.Object3D, estado: Record<string, unknown>) {
  for (const p of geometriaMaquina(estado).piezas as PiezaMaquina[]) {
    if (!p.movil) continue;
    const m = g.getObjectByName(p.nombre);
    if (!m) continue;
    m.position.copy(p.centro);
    m.quaternion.copy(p.q);
  }
}

function liberar(raiz: THREE.Object3D) {
  raiz.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        (m as THREE.MeshStandardMaterial).alphaMap?.dispose();
        m.dispose();
      });
    }
  });
}
