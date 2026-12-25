# Juego de terror en un gimnasio

Juego 3D de navegador, de supervivencia con cámaras. El jugador vigila un gimnasio de noche desde la recepción. Son 3 noches, de 00:00 a 06:00.

Lee antes de programar:
- `docs/DISENO.md`: reglas, noches, números y ambiente.
- `docs/MAPA.md`: plano con coordenadas, cámaras y rutas del malo.
- `referencias/Material_gimnasio_juego.pdf`: fotos del local. Mira las páginas como imagen, no solo el texto.

## Tecnología
- Vite + Three.js + JavaScript con módulos. Sin TypeScript ni React.
- Interfaz en HTML y CSS por encima del canvas.
- Sonido con Web Audio. Guardado de la noche alcanzada en `localStorage`.
- Tiene que poder publicarse en Vercel como web estática.

## Estructura
```
src/main.js          arranque y bucle
src/config.js        TODOS los números ajustables
src/state.js         estado de la partida
src/world/           gimnasio, máquinas, luces, recepción
src/systems/         cámaras, puertas, batería, reloj, IA, sustos, salida andando
src/monster/         carga del malo y poses
src/audio/           sonidos
src/ui/              menús, HUD, monitor de cámaras
src/red/             salas con código y conexión entre dos ordenadores
api/                 servidor de las salas (función de Vercel con WebSocket)
```

## Lo que ya está hecho
- `public/models/malo.glb` y `src/monster/Malo.js`: el malo con sus animaciones.
- `src/ui/filtroCamara.js`: efecto de cámara de seguridad para `ShaderPass`.
- `visor.html` y `src/visor.js`: página para probar el modelo. Consérvala, pero no la enlaces desde el juego.
- `package.json`: Vite, Three.js y Vitest.

## Normas
- Trabaja solo en la fase que te pida. Al acabar, para y dime qué probar.
- La lógica (reloj, batería, IA) va separada de Three.js y con tests en Vitest.
- Ejecuta los tests y `npm run build` antes de decir que algo funciona.
- Si puedes abrir un navegador, haz capturas y revisa que se ve bien. Si no, dímelo.
- Modo `?debug=1` (solo con `npm run dev`; en la web publicada no funciona): tecla para saltar de hora, elegir noche, mover al malo y ver FPS y batería. También una cámara libre.
- Objetivo: 60 FPS en un portátil normal. Usa `InstancedMesh` para discos y mancuernas, y como mucho 3 luces con sombras.
- El código lo mantiene un alumno de 2º de DAW: nombres claros, funciones cortas y comentarios en español solo donde ayuden.
- Textos del juego en español.

## Límites de contenido
- El gimnasio del juego se llama **HIERRO 24**. No uses el nombre, logo, frases, camisetas ni pegatinas del local real.
- Las fotos del PDF son solo referencia, nunca texturas.
- No uses nombres, personajes, sonidos ni imágenes de Five Nights at Freddy's.
- El malo es un personaje de ficción. Usa el modelo tal cual: no le pongas la cara, el nombre ni los tatuajes de una persona real.
