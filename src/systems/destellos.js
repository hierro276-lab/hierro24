// Ahuyentar a El Chipi: si está en una puerta y le parpadeas la luz deprisa, se va.
import { DESTELLOS, NOCHES, ZONAS } from '../config.js';

export const destellosParaEcharlo = ({ noche }) => NOCHES[noche - 1].destellos;

const plazoDestellos = ({ noche }) => NOCHES[noche - 1].plazo ?? DESTELLOS.plazo;

// Mientras escucha pegado a los tablones, le da la luz del ventanal.
const dondeEsta = ({ malo, asedio }) => ZONAS[malo.zona].lado ?? (asedio.fase === 'escucha' ? 'ventana' : null);

// Se llama cada vez que se enciende una luz. Solo cuenta si él está en ese lado.
export function apuntarDestello(estado, lado) {
  const { malo, segundos } = estado;
  if (dondeEsta(estado) !== lado) return;
  if (malo.corre) {
    estado.sucesos.push({ tipo: 'niLuz', lado });
    return;
  }
  malo.destellos = malo.destellos.filter((cuando) => segundos - cuando < plazoDestellos(estado));
  malo.destellos.push(segundos);
  malo.espera = Math.max(malo.espera, DESTELLOS.aturde);
  estado.sucesos.push({ tipo: 'destello', lado });
}

export function estaDeslumbrado(estado) {
  return estado.malo.destellos.length >= destellosParaEcharlo(estado);
}
