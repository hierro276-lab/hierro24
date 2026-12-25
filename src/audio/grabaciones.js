// Carga de archivos de public/audio.
// Hay que subir este número al cambiar una grabación; si no, el navegador puede seguir usando la vieja.
const VERSION = 2;

export async function cargarAudio(ctx, nombre) {
  try {
    const respuesta = await fetch(`${import.meta.env.BASE_URL}audio/${nombre}?v=${VERSION}`);
    if (!respuesta.ok) throw new Error(`error ${respuesta.status}`);
    return await ctx.decodeAudioData(await respuesta.arrayBuffer());
  } catch (error) {
    console.warn(`No se ha podido cargar ${nombre}: ${error.message}`);
    return null; // sin ese sonido el juego sigue funcionando
  }
}

export function reproducir(ctx, buffer, destino) {
  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  fuente.connect(destino);
  fuente.start();
  return fuente;
}
