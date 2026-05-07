"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { useLanguage } from "@/components/LanguageProvider";
import { buildPaymentSessionKey, type PaymentGatewaySession } from "@/lib/payment";
import { formatCityLabel, formatCurrency } from "@/lib/stays";

type Props = {
  sessionId: string;
};

type LoadState = "loading" | "ready" | "missing";
type PaymentState = "idle" | "processing" | "paid";

const PAYMENT_METHODS = [
  { id: "vnpay", label: "VNPay", detailVi: "Thanh toán qua mã QR hoặc tài khoản ngân hàng.", detailEn: "Pay by QR code or bank account." },
  { id: "momo", label: "MoMo", detailVi: "Chuyển sang ví điện tử MoMo.", detailEn: "Continue with the MoMo wallet." },
  { id: "card", label: "Thẻ quốc tế", detailVi: "Visa, Mastercard hoặc JCB.", detailEn: "Visa, Mastercard, or JCB." }
];

export function PaymentGatewayClient({ sessionId }: Props) {
  const { language } = useLanguage();
  const [session, setSession] = useState<PaymentGatewaySession | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [selectedMethod, setSelectedMethod] = useState(PAYMENT_METHODS[0].id);
  const [paymentState, setPaymentState] = useState<PaymentState>("idle");

  const copy = language === "vi"
    ? {
        loading: "Đang mở cổng thanh toán...",
        missingTitle: "Không tìm thấy phiên thanh toán",
        missingBody: "Phiên thanh toán có thể đã hết hạn hoặc trang được mở trực tiếp. Hãy kiểm tra lại lịch sử đặt phòng.",
        backHome: "Về trang khám phá",
        history: "Xem lịch sử đặt phòng",
        eyebrow: "Cổng thanh toán",
        title: "Hoàn tất thanh toán đặt phòng",
        subtitle: "Đây là gateway mô phỏng để kiểm thử luồng. Khi tích hợp nhà cung cấp thật, trang này là điểm chuyển tiếp sang VNPay, MoMo hoặc Stripe.",
        bookingSummary: "Tóm tắt đặt phòng",
        stay: "Chỗ lưu trú",
        stayPeriod: "Kỳ lưu trú",
        confirmationIds: "Mã xác nhận",
        roomBreakdown: "Phòng đã chọn",
        services: "Dịch vụ mua thêm",
        noServices: "Không có dịch vụ bổ sung.",
        capacity: (count?: number) => typeof count === "number" ? `Đáp ứng tối đa ${count} khách` : "Sức chứa đã xác nhận",
        chooseMethod: "Chọn phương thức thanh toán",
        amountDue: "Số tiền cần thanh toán",
        payNow: "Thanh toán ngay",
        processing: "Đang xử lý thanh toán...",
        paidTitle: "Thanh toán mô phỏng thành công",
        paidBody: "Booking đã được backend xác nhận và phiên thanh toán đã hoàn tất trong môi trường thử nghiệm.",
        status: "Trạng thái booking"
      }
    : {
        loading: "Opening payment gateway...",
        missingTitle: "Payment session not found",
        missingBody: "The payment session may have expired or this page was opened directly. Check your booking history.",
        backHome: "Back to discover",
        history: "Open booking history",
        eyebrow: "Payment Gateway",
        title: "Complete your reservation payment",
        subtitle: "This is a simulated gateway for testing the flow. Once a real provider is configured, this page can hand off to VNPay, MoMo, or Stripe.",
        bookingSummary: "Booking summary",
        stay: "Stay",
        stayPeriod: "Stay period",
        confirmationIds: "Confirmation IDs",
        roomBreakdown: "Selected rooms",
        services: "Extra services",
        noServices: "No extra services.",
        capacity: (count?: number) => typeof count === "number" ? `Covers up to ${count} guests` : "Confirmed capacity",
        chooseMethod: "Choose payment method",
        amountDue: "Amount due",
        payNow: "Pay now",
        processing: "Processing payment...",
        paidTitle: "Simulated payment complete",
        paidBody: "The booking has been confirmed by the backend and the payment session is complete in the test environment.",
        status: "Booking status"
      };

  useEffect(() => {
    if (!sessionId) {
      setLoadState("missing");
      return;
    }

    try {
      const rawSession = sessionStorage.getItem(buildPaymentSessionKey(sessionId));
      if (!rawSession) {
        setLoadState("missing");
        return;
      }

      setSession(JSON.parse(rawSession) as PaymentGatewaySession);
      setLoadState("ready");
    } catch {
      setLoadState("missing");
    }
  }, [sessionId]);

  const handlePayment = () => {
    if (!session || paymentState !== "idle") {
      return;
    }

    setPaymentState("processing");
    window.setTimeout(() => {
      setPaymentState("paid");
    }, 700);
  };

  if (loadState === "loading") {
    return (
      <main className="min-h-screen bg-[#f5fbfa] text-slate-900">
        <TopBar />
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-10">
          <div className="rounded-[2rem] bg-white p-6 text-slate-600 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
            {copy.loading}
          </div>
        </div>
      </main>
    );
  }

  if (loadState === "missing" || !session) {
    return (
      <main className="min-h-screen bg-[#f5fbfa] text-slate-900">
        <TopBar />
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-10">
          <div className="rounded-[2rem] border border-amber-200 bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)] sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-700">{copy.eyebrow}</p>
            <h1 className="mt-3 text-2xl font-semibold text-slate-950">{copy.missingTitle}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{copy.missingBody}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/" className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#0f766e] hover:text-[#0f766e]">
                {copy.backHome}
              </Link>
              <Link href="/history" className="rounded-full bg-[#0f766e] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#115e59]">
                {copy.history}
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f5fbfa_0%,#e4efeb_100%)] text-slate-900">
      <TopBar />
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:px-10">
        <div className="rounded-[2rem] bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.08)] sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#0f766e]">{copy.eyebrow}</p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight text-slate-950 sm:text-4xl">{copy.title}</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">{copy.subtitle}</p>

          <div className="mt-8 rounded-[1.75rem] border border-slate-200 px-5 py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">{copy.bookingSummary}</div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.22em] text-slate-500">{copy.stay}</div>
                <div className="mt-2 font-semibold text-slate-950">
                  {session.hotelName ?? (language === "vi" ? "Chỗ lưu trú đã chọn" : "Selected stay")}
                  {session.city ? ` · ${formatCityLabel(session.city, language)}` : ""}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.22em] text-slate-500">{copy.stayPeriod}</div>
                <div className="mt-2 font-semibold text-slate-950">{session.checkInDate} - {session.checkOutDate}</div>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.22em] text-slate-500">{copy.confirmationIds}</div>
                <div className="mt-2 font-semibold text-slate-950">
                  {session.bookingIds.length > 0 ? session.bookingIds.map((bookingId) => `#${bookingId}`).join(", ") : session.id}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.22em] text-slate-500">{copy.status}</div>
                <div className="mt-2 font-semibold text-slate-950">{session.status ?? "CONFIRMED"}</div>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <div className="rounded-[1.75rem] border border-slate-200 px-5 py-5">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">{copy.roomBreakdown}</div>
              <div className="mt-4 grid gap-3">
                {session.rooms.map((room) => (
                  <div key={`${room.roomType}-${room.quantity}-${room.totalPrice}`} className="rounded-2xl bg-slate-50 px-4 py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="font-semibold text-slate-950">{room.roomType} x {room.quantity}</div>
                        <div className="mt-1 text-sm text-slate-500">{copy.capacity(room.maxGuests)}</div>
                      </div>
                      <div className="text-right font-semibold text-slate-950">{formatCurrency(room.totalPrice, language)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200 px-5 py-5">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">{copy.services}</div>
              {session.services.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {session.services.map((service) => (
                    <span key={service} className="rounded-full bg-[#ecfeff] px-3 py-2 text-xs font-semibold text-[#0f766e]">
                      {service}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-600">{copy.noServices}</p>
              )}
              <div className="mt-5 rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-600">
                {copy.capacity(session.totalGuestCapacity)}
              </div>
            </div>
          </div>
        </div>

        <aside className="rounded-[2rem] bg-[#0f172a] p-5 text-white shadow-[0_24px_70px_rgba(15,23,42,0.22)] sm:p-6 lg:sticky lg:top-24 lg:self-start">
          <div className="text-xs font-semibold uppercase tracking-[0.3em] text-[#fde68a]">{copy.amountDue}</div>
          <div className="mt-3 text-4xl font-semibold">{formatCurrency(session.totalPrice, language)}</div>

          <div className="mt-6">
            <div className="text-sm font-semibold text-white/86">{copy.chooseMethod}</div>
            <div className="mt-3 grid gap-3">
              {PAYMENT_METHODS.map((method) => {
                const active = selectedMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setSelectedMethod(method.id)}
                    disabled={paymentState !== "idle"}
                    className={`rounded-2xl border px-4 py-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      active ? "border-[#99f6e4] bg-white text-slate-950" : "border-white/10 bg-white/5 text-white hover:border-white/30"
                    }`}
                  >
                    <div className="font-semibold">{method.label}</div>
                    <div className={`mt-1 text-sm ${active ? "text-slate-600" : "text-white/58"}`}>
                      {language === "vi" ? method.detailVi : method.detailEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {paymentState === "paid" ? (
            <div className="mt-6 rounded-2xl border border-emerald-300/50 bg-emerald-400/12 px-4 py-4">
              <div className="font-semibold text-emerald-100">{copy.paidTitle}</div>
              <p className="mt-2 text-sm leading-6 text-emerald-50/78">{copy.paidBody}</p>
              <Link href="/history" className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-[#ecfeff]">
                {copy.history}
              </Link>
            </div>
          ) : (
            <button
              type="button"
              onClick={handlePayment}
              disabled={paymentState === "processing"}
              className="mt-6 w-full rounded-2xl bg-[#fde68a] px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-[#facc15] disabled:cursor-wait disabled:opacity-70"
            >
              {paymentState === "processing" ? copy.processing : copy.payNow}
            </button>
          )}
        </aside>
      </section>
    </main>
  );
}
