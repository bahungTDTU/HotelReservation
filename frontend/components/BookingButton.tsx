"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import { formatCityLabel, formatCurrency } from "@/lib/stays";
import { buildPaymentSessionKey, type PaymentGatewayRoom, type PaymentGatewaySession } from "@/lib/payment";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

type ConfirmedBooking = {
  bookingId?: number;
  roomId?: number;
  roomType?: string;
  rate?: number;
  maxGuests?: number;
  totalPrice?: number;
  bookingDate?: string;
  checkInDate?: string;
  checkOutDate?: string;
  status?: string;
};

type ConfirmedBookingGroup = {
  key: string;
  roomType: string;
  roomIds: number[];
  bookingIds: number[];
  maxGuests: number;
  totalPrice: number;
};

export type BookingReviewRoom = {
  roomType: string;
  quantity: number;
  maxGuests: number;
  totalPrice: number;
};

export type BookingReviewService = {
  serviceId?: number;
  name: string;
  price?: number;
  quantity?: number;
  totalPrice?: number;
};

export type BookingAddOnSelection = {
  serviceId: number;
  quantity: number;
};

export type BookingReviewSummary = {
  hotelName?: string;
  city?: string;
  rooms: BookingReviewRoom[];
  services?: BookingReviewService[];
  totalGuestCapacity: number;
  nightCount: number;
};

export type BookingSuccessPayload = {
  hotelId?: number;
  hotelName?: string;
  city?: string;
  bookings?: ConfirmedBooking[];
  totalPrice?: number;
  totalGuestCapacity?: number;
  bookingDate?: string;
  checkInDate?: string;
  checkOutDate?: string;
  finalPrice?: number;
  confirmedTotalPrice?: number;
  bookingId?: number;
  roomId?: number;
  status?: string;
  services?: BookingReviewService[];
};

function getServiceTotal(service: BookingReviewService) {
  const quantity = service.quantity ?? 1;
  if (typeof service.totalPrice === "number" && Number.isFinite(service.totalPrice)) {
    return service.totalPrice;
  }
  return Number(service.price ?? 0) * quantity;
}

function groupConfirmedBookings(bookings: ConfirmedBooking[]): ConfirmedBookingGroup[] {
  const groups = new Map<string, ConfirmedBookingGroup>();

  bookings.forEach((booking) => {
    const label = booking.roomType ?? "Selected room";
    const price = Number(booking.totalPrice ?? booking.rate ?? 0);
    const maxGuests = Number(booking.maxGuests ?? 0);
    const key = `${label}-${price}-${maxGuests}`;
    const current = groups.get(key);

    if (current) {
      if (typeof booking.roomId === "number") {
        current.roomIds.push(booking.roomId);
      }
      if (typeof booking.bookingId === "number") {
        current.bookingIds.push(booking.bookingId);
      }
      current.maxGuests += maxGuests;
      current.totalPrice += price;
      return;
    }

    groups.set(key, {
      key,
      roomType: label,
      roomIds: typeof booking.roomId === "number" ? [booking.roomId] : [],
      bookingIds: typeof booking.bookingId === "number" ? [booking.bookingId] : [],
      maxGuests,
      totalPrice: price
    });
  });

  return Array.from(groups.values());
}

type Props = {
  roomIds: number[];
  totalPrice: number;
  checkInDate: string;
  checkOutDate: string;
  selectedServices?: BookingAddOnSelection[];
  reviewSummary?: BookingReviewSummary;
  disabled?: boolean;
  disabledReason?: string | null;
  label?: string;
  onBooked?: (result: BookingSuccessPayload) => Promise<void> | void;
};

