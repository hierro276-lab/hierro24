import * as THREE from 'three';
import { COLORES, LUZ } from '../config.js';
import * as tx from './texturas.js';

const estandar = (opciones) => new THREE.MeshStandardMaterial(opciones);

function metalPintado(color, semilla, metalness = 0.35) {
  return estandar({ ...tx.texturaMetal(color, semilla), metalness });
}

// Evita que una lámpara reflejada en el cristal se vea como un punto quemado.
function sinDeslumbrar(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.1));');
  };
  return material;
}

function resplandor(color, opacidad, map) {
  return new THREE.MeshBasicMaterial({
    color, map, opacity: opacidad, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
}

function luminoso(color, fuerza = 1, map = null) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(fuerza), map });
}

export function crearMateriales() {
  const halo = tx.texturaHalo();
  return {
    // Superficies del local
    ladrillo: estandar({ ...tx.texturaLadrillo(COLORES.ladrillo) }),
    goma: estandar({ ...tx.texturaGoma('#24262d') }),
    hormigon: estandar({ ...tx.texturaHormigon('#8d8a88') }),
    paredAmarilla: estandar({ ...tx.texturaPintura(COLORES.amarillo, 31) }),
    paredAzul: estandar({ ...tx.texturaPintura(COLORES.azulOscuro, 41) }),
    paredGris: estandar({ ...tx.texturaPintura('#4c4e58', 51) }),
    paredOscura: estandar({ ...tx.texturaPintura('#2b2c33', 61) }),
    puertaBlanca: estandar({ ...tx.texturaPintura('#c9c7c2', 71) }),
    madera: estandar({ color: '#4a3524', roughness: 0.6 }),

    // Máquinas
    metalAmarillo: metalPintado(COLORES.amarillo, 101),
    metalBlanco: metalPintado('#b9bcc4', 111),
    metalGris: metalPintado('#6d7079', 121, 0.5),
    metalNegro: metalPintado('#25262b', 131),
    cromo: estandar({ color: '#c8ccd6', metalness: 1, roughness: 0.22 }),
    acolchado: estandar({ color: '#17181c', roughness: 0.48 }),
    acolchadoRojo: estandar({ color: '#5b1420', roughness: 0.5 }),
    plastico: estandar({ color: '#0e0f13', roughness: 0.38 }),
    papel: estandar({ color: '#cfc7b0', roughness: 0.95 }),
    disco: estandar({ color: '#ffffff', roughness: 0.55, metalness: 0.2 }),
    mancuerna: estandar({ vertexColors: true, roughness: 0.42, metalness: 0.45 }),

    // Cristales y espejos. El reflejo del espejo se añade al terminar la escena.
    cristal: sinDeslumbrar(estandar({ color: '#8fa4c8', transparent: true, opacity: 0.09, roughness: 0.08, metalness: 0.4, depthWrite: false })),
    espejo: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.75, 1.85) }),

    // Cosas que brillan
    led: luminoso(COLORES.led, LUZ.tiras),
    luzEspejo: luminoso(COLORES.calida, 1.5),
    focoEncendido: luminoso(COLORES.calida, 4),
    ventana: luminoso('#ffffff', 0.75, tx.texturaVentana()),
    calle: Object.assign(luminoso('#ffffff', 1.4, tx.texturaCalle()), { fog: false }),
    farola: luminoso('#ffb35c', 3),
    nevera: luminoso('#8fc7e8', 0.55),
    pilotoRojo: luminoso('#ff2a1c', 1.6),
    pilotoVerde: luminoso('#2ee57a', 1.1),

    // Resplandores fingidos (mucho más baratos que una luz real)
    haloLed: resplandor(COLORES.led, LUZ.halo, halo),
    haloCalido: resplandor(COLORES.calida, 0.35, halo),
    haloRojo: resplandor('#ff2a1c', 0.35, halo),
    haloVerde: resplandor('#2ee57a', 0.2, halo),
    marcoLuz: resplandor(COLORES.calida, 0.95, tx.texturaMarcoLuz()),

    // Carteles: cada uno crea su propia textura
    rotulo(lineas, opciones = {}) {
      const { brillo, ...texto } = opciones;
      const map = tx.texturaTexto(lineas, texto);
      if (brillo) return luminoso('#ffffff', brillo, map);
      return estandar({ map, transparent: !texto.fondo, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    },
  };
}
