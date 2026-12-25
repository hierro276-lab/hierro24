// La calle de delante, solo para el final de la última noche: el edificio con soportales, el carril
// rojo, los coches y las casas de enfrente, todavía de noche. Es un decorado inspirado en una calle
// de pueblo, sin nombres ni marcas. No sale en el resto del juego.
import * as THREE from 'three';
import { LUZ } from '../config.js';
import { crearAzar } from './azar.js';
import { casa, coche, farola, naranjo } from './casas.js';
import { Taller } from './Taller.js';

const PLANO = -2.6;     // fachada del soportal
const VECINA = -2.95;
const ENFRENTE = -17;
const GRUESO = 0.35;
const ARRANQUE = 2.35;  // altura a la que empiezan los arcos
const CIELO = { arriba: '#050a1c', medio: '#0d1838', abajo: '#33375c' }; // las seis de la mañana
const NIEBLA = { color: '#121a33', densidad: 0.011 };
const DIA = { cielo: '#cfe0f2', niebla: '#c3ccd6' };
// Arcos del edificio del gimnasio: centro, medio ancho y altura.
const ARCOS = [
  { x: 6.8, radio: 4.1, alto: 1.5 }, { x: -0.1, radio: 1.8, alto: 1.25 },
  ...Array.from({ length: 7 }, (_, i) => ({ x: 14.9 + i * 4.9, radio: 1.95, alto: 1.3 })),
];
const ARCOS_VECINA = Array.from({ length: 7 }, (_, i) => ({ x: -4.4 - i * 2.5, radio: 0.9, alto: 0.85 }));
// De las x altas a las bajas, como se ven al salir del gimnasio.
const CASAS = [
  { x1: 37, x2: 50, alto: 6.6, color: 'blanco', bajo: ['reja', 'puerta', 'reja'], arriba: ['balcon', 'ventana', 'balcon'] },
  { x1: 26.5, x2: 37, alto: 4, color: 'blanco', bajo: ['puerta', 'reja', 'reja'], teja: false },
  { x1: 18, x2: 26.5, alto: 6.1, color: 'crema', bajo: ['reja', 'puerta', 'reja'], arriba: ['balcon', 'aire', 'ventana'] },
  { x1: 11.6, x2: 18, alto: 7, color: 'gris', bajo: ['reja', 'puerta'], arriba: ['ventana', 'ventana'], zocalo: 'ladrilloCasa' },
  { x1: 2.6, x2: 11.6, alto: 6.8, color: 'blanco', bajo: ['reja', 'puerta', 'reja'], arriba: ['balcon', 'balcon', 'balcon'] },
  { x1: -7, x2: 2.6, alto: 6.5, color: 'blanco', bajo: ['reja', 'puerta', 'reja'], arriba: ['reja', 'balcon', 'reja'] },
  { x1: -13.5, x2: -7, alto: 4.2, color: 'blanco', bajo: ['puerta', 'reja'], teja: false },
  { x1: -20.5, x2: -13.5, alto: 7, color: 'rosado', bajo: ['reja', 'puerta', 'reja'], arriba: ['ventana', 'balcon', 'ventana'], teja: false, remate: true },
  { x1: -29, x2: -20.5, alto: 6, color: 'crema', bajo: ['reja', 'puerta', 'reja'], arriba: ['balcon', 'ventana', 'balcon'] },
  { x1: -39, x2: -29, alto: 6.4, color: 'gris', bajo: ['puerta', 'reja', 'reja'], arriba: ['ventana', 'balcon', 'ventana'], teja: false },
  { x1: -52, x2: -39, alto: 5.6, color: 'rosado', bajo: ['reja', 'puerta', 'reja'], arriba: ['ventana', 'ventana', 'ventana'] },
];
// Coches aparcados delante de las casas: [x, color, hacia dónde mira]. Queda un hueco frente a la puerta.
const COCHES = [[41, 'cocheBlanco', -1], [35, 'cocheRojo', -1], [29.5, 'cocheGris', -1], [23.6, 'cocheBlanco', -1], [18.4, 'cocheRojo', -1], [13.4, 'cochePlata', 1], [4.4, 'cocheBlanco', -1], [-1, 'cocheAzul', -1], [-6.4, 'cochePlata', -1], [-11.4, 'cocheRojo', -1], [-16.6, 'cocheBlanco', -1], [-21.8, 'cochePlata', -1], [-27, 'cocheBlanco', -1], [-32.4, 'cocheAzul', -1], [-38, 'cocheGris', -1]];
const NARANJOS = [38, 32.2, 26.4, 21, 15.9, 1.8, -3.8, -14, -24.4, -29.8, -35.4];
const FAROLAS = [24, 11.2, -9, -19.4, -34];

