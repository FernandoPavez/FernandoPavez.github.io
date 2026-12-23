// Monitor de inventario: el ping sale hacia dos equipos. Uno lo devuelve y el otro no.

const SEGUNDOS_POR_PING = 3.2;
const PUNTOS_DEL_CABLE = 26;
const PUNTOS_DEL_PING = 5;

function armarRed(ancho, alto) {
  const azar = crearAzar(5);
  const puntos = [];
  // En pantallas angostas la etiqueta va debajo de cada equipo, para que no se corte.
  const esAngosta = ancho < 400;

  function agregarPunto(x, y, equipo) {
    puntos.push({
      x,
      y,
      equipo,
      desvioX: (azar() - 0.5) * ancho * 0.5,
      desvioY: (azar() - 0.5) * alto * 0.9,
      retraso: azar(),
    });
  }

  function agregarComputador(equipo, centro, anchoPantalla, altoPantalla) {
    const separacion = 5;
    const mitadX = anchoPantalla / 2;
    const mitadY = altoPantalla / 2;

    for (let x = -mitadX; x <= mitadX + 0.1; x += separacion) {
      agregarPunto(centro.x + x, centro.y - mitadY, equipo);
      agregarPunto(centro.x + x, centro.y + mitadY, equipo);
    }
    for (let y = -mitadY + separacion; y < mitadY - 1; y += separacion) {
      agregarPunto(centro.x - mitadX, centro.y + y, equipo);
      agregarPunto(centro.x + mitadX, centro.y + y, equipo);
    }
    // Pie de la pantalla.
    agregarPunto(centro.x, centro.y + mitadY + separacion, equipo);
    for (let x = -10; x <= 10; x += separacion) {
      agregarPunto(centro.x + x, centro.y + mitadY + 2 * separacion, equipo);
    }
  }

  const equiposX = esAngosta ? ancho - 50 : ancho * 0.6;
  const monitor = { x: esAngosta ? 37 : 49, y: alto * 0.45 };
  const encendido = { x: equiposX, y: alto * (esAngosta ? 0.13 : 0.2) };
  const apagado = { x: equiposX, y: alto * (esAngosta ? 0.65 : 0.72) };

  agregarComputador('monitor', monitor, 70, 45);
  agregarComputador('encendido', encendido, 50, 35);
  agregarComputador('apagado', apagado, 50, 35);
  return { puntos, monitor, encendido, apagado, esAngosta };
}

// Punto de una curva suave entre el monitor y un equipo (curva de Bézier).
function puntoDelCable(monitor, equipo, avance) {
  const inicioX = monitor.x + 46;
  const finX = equipo.x - 36;
  const medioX = (inicioX + finX) / 2;
  const resto = 1 - avance;

  const pesoInicio = resto ** 3;
  const pesoSalida = 3 * resto ** 2 * avance;
  const pesoLlegada = 3 * resto * avance ** 2;
  const pesoFin = avance ** 3;
  return {
    x: pesoInicio * inicioX + (pesoSalida + pesoLlegada) * medioX + pesoFin * finX,
    y: (pesoInicio + pesoSalida) * monitor.y + (pesoLlegada + pesoFin) * equipo.y,
  };
}

function dibujarConexion(pincel, monitor, equipo, responde, ciclo, opacidad) {
  const ida = tramo(ciclo, 0.02, 0.4);
  const vuelta = tramo(ciclo, 0.46, 0.84);

  for (let i = 0; i <= PUNTOS_DEL_CABLE; i++) {
    const { x, y } = puntoDelCable(monitor, equipo, i / PUNTOS_DEL_CABLE);
    const aparicion = tramo(opacidad, i / 40, i / 40 + 0.3);
    dibujarPunto(pincel, x, y, 1.2, COLOR.claro, opacidad * aparicion);
  }

  // El ping es un punto grande seguido de otros cada vez más chicos.
  for (let i = 0; i < PUNTOS_DEL_PING; i++) {
    const radio = 4 - i * 0.55;
    const lugarIda = ida - i * 0.035;
    const lugarVuelta = vuelta - i * 0.035;

    if (ida < 1 && lugarIda > 0) {
      const { x, y } = puntoDelCable(monitor, equipo, lugarIda);
      // Si el equipo no responde, el ping se pierde antes de llegar.
      const fuerza = responde ? 1 : 1 - tramo(lugarIda, 0.6, 0.95);
      dibujarPunto(pincel, x, y, radio, COLOR.azul, opacidad * fuerza);
    }
    if (responde && vuelta < 1 && lugarVuelta > 0) {
      const { x, y } = puntoDelCable(monitor, equipo, 1 - lugarVuelta);
      dibujarPunto(pincel, x, y, radio, COLOR.azul, opacidad);
    }
  }
}

function dibujarEtiquetas(pincel, { monitor, encendido, apagado, esAngosta }, opacidad) {
  const desvioX = esAngosta ? 0 : 38;
  const desvioY = esAngosta ? 42 : 0;

  pincel.globalAlpha = opacidad;
  pincel.font = '600 15px Figtree, sans-serif';
  pincel.textBaseline = 'middle';
  pincel.textAlign = esAngosta ? 'center' : 'left';
  pincel.fillStyle = COLOR.tinta;
  pincel.fillText('Responde', encendido.x + desvioX, encendido.y + desvioY);
  pincel.fillStyle = COLOR.texto;
  pincel.fillText('Sin respuesta', apagado.x + desvioX, apagado.y + desvioY);

  pincel.textAlign = 'center';
  pincel.fillStyle = COLOR.tinta;
  pincel.fillText('Monitor', monitor.x, monitor.y + 50);
  pincel.globalAlpha = 1;
}

function dibujarRed(pincel, avance, red, { segundos }) {
  const opacidad = suavizar(tramo(avance, 0.6, 0.85));
  const ciclo = (segundos % SEGUNDOS_POR_PING) / SEGUNDOS_POR_PING;

  dibujarConexion(pincel, red.monitor, red.encendido, true, ciclo, opacidad);
  dibujarConexion(pincel, red.monitor, red.apagado, false, ciclo, opacidad);

  // El equipo encendido "late" cuando recibe el ping.
  const latido = Math.sin(tramo(ciclo, 0.4, 0.6) * Math.PI);
  for (const punto of red.puntos) {
    const falta = 1 - avanceEscalonado(avance / 0.7, punto.retraso);
    const x = punto.x + punto.desvioX * falta;
    const y = punto.y + punto.desvioY * falta;
    const radio = punto.equipo === 'encendido' ? 1.7 + latido * 0.7 : 1.7;
    dibujarPunto(pincel, x, y, radio, punto.equipo === 'apagado' ? COLOR.claro : COLOR.azul);
  }

  dibujarEtiquetas(pincel, red, opacidad);
}

function animarRed() {
  animarLamina({ id: 'lamina-red', armar: armarRed, dibujar: dibujarRed, siempreActiva: true });
}
