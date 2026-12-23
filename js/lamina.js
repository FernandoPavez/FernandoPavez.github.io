// Base de las animaciones de ClientFind, Monitor y Salud.
//
// armar(ancho, alto) calcula los datos del dibujo cada vez que cambia el tamaño.
// dibujar(pincel, avance, datos, medidas) pinta un cuadro. El avance va de 0, cuando
// el canvas se asoma en la pantalla, a 1, cuando queda centrado.
// Con siempreActiva sigue moviéndose aunque no haya scroll.
function animarLamina({ id, armar, dibujar, siempreActiva = false }) {
  const canvas = document.getElementById(id);
  const pincel = canvas.getContext('2d');
  let ancho = 0;
  let alto = 0;
  let datos = null;
  let avance = null;
  let estaVisible = false;
  let cuadroPedido = 0;

  function avanceSegunScroll() {
    const comienzo = innerHeight * 0.92;
    const centrado = Math.max(innerHeight * 0.1, (innerHeight - alto) / 2);
    return tramo(canvas.getBoundingClientRect().top, comienzo, centrado);
  }

  function dibujarCuadro(milisegundos) {
    cuadroPedido = 0;
    if (!ancho || !estaVisible) {
      return;
    }

    const meta = avanceSegunScroll();
    if (avance === null) {
      avance = meta;
    }
    avance += (meta - avance) * 0.13;
    if (Math.abs(meta - avance) < 0.001) {
      avance = meta;
    }

    pincel.clearRect(0, 0, ancho, alto);
    dibujar(pincel, avance, datos, { ancho, alto, segundos: milisegundos / 1000 });
    if (siempreActiva || avance !== meta) {
      pedirCuadro();
    }
  }

  function pedirCuadro() {
    if (estaVisible && !cuadroPedido) {
      cuadroPedido = requestAnimationFrame(dibujarCuadro);
    }
  }

  new ResizeObserver(() => {
    if (canvas.clientWidth === ancho && canvas.clientHeight === alto) {
      return;
    }
    ancho = canvas.clientWidth;
    alto = canvas.clientHeight;
    ajustarCanvas(canvas, pincel, ancho, alto);
    datos = armar(ancho, alto);
    pedirCuadro();
  }).observe(canvas);

  // Fuera de la pantalla no se dibuja nada.
  new IntersectionObserver(([entrada]) => {
    estaVisible = entrada.isIntersecting;
    pedirCuadro();
  }).observe(canvas);

  addEventListener('scroll', pedirCuadro, { passive: true });
}