function crearColores(mat) {
  const tenir = (base, color) => {
    const material = base.clone();
    material.color.set(color);
    return material;
  };
  const liso = (color, roughness = 0.9, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const brillante = (color, fuerza) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(fuerza) });
  const halo = (opacidad) => Object.assign(mat.haloCalido.clone(), { opacity: opacidad, color: new THREE.Color('#ffb866') });
  const pintura = (color) => liso(color, 0.32, 0.25);
  return {
    ...mat,
    crema: tenir(mat.puertaBlanca, '#efd3b0'), amarilloClaro: tenir(mat.puertaBlanca, '#f3dcae'), rosado: tenir(mat.puertaBlanca, '#dc9c84'), blanco: tenir(mat.puertaBlanca, '#ffffff'), gris: tenir(mat.puertaBlanca, '#bdb5a8'),
    piedra: tenir(mat.hormigon, '#cfc6ba'), ladrilloCasa: tenir(mat.ladrillo, '#b5745a'), asfalto: tenir(mat.goma, '#c9c9d2'), acera: tenir(mat.hormigon, '#c9bdb4'), carril: tenir(mat.hormigon, '#a8464a'),
    teja: liso('#a4745a'), hoja: Object.assign(liso('#34592a', 0.75), { flatShading: true }), naranja: liso('#e8851d', 0.5), tronco: liso('#4d3a2a'), pintura: liso('#d9d6cc'), persiana: liso('#d5d2ca', 0.6), portalMadera: liso('#5b2c1a', 0.55),
    cocheBlanco: pintura('#dfe1e2'), cocheRojo: pintura('#a3121c'), cochePlata: pintura('#8d8f8e'), cocheGris: pintura('#4b5058'), cocheAzul: pintura('#27384a'),
    cristalOscuro: liso('#10161f', 0.1, 0.55), faro: liso('#e6ecf0', 0.15, 0.4), piloto: liso('#8a0f12', 0.25), ventanaLuz: brillante('#ffc476', 0.8), farola: brillante('#ffd29a', 6),
    haloFarola: halo(0.5), haloSuelo: halo(0.2),
  };
}

const medioArco = (trazo, { x, radio, alto }, mas = 0, alReves = false) => trazo.absellipse(x, ARRANQUE, radio + mas, alto + mas, alReves ? 0 : Math.PI, alReves ? Math.PI : 0, !alReves);

function extruir(t, material, forma, z, fondo) {
  t.pieza(material, new THREE.ExtrudeGeometry(forma, { depth: fondo, bevelEnabled: false, curveSegments: 40 }), t.matriz(0, 0, z));
}

