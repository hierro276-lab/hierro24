// Dibuja en dos pasadas. La primera solo apunta qué está delante (muy barata);
// así la segunda no calcula la luz de lo que luego quedaría tapado.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { Revelado } from './revelado.js';
import { FiltroCamara } from '../ui/filtroCamara.js';

export const CAPA_SOLIDOS = 2;
const ALTO_MONITOR = 540; // las cámaras de seguridad tienen menos resolución

export class Dibujo {
  constructor(render, escena, dosPasadas = true) {
    this.dosPasadas = dosPasadas;
    this.render = render;
    this.escena = escena;
    // Un pelín más lejos, para que la segunda pasada nunca falle por redondeo.
    this.soloProfundidad = new THREE.MeshBasicMaterial({
      colorWrite: false, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    });
    render.info.autoReset = false;
    this.imagen = new THREE.WebGLRenderTarget(960, ALTO_MONITOR, { type: THREE.HalfFloatType, samples: 2 });
    this.filtro = new THREE.ShaderMaterial({ ...FiltroCamara, uniforms: THREE.UniformsUtils.clone(FiltroCamara.uniforms), depthTest: false });
    this.revelado = new Revelado(render);
    this.pantalla = new FullScreenQuad(this.filtro);
    this.interferencia = 0;
    this.fuerzaInterferencia = 1; // baja con la opción de reducir destellos
    this.negro = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    this.negro.needsUpdate = true;
  }

  ajustar(aspecto) {
    this.imagen.setSize(Math.round(ALTO_MONITOR * aspecto), ALTO_MONITOR);
    this.revelado.ajustar();
  }

  // Lo que ve el jugador, con sus filtros. Sin tarjeta gráfica se los salta.
  pintarJugador(camara, segundos, aberracion) {
    if (this.dosPasadas) this.revelado.revelar(() => this.pintar(camara), segundos, aberracion);
    else this.pintar(camara);
  }

  pintar(camara) {
    const { render, escena } = this;
    render.info.reset();
    if (!this.dosPasadas) {
      render.render(escena, camara);
      return;
    }
    const capas = camara.layers.mask;
    camara.layers.set(CAPA_SOLIDOS);
    escena.overrideMaterial = this.soloProfundidad;
    render.autoClearDepth = true;
    render.render(escena, camara);

    camara.layers.mask = capas;
    escena.overrideMaterial = null;
    render.autoClearDepth = false; // conserva la profundidad de la primera pasada
    render.render(escena, camara);
    render.autoClearDepth = true;
  }

  interferir(fuerza = 1) {
    this.interferencia = Math.max(this.interferencia, fuerza);
  }

  // Imagen de cámara de seguridad. Si está cortada solo se ve ruido.
  pintarMonitor(camara, segundos, cortada) {
    const { render, imagen, filtro } = this;
    if (!cortada) {
      render.setRenderTarget(imagen);
      this.pintar(camara);
      render.setRenderTarget(null);
    }
    this.interferencia = cortada ? 1 : this.interferencia * Math.exp(-5 * segundos);
    filtro.uniforms.tDiffuse.value = cortada ? this.negro : imagen.texture;
    filtro.uniforms.tiempo.value = (filtro.uniforms.tiempo.value + segundos) % 100;
    filtro.uniforms.interferencia.value = this.interferencia * this.fuerzaInterferencia;
    this.pantalla.render(render);
  }
}
