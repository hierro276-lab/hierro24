// Evita calcular el brillo de una luz en los puntos a los que no llega
// o que le dan la espalda. La imagen sale igual, pero cuesta menos.
import * as THREE from 'three';

const LLAMADA = 'RE_Direct( directLight,';
const CONDICION = 'if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0 ) ';

// Hay que llamarla antes de dibujar nada.
export function saltarLucesInutiles() {
  const trozo = THREE.ShaderChunk.lights_fragment_begin;
  if (trozo.includes(CONDICION)) return;
  THREE.ShaderChunk.lights_fragment_begin = trozo.replaceAll(LLAMADA, CONDICION + LLAMADA);
}