// Pared que se apoya en los arcos, con sus molduras.
function paredConArcos(t, material, { x1, x2, alto, z, arcos, moldura = 'blanco' }) {
  const forma = new THREE.Shape();
  forma.moveTo(x1, ARRANQUE);
  for (const arco of arcos.toSorted((a, b) => a.x - b.x)) {
    forma.lineTo(arco.x - arco.radio, ARRANQUE);
    medioArco(forma, arco);
  }
  forma.lineTo(x2, ARRANQUE).lineTo(x2, alto).lineTo(x1, alto);
  extruir(t, material, forma, z, GRUESO);
  if (!moldura) return;
  for (const arco of arcos) {
    for (const [ancho, sale] of [[0.3, 0.05], [0.2, 0.09], [0.1, 0.13]]) {
      const aro = new THREE.Shape();
      aro.moveTo(arco.x - arco.radio - ancho, ARRANQUE);
      medioArco(aro, arco, ancho);
      aro.lineTo(arco.x + arco.radio, ARRANQUE);
      medioArco(aro, arco, 0, true);
      extruir(t, moldura, aro, z - sale, sale);
    }
  }
}

function columna(t, x, z, radio = 0.3) {
  t.cilindro('blanco', radio, ARRANQUE - 0.3, [x, (ARRANQUE - 0.1) / 2, z], 'y', 28);
  t.cilindro('blanco', radio * 1.2, 0.14, [x, 0.07, z], 'y', 28);
  t.cilindro('blanco', radio * 1.14, 0.08, [x, ARRANQUE - 0.24, z], 'y', 28);
}

function valla(t, x1, x2, z) {
  for (const y of [0.12, 0.92]) t.tubo('metalNegro', [x1, y, z], [x2, y, z], 0.022);
  const vanos = Math.max(2, Math.round((x2 - x1) / 1.15));
  const paso = (x2 - x1) / vanos;
  for (let i = 0; i <= vanos; i++) {
    const x = x1 + i * paso;
    t.tubo('metalNegro', [x, 0, z], [x, 0.95, z], 0.024);
    if (i === vanos) break;
    t.tubo('metalNegro', [x, 0.12, z], [x + paso, 0.92, z], 0.013);
    t.tubo('metalNegro', [x, 0.92, z], [x + paso, 0.12, z], 0.013);
  }
}

function ventana(t, x, y, z, ancho = 1, alto = 1.3) {
  t.caja('blanco', [ancho + 0.3, alto + 0.3, 0.08], [x, y, z - 0.03]);
  t.caja('cristalOscuro', [ancho, alto, 0.08], [x, y, z - 0.05]);
  t.caja('blanco', [0.05, alto, 0.1], [x, y, z - 0.05]);
  t.caja('persiana', [ancho, alto * 0.45, 0.1], [x, y + alto * 0.27, z - 0.045]);
}

// Balcón de este lado de la calle: vuela hacia la carretera.
function balcon(t, x, y, z, ancho = 1.7) {
  ventana(t, x, y + 1.05, z, ancho - 0.8, 2);
  for (const [a, h, f, baja] of [[ancho, 0.12, 0.6, 0], [ancho - 0.25, 0.12, 0.46, 0.12], [ancho - 0.5, 0.12, 0.3, 0.24]]) t.caja('blanco', [a, h, f], [x, y - baja, z - f / 2]);
  const [izq, der, fuera] = [x - ancho / 2 + 0.05, x + ancho / 2 - 0.05, z - 0.55];
  t.tubo('metalNegro', [izq, y + 0.95, fuera], [der, y + 0.95, fuera], 0.02);
  for (const lado of [izq, der]) t.tubo('metalNegro', [lado, y + 0.95, fuera], [lado, y + 0.95, z], 0.02);
  for (let b = izq; b <= der + 0.01; b += (der - izq) / 13) t.tubo('metalNegro', [b, y + 0.05, fuera], [b, y + 0.95, fuera], 0.009, 5);
}

