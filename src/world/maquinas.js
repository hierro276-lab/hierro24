// Cada función construye una máquina centrada en (0, 0), con el usuario mirando hacia +z.
const VERDE = '#1f5a3c';
const AZUL = '#1c3f7a';
const AMARILLO = '#b99a1c';
const NEGRO = '#1b1c20';

function patas(t, mat, ancho, fondo, grosor = 0.07) {
  const y = grosor / 2;
  for (const s of [-1, 1]) t.perfil(mat, [s * ancho / 2, y, -fondo / 2], [s * ancho / 2, y, fondo / 2], grosor);
  t.perfil(mat, [-ancho / 2, y, -fondo / 2], [ancho / 2, y, -fondo / 2], grosor);
}

// Torre de placas con guías cromadas y cable.
function placas(t, x, z, alto = 1.9, total = 14) {
  for (const s of [-1, 1]) t.tubo('cromo', [x + s * 0.1, 0.1, z], [x + s * 0.1, alto, z], 0.012);
  for (let i = 0; i < total; i++) t.caja('metalNegro', [0.3, 0.038, 0.11], [x, 0.14 + i * 0.043, z]);
  t.caja('metalAmarillo', [0.03, 0.02, 0.1], [x, 0.4, z + 0.07]);
  t.tubo('plastico', [x, 0.14 + total * 0.043, z], [x, alto, z], 0.005, 5);
}

function polea(t, x, y, z, eje = 'x') {
  t.cilindro('plastico', 0.055, 0.025, [x, y, z], eje, 16);
  t.cilindro('cromo', 0.015, 0.05, [x, y, z], eje, 8);
}

function barra(t, y, z, discos, largo = 2.1) {
  t.tubo('cromo', [-largo / 2, y, z], [largo / 2, y, z], 0.014, 10);
  for (const s of [-1, 1]) {
    t.tubo('cromo', [s * 0.66, y, z], [s * largo / 2, y, z], 0.025, 10);
    discos.forEach((d, i) => t.disco([s * (0.7 + i * 0.05), y, z], d));
  }
}

// `conBarra` = false cuando la barra es de las que levanta el malo (pesas.js).
export function jaula(t, mat = 'metalAmarillo', conBarra = true) {
  const [w, d, h] = [0.62, 0.6, 2.25];
  for (const x of [-w, w]) {
    for (const z of [-d, d]) {
      t.perfil(mat, [x, 0, z], [x, h, z], 0.075);
      for (let y = 0.4; y < 2.1; y += 0.15) t.caja('plastico', [0.078, 0.02, 0.02], [x, y, z]);
    }
    t.perfil(mat, [x, h, -d], [x, h, d], 0.075);
    t.perfil(mat, [x, 0.04, -d - 0.1], [x, 0.04, d + 0.45], 0.075);
    t.tubo('cromo', [x, 0.85, -d], [x, 0.85, d], 0.02);
  }
  for (const z of [-d, d]) t.perfil(mat, [-w, h, z], [w, h, z], 0.075);
  t.tubo('cromo', [-w, 2.12, d + 0.1], [w, 2.12, d + 0.1], 0.018);
  if (conBarra) barra(t, 1.42, d + 0.07, [{ color: NEGRO }, { color: VERDE }]);
  for (const x of [-w, w]) t.caja('metalNegro', [0.05, 0.1, 0.12], [x, 1.38, d + 0.06]);
  for (const s of [-1, 1]) {
    for (const [y, color] of [[0.35, AZUL], [0.95, NEGRO], [1.5, AMARILLO]]) {
      t.tubo('cromo', [s * w, y, -d], [s * (w + 0.26), y, -d], 0.022);
      t.disco([s * (w + 0.09), y, -d], { color, radio: y > 1.2 ? 0.16 : 0.225 });
      t.disco([s * (w + 0.15), y, -d], { color: NEGRO, radio: y > 1.2 ? 0.16 : 0.225 });
    }
  }
}

function asaColgada(t, x, s, y) {
  t.tubo('plastico', [x - s * 0.26, y - 0.05, 0.2], [x - s * 0.3, y - 0.34, 0.2], 0.005, 5);
  t.aro('plastico', 0.06, 0.012, [x - s * 0.3, y - 0.4, 0.2]);
}

