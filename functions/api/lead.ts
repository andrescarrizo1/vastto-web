/**
 * Cloudflare Pages Function — POST /api/lead
 * Captación comercial segura con validación, honeypot antispam,
 * consentimiento Ley 25.326 y reenvío opcional a webhook CRM / Resend.
 */

interface LeadPayload {
  nombre?: string;
  empresa?: string;
  email?: string;
  telefono?: string;
  servicio?: string;
  mensaje?: string;
  origen?: string;
  consentimiento?: boolean;
  website_hp?: string; // honeypot antispam (debe llegar vacío)
}

interface Env {
  VASTTO_CRM_WEBHOOK_URL?: string;
  RESEND_API_KEY?: string;
  VASTTO_NOTIFY_EMAIL?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  try {
    const data = (await context.request.json()) as LeadPayload;

    // 1. Protección antispam (honeypot)
    if (data.website_hp && data.website_hp.trim().length > 0) {
      return new Response(JSON.stringify({ ok: true, delivery: 'FILTERED' }), { status: 200, headers });
    }

    const nombre = (data.nombre || '').trim();
    const empresa = (data.empresa || '').trim();
    const email = (data.email || '').trim().toLowerCase();
    const telefono = (data.telefono || '').trim();
    const servicio = (data.servicio || 'consultoria').trim();
    const mensaje = (data.mensaje || '').trim();
    const origen = (data.origen || '/contacto').trim();

    if (nombre.length < 2 || empresa.length < 2 || !EMAIL_RE.test(email) || mensaje.length < 10) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'Completá nombre, empresa, un email válido y una breve descripción de al menos 10 caracteres.',
        }),
        { status: 400, headers }
      );
    }

    const leadRecord = {
      id: `lead_${Date.now().toString(36)}`,
      received_at: new Date().toISOString(),
      nombre,
      empresa,
      email,
      telefono,
      servicio,
      mensaje,
      origen,
      consent_ley_25326: data.consentimiento !== false,
    };

    let deliveredVia: string[] = [];

    // 2. Reenvío opcional a webhook CRM (CUYOPROSPECT u otro) si está configurado en Cloudflare Pages
    if (context.env?.VASTTO_CRM_WEBHOOK_URL) {
      try {
        const wh = await fetch(context.env.VASTTO_CRM_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(leadRecord),
        });
        if (wh.ok) deliveredVia.push('CRM_WEBHOOK');
      } catch {
        // continúa a siguiente canal sin romper respuesta
      }
    }

    // 3. Notificación por email vía Resend si está configurado en Cloudflare Pages
    if (context.env?.RESEND_API_KEY) {
      try {
        const toEmail = context.env.VASTTO_NOTIFY_EMAIL || 'carrizo226@gmail.com';
        const rs = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${context.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'VASTTO Web <onboarding@resend.dev>',
            to: [toEmail],
            reply_to: email,
            subject: `[Lead VASTTO] ${empresa} — ${nombre} (${servicio})`,
            text: `Nuevo lead desde ${origen}\n\nNombre: ${nombre}\nEmpresa: ${empresa}\nEmail: ${email}\nTeléfono: ${telefono || 'N/D'}\nServicio: ${servicio}\n\nMensaje:\n${mensaje}\n\nRef: ${leadRecord.id}`,
          }),
        });
        if (rs.ok) deliveredVia.push('EMAIL_RESEND');
      } catch {
        // continúa
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        lead_id: leadRecord.id,
        delivered_via: deliveredVia,
        direct_channel_recommended: deliveredVia.length === 0,
        message:
          deliveredVia.length > 0
            ? 'Solicitud recibida correctamente. Andrés Carrizo te responderá en menos de 24 horas hábiles.'
            : 'Solicitud validada correctamente. Para garantizar atención inmediata mientras se activa el webhook de correo, podés confirmar el envío en 1 clic por WhatsApp o correo directo.',
      }),
      { status: 200, headers }
    );
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: 'Formato de solicitud inválido.' }),
      { status: 400, headers }
    );
  }
};
