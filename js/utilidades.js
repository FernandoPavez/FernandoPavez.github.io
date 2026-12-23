// Funciones que comparten todas las animaciones.

// Los mismos colores de styles.css.
const COLOR = {
  azul: '#1f4fa3',
  medio: '#6f93cf',
  claro: '#a9c0e6',
  tinta: '#172033',
  texto: '#475569',
};

const VUELTA_COMPLETA = Math.PI * 2;

function limitar(numero) {
  return Math.min(1, Math.max(0, numero));
}

// Dice qué parte del camino entre inicio y fin se ha recorrido, de 0 a 1.
function tramo(valor, inicio, fin) {
  return limitar((valor - inicio) / (fin - inicio));
}

// Parte lento, acelera y termina lento.
function suavizar(avance) {
  if (avance < 0.5) {
    return 4 * avance ** 3;
  }
  return 1 - (-2 * avance + 2) ** 3 / 2;
}

function entre(inicio, fin, avance) {
  return inicio + (fin - inicio) * avance;
}

// Hace que cada elemento parta un poco después que otro. El retraso va de 0 a 1.
function avanceEscalonado(avance, retraso, desfase = 0.4) {
  return suavizar(limitar(avance * (1 + desfase) - retraso * desfase));
}

// Números al azar que se repiten igual en cada visita, a diferencia de Math.random().
function crearAzar(semilla) {
  let actual = semilla;
  return () => {
    actual = (actual * 16807) % 2147483647;
    return actual / 2147483647;
  };
}

function mezclar(lista, azar) {
  for (let i = lista.length - 1; i > 0; i--) {
    const otro = Math.floor(azar() * (i + 1));
    [lista[i], lista[otro]] = [lista[otro], lista[i]];
  }
  return lista;
}

// Ajusta el canvas a la pantalla sin que se vea borroso en pantallas de alta densidad.
function ajustarCanvas(canvas, pincel, ancho, alto) {
  const densidad = Math.min(devicePixelRatio || 1, 2);
  canvas.width = ancho * densidad;
  canvas.height = alto * densidad;
  pincel.setTransform(densidad, 0, 0, densidad, 0, 0);
}

function dibujarPunto(pincel, x, y, radio, color, opacidad = 1) {
  if (radio <= 0.1 || opacidad <= 0.01) {
    return;
  }
  pincel.globalAlpha = opacidad;
  pincel.fillStyle = color;
  pincel.beginPath();
  pincel.arc(x, y, radio, 0, VUELTA_COMPLETA);
  pincel.fill();
  pincel.globalAlpha = 1;
}
