# Tierra y Mar (nombre provisional)
MOBA 5 contra 5 de héroes y mitos chilenos, contra bots, en celular y PC. Primera versión: 23-12-2026.
- `datos.js`: personajes (12, con `pas`, su poder pasivo, y 4 habilidades), hechizos, cartas, mapa (textos y números). `partida.js`: reglas y bots, sin pantalla. `modelos.js`: personajes y mapa 3D hechos por código, en estilo épico (elegido por quien dirige el juego el 23-12-2026). `juego.js`: pantalla y controles. `iconos.js`, `estilo.css`, `index.html`.
- Usa Three.js 0.170 desde jsdelivr. No tiene paso de armado: se abre `index.html` desde un servidor.
- Revisar equilibrio: `node pruebas/simular.js 40` (bots contra bots).
- Fuentes de las historias: Wikipedia (Lautaro, Janequeo, Camahueto, Trentren y Caicai), Memoria Chilena (Manuel Rodríguez), El Mostrador (Janequeo), La Tercera (frase atribuida), calendariochile.com (Alicanto, Pincoya).
- Dos cámaras: detrás del personaje (la normal, como en Smite, pedida por quien dirige el juego) y desde arriba. Se cambia en el menú de pausa.
- Si el celular va lento, el juego baja solo la nitidez, luego las sombras y luego el pasto.
- Segunda etapa (23-12-2026, pedida por quien dirige el juego con Legend of Ace como referencia, sin copiar sus personajes): 12 personajes, poder pasivo, cartas en vez de tienda (tres a elegir al partir y en cada nivel; hasta 3 subidas; sin pagos), 5 contra 5 y retratos con marco. La versión anterior está en `version-2/`.
- Fuentes nuevas: Memoria Chilena (Candelaria Pérez), Wikipedia (Caupolicán, Millalobo, Piuchén), culturagenial.com y ficha de Matucana 100 (La Tirana, Añañuca).
- Tercera etapa (23-12-2026, «más parecido al League of Legends»): cámara desde arriba como normal (la de atrás queda en Pausa), 4 habilidades (niveles 1, 2, 3 y 5), hechizos Salto y Aliento, selva con Anchimallén y Colocolo, arbustos que esconden, neblina de guerra (`mirar` en `partida.js`, `neblina` en `juego.js`), marcador y noticias. Versión anterior en `version-3/`.
- `CLAUDE.md` y `.claude/agents/` guardan cómo se reparte el trabajo entre el líder y los dos ayudantes.

## Ataque, movimiento y personajes realistas (23-12-2026)
- `partida.js`: ataque automático al caminar (`c.auto`), blanco fijo (`fijar`), habilidades en cola. Opción "Ataque automático" en Pausa.
- `cuerpos.js` y `tx/`: cuerpos humanos horneados con `horno/hornear.py` desde datos de MakeHuman (licencia CC0, paquete npm `ara3d-data`). No editar a mano. La malla sale siempre vestida (túnica) y las texturas solo guardan la piel visible. Mantenerlo así: los personajes van siempre vestidos.
- `humanos.js`: arma piel, ropa, cara y pelo sobre los huesos. `v5/modelos.js`: `persona()`, `prendas()`, `TINTE` y `animar()`.
- Alicanto, Camahueto y Piuchén siguen hechos por código.
- `version-4/`: juego antes de los personajes realistas, con el ataque y el movimiento ya mejorados.
- `juego.js` y `modelos.js` viven ahora en `v5/`. En el enlace quedan copias viejas en la raíz, sin uso. Si `publish_files` falla con varios archivos, subirlos de a uno; `partida.js` solo se dejó cambiar con `edit_version`. Comparar sha256 al final.
- 23-12 (22:00): `hornear.py` conserva el volumen al alisar (antes encogía el cuerpo) y `heroico()` ensancha cuerpo, cabeza y manos. Cámara más cerca y campeones más grandes (`ESC`). `manto()` hace las pieles; el sombreado de tejido está en `conBorde`.

