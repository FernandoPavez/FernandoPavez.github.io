// Convierte textos, líneas y marcos en listas de puntos {x, y}.

// Dibuja en un canvas que no se ve y anota un punto en cada lugar donde quedó tinta.
function puntosDesdeDibujo(ancho, alto, separacion, azar, dibujar) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(ancho);
  canvas.height = Math.ceil(alto);

  const pincel = canvas.getContext('2d', { willReadFrequently: true });
  pincel.textAlign = 'center';
  pincel.textBaseline = 'middle';
  dibujar(pincel);

  const pixeles = pincel.getImageData(0, 0, canvas.width, canvas.height).data;
  const puntos = [];
  for (let y = separacion / 2; y < alto; y += separacion) {
    for (let x = separacion / 2; x < ancho; x += separacion) {
      const pixel = Math.floor(y) * canvas.width + Math.floor(x);
      // Cada píxel ocupa cuatro valores: rojo, verde, azul y opacidad.
      const opacidad = pixeles[pixel * 4 + 3];
      if (opacidad > 110) {
        puntos.push({ x, y });
      }
    }
  }
  return mezclar(puntos, azar);
}

function puntosDeLinea(desdeX, hastaX, y, separacion) {
  const puntos = [];
  for (let x = desdeX; x <= hastaX; x += separacion) {
    puntos.push({ x, y });
  }
  return puntos;
}

// Rectángulo de esquinas redondeadas, recorrido en el sentido del reloj desde arriba a la izquierda.
function puntosDeMarco(ancho, alto, radio, separacion) {
  const largoX = ancho - 2 * radio;
  const largoY = alto - 2 * radio;
  const lados = [
    { x: radio, y: 0, haciaX: 1, haciaY: 0, largo: largoX, esquina: { x: ancho - radio, y: radio, angulo: -90 } },
    { x: ancho, y: radio, haciaX: 0, haciaY: 1, largo: largoY, esquina: { x: ancho - radio, y: alto - radio, angulo: 0 } },
    { x: ancho - radio, y: alto, haciaX: -1, haciaY: 0, largo: largoX, esquina: { x: radio, y: alto - radio, angulo: 90 } },
    { x: 0, y: alto - radio, haciaX: 0, haciaY: -1, largo: largoY, esquina: { x: radio, y: radio, angulo: 180 } },
  ];
  const puntosPorEsquina = Math.round((radio * Math.PI) / 2 / separacion);
  const puntos = [];

  for (const { x, y, haciaX, haciaY, largo, esquina } of lados) {
    const puntosPorLado = Math.round(largo / separacion);
    for (let i = 0; i < puntosPorLado; i++) {
      const distancia = (largo * i) / puntosPorLado;
      puntos.push({ x: x + haciaX * distancia, y: y + haciaY * distancia });
    }
    for (let i = 0; i < puntosPorEsquina; i++) {
      const angulo = ((esquina.angulo + (90 * i) / puntosPorEsquina) * Math.PI) / 180;
      puntos.push({
        x: esquina.x + Math.cos(angulo) * radio,
        y: esquina.y + Math.sin(angulo) * radio,
      });
    }
  }
  return puntos;
}
