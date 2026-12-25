// Texturas generadas por código. Cada una cubre `metros` x `metros` de superficie.
import * as THREE from 'three';
import { crearAzar, crearRuido } from './azar.js';

const limitar = (n) => Math.min(1, Math.max(0, n));

function crearLienzo(ancho, alto = ancho) {
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  return lienzo;
}

function aTextura(datos, tam, metros, esColor) {
  const lienzo = crearLienzo(tam);
  lienzo.getContext('2d').putImageData(new ImageData(datos, tam, tam), 0, 0);
  const textura = new THREE.CanvasTexture(lienzo);
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.setScalar(1 / metros);
  textura.anisotropy = 4;
  if (esColor) textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

// Convierte alturas en un mapa de normales, para que la luz marque el relieve.
function normalesDesdeAlturas(alturas, tam, fuerza) {
  const datos = new Uint8ClampedArray(tam * tam * 4);
  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      const izq = alturas[y * tam + ((x + tam - 1) % tam)];
      const der = alturas[y * tam + ((x + 1) % tam)];
      const arr = alturas[((y + tam - 1) % tam) * tam + x];
      const aba = alturas[((y + 1) % tam) * tam + x];
      const nx = (izq - der) * fuerza;
      const ny = (aba - arr) * fuerza;
      const largo = Math.hypot(nx, ny, 1);
      const i = (y * tam + x) * 4;
      datos[i] = (nx / largo * 0.5 + 0.5) * 255;
      datos[i + 1] = (ny / largo * 0.5 + 0.5) * 255;
      datos[i + 2] = (1 / largo * 0.5 + 0.5) * 255;
      datos[i + 3] = 255;
    }
  }
  return datos;
}

// `pintar(u, v, p)` rellena p.tono (0 a 1), p.altura y p.rugosidad de cada punto.
function crearSuperficie({ tam, metros, relieve, tinte, pintar }) {
  const color = new Uint8ClampedArray(tam * tam * 4);
  const rugosidad = new Uint8ClampedArray(tam * tam * 4);
  const alturas = new Float32Array(tam * tam);
  const base = new THREE.Color(tinte).convertLinearToSRGB();
  const p = { tono: 1, altura: 0, rugosidad: 1 };
  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      pintar(x / tam, y / tam, p);
      const n = y * tam + x;
      const i = n * 4;
      color[i] = base.r * p.tono * 255;
      color[i + 1] = base.g * p.tono * 255;
      color[i + 2] = base.b * p.tono * 255;
      rugosidad[i] = rugosidad[i + 1] = rugosidad[i + 2] = p.rugosidad * 255;
      color[i + 3] = rugosidad[i + 3] = 255;
      alturas[n] = p.altura;
    }
  }
  return {
    map: aTextura(color, tam, metros, true),
    roughnessMap: aTextura(rugosidad, tam, metros, false),
    normalMap: aTextura(normalesDesdeAlturas(alturas, tam, relieve), tam, metros, false),
  };
}

// Ladrillo pintado de blanco, con juntas medio tapadas por la pintura.
export function texturaLadrillo(tinte) {
  const FILAS = 20;
  const COLUMNAS = 8;
  const manchas = crearRuido(1, 5);
  const suciedad = crearRuido(2, 24);
  const grano = crearRuido(3, 180);
  const azar = crearAzar(4);
  const tonos = Array.from({ length: FILAS * COLUMNAS }, () => azar());
  return crearSuperficie({
    tam: 1024, metros: 2, relieve: 3.2, tinte,
    pintar(u, v, p) {
      const fila = Math.floor(v * FILAS);
      const xLadrillo = u * COLUMNAS + (fila % 2) * 0.5 + (suciedad(u, v) - 0.5) * 0.04;
      const columna = Math.floor(xLadrillo) % COLUMNAS;
      const dx = Math.min(xLadrillo % 1, 1 - (xLadrillo % 1)) * 25;
      const dy = Math.min((v * FILAS) % 1, 1 - ((v * FILAS) % 1)) * 10;
      const borde = limitar((Math.min(dx, dy) - 0.35 - grano(u, v) * 0.5) / 0.7);
      const tapado = limitar(manchas(u, v) * 1.7 - 0.55);
      const cuerpo = Math.max(borde, tapado * 0.85);
      const tono = tonos[fila * COLUMNAS + columna];
      const sucio = manchas(v, u) * 0.5 + suciedad(u, v) * 0.5;
      p.tono = (0.62 + 0.38 * cuerpo) * (0.8 + tono * 0.14 + sucio * 0.3) * (0.93 + grano(u, v) * 0.14);
      p.altura = cuerpo + tono * 0.3 + grano(u, v) * 0.35;
      p.rugosidad = 0.78 + grano(u, v) * 0.2;
    },
  });
}

