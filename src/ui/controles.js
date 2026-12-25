// Teclado del juego. `activo()` dice si ahora se aceptan teclas.
const PUERTAS = { KeyA: 'izquierda', KeyD: 'derecha' };
const LUCES = { KeyQ: 'izquierda', KeyE: 'derecha', KeyR: 'ventana' };

export function conectarTeclado(acciones, activo) {
  const apagarLuces = () => Object.values(LUCES).forEach((lado) => acciones.luz(lado, false));

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !activo()) return;
    if (e.code === 'Space') e.preventDefault(); // que no pulse el último botón usado
    if (e.repeat) return;
    if (e.code === 'Space') acciones.monitor();
    if (PUERTAS[e.code]) acciones.puerta(PUERTAS[e.code]);
    if (LUCES[e.code]) acciones.luz(LUCES[e.code], true);
    const numero = /^(?:Digit|Numpad)([1-6])$/.exec(e.code)?.[1];
    if (numero) acciones.camara(Number(numero));
  });
  addEventListener('keyup', (e) => {
    if (LUCES[e.code]) acciones.luz(LUCES[e.code], false);
  });
  // Si se cambia de ventana con la tecla pulsada, la luz no se queda encendida.
  addEventListener('blur', apagarLuces);
}
