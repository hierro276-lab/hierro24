// Apaga todas las luces que maneja el jugador: los dos pasillos y el foco del ventanal.
export function apagarLuces({ luces }) {
  for (const lado of Object.keys(luces)) luces[lado] = false;
}
