// Giro de cabeza del jugador según la posición del ratón. Sin Three.js, para poder probarlo.
const limitar = (n) => Math.min(1, Math.max(-1, n));

// `raton` va de -1 a 1 en cada eje. Devuelve grados: positivo = izquierda y arriba.
export function giroDeseado(raton, { giroMaximo, inclinacion, inclinacionMaxima }) {
  return {
    giro: -limitar(raton.x) * giroMaximo,
    inclinacion: inclinacion - limitar(raton.y) * inclinacionMaxima,
  };
}

// Se acerca al objetivo igual de rápido a 30 que a 144 FPS.
export function acercar(actual, objetivo, suavidad, segundos) {
  return objetivo + (actual - objetivo) * Math.exp(-suavidad * segundos);
}

// Saliendo a pie: gira tanto como se mueva el ratón. `movido`, en píxeles.
export function mirarConRaton({ giro, inclinacion }, movido, sensibilidad, { giroRaton, inclinacionMaxima }) {
  const grados = giroRaton * sensibilidad;
  const alto = inclinacion - movido.y * grados;
  return { giro: giro - movido.x * grados, inclinacion: Math.min(inclinacionMaxima, Math.max(-inclinacionMaxima, alto)) };
}