// Estación grande de poleas, la pieza central de la sala.
export function crucePoleas(t) {
  const mitad = 1.3;
  for (const s of [-1, 1]) {
    const x = s * mitad;
    t.perfil('metalBlanco', [x, 0, -0.32], [x, 2.35, -0.32], 0.08);
    t.perfil('metalBlanco', [x, 0, 0.32], [x, 2.35, 0.32], 0.08);
    t.perfil('metalBlanco', [x, 0.04, -0.5], [x, 0.04, 0.5], 0.08);
    t.perfil('metalBlanco', [x, 2.35, -0.36], [x, 2.35, 0.36], 0.08);
    placas(t, x, 0, 2.3, 18);
    t.tubo('cromo', [x - s * 0.14, 0.1, 0.2], [x - s * 0.14, 2.3, 0.2], 0.022);
    for (const y of [0.3, 1.95]) {
      t.caja('metalNegro', [0.09, 0.14, 0.1], [x - s * 0.14, y, 0.2]);
      polea(t, x - s * 0.24, y, 0.2, 'z');
    }
    asaColgada(t, x, s, 0.3);
    polea(t, x, 2.24, 0, 'z');
  }
  // Las asas de arriba se quitan cuando alguien tira de ellas.
  t.movil('asas', [0, 0, 0], () => { for (const s of [-1, 1]) asaColgada(t, s * mitad, s, 1.95); });
  for (const z of [-0.2, 0.2]) t.perfil('metalBlanco', [-mitad, 2.35, z], [mitad, 2.35, z], 0.07);
  t.tubo('cromo', [-0.5, 2.2, 0.2], [0.5, 2.2, 0.2], 0.018);
  for (const s of [-1, 1]) t.tubo('cromo', [s * 0.4, 2.2, 0.2], [s * 0.4, 2.35, 0.2], 0.014);
  // Bastidor central con accesorios colgados
  t.perfil('metalBlanco', [0, 0, -0.2], [0, 2.35, -0.2], 0.08);
  t.perfil('metalBlanco', [-0.4, 0.04, -0.2], [0.4, 0.04, -0.2], 0.08);
  t.cilindro('metalAmarillo', 0.055, 0.9, [0.14, 1.3, -0.2], 'y');
  for (const y of [0.9, 1.25, 1.6]) t.tubo('cromo', [-0.3, y, -0.13], [0.02, y + 0.06, -0.13], 0.014);
}

// La barra y su cable se mueven solos: están en Sucesos.js.
export function jalon(t) {
  patas(t, 'metalBlanco', 0.6, 1.5);
  t.perfil('metalBlanco', [0, 0, -0.62], [0, 2.25, -0.62], 0.1);
  t.perfil('metalBlanco', [0, 2.25, -0.66], [0, 2.25, 0.3], 0.09);
  placas(t, 0, -0.45, 2.1);
  polea(t, 0, 2.16, 0.24);
  polea(t, 0, 2.16, -0.45);
  t.cojin([0.4, 0.09, 0.42], [0, 0.5, 0.35]);
  t.perfil('metalBlanco', [0, 0.05, 0.35], [0, 0.46, 0.35], 0.08);
  t.perfil('metalBlanco', [0, 0.38, -0.55], [0, 0.38, 0.35], 0.06);
  t.perfil('metalBlanco', [0, 0.4, 0.08], [0, 0.72, 0.08], 0.05);
  t.cilindro('acolchado', 0.07, 0.5, [0, 0.74, 0.1], 'x');
}

export function pressPecho(t, mat = 'metalAmarillo') {
  patas(t, mat, 0.95, 1.4);
  t.perfil(mat, [0, 0.05, -0.65], [0, 1.65, -0.45], 0.09);
  t.perfil(mat, [-0.5, 1.6, -0.46], [0.5, 1.6, -0.46], 0.08);
  t.perfil(mat, [0, 0.05, 0.1], [0, 0.45, 0.1], 0.08);
  t.cojin([0.42, 0.09, 0.44], [0, 0.5, 0.1]);
  t.cojin([0.32, 0.8, 0.09], [0, 0.98, -0.22], [-0.22, 0, 0]);
  for (const s of [-1, 1]) t.perfil(mat, [s * 0.47, 0.05, -0.6], [s * 0.5, 1.6, -0.46], 0.06);
  t.movil('brazos', [0, 1.6, -0.46], () => brazosPecho(t, mat));
}