function translateBookingError(message: string, language: "vi" | "en") {
  const normalized = message.trim().toLowerCase();

  if (
    normalized.includes("account_not_verified") ||
    normalized.includes("verify your email") ||
    normalized.includes("not verified")
  ) {
    return language === "vi"
      ? "Tài khoản cần xác minh email bằng OTP trước khi đặt phòng."
      : "Verify your email with OTP before booking.";
  }

  if (
    normalized.includes("log in") ||
    normalized.includes("auth_required") ||
    normalized.includes("request_failed_401") ||
    normalized.includes("request_failed_403") ||
    normalized.includes("unauthorized") ||
    normalized.includes("forbidden") ||
    normalized.includes("jwt")
  ) {
    return language === "vi" ? "Vui lòng đăng nhập trước khi đặt phòng." : "Please log in before booking.";
  }

  if (normalized.includes("past") || normalized.includes("check-in date cannot be in the past")) {
    return language === "vi"
      ? "Ngày nhận phòng không thể nằm trong quá khứ. Vui lòng chọn lại ngày."
      : "The check-in date cannot be in the past. Please choose another date.";
  }

  if (normalized.includes("room not found")) {
    return language === "vi"
      ? "Phòng này không còn tồn tại hoặc đã được cập nhật. Vui lòng tải lại trang."
      : "This room no longer exists or has been updated. Please refresh the page.";
  }

  if (normalized.includes("lock")) {
    return language === "vi"
      ? "Phòng vừa được khách khác giữ chỗ. Vui lòng thử lại sau."
      : "This room has just been locked by another guest. Please try again later.";
  }

  if (
    normalized.includes("conflict") ||
    normalized.includes("not available") ||
    normalized.includes("already booked") ||
    normalized.includes("no longer available")
  ) {
    return language === "vi"
      ? "Một hoặc nhiều phòng không còn trống. Vui lòng chọn lại."
      : "One or more selected rooms are no longer available. Please choose again.";
  }

  if (normalized.includes("request failed with status")) {
    return language === "vi"
      ? "Yêu cầu đặt phòng không thành công. Vui lòng thử lại sau."
      : "The booking request failed. Please try again later.";
  }

  if (normalized.includes("request_failed_500")) {
    return language === "vi"
      ? "Máy chủ đặt phòng đang gặp lỗi. Vui lòng thử lại sau."
      : "The booking service is having trouble. Please try again later.";
  }

  return message;
}

function isAvailabilityConflict(status: number, code: unknown, message: unknown) {
  const normalizedCode = String(code ?? "").trim().toUpperCase();
  const normalizedMessage = String(message ?? "").trim().toLowerCase();

  return (
    normalizedCode === "ROOM_UNAVAILABLE" ||
    (
      status === 409 &&
      (
        normalizedMessage.includes("already booked") ||
        normalizedMessage.includes("not available") ||
        normalizedMessage.includes("unavailable") ||
        normalizedMessage.includes("being processed")
      )
    )
  );
}

