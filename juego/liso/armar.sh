#!/bin/bash
# Arma liso.js: el constructor de personajes de Patria Vieja (juego de quien dirige el juego), sin cambiarlo, más héroes.js y ayudantes de este juego.
# Uso: bash armar.sh <carpeta de patria-vieja>/web/parts
cd "$(dirname "$0")"; P="$1"
{ cat abre.js; for f in c_chars c2_armas c3_ropa c4_ia c5_aspecto c6_rostro c7_liso c9_elegibles c10_historicos c11_iniciales c12_ligero; do echo "/* ===== Patria Vieja: $f.js ===== */"; cat "$P/$f.js"; done; for f in heroes figuras ayudantes cierra; do echo "/* ===== $f.js ===== */"; cat $f.js; done; } | sed 's/se=c.sep+res/se=c.sep+(ch.def.sep||0)+res/' > ../v6/liso.js
