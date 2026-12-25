// La cara de El Chipi antes del vaso: ojos corrientes, cejas tranquilas y la boca cerrada.
// El modelo no se toca. Se pinta encima de una copia de su textura y se esconden los dientes
// y los ojos de siempre mientras dura.
import * as THREE from 'three';

const OJOS = [[882, 776], [1168, 776]]; // en la textura de la cabeza, de 2048 x 1536
const CEJAS = [[852, 640, -1], [1196, 640, 1]];
const BOCA = [1025, 1205];
// En las medidas del modelo. Dientes, encías, pupilas y párpados que no se ven con la cara normal.
const enLaBoca = (x, y, z) => y > 1.495 && y < 1.545 && z > 0.06 && Math.abs(x) < 0.06;
const enLosOjos = (x, y, z) => y > 1.575 && y < 1.61 && z > 0.076 && Math.abs(x) < 0.05;
const OJO = { x: 0.0285, y: 1.5915, z: 0.0835 };

// Copia un trozo limpio de piel encima de otro, con los bordes difuminados.
function tapar(ctx, imagen, [x, y], [ancho, alto], [desdeX, desdeY], giro = 0) {
  const parche = document.createElement('canvas');
  [parche.width, parche.height] = [ancho * 2, alto * 2];
  const p = parche.getContext('2d');
  p.drawImage(imagen, desdeX - ancho, desdeY - alto, ancho * 2, alto * 2, 0, 0, ancho * 2, alto * 2);
  p.globalCompositeOperation = 'destination-in';
  p.translate(ancho, alto);
  p.scale(ancho, alto);
  const borde = p.createRadialGradient(0, 0, 0, 0, 0, 1);
  borde.addColorStop(0.68, '#000f');
  borde.addColorStop(1, '#0000');
  p.fillStyle = borde;
  p.fillRect(-1, -1, 2, 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(giro);
  ctx.drawImage(parche, -ancho, -alto);
  ctx.restore();
}

function pintarCejas(ctx) {
  ctx.lineCap = 'round';
  for (const [x, y, lado] of CEJAS) {
    for (let i = 0; i < 170; i++) {
      const t = i / 169;
      const px = x + lado * (t - 0.42) * 215;
      const py = y - Math.sin(t * Math.PI * 0.85 + 0.35) * 34 + ((i * 7) % 11) - 5;
      const largo = 30 - t * 12;
      ctx.strokeStyle = i % 3 ? '#2a1b12d0' : '#3c281ad0';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(px, py + 7);
      ctx.lineTo(px + lado * largo * 0.8, py - largo * (0.45 - t * 0.6));
      ctx.stroke();
    }
  }
}

function pintarBoca(ctx) {
  const [x, y] = BOCA;
  const ANCHO = 215;
  const labio = (color, sube) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - ANCHO, y - 14);
    ctx.bezierCurveTo(x - 110, y + sube, x + 110, y + sube, x + ANCHO, y - 14);
    ctx.bezierCurveTo(x + 90, y + 22, x - 90, y + 22, x - ANCHO, y - 14);
    ctx.fill();
  };
  ctx.save();
  ctx.filter = 'blur(6px)';
  labio('#b4604f', -78); // el de arriba
  labio('#cd7a66', 120); // el de abajo
  ctx.filter = 'blur(2px)';
  ctx.strokeStyle = '#43180f';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x - ANCHO - 14, y - 26);
  ctx.bezierCurveTo(x - 100, y + 20, x + 100, y + 20, x + ANCHO + 14, y - 26);
  ctx.stroke();
  ctx.restore();
}

