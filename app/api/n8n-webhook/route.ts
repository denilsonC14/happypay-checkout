import { NextRequest, NextResponse } from "next/server";

// Este endpoint recibe notificaciones de n8n
// y puede usarse para registrar pedidos, actualizar estado, etc.
export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    console.log("📦 Pedido recibido desde n8n:", JSON.stringify(data, null, 2));

    // Aquí puedes guardar en DB, enviar email, etc.
    // Por ahora solo confirmamos recepción

    return NextResponse.json({
      received: true,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}

export async function GET() {
  return NextResponse.json({ status: "HappyPay Webhook activo ✅" });
}
