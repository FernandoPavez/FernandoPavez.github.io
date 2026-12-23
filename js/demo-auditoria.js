// Demostración de la auditoría de SalaAbierta.
// Todo ocurre en el navegador: no se guarda ni se envía nada.

const NOTA_MINIMA = 1;
const NOTA_MAXIMA = 7;

const formulario = document.querySelector('#form-nota');
const campoNota = document.querySelector('#nota');
const aviso = document.querySelector('#aviso');
const tablaAuditoria = document.querySelector('#auditoria');
const botonBorrar = document.querySelector('#borrar');

let notaActual = '5,2';

function mostrarAviso(texto, esError = false) {
  aviso.textContent = texto;
  aviso.classList.toggle('error', esError);
  campoNota.setAttribute('aria-invalid', String(esError));
}

// Acepta "6", "6,3" o "6.3" y devuelve siempre "6,3". Si no es una nota válida, devuelve null.
function leerNota(texto) {
  const conPunto = texto.trim().replace(',', '.');
  const tieneFormatoDeNota = /^\d(\.\d)?$/.test(conPunto);
  const numero = Number(conPunto);

  if (!tieneFormatoDeNota || numero < NOTA_MINIMA || numero > NOTA_MAXIMA) {
    return null;
  }
  return numero.toFixed(1).replace('.', ',');
}

function horaActual() {
  return new Date().toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function registrarCambio(notaAnterior, notaNueva) {
  const fila = tablaAuditoria.insertRow(0);
  fila.className = 'nueva';

  for (const dato of [horaActual(), 'Tú', notaAnterior, notaNueva]) {
    fila.insertCell().textContent = dato;
  }
}

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const notaNueva = leerNota(campoNota.value);

  if (notaNueva === null) {
    mostrarAviso('Esa nota no es válida. Escribe un número entre 1,0 y 7,0, con un decimal.', true);
    campoNota.focus();
    return;
  }

  campoNota.value = notaNueva;
  if (notaNueva === notaActual) {
    mostrarAviso('La nota no cambió, así que no hay nada que registrar.');
    return;
  }

  registrarCambio(notaActual, notaNueva);
  notaActual = notaNueva;
  mostrarAviso(`Guardado: la nota ahora es ${notaNueva} y el cambio quedó registrado.`);
});

botonBorrar.addEventListener('click', () => {
  mostrarAviso('No se puede: el registro de auditoría no se edita ni se borra.');
});
