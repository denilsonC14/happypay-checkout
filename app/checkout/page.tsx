"use client";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

// ---------- tipos ----------
interface CartItem {
  nombre: string;
  cantidad: number;
  precio: number;
  cuota: number;
}

type Stage = "form" | "processing" | "success" | "error";

// ---------- helpers ----------
function parseCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try { return JSON.parse(decodeURIComponent(raw)); } catch { return []; }
}

// ---------- componente principal ----------
function CheckoutInner() {
  const params = useSearchParams();
  const phone   = params.get("phone")   ?? "";
  const cartRaw = params.get("cart")    ?? "";
  const items   = parseCart(cartRaw);

  const totalPrecio = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const totalCuota  = items.reduce((s, i) => s + i.cuota  * i.cantidad, 0);

  const [stage, setStage]   = useState<Stage>("form");
  const [nombre, setNombre] = useState("");
  const [cedula, setCedula] = useState("");
  const [cardNum, setCardNum] = useState("");
  const [expiry, setExpiry]   = useState("");
  const [cvv, setCvv]         = useState("");
  const [errors, setErrors]   = useState<Record<string, string>>({});
  const [timer, setTimer]     = useState(1440); // 24h en minutos

  // Countdown
  useEffect(() => {
    if (stage !== "form") return;
    const t = setInterval(() => setTimer(v => Math.max(0, v - 1)), 60000);
    return () => clearInterval(t);
  }, [stage]);

  const formatTimer = () => {
    const h = Math.floor(timer / 60);
    const m = timer % 60;
    return `${h}h ${m.toString().padStart(2, "0")}m`;
  };

  const formatCard = (v: string) =>
    v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();

  const formatExpiry = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 4);
    return d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d;
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!nombre.trim())               e.nombre = "Ingresa tu nombre completo";
    if (cedula.length !== 10)         e.cedula = "La cédula debe tener 10 dígitos";
    if (cardNum.replace(/\s/g, "").length !== 16) e.cardNum = "Número de tarjeta inválido";
    if (expiry.length !== 5)          e.expiry = "Fecha inválida (MM/AA)";
    if (cvv.length < 3)               e.cvv    = "CVV inválido";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handlePay = async () => {
    if (!validate()) return;
    setStage("processing");

    try {
      const res = await fetch("/api/confirm-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          nombre,
          cedula,
          items,
          totalPrecio,
          totalCuota,
        }),
      });

      if (res.ok) {
        setStage("success");
      } else {
        setStage("error");
      }
    } catch {
      setStage("error");
    }
  };

  // -------- pantalla: procesando --------
  if (stage === "processing") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="text-center space-y-6 fade-up">
          <div className="relative inline-flex items-center justify-center w-20 h-20">
            <div className="spinner" style={{ width: 48, height: 48, borderWidth: 3 }} />
          </div>
          <div>
            <p className="font-display text-2xl text-[var(--hp-dark)]">Procesando pago…</p>
            <p className="text-[var(--hp-gray)] mt-1 text-sm">No cierres esta ventana</p>
          </div>
        </div>
      </div>
    );
  }

  // -------- pantalla: éxito --------
  if (stage === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--hp-green-light)] px-4">
        <div className="bg-white rounded-3xl shadow-xl p-10 max-w-md w-full text-center space-y-6 fade-up">
          <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-full bg-[var(--hp-green)] pulse-ring mx-auto">
            <svg viewBox="0 0 40 40" fill="none" className="w-10 h-10">
              <path d="M10 20 L17 27 L30 13" stroke="white" strokeWidth="3"
                strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray="100" strokeDashoffset="0"
                style={{ animation: "checkDraw 0.5s 0.2s ease both" }} />
            </svg>
          </div>
          <div>
            <h1 className="font-display text-3xl text-[var(--hp-dark)]">¡Pago exitoso!</h1>
            <p className="text-[var(--hp-gray)] mt-2">
              Hola <strong>{nombre}</strong>, tu pedido fue confirmado.
            </p>
          </div>
          <div className="bg-[var(--hp-green-light)] rounded-2xl p-4 text-left space-y-2">
            {items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-[var(--hp-dark)]">{item.nombre} x{item.cantidad}</span>
                <span className="font-medium">${(item.precio * item.cantidad).toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t border-[var(--hp-border)] pt-2 flex justify-between font-semibold">
              <span>Total pagado</span>
              <span className="text-[var(--hp-green)]">${totalPrecio.toFixed(2)}</span>
            </div>
          </div>
          <p className="text-xs text-[var(--hp-gray)]">
            📱 Recibirás la confirmación por WhatsApp al <strong>{phone || "tu número"}</strong>
          </p>
          <div className="bg-[var(--hp-dark)] rounded-2xl p-4 text-white text-sm">
            <p className="font-semibold">📦 ¿Qué sigue?</p>
            <p className="mt-1 text-white/70">Tu asesor HappyPay se contactará en las próximas 2 horas para coordinar la entrega.</p>
          </div>
        </div>
      </div>
    );
  }

  // -------- pantalla: error --------
  if (stage === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50 px-4">
        <div className="bg-white rounded-3xl shadow-xl p-10 max-w-md w-full text-center space-y-6 fade-up">
          <div className="text-5xl">❌</div>
          <h1 className="font-display text-2xl text-[var(--hp-dark)]">Pago no procesado</h1>
          <p className="text-[var(--hp-gray)] text-sm">Hubo un error al procesar tu pago. Verifica tus datos e intenta de nuevo.</p>
          <button onClick={() => setStage("form")}
            className="w-full py-3 rounded-xl bg-[var(--hp-dark)] text-white font-medium">
            Intentar de nuevo
          </button>
        </div>
      </div>
    );
  }

  // -------- pantalla: formulario --------
  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 px-4">
      <div className="max-w-lg mx-auto space-y-5">

        {/* Header */}
        <div className="fade-up-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[var(--hp-green)] flex items-center justify-center">
              <span className="text-white text-sm font-bold">H</span>
            </div>
            <span className="font-display text-lg text-[var(--hp-dark)]">HappyPay</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-[var(--hp-gray)] bg-white border border-[var(--hp-border)] rounded-full px-3 py-1">
            <span>⏱</span>
            <span>Expira en <strong>{formatTimer()}</strong></span>
          </div>
        </div>

        {/* Resumen del pedido */}
        <div className="fade-up-1 bg-white rounded-2xl border border-[var(--hp-border)] overflow-hidden">
          <div className="px-5 py-3 bg-[var(--hp-green-light)] border-b border-[var(--hp-border)]">
            <p className="text-xs font-semibold text-[var(--hp-green)] uppercase tracking-wider">Tu pedido</p>
          </div>
          <div className="p-5 space-y-3">
            {items.length > 0 ? items.map((item, i) => (
              <div key={i} className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-sm text-[var(--hp-dark)]">{item.nombre}</p>
                  <p className="text-xs text-[var(--hp-gray)]">Cantidad: {item.cantidad} · Cuota ${item.cuota.toFixed(2)}/sem</p>
                </div>
                <span className="font-semibold text-sm">${(item.precio * item.cantidad).toFixed(2)}</span>
              </div>
            )) : (
              <p className="text-sm text-[var(--hp-gray)]">Samsung Galaxy A25 x1 — $299.00</p>
            )}
            <div className="border-t border-[var(--hp-border)] pt-3 space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--hp-gray)]">Total a pagar</span>
                <span className="font-bold text-[var(--hp-dark)] text-base">${totalPrecio > 0 ? totalPrecio.toFixed(2) : "299.00"}</span>
              </div>
              <div className="flex justify-between text-xs text-[var(--hp-gray)]">
                <span>Cuota semanal</span>
                <span>${totalCuota > 0 ? totalCuota.toFixed(2) : "12.00"}/sem</span>
              </div>
            </div>
          </div>
        </div>

        {/* Datos personales */}
        <div className="fade-up-2 bg-white rounded-2xl border border-[var(--hp-border)] p-5 space-y-4">
          <p className="text-xs font-semibold text-[var(--hp-gray)] uppercase tracking-wider">Datos personales</p>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--hp-dark)]">Nombre completo</label>
            <input value={nombre} onChange={e => setNombre(e.target.value)}
              placeholder="Ej: Juan Pérez López"
              className={`w-full border rounded-xl px-4 py-3 text-sm outline-none transition
                ${errors.nombre ? "border-red-400 bg-red-50" : "border-[var(--hp-border)] focus:border-[var(--hp-green)]"}`} />
            {errors.nombre && <p className="text-red-500 text-xs">{errors.nombre}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--hp-dark)]">Cédula de identidad</label>
            <input value={cedula} onChange={e => setCedula(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="0000000000"
              className={`w-full border rounded-xl px-4 py-3 text-sm outline-none transition
                ${errors.cedula ? "border-red-400 bg-red-50" : "border-[var(--hp-border)] focus:border-[var(--hp-green)]"}`} />
            {errors.cedula && <p className="text-red-500 text-xs">{errors.cedula}</p>}
          </div>
        </div>

        {/* Datos de tarjeta */}
        <div className="fade-up-3 bg-white rounded-2xl border border-[var(--hp-border)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[var(--hp-gray)] uppercase tracking-wider">Pago con tarjeta</p>
            <div className="flex gap-1.5">
              {["VISA","MC","AMEX"].map(b => (
                <span key={b} className="text-[9px] font-bold border border-[var(--hp-border)] rounded px-1.5 py-0.5 text-[var(--hp-gray)]">{b}</span>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--hp-dark)]">Número de tarjeta</label>
            <input value={cardNum} onChange={e => setCardNum(formatCard(e.target.value))}
              placeholder="0000 0000 0000 0000" maxLength={19}
              className={`w-full border rounded-xl px-4 py-3 text-sm font-mono outline-none transition
                ${errors.cardNum ? "border-red-400 bg-red-50" : "border-[var(--hp-border)] focus:border-[var(--hp-green)]"}`} />
            {errors.cardNum && <p className="text-red-500 text-xs">{errors.cardNum}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--hp-dark)]">Fecha expiración</label>
              <input value={expiry} onChange={e => setExpiry(formatExpiry(e.target.value))}
                placeholder="MM/AA" maxLength={5}
                className={`w-full border rounded-xl px-4 py-3 text-sm outline-none transition
                  ${errors.expiry ? "border-red-400 bg-red-50" : "border-[var(--hp-border)] focus:border-[var(--hp-green)]"}`} />
              {errors.expiry && <p className="text-red-500 text-xs">{errors.expiry}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--hp-dark)]">CVV</label>
              <input value={cvv} onChange={e => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="•••" maxLength={4} type="password"
                className={`w-full border rounded-xl px-4 py-3 text-sm outline-none transition
                  ${errors.cvv ? "border-red-400 bg-red-50" : "border-[var(--hp-border)] focus:border-[var(--hp-green)]"}`} />
              {errors.cvv && <p className="text-red-500 text-xs">{errors.cvv}</p>}
            </div>
          </div>
        </div>

        {/* Botón pagar */}
        <div className="fade-up-4 space-y-3 pb-8">
          <button onClick={handlePay}
            className="w-full py-4 rounded-2xl font-semibold text-white text-base transition-all active:scale-[0.98]"
            style={{ background: "linear-gradient(135deg, var(--hp-green) 0%, var(--hp-green-dark) 100%)" }}>
            💳 Pagar ${totalPrecio > 0 ? totalPrecio.toFixed(2) : "299.00"}
          </button>
          <p className="text-center text-xs text-[var(--hp-gray)] flex items-center justify-center gap-1">
            <span>🔒</span> Pago seguro cifrado con SSL
          </p>
        </div>

      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="spinner" style={{width:40,height:40,borderWidth:3}} /></div>}>
      <CheckoutInner />
    </Suspense>
  );
}
