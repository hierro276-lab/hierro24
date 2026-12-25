// Apaga o enciende el gimnasio. Solo queda la luz que entra de la calle y del patio.
const LUMINOSOS = ['led', 'luzEspejo', 'focoEncendido', 'nevera', 'pilotoRojo', 'pilotoVerde', 'haloLed', 'haloCalido', 'haloRojo', 'marcoLuz'];
const REFLEJO_A_OSCURAS = 0.12;

export function crearApagon({ escena, materiales, luces, pantallas }) {
  const focos = [luces.foco, luces.central, luces.espejos, luces.recepcion, ...luces.led];
  const fuerzas = focos.map((luz) => luz.intensity);
  const reflejos = escena.environmentIntensity;
  const colorEspejo = materiales.espejo.color.clone();
  let apagado = false;

  return (apagar) => {
    if (apagar === apagado) return;
    apagado = apagar;
    // Se cambia la fuerza y no `visible`: así no hay que recompilar y no da tirones.
    focos.forEach((luz, i) => { luz.intensity = apagar ? 0 : fuerzas[i]; });
    for (const nombre of LUMINOSOS) materiales[nombre].visible = !apagar;
    for (const pantalla of pantallas) pantalla.visible = !apagar;
    escena.environmentIntensity = apagar ? reflejos * REFLEJO_A_OSCURAS : reflejos;
    materiales.espejo.color.copy(colorEspejo).multiplyScalar(apagar ? REFLEJO_A_OSCURAS : 1);
  };
}
