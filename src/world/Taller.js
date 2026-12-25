// Junta muchas piezas sencillas en pocas mallas (una por zona y material),
// para que la tarjeta gráfica dibuje el gimnasio en muy pocas llamadas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAPA_SOLIDOS } from '../systems/dibujo.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const ARRIBA = new THREE.Vector3(0, 1, 0);
const EJES = { x: [0, 0, Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] };
const SIN_SOMBRA = /^(cristal|halo|marcoLuz|led|luzEspejo|focoEncendido|ventana|calle|farola|piloto|nevera)/;

const vector = (p) => new THREE.Vector3(...p);

// Las texturas se miden en metros, así que las coordenadas UV también.
function uvEnMetros(geometria) {
  const pos = geometria.attributes.position;
  const nor = geometria.attributes.normal;
  const uv = geometria.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    if (ny > nx && ny > nz) uv.setXY(i, pos.getX(i), pos.getZ(i));
    else if (nx > nz) uv.setXY(i, pos.getZ(i), pos.getY(i));
    else uv.setXY(i, pos.getX(i), pos.getY(i));
  }
}

export class Taller {
  constructor() {
    this.lotes = new Map();
    this.sueltas = [];
    this.discos = [];
    this.mancuernas = [];
    this.base = new THREE.Matrix4();
    this.nombreZona = 'local';
    this.moviles = {};
  }

  zona(nombre) {
    this.nombreZona = nombre;
  }

  // Todo lo que se cree dentro de `construir` queda movido y girado.
  en(x, z, giro, construir, y = 0) {
    const anterior = this.base.clone();
    this.base.multiply(new THREE.Matrix4().makeRotationY(giro).setPosition(x, y, z));
    construir(this);
    this.base.copy(anterior);
  }

  // Coloca una máquina con nombre, para poder encontrar luego sus piezas móviles.
  maquina(nombre, { x, z, giro }, construir) {
    this.nombreMaquina = nombre;
    this.en(x, z, giro, construir);
  }

  // Parte de una máquina que se mueve aparte. `eje` es el punto sobre el que gira.
  movil(nombre, eje, construir) {
    const [base, zona] = [this.base, this.nombreZona];
    const clave = `${this.nombreMaquina}.${nombre}`;
    const fijo = new THREE.Group();
    fijo.applyMatrix4(base.clone().multiply(new THREE.Matrix4().makeTranslation(...eje)));
    const pieza = new THREE.Group();
    fijo.add(pieza);
    this.moviles[clave] = pieza;
    this.base = new THREE.Matrix4().makeTranslation(...eje.map((n) => -n));
    this.nombreZona = `movil:${clave}`;
    construir(this);
    [this.base, this.nombreZona] = [base, zona];
  }

  // Grupo en el que va una pieza: el de su parte móvil o el general.
  destino(zona, grupo) {
    return zona.startsWith('movil:') ? this.moviles[zona.slice(6)] : grupo;
  }

  // `real`: el dibujo se ajusta a la posición en el local, sin costuras entre piezas.
  pieza(material, geometria, matriz, real = false) {
    let geo = geometria.index ? geometria.toNonIndexed() : geometria;
    if (!real) uvEnMetros(geo);
    geo.applyMatrix4(matriz).applyMatrix4(this.base);
    if (real) uvEnMetros(geo);
    const clave = `${this.nombreZona}|${material}`;
    if (!this.lotes.has(clave)) this.lotes.set(clave, []);
    this.lotes.get(clave).push(geo);
  }