## Versión 6 (24-12-2026): figuras pintadas y mejor luz
- Archivos que carga el juego: datos.js, partida.js, iconos.js, estilo.css, v6/liso.js, v6/modelos.js, v6/juego.js, v6/Knight.json, v6/Vecino.json y v6/fig/. La anterior está en version-5/.
- **Figuras pintadas**: `horno/imagen.py` convierte una lámina de quien dirige el juego (frente, lado, espalda, en referencias/) en una malla con la pintura de la lámina. En `FIG` se anotan, por personaje, el eje y el fondo de cada parte y el lugar de las articulaciones. Uso: `python3 imagen.py referencias v6/fig [nombres]`. Luego se suma a `PINTADOS` en liso/heroes.js (o a `SUBDITOS` en liso/ayudantes.js).
- **liso/**: piezas propias; `bash liso/armar.sh <patria-vieja>/web/parts` arma v6/liso.js junto al constructor de Patria Vieja (de quien dirige el juego). No editar v6/liso.js a mano. Animaciones: KayKit (CC0). Esqueleto: `Vecino.json` de Patria Vieja, modelo creado con Meshy (CC BY 4.0): exige crédito, está en Pausa (`#creditos`), no quitarlo.
- Los personajes que aún no tienen figura pintada usan el estilo de Patria Vieja (`HEROES`).
- Súbditos: se dibujan por tandas con las poses guardadas en una textura (liso/ayudantes.js).
- Calidad Baja, Media y Alta en Pausa; Alta agrega el resplandor (postproceso).
- Galería de prueba: pruebas/galeria.html?q=lautaro,alicanto

## 24-12-2026: mapa, poderes, controles y selección
- `v6/mapa.js`: dibuja el mapa de Chile (desierto, bosque, hielos, volcán, laguna, puentes, faroles). Los obstáculos están en `datos.js`, definidos para un cuarto del mapa y reflejados, para que los dos lados sean iguales.
- Rutas: `D.rumbo` y `ir()` en `partida.js` hacen que súbditos, bots y criaturas rodeen las rocas.
- `v6/efectos.js`: efectos de luz de los poderes. El color y el dibujo de cada personaje están en `ESTILO`.
- Transparencia: `verP` en `v6/modelos.js` aclara lo que queda entre la cámara y quien juega.
- Selección: pantalla `#menu` (retratos `#lista`, flechas, ficha `#panel`). El icono del botón de ataque cambia según el alcance.
- Portada: `portada.jpg` (1600×900). Para cambiarla basta reemplazar ese archivo.
- Equilibrio con el mapa nuevo: 160 partidas simuladas, Tierra 82 y Mar 78.

## 24-12-2026 (tarde): ataques, volcán, laguna y selva
- Golpes: `GOLPES` y `FORMA` en `v6/liso.js`. Cada forma tiene tres poses (impulso, golpe, acompañar) que mueven torso, brazos, piernas y arma. Las habilidades usan las que empiezan con `h_`. Los ayudantes usan las mismas poses, guardadas en su textura.
- `IMPACTO` (0,17 s) está en `v6/liso.js` y en `partida.js`: tienen que ser iguales, para que el daño caiga cuando llega el arma.
- Las criaturas sin brazos (Camahueto, Piuchén, Basilisco, Chonchón, Cuero) embisten en `animar`, en `v6/modelos.js`.
- Volcán: pared en anillo (`CRATER`) con tres entradas. Laguna: `LAGUNA`. El Cuero espera hundido y sale al pelear.
- Selva: 8 campamentos por lado más el Carbunclo. Con esto el personaje de selva sube de nivel a la par de las sendas.
- Fallas corregidas: el ataque automático se detenía después de un salto o una carga, y las criaturas no devolvían el golpe.
- Equilibrio: 120 partidas simuladas, Tierra 67 y Mar 53; cada personaje gana entre 41 % y 61 %.

## 24-12-2026 (11:00): colas, y criaturas para jugar
- `v6/colas.js`: serpientes con una fila de huesos (`SERP`: Piuchén, Basilisco, Tren Tren, Kai Kai). `moverSerpiente` las enrolla, las estira al avanzar y da el coletazo. Telas, pelo, plumas y colas cortas: `REGLAS`, un peso por punto que mece la tarjeta de video.
- `v6/liso.js` y `v6/modelos.js` reciben ese archivo como `CO` desde `index.html`. `liso.js` ya se edita a mano: `liso/armar.sh` quedó atrás y no debe usarse.
- Personajes nuevos, los dos de selva: Basilisco chilote (pasivo `quema`) y Cherufe (pasivo `ardiente`). Son 14. El del volcán se llama «Gran Cherufe» y usa el mismo modelo, más grande.
- Huallepén: ocupa el campamento del Basilisco, con la misma mejora. Su modelo es provisorio (`HAZ.huallepen` en `v6/modelos.js`); falta la lámina de quien dirige el juego.
- Fuentes: Wikipedia (Basilisco chilote), abookofcreatures.com (Cherruve), pantheon.org y patagoniamonsters.blogspot.com (Huallepén).
- Equilibrio: 120 partidas simuladas, Tierra 62 y Mar 58; cada personaje gana entre 39 % y 61 %. Después se subió un poco a Candelaria, sin repetir la simulación.

## 24-12-2026 (11:15): menú inicial y equipo
- Portada: personaje elegido, Jugar, Equipo, Cómo se juega y Opciones (la hoja `#pausa` sirve también de Opciones). La imagen sigue siendo `portada.jpg`.
- Equipo en `datos.js`: `EQUIPO` son los tipos de pieza y lo que suman; `PROPIO` son las piezas de cada personaje (arma, protección y amuleto, dos opciones por lugar; la primera es la recomendada). Quien juega guarda su elección por personaje en `G.equipo`. Los bots llevan la recomendada.
- `Partida` recibe `equipo`; `vestir` lo aplica en `recalcular`.
- Simular con piezas al azar: `AZAR=1 node pruebas/simular.js 120`.

## Nuevo selector de personaje (2026-12-24)
- Pedido de quien dirige el juego, con dos capturas de Wild Rift como referencia (solo la estructura; el arte es propio).
- `v6/escenario.js`: escenario nocturno con el disco de luz (mitad fuego, mitad mar), piso y chispas.
- `v6/juego.js`: `elenco`, `puestos`, `fila5` (los cinco del equipo), `repartir`, `acomodar` (lugares y cámara), `avisos5` (Necesitamos / Demasiados), `pasoSelector` (cartas que pasan a 3D y cuenta de 60 s) y `elencoFinal`, que hace que la partida use el mismo equipo que se ve.
- La cuenta se detiene con una ventana abierta; al llegar a 0 parte la partida con quien esté elegido.
- `--pie` en `#menu` es la altura de los controles de abajo; el escenario se acomoda solo.

## En línea, 5 contra 5 (2026-12-24)
- quien dirige el juego eligió «Enlace libre, sin cuenta». Un solo proyecto de Cloudflare entrega el juego y las salas: repositorio completo en `repo/` (falta que quien dirige el juego cree `Cr4nck/mar-y-tierra` en GitHub y lo conecte en Cloudflare; esta sesión no puede crear repositorios).
- `red/sala.js`: las reglas corren solo en la sala; bots en los puestos vacíos y en el de quien se desconecta; cada equipo recibe solo lo que puede ver. `red/cliente.js`: `PartidaRed`, se usa igual que `Partida`. `red/comun.js`: qué datos viajan.
- `v6/juego.js`, sección «En línea»: salas, código, selector compartido y reconexión. `MIO` es el equipo de quien juega. El botón «En línea» aparece solo si responde `/api/hola`, así que en el enlace de Claude no se ve.
- `servidor/index.js` y `wrangler.jsonc` (en `repo/`). Probar: `npm install`, `npx wrangler dev`.
- `node pruebas/enlinea.js [semilla] [demora ms]`: diez aparatos simulados. `node pruebas/listos.js 48`: bots que juegan en equipo contra los de antes (ganaron 35 de 48).
- Bots: `esquivar`, `acudir` y `listeza` en `partida.js`. En línea parten en Difícil; quien dirige la sala lo cambia.
- Sin chat ni nombres: «Jugador 1», «Jugador 2»…
- Buscar partida: `Buscador` (servidor/index.js) manda a todos a la misma sala abierta (`new Sala(semilla, true)`), que espera 45 s, parte sola con bots en lo que falte y se cierra al terminar. Se puede entrar hasta que termina la elección.

## Público
Adolescentes y mayores (quien dirige el juego, 24-12-2026). Tono y aspecto serios; personajes vestidos; sin pedir datos personales.

## Perfil, chispas y personajes por desbloquear
- `G.perfil` (localStorage `tierraymar`): apodo, cara, chispas, partidas, victorias, abiertos, usos. Vive solo en ese aparato y ese enlace. «Llevar mi progreso» hace un código `MT1.…` que se pega en el otro (`aCodigo`/`deCodigo`). El apodo no viaja a las salas.
- `premiar()` se llama en `terminar()`: 60 por jugar, 40 por ganar y 3 por baja o ayuda (hasta 30). Salirse antes no da nada.
- Un personaje con `precio` en `datos.js` lleva candado (`cerrado(k)`); los 14 primeros no lo llevan. Los bots sí los usan. En línea, `Sala.libre` no los asigna y el cliente no deja elegirlos.
- Para sumar uno: `CAMPEONES`, `PROPIO`, `ESTILO` (efectos.js), modelo, y si hace falta retrato `E`, escala y `TAM5` (juego.js).

## Figuras realistas (24-12-2026)
- Lámina `referencias/lautaro-real.jpg`, medidas en `horno/figuras_r.py`. `python3 imagen.py referencias v6/fig lautaror` y después `python3 mapas.py v6/fig lautaror` (relieve `_n`, brillo `_r` y contraste; correrlo una sola vez por cada horneado).
- `lado`: los costados de brazos, piernas y cabeza toman la pintura de la vista de lado y se funden con el frente (atributos `uvB` y `mezB`).
- En `v6/liso.js`: `REALES` dice qué personaje usa una figura realista y `matReal` es su material (luz real en vez de tono de dibujo). Quitar a `lautaro` de `REALES` vuelve al anterior; `fig/lautaro.*` se conserva. El poncho flamea con su regla en `REGLAS` (colas.js).
- `mueve`, `by` e `ini`/`tra` en las partes: correr una pieza, evitar la tela de encima y desde dónde se funde el costado.
- quien dirige el juego aprobó pasar a todos. Hechos: Lautaro, Caupolicán, Janequeo, Rodríguez, Candelaria y Huillac (`REALES`). Láminas `referencias/*-real.jpg`.
- Los 8 míticos: Pincoya, Añañuca, Millalobo, Alicanto y Cherufe con `figuras_r.py`; Camahueto, Piuchén y Basilisco con `horno/criaturas_r.py` (sirve `cuatro()` para animales en cuatro patas). Las serpientes conservan el rollo y el cuello de `SERP` en colas.js.
- Orden de horneado: `imagen.py` o `criaturas_r.py`, después `mapas.py` (una vez) y al final `reduce.py v6/fig 1080 <figura>` (baja peso y memoria para el celular).
- `TONO_R` oscurece las láminas claras para que el sol del mapa no las lave.
- En `PINTADOS`, `arma` agranda el arma. La geometría del arma lleva el atributo `tela` en cero: si falta, el arma se despega de la mano al atacar.
- Con pelo que cae al lado de la cara, la cabeza va sin `lado` (`lado=None`): si no, aparece otra cara de perfil en la mejilla.

## Mapa realista
- `v6/natural.js`: carga `v6/tex/` (capas.jpg y altura.jpg: 9 capas de 512; hojas.webp: cuadro 4x4 de hojas con transparencia), y trae los materiales, las piedras partidas y la clase `Follaje`.
- Las texturas son propias, hechas por código: `horno/texturas.py <carpeta>` y `horno/hojas.py <carpeta>`.
- En `mapa.js`, `o.k('piedra' | 'muro' | 'adobe' | 'corteza' | 'tablas' | 'tabla' | 'lava' | 'liso')` elige el material de las piezas que siguen; volver siempre a `'liso'`. Las hojas van en `F` (Follaje).
- El suelo toma el color del dibujo de `suelo()` y el shader elige pasto, tierra, arena o nieve según ese color: el verde tiene que ser el canal más alto en el pasto, y el azul en el agua.
- En calidad Baja se usa una sola capa por punto, sin relieve ni musgo.

### Selva y súbditos realistas (2026-12-24)
- Súbditos (`rocar`, `copihuer`, `cangrejor`, `caballitor`) en `figuras_r.py`; pintura reducida a 640 de alto porque salen muchos a la vez.
- Tren Tren, Kai Kai (sin brazos) y las criaturas de la selva en `criaturas_r.py`. En los tubos que van de atrás hacia adelante el lado del lomo es `-1`; con `1` la pintura sale al revés. Los cuadrúpedos usan `redondo=1` (anillos rectos y pecho cerrado).
- En `cargarCriatura`, si el cuerpo tiene regla de movimiento (`tela`), las demás partes llevan `tela` en cero; si no, las patas se separan.
- El Colocolo ahora es un gato colocolo. `guirivilo` ocupa un campamento por lado cerca del río y ataca con un coletazo (`v6/modelos.js`).

### Memoria gráfica en celulares (2026-12-24)
- Una persona vio la pantalla negra a mitad de partida. Al medir, el juego llegaba a unos 340 MB de texturas; causa más probable: el celular apagaba la imagen (no se pudo reproducir en un aparato real).
- `lamina()` en `v6/liso.js` achica las láminas al 62 % en pantallas táctiles; `soltarLaminas()` libera las que no se usan (después de los retratos, al empezar y al volver al menú). El suelo usa 1536 en vez de 2560. Quedó en unos 115 MB. Toda figura nueva debe cargarse con `lamina()`.
- `vigilar`, `recuperar` y `lienzoNuevo` en `v6/juego.js`: si se pierde la imagen, aviso, calidad Baja y se arma de nuevo; si no vuelve en 1,5 s, se dibuja en un lienzo nuevo.

## Figuras que no se ven en el celular
- Todos los puntos de una figura deben traer los mismos datos (`p`, `t`, `t1`, `mz`…). Si a alguno le falta uno, el computador igual la dibuja y muchos celulares no: así desaparecieron Janequeo y el guardián de roca (escudo y maza sin `t1` ni `mz`).
- `imagen.py` ahora se detiene si no calzan. Después de hacer cualquier figura: `node pruebas/figuras.js`.
- Los súbditos llevan un paso más al final, `horno/calma.py`, que quita el grano fino de la pintura para que de lejos no se vean como manchas.
- El relieve del suelo se mide leyendo la altura al lado (`pendiente` en `natural.js`), no con `dFdx`, que deja cuadritos en pantallas de celular.

## Alicanto
- No vuela: `ave:1` en `PINTADOS` (liso.js) lo hace correr pisando (`pisarAve`), con las alas plegadas (`plegar`), que solo abre al atacar.
- `dorar` le da plumas de metal y ojos encendidos. `OJOS_A` dice dónde están los ojos en la lámina: si cambia la lámina, hay que medirlos otra vez.
- El resplandor crece con el oro que come (`suma`, en `juego.js`).

## Destello con Effekseer
- Solo el «Destello» del Alicanto usa Effekseer (`v6/oro.js` y `efk/`). El motor (1,6 MB) se baja solo si hay un Alicanto en la partida.
- Volver al efecto anterior: `activo: false` en `v6/oro.js`. Si el motor no carga, el juego usa el efecto anterior por su cuenta.
- Licencia MIT: conservar `efk/LICENCIA-EFFEKSEER.txt` y la línea de los créditos en Pausa.
- Los efectos son propios. Fuentes y cómo se arman: carpeta `prueba-effekseer/` del proyecto. `ctx.update(0)` avanza un cuadro: no llamarlo en pausa.
- Fluidez en un celular real: sin confirmar.