// Losetas de goma de 1 m con motas claras.
export function texturaGoma(tinte) {
  const grano = crearRuido(11, 250);
  const pisadas = crearRuido(12, 9);
  const azar = crearAzar(13);
  const TAM = 512;
  const motas = Float32Array.from({ length: TAM * TAM }, () => (azar() > 0.985 ? azar() : 0));
  return crearSuperficie({
    tam: TAM, metros: 2, relieve: 1.2, tinte,
    pintar(u, v, p) {
      const mota = motas[Math.floor(v * TAM) * TAM + Math.floor(u * TAM)];
      const junta = Math.min((u * 2) % 1, 1 - ((u * 2) % 1), (v * 2) % 1, 1 - ((v * 2) % 1)) < 0.004 ? 1 : 0;
      p.tono = (0.75 + pisadas(u, v) * 0.6 + mota * 2.2) * (1 - junta * 0.6);
      p.altura = grano(u, v) * 0.6 - junta * 2;
      p.rugosidad = 0.5 + pisadas(u, v) * 0.32 + grano(u, v) * 0.1;
    },
  });
}

export function texturaHormigon(tinte) {
  const nubes = crearRuido(21, 4);
  const manchas = crearRuido(22, 17);
  const grano = crearRuido(23, 128);
  const poros = crearRuido(24, 90);
  return crearSuperficie({
    tam: 512, metros: 2, relieve: 0.8, tinte,
    pintar(u, v, p) {
      const poro = poros(u, v) > 0.88 ? 1 : 0;
      const tabla = Math.min((v * 4) % 1, 1 - ((v * 4) % 1)) < 0.012 ? 1 : 0;
      p.tono = (0.55 + nubes(u, v) * 0.35 + manchas(u, v) * 0.25) * (1 - poro * 0.25 - tabla * 0.25);
      p.altura = grano(u, v) * 0.5 - poro * 0.8 - tabla;
      p.rugosidad = 0.8 + grano(u, v) * 0.18;
    },
  });
}

// Pintura lisa de pared, con roces y algún desconchón.
export function texturaPintura(tinte, semilla) {
  const nubes = crearRuido(semilla, 4);
  const grano = crearRuido(semilla + 1, 128);
  const roces = crearRuido(semilla + 2, 30);
  return crearSuperficie({
    tam: 512, metros: 2.5, relieve: 0.35, tinte,
    pintar(u, v, p) {
      const roce = limitar((roces(u, v * 0.99) - 0.8) * 4) * nubes(v, u);
      p.tono = (0.78 + nubes(u, v) * 0.26) * (1 - roce * 0.45) * (0.96 + grano(u, v) * 0.06);
      p.altura = grano(u, v) * 0.6 - roce * 0.4;
      p.rugosidad = 0.55 + grano(u, v) * 0.15 + roce * 0.3;
    },
  });
}