  matriz(x, y, z, giro = [0, 0, 0]) {
    const cuarto = new THREE.Quaternion().setFromEuler(new THREE.Euler(...giro));
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), cuarto, new THREE.Vector3(1, 1, 1));
  }

  caja(material, [ancho, alto, fondo], [x, y, z], giro) {
    this.pieza(material, new THREE.BoxGeometry(ancho, alto, fondo), this.matriz(x, y, z, giro));
  }

  // Trozo de pared, suelo o techo, con esquinas mínima y máxima.
  bloque(material, [x1, y1, z1], [x2, y2, z2]) {
    if (x2 - x1 < 0.001 || y2 - y1 < 0.001 || z2 - z1 < 0.001) return;
    const geo = new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1);
    this.pieza(material, geo, this.matriz((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), true);
  }

  cojin([ancho, alto, fondo], [x, y, z], giro, material = 'acolchado') {
    const radio = Math.min(ancho, alto, fondo) * 0.35;
    this.pieza(material, new RoundedBoxGeometry(ancho, alto, fondo, 2, radio), this.matriz(x, y, z, giro));
  }

  cilindro(material, radio, largo, [x, y, z], eje = 'y', lados = 16) {
    this.pieza(material, new THREE.CylinderGeometry(radio, radio, largo, lados), this.matriz(x, y, z, EJES[eje]));
  }

  aro(material, radio, grosor, [x, y, z], giro) {
    this.pieza(material, new THREE.TorusGeometry(radio, grosor, 6, 28), this.matriz(x, y, z, giro));
  }

  esfera(material, radio, [x, y, z]) {
    this.pieza(material, new THREE.SphereGeometry(radio, 18, 12), this.matriz(x, y, z));
  }

  entrePuntos(a, b) {
    const inicio = vector(a);
    const direccion = vector(b).sub(inicio);
    const largo = direccion.length();
    const giro = new THREE.Quaternion().setFromUnitVectors(ARRIBA, direccion.clone().normalize());
    const centro = inicio.addScaledVector(direccion, 0.5);
    return { largo, matriz: new THREE.Matrix4().compose(centro, giro, new THREE.Vector3(1, 1, 1)) };
  }

  // Barra redonda entre dos puntos.
  tubo(material, a, b, radio = 0.02, lados = 8) {
    const { largo, matriz } = this.entrePuntos(a, b);
    this.pieza(material, new THREE.CylinderGeometry(radio, radio, largo, lados), matriz);
  }

  // Perfil cuadrado entre dos puntos: la estructura de casi todas las máquinas.
  perfil(material, a, b, grosor = 0.07) {
    const { largo, matriz } = this.entrePuntos(a, b);
    this.pieza(material, new THREE.BoxGeometry(grosor, largo, grosor), matriz);
  }

  // Lámina con su propia textura (carteles, halos, pantallas). Mira hacia +z.
  lamina(material, ancho, alto, [x, y, z], giro) {
    const malla = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), material);
    malla.applyMatrix4(this.matriz(x, y, z, giro).premultiply(this.base));
    malla.name = 'lamina';
    malla.userData.zona = this.nombreZona;
    malla.receiveShadow = true;
    this.sueltas.push(malla);
    return malla;
  }

  // Pieza que no se junta con las demás, porque se mueve o cambia de color.
  suelta(material, geometria, [x, y, z]) {
    const malla = new THREE.Mesh(geometria, material);
    malla.position.set(x, y, z);
    malla.name = 'suelta';
    malla.receiveShadow = true;
    malla.layers.enable(CAPA_SOLIDOS);
    this.sueltas.push(malla);
    return malla;
  }

  disco([x, y, z], { eje = 'x', radio = 0.225, grosor = 0.04, color = '#1b1c20' } = {}) {
    const m = this.matriz(x, y, z, EJES[eje]).scale(new THREE.Vector3(radio, grosor, radio));
    this.discos.push({ matriz: m.premultiply(this.base), color, zona: this.nombreZona });
  }

  mancuerna([x, y, z], escala = 1, giro = 0) {
    const m = this.matriz(x, y, z, [0, giro, 0]).scale(new THREE.Vector3(escala, escala, escala));
    this.mancuernas.push({ matriz: m.premultiply(this.base) });
  }

  terminar(materiales) {
    const grupo = new THREE.Group();
    for (const [clave, geometrias] of this.lotes) {
      const [zona, nombre] = clave.split('|');
      const malla = new THREE.Mesh(mergeGeometries(geometrias), materiales[nombre]);
      malla.name = nombre;
      malla.userData.zona = zona;
      malla.castShadow = !SIN_SOMBRA.test(nombre);
      malla.receiveShadow = true;
      if (!materiales[nombre].transparent) malla.layers.enable(CAPA_SOLIDOS);
      this.destino(zona, grupo).add(malla);
    }
    for (const pieza of Object.values(this.moviles)) grupo.add(pieza.parent);
    grupo.add(...this.sueltas);
    for (const [zona, discos] of Map.groupBy(this.discos, ({ zona }) => (zona.startsWith('movil:') ? zona : ''))) {
      this.destino(zona, grupo).add(crearCopias(geometriaDisco(), materiales.disco, discos, 'disco'));
    }
    if (this.mancuernas.length) grupo.add(crearCopias(geometriaMancuerna(), materiales.mancuerna, this.mancuernas, 'mancuerna'));
    this.lotes.clear();
    return grupo;
  }
}

function crearCopias(geometria, material, copias, nombre) {
  const malla = new THREE.InstancedMesh(geometria, material, copias.length);
  copias.forEach((copia, i) => {
    malla.setMatrixAt(i, copia.matriz);
    if (copia.color) malla.setColorAt(i, new THREE.Color(copia.color));
  });
  malla.name = nombre;
  malla.castShadow = malla.receiveShadow = true;
  malla.layers.enable(CAPA_SOLIDOS);
  return malla;
}

// Disco de radio 1 y grosor 1, con el borde y el centro en relieve.
export function geometriaDisco() {
  const perfil = [
    [0.1, -0.4], [0.28, -0.4], [0.33, -0.2], [0.74, -0.2], [0.8, -0.5], [0.96, -0.5], [1, -0.35],
    [1, 0.35], [0.96, 0.5], [0.8, 0.5], [0.74, 0.2], [0.33, 0.2], [0.28, 0.4], [0.1, 0.4], [0.1, -0.4],
  ];
  return new THREE.LatheGeometry(perfil.map((p) => new THREE.Vector2(...p)), 22);
}

function pintarGeometria(geometria, color) {
  const c = new THREE.Color(color);
  const colores = new Float32Array(geometria.attributes.position.count * 3);
  for (let i = 0; i < colores.length; i += 3) c.toArray(colores, i);
  geometria.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  return geometria;
}

export function geometriaMancuerna() {
  const partes = [pintarGeometria(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), '#b9bdc6')];
  for (const lado of [-1, 1]) {
    const cabeza = new THREE.CylinderGeometry(0.068, 0.068, 0.1, 12).translate(0, lado * 0.12, 0);
    const tapa = new THREE.CylinderGeometry(0.05, 0.05, 0.008, 12).translate(0, lado * 0.173, 0);
    partes.push(pintarGeometria(cabeza, '#1b1c21'), pintarGeometria(tapa, '#7a7d86'));
  }
  return mergeGeometries(partes).rotateZ(Math.PI / 2);
}
