# Mar y Tierra: Leyendas Chilenas

Juego de equipos en 3D, cinco contra cinco, con héroes de la historia de Chile y seres de sus mitos. Se juega en el navegador, solo contra bots o en línea hasta con 10 personas. Sin sangre, sin cuentas, sin chat y sin datos personales.

- `juego/`: todo lo que ve quien juega. `datos.js` y `partida.js` son las reglas; `v6/`, el dibujo; `red/`, lo que se usa en línea.
- `servidor/`: entrega el juego y mantiene las salas en Cloudflare (plan gratis). No guarda datos.
- `docs/LEEME.md`: cómo está hecho.

Probar: `npm install`, `npm run local` y abrir la dirección que muestra. `npm run probar` simula diez aparatos en una sala.

Cloudflare actualiza el juego solo cada vez que cambia la rama `main`.

Créditos: animaciones de KayKit (CC0). Esqueleto adaptado de un modelo creado con Meshy, CC BY 4.0. Cuerpos con datos de MakeHuman (CC0).
