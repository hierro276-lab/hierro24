// Formulario de opciones. Cada cambio se aplica y se guarda al momento.
const DESLIZADORES = [
  ['volumen', 'Volumen general', 0, 1],
  ['musica', 'Música', 0, 1],
  ['brillo', 'Brillo', 0.7, 1.6],
  ['sensibilidad', 'Sensibilidad del ratón', 0.2, 3],
];
const CASILLAS = [
  ['reducirDestellos', 'Reducir destellos'],
  ['reducirTemblor', 'Reducir temblor'],
];
const enTanto = (n) => `${Math.round(n * 100)} %`;

export function crearOpciones(opciones, alCambiar) {
  const formulario = document.createElement('form');
  formulario.id = 'opciones';
  formulario.onsubmit = (e) => e.preventDefault();
  formulario.innerHTML = DESLIZADORES.map(([nombre, texto, minimo, maximo]) => `
    <label><span>${texto}</span><input type="range" name="${nombre}" min="${minimo}" max="${maximo}" step="0.05"><output></output></label>`).join('')
    + CASILLAS.map(([nombre, texto]) => `
    <label><span>${texto}</span><input type="checkbox" name="${nombre}"></label>`).join('');

  for (const [nombre] of DESLIZADORES) {
    const campo = formulario.elements[nombre];
    const escribir = () => { campo.nextElementSibling.textContent = enTanto(campo.value); };
    campo.value = opciones[nombre];
    escribir();
    campo.oninput = () => {
      escribir();
      alCambiar(nombre, Number(campo.value));
    };
  }
  for (const [nombre] of CASILLAS) {
    const campo = formulario.elements[nombre];
    campo.checked = opciones[nombre];
    campo.onchange = () => alCambiar(nombre, campo.checked);
  }
  return formulario;
}
