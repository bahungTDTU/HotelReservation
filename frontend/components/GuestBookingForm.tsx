// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { useState } from "react";

export function GuestBookingForm() {
  const { language } = useLanguage();
  const [roomId, setRoomId] = useState(1);
  const [totalPrice, setTotalPrice] = useState(2500000);
  const [message, setMessage] = useState<string | null>(null);

  const copy = language === "vi"
    ? {
        loginRequired: "Vui lòng đăng nhập trước khi đặt phòng.",
        bookingFailed: "Không thể đặt phòng vào lúc này.",
        bookingSuccess: "Đặt phòng thành công.",
        roomId: "Mã phòng",
        totalPrice: "Tổng tiền",
        submit: "Đặt ngay"
      }
    : {
        loginRequired: "Please log in before booking.",
        bookingFailed: "We cannot complete the booking right now.",
        bookingSuccess: "Booking successful.",
        roomId: "Room ID",
        totalPrice: "Total price",
        submit: "Book now"
      };

  const handleBook = async () => {
    setMessage(null);
    const token = localStorage.getItem("customerToken");
    if (!token) {
      setMessage(copy.loginRequired);
      return;
    }

    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";
    const response = await fetch(`${baseUrl}/bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ roomId, totalPrice })
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      setMessage(payload?.message ?? copy.bookingFailed);
      return;
    }

    setMessage(copy.bookingSuccess);
  };

  return (
    <div className="grid gap-3 rounded-3xl bg-white p-6 shadow-md">
      <input className="rounded-2xl border px-4 py-3" type="number" value={roomId} onChange={(e) => setRoomId(Number(e.target.value))} placeholder={copy.roomId} />
      <input className="rounded-2xl border px-4 py-3" type="number" value={totalPrice} onChange={(e) => setTotalPrice(Number(e.target.value))} placeholder={copy.totalPrice} />
      <button onClick={handleBook} className="rounded-2xl bg-slate-900 px-4 py-3 text-white">{copy.submit}</button>
      {message && <p className="text-sm text-slate-600">{message}</p>}
    </div>
  );
}
