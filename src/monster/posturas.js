// Ayudas para encadenar posturas quietas, como quien posa para una foto.
import * as THREE from 'three';

const mezclarExtremidad = (a, b, t) => ({
  objetivo: a.objetivo.clone().lerp(b.objetivo, t),
  polo: a.polo.clone().lerp(b.polo, t),
  palma: a.palma && b.palma ? a.palma.clone().lerp(b.palma, t) : undefined,
});
const mezclarLados = (a, b, t) => ({ I: mezclarExtremidad(a.I, b.I, t), D: mezclarExtremidad(a.D, b.D, t) });

export function mezclarPosturas(a, b, t) {
  return {
    cadera: a.cadera.clone().lerp(b.cadera, t),
    tronco: a.tronco.clone().slerp(b.tronco, t),
    cabeza: a.cabeza.clone().slerp(b.cabeza, t),
    brazos: mezclarLados(a.brazos, b.brazos, t),
    piernas: mezclarLados(a.piernas, b.piernas, t),
  };
}

// pasos: [{ postura, quieto, cambio }], en segundos. `t` va de 0 a 1.
export function recorrerPosturas(pasos, t) {
  let segundos = t * duracionPosturas(pasos);
  for (const [i, { postura, quieto, cambio }] of pasos.entries()) {
    if (segundos < quieto) return postura;
    segundos -= quieto;
    if (segundos < cambio) {
      return mezclarPosturas(postura, pasos[(i + 1) % pasos.length].postura, THREE.MathUtils.smoothstep(segundos / cambio, 0, 1));
    }
    segundos -= cambio;
  }
  return pasos[0].postura;
}

// claves: [{ t, postura, cambio }]. En el segundo `t` empieza a ponerse así, y tarda `cambio`.
export function posturaEn(claves, s) {
  const i = Math.max(0, claves.findLastIndex(({ t }) => s >= t));
  const { t, postura, cambio } = claves[i];
  const hecho = THREE.MathUtils.smoothstep(s, t, t + cambio);
  if (!i || hecho === 1) return postura;
  return mezclarPosturas(posturaEn(claves.slice(0, i), t), postura, hecho);
}

export function duracionPosturas(pasos) {
  return pasos.reduce((total, { quieto, cambio }) => total + quieto + cambio, 0);
}

// Fuerza del flash (de 0 a 1) en el segundo `s`: sube de golpe y se apaga enseguida.
const SEGUNDOS_FLASH = 0.22;
export function fuerzaFlash(fotos, s) {
  const pasado = Math.min(...fotos.map((foto) => (s >= foto ? s - foto : Infinity)));
  return pasado < SEGUNDOS_FLASH ? (1 - pasado / SEGUNDOS_FLASH) ** 2 : 0;
}
