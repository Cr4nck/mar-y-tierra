/* Datos del juego: personajes, cartas y mapa. Aquí se cambian textos y números. */
(function (raiz) {
/* Habilidad: dmg = [base, por nivel, cuánto suma la fuerza]. nivel = desde qué nivel se puede usar.
   tipo: proyectil (línea), area (círculo en el suelo), giro (alrededor), carga (embestida), apoyo (aliados), sigilo.
   pas: poder pasivo, siempre activo. k dice cuál regla usa en partida.js. */
/* puesto: índice de PUESTOS. dano: 'fisico' (lo frena la defensa, armadura) o 'magico' (lo frena la defensa mágica, resis). */
const PUESTOS = [{ n: 'Superior', ic: 'puesto0' }, { n: 'Selva', ic: 'puesto1' }, { n: 'Central', ic: 'puesto2' }, { n: 'Inferior', ic: 'puesto3' }, { n: 'Apoyo', ic: 'puesto4' }];
const CAMPEONES = {
  lautaro: { pas: { n: 'Estratega', ic: 'cuatro', tx: 'Cada tercer ataque golpea más fuerte.', k: 'tercero', v: [28, 7, 0.35] },
    nombre: 'Lautaro', origen: 'Héroe', puesto: 0, rol: 'Luchador', dano: 'fisico', resis: 28, color: '#c8452f', vida: 745, vidaNv: 97, fuerza: 64, fuerzaNv: 5.3, armadura: 30, vel: 7, alcance: 2.6, cadencia: 0.95,
    fuente: 'Historia',
    historia: 'Líder militar mapuche del siglo XVI. De niño fue capturado y sirvió como paje de Pedro de Valdivia, donde aprendió a montar y cómo peleaban los españoles. Volvió con su pueblo y venció en Tucapel en 1553.',
    hab: [
      { n: 'Lanza certera', ic: 'lanza', tx: 'Lanza en línea que daña y frena al rival.', cd: 6, nivel: 1, tipo: 'proyectil', alc: 10, r: 0.8, vel: 24, dmg: [70, 16, 0.7], lento: [1.5, 0.35] },
      { n: 'Tropa fresca', ic: 'tropa', tx: 'Tú y tus aliados cercanos corren más y recuperan vida.', cd: 13, nivel: 2, tipo: 'apoyo', r: 7, cura: [60, 14, 0.3], rapido: [2.5, 0.35] },
      { n: 'Al frente', ic: 'carga', tx: 'Avanza de golpe y daña a los que cruza.', cd: 12, nivel: 3, tipo: 'carga', alc: 6, r: 1.6, vel: 25, dmg: [55, 14, 0.5] },
      { n: 'Cuatro divisiones', ic: 'cuatro', tx: 'Cuatro ataques seguidos en una zona. Recuerda cómo ordenó a su gente en Marihueñu, en 1554.', cd: 42, nivel: 5, tipo: 'area', alc: 9, r: 4.2, demora: 0.5, golpes: 4, cada: 0.45, dmg: [62, 14, 0.42], lento: [0.7, 0.4] } ] },
  janequeo: { pas: { n: 'No retrocede', ic: 'escudo', tx: 'Con menos de la mitad de la vida, recibe menos daño.', k: 'firme', v: 0.18 },
    nombre: 'Janequeo', origen: 'Héroe', puesto: 4, rol: 'Tanque protectora', dano: 'fisico', resis: 36, color: '#7a4bc2', vida: 850, vidaNv: 114, fuerza: 62, fuerzaNv: 5.2, armadura: 41, vel: 6.8, alcance: 2.6, cadencia: 0.85,
    fuente: 'Historia y crónicas',
    historia: 'Lonko del siglo XVI. Cuando los españoles mataron a su esposo Huepotaén, ella tomó el mando y reunió guerreros. Las crónicas la recuerdan por atacar el fuerte de Puchunqui en 1587.',
    hab: [
      { n: 'Giro de lanza', ic: 'giro', tx: 'Golpea a todos los rivales a tu alrededor.', cd: 6, nivel: 1, tipo: 'giro', r: 4.3, dmg: [78, 18, 0.75], lento: [1.2, 0.3] },
      { n: 'Resguardo', ic: 'escudo', tx: 'Escudo para ti y tus aliados cercanos, que además corren más.', cd: 13, nivel: 2, tipo: 'apoyo', r: 7, escudo: [120, 31, 0.6, 3.5], rapido: [1.8, 0.2] },
      { n: 'Lanza de la lonko', ic: 'lanza', tx: 'Lanza que atraviesa y frena a los rivales.', cd: 10, nivel: 3, tipo: 'proyectil', alc: 9, r: 0.8, vel: 23, pasa: true, dmg: [55, 14, 0.5], lento: [1.6, 0.4] },
      { n: 'Avance de la lonko', ic: 'carga', tx: 'Embiste y aturde a quienes estén en el camino.', cd: 34, nivel: 5, tipo: 'carga', alc: 10, r: 2.2, vel: 24, dmg: [155, 38, 1], aturde: 1.5 } ] },
  rodriguez: { pas: { n: 'Por los pasos secretos', ic: 'bota', tx: 'Corre más cuando no está peleando.', k: 'ligero', v: 0.14 },
    nombre: 'Manuel Rodríguez', corto: 'M. Rodríguez', origen: 'Héroe', puesto: 1, rol: 'Asesino', dano: 'fisico', resis: 24, color: '#2f62c4', vida: 690, vidaNv: 89, fuerza: 71, fuerzaNv: 6.5, armadura: 25, vel: 7.4, alcance: 2.6, cadencia: 1.1,
    fuente: 'Historia',
    historia: 'Guerrillero de la Independencia. Llevaba mensajes secretos para San Martín y se cuenta que se disfrazaba de fraile o de huaso para que no lo reconocieran. En 1818 organizó los Húsares de la Muerte.',
    hab: [
      { n: 'Sablazo al galope', ic: 'sable', tx: 'Avanza de golpe y daña a los rivales que cruza.', cd: 7, nivel: 1, tipo: 'carga', alc: 6.5, r: 1.6, vel: 26, dmg: [75, 17, 0.75] },
      { n: 'Disfraz', ic: 'disfraz', tx: 'Los rivales no te ven por un momento, corres más y tu próximo ataque pega más fuerte.', cd: 15, nivel: 2, tipo: 'sigilo', dura: 2.6, rapido: [2.6, 0.4], extra: [55, 14, 0.5] },
      { n: 'Finta', ic: 'giro', tx: 'Gira con el sable y frena a quienes estén cerca.', cd: 9, nivel: 3, tipo: 'giro', r: 3.4, dmg: [55, 14, 0.5], lento: [1.3, 0.35] },
      { n: '¡Aún tenemos patria!', ic: 'bandera', tx: 'Arenga que daña alrededor y da más fuerza a tu equipo. La frase se le atribuye desde el siglo XIX.', cd: 42, nivel: 5, tipo: 'giro', r: 5.5, dmg: [140, 32, 0.9], apoyo: { r: 9, furia: [5, 0.25] } } ] },
  alicanto: { pas: { n: 'Come oro', ic: 'pepita', tx: 'Come oro cada vez que cae cerca un ayudante rival o una criatura: gana fuerza y su plumaje brilla más.', k: 'acumula', q: 'fuerza', v: 0.7, max: 28 },
    nombre: 'Alicanto', origen: 'Mito del norte', puesto: 3, rol: 'Tirador', dano: 'fisico', resis: 22, color: '#e0a21b', vida: 550, vidaNv: 69, fuerza: 61, fuerzaNv: 5.4, armadura: 21, vel: 6.9, alcance: 8.2, cadencia: 0.98,
    fuente: 'Leyenda minera del desierto de Atacama',
    historia: 'Ave del desierto de Atacama que come metales preciosos: con oro su plumaje brilla dorado, y con plata, plateado. Cuando come mucho, el peso no la deja volar y anda corriendo entre los cerros. De noche, a quien llega con respeto lo guía hacia una veta; al codicioso lo encandila, apaga su brillo y lo deja perdido entre las quebradas.',
    hab: [
      { n: 'Pluma de oro', ic: 'pluma', tx: 'Pluma brillante que atraviesa a los rivales en línea.', cd: 5.5, nivel: 1, tipo: 'proyectil', alc: 12, r: 0.9, vel: 22, pasa: true, dmg: [66, 15, 0.7] },
      { n: 'Destello', ic: 'destello', tx: 'Encandila con su brillo, como a los codiciosos de la leyenda, y aturde a los rivales de una zona.', cd: 14, nivel: 2, tipo: 'area', alc: 9, r: 2.8, demora: 0.6, dmg: [55, 14, 0.5], aturde: 1.1 },
      { n: 'Aleteo', ic: 'ala', tx: 'Bate las alas: daña cerca y sale corriendo más rápido.', cd: 13, nivel: 3, tipo: 'giro', r: 3.8, dmg: [50, 13, 0.45], lento: [1.2, 0.4], apoyo: { r: 0, rapido: [2, 0.35] } },
      { n: 'Lluvia de oro', ic: 'lluvia', tx: 'Llueven pepitas de oro sobre una zona grande.', cd: 40, nivel: 5, tipo: 'area', alc: 12, r: 5, demora: 0.7, golpes: 5, cada: 0.35, dmg: [52, 12, 0.36] } ] },
  pincoya: { pas: { n: 'Mar generoso', ic: 'ola', tx: 'Los aliados cercanos recuperan vida de a poco.', k: 'aura', v: [2.4, 0.65, 0], r: 7 },
    nombre: 'La Pincoya', origen: 'Mito de Chiloé', puesto: 4, rol: 'Sanadora', dano: 'magico', resis: 26, color: '#14a3a0', vida: 580, vidaNv: 74, fuerza: 52, fuerzaNv: 4.8, armadura: 22, vel: 6.9, alcance: 7.5, cadencia: 0.85,
    fuente: 'Leyenda chilota',
    historia: 'Espíritu del mar de Chiloé. Si baila mirando al océano habrá muchos peces y mariscos; si mira a la costa, escasearán. Por eso se dice que no hay que pescar más de la cuenta.',
    hab: [
      { n: 'Ola', ic: 'ola', tx: 'Una ola que atraviesa y frena a los rivales.', cd: 6, nivel: 1, tipo: 'proyectil', alc: 10, r: 1.5, vel: 16, pasa: true, dmg: [52, 12, 0.52], lento: [1.3, 0.3] },
      { n: 'Baile de la abundancia', ic: 'pez', tx: 'Cura a tus aliados cercanos y a ti.', cd: 12, nivel: 2, tipo: 'apoyo', r: 7.5, cura: [84, 20, 0.52] },
      { n: 'Remolino', ic: 'marea', tx: 'Un remolino de agua que aturde en una zona.', cd: 14, nivel: 3, tipo: 'area', alc: 8.5, r: 2.5, demora: 0.6, dmg: [40, 10, 0.36], aturde: 0.8 },
      { n: 'Marea alta', ic: 'marea', tx: 'El mar sube: daña y frena a los rivales, y cura a los tuyos.', cd: 42, nivel: 5, tipo: 'area', alc: 10, r: 5.5, demora: 0.6, golpes: 4, cada: 0.5, dmg: [40, 9, 0.29], lento: [0.9, 0.4], curaZona: [28, 7, 0.18] } ] },
  camahueto: { pas: { n: 'Nunca deja de crecer', ic: 'cuerno', tx: 'Gana vida máxima cada vez que cae un ayudante rival cerca.', k: 'acumula', q: 'vida', v: 6, max: 240 },
    nombre: 'Camahueto', origen: 'Mito de Chiloé', puesto: 0, rol: 'Tanque iniciador', dano: 'magico', resis: 36, color: '#5f8a3a', vida: 890, vidaNv: 117, fuerza: 60, fuerzaNv: 4.5, armadura: 42, vel: 6.9, alcance: 2.8, cadencia: 0.82,
    fuente: 'Leyenda chilota',
    historia: 'Animal parecido a un toro, con un solo cuerno en la frente. Crece en los ríos y, cuando es grande, corre hacia el mar arrasando lo que encuentra. Solo una machi puede guiarlo, con un lazo de alga.',
    hab: [
      { n: 'Pisotón', ic: 'pison', tx: 'Remece la tierra: daña y frena a tu alrededor.', cd: 6, nivel: 1, tipo: 'giro', r: 4.2, dmg: [66, 14, 0.65], lento: [1.5, 0.35] },
      { n: 'Fuerza del río', ic: 'gota', tx: 'Recuperas vida y te cubre un escudo de agua.', cd: 14, nivel: 2, tipo: 'apoyo', r: 0, cura: [70, 18, 0.4], escudo: [80, 20, 0.4, 3.5] },
      { n: 'Cornada', ic: 'carga', tx: 'Embestida corta que aturde un instante.', cd: 12, nivel: 3, tipo: 'carga', alc: 5, r: 1.7, vel: 24, dmg: [55, 13, 0.5], aturde: 0.5 },
      { n: 'Camino al mar', ic: 'cuerno', tx: 'Corre en línea recta y aturde a todos los que topa.', cd: 38, nivel: 5, tipo: 'carga', alc: 14, r: 2.4, vel: 22, dmg: [135, 32, 0.85], aturde: 1.2 } ] },
  caupolican: { nombre: 'Caupolicán', origen: 'Héroe', puesto: 0, rol: 'Tanque', dano: 'fisico', resis: 32, color: '#b5762e', vida: 915, vidaNv: 123, fuerza: 63, fuerzaNv: 4.9, armadura: 38, vel: 6.7, alcance: 2.9, cadencia: 0.78,
    pas: { n: 'Dos días con el tronco', ic: 'tronco', tx: 'Cada cierto tiempo se cubre solo con un escudo.', k: 'escudo', v: [68, 18, 0.22], cada: 12 },
    fuente: 'Historia, crónicas y La Araucana',
    historia: 'Toqui mapuche del siglo XVI. Las crónicas cuentan que, para ser elegido, sostuvo un pesado tronco sobre los hombros durante dos días y una noche. Dirigió a su pueblo en la batalla de Millarapue, en 1557.',
    hab: [
      { n: 'Troncazo', ic: 'tronco', tx: 'Gira con el tronco y frena a quienes estén cerca.', cd: 7, nivel: 1, tipo: 'giro', r: 4.2, dmg: [68, 15, 0.65], lento: [1.4, 0.35] },
      { n: 'Voz del toqui', ic: 'tropa', tx: 'Escudo y más fuerza para ti y tus aliados cercanos.', cd: 16, nivel: 2, tipo: 'apoyo', r: 7, escudo: [60, 15, 0.3, 3.5], furia: [3.5, 0.12] },
      { n: 'Paso firme', ic: 'carga', tx: 'Avanza con el tronco por delante y frena a los rivales.', cd: 12, nivel: 3, tipo: 'carga', alc: 6, r: 1.8, vel: 22, dmg: [55, 13, 0.5], lento: [1.4, 0.4] },
      { n: 'Peso del tronco', ic: 'pison', tx: 'Deja caer el tronco: daña y aturde en una zona.', cd: 40, nivel: 5, tipo: 'area', alc: 8, r: 4.4, demora: 0.65, dmg: [150, 36, 0.95], aturde: 1.3 } ] },
  candelaria: { nombre: 'Sargento Candelaria', corto: 'Candelaria', origen: 'Héroe', puesto: 3, rol: 'Tiradora', dano: 'fisico', resis: 22, color: '#3f6fb5', vida: 635, vidaNv: 79, fuerza: 70, fuerzaNv: 6, armadura: 22, vel: 6.9, alcance: 8, cadencia: 0.95,
    pas: { n: 'Cantinera', ic: 'gota', tx: 'Al usar una habilidad, cura al aliado cercano que está peor.', k: 'cantinera', v: [24, 6, 0.12], r: 8 },
    fuente: 'Memoria Chilena',
    historia: 'Candelaria Pérez nació en La Chimba, Santiago, hacia 1810. Fue cantinera y soldado del batallón Carampangue. Por su valor en Pan de Azúcar la nombraron sargento, y también estuvo en Yungay, en 1839.',
    hab: [
      { n: 'Tiro certero', ic: 'fusil', tx: 'Disparo largo y rápido que daña al primero que toca.', cd: 6, nivel: 1, tipo: 'proyectil', alc: 13, r: 0.7, vel: 32, dmg: [80, 18, 0.8] },
      { n: 'Cantimplora', ic: 'gota', tx: 'Agua para el equipo: cura y hace correr más.', cd: 14, nivel: 2, tipo: 'apoyo', r: 7, cura: [55, 13, 0.3], rapido: [2.2, 0.25] },
      { n: 'Barril rodante', ic: 'tronco', tx: 'Un barril que revienta y frena a los rivales.', cd: 12, nivel: 3, tipo: 'area', alc: 9, r: 2.9, demora: 0.5, dmg: [55, 14, 0.5], lento: [1.6, 0.45] },
      { n: 'Descarga del Carampangue', ic: 'lluvia', tx: 'El batallón dispara varias veces sobre una zona.', cd: 42, nivel: 5, tipo: 'area', alc: 12, r: 4.4, demora: 0.6, golpes: 4, cada: 0.4, dmg: [60, 14, 0.42] } ] },
  huillac: { nombre: 'Ñusta Huillac', corto: 'Huillac', origen: 'Leyenda del norte', puesto: 2, rol: 'Maga de ráfaga', dano: 'magico', resis: 24, color: '#e2622b', vida: 585, vidaNv: 71, fuerza: 60, fuerzaNv: 5.2, armadura: 21, vel: 6.9, alcance: 7.8, cadencia: 0.88,
    pas: { n: 'Señora del Tamarugal', ic: 'sol', tx: 'Sus ataques frenan un poco al rival.', k: 'frena', v: [0.9, 0.18] },
    fuente: 'Leyenda de La Tirana',
    historia: 'Princesa inca de la leyenda. Se refugió con sus guerreros en la pampa del Tamarugal y resistió a los conquistadores, que la llamaron la Tirana. De su historia viene el nombre del pueblo de La Tirana, famoso por su fiesta de julio.',
    hab: [
      { n: 'Rayo de sol', ic: 'sol', tx: 'Luz que atraviesa a los rivales en línea.', cd: 6, nivel: 1, tipo: 'proyectil', alc: 11.5, r: 0.9, vel: 24, pasa: true, dmg: [72, 16, 0.68] },
      { n: 'Raíces de tamarugo', ic: 'raiz', tx: 'Las raíces brotan del suelo, dañan y frenan mucho.', cd: 12, nivel: 2, tipo: 'area', alc: 9.5, r: 3, demora: 0.5, dmg: [62, 15, 0.5], lento: [2, 0.55] },
      { n: 'Guardia de la ñusta', ic: 'escudo', tx: 'Escudo para ti y tus aliados cercanos.', cd: 16, nivel: 3, tipo: 'apoyo', r: 6, escudo: [65, 16, 0.35, 3], rapido: [1.5, 0.2] },
      { n: 'Sol del desierto', ic: 'destello', tx: 'Cae un sol enorme sobre una zona.', cd: 42, nivel: 5, tipo: 'area', alc: 12, r: 5, demora: 0.9, dmg: [180, 43, 1.2] } ] },
  millalobo: { nombre: 'Millalobo', origen: 'Mito de Chiloé', puesto: 1, rol: 'Luchador', dano: 'magico', resis: 32, color: '#c99a2e', vida: 710, vidaNv: 92, fuerza: 58, fuerzaNv: 4.6, armadura: 32, vel: 6.9, alcance: 2.7, cadencia: 0.92,
    pas: { n: 'Señor de las aguas', ic: 'marea', tx: 'Dentro del río corre más y recupera vida.', k: 'rio', v: 0.16, cura: 0.01 },
    fuente: 'Leyenda chilota',
    historia: 'Uno de los seres más poderosos del mar de Chiloé: mitad persona y mitad lobo marino, de pelaje dorado. Manda en el mar después de Caicai, es padre de la Pincoya y se dice que creó el Caleuche.',
    hab: [
      { n: 'Tridente de sal', ic: 'tridente', tx: 'Lanza agua en línea, que atraviesa y frena.', cd: 6.5, nivel: 1, tipo: 'proyectil', alc: 9, r: 1.2, vel: 20, pasa: true, dmg: [68, 16, 0.68], lento: [1.3, 0.3] },
      { n: 'Bramido', ic: 'bramido', tx: 'Un bramido que aturde a los rivales cercanos.', cd: 14, nivel: 2, tipo: 'giro', r: 4, dmg: [50, 12, 0.45], aturde: 0.9 },
      { n: 'Piel de sal', ic: 'gota', tx: 'Recuperas vida y te cubre un escudo.', cd: 15, nivel: 3, tipo: 'apoyo', r: 0, cura: [45, 12, 0.25], escudo: [55, 14, 0.3, 3] },
      { n: 'Mar bravo', ic: 'ola', tx: 'Avanza sobre una ola y aturde a los que topa.', cd: 40, nivel: 5, tipo: 'carga', alc: 12, r: 2.3, vel: 23, dmg: [140, 33, 0.95], aturde: 1 } ] },
  ananuca: { nombre: 'Añañuca', origen: 'Leyenda del norte', puesto: 2, rol: 'Maga de control', dano: 'magico', resis: 24, color: '#d62f4b', vida: 550, vidaNv: 68, fuerza: 54, fuerzaNv: 4.8, armadura: 22, vel: 6.9, alcance: 7.6, cadencia: 0.86,
    pas: { n: 'Vuelve a florecer', ic: 'flor', tx: 'Cuando le queda poca vida, florece y se recupera.', k: 'florece', v: 0.3, cada: 45 },
    fuente: 'Leyenda de Monte Patria',
    historia: 'Joven de Monte Patria. Su amor partió a buscar una veta de oro y nunca volvió, y ella murió de pena. Después de una lluvia, el lugar donde descansaba se llenó de flores rojas: las añañucas.',
    hab: [
      { n: 'Pétalos al viento', ic: 'petalo', tx: 'Pétalos que atraviesan a los rivales en línea.', cd: 5.5, nivel: 1, tipo: 'proyectil', alc: 11, r: 1, vel: 20, pasa: true, dmg: [78, 18, 0.74] },
      { n: 'Jardín', ic: 'flor', tx: 'Brotan flores que dañan y frenan a quien las pisa.', cd: 11, nivel: 2, tipo: 'area', alc: 9, r: 3.6, demora: 0.35, golpes: 4, cada: 0.5, dmg: [24, 6, 0.19], lento: [0.8, 0.4] },
      { n: 'Enredadera', ic: 'raiz', tx: 'Una enredadera que atrapa al primer rival que toca.', cd: 13, nivel: 3, tipo: 'proyectil', alc: 10, r: 0.8, vel: 21, dmg: [52, 13, 0.45], aturde: 1 },
      { n: 'Desierto florido', ic: 'destello', tx: 'Florece todo de golpe: daña y atrapa a los rivales de una zona grande.', cd: 44, nivel: 5, tipo: 'area', alc: 10, r: 4.8, demora: 0.7, dmg: [145, 36, 0.95], aturde: 1.1 } ] },
  piuchen: { nombre: 'Piuchén', origen: 'Mito mapuche y chilote', puesto: 1, rol: 'Asesino que roba vida', dano: 'magico', resis: 26, color: '#7b3fa8', vida: 670, vidaNv: 86, fuerza: 67, fuerzaNv: 5.9, armadura: 24, vel: 7.3, alcance: 2.7, cadencia: 1.08,
    pas: { n: 'Hambre antigua', ic: 'colmillo', tx: 'Recupera vida con cada ataque.', k: 'roba', v: 0.19 },
    fuente: 'Relatos mapuche y chilotes',
    historia: 'Serpiente con alas que vive muchísimos años y puede cambiar de forma. Su silbido y su mirada dejan quieto a quien se cruza con ella. Solo una machi sabe cómo vencerla.',
    hab: [
      { n: 'Vuelo rasante', ic: 'ala', tx: 'Vuela en línea y daña a los que cruza.', cd: 7.5, nivel: 1, tipo: 'carga', alc: 7, r: 1.6, vel: 27, dmg: [74, 17, 0.72] },
      { n: 'Silbido', ic: 'bramido', tx: 'Un silbido que deja quietos a los rivales de una zona.', cd: 14, nivel: 2, tipo: 'area', alc: 8, r: 2.6, demora: 0.5, dmg: [52, 13, 0.45], aturde: 1 },
      { n: 'Cambio de forma', ic: 'disfraz', tx: 'Los rivales dejan de verte, corres más y tu próximo ataque pega más fuerte.', cd: 16, nivel: 3, tipo: 'sigilo', dura: 2, rapido: [2, 0.3], extra: [45, 12, 0.4] },
      { n: 'Remolino de alas', ic: 'giro', tx: 'Gran golpe alrededor, y corre más por un momento.', cd: 38, nivel: 5, tipo: 'giro', r: 5, dmg: [160, 37, 1.05], apoyo: { r: 0, rapido: [3, 0.35] } } ] },
  basilisco: { nombre: 'Basilisco chilote', corto: 'Basilisco', origen: 'Mito de Chiloé', puesto: 1, rol: 'Asesino de fuego', dano: 'magico', resis: 25, color: '#d8432a', vida: 660, vidaNv: 85, fuerza: 64, fuerzaNv: 5.6, armadura: 25, vel: 7.2, alcance: 2.7, cadencia: 1.02,
    pas: { n: 'Aliento que seca', ic: 'fuego', tx: 'Sus ataques dejan quemando al rival por un momento.', k: 'quema', v: 1 },
    fuente: 'Leyenda chilota',
    historia: 'Culebra con cresta de gallo que nace de un huevo empollado por un gallo. Hace su cueva debajo de las casas y, de noche, va secando de a poco a quienes duermen arriba.',
    hab: [
      { n: 'Escupo ardiente', ic: 'gota', tx: 'Escupe en línea: daña y frena al primero que toca.', cd: 6.5, nivel: 1, tipo: 'proyectil', alc: 9, r: 0.9, vel: 22, dmg: [74, 17, 0.7], lento: [1.4, 0.3] },
      { n: 'Reptar', ic: 'marea', tx: 'Se desliza hacia adelante y daña a los que cruza.', cd: 10, nivel: 2, tipo: 'carga', alc: 6, r: 1.5, vel: 25, dmg: [55, 13, 0.5] },
      { n: 'Mirada fija', ic: 'destello', tx: 'Deja quietos a los rivales de una zona pequeña.', cd: 14, nivel: 3, tipo: 'area', alc: 7.5, r: 2.5, demora: 0.5, dmg: [50, 12, 0.4], aturde: 1 },
      { n: 'Canto del gallo', ic: 'bramido', tx: 'Un canto tremendo que daña mucho a su alrededor.', cd: 38, nivel: 5, tipo: 'giro', r: 5, dmg: [165, 38, 1.05], lento: [1.5, 0.35] } ] },
  cherufe: { nombre: 'Cherufe', origen: 'Mito mapuche', puesto: 1, rol: 'Tanque de lava', dano: 'magico', resis: 33, color: '#e2571c', vida: 800, vidaNv: 106, fuerza: 58, fuerzaNv: 4.6, armadura: 37, vel: 6.8, alcance: 2.8, cadencia: 0.84,
    pas: { n: 'Piel de lava', ic: 'fuego', tx: 'Quien lo golpea de cerca se quema.', k: 'ardiente', v: 4 },
    fuente: 'Relatos mapuche',
    historia: 'Ser de fuego que vive dentro de los volcanes. Dicen que escupe lava, que la tierra tiembla cuando se mueve y que las estrellas fugaces son cherufes que cruzan el cielo.',
    hab: [
      { n: 'Puño de lava', ic: 'pison', tx: 'Golpea el suelo: daña y frena a los que tiene cerca.', cd: 7.5, nivel: 1, tipo: 'giro', r: 3.6, dmg: [66, 16, 0.65], lento: [1.3, 0.3] },
      { n: 'Coraza de basalto', ic: 'escudo', tx: 'La roca se endurece y te da un escudo.', cd: 14, nivel: 2, tipo: 'apoyo', r: 0, escudo: [80, 19, 0.35, 3.5], rapido: [1.5, 0.2] },
      { n: 'Roca ardiente', ic: 'fuego', tx: 'Lanza una roca encendida que aturde al primero que toca.', cd: 12, nivel: 3, tipo: 'proyectil', alc: 9.5, r: 1, vel: 20, dmg: [60, 15, 0.5], aturde: 0.8 },
      { n: 'Erupción', ic: 'lluvia', tx: 'El suelo revienta varias veces en una zona grande.', cd: 42, nivel: 5, tipo: 'area', alc: 9, r: 4.6, demora: 0.6, golpes: 4, cada: 0.45, dmg: [52, 12, 0.34], lento: [0.7, 0.3] } ] },
  /* precio: chispas que cuesta desbloquearlo. Quien no lo lleva está libre desde el principio. */
  anchimallen: { nombre: 'Anchimallén', origen: 'Mito mapuche', puesto: 2, rol: 'Mago de fuego', precio: 300, dano: 'magico', resis: 24, color: '#ff9a2e', vida: 590, vidaNv: 73, fuerza: 60, fuerzaNv: 5.2, armadura: 22, vel: 7, alcance: 7.6, cadencia: 0.88,
    pas: { n: 'Fuego que persigue', ic: 'fuego', tx: 'Sus ataques dejan quemando al rival por un momento.', k: 'quema', v: 1 },
    fuente: 'Relatos mapuche',
    historia: 'Ser pequeño que se transforma en una bola de fuego y cruza volando los campos de noche. Dicen que sirve a un kalku, un brujo, y que su luz encandila y extravía a los viajeros.',
    hab: [
      { n: 'Bola de fuego', ic: 'fuego', tx: 'Una bola de fuego que atraviesa a los rivales en línea.', cd: 6, nivel: 1, tipo: 'proyectil', alc: 11, r: 0.95, vel: 23, pasa: true, dmg: [74, 17, 0.7] },
      { n: 'Luz que extravía', ic: 'destello', tx: 'Un resplandor encandila y aturde a los rivales de una zona.', cd: 14, nivel: 2, tipo: 'area', alc: 9, r: 2.7, demora: 0.55, dmg: [52, 13, 0.45], aturde: 1 },
      { n: 'Vuelo encendido', ic: 'carga', tx: 'Se vuelve una bola de luz, avanza y quema a los que cruza.', cd: 13, nivel: 3, tipo: 'carga', alc: 6.5, r: 1.5, vel: 27, dmg: [54, 13, 0.45] },
      { n: 'Noche en llamas', ic: 'lluvia', tx: 'Caen llamaradas varias veces sobre una zona grande.', cd: 42, nivel: 5, tipo: 'area', alc: 12, r: 4.8, demora: 0.7, golpes: 4, cada: 0.4, dmg: [60, 14, 0.38], lento: [0.7, 0.3] } ] },
  chonchon: { nombre: 'Chonchón', origen: 'Mito mapuche', puesto: 3, rol: 'Tirador nocturno', precio: 600, dano: 'magico', resis: 23, color: '#8a63d8', vida: 560, vidaNv: 70, fuerza: 62, fuerzaNv: 5.4, armadura: 21, vel: 6.9, alcance: 8, cadencia: 0.97,
    pas: { n: 'Vuelo nocturno', ic: 'ala', tx: 'Fuera de pelea, vuela más rápido.', k: 'ligero', v: 0.14 },
    fuente: 'Relatos mapuche y campesinos',
    historia: 'Cabeza de brujo que se desprende del cuerpo y sale a volar de noche, usando sus enormes orejas como alas. Casi nadie lo ve, pero su grito, «tué-tué», se escucha como anuncio de desgracia.',
    hab: [
      { n: 'Flecha invisible', ic: 'distancia', tx: 'Un maleficio que atraviesa a los rivales en línea.', cd: 5.5, nivel: 1, tipo: 'proyectil', alc: 12, r: 0.9, vel: 25, pasa: true, dmg: [66, 15, 0.68] },
      { n: 'Tué-tué', ic: 'bramido', tx: 'Su grito daña y frena mucho a los rivales de una zona.', cd: 12, nivel: 2, tipo: 'area', alc: 9, r: 3, demora: 0.5, dmg: [56, 14, 0.48], lento: [1.8, 0.45] },
      { n: 'Perderse en la noche', ic: 'disfraz', tx: 'Los rivales dejan de verte, vuelas más rápido y tu próximo ataque pega más fuerte.', cd: 17, nivel: 3, tipo: 'sigilo', dura: 1.8, rapido: [2, 0.3], extra: [40, 11, 0.38] },
      { n: 'Bandada de brujos', ic: 'lluvia', tx: 'Una bandada cae en picada varias veces sobre una zona grande.', cd: 40, nivel: 5, tipo: 'area', alc: 12, r: 5, demora: 0.7, golpes: 5, cada: 0.35, dmg: [50, 12, 0.35] } ] }
};
/* Hechizos: los mismos para todos, con espera larga */
const HECHIZOS = [ { n: 'Salto', ic: 'salto', cd: 70, tx: 'Apareces un poco más allá, al instante.', alc: 5.5 }, { n: 'Aliento', ic: 'corazon', cd: 80, tx: 'Recuperas vida y corres más.', cura: [110, 28] },
  { n: 'Trueno', ic: 'rayo', cd: 38, tx: 'Un rayo que golpea muy fuerte a una criatura de la selva y te devuelve vida. Lo lleva quien juega en la selva.', alc: 7, dmg: [320, 70], cura: [50, 14] } ];
/* qué hechizos lleva cada puesto */
const HECHIZOS_DE = p => p === 1 ? [0, 2] : [0, 1];
/* Cartas: al partir y en cada nivel se ofrecen tres y se elige una. Repetir una carta la sube (hasta 3). v = valor en cada subida. */
const CARTAS = [
  { id: 'cobre', n: 'Cobre del norte', ic: 'pepita', c: '#c8702f', tx: 'Más fuerza (+{v})', q: 'fuerza', v: [15, 19, 26] },
  { id: 'poncho', n: 'Poncho grueso', ic: 'poncho', c: '#a83a4a', tx: 'Más vida (+{v})', q: 'vida', v: [150, 200, 280] },
  { id: 'coraza', n: 'Peto de cuero', ic: 'escudo', c: '#8a5a34', tx: 'Más defensa física (+{v})', q: 'armadura', v: [22, 28, 38] },
  { id: 'manto', n: 'Manto de la machi', ic: 'manto', c: '#6a55b8', tx: 'Más defensa mágica (+{v})', q: 'resis', v: [22, 28, 38] },
  { id: 'ojotas', n: 'Ojotas veloces', ic: 'bota', c: '#4f8a3a', tx: 'Corres más', q: 'vel', v: [0.45, 0.45, 0.5] },
  { id: 'lapis', n: 'Lapislázuli', ic: 'gema', c: '#2f55c0', tx: 'Habilidades más seguido (+{v} %)', q: 'recarga', v: [0.1, 0.1, 0.12], por: 1 },
  { id: 'cazuela', n: 'Cazuela', ic: 'olla', c: '#c08a2a', tx: 'Recuperas vida sin hacer nada (+{v})', q: 'regen', v: [4, 6, 9] },
  { id: 'caleuche', n: 'El Caleuche', ic: 'barco', c: '#1f7f93', tx: 'Tras usar una habilidad, corres más (+{v} %)', v: [0.14, 0.1, 0.1], por: 1 },
  { id: 'invunche', n: 'El Invunche', ic: 'candado', c: '#5b4a6b', tx: 'Con poca vida te cubre un escudo (+{v})', v: [130, 120, 150] },
  { id: 'chonchon', n: 'El Chonchón', ic: 'ala', c: '#6a3f9a', tx: 'Tus habilidades golpean más (+{v} %)', v: [0.1, 0.1, 0.12], por: 1 },
  { id: 'basilisco', n: 'El Basilisco', ic: 'raiz', c: '#4a7d2c', tx: 'Tus ataques frenan al rival (+{v} %)', v: [0.14, 0.1, 0.1], por: 1 },
  { id: 'carbunclo', n: 'El Carbunclo', ic: 'destello', c: '#d23a6a', tx: 'Subes de nivel más rápido (+{v} %)', v: [0.12, 0.1, 0.1], por: 1 },
  { id: 'volcan', n: 'Fuego del volcán', ic: 'fuego', c: '#e0531f', tx: 'Quien te golpea recibe daño (+{v})', v: [10, 12, 16] },
  { id: 'pehuen', n: 'El Pehuén', ic: 'pehuen', c: '#2f7a4a', tx: 'Recuperas vida cuando cae un ayudante rival cerca (+{v})', v: [14, 14, 20] },
  { id: 'condor', n: 'El Cóndor', ic: 'pluma', c: '#4a5566', tx: 'Más daño a las torres (+{v} %)', v: [0.2, 0.2, 0.25], por: 1 },
  { id: 'puma', n: 'El Puma', ic: 'colmillo', c: '#b0803a', tx: 'Más daño a rivales con menos de la mitad de la vida (+{v} %)', v: [0.12, 0.1, 0.12], por: 1 } ];

/* ---------- Mapa. Equipo 0 = Tierra (abajo a la izquierda), 1 = Mar (arriba a la derecha) ---------- */
/* Las posiciones se escriben en la medida del primer mapa y ESCALA las separa; personajes, torres, rocas y alcances no cambian de tamaño.
   MEDIO: del centro al borde del suelo dibujado. */
const ESCALA = 1.4, LIMITE = 73, MEDIO = 76, esp = p => [-p[0], -p[1]], es = p => [p[0] * ESCALA, p[1] * ESCALA];
const NUCLEOS = [[-42, 42], [42, -42]].map(es), FUENTES = [[-69, 69], [69, -69]];
const sendas0 = [
  [[-46, 33], [-46, -39], [-39, -46], [33, -46], [42, -42]],
  [[-34, 34], [0, 0], [34, -34], [42, -42]],
  [[-33, 46], [39, 46], [46, 39], [46, -33], [42, -42]] ].map(l => l.map(es));
/* la senda i es la misma para los dos equipos; el Mar la recorre al revés */
const SENDAS = [sendas0, [sendas0[2], sendas0[1], sendas0[0]].map(s => s.map(esp))];
/* las torres van a 4 metros del centro de su senda */
const T0 = [{ s: 0, k: 0, p: [-68.4, -16.8] }, { s: 0, k: 1, p: [-68.4, 28] }, { s: 1, k: 0, p: [-22.4, 16.8] }, { s: 1, k: 1, p: [-37.8, 43.4] }, { s: 2, k: 0, p: [16.8, 68.4] }, { s: 2, k: 1, p: [-28, 68.4] }];
const TORRES = [...T0.map(t => ({ ...t, eq: 0 })), ...T0.map(t => ({ s: 2 - t.s, k: t.k, p: esp(t.p), eq: 1 }))];
/* objetivos mayores, junto al río: el Cuero (como los dragones) y el Cherufe (como el barón) */
const GUARIDAS = { cherufe: es([-23, -23]), cuero: es([23, 23]) };
const CRATER = 8.2, LAGUNA = 8.6; /* radio de la pared del volcán y de la laguna del Cuero */
/* Equipo: tipos de pieza y lo que suman. Se elige antes de jugar, una por lugar. Los que terminan en P son porcentajes; roba = parte del golpe que vuelve como vida. */
const LUGARES = [{ n: 'Arma', ic: 'sable' }, { n: 'Protección', ic: 'escudo' }, { n: 'Amuleto', ic: 'gema' }];
const EQUIPO = [
  { id: 'lanza', l: 0, n: 'Lanza de coligüe', ic: 'lanza', c: '#c2542f', da: { fuerzaP: 0.1 } },
  { id: 'bolas', l: 0, n: 'Boleadoras', ic: 'bolas', c: '#a8752e', da: { cadenciaP: 0.12 } },
  { id: 'clava', l: 0, n: 'Clava de piedra', ic: 'clava', c: '#6d7a86', da: { fuerzaP: 0.05, vidaP: 0.05 } },
  { id: 'canelo', l: 0, n: 'Bastón de canelo', ic: 'baston', c: '#3f8a4c', da: { fuerzaP: 0.05, recarga: 0.06 } },
  { id: 'casaca', l: 1, n: 'Casaca de granadero', ic: 'casaca', c: '#2f55a8', da: { vidaP: 0.1 } },
  { id: 'rodela', l: 1, n: 'Escudo de cuero', ic: 'escudo', c: '#8a5a34', da: { armadura: 14, vidaP: 0.03 } },
  { id: 'manta', l: 1, n: 'Manta de lana', ic: 'manto', c: '#7a4bb0', da: { resis: 14, vidaP: 0.03 } },
  { id: 'peto', l: 1, n: 'Peto de cobre', ic: 'peto', c: '#c8702f', da: { armadura: 9, resis: 9 } },
  { id: 'trapela', l: 2, n: 'Trapelacucha de plata', ic: 'trapela', c: '#7f97a8', da: { vidaP: 0.04, regen: 3 } },
  { id: 'copihue', l: 2, n: 'Copihue rojo', ic: 'flor', c: '#d0304e', da: { roba: 0.06 } },
  { id: 'caracola', l: 2, n: 'Caracola de Chiloé', ic: 'caracola', c: '#1f8fa0', da: { recarga: 0.08 } },
  { id: 'espuelas', l: 2, n: 'Espuelas de plata', ic: 'espuela', c: '#b9924a', da: { vel: 0.3, fuerzaP: 0.02 } } ];
/* Piezas propias de cada personaje: en cada lugar, dos para elegir. [nombre, tipo de EQUIPO, icono]. La primera es la recomendada, y la que llevan los que juegan solos. */
const PROPIO = {
  lautaro: [[['Lanza de Tucapel', 'lanza'], ['Clava de guerra', 'clava']], [['Coraza de cuero', 'peto'], ['Manta de toqui', 'casaca', 'poncho']], [['Copihue rojo', 'copihue'], ['Piedra del toqui', 'trapela', 'gema']]],
  janequeo: [[['Clava de luma', 'clava'], ['Boleadoras', 'bolas']], [['Escudo de cuero', 'rodela'], ['Manto de guanaco', 'casaca', 'manto']], [['Trapelacucha de plata', 'trapela'], ['Prendedor de plata', 'caracola', 'sol']]],
  rodriguez: [[['Sable de húsar', 'lanza', 'sable'], ['Par de pistolas', 'bolas', 'fusil']], [['Casaca de húsar', 'casaca'], ['Poncho de huaso', 'peto', 'poncho']], [['Espuelas de plata', 'espuelas'], ['Carta secreta', 'caracola', 'cartas']]],
  alicanto: [[['Garras de oro', 'bolas', 'carga'], ['Pico de cobre', 'lanza', 'pluma']], [['Plumaje de oro', 'casaca', 'pluma'], ['Plumaje de cobre', 'peto', 'ala']], [['Pepita brillante', 'copihue', 'pepita'], ['Luz del desierto', 'espuelas', 'sol']]],
  pincoya: [[['Rama de huiro', 'canelo'], ['Concha filosa', 'lanza', 'caracola']], [['Vestido de algas', 'peto', 'casaca'], ['Manto de espuma', 'manta']], [['Caracola de la abundancia', 'caracola'], ['Collar de conchas', 'trapela', 'marea']]],
  camahueto: [[['Cuerno pesado', 'clava', 'cuerno'], ['Cuerno filoso', 'lanza', 'cuerno']], [['Cuero grueso', 'casaca', 'escudo'], ['Barro del barranco', 'rodela', 'peto']], [['Raspadura de cuerno', 'trapela', 'cuerno'], ['Agua del estero', 'caracola', 'gota']]],
  caupolican: [[['Clava de luma', 'clava'], ['Gran tronco', 'lanza', 'tronco']], [['Coraza de cuero', 'rodela', 'peto'], ['Piel de puma', 'casaca', 'manto']], [['Piedra del toqui', 'trapela', 'gema'], ['Faja tejida', 'espuelas', 'bandera']]],
  candelaria: [[['Cartuchera llena', 'bolas', 'fusil'], ['Fusil con bayoneta', 'lanza', 'fusil']], [['Casaca del Carampangue', 'casaca'], ['Capote de campaña', 'peto', 'manto']], [['Cantimplora', 'copihue', 'gota'], ['Medalla de Yungay', 'espuelas', 'sol']]],
  huillac: [[['Cetro del sol', 'canelo', 'sol'], ['Lanza de la ñusta', 'lanza']], [['Manto real', 'manta'], ['Pectoral de oro', 'peto']], [['Disco del sol', 'caracola', 'sol'], ['Semilla de tamarugo', 'trapela', 'raiz']]],
  millalobo: [[['Tridente dorado', 'lanza', 'tridente'], ['Arpón de hueso', 'clava', 'lanza']], [['Coraza de conchas', 'peto'], ['Pelaje dorado', 'casaca', 'manto']], [['Sal del océano', 'copihue', 'ola'], ['Caracola del rey', 'caracola']]],
  ananuca: [[['Vara florida', 'canelo'], ['Espina de cactus', 'lanza']], [['Manto de camanchaca', 'manta'], ['Vestido de pétalos', 'casaca', 'petalo']], [['Gota de lluvia', 'caracola', 'gota'], ['Bulbo dormido', 'trapela', 'flor']]],
  piuchen: [[['Colmillo antiguo', 'lanza', 'colmillo'], ['Cola con púas', 'bolas', 'raiz']], [['Escamas moradas', 'casaca', 'escudo'], ['Alas duras', 'peto', 'ala']], [['Viento en las alas', 'espuelas', 'ala'], ['Sed antigua', 'copihue', 'gota']]],
  basilisco: [[['Espolón de gallo', 'lanza', 'espuela'], ['Colmillo ardiente', 'bolas', 'colmillo']], [['Escamas verdes', 'casaca', 'escudo'], ['Cáscara del huevo', 'peto', 'peto']], [['Cresta encendida', 'espuelas', 'fuego'], ['Brasa escondida', 'copihue', 'destello']]],
  cherufe: [[['Roca fundida', 'clava', 'pison'], ['Puño de obsidiana', 'lanza', 'gema']], [['Corazón de magma', 'casaca', 'corazon'], ['Costra de basalto', 'rodela', 'escudo']], [['Ceniza caliente', 'trapela', 'fuego'], ['Estrella fugaz', 'caracola', 'destello']]],
  anchimallen: [[['Llama viva', 'canelo', 'fuego'], ['Tizón encendido', 'lanza', 'destello']], [['Manto de brasas', 'manta', 'manto'], ['Humo espeso', 'casaca', 'disfraz']], [['Luz errante', 'caracola', 'sol'], ['Ceniza tibia', 'trapela', 'gema']]],
  chonchon: [[['Colmillos de brujo', 'bolas', 'colmillo'], ['Pico torcido', 'lanza', 'carga']], [['Orejas como alas', 'casaca', 'ala'], ['Plumaje de sombra', 'peto', 'pluma']], [['Ungüento de brujo', 'copihue', 'olla'], ['Viento de la noche', 'espuelas', 'giro']]],
};
const TIPO = Object.fromEntries(EQUIPO.map(q => [q.id, q])), piezas = (k, l) => PROPIO[k][l].map(([n, t, ic]) => ({ ...TIPO[t], n, ic: ic || TIPO[t].ic })), equipoDe = k => PROPIO[k].map(q => q[0][1]);
const COPIHUES = [[-34, 4], [-4, 34], [34, -4], [4, -34]].map(es);

/* Criaturas de la selva y arbustos: se define una esquina y se refleja, para que sea justo */
const refl = p => [-p[1], -p[0]], cuatro = p => [p, refl(p), esp(p), esp(refl(p))];
const mitad = (p, a, b) => [{ clase: a, p }, { clase: b, p: refl(p) }, { clase: a, p: esp(p) }, { clase: b, p: esp(refl(p)) }];
const CAMPOS = [...mitad([-30, -8], 'anchimallen', 'huallepen'), ...mitad([-27, 13], 'colocolo', 'chonchon'), ...mitad([-34.6, -18], 'chonchon', 'colocolo'), ...mitad([-17.6, -1.2], 'chonchon', 'guirivilo'), { clase: 'carbunclo', p: [-11.5, -11.5] }, { clase: 'carbunclo', p: [11.5, 11.5] }].map(c => ({ ...c, p: es(c.p) }));
/* Criaturas. grupo: [cuántas, vida, fuerza, tamaño]; la primera es la principal. vuelve: segundos hasta que reaparece. xp: total del campamento */
const CRIATURAS = {
  anchimallen: { n: 'Anchimallén', grupo: [[1, 780, 30, 1.15]], alcance: 5, mag: true, xp: 66, vuelve: 95, parte: 10, mejora: 'azul' },
  huallepen: { n: 'Huallepén', grupo: [[1, 860, 34, 1.15]], alcance: 2.2, xp: 66, vuelve: 95, parte: 10, mejora: 'roja' },
  guirivilo: { n: 'Guirivilo', grupo: [[1, 780, 38, 1.1]], alcance: 2.2, xp: 55, vuelve: 70, parte: 10 },
  colocolo: { n: 'Gato colocolo', grupo: [[1, 480, 28, 1.05], [2, 170, 9, 0.62]], alcance: 2, xp: 55, vuelve: 70, parte: 10 },
  chonchon: { n: 'Chonchones', grupo: [[1, 300, 15, 1], [3, 150, 9, 0.68]], alcance: 2, mag: true, vel: 6.4, xp: 55, vuelve: 70, parte: 10 },
  carbunclo: { n: 'Carbunclo', grupo: [[1, 420, 0, 1]], alcance: 0, vel: 6.1, xp: 42, vuelve: 80, parte: 40, huye: true } };
const ARBUSTOS = [[-40.3, -28], [-40, 11], [-13, -20.5], [-30.5, -37.5], [-12.6, 4.2], [-24, 22]].flatMap(cuatro).map(es).map(p => ({ x: p[0], z: p[1], r: 2.5 }));
function azar(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function distSeg(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
function distSenda(x, z) { let m = 99; for (const s of sendas0) for (let i = 1; i < s.length; i++) m = Math.min(m, distSeg(x, z, s[i - 1], s[i])); return m; }
/* Muros, rocas y bosque que cierran el paso. Se dibuja un cuarto del mapa y se refleja en los otros tres, para que sea justo.
   La forma sigue el mapa de quien dirige el juego: campamentos entre rocas en semicírculo y tramos de muralla junto a las sendas. */
const OBSTACULOS = (() => {
  const o = [], libres = [...NUCLEOS.map(p => [p, 12.5]), ...FUENTES.map(p => [p, 8]), ...Object.values(GUARIDAS).map(p => [p, 10.4]), ...COPIHUES.map(p => [p, 2.4]), ...CAMPOS.map(c => [c.p, 3.3]), ...ARBUSTOS.map(a => [[a.x, a.z], 2.2])];
  const cabe = (x, z, R) => Math.abs(x - z) / 1.414 > 3.5 + R && distSenda(x, z) > 4.6 + R && !libres.some(([p, d]) => Math.hypot(p[0] - x, p[1] - z) < d + R) && !TORRES.some(t => Math.hypot(t.p[0] - x, t.p[1] - z) < 4 + R);
  const pon = (x, z, r, tipo, a = 0) => { if (!cabe(x, z, r)) return; [[x, z, a], [-z, -x, 1.5708 - a], [-x, -z, a], [z, x, 1.5708 - a]].forEach(([X, Z, A]) => o.push({ x: X, z: Z, r, tipo, a: A })); };
  const linea = (p, q, r, tipo) => { p = es(p); q = es(q); const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / (r * 1.45))), a = Math.atan2(q[0] - p[0], q[1] - p[1]); for (let i = 0; i <= n; i++) pon(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, r, typeof tipo === 'string' ? tipo : tipo[i % tipo.length], a); };
  const arco = (c, R, a0, a1, r, tipos) => { c = es(c); const n = Math.round(Math.abs(a1 - a0) * R / (r * 1.5)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pon(c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, r, tipos[i % tipos.length], -a); } };
  /* campamento de arriba (Anchimallén o Huallepén) y campamento de abajo (Colocolo o Chonchones) */
  arco([-30, -8], 5.6, 1.9, 4.3, 1.35, ['roca', 'arbol', 'roca', 'mata']); arco([-27, 13], 5, -0.35, 1.95, 1.3, ['roca', 'mata', 'arbol']);
  /* murallas junto a las sendas y frente a la base */
  linea([-39.6, -21], [-39.6, -14.5], 0.8, 'muro'); linea([-39.8, -1.5], [-39.8, 5], 0.8, 'muro'); linea([-39.4, 24.2], [-34.6, 25.6], 0.95, 'muro'); linea([-20.4, 9.8], [-23.6, 12.9], 0.8, 'muro');
  /* islas de bosque entre los caminos */
  linea([-22.5, -5.5], [-20.5, -3], 1.4, ['arbol', 'roca']); linea([-13.5, -2.6], [-10.6, 0], 1.25, ['roca', 'mata']); linea([-23.5, 3.8], [-22.6, 5.6], 1.2, ['mata', 'arbol']); linea([-35.8, 10.2], [-35.4, 17], 1.3, ['arbol', 'roca', 'mata']); pon(-36.4 * ESCALA, -4.4 * ESCALA, 1.2, 'arbol'); linea([-30.4, 1.4], [-28.4, 2.8], 1.25, ['roca', 'arbol']); pon(-32.8 * ESCALA, 20.4 * ESCALA, 1.25, 'mata'); pon(-17.6 * ESCALA, -7.6 * ESCALA, 1.1, 'mata');
  /* más bosque en los claros: grupos de dos a cuatro, siempre con espacio para pasar entre ellos */
  { const az = azar(41); for (let n = 0; n < 900; n++) { const x = az() * 2 * LIMITE - LIMITE, z = az() * 2 * LIMITE - LIMITE, R = 1.15 + az() * 0.35, viejos = o.length, lejos = (X, Z) => !o.slice(0, viejos).some(q => Math.hypot(q.x - X, q.z - Z) < q.r + R + 3.4); if (!lejos(x, z) || !cabe(x, z, R + 0.8)) continue;
    const a = az() * 6.28, m = 2 + Math.floor(az() * 3); for (let i = 0; i < m; i++) { const X = x + Math.cos(a) * i * R * 1.5, Z = z + Math.sin(a) * i * R * 1.5; if (lejos(X, Z)) pon(X, Z, R, ['arbol', 'roca', 'mata'][(n + i) % 3]); } } }
  /* cráter del volcán: una pared de roca con tres entradas, una hacia la selva de cada equipo y otra hacia el centro del río */
  for (const [a, b] of [[75, 105], [165, 285], [-15, 15]]) { const n = Math.round((b - a) / 15); for (let i = 0; i <= n; i++) { const g = (a + (b - a) * i / n) * Math.PI / 180; o.push({ x: GUARIDAS.cherufe[0] + Math.cos(g) * CRATER, z: GUARIDAS.cherufe[1] + Math.sin(g) * CRATER, r: 1.6, tipo: 'crater', a: g }); } }
  return o;
})();
/* Por dónde se puede caminar: cuadrícula de un metro con la distancia a cada destino, para que nadie quede atrapado entre las rocas */
const BORDE = LIMITE + 1, LADO = BORDE * 2 + 1, casilla = v => Math.max(0, Math.min(LADO - 1, Math.round(v) + BORDE));
const CERRADO = (() => { const c = new Uint8Array(LADO * LADO); for (let i = 0; i < LADO; i++) for (let j = 0; j < LADO; j++) { const x = j - BORDE, z = i - BORDE; if (Math.max(Math.abs(x), Math.abs(z)) > LIMITE || OBSTACULOS.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.75) || TORRES.some(t => Math.hypot(t.p[0] - x, t.p[1] - z) < 1.7) || NUCLEOS.some(n => Math.hypot(n[0] - x, n[1] - z) < 2.9)) c[i * LADO + j] = 1; } return c; })();
/* rocas cercanas a cada casilla, para no revisar todo el mapa en cada paso */
const NV = MEDIO / 2 + 1, VECINAS = Array.from({ length: NV * NV }, (_, k) => { const x = (k % NV) * 4 - MEDIO, z = Math.floor(k / NV) * 4 - MEDIO; return OBSTACULOS.filter(o => Math.hypot(o.x - x, o.z - z) < o.r + 5); }), cercanas = (x, z) => VECINAS[Math.max(0, Math.min(NV - 1, Math.round((z + MEDIO) / 4))) * NV + Math.max(0, Math.min(NV - 1, Math.round((x + MEDIO) / 4)))];
const rutas = new Map(), VEC = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
function campoHacia(x, z) { const k = casilla(z) * LADO + casilla(x); let c = rutas.get(k); if (c) return c; if (rutas.size > 240) rutas.delete(rutas.keys().next().value);
  c = new Uint16Array(LADO * LADO).fill(65535); const cubos = [[k]]; c[k] = 0; for (let d = 0; d < cubos.length; d++) for (const q of cubos[d] || []) { if (c[q] !== d) continue; const i = Math.floor(q / LADO), j = q % LADO; for (const [a, b, w] of VEC) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= LADO || J >= LADO) continue; const n = I * LADO + J; if (CERRADO[n] && d > 40 || c[n] <= d + w || a && b && (CERRADO[i * LADO + J] || CERRADO[I * LADO + j])) continue; c[n] = d + w; (cubos[d + w] ||= []).push(n); } } rutas.set(k, c); return c; }