function brazosPecho(t, mat) {
  for (const s of [-1, 1]) {
    t.perfil(mat, [s * 0.5, 1.6, -0.46], [s * 0.52, 1.0, 0.28], 0.065);
    t.perfil(mat, [s * 0.52, 1.0, 0.28], [s * 0.3, 1.0, 0.36], 0.05);
    t.tubo('plastico', [s * 0.4, 0.86, 0.34], [s * 0.4, 1.12, 0.34], 0.02);
    t.tubo('cromo', [s * 0.52, 1.28, -0.06], [s * 0.82, 1.28, -0.06], 0.022);
    t.disco([s * 0.62, 1.28, -0.06], { color: NEGRO });
    t.disco([s * 0.67, 1.28, -0.06], { color: AMARILLO, radio: 0.17 });
  }
}

// Prensa a 45 grados. Con más inclinación sirve de sentadilla hack.
export function prensa(t, mat = 'metalGris', alto = 1.55) {
  patas(t, mat, 0.95, 2.1, 0.08);
  for (const s of [-1, 1]) {
    t.perfil(mat, [s * 0.42, 0.25, -0.75], [s * 0.42, alto, 0.95], 0.08);
    t.tubo('cromo', [s * 0.33, 0.33, -0.7], [s * 0.33, alto + 0.02, 0.9], 0.024);
    t.perfil(mat, [s * 0.42, 0.05, 0.95], [s * 0.42, alto, 0.95], 0.08);
  }
  t.perfil(mat, [-0.42, alto, 0.95], [0.42, alto, 0.95], 0.08);
  t.movil('carro', [0, 0, 0], () => carroPrensa(t, mat, alto));
  t.cojin([0.5, 0.1, 0.45], [0, 0.36, -0.55], [0.2, 0, 0]);
  t.cojin([0.5, 0.75, 0.1], [0, 0.66, -0.98], [-0.75, 0, 0]);
  t.perfil(mat, [0, 0.05, -1], [0, 0.6, -1.05], 0.07);
}

// Plataforma y discos, que suben y bajan por las guías.
function carroPrensa(t, mat, alto) {
  t.caja('metalNegro', [0.78, 0.6, 0.04], [0, alto * 0.72, 0.12], [-0.75, 0, 0]);
  t.caja(mat, [0.74, 0.08, 0.5], [0, alto * 0.62, 0.3], [-0.65, 0, 0]);
  for (const s of [-1, 1]) {
    t.tubo('cromo', [s * 0.35, alto * 0.62, 0.3], [s * 0.85, alto * 0.62, 0.3], 0.024);
    t.disco([s * 0.55, alto * 0.62, 0.3], { color: NEGRO });
    t.disco([s * 0.6, alto * 0.62, 0.3], { color: VERDE });
    t.disco([s * 0.65, alto * 0.62, 0.3], { color: NEGRO, radio: 0.17 });
  }
}

export function extension(t, mat = 'metalGris') {
  patas(t, mat, 0.6, 1.3);
  t.perfil(mat, [0, 0.05, 0], [0, 0.55, 0], 0.09);
  t.cojin([0.46, 0.1, 0.5], [0, 0.6, 0.05]);
  t.cojin([0.42, 0.72, 0.09], [0, 0.98, -0.28], [-0.25, 0, 0]);
  t.perfil(mat, [0, 0.4, -0.3], [0, 1.2, -0.42], 0.07);
  t.movil('rodillo', [0, 0.64, 0.34], () => {
    t.perfil(mat, [0.27, 0.62, 0.32], [0.27, 0.27, 0.48], 0.05);
    t.cilindro('acolchado', 0.065, 0.5, [0, 0.27, 0.48], 'x');
  });
  for (const s of [-1, 1]) t.tubo('plastico', [s * 0.3, 0.52, -0.05], [s * 0.3, 0.7, 0.05], 0.018);
  placas(t, 0.42, -0.5, 1.45, 12);
  for (const x of [0.24, 0.6]) t.perfil(mat, [x, 0, -0.5], [x, 1.5, -0.5], 0.05);
  t.perfil(mat, [0.24, 1.5, -0.5], [0.6, 1.5, -0.5], 0.05);
}