function edificioGimnasio(t, mat) {
  const [x1, x2] = [-2.7, 47];
  paredConArcos(t, 'crema', { x1, x2, alto: 7.2, z: PLANO, arcos: ARCOS });
  t.bloque('crema', [x1, 3.95, PLANO + GRUESO], [x2, 4.05, 0]); // techo del soportal
  t.bloque('crema', [x1, 0, -0.16], [-0.02, 4, 0]);
  t.bloque('crema', [12, 0, -0.16], [x2, 4, 0]);
  for (let i = 0; i < 7; i++) t.bloque('cristalOscuro', [13.4 + i * 4.9, 0.3, -0.2], [16.4 + i * 4.9, 3, -0.16]); // locales cerrados
  t.bloque('paredOscura', [12.4, 0, -0.18], [13.2, 3.9, -0.16]);
  for (const x of [11.35, 12.35]) columna(t, x, PLANO + 0.18, 0.34);
  for (const x of [2.2, -2.3, ...Array.from({ length: 7 }, (_, i) => 17.35 + i * 4.9)]) columna(t, x, PLANO + 0.18);
  const huecos = ARCOS.toSorted((a, b) => a.x - b.x);
  huecos.forEach((arco, i) => {
    const [a, b] = [arco.x + arco.radio, huecos[i + 1] ? huecos[i + 1].x - huecos[i + 1].radio : x2];
    t.bloque('blanco', [a - 0.06, ARRANQUE - 0.2, PLANO - 0.12], [b + 0.06, ARRANQUE + 0.02, PLANO + GRUESO + 0.05]);
    t.pieza('blanco', new THREE.TorusGeometry(0.42, 0.075, 10, 36).scale(0.78, 1.15, 1), t.matriz((a + b) / 2, 3.95, PLANO - 0.03));
    if (i > 1) valla(t, arco.x - arco.radio + 0.1, arco.x + arco.radio - 0.1, PLANO + 0.18);
  });
  t.bloque('blanco', [x1, ARRANQUE - 0.2, PLANO - 0.1], [-1.9, ARRANQUE + 0.02, PLANO + GRUESO + 0.05]);
  t.bloque('blanco', [x1, 7.08, PLANO - 0.22], [x2, 7.3, PLANO + GRUESO]);
  for (let x = x1; x < x2; x += 0.24) t.tubo('teja', [x, 7.36, PLANO - 0.4], [x, 7.9, PLANO + 1.4], 0.1, 6);
  for (const x of [4.4, 9.2, 21, 30.8, 40.6]) ventana(t, x, 5.6, PLANO);
  for (const x of [-0.1, 14.9, 25.9, 35.7, 44.6]) balcon(t, x, 4.55, PLANO);
  valla(t, 2.6, 8.1, PLANO + 0.18);
  valla(t, -1.95, 1.9, PLANO + 0.18);
  // Rótulo del gimnasio, sobre el escaparate
  t.bloque('paredOscura', [2.7, 2.98, -0.2], [11, 3.95, -0.125]);
  const cara = [0, Math.PI, 0];
  t.lamina(mat.rotulo(['HIERRO 24'], { color: '#e3c62b', ancho: 1024, alto: 220, brillo: 1.1 }), 2.6, 0.56, [9.4, 3.42, -0.21], cara);
  t.lamina(mat.rotulo(['GIMNASIO · ABIERTO CUANDO TÚ NO'], { color: '#d9d6cc', ancho: 1024, alto: 90 }), 3.4, 0.3, [5.4, 3.36, -0.21], cara);
}

