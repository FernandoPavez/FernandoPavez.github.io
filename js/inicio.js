// Enciende las animaciones, salvo que la persona haya pedido menos movimiento en su equipo
// o que la pantalla sea muy baja, como un celular acostado.

const menosMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
const ALTO_MINIMO = 480;

if (!menosMovimiento.matches && innerHeight >= ALTO_MINIMO) {
  // styles.css usa esta clase para mostrar los canvas. Sin ella, la página se lee completa y sin movimiento.
  document.documentElement.classList.add('animado');

  iniciarLibreta();
  animarMapa();
  animarRed();
  animarCruces();

  menosMovimiento.addEventListener('change', () => location.reload());
}
