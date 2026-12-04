import { NextResponse } from 'next/server';

interface NotifyPayload {
  toEmail: string;
  couponTitle: string;
  couponDescription?: string;
  redeemedByName: string;
  redeemedAt: string;
  redemptionNote?: string;
  relationshipLabel: 'TUYO (creado por vos)' | 'RECIBIDO / PARA VOS';
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as NotifyPayload;

    if (!body.toEmail || !body.couponTitle) {
      return NextResponse.json({ error: 'Faltan datos obligatorios.' }, { status: 400 });
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        sent: false,
        reason: 'RESEND_API_KEY no configurada todavía.',
      });
    }

    const fromAddress = process.env.RESEND_FROM_EMAIL || 'Cuponera <onboarding@resend.dev>';
    const formattedDate = new Date(body.redeemedAt).toLocaleString('es-AR', {
      dateStyle: 'short',
      timeStyle: 'short',
    });

    const htmlBody = `
      <div style="font-family: sans-serif; line-height: 1.5; color: #0f172a;">
        <h2>🎟️ Canjearon un cupón en Cuponera Parejas</h2>
        <p><strong>Cupón:</strong> ${body.couponTitle}</p>
        ${body.couponDescription ? `<p><strong>Detalle:</strong> ${body.couponDescription}</p>` : ''}
        <p><strong>Tipo de cupón:</strong> ${body.relationshipLabel}</p>
        <p><strong>Canjeado por:</strong> ${body.redeemedByName}</p>
        <p><strong>Fecha y hora:</strong> ${formattedDate}</p>
        ${body.redemptionNote ? `<p><strong>Nota / reacción:</strong> "${body.redemptionNote}"</p>` : ''}
      </div>
    `;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [body.toEmail],
        subject: `Canjearon un cupón (${body.relationshipLabel}): ${body.couponTitle}`,
        html: htmlBody,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ sent: false, error: errText }, { status: 502 });
    }

    return NextResponse.json({ sent: true });
  } catch (err) {
    console.error('Error enviando notificación de canje:', err);
    return NextResponse.json({ error: 'Error interno al notificar.' }, { status: 500 });
  }
}