/* ¿se puede ir derecho? */
const despejado = (x, z, X, Z, r) => { for (const o of OBSTACULOS) if (Math.abs(o.x - (x + X) / 2) < Math.abs(X - x) / 2 + 6 && Math.abs(o.z - (z + Z) / 2) < Math.abs(Z - z) / 2 + 6 && distSeg(o.x, o.z, [x, z], [X, Z]) < o.r + r) return false; return true; };
/* siguiente punto hacia el destino, mirando unos pasos adelante para no andar en zigzag */
function rumbo(x, z, X, Z, r = 0.5) { if (despejado(x, z, X, Z, r)) return [X, Z]; const c = campoHacia(X, Z); let i = casilla(z), j = casilla(x), m = null;
  for (let n = 0; n < 9; n++) { let b = c[i * LADO + j], I = i, J = j; for (const [a, e] of VEC) { const p = i + a, q = j + e; if (p < 0 || q < 0 || p >= LADO || q >= LADO || a && e && (CERRADO[i * LADO + q] || CERRADO[p * LADO + j])) continue; if (c[p * LADO + q] < b) { b = c[p * LADO + q]; I = p; J = q; } } if (I === i && J === j) break; i = I; j = J; if (n && !despejado(x, z, j - BORDE, i - BORDE, r)) break; m = [j - BORDE, i - BORDE]; } return m || [X, Z]; }
/* dos equipos con un personaje por puesto; elegido (si hay) va al equipo 0 y ocupa el suyo */
function equipos(elegido, r = Math.random) { const e = [[], []]; for (let p = 0; p < 5; p++) { const l = Object.keys(CAMPEONES).filter(k => CAMPEONES[k].puesto === p).map(k => [k === elegido ? -1 : r(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, 2); if (l[0] !== elegido && r() < 0.5) l.reverse(); e[0].push(l[0]); e[1].push(l[1]); } return e; }
raiz.DATOS = { EQUIPO, LUGARES, piezas, equipoDe, CAMPEONES, CARTAS, ESCALA, MEDIO, LIMITE, NUCLEOS, FUENTES, SENDAS, TORRES, GUARIDAS, CRATER, LAGUNA, COPIHUES, CAMPOS, CRIATURAS, PUESTOS, HECHIZOS_DE, ARBUSTOS, HECHIZOS, OBSTACULOS, CERRADO, LADO, rumbo, cercanas, equipos, azar, distSenda, distSeg };
})(typeof window !== 'undefined' ? window : globalThis);
