// Reglas del formulario de contacto de VDM.
// Funciones puras: no tocan red ni almacenamiento, así se pueden probar solas.

export const LIMITES = { nombre: 80, negocio: 120, contacto: 120, mensaje: 2000 };
export const CAMPO_TRAMPA = 'sitio_web'; // campo oculto: solo los bots lo llenan

const limpiar = (v) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();

const pareceCorreo = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const pareceTelefono = (v) => {
  if (!/^[\d\s()+.-]+$/.test(v)) return false;
  const digitos = v.replace(/\D/g, '');
  return digitos.length >= 10 && digitos.length <= 15;
};

// Devuelve { bot: true } si cayó en la trampa, { errores: {...} } si faltan datos,
// o { registro } listo para guardarse.
export function revisarMensaje(datos, ahora = new Date()) {
  const d = datos && typeof datos === 'object' ? datos : {};
  if (limpiar(d[CAMPO_TRAMPA])) return { bot: true };

  const r = {
    nombre: limpiar(d.nombre),
    negocio: limpiar(d.negocio),
    contacto: limpiar(d.contacto),
    mensaje: limpiar(d.mensaje),
  };

  const errores = {};
  if (!r.nombre) errores.nombre = 'Escribe tu nombre.';
  if (!r.negocio) errores.negocio = 'Escribe el nombre de tu negocio.';
  if (!r.contacto) errores.contacto = 'Déjanos un teléfono o correo para responderte.';
  else if (!pareceCorreo(r.contacto) && !pareceTelefono(r.contacto)) errores.contacto = 'Revisa el teléfono o correo.';
  if (!r.mensaje) errores.mensaje = 'Escribe tu mensaje.';
  for (const [campo, max] of Object.entries(LIMITES)) {
    if (r[campo].length > max && !errores[campo]) errores[campo] = `Máximo ${max} caracteres.`;
  }
  if (Object.keys(errores).length) return { errores };

  return { registro: { ...r, recibido: ahora.toISOString() } };
}

// Nombre del archivo donde se guarda: ordena por fecha y no se repite.
export function rutaMensaje(registro, azar = Math.random().toString(36).slice(2, 8)) {
  const fecha = registro.recibido.replace(/[:.]/g, '-');
  return `mensajes/${fecha}-${azar}.json`;
}

// Texto del correo de aviso, para cuando VDM tenga su correo.
export function textoCorreo(r) {
  return [
    `Nombre: ${r.nombre}`,
    `Negocio: ${r.negocio}`,
    `Contacto: ${r.contacto}`,
    `Recibido: ${r.recibido}`,
    '',
    r.mensaje,
  ].join('\n');
}
