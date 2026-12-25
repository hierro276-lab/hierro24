// Piezas básicas con las que se construyen todos los efectos.
let ruidoComun = null;

function ruido(ctx) {
  if (ruidoComun?.sampleRate === ctx.sampleRate) return ruidoComun;
  ruidoComun = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const datos = ruidoComun.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  return ruidoComun;
}

// Volumen que sube en `ataque` y se apaga al acabar `dura`.
export function sobre(ctx, destino, cuando, volumen, dura, ataque = 0.003) {
  const ganancia = ctx.createGain();
  ganancia.gain.setValueAtTime(0, cuando);
  ganancia.gain.linearRampToValueAtTime(volumen, cuando + ataque);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + dura);
  ganancia.connect(destino);
  return ganancia;
}

// Ruido filtrado: roces, estática, pisadas, aire. `hasta` desliza el tono del filtro.
export function soplo(ctx, destino, cuando, { volumen, dura, hercios, hasta = hercios, q = 0.8, tipo = 'bandpass', ataque }) {
  const filtro = ctx.createBiquadFilter();
  filtro.type = tipo;
  filtro.Q.value = q;
  filtro.frequency.setValueAtTime(hercios, cuando);
  filtro.frequency.exponentialRampToValueAtTime(hasta, cuando + dura);
  filtro.connect(sobre(ctx, destino, cuando, volumen, dura, ataque));
  const fuente = ctx.createBufferSource();
  fuente.buffer = ruido(ctx);
  fuente.loop = true;
  fuente.connect(filtro);
  fuente.start(cuando, Math.random() * 1.5);
  fuente.stop(cuando + dura);
}

// Tono que puede deslizarse: golpes graves, chirridos y zumbidos.
export function tono(ctx, destino, cuando, { volumen, dura, hercios, hasta = hercios, tipo = 'sine', ataque }) {
  const oscilador = ctx.createOscillator();
  oscilador.type = tipo;
  oscilador.frequency.setValueAtTime(hercios, cuando);
  oscilador.frequency.exponentialRampToValueAtTime(hasta, cuando + dura * 0.8);
  oscilador.connect(sobre(ctx, destino, cuando, volumen, dura, ataque));
  oscilador.start(cuando);
  oscilador.stop(cuando + dura);
}

// Choque de hierro: varios tonos que no encajan entre sí.
const PARCIALES_HIERRO = [1, 1.52, 2.27, 2.94, 4.1, 5.63];
export function hierro(ctx, destino, cuando, { volumen, dura, hercios }) {
  PARCIALES_HIERRO.forEach((parcial, i) => {
    tono(ctx, destino, cuando, { volumen: volumen / (i + 1.6), dura: dura / (1 + i * 0.35), hercios: hercios * parcial });
  });
  soplo(ctx, destino, cuando, { volumen: volumen * 0.6, dura: 0.05, hercios: 3200 });
}