export function BookingButton({ roomIds, totalPrice, checkInDate, checkOutDate, selectedServices = [], reviewSummary, disabled = false, disabledReason = null, label, onBooked }: Props) {
  const router = useRouter();
  const { language } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [confirmedBookings, setConfirmedBookings] = useState<ConfirmedBooking[]>([]);
  const [confirmation, setConfirmation] = useState<BookingSuccessPayload | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [availabilityConflictOpen, setAvailabilityConflictOpen] = useState(false);

  const defaultLabel = language === "vi" ? "Đặt các phòng đã chọn" : "Book selected rooms";
  const loadingLabel = language === "vi" ? "Đang đặt phòng..." : "Booking...";
  const unexpectedError = language === "vi" ? "Đã xảy ra lỗi ngoài mong đợi." : "An unexpected error occurred.";
  const openHistoryLabel = language === "vi" ? "Xem lịch sử đặt phòng" : "Open booking history";
  const openLoginLabel = language === "vi" ? "Đăng nhập để tiếp tục" : "Log in to continue";
  const bookingIdsLabel = language === "vi" ? "Mã xác nhận" : "Confirmation IDs";
  const bookedRoomCountLabel = (count: number) =>
    language === "vi"
      ? `Đã xác nhận ${count} phòng.`
      : `${count} room${count === 1 ? "" : "s"} confirmed.`;
  const confirmationBundleLabel = language === "vi" ? "Gói đặt phòng đã xác nhận" : "Confirmed room bundle";
  const roomBreakdownLabel = language === "vi" ? "Chi tiết theo hạng phòng" : "Room-type breakdown";
  const stayPeriodLabel = language === "vi" ? "Kỳ lưu trú" : "Stay period";
  const coveredGuestsLabel = (count: number) =>
    language === "vi" ? `Đáp ứng tối đa ${count} khách` : `Covers up to ${count} guest${count === 1 ? "" : "s"}`;
  const reviewTitle = language === "vi" ? "Kiểm tra lại đặt phòng" : "Review your booking";
  const reviewSubtitle = language === "vi"
    ? "Xác nhận đúng hạng phòng, dịch vụ đi kèm và tổng tiền trước khi chuyển sang cổng thanh toán."
    : "Confirm the room types, included services, and total before continuing to the payment gateway.";
  const reviewHotelLabel = language === "vi" ? "Chỗ lưu trú" : "Stay";
  const reviewServicesLabel = language === "vi" ? "Dịch vụ mua thêm" : "Extra services";
  const reviewTotalLabel = language === "vi" ? "Tổng cần thanh toán" : "Amount due";
  const reviewNightLabel = (count: number) => language === "vi" ? `${count} đêm` : `${count} night${count === 1 ? "" : "s"}`;
  const noServicesLabel = language === "vi" ? "Chưa chọn dịch vụ mua thêm." : "No extra services selected.";
  const backendPriceNotice = language === "vi"
    ? "Số tiền cuối cùng vẫn được backend xác nhận lại khi tạo booking."
    : "The backend still confirms the final amount when the booking is created.";
  const cancelReviewLabel = language === "vi" ? "Quay lại chỉnh sửa" : "Back to edit";
  const agreeAndPayLabel = language === "vi" ? "Đồng ý và thanh toán" : "Agree and pay";
  const paymentRedirectError = language === "vi"
    ? "Booking đã được xác nhận nhưng chưa thể mở cổng thanh toán. Vui lòng vào lịch sử đặt phòng để kiểm tra."
    : "The booking was confirmed, but the payment gateway could not be opened. Please check your booking history.";
  const availabilityConflictTitle = language === "vi" ? "Phòng không còn trống" : "Room no longer available";
  const availabilityConflictMessage = language === "vi"
    ? "Đã có người đặt phòng này. Vui lòng chọn phòng khác."
    : "Another guest has already booked this room. Please choose another room.";
  const availabilityConflictBody = language === "vi"
    ? "Danh sách phòng trống đã được làm mới để bạn chọn lại theo hạng phòng còn khả dụng."
    : "The available room list has been refreshed so you can choose another available room type.";
  const chooseAnotherRoomLabel = language === "vi" ? "Chọn phòng khác" : "Choose another room";
  const groupedConfirmedBookings = groupConfirmedBookings(confirmedBookings);
  const confirmationCodes = confirmedBookings
    .map((booking) => booking.bookingId)
    .filter((bookingId): bookingId is number => typeof bookingId === "number");
  const reviewRooms = reviewSummary?.rooms ?? [];
  const reviewServices = (reviewSummary?.services ?? []).filter(Boolean);
  const reviewTotalCapacity = reviewSummary?.totalGuestCapacity ?? reviewRooms.reduce((sum, room) => sum + room.maxGuests, 0);
  const reviewNightCount = reviewSummary?.nightCount ?? 1;

  useEffect(() => {
    const syncSession = () => setHasToken(Boolean(localStorage.getItem("customerToken")));
    syncSession();
    window.addEventListener("storage", syncSession);
    window.addEventListener("auth-changed", syncSession);
    return () => {
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("auth-changed", syncSession);
    };
  }, []);

  const redirectToLogin = () => {
    const returnPath = `${window.location.pathname}${window.location.search}${window.location.hash}` || "/";
    router.push(`/login?redirect=${encodeURIComponent(returnPath)}`);
  };

  const openBookingReview = () => {
    if (disabled || roomIds.length === 0) {
      return;
    }

    if (!localStorage.getItem("customerToken")) {
      setHasToken(false);
      setError(null);
      redirectToLogin();
      return;
    }

    setError(null);
    setSuccess(null);
    setAvailabilityConflictOpen(false);
    setReviewOpen(true);
  };

  const buildGatewayRooms = (bookings: ConfirmedBooking[]): PaymentGatewayRoom[] => {
    const confirmedGroups = groupConfirmedBookings(bookings);
    if (confirmedGroups.length > 0) {
      return confirmedGroups.map((group) => ({
        roomType: group.roomType,
        quantity: group.roomIds.length || group.bookingIds.length || 1,
        maxGuests: group.maxGuests,
        totalPrice: group.totalPrice
      }));
    }

    return reviewRooms.map((room) => ({
      roomType: room.roomType,
      quantity: room.quantity,
      maxGuests: room.maxGuests,
      totalPrice: room.totalPrice
    }));
  };

  const redirectToPaymentGateway = (
    bookingResult: BookingSuccessPayload,
    bookings: ConfirmedBooking[],
    confirmedAmount: number
  ) => {
    const sessionId = `gh-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const bookingIds = bookings
      .map((booking) => booking.bookingId)
      .filter((bookingId): bookingId is number => typeof bookingId === "number");
    const gatewayServices = bookingResult.services && bookingResult.services.length > 0
      ? bookingResult.services
      : reviewServices;
    const gatewaySession: PaymentGatewaySession = {
      id: sessionId,
      createdAt: new Date().toISOString(),
      hotelName: bookingResult.hotelName ?? reviewSummary?.hotelName,
      city: bookingResult.city ?? reviewSummary?.city,
      bookingIds,
      roomCount: bookingResult.bookings?.length ?? bookings.length ?? roomIds.length,
      totalGuestCapacity: bookingResult.totalGuestCapacity ?? reviewTotalCapacity,
      checkInDate: bookingResult.checkInDate ?? checkInDate,
      checkOutDate: bookingResult.checkOutDate ?? checkOutDate,
      totalPrice: confirmedAmount,
      status: bookingResult.status ?? "CONFIRMED",
      rooms: buildGatewayRooms(bookings),
      services: gatewayServices.map((service) => {
        const quantity = service.quantity ?? 1;
        const serviceTotal = getServiceTotal(service);
        return `${service.name} x ${quantity} - ${formatCurrency(serviceTotal, language)}`;
      })
    };

    try {
      sessionStorage.setItem(buildPaymentSessionKey(sessionId), JSON.stringify(gatewaySession));
      router.push(`/payment-gateway?session=${encodeURIComponent(sessionId)}`);
      return true;
    } catch {
      setError(paymentRedirectError);
      return false;
    }
  };

  const handleBook = async () => {
    if (disabled || roomIds.length === 0 || loading) {
      return;
    }

    setReviewOpen(false);
    setLoading(true);
    setError(null);
    setSuccess(null);
    setConfirmedBookings([]);
    setConfirmation(null);

    try {
      const token = localStorage.getItem("customerToken");
      if (!token) {
        setHasToken(false);
        redirectToLogin();
        return;
      }

      const endpoint = "/bookings/batch";
      const payload = {
        roomIds,
        checkInDate,
        checkOutDate,
        services: selectedServices
      };

      const bookingResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api"}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const responsePayload = await bookingResponse.json().catch(() => null);

      if (!bookingResponse.ok) {
        if (responsePayload?.code === "ACCOUNT_NOT_VERIFIED") {
          throw new Error(responsePayload.message ?? "ACCOUNT_NOT_VERIFIED");
        }

        if (bookingResponse.status === 401 || bookingResponse.status === 403) {
          localStorage.removeItem("customerToken");
          localStorage.removeItem("customerId");
          localStorage.removeItem("userRole");
          localStorage.removeItem("emailVerified");
          setHasToken(false);
          window.dispatchEvent(new Event("auth-changed"));
          redirectToLogin();
          return;
        }

        if (isAvailabilityConflict(bookingResponse.status, responsePayload?.code, responsePayload?.message ?? responsePayload?.error)) {
          setError(availabilityConflictMessage);
          setAvailabilityConflictOpen(true);
          if (onBooked) {
            await Promise.resolve(onBooked({})).catch(() => undefined);
          }
          return;
        }

        const message = responsePayload?.message ?? responsePayload?.error ?? `REQUEST_FAILED_${bookingResponse.status}`;
        throw new Error(message);
      }

      const normalizedBookings: ConfirmedBooking[] = Array.isArray(responsePayload?.bookings)
        ? responsePayload.bookings
        : [{
            bookingId: responsePayload?.bookingId,
            roomId: responsePayload?.roomId,
            totalPrice: responsePayload?.totalPrice,
            checkInDate: responsePayload?.checkInDate,
            checkOutDate: responsePayload?.checkOutDate,
            status: responsePayload?.status
          }].filter((booking) => booking.bookingId || booking.roomId);

      const rawConfirmedAmount =
        responsePayload?.totalPrice ??
        responsePayload?.finalPrice ??
        responsePayload?.confirmedTotalPrice ??
        totalPrice;
      const confirmedAmount = Number(rawConfirmedAmount);
      const payableAmount = Number.isFinite(confirmedAmount) ? confirmedAmount : totalPrice;

      const formattedAmount = formatCurrency(payableAmount, language);
      const bookingResult = (responsePayload ?? {}) as BookingSuccessPayload;
      setSuccess(
        language === "vi"
          ? `Đặt phòng thành công. Tổng tiền được xác nhận: ${formattedAmount}.`
          : `Booking successful. Confirmed total: ${formattedAmount}.`
      );
      setConfirmedBookings(normalizedBookings);
      setConfirmation(bookingResult);
      if (onBooked) {
        await Promise.resolve(onBooked(bookingResult)).catch(() => undefined);
      }
      redirectToPaymentGateway(bookingResult, normalizedBookings, payableAmount);
    } catch (err) {
      const message = err instanceof Error ? err.message : unexpectedError;
      setError(translateBookingError(message, language));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={openBookingReview}
        disabled={loading || disabled || roomIds.length === 0}
        className="w-full rounded-2xl bg-[#0f172a] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f766e] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100"
      >
        {loading ? loadingLabel : label ?? defaultLabel}
      </button>
      {reviewOpen && createPortal(
        <div
          className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/70 px-3 py-5 backdrop-blur-sm sm:px-4 sm:py-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-review-title"
        >
          <div className="mx-auto flex min-h-full w-full max-w-2xl items-start sm:items-center">
            <div className="w-full overflow-hidden rounded-[2rem] border border-slate-200 bg-white text-slate-900 shadow-[0_30px_120px_rgba(15,23,42,0.42)]">
              <div className="max-h-[calc(100vh-2.5rem)] overflow-y-auto p-4 sm:max-h-[calc(100vh-4rem)] sm:p-6">
            <div className="rounded-[1.5rem] bg-slate-950 px-5 py-5 text-white shadow-[0_18px_44px_rgba(15,23,42,0.22)]">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-200">
                  {language === "vi" ? "Xác nhận trước thanh toán" : "Pre-payment confirmation"}
                </p>
                <h2 id="booking-review-title" className="mt-2 text-2xl font-semibold text-white">{reviewTitle}</h2>
                <p className="mt-3 text-sm leading-6 text-white/72">{reviewSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                disabled={loading}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-xl text-white transition hover:border-white/50 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label={cancelReviewLabel}
              >
                ×
              </button>
              </div>
            </div>

            <div className="mt-5 grid gap-3">
              <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.22em] text-teal-800">{reviewHotelLabel}</div>
                <div className="mt-2 text-base font-semibold text-slate-950">
                  {reviewSummary?.hotelName ?? (language === "vi" ? "Chỗ lưu trú đã chọn" : "Selected stay")}
                  {reviewSummary?.city ? ` · ${formatCityLabel(reviewSummary.city, language)}` : ""}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-4">
                  <div className="text-xs uppercase tracking-[0.22em] text-cyan-800">{stayPeriodLabel}</div>
                  <div className="mt-2 font-semibold text-slate-950">{checkInDate} - {checkOutDate}</div>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
                  <div className="text-xs uppercase tracking-[0.22em] text-amber-800">{language === "vi" ? "Thời lượng" : "Duration"}</div>
                  <div className="mt-2 font-semibold text-slate-950">{reviewNightLabel(reviewNightCount)}</div>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-l-4 border-slate-200 border-l-teal-600 bg-white px-4 py-4 shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
              <div className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-800">{roomBreakdownLabel}</div>
              <div className="mt-3 grid gap-2">
                {reviewRooms.map((room) => (
                  <div key={`${room.roomType}-${room.quantity}-${room.totalPrice}`} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="font-semibold text-slate-950">
                        {room.roomType} x {room.quantity}
                      </div>
                      <div className="mt-1 text-slate-500">{coveredGuestsLabel(room.maxGuests)}</div>
                    </div>
                    <div className="font-semibold text-slate-950 sm:text-right">{formatCurrency(room.totalPrice, language)}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-l-4 border-amber-200 border-l-amber-500 bg-amber-50/70 px-4 py-4">
              <div className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-800">{reviewServicesLabel}</div>
              {reviewServices.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {reviewServices.map((service) => (
                    <div key={`${service.serviceId ?? service.name}-${service.quantity ?? 1}`} className="rounded-2xl border border-teal-200 bg-white px-4 py-3 text-sm">
                      <div className="font-semibold text-slate-950">
                        {service.name} x {service.quantity ?? 1}
                      </div>
                      <div className="mt-1 text-teal-800">{formatCurrency(getServiceTotal(service), language)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-600">{noServicesLabel}</p>
              )}
            </div>

            <div className="mt-5 rounded-2xl border border-slate-800 bg-[#0f172a] px-5 py-5 text-white shadow-[0_18px_46px_rgba(15,23,42,0.28)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-amber-200">{reviewTotalLabel}</div>
                  <div className="mt-2 text-3xl font-semibold">{formatCurrency(totalPrice, language)}</div>
                </div>
                <div className="text-sm text-white/70">{coveredGuestsLabel(reviewTotalCapacity)}</div>
              </div>
              <p className="mt-3 text-sm leading-6 text-white/68">{backendPriceNotice}</p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                disabled={loading}
                className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cancelReviewLabel}
              </button>
              <button
                type="button"
                onClick={handleBook}
                disabled={loading}
                className="rounded-2xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(15,118,110,0.24)] transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? loadingLabel : agreeAndPayLabel}
              </button>
            </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      {availabilityConflictOpen && createPortal(
        <div
          className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="booking-conflict-title"
        >
          <div className="w-full max-w-md rounded-[2rem] border border-rose-100 bg-white p-6 text-slate-900 shadow-[0_30px_120px_rgba(15,23,42,0.42)]">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-rose-100 text-2xl font-bold text-rose-700">
              !
            </div>
            <h2 id="booking-conflict-title" className="mt-5 text-2xl font-semibold text-slate-950">
              {availabilityConflictTitle}
            </h2>
            <p className="mt-3 text-base font-semibold leading-7 text-rose-700">{availabilityConflictMessage}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{availabilityConflictBody}</p>
            <button
              type="button"
              onClick={() => {
                setAvailabilityConflictOpen(false);
                setError(null);
              }}
              className="mt-6 w-full rounded-2xl bg-[#0f172a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f766e]"
            >
              {chooseAnotherRoomLabel}
            </button>
          </div>
        </div>,
        document.body
      )}
      {disabledReason && <p className="mt-2 text-sm text-slate-500">{disabledReason}</p>}
      {!hasToken && roomIds.length > 0 && (
        <Link
          href="/login"
          className="mt-3 inline-flex rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#0f766e] hover:text-[#0f766e]"
        >
          {openLoginLabel}
        </Link>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {success && (
        <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
          <p className="font-medium">{success}</p>
          {confirmedBookings.length > 0 && (
            <>
              <p className="mt-2">{bookedRoomCountLabel(confirmedBookings.length)}</p>
              {confirmationCodes.length > 0 && (
                <p className="mt-2 text-emerald-700">
                  {bookingIdsLabel}: {confirmationCodes.map((bookingId) => `#${bookingId}`).join(", ")}
                </p>
              )}
            </>
          )}
          {confirmation && confirmedBookings.length > 1 && (
            <div className="mt-4 rounded-2xl bg-white/70 px-4 py-4 text-emerald-900">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-700">{confirmationBundleLabel}</div>
              {confirmation.hotelName && (
                <div className="mt-2 text-base font-semibold">
                  {confirmation.hotelName}
                  {confirmation.city ? ` · ${formatCityLabel(confirmation.city, language)}` : ""}
                </div>
              )}
              {(confirmation.checkInDate || confirmation.checkOutDate) && (
                <p className="mt-2 text-sm text-emerald-700">
                  {stayPeriodLabel}: {confirmation.checkInDate ?? checkInDate} - {confirmation.checkOutDate ?? checkOutDate}
                </p>
              )}
              {typeof confirmation.totalGuestCapacity === "number" && (
                <p className="mt-2 text-sm text-emerald-700">{coveredGuestsLabel(confirmation.totalGuestCapacity)}</p>
              )}
              <div className="mt-3 text-xs font-semibold uppercase tracking-[0.25em] text-emerald-700">{roomBreakdownLabel}</div>
              <div className="mt-3 grid gap-2">
                {groupedConfirmedBookings.map((group) => (
                  <div key={group.key} className="flex flex-col gap-3 rounded-2xl bg-white px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {group.roomType} x {group.roomIds.length || group.bookingIds.length || 1}
                      </div>
                      <div className="mt-1 text-slate-500">
                        {group.maxGuests > 0
                          ? coveredGuestsLabel(group.maxGuests)
                          : language === "vi" ? "Đã xác nhận theo hạng phòng" : "Confirmed by room type"}
                      </div>
                    </div>
                    <div className="font-semibold text-slate-900 sm:text-right">
                      {formatCurrency(group.totalPrice, language)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <Link
            href="/history"
            className="mt-3 inline-flex rounded-full bg-emerald-700 px-4 py-2 font-semibold text-white transition hover:bg-emerald-800"
          >
            {openHistoryLabel}
          </Link>
        </div>
      )}
    </div>
  );
}