// La de al lado: pilares con la base de ladrillo y balcones corridos.
function casaVecina(t) {
  const [x1, x2] = [-20.4, -2.72];
  paredConArcos(t, 'amarilloClaro', { x1, x2, alto: 5.9, z: VECINA, arcos: ARCOS_VECINA, moldura: null });
  t.bloque('amarilloClaro', [x1, 0, -0.5], [x2, 4, -0.3]);
  t.bloque('amarilloClaro', [x1, 3.6, VECINA + GRUESO], [x2, 3.7, -0.3]);
  for (let i = 0; i <= ARCOS_VECINA.length; i++) {
    const x = -3.15 - i * 2.5;
    t.bloque('amarilloClaro', [x - 0.35, 0.95, VECINA], [x + 0.35, ARRANQUE, VECINA + GRUESO]);
    t.bloque('ladrilloCasa', [x - 0.4, 0, VECINA - 0.05], [x + 0.4, 0.95, VECINA + GRUESO + 0.04]);
    for (let y = 1.1; y < 3.4; y += 0.5) t.caja('blanco', [i * 7 % 2 || y % 1 < 0.5 ? 0.42 : 0.3, 0.26, 0.05], [x, y, VECINA - 0.02]); // sillares
    if (i < ARCOS_VECINA.length) valla(t, x - 2.05, x - 0.45, VECINA + 0.2);
  }
  for (const x of [-4.6, -8.2, -11.8, -15.4, -18.6]) balcon(t, x, 3.75, VECINA, 1.9);
  t.bloque('blanco', [x1, 5.72, VECINA - 0.12], [x2, 5.9, VECINA]);
  for (let x = x1; x < x2; x += 0.24) t.tubo('teja', [x, 5.95, VECINA - 0.3], [x, 6.6, VECINA + 1.4], 0.1, 6);
}

function suelo(t) {
  t.bloque('acera', [-70, -0.1, -3.25], [60, 0, -0.13]);
  t.bloque('pintura', [-70, -0.1, -3.4], [60, 0.004, -3.25]);
  t.bloque('carril', [-70, -0.1, -5.5], [60, 0, -3.4]); // carril rojo
  for (let x = -66; x < 56; x += 3) t.bloque('pintura', [x, 0, -4.5], [x + 1.1, 0.005, -4.42]);
  t.bloque('piedra', [-70, -0.1, -5.75], [60, 0.02, -5.5]);
  t.bloque('asfalto', [-70, -0.2, -15.3], [60, -0.08, -5.75]);
  t.bloque('pintura', [-70, -0.079, -10.15], [60, -0.075, -10.03]);
  t.bloque('piedra', [-70, -0.1, -15.5], [60, 0.02, -15.3]);
  t.bloque('acera', [-70, -0.1, ENFRENTE], [60, 0, -15.5]);
}

function enfrente(t, mat) {
  const azar = crearAzar(51);
  for (const datos of CASAS) casa(t, { z: ENFRENTE, ...datos }, azar);
  // Al fondo, la calle gira y las casas la cierran
  casa(t, { x1: -34, x2: -20.5, z: 0, alto: 6, color: 'crema', teja: false, fondo: 3 }, azar);
  t.bloque('blanco', [-34, 0, -3], [-20.6, 5.6, 0]);
  t.bloque('crema', [-48, 0, -5.5], [-34.2, 6.4, 0]);
  t.bloque('blanco', [-64, 0, -22], [-56, 6.2, 4]);
  t.bloque('gris', [55, 0, -22], [60, 6.5, 4]);
  for (const [x, color, mira] of COCHES) coche(t, x, -14, color, mira);
  NARANJOS.forEach((x, i) => naranjo(t, x, -15.75, i * 3 + 1));
  for (const x of FAROLAS) farola(t, x, -15.6, 1, mat);
}

