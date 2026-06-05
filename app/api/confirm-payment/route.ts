import { NextRequest, NextResponse } from "next/server";

const WHATSAPP_TOKEN   = process.env.WHATSAPP_TOKEN   ?? "";
const WHATSAPP_PHONE_ID = process.env.WHATSAPP_PHONE_ID ?? "1150045561515853";
const N8N_WEBHOOK_URL  = process.env.N8N_WEBHOOK_URL  ?? "";

interface CartItem {
  nombre: string;
  cantidad: number;
  precio: number;
  cuota: number;
}

interface PaymentBody {
  phone: string;
  nombre: string;
  cedula: string;
  items: CartItem[];
  totalPrecio: number;
  totalCuota: number;
}

// Envía mensaje de confirmación directo vía WhatsApp Business API
async function sendWhatsAppConfirmation(body: PaymentBody) {
  const resumen = body.items.map(i =>
    `• ${i.nombre} x${i.cantidad} → $${(i.precio * i.cantidad).toFixed(2)}`
  ).join("\n");

  const mensaje =
    `✅ *¡Pago confirmado, ${body.nombre}!*\n\n` +
    `📋 *Resumen de tu pedido:*\n${resumen}\n\n` +
    `💰 *Total pagado:* $${Number(body.totalPrecio).toFixed(2)}\n` +
    `📅 *Cuota semanal:* $${Number(body.totalCuota).toFixed(2)}/sem\n\n` +
    `📦 Un asesor se contactará contigo en las próximas 2 horas para coordinar la entrega.\n\n` +
    `_Gracias por confiar en HappyPay Ecuador_ 🎉`;

  const url = `https://graph.facebook.com/v25.0/${WHATSAPP_PHONE_ID}/messages`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: body.phone,
      type: "text",
      text: { body: mensaje },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("WhatsApp API error:", err);
  }

  return res.ok;
}

// Notifica al webhook de n8n con los datos del pago (opcional)
async function notifyN8n(body: PaymentBody) {
  if (!N8N_WEBHOOK_URL) return;
  try {
    await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        evento: "pago_confirmado",
        ...body,
        timestamp: new Date().toISOString(),
      }),
    });
  } catch (e) {
    console.error("n8n webhook error:", e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: PaymentBody = await req.json();

    // Validaciones básicas del servidor
    if (!body.phone || !body.nombre || !body.cedula) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }

    // Simular procesamiento de pago (aquí integrarías Stripe, PayPhone, etc.)
    await new Promise(r => setTimeout(r, 2000));

    // Enviar confirmación por WhatsApp
    if (WHATSAPP_TOKEN) {
      await sendWhatsAppConfirmation(body);
    }

    // Notificar a n8n para registrar el pedido
    await notifyN8n(body);

    return NextResponse.json({
      success: true,
      mensaje: "Pago procesado correctamente",
      referencia: `HP-${Date.now()}`,
    });

  } catch (err) {
    console.error("Error procesando pago:", err);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