export function banco(t, mat = 'metalGris', inclinacion = 0) {
  t.perfil(mat, [0, 0.36, -0.6], [0, 0.36, 0.5], 0.07);
  for (const z of [-0.6, 0.5]) {
    t.perfil(mat, [0, 0.04, z], [0, 0.38, z], 0.06);
    t.perfil(mat, [-0.27, 0.03, z], [0.27, 0.03, z], 0.06);
  }
  t.cojin([0.28, 0.08, 0.38], [0, 0.45, 0.35]);
  const largo = 0.85;
  const y = 0.45 + Math.sin(inclinacion) * largo / 2;
  t.cojin([0.28, 0.08, largo], [0, y, 0.12 - Math.cos(inclinacion) * largo / 2], [inclinacion, 0, 0]);
  if (inclinacion > 0.1) t.perfil(mat, [0, 0.38, -0.35], [0, y, -0.4], 0.05);
}

export function pressBanca(t, mat = 'metalBlanco', conBarra = true) {
  banco(t, mat);
  for (const s of [-1, 1]) {
    t.perfil(mat, [s * 0.55, 0, -0.68], [s * 0.55, 1.15, -0.68], 0.075);
    t.perfil(mat, [s * 0.55, 0.04, -0.95], [s * 0.55, 0.04, -0.2], 0.075);
    t.caja('metalNegro', [0.05, 0.1, 0.12], [s * 0.55, 1.02, -0.62]);
  }
  t.perfil(mat, [-0.55, 0.25, -0.68], [0.55, 0.25, -0.68], 0.06);
  if (conBarra) barra(t, 1.07, -0.61, [{ color: NEGRO }, { color: NEGRO, radio: 0.19 }]);
}

export function bici(t) {
  for (const z of [-0.5, 0.52]) t.perfil('metalNegro', [-0.25, 0.04, z], [0.25, 0.04, z], 0.06);
  t.perfil('metalNegro', [0, 0.06, -0.5], [0, 0.06, 0.52], 0.06);
  t.perfil('metalNegro', [0, 0.06, -0.15], [0, 0.85, -0.3], 0.06);
  t.perfil('metalNegro', [0, 0.3, -0.18], [0, 0.95, 0.4], 0.07);
  t.disco([0, 0.36, 0.34], { radio: 0.26, grosor: 0.05, color: '#5c5f68' });
  for (const s of [-1, 1]) t.perfil('metalNegro', [s * 0.05, 0.06, 0.42], [s * 0.05, 0.75, 0.3], 0.03);
  t.cojin([0.17, 0.07, 0.28], [0, 0.92, -0.32]);
  t.tubo('cromo', [0, 0.85, 0.36], [0, 1.08, 0.4], 0.02);
  t.tubo('plastico', [-0.22, 1.1, 0.4], [0.22, 1.1, 0.4], 0.017);
  for (const s of [-1, 1]) t.tubo('plastico', [s * 0.2, 1.1, 0.4], [s * 0.14, 1.2, 0.62], 0.017);
  t.caja('plastico', [0.16, 0.1, 0.03], [0, 1.2, 0.44], [-0.5, 0, 0]);
  t.cilindro('cromo', 0.09, 0.02, [0.09, 0.34, -0.08], 'x');
  t.movil('pedales', [0, 0.34, -0.08], () => {
    for (const s of [-1, 1]) {
      t.tubo('cromo', [s * 0.09, 0.34, -0.08], [s * 0.09, 0.34, -0.08 + s * 0.17], 0.012);
      t.tubo('cromo', [s * 0.09, 0.34, -0.08 + s * 0.17], [s * 0.18, 0.34, -0.08 + s * 0.17], 0.018);
    }
  });
}

