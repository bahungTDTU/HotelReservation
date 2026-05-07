// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { formatBookingStatus, formatCityLabel, formatCurrency } from "@/lib/stays";

type HistoryService = {
  serviceId: number;
  name: string;
  price: number;
  quantity: number;
  totalPrice: number;
};

type HistoryItem = {
  bookingId: number;
  roomId: number;
  hotelName: string;
  city: string;
  totalPrice: number;
  bookingDate: string;
  checkInDate: string;
  checkOutDate: string;
  status: string;
  cancellationFee?: number | null;
  cancelledAt?: string | null;
  services?: HistoryService[];
};

type HistoryGroup = {
  key: string;
  hotelName: string;
  city: string;
  bookingDate: string;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  items: HistoryItem[];
};

type CancellationQuote = {
  bookingId: number;
  totalPrice: number;
  cancellationFee: number;
  refundAmount: number;
  feePercent: number;
  otpExpiresAt: string;
  message: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";

function canCancelBooking(item: HistoryItem) {
  const status = item.status.trim().toUpperCase();
  if (status === "CANCELLED" || status === "CHECKED_IN" || status === "COMPLETED") {
    return false;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const checkIn = new Date(`${item.checkInDate}T00:00:00`);
  return checkIn > today;
}

function formatGroupStatus(items: HistoryItem[], language: "vi" | "en") {
  const statuses = new Set(items.map((item) => item.status.trim().toUpperCase()));
  if (statuses.size === 1) {
    return formatBookingStatus(items[0].status, language);
  }
  return language === "vi" ? "Nhiều trạng thái" : "Mixed statuses";
}

function bookingStatusTone(status: string) {
  const normalized = status.trim().toUpperCase();
  if (normalized === "CANCELLED") {
    return "bg-rose-100 text-rose-700";
  }
  if (normalized === "CHECKED_IN") {
    return "bg-indigo-100 text-indigo-700";
  }
  if (normalized === "COMPLETED") {
    return "bg-emerald-100 text-emerald-700";
  }
  return "bg-[#ecfeff] text-[#0f766e]";
}

export default function HistoryPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<HistoryItem | null>(null);
  const [cancelQuote, setCancelQuote] = useState<CancellationQuote | null>(null);
  const [cancelOtp, setCancelOtp] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const copy = language === "vi"
    ? {
        eyebrow: "Lịch sử đặt phòng",
        title: "Các đặt phòng gần đây của bạn",
        loading: "Đang tải lịch sử đặt phòng...",
        empty: "Bạn chưa có đặt phòng nào. Hãy quay lại trang chủ để bắt đầu tìm khách sạn phù hợp.",
        bookingMeta: (bookingId: number, roomId: number) => `Mã đặt phòng #${bookingId} | Phòng ${roomId}`,
        bookingBundleMeta: (count: number) => `Đặt cùng lúc ${count} phòng`,
        bookedAt: "Thời điểm đặt",
        stayPeriod: "Kỳ lưu trú",
        roomBreakdown: "Danh sách phòng",
        services: "Dịch vụ mua thêm",
        noServices: "Không có dịch vụ mua thêm.",
        total: "Tổng thanh toán",
        cancel: "Hủy phòng",
        cancelSent: "OTP hủy phòng đã được gửi tới email của bạn.",
        cancelSuccess: "Đã hủy phòng. Phí hủy được ghi nhận trong lịch sử.",
        cancelModalEyebrow: "Xác nhận hủy phòng",
        cancelModalTitle: (bookingId: number) => `Hủy mã đặt phòng #${bookingId}`,
        cancelModalBody: "Nhập OTP đã gửi về email để xác nhận bạn đồng ý hủy phòng và chịu phí hủy bên dưới.",
        cancellationFee: "Phí hủy",
        refundAmount: "Số tiền còn lại sau phí",
        otpExpires: "OTP hết hạn",
        otpPlaceholder: "Nhập OTP 6 chữ số",
        close: "Đóng",
        confirmCancel: "Đồng ý hủy phòng",
        sendingOtp: "Đang gửi OTP...",
        confirming: "Đang xác nhận...",
        requestFailed: "Không thể xử lý yêu cầu hủy phòng lúc này.",
        loginExpired: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
        cancelledAt: "Đã hủy lúc"
      }
    : {
        eyebrow: "Booking history",
        title: "Your recent reservations",
        loading: "Loading your booking history...",
        empty: "You do not have any bookings yet. Head back to the home page to start searching for a stay.",
        bookingMeta: (bookingId: number, roomId: number) => `Booking #${bookingId} | Room ${roomId}`,
        bookingBundleMeta: (count: number) => `${count} rooms booked together`,
        bookedAt: "Booked at",
        stayPeriod: "Stay period",
        roomBreakdown: "Rooms in this bundle",
        services: "Extra services",
        noServices: "No extra services.",
        total: "Total paid",
        cancel: "Cancel room",
        cancelSent: "A cancellation OTP has been sent to your email.",
        cancelSuccess: "The room has been cancelled. The cancellation fee is recorded in history.",
        cancelModalEyebrow: "Confirm cancellation",
        cancelModalTitle: (bookingId: number) => `Cancel booking #${bookingId}`,
        cancelModalBody: "Enter the OTP sent to your email to confirm that you agree to cancel and accept the fee below.",
        cancellationFee: "Cancellation fee",
        refundAmount: "Remaining amount after fee",
        otpExpires: "OTP expires",
        otpPlaceholder: "Enter 6-digit OTP",
        close: "Close",
        confirmCancel: "Confirm cancellation",
        sendingOtp: "Sending OTP...",
        confirming: "Confirming...",
        requestFailed: "We cannot process the cancellation right now.",
        loginExpired: "Your session has expired. Please log in again.",
        cancelledAt: "Cancelled at"
      };

  const groupedItems = items.reduce<HistoryGroup[]>((groups, item) => {
    const key = `${item.hotelName}__${item.city}__${item.bookingDate}__${item.checkInDate}__${item.checkOutDate}`;
    const existingGroup = groups.find((group) => group.key === key);

    if (existingGroup) {
      existingGroup.items.push(item);
      existingGroup.totalPrice += Number(item.totalPrice);
      return groups;
    }

    groups.push({
      key,
      hotelName: item.hotelName,
      city: item.city,
      bookingDate: item.bookingDate,
      checkInDate: item.checkInDate,
      checkOutDate: item.checkOutDate,
      totalPrice: Number(item.totalPrice),
      items: [item]
    });
    return groups;
  }, []);

  const getToken = () => localStorage.getItem("customerToken") ?? "";

  const handleAuthFailure = () => {
    localStorage.removeItem("customerToken");
    localStorage.removeItem("customerId");
    localStorage.removeItem("userRole");
    window.dispatchEvent(new Event("auth-changed"));
    router.replace("/login");
  };

  const loadHistory = async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/guest/bookings/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.status === 401 || response.status === 403) {
        handleAuthFailure();
        return;
      }
      const payload = await response.json();
      setItems(Array.isArray(payload) ? payload : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [router]);

  const requestCancellation = async (item: HistoryItem) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setCancelTarget(item);
    setCancelQuote(null);
    setCancelOtp("");
    setCancelError(null);
    setMessage(null);
    setCancelLoading(true);

    try {
      const response = await fetch(`${API_BASE}/bookings/${item.bookingId}/cancellation/request`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const payload = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) {
        handleAuthFailure();
        return;
      }
      if (!response.ok) {
        throw new Error(payload?.message ?? copy.requestFailed);
      }
      setCancelQuote(payload);
      setMessage(copy.cancelSent);
    } catch (error) {
      setCancelError(error instanceof Error ? error.message : copy.requestFailed);
    } finally {
      setCancelLoading(false);
    }
  };

  const confirmCancellation = async () => {
    if (!cancelTarget || !cancelQuote || cancelOtp.trim().length === 0) {
      return;
    }

    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setCancelLoading(true);
    setCancelError(null);

    try {
      const response = await fetch(`${API_BASE}/bookings/${cancelTarget.bookingId}/cancellation/confirm`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ otp: cancelOtp.trim() })
      });
      const payload = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) {
        handleAuthFailure();
        return;
      }
      if (!response.ok) {
        throw new Error(payload?.message ?? copy.requestFailed);
      }
      setCancelTarget(null);
      setCancelQuote(null);
      setCancelOtp("");
      setMessage(copy.cancelSuccess);
      await loadHistory();
    } catch (error) {
      setCancelError(error instanceof Error ? error.message : copy.requestFailed);
    } finally {
      setCancelLoading(false);
    }
  };

  const closeCancelModal = () => {
    if (cancelLoading) {
      return;
    }
    setCancelTarget(null);
    setCancelQuote(null);
    setCancelOtp("");
    setCancelError(null);
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#ffffff,_#dceee8)]">
      <TopBar />
      <div className="mx-auto max-w-5xl px-6 py-12 lg:px-10">
        <div className="rounded-[2rem] bg-white p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
          <p className="text-sm uppercase tracking-[0.35em] text-[#0f766e]">{copy.eyebrow}</p>
          <h1 className="mt-3 text-3xl font-semibold text-slate-950">{copy.title}</h1>
        </div>
        {message && <div className="mt-5 rounded-[1.5rem] border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">{message}</div>}
        <div className="mt-8 grid gap-4">
          {loading && (
            <div className="rounded-[1.75rem] bg-white px-6 py-10 text-center text-slate-600 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
              {copy.loading}
            </div>
          )}
          {!loading && items.length === 0 && (
            <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-slate-600">
              {copy.empty}
            </div>
          )}
          {!loading && groupedItems.map((group) => {
            const groupServices = group.items.flatMap((item) => item.services ?? []);
            const groupStatuses = new Set(group.items.map((item) => item.status.trim().toUpperCase()));
            return (
              <article key={group.key} className="rounded-[1.75rem] bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-950">{group.hotelName}</h2>
                    <p className="mt-1 text-slate-600">{formatCityLabel(group.city, language)}</p>
                    <p className="mt-3 text-sm text-slate-500">
                      {group.items.length > 1
                        ? copy.bookingBundleMeta(group.items.length)
                        : copy.bookingMeta(group.items[0].bookingId, group.items[0].roomId)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.total}</p>
                    <p className="mt-2 text-lg font-semibold text-slate-950">{formatCurrency(group.totalPrice, language)}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <div className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                    groupStatuses.size === 1 ? bookingStatusTone(group.items[0].status) : "bg-slate-100 text-slate-600"
                  }`}>
                    {formatGroupStatus(group.items, language)}
                  </div>
                  <div className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {copy.bookedAt}: {new Date(group.bookingDate).toLocaleString(language === "vi" ? "vi-VN" : "en-US")}
                  </div>
                  <div className="inline-flex rounded-full bg-[#ecfeff] px-3 py-1 text-xs font-semibold text-[#0f766e]">
                    {copy.stayPeriod}: {group.checkInDate} - {group.checkOutDate}
                  </div>
                </div>

                {groupServices.length > 0 && (
                  <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
                    <div className="text-xs uppercase tracking-[0.25em] text-rose-700">{copy.services}</div>
                    <div className="mt-3 grid gap-2">
                      {groupServices.map((service, index) => (
                        <div key={`${service.serviceId}-${index}`} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm text-slate-700">
                          <div className="font-semibold text-slate-900">{service.name} x {service.quantity}</div>
                          <div className="font-semibold text-slate-900">{formatCurrency(Number(service.totalPrice), language)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 rounded-2xl bg-slate-50 px-4 py-4">
                  <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.roomBreakdown}</div>
                  <div className="mt-3 grid gap-2">
                    {group.items.map((item) => (
                      <div key={item.bookingId} className="flex flex-col gap-3 rounded-2xl bg-white px-4 py-3 text-sm text-slate-700 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="font-semibold text-slate-900">{copy.bookingMeta(item.bookingId, item.roomId)}</div>
                          <div className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${bookingStatusTone(item.status)}`}>
                            {formatBookingStatus(item.status, language)}
                          </div>
                          {item.cancelledAt && (
                            <div className="mt-1 text-xs text-rose-600">
                              {copy.cancelledAt}: {new Date(item.cancelledAt).toLocaleString(language === "vi" ? "vi-VN" : "en-US")}
                            </div>
                          )}
                          {typeof item.cancellationFee === "number" && item.cancellationFee > 0 && (
                            <div className="mt-1 text-xs text-rose-600">
                              {copy.cancellationFee}: {formatCurrency(item.cancellationFee, language)}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2 sm:items-end">
                          <div className="font-semibold text-slate-900">{formatCurrency(Number(item.totalPrice), language)}</div>
                          {canCancelBooking(item) && (
                            <button
                              type="button"
                              onClick={() => requestCancellation(item)}
                              className="rounded-full border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:border-rose-400 hover:bg-rose-50"
                            >
                              {copy.cancel}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-8 backdrop-blur-sm"
          onClick={closeCancelModal}
        >
          <div
            className="w-full max-w-xl rounded-[2rem] border border-white/10 bg-white p-6 text-slate-900 shadow-[0_30px_100px_rgba(15,23,42,0.45)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-rose-700">{copy.cancelModalEyebrow}</p>
                <h3 className="mt-3 text-2xl font-semibold text-slate-950">{copy.cancelModalTitle(cancelTarget.bookingId)}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{copy.cancelModalBody}</p>
              </div>
              <button
                type="button"
                onClick={closeCancelModal}
                disabled={cancelLoading}
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {copy.close}
              </button>
            </div>

            {cancelLoading && !cancelQuote && (
              <div className="mt-6 rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-600">{copy.sendingOtp}</div>
            )}

            {cancelQuote && (
              <div className="mt-6 grid gap-3">
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
                  <div className="text-xs uppercase tracking-[0.22em] text-rose-700">{copy.cancellationFee} {cancelQuote.feePercent}%</div>
                  <div className="mt-2 text-xl font-semibold text-slate-950">{formatCurrency(cancelQuote.cancellationFee, language)}</div>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4">
                  <div className="text-xs uppercase tracking-[0.22em] text-emerald-700">{copy.refundAmount}</div>
                  <div className="mt-2 text-xl font-semibold text-slate-950">{formatCurrency(cancelQuote.refundAmount, language)}</div>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-600">
                  {copy.otpExpires}: {new Date(cancelQuote.otpExpiresAt).toLocaleString(language === "vi" ? "vi-VN" : "en-US")}
                </div>
                <input
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                  placeholder={copy.otpPlaceholder}
                  value={cancelOtp}
                  onChange={(event) => setCancelOtp(event.target.value)}
                  maxLength={6}
                />
              </div>
            )}

            {cancelError && <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{cancelError}</div>}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeCancelModal}
                disabled={cancelLoading}
                className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {copy.close}
              </button>
              <button
                type="button"
                onClick={confirmCancellation}
                disabled={!cancelQuote || cancelOtp.trim().length === 0 || cancelLoading}
                className="rounded-2xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {cancelLoading && cancelQuote ? copy.confirming : copy.confirmCancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