function crearCielo() {
  const geometria = new THREE.SphereGeometry(85, 32, 24);
  const colores = [];
  const [arriba, medio, abajo] = [CIELO.arriba, CIELO.medio, CIELO.abajo].map((c) => new THREE.Color(c));
  const { position } = geometria.attributes;
  for (let i = 0; i < position.count; i++) {
    const alto = Math.max(0, position.getY(i) / 85);
    const tono = alto < 0.16 ? abajo.clone().lerp(medio, alto / 0.16) : medio.clone().lerp(arriba, Math.min(1, (alto - 0.16) / 0.4));
    colores.push(...tono.toArray());
  }
  geometria.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  return new THREE.Mesh(geometria, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
}

function crearEstrellas() {
  const azar = crearAzar(9);
  const sitios = Array.from({ length: 160 }, () => {
    const [giro, sube] = [azar() * Math.PI * 2, 0.2 + azar() * 1.2];
    return [Math.cos(giro) * Math.cos(sube) * 82, Math.sin(sube) * 82, Math.sin(giro) * Math.cos(sube) * 82];
  }).flat();
  const geometria = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sitios, 3));
  return new THREE.Points(geometria, new THREE.PointsMaterial({ color: '#c9d6ff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.55, fog: false }));
}

// La misma luz que de noche entra de la calle se coloca de otra forma en cada momento.
const LUCES = {
  correr: { sitio: [2, 9, -14.5], hacia: [3.5, 1.5, -1], intensity: 3.4, angle: 1.05 },
  llegada: { sitio: [7.5, 7.3, -7.5], hacia: [9.4, 0.6, -0.5], intensity: 3.2, angle: 0.7 },
  salir: { sitio: [10.9, 7.3, -13.7], hacia: [9.1, 0.4, -15], intensity: 5, angle: 0.92 },
};

export class Calle {
  // `deNoche`: la fachada oscura que se ve por el escaparate el resto del juego.
  constructor(escena, materiales, luces, deNoche) {
    Object.assign(this, { escena, luces, deNoche, modo: null });
    const taller = new Taller();
    const colores = crearColores(materiales);
    suelo(taller);
    edificioGimnasio(taller, colores);
    casaVecina(taller);
    enfrente(taller, colores);
    this.grupo = taller.terminar(colores);
    this.grupo.add(crearCielo(), crearEstrellas());
    this.grupo.visible = false;
    escena.add(this.grupo);
    const { calle } = luces;
    this.noche = {
      fondo: escena.background.clone(), niebla: escena.fog.color.clone(), densidad: escena.fog.density, sitio: calle.position.clone(), hacia: calle.target.position.clone(), color: calle.color.clone(),
      luz: { intensity: calle.intensity, distance: calle.distance, angle: calle.angle, decay: calle.decay },
    };
  }

  // Por la tarde no se ve la calle: solo entra el sol por el escaparate.
  ponerDia() {
    const { escena, luces: { calle } } = this;
    this.grupo.visible = false;
    escena.background.set(DIA.cielo);
    escena.fog.color.set(DIA.niebla);
    escena.fog.density = 0.008;
    calle.position.set(3.2, 8.5, -8.5);
    calle.target.position.set(6.6, 0, 4.2);
    calle.target.updateMatrixWorld();
    Object.assign(calle, { intensity: LUZ.sol, distance: 0, angle: 0.62, decay: 0 });
    calle.color.set('#fff1d6');
  }

  // modo: null (el resto del juego), 'dia', 'llegada', 'correr' (la huida) o 'salir' (cuando se van los vigilantes).
  poner(modo) {
    if (modo === this.modo) return;
    this.modo = modo;
    this.grupo.visible = Boolean(modo);
    for (const pieza of this.deNoche) pieza.visible = !modo;
    const { escena, noche, luces: { calle } } = this;
    if (modo === 'dia') {
      this.ponerDia();
      return;
    }
    escena.background.copy(noche.fondo);
    escena.fog.color.set(modo ? NIEBLA.color : noche.niebla);
    escena.fog.density = modo ? NIEBLA.densidad : noche.densidad;
    const { sitio, hacia, ...luz } = LUCES[modo] ?? {};
    calle.position.copy(modo ? new THREE.Vector3(...sitio) : noche.sitio);
    calle.target.position.copy(modo ? new THREE.Vector3(...hacia) : noche.hacia);
    calle.target.updateMatrixWorld();
    Object.assign(calle, modo ? { ...luz, distance: 0, decay: 0 } : noche.luz);
    calle.color.set(modo ? '#ffc58c' : noche.color);
  }
}
