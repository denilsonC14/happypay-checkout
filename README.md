# HappyPay Checkout

Página de pago simulado para el bot de WhatsApp de HappyPay Ecuador.

## Flujo completo

```
Cliente en WhatsApp
  → Selecciona productos → Bot genera link con carrito
  → Abre link en navegador → Llena formulario de pago
  → POST /api/confirm-payment
      → Simula pago (aquí integras pasarela real)
      → Envía mensaje WhatsApp de confirmación al cliente
      → Notifica n8n via webhook (opcional)
  → Pantalla de éxito
```

## Estructura

```
app/
├── checkout/page.tsx          # Página de pago (formulario + estados)
├── api/
│   ├── confirm-payment/       # Procesa el pago y notifica WhatsApp
│   └── n8n-webhook/           # Recibe notificaciones de n8n
└── globals.css
```

## Configuración

1. Copia `.env.example` a `.env.local`
2. Llena las variables de entorno
3. Despliega en Vercel

## Variables de entorno (Vercel)

| Variable | Descripción |
|---|---|
| `WHATSAPP_TOKEN` | Token Bearer de WhatsApp Business API |
| `WHATSAPP_PHONE_ID` | ID del número de WhatsApp Business |
| `N8N_WEBHOOK_URL` | URL del webhook en n8n para registrar pedidos |
| `NEXT_PUBLIC_APP_URL` | URL pública del proyecto |

## Generar el link desde n8n

En el nodo "Procesar botón carrito", cuando `botonId === 'confirmar_pedido'`,
genera el link así:

```js
const cartEncoded = encodeURIComponent(JSON.stringify(carrito));
const url = `https://TU_DOMINIO.vercel.app/checkout?phone=${from}&cart=${cartEncoded}`;
```

## Despliegue en Vercel

```bash
npm i -g vercel
vercel --prod
```

## Desarrollo local

```bash
npm install
npm run dev
# Abre http://localhost:3000/checkout
```

Para probar con carrito de ejemplo:
```
http://localhost:3000/checkout?phone=593XXXXXXXXX&cart=[{"nombre":"Samsung A25","cantidad":2,"precio":299,"cuota":12}]
```
