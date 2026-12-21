// Recibe el formulario de contacto de VDM.
// 1) Guarda cada mensaje en el almacenamiento privado de Vercel (Blob), para que ninguno se pierda.
// 2) Si existen RESEND_API_KEY y VDM_CORREO, además manda un aviso por correo.
import { revisarMensaje, rutaMensaje, textoCorreo } from './_lib/contacto.js';

const json = (cuerpo, status = 200) =>
  Response.json(cuerpo, { status, headers: { 'Cache-Control': 'no-store' } });

async function leerDatos(request) {
  const tipo = request.headers.get('content-type') || '';
  if (tipo.includes('application/json')) return await request.json();
  const form = await request.formData();
  return Object.fromEntries(form.entries());
}

async function guardar(registro) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return false;
  const { put } = await import('@vercel/blob');
  await put(rutaMensaje(registro), JSON.stringify(registro, null, 2), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
  });
  return true;
}

async function avisarPorCorreo(registro) {
  const { RESEND_API_KEY, VDM_CORREO, VDM_REMITENTE } = process.env;
  if (!RESEND_API_KEY || !VDM_CORREO) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: VDM_REMITENTE || 'VDM <onboarding@resend.dev>',
      to: [VDM_CORREO],
      subject: `Nuevo mensaje de ${registro.negocio}`,
      text: textoCorreo(registro),
    }),
  });
  if (!res.ok) throw new Error(`Correo no enviado (${res.status})`);
  return true;
}

export async function POST(request) {
  let datos;
  try {
    datos = await leerDatos(request);
  } catch {
    return json({ ok: false, error: 'No se pudo leer el formulario.' }, 400);
  }

  const revision = revisarMensaje(datos);
  if (revision.bot) return json({ ok: true }); // a los bots no se les avisa
  if (revision.errores) return json({ ok: false, errores: revision.errores }, 422);

  const { registro } = revision;
  const [guardado, correo] = await Promise.allSettled([guardar(registro), avisarPorCorreo(registro)]);
  const seGuardo = guardado.status === 'fulfilled' && guardado.value;
  const seEnvio = correo.status === 'fulfilled' && correo.value;
  if (guardado.status === 'rejected') console.error('contacto: no se guardó', guardado.reason);
  if (correo.status === 'rejected') console.error('contacto: no se mandó el correo', correo.reason);

  if (!seGuardo && !seEnvio) {
    console.error('contacto: mensaje sin destino', { negocio: registro.negocio, recibido: registro.recibido });
    return json({ ok: false, error: 'No se pudo enviar tu mensaje. Intenta de nuevo en un momento.' }, 503);
  }
  return json({ ok: true });
}
