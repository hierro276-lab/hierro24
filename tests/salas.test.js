import { beforeEach, describe, expect, it } from 'vitest';
import { Salas } from '../api/_salas.js';

const nuevaLinea = () => ({ recibido: [], send(texto) { this.recibido.push(JSON.parse(texto)); } });
const ANFITRION = { codigo: 'ABCDE', papel: 'anfitrion', llave: 'a' };
const INVITADO = { codigo: 'ABCDE', papel: 'invitado', llave: 'b' };

describe('salas del servidor', () => {
  let salas, a, b, hora;
  beforeEach(() => {
    hora = 0;
    salas = new Salas(() => hora);
    [a, b] = [nuevaLinea(), nuevaLinea()];
    salas.entrar(a, { ...ANFITRION, crear: true });
  });

  it('junta a los dos y pasa los mensajes al otro', () => {
    expect(salas.entrar(b, INVITADO)).toBe(null);
    salas.pasar('{"que":"hola"}', ANFITRION);
    expect(b.recibido).toEqual([{ servidor: 'dentro' }, { servidor: 'juntos' }, { que: 'hola' }]);
    expect(a.recibido).toEqual([{ servidor: 'dentro' }, { servidor: 'juntos' }]);
  });

  it('explica por qué no se puede entrar', () => {
    expect(salas.entrar(b, { ...INVITADO, codigo: 'ZZZZZ' })).toBe('no-existe');
    expect(salas.entrar(b, { ...INVITADO, codigo: '../..' })).toBe('no-vale');
    expect(salas.entrar(b, { ...ANFITRION, llave: 'otra', crear: true })).toBe('ocupada');
    salas.entrar(b, INVITADO);
    expect(salas.entrar(nuevaLinea(), { ...INVITADO, llave: 'c' })).toBe('llena');
  });

  it('deja cambiar de línea sin salir de la sala', () => {
    salas.entrar(b, INVITADO);
    const nueva = nuevaLinea();
    expect(salas.entrar(nueva, ANFITRION)).toBe(null);
    salas.salir(a, ANFITRION);
    salas.pasar('{"que":"hola"}', INVITADO);
    expect(nueva.recibido.at(-1)).toEqual({ que: 'hola' });
  });

  it('no deja entrar si el anfitrión se ha ido y borra la sala vacía', () => {
    salas.salir(a, ANFITRION);
    expect(salas.entrar(b, INVITADO)).toBe('no-existe');
    hora = 61_000;
    salas.limpiar();
    expect(salas.salas.size).toBe(0);
  });
});
