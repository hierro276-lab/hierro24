// Aplica los filtros de imagen a lo que ve el jugador.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FiltroBrillo, FiltroDesenfoque, FiltroOjos } from '../ui/filtroOjos.js';
import { IMAGEN } from '../config.js';

const REDUCCION = 4; // el resplandor es borroso: basta con un cuarto de tamaño

const crearFiltro = (filtro) => new FullScreenQuad(new THREE.ShaderMaterial({
  ...filtro, uniforms: THREE.UniformsUtils.clone(filtro.uniforms), depthTest: false, depthWrite: false,
}));
const crearImagen = (opciones = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...opciones });

export class Revelado {
  constructor(render) {
    this.render = render;
    this.imagen = crearImagen({ samples: 4, depthBuffer: true });
    this.borrosas = [crearImagen(), crearImagen()];
    this.brillo = crearFiltro(FiltroBrillo);
    this.desenfoque = crearFiltro(FiltroDesenfoque);
    this.ojos = crearFiltro(FiltroOjos);
    this.brillo.material.uniforms.umbral.value = IMAGEN.umbralBrillo;
    const { brillo, vineta, grano } = this.ojos.material.uniforms;
    brillo.value = IMAGEN.brilloSuave;
    vineta.value = IMAGEN.vineta;
    grano.value = IMAGEN.grano;
  }

  ajustar() {
    const { x, y } = this.render.getDrawingBufferSize(new THREE.Vector2());
    this.imagen.setSize(x, y);
    const [ancho, alto] = [Math.ceil(x / REDUCCION), Math.ceil(y / REDUCCION)];
    for (const borrosa of this.borrosas) borrosa.setSize(ancho, alto);
    this.pasos = [new THREE.Vector2(1 / ancho, 0), new THREE.Vector2(0, 1 / alto)];
  }

  pasar(filtro, entrada, salida) {
    filtro.material.uniforms.imagen.value = entrada.texture;
    this.render.setRenderTarget(salida);
    filtro.render(this.render);
  }

  // `pintar` dibuja la escena en la imagen que se le deja preparada.
  revelar(pintar, segundos, aberracion) {
    const [a, b] = this.borrosas;
    this.render.setRenderTarget(this.imagen);
    pintar();
    this.pasar(this.brillo, this.imagen, a);
    for (const ancho of [1, 2.4]) {
      this.desenfoque.material.uniforms.paso.value = this.pasos[0].clone().multiplyScalar(ancho);
      this.pasar(this.desenfoque, a, b);
      this.desenfoque.material.uniforms.paso.value = this.pasos[1].clone().multiplyScalar(ancho);
      this.pasar(this.desenfoque, b, a);
    }
    const { uniforms } = this.ojos.material;
    uniforms.resplandor.value = a.texture;
    uniforms.aberracion.value = aberracion;
    uniforms.tiempo.value = (uniforms.tiempo.value + segundos) % 10;
    this.pasar(this.ojos, this.imagen, null);
  }
}
