# Prompts para Claude Code

Para ver al malo antes de empezar: `npm install`, `npm run dev` y abre http://localhost:5173/visor.html

Pega uno, prueba el resultado y pasa al siguiente cuando funcione. Haz un commit después de cada fase.

## Fase 1: gimnasio
```
Lee CLAUDE.md, docs/DISENO.md, docs/MAPA.md y las páginas del PDF de referencias como imágenes. Después haz solo la fase 1: aprovecha el package.json y los archivos que ya hay, y construye el gimnasio completo según el mapa, con sus máquinas, materiales y luces de noche. Añade la recepción con la vista del jugador y el modo ?debug=1 con cámara libre. Antes de programar, enséñame un plan corto y dime si ves alguna contradicción en los documentos.
```

## Fase 2: mecánicas
```
Haz la fase 2: las 6 cámaras con su monitor, las dos puertas, las luces de pasillo, la batería y el reloj de 00:00 a 06:00. Sigue los números de docs/DISENO.md y ponlos en config.js. Añade tests del reloj y la batería. Todavía sin malo.
```

## Fase 3: el malo
```
Haz la fase 3: El Chipi, con sus rutas, esperas en las puertas, ataque y pantalla de derrota. Usa public/models/malo.glb con src/monster/Malo.js, sin cambiar el modelo, y elige una animación para cada zona. Usa src/ui/filtroCamara.js en el monitor de cámaras. Añade tests de la IA: que solo use rutas permitidas, que no se mueva mientras lo miro y que una puerta cerrada lo eche. En debug, muestra dónde está.
```

## Fase 4: noches y menús
```
Haz la fase 4: las 3 noches con sus novedades, menú principal, continuar, pausa, opciones, pantalla de 06:00, notas entre noches y final. Simula muchas partidas con un jugador sencillo y dime si alguna noche es imposible o demasiado fácil antes de cambiar números.
```

## Fase 5: miedo
```
Haz la fase 5: sonido completo con Web Audio, con el terror psicológico descrito en docs/DISENO.md, posprocesado, interferencias, sucesos sin peligro y el susto final. Los pasos tienen que oírse por el lado correcto. Mantén 60 FPS y respeta las opciones de reducir destellos y temblor.
```

## Fase 6: repaso y publicación
```
Haz la fase 6: juega las 3 noches de principio a fin, busca fallos y corrígelos. Revisa rendimiento y tamaño de los archivos, y prepáralo para Vercel. No lo publiques: dime los pasos.
```

## Si algo falla
```
Pasa esto: [qué ves]. Esperaba esto: [qué debería pasar]. Ocurre cuando: [pasos]. Busca la causa antes de tocar nada y arregla solo eso.
```
