// Portada y SalaAbierta: una nube de puntos se ordena al bajar y forma una libreta.
// Luego la nota cambia de 4,8 a 5,2 y aparece la línea del registro.

const ANCHO_CELULAR = 860;
const DISTANCIA_MOUSE = 120;
const TONOS = [COLOR.azul, COLOR.medio, COLOR.claro];
const TONO_AZUL = 0;
const TONO_MEDIO = 1;

function iniciarLibreta() {
  const canvas = document.querySelector('#puntos');
  const pincel = canvas.getContext('2d');
  const presentacion = document.querySelector('.presentacion');
  const escena = document.querySelector('.escena');
  const relato = escena.querySelector('.relato');
  const pasos = escena.querySelectorAll('.paso');
  const circulos = TONOS.map(crearCirculo);

  const mouse = { x: -999, y: -999 };
  // Cada etapa va de 0 a 1 según cuánto se ha bajado.
  const avance = { forma: 0, cambio: 0, registro: 0 };

  let ancho = 0;
  let alto = 0;
  let inicioEscena = 0;
  let libreta = null;
  let puntos = [];
  let cuadroPedido = 0;
  let esPrimerCuadro = true;

  function preparar() {
    const azar = crearAzar(7);
    ancho = innerWidth;
    alto = innerHeight;
    ajustarCanvas(canvas, pincel, ancho, alto);

    libreta = medirLibreta(ancho, alto, relato.offsetHeight);
    puntos = crearPuntosDeLibreta(libreta, zonaDelTitulo(presentacion), ancho, alto, azar);
    inicioEscena = escena.getBoundingClientRect().top + scrollY;
    esPrimerCuadro = true;
    pedirCuadro();
  }

  function actualizarAvance() {
    // Cuántas pantallas se han bajado desde que la escena quedó fija.
    const pantallas = (scrollY - inicioEscena) / alto;
    const meta = {
      forma: tramo(scrollY, Math.min(alto * 0.08, inicioEscena * 0.2), inicioEscena * 0.96),
      cambio: tramo(pantallas, 0.06, 0.34),
      registro: tramo(pantallas, 0.38, 0.66),
    };
    pasos[0].classList.toggle('visto', pantallas > 0.1);
    pasos[1].classList.toggle('visto', pantallas > 0.42);

    // Se acerca de a poco a la meta para que el movimiento no salte con la rueda del mouse.
    for (const etapa in avance) {
      const velocidad = esPrimerCuadro ? 1 : 0.13;
      avance[etapa] += (meta[etapa] - avance[etapa]) * velocidad;
    }
    esPrimerCuadro = false;
  }

  function dibujarCuadro(milisegundos) {
    cuadroPedido = 0;
    const escenaVisible = escena.getBoundingClientRect().bottom > 0;
    canvas.style.visibility = escenaVisible ? 'visible' : 'hidden';
    if (!escenaVisible || document.hidden) {
      return;
    }

    actualizarAvance();
    pincel.clearRect(0, 0, ancho, alto);
    for (const punto of puntos) {
      const { x, y, orden, espera } = ubicarPunto(punto, avance, milisegundos / 1000);
      alejarDelMouse(punto, x, y, orden, mouse);

      const tamano = punto.ocultoEnPortada ? Math.max(orden, espera) : 1.35 - 0.35 * orden;
      const radio = libreta.radioPunto * tamano;
      if (radio < 0.1) {
        continue;
      }
      const circulo = circulos[orden > 0.6 ? punto.tonoFinal : punto.tonoNube];
      pincel.drawImage(circulo, x + punto.empujeX - radio, y + punto.empujeY - radio, radio * 2, radio * 2);
    }
    pedirCuadro();
  }

  function pedirCuadro() {
    if (!cuadroPedido) {
      cuadroPedido = requestAnimationFrame(dibujarCuadro);
    }
  }

  addEventListener('scroll', pedirCuadro, { passive: true });
  document.addEventListener('visibilitychange', pedirCuadro);

  addEventListener('pointermove', (evento) => {
    if (evento.pointerType === 'mouse') {
      mouse.x = evento.clientX;
      mouse.y = evento.clientY;
    }
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', () => {
    mouse.x = -999;
    mouse.y = -999;
  });

  // En celular la barra del navegador cambia el alto a cada rato, por eso se ignoran los cambios chicos.
  addEventListener('resize', () => {
    if (innerWidth !== ancho || Math.abs(innerHeight - alto) > 130) {
      preparar();
    }
  });

  // La letra tiene que estar cargada antes de convertir los textos en puntos.
  document.fonts.load('700 40px Figtree').then(preparar, preparar);
}

