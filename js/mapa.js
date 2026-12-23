// ClientFind: un barrio inventado con negocios. Los que no tienen una web que funcione
// se marcan y viajan hasta su puntaje en la captura de la app.

// Centro de cada círculo de puntaje en clientfind-leads.png, que mide 1440 x 900.
// Si cambia la captura, hay que medirlos de nuevo.
const PUNTAJES_X = 145;
const PUNTAJES_Y = [393, 481, 561, 640, 720, 800, 879];
const RADIO_PUNTAJE = 22;
const CAPTURA = { ancho: 1440, alto: 900 };

const COLUMNAS_DE_CUADRAS = 8;
const FILAS_DE_CUADRAS = 5;

function armarMapa(ancho, alto) {
  const azar = crearAzar(11);
  const separacion = Math.max(6, ancho / 95);
  const anchoCalle = ancho * 0.028;
  const pasoX = (ancho - anchoCalle) / COLUMNAS_DE_CUADRAS;
  const pasoY = (alto - anchoCalle) / FILAS_DE_CUADRAS;
  const calles = [];
  const negocios = [];

  // Una avenida cruza el barrio en diagonal: ahí no hay cuadras ni negocios.
  function estaEnLaAvenida(x, y) {
    const centro = 0.95 - (0.75 * x) / ancho;
    return Math.abs(y / alto - centro) < 0.05;
  }

  function agregarPuntoDeCalle(x, y) {
    if (estaEnLaAvenida(x, y)) {
      return;
    }
    calles.push({
      x,
      y,
      desvioX: (azar() - 0.5) * 120,
      desvioY: (azar() - 0.5) * 120,
      retraso: azar(),
    });
  }

  function agregarCuadra(izquierda, arriba, anchoCuadra, altoCuadra) {
    const derecha = izquierda + anchoCuadra;
    const abajo = arriba + altoCuadra;
    const puntosX = Math.max(2, Math.round(anchoCuadra / separacion));
    const puntosY = Math.max(2, Math.round(altoCuadra / separacion));

    for (let i = 0; i < puntosX; i++) {
      agregarPuntoDeCalle(izquierda + (anchoCuadra * i) / puntosX, arriba);
      agregarPuntoDeCalle(izquierda + (anchoCuadra * (i + 1)) / puntosX, abajo);
    }
    for (let i = 0; i < puntosY; i++) {
      agregarPuntoDeCalle(derecha, arriba + (altoCuadra * i) / puntosY);
      agregarPuntoDeCalle(izquierda, arriba + (altoCuadra * (i + 1)) / puntosY);
    }

    const x = izquierda + anchoCuadra * (0.3 + azar() * 0.4);
    const y = arriba + altoCuadra * (0.3 + azar() * 0.4);
    if (!estaEnLaAvenida(x, y)) {
      negocios.push({ x, y, retraso: azar() });
    }
  }

  for (let columna = 0; columna < COLUMNAS_DE_CUADRAS; columna++) {
    for (let fila = 0; fila < FILAS_DE_CUADRAS; fila++) {
      agregarCuadra(
        anchoCalle + columna * pasoX,
        anchoCalle + fila * pasoY,
        pasoX - anchoCalle,
        pasoY - anchoCalle,
      );
    }
  }

  mezclar(negocios, azar);
  // Se ordenan de arriba abajo para que sus viajes no se crucen.
  const sinWeb = negocios.splice(0, PUNTAJES_Y.length).sort((a, b) => a.y - b.y);
  return { calles, negocios, sinWeb };
}

function dibujarMapa(pincel, avance, { calles, negocios, sinWeb }, { ancho, alto }) {
  // Al terminar no queda nada encima de la captura.
  if (avance >= 1) {
    return;
  }

  const escala = ancho / 700;
  const radioNegocio = Math.max(2.2, 4.5 * escala);
  const opacidadMapa = 1 - suavizar(tramo(avance, 0.66, 0.92));

  // Fondo blanco que tapa la captura y se va aclarando.
  pincel.globalAlpha = opacidadMapa;
  pincel.fillStyle = '#fff';
  pincel.fillRect(0, 0, ancho, alto);
  pincel.globalAlpha = 1;

  for (const calle of calles) {
    const falta = 1 - avanceEscalonado(avance / 0.3, calle.retraso);
    const x = calle.x + calle.desvioX * falta;
    const y = calle.y + calle.desvioY * falta;
    dibujarPunto(pincel, x, y, Math.max(1.1, 1.5 * escala), COLOR.claro, opacidadMapa);
  }

  for (const negocio of negocios) {
    const espera = negocio.retraso * 0.12;
    const entrada = suavizar(tramo(avance, 0.1 + espera, 0.28 + espera));
    const opacidad = 1 - tramo(avance, 0.52, 0.7);
    dibujarPunto(pincel, negocio.x, negocio.y, radioNegocio * entrada, COLOR.medio, opacidad);
  }

  sinWeb.forEach((negocio, i) => {
    dibujarNegocioSinWeb(pincel, avance, negocio, i, { ancho, alto, escala, radioNegocio });
  });
}

function dibujarNegocioSinWeb(pincel, avance, negocio, i, { ancho, alto, escala, radioNegocio }) {
  const entrada = suavizar(tramo(avance, 0.1, 0.28));
  const marcado = suavizar(tramo(avance, 0.3 + i * 0.03, 0.42 + i * 0.03));
  const viaje = suavizar(tramo(avance, 0.58 + i * 0.015, 0.84 + i * 0.015));

  const destinoX = (PUNTAJES_X / CAPTURA.ancho) * ancho;
  const destinoY = (PUNTAJES_Y[i] / CAPTURA.alto) * alto;
  const altura = Math.sin(viaje * Math.PI) * alto * 0.05;
  const x = entre(negocio.x, destinoX, viaje);
  const y = entre(negocio.y, destinoY, viaje) - altura;

  // Onda que se abre justo cuando se marca.
  if (marcado > 0 && marcado < 1) {
    pincel.globalAlpha = 1 - marcado;
    pincel.strokeStyle = COLOR.azul;
    pincel.lineWidth = 1.5;
    pincel.beginPath();
    pincel.arc(x, y, (8 + 22 * marcado) * escala, 0, VUELTA_COMPLETA);
    pincel.stroke();
    pincel.globalAlpha = 1;
  }

  const radioFinal = (RADIO_PUNTAJE / CAPTURA.ancho) * ancho;
  const radio = entre(radioNegocio * entrada, radioFinal, marcado);
  const color = marcado > 0.02 ? COLOR.azul : COLOR.medio;
  dibujarPunto(pincel, x, y, radio, color, 1 - tramo(avance, 0.93, 1));
}

function animarMapa() {
  animarLamina({ id: 'lamina-mapa', armar: armarMapa, dibujar: dibujarMapa });
}
