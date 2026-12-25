# Origen de los sonidos

| Archivo | Origen | Licencia |
|---|---|---|
| `rugido.wav` | «Giant monster roar» (1972), de mixkit.co. Recortado a 3 s | Mixkit Sound Effects Free License. Revisar antes de publicar |
| `grito.wav` | «Monsters scream» (1958), de mixkit.co. Recortado a 4 s | Mixkit Sound Effects Free License. Revisar antes de publicar |
| `voz/encargado-*.wav` y `voz/dialogos/*.wav` | Frases de `src/textos.js` y `src/guion.js`, en andaluz ceceante, creadas con IA (Qwen3-TTS 1.7B, licencia Apache 2.0). El acento sale de muestras de hablantes andaluces anónimos de Mozilla Common Voice 17 | Common Voice es CC0 (dominio público). No hay que intentar averiguar quiénes son los hablantes |

La música, el silbato y la cajita de música los crea el propio juego por código.

Cada personaje parte de una persona distinta. De cada frase se grabaron 12 tomas y se eligió midiendo los fonemas: que cecee (/θ/, nunca /s/), que se entienda y que tenga melodía.

## Cambiar la voz del encargado
Graba cada frase de `MENSAJE_ENCARGADO` y guárdala con el mismo nombre (`encargado-01.wav`, `encargado-02.wav`...). El efecto de teléfono lo pone el juego.