// Copiar un círculo ya dibujado es más rápido que trazar miles en cada cuadro.
function crearCirculo(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const pincel = canvas.getContext('2d');
  pincel.fillStyle = color;
  pincel.arc(8, 8, 8, 0, VUELTA_COMPLETA);
  pincel.fill();
  return canvas;
}

function medirLibreta(anchoPantalla, altoPantalla, altoTexto) {
  const PROPORCION = 1.12;
  const esCelular = anchoPantalla <= ANCHO_CELULAR;
  let ancho;
  let centroX;
  let arriba;

  if (esCelular) {
    // El texto va abajo, así que la libreta usa el espacio que sobra arriba.
    arriba = altoPantalla * 0.05 + 16;
    const altoLibre = altoPantalla * 0.96 - altoTexto - arriba;
    const anchoPosible = Math.min(anchoPantalla * 0.74, altoPantalla * 0.4, 340, altoLibre / PROPORCION);
    ancho = Math.max(120, anchoPosible);
    centroX = anchoPantalla / 2;
  } else {
    ancho = Math.min(anchoPantalla * 0.34, altoPantalla * 0.66, 480);
    centroX = Math.min(anchoPantalla * 0.72, anchoPantalla / 2 + 330);
    arriba = (altoPantalla - ancho * PROPORCION) / 2;
  }

  // A mayor separación, menos puntos.
  const separacion = Math.max(2.9, ancho / 106);
  return {
    esCelular,
    ancho,
    alto: ancho * PROPORCION,
    izquierda: centroX - ancho / 2,
    arriba,
    separacion,
    radioPunto: separacion * 0.43,
  };
}

// Zona de la portada que los puntos dejan libre para que el título se lea.
function zonaDelTitulo(presentacion) {
  const caja = presentacion.getBoundingClientRect();
  return {
    izquierda: caja.left - 20,
    derecha: caja.right + 20,
    arriba: caja.top + scrollY - 24,
    abajo: caja.bottom + scrollY + 24,
  };
}

function lugarEnLaNube(zonaLibre, ancho, alto, azar) {
  const altoMenu = ancho <= 520 ? 124 : 84;
  for (let intento = 0; intento < 40; intento++) {
    const x = azar() * ancho;
    const y = altoMenu + azar() * (alto - altoMenu);
    const fueraDelTitulo = x < zonaLibre.izquierda || x > zonaLibre.derecha
      || y < zonaLibre.arriba || y > zonaLibre.abajo;
    if (fueraDelTitulo) {
      return { x, y };
    }
  }
  return { x: azar() * ancho, y: alto - azar() * 60 };
}

function dibujarRegistro(pincel, ancho, alto) {
  const y = alto * 0.84;
  pincel.font = `700 ${ancho * 0.095}px Figtree, sans-serif`;
  pincel.fillText('09:14', ancho * 0.22, y);
  pincel.fillText('4,8', ancho * 0.54, y);
  pincel.fillText('5,2', ancho * 0.82, y);

  // Flecha entre las dos notas.
  pincel.lineWidth = ancho * 0.013;
  pincel.lineCap = 'round';
  pincel.lineJoin = 'round';
  pincel.beginPath();
  pincel.moveTo(ancho * 0.645, y);
  pincel.lineTo(ancho * 0.715, y);
  pincel.moveTo(ancho * 0.69, alto * 0.818);
  pincel.lineTo(ancho * 0.715, y);
  pincel.lineTo(ancho * 0.69, alto * 0.862);
  pincel.stroke();
}

