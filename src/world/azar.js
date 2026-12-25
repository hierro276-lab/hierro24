// Azar con semilla: el gimnasio sale igual en cada partida.
export function crearAzar(semilla) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ruido suave que se repite cada `celdas`, para que la textura no tenga costuras.
export function crearRuido(semilla, celdas) {
  const azar = crearAzar(semilla);
  const tabla = Float32Array.from({ length: celdas * celdas }, azar);
  const suave = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * celdas;
    const y = v * celdas;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = suave(x - x0);
    const fy = suave(y - y0);
    const valor = (i, j) => tabla[((j % celdas + celdas) % celdas) * celdas + ((i % celdas + celdas) % celdas)];
    const arriba = valor(x0, y0) * (1 - fx) + valor(x0 + 1, y0) * fx;
    const abajo = valor(x0, y0 + 1) * (1 - fx) + valor(x0 + 1, y0 + 1) * fx;
    return arriba * (1 - fy) + abajo * fy;
  };
}
