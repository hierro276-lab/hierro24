// Una conexión con el servidor de salas.
import { RED } from '../config.js';

// Termina bien cuando el servidor nos sienta en la sala. Si no puede, falla con el motivo.
export function abrirLinea({ codigo, papel, llave, crear }, alRecibir) {
  return new Promise((bien, mal) => {
    const datos = new URLSearchParams({ codigo, papel, llave, crear: crear ? '1' : '0' });
    const ws = new WebSocket(`${RED.servidor}?${datos}`);
    const fallar = (motivo) => {
      clearTimeout(limite);
      ws.close();
      mal(new Error(motivo));
    };
    const limite = setTimeout(() => fallar('sin-conexion'), RED.segundosEntrar * 1000);
    ws.onclose = () => fallar('sin-conexion');
    ws.onmessage = ({ data }) => {
      const { servidor } = JSON.parse(data);
      if (servidor !== 'dentro') return fallar(servidor);
      clearTimeout(limite);
      ws.onclose = null;
      ws.onmessage = (mensaje) => alRecibir(JSON.parse(mensaje.data));
      bien(ws);
    };
  });
}