// Metal pintado y gastado: zonas mates, rozaduras y puntos saltados.
export function texturaMetal(tinte, semilla) {
  const nubes = crearRuido(semilla, 6);
  const roces = crearRuido(semilla + 1, 60);
  return crearSuperficie({
    tam: 256, metros: 0.7, relieve: 0.5, tinte,
    pintar(u, v, p) {
      const saltado = roces(u, v) > 0.94 && nubes(u, v) > 0.5 ? 1 : 0;
      p.tono = (0.75 + nubes(u, v) * 0.3) * (1 - saltado * 0.6);
      p.altura = -saltado;
      p.rugosidad = 0.32 + roces(u, v) * 0.22 + nubes(v, u) * 0.2;
    },
  });
}

// Mancha de luz que se desvanece hacia los bordes. Sirve para fingir resplandores.
export function texturaHalo() {
  const lienzo = crearLienzo(128);
  const ctx = lienzo.getContext('2d');
  const degradado = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    degradado.addColorStop(t, `rgba(255,255,255,${(1 - t) ** 2.2})`);
  }
  ctx.fillStyle = degradado;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(lienzo);
}

// Resplandor alrededor de un rectángulo: es el marco de luz de los espejos.
export function texturaMarcoLuz() {
  const lienzo = crearLienzo(256, 512);
  const ctx = lienzo.getContext('2d');
  ctx.shadowColor = '#fff';
  ctx.fillStyle = '#fff';
  for (const blur of [70, 35, 12]) {
    ctx.shadowBlur = blur;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(64, 64, 128, 384);
  }
  return new THREE.CanvasTexture(lienzo);
}

export function texturaTexto(lineas, { color = '#111', fondo = null, ancho = 1024, alto = 256, fuente = 'Impact, "Arial Narrow", sans-serif', escala = 0.86, alinear = 'center' } = {}) {
  const lienzo = crearLienzo(ancho, alto);
  const ctx = lienzo.getContext('2d');
  if (fondo) {
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, ancho, alto);
  }
  const altoLinea = alto / lineas.length;
  ctx.fillStyle = color;
  ctx.textAlign = alinear;
  ctx.textBaseline = 'middle';
  let tam = altoLinea * escala;
  ctx.font = `${tam}px ${fuente}`;
  const masLarga = Math.max(...lineas.map((l) => ctx.measureText(l).width));
  tam *= Math.min(1, (ancho * 0.95) / masLarga);
  ctx.font = `${tam}px ${fuente}`;
  const x = alinear === 'center' ? ancho / 2 : ancho * 0.025;
  lineas.forEach((l, i) => ctx.fillText(l, x, altoLinea * (i + 0.54)));
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
}

// Ventana de patio: cristal esmerilado con luz cálida desigual.
export function texturaVentana() {
  const lienzo = crearLienzo(128, 256);
  const ctx = lienzo.getContext('2d');
  const luz = ctx.createLinearGradient(0, 0, 40, 256);
  luz.addColorStop(0, '#ffdf9c');
  luz.addColorStop(0.55, '#d9973f');
  luz.addColorStop(1, '#5e3510');
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, 128, 256);
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

// Fachada de enfrente, que se ve por el escaparate.
export function texturaCalle() {
  const azar = crearAzar(77);
  const lienzo = crearLienzo(1024, 512);
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = '#0b0f1c';
  ctx.fillRect(0, 0, 1024, 512);
  for (let y = 30; y < 330; y += 100) {
    for (let x = 30; x < 1000; x += 85) {
      const encendida = azar() > 0.9;
      ctx.fillStyle = encendida ? '#a8762f' : `rgba(30,38,62,${0.4 + azar() * 0.5})`;
      ctx.fillRect(x, y, 42, 62);
    }
  }
  ctx.fillStyle = '#070912';
  ctx.fillRect(0, 380, 1024, 132);
  for (let x = 60; x < 1000; x += 240) {
    ctx.fillStyle = '#131a2b';
    ctx.fillRect(x, 395, 150, 117);
  }
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}
