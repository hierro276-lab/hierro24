// Servidor de las partidas para dos (función de Vercel). Los dos jugadores se conectan aquí,
// y así da igual en qué wifi o red esté cada uno.
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { Salas } from './_salas.js';

const WEBS = /^https?:\/\/(hierro24\.vercel\.app|localhost(:\d+)?|127\.0\.0\.1(:\d+)?)$/;
const MAX_BYTES = 64 * 1024;

const salas = new Salas();
const servidor = http.createServer((_, respuesta) => respuesta.writeHead(426).end());
const lineas = new WebSocketServer({
  server: servidor,
  maxPayload: MAX_BYTES,
  verifyClient: ({ origin }) => WEBS.test(origin ?? ''),
});

lineas.on('connection', (linea, { url }) => {
  const datos = Object.fromEntries(new URL(url, 'http://sala').searchParams);
  linea.on('error', () => linea.terminate());
  const motivo = salas.entrar(linea, { ...datos, crear: datos.crear === '1' });
  if (motivo) {
    linea.send(JSON.stringify({ servidor: motivo }));
    linea.close();
    return;
  }
  linea.on('message', (texto) => salas.pasar(texto.toString(), datos));
  linea.on('close', () => salas.salir(linea, datos));
});

export default servidor;