function pintarCara(imagen) {
  const lienzo = document.createElement('canvas');
  [lienzo.width, lienzo.height] = [2048, 1536];
  const ctx = lienzo.getContext('2d');
  ctx.drawImage(imagen, 0, 0, 2048, 1536);
  for (const [x, y] of OJOS) {
    tapar(ctx, imagen, [x, y - 10], [205, 150], [1025, 345]);
    tapar(ctx, imagen, [x, y - 130], [190, 85], [1025, 340]);
  }
  tapar(ctx, imagen, [1025, 640], [110, 90], [1025, 340]);
  // Barba de dos días donde estaba la sonrisa
  for (const y of [1300, 1240, 1180, 1120, 1085]) {
    for (let x = 640; x <= 1410; x += 77) tapar(ctx, imagen, [x, y], [115, 72], [x, 1425]);
  }
  // y la aclara un poco, que recién afeitado da menos miedo
  ctx.save();
  ctx.filter = 'blur(45px)';
  ctx.fillStyle = '#c98a6480';
  ctx.fillRect(560, 1010, 930, 420);
  ctx.restore();
  pintarCejas(ctx);
  pintarBoca(ctx);
  // Párpados: una sombra suave y la línea de las pestañas
  for (const [x, y] of OJOS) {
    ctx.save();
    ctx.filter = 'blur(9px)';
    ctx.strokeStyle = '#7d4a3670';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.ellipse(x, y, 92, 66, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#3a1f18';
    ctx.beginPath();
    ctx.ellipse(x, y, 78, 54, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const textura = new THREE.CanvasTexture(lienzo);
  Object.assign(textura, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
  return textura;
}

function dibujarOjo() {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 128;
  const ctx = lienzo.getContext('2d');
  const disco = (radio, color, dx = 0, dy = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(64 + dx, 64 + dy, radio, 0, Math.PI * 2);
    ctx.fill();
  };
  disco(62, '#2c170c');
  disco(56, '#6b3f1f');
  disco(44, '#7d4d28');
  disco(27, '#0b0605');
  disco(9, '#ffffff', 18, -18);
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

// Triángulos de la malla que se siguen viendo con la cara normal.
function sinCaraRara({ index, attributes: { position } }) {
  const quedan = [];
  for (let i = 0; i < index.count; i += 3) {
    const vertices = [0, 1, 2].map((n) => index.getX(i + n));
    const fuera = vertices.every((v) => {
      const p = [position.getX(v), position.getY(v), position.getZ(v)];
      return enLaBoca(...p) || enLosOjos(...p);
    });
    if (!fuera) quedan.push(...vertices);
  }
  return new THREE.BufferAttribute(new Uint32Array(quedan), 1);
}

// La sonrisa está hundida en la malla. Para cerrarla, cada punto de esa zona se va colocando
// en la media de sus vecinos hasta que la piel queda tirante de borde a borde.
const HUECO = { x: [705, 1345], y: [1070, 1345] }; // en la textura
const VUELTAS = 260;
function cerrarBoca({ index, attributes: { position, normal, uv } }) {
  const dentro = (v) => {
    const [x, y] = [uv.getX(v) * 2048, uv.getY(v) * 1536];
    return x > HUECO.x[0] && x < HUECO.x[1] && y > HUECO.y[0] && y < HUECO.y[1];
  };
  const vecinos = new Map();
  for (let i = 0; i < index.count; i += 3) {
    const lados = [0, 1, 2].map((n) => index.getX(i + n));
    for (const v of lados) {
      if (!dentro(v)) continue;
      if (!vecinos.has(v)) vecinos.set(v, new Set());
      for (const otro of lados) if (otro !== v) vecinos.get(v).add(otro);
    }
  }
  const alisar = (atributo) => {
    const nuevo = atributo.clone();
    const { array } = nuevo;
    for (let n = 0; n < VUELTAS; n++) {
      for (const [v, cerca] of vecinos) {
        for (let eje = 0; eje < 3; eje++) {
          let suma = 0;
          for (const otro of cerca) suma += array[otro * 3 + eje];
          array[v * 3 + eje] = suma / cerca.size;
        }
      }
    }
    return nuevo;
  };
  return { position: alisar(position), normal: alisar(normal) };
}

export class Cara {
  constructor(malo) {
    this.mezcla = { value: 0 };
    malo.objeto.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      if (o.material.name === 'Cabeza') {
        this.pintar(o.material);
        this.cabeza = o.geometry;
      }
      if (o.material.name === 'Ropa_pelo_dientes') this.malla = o;
      if (o.material.name === 'Ojos') this.ojosRaros = o;
    });
    this.indices = { rara: this.malla.geometry.index, normal: sinCaraRara(this.malla.geometry) };
    const { position, normal } = this.cabeza.attributes;
    this.formas = { rara: { position, normal }, normal: cerrarBoca(this.cabeza) };
    this.crearOjos(this.malla.skeleton);
    this.poner(0);
  }

  // La textura normal se mezcla con la de siempre dentro del propio material.
  pintar(material) {
    const normal = { value: pintarCara(material.map.image) };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { caraNormal: normal, cuantaCara: this.mezcla });
      shader.fragmentShader = `uniform sampler2D caraNormal; uniform float cuantaCara;\n${shader.fragmentShader}`
        .replace('#include <map_fragment>', 'diffuseColor *= mix(texture2D(map, vMapUv), texture2D(caraNormal, vMapUv), cuantaCara);');
    };
    material.needsUpdate = true;
  }

  // Van pegados al hueso de la cabeza, así que giran con ella.
  crearOjos({ bones, boneInverses }) {
    const i = bones.findIndex(({ name }) => name === 'cabeza');
    this.ojos = new THREE.Group();
    this.ojos.matrixAutoUpdate = false;
    this.ojos.matrix.copy(boneInverses[i]);
    const blanco = new THREE.MeshStandardMaterial({ color: '#e9e2d8', roughness: 0.25 });
    const iris = new THREE.MeshStandardMaterial({ map: dibujarOjo(), roughness: 0.15 });
    const parpado = new THREE.MeshStandardMaterial({ color: '#b9795a', roughness: 0.7 });
    this.parpados = [];
    for (const lado of [-1, 1]) {
      const ojo = new THREE.Group();
      ojo.position.set(lado * OJO.x, OJO.y, OJO.z);
      ojo.rotation.y = lado * 0.2;
      const globo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16).scale(0.0148, 0.0098, 0.0085), blanco);
      const pupila = new THREE.Mesh(new THREE.CircleGeometry(0.0062, 24), iris);
      pupila.position.set(-lado * 0.0015, 0.0006, 0.0086);
      const tapa = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.0156, 0.0106, 0.0098), parpado);
      ojo.add(globo, pupila, tapa);
      this.parpados.push(tapa);
      this.ojos.add(ojo);
    }
    bones[i].add(this.ojos);
  }

  // 1 es la cara normal y 0, la de siempre. Los ojos y los dientes cambian a mitad de camino.
  poner(cuanta) {
    if (cuanta === this.mezcla.value && this.puesta) return;
    this.puesta = true;
    this.mezcla.value = cuanta;
    const normal = cuanta > 0.5;
    this.ojos.visible = normal;
    this.ojosRaros.visible = !normal;
    for (const [nombre, atributo] of Object.entries(normal ? this.formas.normal : this.formas.rara)) this.cabeza.setAttribute(nombre, atributo);
    this.malla.geometry.setIndex(normal ? this.indices.normal : this.indices.rara);
  }

  // 0 abiertos, 1 cerrados.
  parpadear(cuanto) {
    for (const tapa of this.parpados) tapa.rotation.x = -0.95 + cuanto * 1.75;
  }
}
