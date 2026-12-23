// Establecimientos de salud: 100 cruces mezcladas se ordenan por tipo.
// Al final calzan con assets/img/cruces.svg, que es lo que se ve sin animaciones.

const CRUCES_PUBLICAS = 57;
const CRUCES_PRIVADAS = 41;
const CRUCES_POR_FILA = 10;
const TOTAL_CRUCES = 100;

// Medidas del SVG: cada cruz usa un cuadro de 21 y el gráfico completo mide 210.
const LADO_CUADRO = 21;
const LADO_GRAFICO = 210;
// El canvas es un 14 % más grande que el gráfico, para que las cruces desordenadas no se corten.
const TAMANO_CANVAS = 1.14;

const BORDE_CRUZ = 8.5;
const MEDIO_BRAZO = 3;

function tipoDeCruz(i) {
  if (i < CRUCES_PUBLICAS) {
    return 'publica';
  }
  if (i < CRUCES_PUBLICAS + CRUCES_PRIVADAS) {
    return 'privada';
  }
  return 'otra';
}

function armarCruces(ancho) {
  const azar = crearAzar(23);
  const anchoGrafico = ancho / TAMANO_CANVAS;
  const escala = anchoGrafico / LADO_GRAFICO;
  const margen = (ancho - anchoGrafico) / 2;

  function lugarEnLaCuadricula(i) {
    const columna = i % CRUCES_POR_FILA;
    const fila = Math.floor(i / CRUCES_POR_FILA);
    return {
      x: margen + (columna + 0.5) * LADO_CUADRO * escala,
      y: margen + (fila + 0.5) * LADO_CUADRO * escala,
    };
  }

  const posiciones = Array.from({ length: TOTAL_CRUCES }, (_, i) => i);
  mezclar(posiciones, azar);

  return posiciones.map((posicionInicial, i) => {
    const inicio = lugarEnLaCuadricula(posicionInicial);
    inicio.x += (azar() - 0.5) * 22 * escala;
    inicio.y += (azar() - 0.5) * 22 * escala;
    return {
      tipo: tipoDeCruz(i),
      inicio,
      fin: lugarEnLaCuadricula(i),
      giro: (azar() - 0.5) * 2.4,
      retraso: i / TOTAL_CRUCES,
      escala,
    };
  });
}

function trazarCruz(pincel) {
  const b = BORDE_CRUZ;
  const m = MEDIO_BRAZO;
  const esquinas = [
    [-m, -b], [m, -b], [m, -m],
    [b, -m], [b, m], [m, m],
    [m, b], [-m, b], [-m, m],
    [-b, m], [-b, -m], [-m, -m],
  ];
  pincel.beginPath();
  for (const [x, y] of esquinas) {
    pincel.lineTo(x, y);
  }
  pincel.closePath();
}

function dibujarCruces(pincel, avance, cruces) {
  for (const cruz of cruces) {
    const orden = avanceEscalonado(tramo(avance, 0.25, 1), cruz.retraso, 0.6);

    pincel.save();
    pincel.translate(entre(cruz.inicio.x, cruz.fin.x, orden), entre(cruz.inicio.y, cruz.fin.y, orden));
    pincel.rotate(cruz.giro * (1 - orden));
    pincel.scale(cruz.escala, cruz.escala);
    trazarCruz(pincel);

    if (cruz.tipo === 'otra') {
      pincel.strokeStyle = COLOR.azul;
      pincel.lineWidth = 1.5;
      pincel.stroke();
    } else {
      pincel.fillStyle = cruz.tipo === 'publica' ? COLOR.azul : COLOR.claro;
      pincel.fill();
    }
    pincel.restore();
  }
}

function animarCruces() {
  animarLamina({ id: 'lamina-cruces', armar: armarCruces, dibujar: dibujarCruces });
}
