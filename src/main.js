// Arranque: prepara la tarjeta gráfica, carga todo y pone en marcha el bucle.
import * as THREE from 'three';
import { LUZ } from './config.js';
import { Juego } from './Juego.js';
import { Malo } from './monster/Malo.js';
import { crearMateriales } from './world/materiales.js';
import { crearGimnasio } from './world/gimnasio.js';
import { saltarLucesInutiles } from './world/ahorroLuces.js';
import { esGraficaLenta } from './systems/rendimiento.js';

const aviso = document.querySelector('#aviso');
// Las teclas de prueba solo existen con "npm run dev": en la web publicada no se pueden activar.
const conDebug = import.meta.env.DEV && new URLSearchParams(location.search).get('debug') === '1';

function crearRender(lienzo) {
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' });
  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.toneMappingExposure = LUZ.exposicion;
  render.shadowMap.enabled = true;
  render.shadowMap.type = THREE.PCFShadowMap;
  // Las sombras solo se recalculan cuando el malo cambia (ver Presencia.js).
  render.shadowMap.autoUpdate = false;
  render.shadowMap.needsUpdate = true;
  return render;
}

function nombreGrafica(render) {
  const gl = render.getContext();
  const extension = gl.getExtension('WEBGL_debug_renderer_info');
  return extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : 'desconocida';
}

function avisarGraficaLenta() {
  aviso.className = 'abajo';
  aviso.textContent = 'El navegador no está usando la tarjeta gráfica y el juego irá lento. Activa la aceleración por hardware en sus ajustes y reinícialo.';
}

async function iniciar() {
  saltarLucesInutiles();
  const malo = await Malo.cargar();
  const render = crearRender(document.querySelector('#juego'));
  const gimnasio = crearGimnasio(render, crearMateriales());
  const grafica = nombreGrafica(render);
  const graficaLenta = esGraficaLenta(grafica);
  const juego = new Juego({ render, gimnasio, malo, grafica, graficaLenta, conDebug });

  let antes = performance.now();
  render.setAnimationLoop((ahora) => {
    juego.avanzar((ahora - antes) / 1000);
    antes = ahora;
  });
  if (graficaLenta) avisarGraficaLenta();
  else aviso.remove();
  if (conDebug) window.juego = juego;
}

iniciar().catch((error) => {
  console.error(error);
  aviso.textContent = `No se ha podido cargar el juego: ${error.message}`;
});
