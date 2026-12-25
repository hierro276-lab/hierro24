// Códigos de sala. Sin letras ni números que se confundan (O y 0, I y 1...).
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const LARGO_CODIGO = 5;

export function crearCodigo(azar = Math.random) {
  return Array.from({ length: LARGO_CODIGO }, () => LETRAS[Math.floor(azar() * LETRAS.length)]).join('');
}

// Quita espacios y guiones y pasa a mayúsculas. Devuelve null si no puede ser un código.
export function leerCodigo(texto) {
  const codigo = String(texto).toUpperCase().replace(/[\s-]/g, '');
  const vale = codigo.length === LARGO_CODIGO && [...codigo].every((letra) => LETRAS.includes(letra));
  return vale ? codigo : null;
}