export function cinta(t) {
  t.caja('metalNegro', [0.8, 0.16, 1.75], [0, 0.1, 0]);
  t.caja('goma', [0.54, 0.02, 1.6], [0, 0.185, -0.04]);
  for (const s of [-1, 1]) {
    t.caja('metalGris', [0.1, 0.03, 1.7], [s * 0.34, 0.19, 0]);
    t.perfil('metalGris', [s * 0.38, 0.15, 0.68], [s * 0.38, 1.25, 0.82], 0.07);
    t.tubo('plastico', [s * 0.38, 1.02, 0.78], [s * 0.38, 0.98, 0.25], 0.022);
  }
  t.caja('plastico', [0.82, 0.32, 0.07], [0, 1.32, 0.8], [0.45, 0, 0]);
  t.caja('espejo', [0.4, 0.2, 0.005], [0, 1.335, 0.76], [0.45, 0, 0]);
  t.caja('pilotoRojo', [0.03, 0.03, 0.01], [0.3, 1.33, 0.76], [0.45, 0, 0]);
}

export function empujeCadera(t, mat = 'metalAmarillo') {
  patas(t, mat, 1.1, 1.5);
  t.perfil(mat, [-0.55, 0.42, -0.5], [0.55, 0.42, -0.5], 0.07);
  for (const s of [-1, 1]) t.perfil(mat, [s * 0.55, 0.05, -0.5], [s * 0.55, 0.75, -0.5], 0.07);
  t.movil('rodillo', [0, 0.65, -0.5], () => {
    for (const s of [-1, 1]) {
      t.perfil(mat, [s * 0.5, 0.65, -0.5], [s * 0.5, 0.55, 0.45], 0.06);
      t.tubo('cromo', [s * 0.5, 0.6, 0.1], [s * 0.85, 0.6, 0.1], 0.022);
      t.disco([s * 0.62, 0.6, 0.1], { color: NEGRO });
      t.disco([s * 0.67, 0.6, 0.1], { color: AZUL });
    }
    t.cilindro('acolchado', 0.08, 0.7, [0, 0.6, 0.1], 'x');
  });
  t.cojin([0.95, 0.28, 0.16], [0, 0.48, -0.42]);
  t.caja('metalAmarillo', [0.8, 0.05, 0.45], [0, 0.14, 0.65], [-0.2, 0, 0]);
}

export function arbolDiscos(t) {
  t.perfil('metalNegro', [0, 0, 0], [0, 1.25, 0], 0.08);
  t.perfil('metalNegro', [-0.3, 0.03, 0], [0.3, 0.03, 0], 0.06);
  t.perfil('metalNegro', [0, 0.03, -0.3], [0, 0.03, 0.3], 0.06);
  [NEGRO, VERDE, AZUL, AMARILLO].forEach((color, i) => {
    for (const s of [-1, 1]) {
      const y = i < 2 ? 0.35 : 0.95;
      const z = i % 2 ? 0.24 : -0.24;
      t.tubo('cromo', [0, y, z], [s * 0.3, y, z], 0.02);
      t.disco([s * 0.09, y, z], { color, radio: 0.21 });
      t.disco([s * 0.14, y, z], { color: NEGRO, radio: 0.21 });
    }
  });
}

// Mueble largo de mancuernas, de más ligeras a más pesadas.
export function mancuernero(t, largo) {
  const total = Math.floor(largo / 0.24);
  for (const x of [-largo / 2, 0, largo / 2]) {
    t.perfil('metalNegro', [x, 0, 0.25], [x, 1, -0.15], 0.06);
    t.perfil('metalNegro', [x, 0.03, -0.25], [x, 0.03, 0.3], 0.06);
  }
  for (const [y, z] of [[0.42, 0.12], [0.86, -0.08]]) {
    for (const dz of [-0.1, 0.1]) t.perfil('metalNegro', [-largo / 2, y - dz * 0.35, z + dz], [largo / 2, y - dz * 0.35, z + dz], 0.035);
    for (let i = 0; i < total; i++) {
      const tam = 0.75 + (i / total) * 0.6;
      t.mancuerna([-largo / 2 + 0.12 + i * 0.24, y + 0.06 * tam + 0.02, z], tam, Math.PI / 2);
    }
  }
}