function crearPuntosDeLibreta(libreta, zonaLibre, anchoPantalla, altoPantalla, azar) {
  const { ancho, alto, separacion, esCelular } = libreta;
  const separacionMarco = separacion * 1.9;

  function puntosDeTexto(texto, tamano, y, separacionTexto) {
    return puntosDesdeDibujo(ancho, alto, separacionTexto, azar, (pincel) => {
      pincel.font = `700 ${ancho * tamano}px Figtree, sans-serif`;
      pincel.fillText(texto, ancho / 2, alto * y);
    });
  }

  function crearPunto(grupo, inicio, fin, tonoFinal) {
    return {
      grupo,
      tonoFinal,
      inicio: { x: inicio.x + libreta.izquierda, y: inicio.y + libreta.arriba },
      fin: { x: fin.x + libreta.izquierda, y: fin.y + libreta.arriba },
      nube: lugarEnLaNube(zonaLibre, anchoPantalla, altoPantalla, azar),
      fase: azar() * 6.28,
      flotacion: 5 + azar() * 13,
      retraso: azar(),
      curva: (azar() - 0.5) * 160,
      empujeX: 0,
      empujeY: 0,
    };
  }

  const notaAnterior = puntosDeTexto('4,8', 0.42, 0.46, separacion);
  const notaNueva = puntosDeTexto('5,2', 0.42, 0.46, separacion);
  const marco = [
    ...puntosDeMarco(ancho, alto, ancho * 0.06, separacionMarco),
    ...puntosDeTexto('Lenguaje', 0.1, 0.14, separacion * 0.7),
    ...puntosDeLinea(ancho * 0.1, ancho * 0.9, alto * 0.23, separacionMarco),
    ...puntosDeLinea(ancho * 0.1, ancho * 0.9, alto * 0.7, separacionMarco),
  ];
  const registro = puntosDesdeDibujo(ancho, alto, separacion * 0.75, azar, (pincel) => {
    dibujarRegistro(pincel, ancho, alto);
  });

  const puntos = marco.map((lugar) => crearPunto('marco', lugar, lugar, TONO_MEDIO));

  // Las dos notas no tienen la misma cantidad de puntos: la más corta repite algunos.
  const puntosDeNota = Math.max(notaAnterior.length, notaNueva.length);
  for (let i = 0; i < puntosDeNota; i++) {
    const inicio = notaAnterior[i % notaAnterior.length];
    const fin = notaNueva[i % notaNueva.length];
    puntos.push(crearPunto('nota', inicio, fin, TONO_AZUL));
  }
  for (const lugar of registro) {
    puntos.push(crearPunto('registro', lugar, lugar, TONO_AZUL));
  }

  for (const punto of puntos) {
    punto.tonoNube = Math.floor(azar() * TONOS.length);
    // Parte de los puntos aparece recién al formar la libreta, para no llenar la portada.
    punto.ocultoEnPortada = azar() < (esCelular ? 0.7 : 0.5);
    if (punto.grupo === 'registro') {
      punto.espera = lugarDeEspera(libreta, azar);
    }
  }
  return puntos;
}

// Los puntos del registro esperan alrededor de la libreta, lejos del texto.
function lugarDeEspera(libreta, azar) {
  const angulo = azar() * VUELTA_COMPLETA;
  const distancia = 1.12 + azar() * (libreta.esCelular ? 0.16 : 0.26);
  return {
    x: libreta.izquierda + libreta.ancho / 2 + Math.cos(angulo) * libreta.ancho * 0.62 * distancia,
    y: libreta.arriba + libreta.alto / 2 + Math.sin(angulo) * libreta.alto * 0.6 * distancia,
  };
}

// "orden" dice cuánto falta para llegar a la figura: 0 es la nube y 1 es su lugar en la libreta.
function ubicarPunto(punto, avance, segundos) {
  const DESFASE = 0.45;
  const esRegistro = punto.grupo === 'registro';
  const llegada = avanceEscalonado(avance.forma, punto.retraso, DESFASE);
  const orden = esRegistro ? avanceEscalonado(avance.registro, punto.retraso, DESFASE) : llegada;
  const espera = esRegistro ? llegada : 0;
  const cambio = punto.grupo === 'nota' ? avanceEscalonado(avance.cambio, punto.retraso) : 0;

  // Lugar en la libreta. Al cambiar la nota, el punto da un pequeño salto.
  const salto = Math.sin(cambio * Math.PI) * punto.curva * DESFASE;
  const figuraX = entre(punto.inicio.x, punto.fin.x, cambio) + salto;
  const figuraY = entre(punto.inicio.y, punto.fin.y, cambio) - Math.abs(salto) * 0.6;

  // Lugar mientras flota.
  const reposo = punto.espera ?? punto.nube;
  const flotaX = entre(punto.nube.x, reposo.x, espera) + Math.cos(segundos * 0.5 + punto.fase) * punto.flotacion;
  const flotaY = entre(punto.nube.y, reposo.y, espera) + Math.sin(segundos * 0.42 + punto.fase * 1.7) * punto.flotacion;

  // El viaje es curvo para que no parezca una línea recta.
  const desvio = Math.sin(orden * Math.PI) * punto.curva;
  return {
    x: entre(flotaX, figuraX, orden) + desvio,
    y: entre(flotaY, figuraY, orden) + desvio * 0.4,
    orden,
    espera,
  };
}

function alejarDelMouse(punto, x, y, orden, mouse) {
  const distanciaX = x - mouse.x;
  const distanciaY = y - mouse.y;
  const distancia = Math.hypot(distanciaX, distanciaY);
  let empujeX = 0;
  let empujeY = 0;

  if (distancia > 0 && distancia < DISTANCIA_MOUSE) {
    // Los puntos ya ordenados se mueven menos, para que la figura se siga leyendo.
    const fuerza = (1 - distancia / DISTANCIA_MOUSE) * (46 - 30 * orden);
    empujeX = (distanciaX / distancia) * fuerza;
    empujeY = (distanciaY / distancia) * fuerza;
  }
  punto.empujeX += (empujeX - punto.empujeX) * 0.14;
  punto.empujeY += (empujeY - punto.empujeY) * 0.14;
}
