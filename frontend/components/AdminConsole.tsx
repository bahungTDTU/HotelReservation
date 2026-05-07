"use client";

import type { FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import {
  formatAmenity,
  formatBookingStatus,
  formatCityLabel,
  formatCurrency,
  formatHotelTag,
  formatRole,
  formatRoomStatus,
  formatStayDescription
} from "@/lib/stays";

type Overview = {
  hotelCount: number;
  roomCount: number;
  availableRoomCount: number;
  customerCount: number;
  adminCount: number;
  bookingCount: number;
  totalRevenue: number;
};

type Hotel = {
  hotelId: number;
  name: string;
  city: string;
  description: string;
  tags: string[];
  amenities: string[];
  images: string[];
  totalRooms: number;
  availableRooms: number;
  startingRate: number | null;
  endingRate: number | null;
};

type Room = {
  roomId: number;
  hotelId: number;
  hotelName: string;
  city: string;
  roomType: string;
  basePrice: number;
  rate: number;
  maxGuests: number;
  status: string;
};

type RoomInventoryGroup = {
  key: string;
  hotelId: number;
  hotelName: string;
  city: string;
  roomType: string;
  totalCount: number;
  availableCount: number;
  attentionCount: number;
  minBasePrice: number;
  maxBasePrice: number;
  minRate: number;
  maxRate: number;
  maxGuests: number;
};

type Customer = {
  customerId: number;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  createdAt: string;
  bookingCount: number;
  lifetimeValue: number;
};

type AddOnService = {
  serviceId: number;
  name: string;
  description: string;
  price: number;
  active: boolean;
};

type BookedAddOnService = {
  serviceId: number;
  name: string;
  price: number;
  quantity: number;
  totalPrice: number;
};

type AdminBooking = {
  bookingId: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  roomId: number;
  hotelId: number;
  hotelName: string;
  city: string;
  roomType: string;
  basePrice: number;
  rate: number;
  maxGuests: number;
  roomTotalPrice: number;
  serviceTotalPrice: number;
  totalPrice: number;
  bookingDate: string;
  checkInDate: string;
  checkOutDate: string;
  status: string;
  cancellationFee: number | null;
  cancelledAt: string | null;
  services: BookedAddOnService[];
};

type AdminBookingRoomOption = {
  roomId: number;
  hotelId: number;
  hotelName: string;
  city: string;
  roomType: string;
  basePrice: number;
  rate: number;
  maxGuests: number;
  status: string;
};

type RevenueRow = {
  hotelName: string;
  city: string;
  bookingYear: number;
  bookingQuarter: number;
  bookingMonth: number;
  bookingDate: string;
  periodType: string;
  periodLabel: string;
  roomId: number;
  revenue: number;
  revenueRank: number;
};

type RevenueRowPayload = Partial<RevenueRow> & {
  HotelName?: string;
  City?: string;
  BookingYear?: number;
  BookingQuarter?: number;
  BookingMonth?: number;
  BookingDate?: string;
  PeriodType?: string;
  PeriodLabel?: string;
  RoomID?: number;
  Revenue?: number;
  RevenueRank?: number;
};

type ReportPeriodType = "QUARTER" | "YEAR" | "MONTH" | "DAY";
type AdminSectionId = "overview" | "resorts" | "rooms" | "services" | "customers" | "revenue" | "homepage";

const adminSectionIds: AdminSectionId[] = ["overview", "resorts", "rooms", "services", "customers", "revenue", "homepage"];

type ScrollSnapshot = {
  left: number;
  top: number;
};

type DashboardLoadOptions = {
  showLoading?: boolean;
  preserveScroll?: boolean;
};

type DeleteEntity = "hotel" | "room" | "customer" | "service";

type DeleteTarget = {
  entity: DeleteEntity;
  id: number;
  title: string;
  description: string;
  successMessage: string;
  blockedReason: string | null;
  warning: string | null;
};

type HotelForm = {
  hotelId: number | null;
  name: string;
  city: string;
  description: string;
  tagsText: string;
  amenitiesText: string;
  imagesText: string;
};

type RoomForm = {
  roomId: number | null;
  hotelId: string;
  roomType: string;
  basePrice: string;
  rate: string;
  maxGuests: string;
  status: string;
  quantity: string;
};

type CustomerForm = {
  customerId: number | null;
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

type AddOnServiceForm = {
  serviceId: number | null;
  name: string;
  description: string;
  price: string;
  active: boolean;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";
const roomStatusFilters = ["ALL", "Available", "Booked", "Maintenance"] as const;
const customerBookingStatusOptions = ["CONFIRMED", "CHECKED_IN", "COMPLETED", "CANCELLED"] as const;
const reportPeriodTypes = ["QUARTER", "YEAR", "MONTH", "DAY"] as const;
type RoomStatusFilter = typeof roomStatusFilters[number];

const emptyHotelForm: HotelForm = {
  hotelId: null,
  name: "",
  city: "",
  description: "",
  tagsText: "",
  amenitiesText: "",
  imagesText: ""
};

const emptyRoomForm: RoomForm = {
  roomId: null,
  hotelId: "",
  roomType: "",
  basePrice: "",
  rate: "",
  maxGuests: "2",
  status: "Available",
  quantity: "1"
};

const emptyCustomerForm: CustomerForm = {
  customerId: null,
  fullName: "",
  email: "",
  phone: "",
  password: ""
};

const emptyServiceForm: AddOnServiceForm = {
  serviceId: null,
  name: "",
  description: "",
  price: "",
  active: true
};

function formatDate(value: string, language: "vi" | "en") {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString(language === "vi" ? "vi-VN" : "en-US");
}

function formatDateOnly(value: string, language: "vi" | "en") {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(language === "vi" ? "vi-VN" : "en-US");
}

function formatRateDelta(basePrice: number, rate: number, language: "vi" | "en") {
  if (!Number.isFinite(basePrice) || basePrice <= 0 || !Number.isFinite(rate) || rate === basePrice) {
    return language === "vi" ? "Bằng giá gốc" : "Same as base";
  }

  const delta = ((rate - basePrice) / basePrice) * 100;
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta.toFixed(1)}%`;
}

function rateDeltaBadgeTone(basePrice: number, rate: number) {
  if (!Number.isFinite(basePrice) || basePrice <= 0 || !Number.isFinite(rate) || rate === basePrice) {
    return "bg-slate-100 text-slate-600 ring-slate-200";
  }
  return rate > basePrice
    ? "bg-rose-50 text-rose-700 ring-rose-100"
    : "bg-emerald-50 text-emerald-700 ring-emerald-100";
}

function getNightCount(checkInDate: string, checkOutDate: string) {
  const checkIn = new Date(`${checkInDate}T00:00:00`);
  const checkOut = new Date(`${checkOutDate}T00:00:00`);
  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    return 1;
  }

  return Math.max(1, Math.round((checkOut.getTime() - checkIn.getTime()) / 86_400_000));
}

function parseListInput(value: string) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function toHotelForm(hotel: Hotel): HotelForm {
  return {
    hotelId: hotel.hotelId,
    name: hotel.name,
    city: hotel.city,
    description: hotel.description,
    tagsText: hotel.tags.join(", "),
    amenitiesText: hotel.amenities.join(", "),
    imagesText: hotel.images.join("\n")
  };
}

function toRoomForm(room: Room): RoomForm {
  return {
    roomId: room.roomId,
    hotelId: String(room.hotelId),
    roomType: room.roomType,
    basePrice: String(room.basePrice),
    rate: String(room.rate),
    maxGuests: String(room.maxGuests),
    status: room.status,
    quantity: "1"
  };
}

function toCustomerForm(customer: Customer): CustomerForm {
  return {
    customerId: customer.customerId,
    fullName: customer.fullName,
    email: customer.email,
    phone: customer.phone,
    password: ""
  };
}

function toServiceForm(service: AddOnService): AddOnServiceForm {
  return {
    serviceId: service.serviceId,
    name: service.name,
    description: service.description ?? "",
    price: String(service.price),
    active: service.active
  };
}

function groupRoomInventory(rooms: Room[]): RoomInventoryGroup[] {
  const groups = new Map<string, RoomInventoryGroup>();

  for (const room of rooms) {
    const key = `${room.hotelId}__${room.roomType.trim().toLowerCase()}`;
    const existing = groups.get(key);

    if (existing) {
      existing.totalCount += 1;
      if (room.status.toLowerCase() === "available") {
        existing.availableCount += 1;
      } else {
        existing.attentionCount += 1;
      }
      existing.minBasePrice = Math.min(existing.minBasePrice, room.basePrice);
      existing.maxBasePrice = Math.max(existing.maxBasePrice, room.basePrice);
      existing.minRate = Math.min(existing.minRate, room.rate);
      existing.maxRate = Math.max(existing.maxRate, room.rate);
      existing.maxGuests = Math.max(existing.maxGuests, room.maxGuests);
      continue;
    }

    groups.set(key, {
      key,
      hotelId: room.hotelId,
      hotelName: room.hotelName,
      city: room.city,
      roomType: room.roomType,
      totalCount: 1,
      availableCount: room.status.toLowerCase() === "available" ? 1 : 0,
      attentionCount: room.status.toLowerCase() === "available" ? 0 : 1,
      minBasePrice: room.basePrice,
      maxBasePrice: room.basePrice,
      minRate: room.rate,
      maxRate: room.rate,
      maxGuests: room.maxGuests
    });
  }

  return Array.from(groups.values()).sort((left, right) =>
    left.city.localeCompare(right.city) ||
    left.hotelName.localeCompare(right.hotelName) ||
    left.roomType.localeCompare(right.roomType)
  );
}

function statusTone(status: string) {
  const normalized = status.toLowerCase();
  if (normalized === "available") {
    return "bg-emerald-50 text-emerald-700";
  }
  if (normalized === "booked") {
    return "bg-amber-50 text-amber-700";
  }
  return "bg-slate-100 text-slate-600";
}

function bookingStatusTone(status: string) {
  const normalized = status.trim().toUpperCase();
  if (normalized === "CANCELLED") {
    return "bg-rose-100 text-rose-700";
  }
  if (normalized === "COMPLETED") {
    return "bg-emerald-100 text-emerald-700";
  }
  if (normalized === "CHECKED_IN") {
    return "bg-indigo-100 text-indigo-700";
  }
  return "bg-amber-100 text-amber-800";
}

function normalizeKeyword(value: string) {
  return value.trim().toLowerCase();
}

function matchesKeyword(values: Array<string | number | null | undefined>, keyword: string) {
  const normalizedKeyword = normalizeKeyword(keyword);
  if (!normalizedKeyword) {
    return true;
  }

  return values.some((value) => String(value ?? "").toLowerCase().includes(normalizedKeyword));
}

function formatPercent(value: number, language: "vi" | "en") {
  return `${value.toLocaleString(language === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 0 })}%`;
}

function getAdminShortcutTone(sectionId: AdminSectionId) {
  if (sectionId === "overview") {
    return {
      card: "border-sky-200 bg-sky-50 text-sky-950 shadow-[0_14px_34px_rgba(14,165,233,0.1)]",
      badge: "bg-sky-700 text-white",
      value: "text-sky-900"
    };
  }
  if (sectionId === "rooms") {
    return {
      card: "border-indigo-200 bg-indigo-50 text-indigo-950 shadow-[0_14px_34px_rgba(99,102,241,0.1)]",
      badge: "bg-indigo-700 text-white",
      value: "text-indigo-900"
    };
  }
  if (sectionId === "services") {
    return {
      card: "border-rose-200 bg-rose-50 text-rose-950 shadow-[0_14px_34px_rgba(225,29,72,0.1)]",
      badge: "bg-rose-700 text-white",
      value: "text-rose-900"
    };
  }
  if (sectionId === "customers") {
    return {
      card: "border-violet-200 bg-violet-50 text-violet-950 shadow-[0_14px_34px_rgba(124,58,237,0.1)]",
      badge: "bg-violet-700 text-white",
      value: "text-violet-900"
    };
  }
  if (sectionId === "revenue") {
    return {
      card: "border-amber-200 bg-amber-50 text-amber-950 shadow-[0_14px_34px_rgba(217,119,6,0.1)]",
      badge: "bg-amber-600 text-white",
      value: "text-amber-950"
    };
  }
  if (sectionId === "homepage") {
    return {
      card: "border-emerald-200 bg-emerald-50 text-emerald-950 shadow-[0_14px_34px_rgba(16,185,129,0.1)]",
      badge: "bg-emerald-700 text-white",
      value: "text-emerald-950"
    };
  }
  return {
    card: "border-teal-200 bg-teal-50 text-teal-950 shadow-[0_14px_34px_rgba(20,184,166,0.1)]",
    badge: "bg-teal-700 text-white",
    value: "text-teal-950"
  };
}

function coerceString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string") {
      return value;
    }
  }
  return "";
}

function coerceNumber(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  return 0;
}

function normalizeRevenueRow(row: RevenueRowPayload): RevenueRow {
  return {
    hotelName: coerceString(row.hotelName, row.HotelName),
    city: coerceString(row.city, row.City),
    bookingYear: coerceNumber(row.bookingYear, row.BookingYear),
    bookingQuarter: coerceNumber(row.bookingQuarter, row.BookingQuarter),
    bookingMonth: coerceNumber(row.bookingMonth, row.BookingMonth),
    bookingDate: coerceString(row.bookingDate, row.BookingDate),
    periodType: coerceString(row.periodType, row.PeriodType),
    periodLabel: coerceString(row.periodLabel, row.PeriodLabel),
    roomId: coerceNumber(row.roomId, row.RoomID),
    revenue: coerceNumber(row.revenue, row.Revenue),
    revenueRank: coerceNumber(row.revenueRank, row.RevenueRank)
  };
}

function toInputDateValue(value: Date) {
  const localValue = new Date(value.getTime() - value.getTimezoneOffset() * 60000);
  return localValue.toISOString().slice(0, 10);
}

export function AdminConsole() {
  const router = useRouter();
  const { language } = useLanguage();
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;
  const currentQuarter = Math.floor((currentMonth - 1) / 3) + 1;
  const currentDateValue = toInputDateValue(today);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [addOnServices, setAddOnServices] = useState<AddOnService[]>([]);
  const [revenueRows, setRevenueRows] = useState<RevenueRow[]>([]);
  const [hotelForm, setHotelForm] = useState<HotelForm>(emptyHotelForm);
  const [roomForm, setRoomForm] = useState<RoomForm>(emptyRoomForm);
  const [customerForm, setCustomerForm] = useState<CustomerForm>(emptyCustomerForm);
  const [serviceForm, setServiceForm] = useState<AddOnServiceForm>(emptyServiceForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<"hotel" | "room" | "customer" | "service" | null>(null);
  const [bookingAction, setBookingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hotelModalOpen, setHotelModalOpen] = useState(false);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState<DeleteEntity | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [hotelQuery, setHotelQuery] = useState("");
  const [roomQuery, setRoomQuery] = useState("");
  const [roomStatusFilter, setRoomStatusFilter] = useState<RoomStatusFilter>("ALL");
  const [serviceQuery, setServiceQuery] = useState("");
  const [customerQuery, setCustomerQuery] = useState("");
  const [expandedCustomerId, setExpandedCustomerId] = useState<number | null>(null);
  const [customerBookingsById, setCustomerBookingsById] = useState<Record<number, AdminBooking[]>>({});
  const [customerBookingLoadingId, setCustomerBookingLoadingId] = useState<number | null>(null);
  const [roomOptionsByBookingId, setRoomOptionsByBookingId] = useState<Record<number, AdminBookingRoomOption[]>>({});
  const [roomOptionsLoadingId, setRoomOptionsLoadingId] = useState<number | null>(null);
  const [selectedReplacementRoomByBookingId, setSelectedReplacementRoomByBookingId] = useState<Record<number, string>>({});
  const [reportPeriodType, setReportPeriodType] = useState<ReportPeriodType>("QUARTER");
  const [reportYear, setReportYear] = useState(String(currentYear));
  const [reportQuarter, setReportQuarter] = useState(String(currentQuarter));
  const [reportMonth, setReportMonth] = useState(String(currentMonth));
  const [reportDate, setReportDate] = useState(currentDateValue);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeSection, setActiveSection] = useState<AdminSectionId>("overview");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [hpConfig, setHpConfig] = useState<any>(null);
  const [hpSaving, setHpSaving] = useState(false);
  const scrollRestoreRef = useRef<ScrollSnapshot | null>(null);

  const copy = language === "vi"
    ? {
        sessionInvalid: "Phiên đăng nhập quản trị không còn hợp lệ.",
        requestFailed: (status: number) => `Yêu cầu không thành công (mã ${status}).`,
        dashboardLoadError: "Không thể tải bảng điều hành quản trị.",
        hotelSaveError: "Không thể lưu thông tin khách sạn.",
        roomSaveError: "Không thể lưu phòng.",
        customerSaveError: "Không thể lưu khách hàng.",
        serviceSaveError: "Không thể lưu dịch vụ mua thêm.",
        hotelSaved: (editing: boolean) => editing ? "Đã cập nhật thông tin khách sạn và catalog." : "Đã thêm khách sạn mới.",
        roomSaved: (editing: boolean, count: number, roomType: string, hotelName: string) =>
          editing
            ? "Đã cập nhật thông tin phòng."
            : count > 1
              ? `Đã thêm ${count} phòng ${roomType || "cùng loại"} cho ${hotelName || "khách sạn đã chọn"}.`
              : "Đã thêm phòng mới.",
        customerSaved: (editing: boolean) => editing ? "Đã cập nhật khách hàng." : "Đã tạo khách hàng mới.",
        serviceSaved: (editing: boolean) => editing ? "Đã cập nhật dịch vụ mua thêm." : "Đã thêm dịch vụ mua thêm.",
        loading: "Đang tải dữ liệu quản trị...",
        heroEyebrow: "Bảng điều hành quản trị",
        heroTitle: "Một bảng điều hành riêng để điều phối khách sạn, phòng, hình ảnh và khách hàng.",
        heroDescription:
          "Dữ liệu khách sạn và phòng vẫn bám SQL Server, còn mô tả, thẻ tag, tiện ích và hình ảnh tiếp tục nằm trong MongoDB. Màn hình này ghép hai nguồn dữ liệu thành một luồng quản trị thống nhất cho đội vận hành.",
        links: {
          overview: "Tổng quan",
          hotels: "Khách sạn",
          rooms: "Phòng",
          services: "Dịch vụ",
          customers: "Khách hàng",
          revenue: "Doanh thu"
        },
        shortcutsEyebrow: "Lối tắt điều hướng",
        shortcutsTitle: "Nhảy nhanh tới đúng khu bạn đang cần xử lý",
        shortcutDescriptions: {
          overview: "Theo dõi số liệu chính của toàn hệ thống.",
          hotels: "Sửa catalog, thẻ tag, tiện ích và hình ảnh khách sạn.",
          rooms: "Quản lý tồn kho, loại phòng và trạng thái.",
          services: "Thêm, tắt hoặc chỉnh giá các gói mua thêm.",
          customers: "Tra cứu hồ sơ khách và giá trị đặt phòng.",
          revenue: "Đổi kỳ xem báo cáo doanh thu ngay tại chỗ."
        },
        shortcutValueRevenue: (count: number) => count > 0 ? `${count} dòng báo cáo` : "Chưa có dữ liệu",
        overviewLabels: {
          hotels: "Khách sạn",
          rooms: "Phòng",
          readyRooms: "Phòng sẵn sàng",
          customers: "Khách hàng",
          admins: "Quản trị viên",
          bookings: "Lượt đặt",
          revenue: "Tổng doanh thu"
        },
        hotelsEyebrow: "Khách sạn & catalog",
        hotelsTitle: "Quản lý khách sạn, thẻ tag, tiện ích và hình ảnh",
        addHotel: "Thêm khách sạn",
        edit: "Chỉnh sửa",
        delete: "Xóa",
        hotelMetrics: {
          rooms: "Phòng",
          available: "Sẵn sàng",
          startingRate: "Giá thấp nhất",
          endingRate: "Giá cao nhất"
        },
        hotelFormEyebrow: (editing: boolean) => editing ? "Cập nhật khách sạn" : "Tạo khách sạn",
        hotelFormTitle: "Thông tin khách sạn và nội dung hiển thị",
        hotelNamePlaceholder: "Tên khách sạn hoặc resort",
        hotelCityPlaceholder: "Thành phố",
        hotelDescriptionPlaceholder: "Mô tả khách sạn",
        hotelTagsPlaceholder: "Thẻ tag, ví dụ: luxury, beachfront, family",
        hotelTagsLabel: "Thẻ tag",
        hotelAmenitiesLabel: "Tiện ích",
        hotelAmenitiesPlaceholder: "Tiện ích, phân tách bằng dấu phẩy hoặc xuống dòng",
        hotelImagesPlaceholder: "Mỗi dòng là một URL hình ảnh",
        roomInventoryEyebrow: "Kho phòng",
        roomInventoryTitle: "Quản lý loại phòng, sức chứa và trạng thái",
        addRoom: "Phòng mới",
        roomMetrics: {
          code: "Mã phòng",
          capacity: "Sức chứa",
          basePrice: "Giá gốc",
          rate: "Giá hiện tại",
          delta: "Chênh lệch"
        },
        roomGuestCount: (count: number) => `${count} khách`,
        roomFormEyebrow: (editing: boolean) => editing ? "Cập nhật phòng" : "Tạo phòng",
        roomFormTitle: "Khai báo danh sách phòng",
        roomHotelPlaceholder: "Chọn khách sạn",
        roomTypePlaceholder: "Tên loại phòng",
        roomBasePricePlaceholder: "Giá gốc để so sánh trigger",
        roomRatePlaceholder: "Giá hiện tại",
        roomMaxGuestsPlaceholder: "Số khách tối đa",
        roomQuantityLabel: "Số lượng tạo cùng lúc",
        roomQuantityHint: (count: number, roomType: string, hotelName: string) =>
          `Lần lưu này sẽ tạo ${count} phòng ${roomType || "cùng loại"} cho ${hotelName || "khách sạn đã chọn"} với cùng giá gốc, giá hiện tại, sức chứa và trạng thái.`,
        roomInventoryGroupsEyebrow: "Nhóm phòng cùng loại",
        roomInventoryGroupsTitle: "Xem nhanh tồn kho theo loại để nhân bản",
        roomGroupTotal: "Tổng số",
        roomGroupReady: "Sẵn sàng",
        roomGroupAttention: "Cần chú ý",
        cloneRoomType: "Nhân bản loại này",
        roomModalTitle: (editing: boolean) => editing ? "Chỉnh sửa phòng" : "Tạo hoặc nhân bản phòng",
        servicesEyebrow: "Dịch vụ mua thêm",
        servicesTitle: "Quản lý gói spa, bữa sáng, đưa đón và tiện ích trả phí",
        addService: "Dịch vụ mới",
        serviceMetrics: {
          price: "Đơn giá",
          status: "Trạng thái"
        },
        serviceActive: "Đang bán",
        serviceInactive: "Đã tắt",
        serviceFormEyebrow: (editing: boolean) => editing ? "Cập nhật dịch vụ" : "Tạo dịch vụ",
        serviceFormTitle: "Thông tin dịch vụ mua thêm",
        serviceFormHint: (editing: boolean, name: string) =>
          editing
            ? `Bạn đang chỉnh sửa ${name || "dịch vụ đã chọn"}; thay đổi giá mới chỉ áp dụng cho booking tạo sau thời điểm lưu.`
            : "Dịch vụ mới sẽ xuất hiện ở trang chi tiết chỗ lưu trú để khách chọn kèm khi đặt phòng.",
        serviceNamePlaceholder: "Tên dịch vụ, ví dụ: Gói spa thư giãn",
        serviceDescriptionPlaceholder: "Mô tả ngắn cho khách hàng",
        servicePricePlaceholder: "Đơn giá",
        serviceActiveLabel: "Cho phép khách chọn dịch vụ này",
        closeModal: "Đóng",
        customersEyebrow: "Khách hàng",
        customersTitle: "Quản lý khách hàng và giá trị đặt phòng",
        addCustomer: "Khách mới",
        customerMetrics: {
          joined: "Tham gia",
          bookings: "Lượt đặt",
          lifetimeValue: "Giá trị trọn đời"
        },
        customerFormEyebrow: (editing: boolean) => editing ? "Cập nhật khách hàng" : "Tạo khách hàng",
        customerFormTitle: "Tạo hoặc cập nhật hồ sơ khách",
        customerNamePlaceholder: "Họ tên",
        customerEmailPlaceholder: "Email",
        customerPhonePlaceholder: "Số điện thoại",
        customerPasswordPlaceholder: (editing: boolean) => editing ? "Mật khẩu mới nếu muốn đổi" : "Mật khẩu khởi tạo",
        viewCustomerBookings: "Xem booking",
        hideCustomerBookings: "Ẩn booking",
        customerBookingsTitle: "Booking của tài khoản này",
        customerBookingsDescription: "Admin có thể kiểm tra từng booking, hủy từ phía quản trị hoặc chuyển sang phòng còn trống cùng khách sạn.",
        customerBookingsLoading: "Đang tải booking của khách...",
        customerBookingsEmpty: "Tài khoản này chưa có booking nào.",
        bookingDetailTitle: (id: number) => `Booking #${id}`,
        bookingStayDates: "Kỳ lưu trú",
        bookingCurrentRoom: "Phòng hiện tại",
        bookingRoomType: "Loại phòng",
        bookingTotal: "Tổng tiền",
        bookingRoomTotal: "Tiền phòng",
        bookingServiceTotal: "Dịch vụ",
        bookingServices: "Dịch vụ đã mua",
        bookingNoServices: "Không mua thêm dịch vụ.",
        bookingStatus: "Trạng thái booking",
        bookingStatusSaved: (id: number, status: string) => `Đã cập nhật booking #${id} sang ${formatBookingStatus(status, language)}.`,
        bookingRoomChanged: (id: number, roomType: string) => `Đã chuyển booking #${id} sang ${roomType}.`,
        bookingActionError: "Không thể cập nhật booking lúc này.",
        bookingActionSaving: "Đang cập nhật...",
        adminCancelBooking: "Hủy từ admin",
        adminCancelBookingConfirm: (id: number) => `Bạn chắc chắn muốn hủy booking #${id} từ phía admin?`,
        loadRoomOptions: "Chọn phòng đổi",
        roomOptionsLoading: "Đang tải phòng còn trống...",
        roomOptionsEmpty: "Không có phòng thay thế còn trống cho kỳ lưu trú này.",
        replacementRoomLabel: "Phòng thay thế",
        applyRoomChange: "Đổi / nâng hạng phòng",
        roomOptionSummary: (roomId: number, roomType: string, guests: number, rate: string) => `#${roomId} · ${roomType} · ${guests} khách · ${rate}/đêm`,
        roomPriceDelta: (amount: string) => `Chênh lệch kỳ lưu trú: ${amount}`,
        revenueEyebrow: "Phân tích doanh thu",
        revenueTitle: "Báo cáo doanh thu theo kỳ bạn chọn",
        revenueDescription:
          "Chọn năm, quý, tháng hoặc một ngày cụ thể để xem top phòng theo doanh thu mà không cần rời khỏi bảng điều hành này.",
        reportFilterTitle: "Chọn kỳ xem báo cáo",
        reportFilterDescription: "Bộ lọc này gọi trực tiếp báo cáo SQL để admin đổi góc nhìn theo thời gian chỉ với một lần bấm.",
        reportPeriodTypeLabel: "Kiểu báo cáo",
        reportYearLabel: "Năm",
        reportQuarterLabel: "Quý",
        reportMonthLabel: "Tháng",
        reportDateLabel: "Ngày cụ thể",
        reportApply: "Xem báo cáo",
        reportReset: "Về kỳ hiện tại",
        reportLoading: "Đang tải báo cáo...",
        reportEmpty: "Chưa có dữ liệu doanh thu cho bộ lọc đang chọn.",
        reportPeriodOptions: {
          QUARTER: "Theo quý",
          YEAR: "Theo năm",
          MONTH: "Theo tháng",
          DAY: "Theo ngày"
        },
        reportQuarterOption: (value: number) => `Quý ${value}`,
        reportMonthOption: (value: number) => `Tháng ${value}`,
        reportActiveSummary: (periodType: ReportPeriodType, year: string, quarter: string, month: string, date: string) => {
          if (periodType === "YEAR") {
            return `Đang xem năm ${year}`;
          }
          if (periodType === "MONTH") {
            return `Đang xem tháng ${month}/${year}`;
          }
          if (periodType === "DAY") {
            return `Đang xem ngày ${date}`;
          }
          return `Đang xem quý ${quarter}/${year}`;
        },
        revenueMetrics: {
          reportPeriod: "Kỳ báo cáo",
          roomCode: "Mã phòng",
          revenue: "Doanh thu"
        },
        rankLabel: (rank: number) => `Hạng #${rank}`,
        deleteModalTitle: "Xác nhận xóa",
        deleteModalSubtitle: "Hành động này sẽ tác động trực tiếp lên dữ liệu vận hành.",
        deleteModalBlocked: "Mục này chưa thể xóa ngay lúc này.",
        deleteCancel: "Hủy",
        deleteConfirmButton: "Xóa ngay",
        deleting: "Đang xóa...",
        hotelDeleted: (name: string) => `Đã xóa khách sạn ${name}.`,
        roomDeleted: (roomType: string, hotelName: string) => `Đã xóa phòng ${roomType || "đã chọn"} của ${hotelName || "khách sạn"}.`,
        customerDeleted: (name: string) => `Đã xóa hồ sơ ${name}.`,
        serviceDeleted: (name: string) => `Đã tắt dịch vụ ${name}.`,
        deleteHotelTitle: (name: string) => `Xóa khách sạn ${name}`,
        deleteHotelDescription: (name: string, city: string) => `Khách sạn ${name} tại ${formatCityLabel(city, language)} sẽ bị xóa khỏi danh sách quản trị và catalog MongoDB.`,
        deleteHotelBlockedReason: (count: number) => `Khách sạn này vẫn còn ${count} phòng. Hãy dọn toàn bộ phòng trước khi xóa khách sạn.`,
        deleteRoomTitle: (roomType: string) => `Xóa phòng ${roomType || "đã chọn"}`,
        deleteRoomDescription: (roomType: string, hotelName: string) => `Phòng ${roomType || "đã chọn"} thuộc ${hotelName || "khách sạn này"} sẽ bị gỡ khỏi tồn kho nếu không còn booking hoặc log giá.`,
        deleteRoomWarning: "Nếu phòng đã từng có booking hoặc nhật ký thay đổi giá, backend sẽ từ chối xóa để giữ toàn vẹn dữ liệu.",
        deleteCustomerTitle: (name: string) => `Xóa khách hàng ${name}`,
        deleteCustomerDescription: (name: string, email: string) => `Hồ sơ của ${name || "khách hàng này"} với email ${email} sẽ bị xóa khỏi danh sách khách hàng.`,
        deleteCustomerBlockedBookings: (count: number) => `Khách hàng này đã có ${count} lượt đặt. Hệ thống sẽ không cho xóa để tránh mất liên kết lịch sử.`,
        deleteCustomerBlockedAdmin: "Tài khoản quản trị không thể bị xóa từ màn hình khách hàng.",
        deleteServiceTitle: (name: string) => `Tắt dịch vụ ${name}`,
        deleteServiceDescription: (name: string) => `Dịch vụ ${name || "đã chọn"} sẽ không còn xuất hiện cho khách chọn, nhưng booking cũ vẫn giữ snapshot dịch vụ đã mua.`,
        deleteServiceWarning: "Hệ thống dùng xóa mềm để không làm mất dữ liệu dịch vụ trong các booking trước đó.",
        saving: "Đang lưu...",
        saveHotel: (editing: boolean) => editing ? "Cập nhật khách sạn" : "Thêm khách sạn",
        saveRoom: (editing: boolean, count: number) => editing ? "Cập nhật phòng" : count > 1 ? `Thêm ${count} phòng` : "Thêm phòng",
        saveCustomer: (editing: boolean) => editing ? "Cập nhật khách" : "Thêm khách",
        saveService: (editing: boolean) => editing ? "Cập nhật dịch vụ" : "Thêm dịch vụ",
        resetForm: "Làm mới form",
        searchHotelsPlaceholder: "Tìm theo tên khách sạn, thành phố, tag hoặc tiện ích",
        searchRoomsPlaceholder: "Tìm theo khách sạn, loại phòng hoặc mã phòng",
        searchServicesPlaceholder: "Tìm theo tên hoặc mô tả dịch vụ",
        searchCustomersPlaceholder: "Tìm theo tên, email hoặc số điện thoại",
        allStatuses: "Tất cả trạng thái",
        showing: (current: number, total: number) => `Hiển thị ${current}/${total} mục`,
        emptyHotels: "Không có khách sạn nào khớp bộ lọc hiện tại.",
        emptyRooms: "Không có phòng nào khớp bộ lọc hiện tại.",
        emptyServices: "Không có dịch vụ nào khớp bộ lọc hiện tại.",
        emptyCustomers: "Không có khách hàng nào khớp bộ lọc hiện tại.",
        insights: {
          occupancy: "Công suất hiện tại",
          attentionRooms: "Phòng cần theo dõi",
          vipCustomer: "Khách giá trị cao",
          leadCity: "Thành phố trọng điểm"
        },
        attentionRoomsValue: (count: number) => `${count} phòng`,
        vipFallback: "Chưa có dữ liệu",
        leadCityFallback: "Chưa xác định",
        hotelFormHint: (editing: boolean, name: string) =>
          editing
            ? `Bạn đang chỉnh sửa ${name || "khách sạn đã chọn"} và sẽ đồng bộ cả catalog hiển thị.`
            : "Tạo khách sạn mới và cập nhật luôn mô tả, tag, tiện ích, hình ảnh trong cùng một lần lưu.",
        roomFormHint: (editing: boolean, roomType: string) =>
          editing
            ? `Bạn đang chỉnh sửa ${roomType || "phòng đã chọn"} và có thể cập nhật khách sạn, giá gốc, giá hiện tại, sức chứa hoặc trạng thái.`
            : "Tạo phòng mới với giá gốc và giá hiện tại tách riêng để dễ demo trigger thay đổi giá.",
        customerFormHint: (editing: boolean, name: string) =>
          editing
            ? `Bạn đang chỉnh sửa hồ sơ của ${name || "khách hàng đã chọn"}; có thể bỏ trống mật khẩu nếu không muốn đổi.`
            : "Tạo nhanh hồ sơ khách hàng mới cho các trường hợp nhập liệu hộ hoặc hỗ trợ tại quầy.",
        hpEyebrow: "Quản lý trang chủ",
        hpTitle: "Chỉnh sửa nội dung hiển thị trên trang chủ",
        hpSave: "Lưu thay đổi",
        hpSaving: "Đang lưu...",
        hpSaved: "Đã cập nhật trang chủ.",
        hpError: "Không thể lưu cấu hình trang chủ.",
        hpServicesLabel: "Dịch vụ nổi bật",
        hpStatsLabel: "Số liệu thống kê",
        hpArticlesLabel: "Bài viết",
        hpCtaLabel: "Banner kêu gọi hành động",
        hpAddItem: "Thêm mục",
        hpRemoveItem: "Xóa",
        hpHomepage: "Trang chủ",
        hpHomepageDesc: "Quản lý dịch vụ, số liệu, bài viết và CTA."
      }
    : {
        sessionInvalid: "The admin session is no longer valid.",
        requestFailed: (status: number) => `The request could not be completed (status ${status}).`,
        dashboardLoadError: "We cannot load the admin dashboard right now.",
        hotelSaveError: "We cannot save the hotel details right now.",
        roomSaveError: "We cannot save the room right now.",
        customerSaveError: "We cannot save the customer right now.",
        serviceSaveError: "We cannot save the extra service right now.",
        hotelSaved: (editing: boolean) => editing ? "The hotel and catalog details have been updated." : "A new hotel has been added.",
        roomSaved: (editing: boolean, count: number, roomType: string, hotelName: string) =>
          editing
            ? "The room details have been updated."
            : count > 1
              ? `Added ${count} ${roomType || "new"} rooms for ${hotelName || "the selected hotel"}.`
              : "A new room has been added.",
        customerSaved: (editing: boolean) => editing ? "The customer has been updated." : "A new customer has been created.",
        serviceSaved: (editing: boolean) => editing ? "The extra service has been updated." : "A new extra service has been added.",
        loading: "Loading admin data...",
        heroEyebrow: "Admin Control Center",
        heroTitle: "A dedicated dashboard for coordinating hotels, rooms, images, and customers.",
        heroDescription:
          "Hotel and room inventory stays anchored in SQL Server, while descriptions, tags, amenities, and image galleries remain in MongoDB. This screen brings both sources together into one admin workflow for operations.",
        links: {
          overview: "Overview",
          hotels: "Hotels",
          rooms: "Rooms",
          services: "Services",
          customers: "Customers",
          revenue: "Revenue"
        },
        shortcutsEyebrow: "Quick navigation",
        shortcutsTitle: "Jump straight to the section you need to operate",
        shortcutDescriptions: {
          overview: "Track the headline numbers across the platform.",
          hotels: "Update hotel catalog details, tags, amenities, and images.",
          rooms: "Manage room inventory, types, and statuses.",
          services: "Add, disable, or reprice extra service packages.",
          customers: "Review guest profiles and booking value.",
          revenue: "Switch the revenue report period without leaving the page."
        },
        shortcutValueRevenue: (count: number) => count > 0 ? `${count} report rows` : "No data yet",
        overviewLabels: {
          hotels: "Hotels",
          rooms: "Rooms",
          readyRooms: "Ready rooms",
          customers: "Customers",
          admins: "Administrators",
          bookings: "Bookings",
          revenue: "Total revenue"
        },
        hotelsEyebrow: "Hotels & Catalog",
        hotelsTitle: "Manage hotels, tags, amenities, and image galleries",
        addHotel: "Add hotel",
        edit: "Edit",
        delete: "Delete",
        hotelMetrics: {
          rooms: "Rooms",
          available: "Available",
          startingRate: "Lowest rate",
          endingRate: "Highest rate"
        },
        hotelFormEyebrow: (editing: boolean) => editing ? "Update hotel" : "Create hotel",
        hotelFormTitle: "Hotel details and storefront content",
        hotelNamePlaceholder: "Hotel or resort name",
        hotelCityPlaceholder: "City",
        hotelDescriptionPlaceholder: "Hotel description",
        hotelTagsPlaceholder: "Tags, for example: luxury, beachfront, family",
        hotelTagsLabel: "Tags",
        hotelAmenitiesLabel: "Amenities",
        hotelAmenitiesPlaceholder: "Amenities, separated by commas or new lines",
        hotelImagesPlaceholder: "One image URL per line",
        roomInventoryEyebrow: "Room Inventory",
        roomInventoryTitle: "Manage room types, capacities, and statuses",
        addRoom: "New room",
        roomMetrics: {
          code: "Room ID",
          capacity: "Capacity",
          basePrice: "Base price",
          rate: "Current rate",
          delta: "Delta"
        },
        roomGuestCount: (count: number) => `${count} guest${count === 1 ? "" : "s"}`,
        roomFormEyebrow: (editing: boolean) => editing ? "Update room" : "Create room",
        roomFormTitle: "Define room inventory",
        roomHotelPlaceholder: "Choose a hotel",
        roomTypePlaceholder: "Room type",
        roomBasePricePlaceholder: "Base price for trigger comparison",
        roomRatePlaceholder: "Current room rate",
        roomMaxGuestsPlaceholder: "Maximum guests",
        roomQuantityLabel: "Create this many at once",
        roomQuantityHint: (count: number, roomType: string, hotelName: string) =>
          `This save will create ${count} ${roomType || "matching"} rooms for ${hotelName || "the selected hotel"} with the same base price, current rate, capacity, and status.`,
        roomInventoryGroupsEyebrow: "Room type groups",
        roomInventoryGroupsTitle: "Inventory at a glance for faster cloning",
        roomGroupTotal: "Total",
        roomGroupReady: "Available",
        roomGroupAttention: "Attention",
        cloneRoomType: "Clone this type",
        roomModalTitle: (editing: boolean) => editing ? "Edit room" : "Create or clone rooms",
        servicesEyebrow: "Extra Services",
        servicesTitle: "Manage spa, breakfast, transfers, and paid add-ons",
        addService: "New service",
        serviceMetrics: {
          price: "Unit price",
          status: "Status"
        },
        serviceActive: "Available",
        serviceInactive: "Disabled",
        serviceFormEyebrow: (editing: boolean) => editing ? "Update service" : "Create service",
        serviceFormTitle: "Extra service details",
        serviceFormHint: (editing: boolean, name: string) =>
          editing
            ? `You are editing ${name || "the selected service"}; new pricing only applies to bookings created after saving.`
            : "New services appear on the stay detail page so guests can add them while booking.",
        serviceNamePlaceholder: "Service name, for example: Relaxing spa package",
        serviceDescriptionPlaceholder: "Short customer-facing description",
        servicePricePlaceholder: "Unit price",
        serviceActiveLabel: "Let guests choose this service",
        closeModal: "Close",
        customersEyebrow: "Customers",
        customersTitle: "Manage customers and booking value",
        addCustomer: "New customer",
        customerMetrics: {
          joined: "Joined",
          bookings: "Bookings",
          lifetimeValue: "Lifetime value"
        },
        customerFormEyebrow: (editing: boolean) => editing ? "Update customer" : "Create customer",
        customerFormTitle: "Create or update a guest profile",
        customerNamePlaceholder: "Full name",
        customerEmailPlaceholder: "Email",
        customerPhonePlaceholder: "Phone number",
        customerPasswordPlaceholder: (editing: boolean) => editing ? "New password if you want to change it" : "Initial password",
        viewCustomerBookings: "View bookings",
        hideCustomerBookings: "Hide bookings",
        customerBookingsTitle: "Bookings for this account",
        customerBookingsDescription: "Admins can inspect each booking, cancel it from the admin side, or move it to another available room in the same hotel.",
        customerBookingsLoading: "Loading customer bookings...",
        customerBookingsEmpty: "This account has no bookings yet.",
        bookingDetailTitle: (id: number) => `Booking #${id}`,
        bookingStayDates: "Stay dates",
        bookingCurrentRoom: "Current room",
        bookingRoomType: "Room type",
        bookingTotal: "Total",
        bookingRoomTotal: "Room total",
        bookingServiceTotal: "Services",
        bookingServices: "Purchased services",
        bookingNoServices: "No extra services purchased.",
        bookingStatus: "Booking status",
        bookingStatusSaved: (id: number, status: string) => `Booking #${id} was updated to ${formatBookingStatus(status, language)}.`,
        bookingRoomChanged: (id: number, roomType: string) => `Booking #${id} was moved to ${roomType}.`,
        bookingActionError: "Cannot update this booking right now.",
        bookingActionSaving: "Updating...",
        adminCancelBooking: "Cancel from admin",
        adminCancelBookingConfirm: (id: number) => `Cancel booking #${id} from the admin side?`,
        loadRoomOptions: "Choose replacement room",
        roomOptionsLoading: "Loading available rooms...",
        roomOptionsEmpty: "No replacement rooms are available for this stay period.",
        replacementRoomLabel: "Replacement room",
        applyRoomChange: "Move / upgrade room",
        roomOptionSummary: (roomId: number, roomType: string, guests: number, rate: string) => `#${roomId} · ${roomType} · ${guests} guests · ${rate}/night`,
        roomPriceDelta: (amount: string) => `Stay price difference: ${amount}`,
        revenueEyebrow: "Revenue Analytics",
        revenueTitle: "Revenue report for the period you choose",
        revenueDescription:
          "Choose a year, quarter, month, or exact day to inspect the top-performing rooms without leaving the admin dashboard.",
        reportFilterTitle: "Choose the reporting period",
        reportFilterDescription: "This filter calls the SQL report directly so the admin team can change the time lens with one action.",
        reportPeriodTypeLabel: "Report type",
        reportYearLabel: "Year",
        reportQuarterLabel: "Quarter",
        reportMonthLabel: "Month",
        reportDateLabel: "Specific day",
        reportApply: "Load report",
        reportReset: "Use current period",
        reportLoading: "Loading report...",
        reportEmpty: "No revenue data matches the selected filter.",
        reportPeriodOptions: {
          QUARTER: "By quarter",
          YEAR: "By year",
          MONTH: "By month",
          DAY: "By day"
        },
        reportQuarterOption: (value: number) => `Quarter ${value}`,
        reportMonthOption: (value: number) => `Month ${value}`,
        reportActiveSummary: (periodType: ReportPeriodType, year: string, quarter: string, month: string, date: string) => {
          if (periodType === "YEAR") {
            return `Viewing year ${year}`;
          }
          if (periodType === "MONTH") {
            return `Viewing month ${month}/${year}`;
          }
          if (periodType === "DAY") {
            return `Viewing date ${date}`;
          }
          return `Viewing quarter ${quarter}/${year}`;
        },
        revenueMetrics: {
          reportPeriod: "Reporting period",
          roomCode: "Room ID",
          revenue: "Revenue"
        },
        rankLabel: (rank: number) => `Rank #${rank}`,
        deleteModalTitle: "Confirm deletion",
        deleteModalSubtitle: "This action changes live operational data.",
        deleteModalBlocked: "This record cannot be deleted right now.",
        deleteCancel: "Cancel",
        deleteConfirmButton: "Delete now",
        deleting: "Deleting...",
        hotelDeleted: (name: string) => `Deleted hotel ${name}.`,
        roomDeleted: (roomType: string, hotelName: string) => `Deleted ${roomType || "the selected"} room from ${hotelName || "the hotel"}.`,
        customerDeleted: (name: string) => `Deleted profile ${name}.`,
        serviceDeleted: (name: string) => `Disabled service ${name}.`,
        deleteHotelTitle: (name: string) => `Delete hotel ${name}`,
        deleteHotelDescription: (name: string, city: string) => `${name} in ${formatCityLabel(city, language)} will be removed from the admin list and MongoDB catalog.`,
        deleteHotelBlockedReason: (count: number) => `This hotel still has ${count} rooms. Clear every room before deleting the hotel.`,
        deleteRoomTitle: (roomType: string) => `Delete ${roomType || "selected"} room`,
        deleteRoomDescription: (roomType: string, hotelName: string) => `${roomType || "The selected room"} in ${hotelName || "this hotel"} will be removed only if it has no bookings or rate-change logs.`,
        deleteRoomWarning: "If the room already has bookings or rate-change logs, the backend will reject the deletion to preserve reporting integrity.",
        deleteCustomerTitle: (name: string) => `Delete customer ${name}`,
        deleteCustomerDescription: (name: string, email: string) => `The profile for ${name || "this customer"} with email ${email} will be removed from the customer list.`,
        deleteCustomerBlockedBookings: (count: number) => `This customer already has ${count} bookings. Deletion stays blocked to preserve history links.`,
        deleteCustomerBlockedAdmin: "Admin accounts cannot be deleted from the customer screen.",
        deleteServiceTitle: (name: string) => `Disable service ${name}`,
        deleteServiceDescription: (name: string) => `${name || "The selected service"} will no longer be available to guests, while old bookings keep their purchased service snapshot.`,
        deleteServiceWarning: "This is a soft delete so previous booking service records remain intact.",
        saving: "Saving...",
        saveHotel: (editing: boolean) => editing ? "Update hotel" : "Add hotel",
        saveRoom: (editing: boolean, count: number) => editing ? "Update room" : count > 1 ? `Add ${count} rooms` : "Add room",
        saveCustomer: (editing: boolean) => editing ? "Update customer" : "Add customer",
        saveService: (editing: boolean) => editing ? "Update service" : "Add service",
        resetForm: "Reset form",
        searchHotelsPlaceholder: "Search by hotel name, city, tag, or amenity",
        searchRoomsPlaceholder: "Search by hotel, room type, or room ID",
        searchServicesPlaceholder: "Search by service name or description",
        searchCustomersPlaceholder: "Search by name, email, or phone number",
        allStatuses: "All statuses",
        showing: (current: number, total: number) => `Showing ${current}/${total} items`,
        emptyHotels: "No hotels match the current filter.",
        emptyRooms: "No rooms match the current filter.",
        emptyServices: "No services match the current filter.",
        emptyCustomers: "No customers match the current filter.",
        insights: {
          occupancy: "Current occupancy",
          attentionRooms: "Rooms needing attention",
          vipCustomer: "Top-value customer",
          leadCity: "Lead city"
        },
        attentionRoomsValue: (count: number) => `${count} rooms`,
        vipFallback: "No customer data yet",
        leadCityFallback: "Not available yet",
        hotelFormHint: (editing: boolean, name: string) =>
          editing
            ? `You are editing ${name || "the selected hotel"} and its storefront catalog together.`
            : "Create a hotel and update its description, tags, amenities, and gallery in one save flow.",
        roomFormHint: (editing: boolean, roomType: string) =>
          editing
            ? `You are editing ${roomType || "the selected room"} and can still update its hotel, base price, current rate, capacity, or status.`
            : "Create a new room with separate base price and current rate so the price trigger is easy to demonstrate.",
        customerFormHint: (editing: boolean, name: string) =>
          editing
            ? `You are editing ${name || "the selected customer"}; leave the password blank if it should stay unchanged.`
            : "Quickly create a customer profile for assisted check-in or manual operations.",
        hpEyebrow: "Homepage Management",
        hpTitle: "Edit the content shown on the homepage",
        hpSave: "Save changes",
        hpSaving: "Saving...",
        hpSaved: "Homepage updated.",
        hpError: "Cannot save homepage config.",
        hpServicesLabel: "Featured Services",
        hpStatsLabel: "Statistics",
        hpArticlesLabel: "Articles",
        hpCtaLabel: "Call-to-Action Banner",
        hpAddItem: "Add item",
        hpRemoveItem: "Remove",
        hpHomepage: "Homepage",
        hpHomepageDesc: "Manage services, stats, articles, and CTA."
      };

  const filteredHotels = hotels.filter((hotel) =>
    matchesKeyword(
      [hotel.name, hotel.city, hotel.description, hotel.tags.join(" "), hotel.amenities.join(" ")],
      hotelQuery
    )
  );
  const filteredRooms = rooms.filter((room) =>
    matchesKeyword([room.hotelName, room.city, room.roomType, room.roomId, room.basePrice, room.rate], roomQuery) &&
    (roomStatusFilter === "ALL" || room.status === roomStatusFilter)
  );
  const filteredAddOnServices = addOnServices.filter((service) =>
    matchesKeyword([service.name, service.description, service.price], serviceQuery)
  );
  const filteredCustomers = customers.filter((customer) =>
    matchesKeyword([customer.fullName, customer.email, customer.phone], customerQuery)
  );
  const expandedCustomerBookings = expandedCustomerId ? customerBookingsById[expandedCustomerId] ?? [] : [];
  const selectedRoomHotel = hotels.find((hotel) => String(hotel.hotelId) === roomForm.hotelId) ?? null;
  const anyModalOpen = hotelModalOpen || roomModalOpen || customerModalOpen || serviceModalOpen || deleteConfirm !== null;
  const roomFormEditing = roomForm.roomId !== null;
  const serviceFormEditing = serviceForm.serviceId !== null;
  const occupancyRate = overview && overview.roomCount > 0
    ? Math.round(((overview.roomCount - overview.availableRoomCount) / overview.roomCount) * 100)
    : 0;
  const attentionRoomCount = rooms.filter((room) => room.status.toLowerCase() !== "available").length;
  const topCustomer = customers.reduce<Customer | null>((currentBest, customer) => {
    if (!currentBest || customer.lifetimeValue > currentBest.lifetimeValue) {
      return customer;
    }
    return currentBest;
  }, null);
  const leadingCity = Array.from(
    rooms.reduce((accumulator, room) => {
      accumulator.set(room.city, (accumulator.get(room.city) ?? 0) + 1);
      return accumulator;
    }, new Map<string, number>())
  ).sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))[0];
  const hotelFormValid = hotelForm.name.trim().length > 0 && hotelForm.city.trim().length > 0;
  const roomBasePrice = Number(roomForm.basePrice);
  const roomRate = Number(roomForm.rate);
  const roomCapacity = Number(roomForm.maxGuests);
  const roomQuantity = Number(roomForm.quantity);
  const roomQuantityValid = Number.isFinite(roomQuantity) && roomQuantity >= 1;
  const roomFormValid =
    roomForm.hotelId.length > 0 &&
    roomForm.roomType.trim().length > 0 &&
    Number.isFinite(roomBasePrice) &&
    roomBasePrice > 0 &&
    Number.isFinite(roomRate) &&
    roomRate > 0 &&
    Number.isFinite(roomCapacity) &&
    roomCapacity >= 1 &&
    roomQuantityValid;
  const roomInventoryGroups = groupRoomInventory(filteredRooms);
  const customerFormValid =
    customerForm.fullName.trim().length > 0 &&
    customerForm.email.trim().length > 0 &&
    customerForm.phone.trim().length > 0 &&
    (customerForm.customerId !== null || customerForm.password.trim().length > 0);
  const servicePrice = Number(serviceForm.price);
  const serviceFormValid =
    serviceForm.name.trim().length > 0 &&
    Number.isFinite(servicePrice) &&
    servicePrice >= 0;
  const reportYearNumber = Number(reportYear);
  const reportQuarterNumber = Number(reportQuarter);
  const reportMonthNumber = Number(reportMonth);
  const reportFormValid =
    reportPeriodType === "YEAR"
      ? Number.isFinite(reportYearNumber) && reportYearNumber > 0
      : reportPeriodType === "MONTH"
        ? Number.isFinite(reportYearNumber) && reportYearNumber > 0 && Number.isFinite(reportMonthNumber) && reportMonthNumber >= 1 && reportMonthNumber <= 12
        : reportPeriodType === "DAY"
          ? reportDate.trim().length > 0
          : Number.isFinite(reportYearNumber) && reportYearNumber > 0 && Number.isFinite(reportQuarterNumber) && reportQuarterNumber >= 1 && reportQuarterNumber <= 4;
  const shortcutCards: Array<{
    id: AdminSectionId;
    label: string;
    description: string;
    value: string;
  }> = [
    {
      id: "overview",
      label: copy.links.overview,
      description: copy.shortcutDescriptions.overview,
      value: overview ? overview.bookingCount.toLocaleString(language === "vi" ? "vi-VN" : "en-US") : "0"
    },
    {
      id: "resorts",
      label: copy.links.hotels,
      description: copy.shortcutDescriptions.hotels,
      value: hotels.length.toLocaleString(language === "vi" ? "vi-VN" : "en-US")
    },
    {
      id: "rooms",
      label: copy.links.rooms,
      description: copy.shortcutDescriptions.rooms,
      value: rooms.length.toLocaleString(language === "vi" ? "vi-VN" : "en-US")
    },
    {
      id: "services",
      label: copy.links.services,
      description: copy.shortcutDescriptions.services,
      value: addOnServices.length.toLocaleString(language === "vi" ? "vi-VN" : "en-US")
    },
    {
      id: "customers",
      label: copy.links.customers,
      description: copy.shortcutDescriptions.customers,
      value: customers.length.toLocaleString(language === "vi" ? "vi-VN" : "en-US")
    },
    {
      id: "revenue",
      label: copy.links.revenue,
      description: copy.shortcutDescriptions.revenue,
      value: copy.shortcutValueRevenue(revenueRows.length)
    },
    {
      id: "homepage",
      label: copy.hpHomepage,
      description: copy.hpHomepageDesc,
      value: hpConfig ? "✓" : "—"
    }
  ];
  const sidebarToggleLabel = sidebarOpen
    ? language === "vi" ? "Thu gọn" : "Collapse"
    : "Menu";

  const getToken = () => localStorage.getItem("customerToken") ?? "";

  const captureScrollForRefresh = () => {
    scrollRestoreRef.current = {
      left: window.scrollX,
      top: window.scrollY
    };
  };

  const requestJson = async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        ...(init?.headers ?? {}),
        Authorization: `Bearer ${getToken()}`
      }
    });

    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json") ? await response.json() : null;

    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem("customerToken");
      localStorage.removeItem("customerId");
      localStorage.removeItem("userRole");
      window.dispatchEvent(new Event("auth-changed"));
      router.replace("/login");
      throw new Error(copy.sessionInvalid);
    }

    if (!response.ok) {
      throw new Error(payload?.message ?? copy.requestFailed(response.status));
    }

    return payload as T;
  };

  const buildRevenueReportPath = (filters?: {
    periodType: ReportPeriodType;
    year: string;
    quarter: string;
    month: string;
    date: string;
  }) => {
    const nextFilters = filters ?? {
      periodType: reportPeriodType,
      year: reportYear,
      quarter: reportQuarter,
      month: reportMonth,
      date: reportDate
    };

    const params = new URLSearchParams({ periodType: nextFilters.periodType });
    if (nextFilters.periodType === "YEAR") {
      params.set("year", nextFilters.year);
    } else if (nextFilters.periodType === "MONTH") {
      params.set("year", nextFilters.year);
      params.set("month", nextFilters.month);
    } else if (nextFilters.periodType === "DAY") {
      params.set("date", nextFilters.date);
    } else {
      params.set("year", nextFilters.year);
      params.set("quarter", nextFilters.quarter);
    }

    return `/admin/reports/top-revenue?${params.toString()}`;
  };

  const loadRevenue = async (filters?: {
    periodType: ReportPeriodType;
    year: string;
    quarter: string;
    month: string;
    date: string;
  }) => {
    setReportLoading(true);

    try {
      const revenueData = await requestJson<RevenueRowPayload[]>(buildRevenueReportPath(filters));
      setRevenueRows(revenueData.map(normalizeRevenueRow));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : copy.dashboardLoadError);
    } finally {
      setReportLoading(false);
    }
  };

  const loadDashboard = async (options: DashboardLoadOptions = {}) => {
    const showLoading = options.showLoading ?? overview === null;
    if (options.preserveScroll) {
      captureScrollForRefresh();
    }
    if (showLoading) {
      setLoading(true);
    }
    setError(null);

    try {
      const [overviewData, hotelData, roomData, customerData, serviceData] = await Promise.all([
        requestJson<Overview>("/admin/overview"),
        requestJson<Hotel[]>("/admin/hotels"),
        requestJson<Room[]>("/admin/rooms"),
        requestJson<Customer[]>("/admin/customers"),
        requestJson<AddOnService[]>("/admin/add-on-services")
      ]);

      setOverview(overviewData);
      setHotels(hotelData);
      setRooms(roomData);
      setCustomers(customerData);
      setAddOnServices(serviceData);

      try {
        const hpData = await requestJson<any>("/admin/homepage-config");
        if (hpData) setHpConfig(hpData);
      } catch { /* no config yet */ }

      setRoomForm((current) => {
        if (current.hotelId || hotelData.length === 0) {
          return current;
        }
        return { ...current, hotelId: String(hotelData[0].hotelId) };
      });

      await loadRevenue();
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : copy.dashboardLoadError);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const refreshAdminSummaryData = async (options: { preserveScroll?: boolean } = {}) => {
    if (options.preserveScroll) {
      captureScrollForRefresh();
    }
    const [overviewData, roomData, customerData] = await Promise.all([
      requestJson<Overview>("/admin/overview"),
      requestJson<Room[]>("/admin/rooms"),
      requestJson<Customer[]>("/admin/customers")
    ]);
    setOverview(overviewData);
    setRooms(roomData);
    setCustomers(customerData);
  };

  const refreshCustomerBookings = async (customerId: number, showSpinner = true) => {
    if (showSpinner) {
      setCustomerBookingLoadingId(customerId);
    }

    try {
      const bookingData = await requestJson<AdminBooking[]>(`/admin/customers/${customerId}/bookings`);
      setCustomerBookingsById((current) => ({ ...current, [customerId]: bookingData }));
      return bookingData;
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : copy.dashboardLoadError);
      return [];
    } finally {
      if (showSpinner) {
        setCustomerBookingLoadingId(null);
      }
    }
  };

  const toggleCustomerBookings = async (customer: Customer) => {
    setError(null);
    setMessage(null);

    if (expandedCustomerId === customer.customerId) {
      setExpandedCustomerId(null);
      return;
    }

    setExpandedCustomerId(customer.customerId);
    if (!customerBookingsById[customer.customerId]) {
      await refreshCustomerBookings(customer.customerId);
    }
  };

  const updateBookingInCache = (booking: AdminBooking) => {
    setCustomerBookingsById((current) => {
      const bookings = current[booking.customerId] ?? [];
      return {
        ...current,
        [booking.customerId]: bookings.map((item) => item.bookingId === booking.bookingId ? booking : item)
      };
    });
  };

  const updateCustomerBookingStatus = async (booking: AdminBooking, status: string) => {
    if (status === booking.status) {
      return;
    }

    if (status === "CANCELLED" && !window.confirm(copy.adminCancelBookingConfirm(booking.bookingId))) {
      return;
    }

    const actionKey = `status-${booking.bookingId}`;
    setBookingAction(actionKey);
    setError(null);
    setMessage(null);

    try {
      const updatedBooking = await requestJson<AdminBooking>(`/admin/bookings/${booking.bookingId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      updateBookingInCache(updatedBooking);
      setMessage(copy.bookingStatusSaved(updatedBooking.bookingId, updatedBooking.status));
      await refreshAdminSummaryData({ preserveScroll: true });
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : copy.bookingActionError);
    } finally {
      setBookingAction(null);
    }
  };

  const loadReplacementRoomOptions = async (booking: AdminBooking) => {
    const actionKey = `options-${booking.bookingId}`;
    setRoomOptionsLoadingId(booking.bookingId);
    setBookingAction(actionKey);
    setError(null);

    try {
      const options = await requestJson<AdminBookingRoomOption[]>(`/admin/bookings/${booking.bookingId}/room-options`);
      setRoomOptionsByBookingId((current) => ({ ...current, [booking.bookingId]: options }));
      setSelectedReplacementRoomByBookingId((current) => ({
        ...current,
        [booking.bookingId]: current[booking.bookingId] ?? (options[0] ? String(options[0].roomId) : "")
      }));
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : copy.bookingActionError);
    } finally {
      setRoomOptionsLoadingId(null);
      setBookingAction(null);
    }
  };

  const changeCustomerBookingRoom = async (booking: AdminBooking) => {
    const selectedRoomId = Number(selectedReplacementRoomByBookingId[booking.bookingId]);
    if (!Number.isFinite(selectedRoomId) || selectedRoomId <= 0) {
      return;
    }

    const actionKey = `room-${booking.bookingId}`;
    setBookingAction(actionKey);
    setError(null);
    setMessage(null);

    try {
      const updatedBooking = await requestJson<AdminBooking>(`/admin/bookings/${booking.bookingId}/room`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId: selectedRoomId })
      });
      updateBookingInCache(updatedBooking);
      setRoomOptionsByBookingId((current) => {
        const next = { ...current };
        delete next[booking.bookingId];
        return next;
      });
      setSelectedReplacementRoomByBookingId((current) => {
        const next = { ...current };
        delete next[booking.bookingId];
        return next;
      });
      setMessage(copy.bookingRoomChanged(updatedBooking.bookingId, updatedBooking.roomType));
      await refreshAdminSummaryData({ preserveScroll: true });
      await refreshCustomerBookings(updatedBooking.customerId, false);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : copy.bookingActionError);
    } finally {
      setBookingAction(null);
    }
  };

  useEffect(() => {
    const role = localStorage.getItem("userRole");
    if (role !== "ADMIN") {
      router.replace("/login");
      return;
    }

    loadDashboard();
  }, [router, language]);

  useEffect(() => {
    if (loading || !scrollRestoreRef.current) {
      return;
    }

    const snapshot = scrollRestoreRef.current;
    const frameId = window.requestAnimationFrame(() => {
      window.scrollTo({ left: snapshot.left, top: snapshot.top, behavior: "auto" });
      if (scrollRestoreRef.current === snapshot) {
        scrollRestoreRef.current = null;
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  });

  useEffect(() => {
    if (!anyModalOpen) {
      return;
    }

    const originalOverflow = document.body.style.overflow;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHotelModalOpen(false);
        setRoomModalOpen(false);
        setCustomerModalOpen(false);
        setServiceModalOpen(false);
        if (!deleting) {
          setDeleteConfirm(null);
        }
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [anyModalOpen, deleting]);

  useEffect(() => {
    if (loading) {
      return;
    }

    let frameId: number | null = null;

    const updateActiveSection = () => {
      const activationOffset = Math.min(260, window.innerHeight * 0.35);
      const sections = adminSectionIds
        .map((sectionId) => ({
          id: sectionId,
          top: document.getElementById(sectionId)?.getBoundingClientRect().top
        }))
        .filter((section): section is { id: AdminSectionId; top: number } => typeof section.top === "number");
      const currentSection = [...sections]
        .reverse()
        .find((section) => section.top <= activationOffset);

      setActiveSection(currentSection?.id ?? sections[0]?.id ?? "overview");
    };

    const scheduleActiveUpdate = () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
      frameId = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener("scroll", scheduleActiveUpdate, { passive: true });
    window.addEventListener("resize", scheduleActiveUpdate);

    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
      window.removeEventListener("scroll", scheduleActiveUpdate);
      window.removeEventListener("resize", scheduleActiveUpdate);
    };
  }, [loading]);

  const scrollToAdminSection = (sectionId: AdminSectionId) => {
    setActiveSection(sectionId);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const buildEmptyRoomForm = () => ({
    ...emptyRoomForm,
    hotelId: hotels[0] ? String(hotels[0].hotelId) : ""
  });

  const resetHotelForm = () => {
    setHotelForm(emptyHotelForm);
  };

  const closeHotelModal = () => {
    setHotelModalOpen(false);
    resetHotelForm();
  };

  const openCreateHotelModal = () => {
    resetHotelForm();
    setHotelModalOpen(true);
  };

  const openEditHotelModal = (hotel: Hotel) => {
    setHotelForm(toHotelForm(hotel));
    setHotelModalOpen(true);
  };

  const resetRoomForm = () => {
    setRoomForm(buildEmptyRoomForm());
  };

  const closeRoomModal = () => {
    setRoomModalOpen(false);
    setRoomForm(buildEmptyRoomForm());
  };

  const openCreateRoomModal = () => {
    setRoomForm(buildEmptyRoomForm());
    setRoomModalOpen(true);
  };

  const openEditRoomModal = (room: Room) => {
    setRoomForm(toRoomForm(room));
    setRoomModalOpen(true);
  };

  const openCloneRoomModal = (group: RoomInventoryGroup) => {
    setRoomForm({
      ...emptyRoomForm,
      hotelId: String(group.hotelId),
      roomType: group.roomType,
      basePrice: String(group.minBasePrice),
      rate: String(group.minRate),
      maxGuests: String(group.maxGuests),
      status: "Available",
      quantity: "1"
    });
    setRoomModalOpen(true);
  };

  const resetCustomerForm = () => {
    setCustomerForm(emptyCustomerForm);
  };

  const closeCustomerModal = () => {
    setCustomerModalOpen(false);
    resetCustomerForm();
  };

  const openCreateCustomerModal = () => {
    resetCustomerForm();
    setCustomerModalOpen(true);
  };

  const openEditCustomerModal = (customer: Customer) => {
    setCustomerForm(toCustomerForm(customer));
    setCustomerModalOpen(true);
  };

  const resetServiceForm = () => {
    setServiceForm(emptyServiceForm);
  };

  const closeServiceModal = () => {
    setServiceModalOpen(false);
    resetServiceForm();
  };

  const openCreateServiceModal = () => {
    resetServiceForm();
    setServiceModalOpen(true);
  };

  const openEditServiceModal = (service: AddOnService) => {
    setServiceForm(toServiceForm(service));
    setServiceModalOpen(true);
  };

  const applyRevenueFilter = async () => {
    if (!reportFormValid) {
      return;
    }

    setError(null);
    await loadRevenue();
  };

  const resetRevenueFilter = async () => {
    const nextYear = String(currentYear);
    const nextQuarter = String(currentQuarter);
    const nextMonth = String(currentMonth);
    const nextDate = currentDateValue;
    setReportPeriodType("QUARTER");
    setReportYear(nextYear);
    setReportQuarter(nextQuarter);
    setReportMonth(nextMonth);
    setReportDate(nextDate);
    setError(null);
    await loadRevenue({
      periodType: "QUARTER",
      year: nextYear,
      quarter: nextQuarter,
      month: nextMonth,
      date: nextDate
    });
  };

  const closeDeleteConfirm = () => {
    if (deleting) {
      return;
    }
    setDeleteConfirm(null);
  };

  const openDeleteHotelConfirm = (hotel: Hotel) => {
    setDeleteConfirm({
      entity: "hotel",
      id: hotel.hotelId,
      title: copy.deleteHotelTitle(hotel.name),
      description: copy.deleteHotelDescription(hotel.name, hotel.city),
      successMessage: copy.hotelDeleted(hotel.name),
      blockedReason: hotel.totalRooms > 0 ? copy.deleteHotelBlockedReason(hotel.totalRooms) : null,
      warning: null
    });
  };

  const openDeleteRoomConfirm = (room: Room) => {
    setDeleteConfirm({
      entity: "room",
      id: room.roomId,
      title: copy.deleteRoomTitle(room.roomType),
      description: copy.deleteRoomDescription(room.roomType, room.hotelName),
      successMessage: copy.roomDeleted(room.roomType, room.hotelName),
      blockedReason: null,
      warning: copy.deleteRoomWarning
    });
  };

  const openDeleteCustomerConfirm = (customer: Customer) => {
    const blockedReason = customer.role.toUpperCase() === "ADMIN"
      ? copy.deleteCustomerBlockedAdmin
      : customer.bookingCount > 0
        ? copy.deleteCustomerBlockedBookings(customer.bookingCount)
        : null;

    setDeleteConfirm({
      entity: "customer",
      id: customer.customerId,
      title: copy.deleteCustomerTitle(customer.fullName),
      description: copy.deleteCustomerDescription(customer.fullName, customer.email),
      successMessage: copy.customerDeleted(customer.fullName),
      blockedReason,
      warning: null
    });
  };

  const openDeleteServiceConfirm = (service: AddOnService) => {
    setDeleteConfirm({
      entity: "service",
      id: service.serviceId,
      title: copy.deleteServiceTitle(service.name),
      description: copy.deleteServiceDescription(service.name),
      successMessage: copy.serviceDeleted(service.name),
      blockedReason: null,
      warning: copy.deleteServiceWarning
    });
  };

  const submitDelete = async () => {
    if (!deleteConfirm || deleteConfirm.blockedReason) {
      return;
    }

    setDeleting(deleteConfirm.entity);
    setError(null);
    setMessage(null);

    try {
      const path = deleteConfirm.entity === "hotel"
        ? `/admin/hotels/${deleteConfirm.id}`
        : deleteConfirm.entity === "room"
          ? `/admin/rooms/${deleteConfirm.id}`
          : deleteConfirm.entity === "customer"
            ? `/admin/customers/${deleteConfirm.id}`
            : `/admin/add-on-services/${deleteConfirm.id}`;

      await requestJson(path, { method: "DELETE" });
      setMessage(deleteConfirm.successMessage);
      setDeleteConfirm(null);
      await loadDashboard({ showLoading: false, preserveScroll: true });
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : copy.requestFailed(500));
    } finally {
      setDeleting(null);
    }
  };

  const submitHotel = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving("hotel");
    setError(null);
    setMessage(null);

    try {
      const method = hotelForm.hotelId ? "PUT" : "POST";
      const path = hotelForm.hotelId ? `/admin/hotels/${hotelForm.hotelId}` : "/admin/hotels";

      await requestJson(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: hotelForm.name,
          city: hotelForm.city,
          description: hotelForm.description,
          tags: parseListInput(hotelForm.tagsText),
          amenities: parseListInput(hotelForm.amenitiesText),
          images: parseListInput(hotelForm.imagesText)
        })
      });

      setMessage(copy.hotelSaved(Boolean(hotelForm.hotelId)));
      closeHotelModal();
      await loadDashboard({ showLoading: false, preserveScroll: true });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : copy.hotelSaveError);
    } finally {
      setSaving(null);
    }
  };

  const submitRoom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving("room");
    setError(null);
    setMessage(null);

    try {
      const payload = {
        hotelId: Number(roomForm.hotelId),
        roomType: roomForm.roomType,
        basePrice: Number(roomForm.basePrice),
        rate: Number(roomForm.rate),
        maxGuests: Number(roomForm.maxGuests),
        status: roomForm.status
      };

      if (roomForm.roomId) {
        await requestJson(`/admin/rooms/${roomForm.roomId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        setMessage(copy.roomSaved(true, 1, roomForm.roomType.trim(), selectedRoomHotel?.name ?? ""));
      } else if (roomQuantity > 1) {
        const createdRooms = await requestJson<Room[]>("/admin/rooms/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            quantity: roomQuantity
          })
        });
        setMessage(copy.roomSaved(false, createdRooms.length, roomForm.roomType.trim(), selectedRoomHotel?.name ?? ""));
      } else {
        await requestJson("/admin/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        setMessage(copy.roomSaved(false, 1, roomForm.roomType.trim(), selectedRoomHotel?.name ?? ""));
      }

      closeRoomModal();
      await loadDashboard({ showLoading: false, preserveScroll: true });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : copy.roomSaveError);
    } finally {
      setSaving(null);
    }
  };

  const submitCustomer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving("customer");
    setError(null);
    setMessage(null);

    try {
      const method = customerForm.customerId ? "PUT" : "POST";
      const path = customerForm.customerId ? `/admin/customers/${customerForm.customerId}` : "/admin/customers";

      await requestJson(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: customerForm.fullName,
          email: customerForm.email,
          phone: customerForm.phone,
          password: customerForm.password
        })
      });

      setMessage(copy.customerSaved(Boolean(customerForm.customerId)));
      closeCustomerModal();
      await loadDashboard({ showLoading: false, preserveScroll: true });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : copy.customerSaveError);
    } finally {
      setSaving(null);
    }
  };

  const submitService = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving("service");
    setError(null);
    setMessage(null);

    try {
      const method = serviceForm.serviceId ? "PUT" : "POST";
      const path = serviceForm.serviceId ? `/admin/add-on-services/${serviceForm.serviceId}` : "/admin/add-on-services";

      await requestJson(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: serviceForm.name,
          description: serviceForm.description,
          price: Number(serviceForm.price),
          active: serviceForm.active
        })
      });

      setMessage(copy.serviceSaved(Boolean(serviceForm.serviceId)));
      closeServiceModal();
      await loadDashboard({ showLoading: false, preserveScroll: true });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : copy.serviceSaveError);
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-6 py-14 lg:px-10">
        <div className="rounded-[2rem] border border-white/10 bg-white/8 p-8 text-white shadow-[0_30px_100px_rgba(0,0,0,0.24)] backdrop-blur">
          {copy.loading}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-12 lg:px-10 xl:pl-72">
      <aside className={`fixed left-4 top-24 z-40 hidden max-h-[calc(100vh-7rem)] overflow-y-auto rounded-[1.5rem] border border-white/15 bg-slate-950/86 p-3 text-white shadow-[0_24px_80px_rgba(0,0,0,0.32)] backdrop-blur-xl transition-all xl:block ${sidebarOpen ? "w-64" : "w-20"}`}>
        <button
          type="button"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen((open) => !open)}
          className="w-full rounded-2xl border border-white/10 bg-white/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/86 transition hover:bg-white/16"
        >
          {sidebarToggleLabel}
        </button>
        <nav className="mt-3 grid gap-2">
          {shortcutCards.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => scrollToAdminSection(item.id)}
                className={`rounded-2xl border px-3 py-3 text-left transition active:scale-[0.98] ${
                  active
                    ? "border-[#99f6e4] bg-[#0f766e] text-white shadow-[0_16px_45px_rgba(13,148,136,0.28)]"
                    : "border-white/8 bg-white/5 text-white/76 hover:border-white/18 hover:bg-white/10 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-semibold ${active ? "bg-white text-[#0f766e]" : "bg-white/10 text-white"}`}>
                    {item.label.slice(0, 1)}
                  </span>
                  {sidebarOpen && (
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{item.label}</span>
                      <span className="mt-1 block text-xs text-white/62">{item.value}</span>
                    </span>
                  )}
                </div>
                {sidebarOpen && <p className="mt-3 text-xs leading-5 text-white/62">{item.description}</p>}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(125deg,rgba(15,23,42,0.95),rgba(15,118,110,0.82),rgba(12,74,110,0.88))] p-8 text-white shadow-[0_35px_120px_rgba(0,0,0,0.28)]">
        <div className="pointer-events-none absolute right-0 top-0 hidden h-64 w-64 translate-x-1/2 rounded-full bg-white/10 blur-3xl sm:block" />
        <div className="relative">
          <p className="inline-flex rounded-full bg-amber-300/10 px-3 py-1 text-sm font-bold uppercase tracking-[0.32em] text-amber-200 ring-1 ring-amber-200/20">{copy.heroEyebrow}</p>
          <h2 className="mt-4 max-w-5xl text-4xl font-bold leading-tight sm:text-5xl">{copy.heroTitle}</h2>
          <p className="mt-5 max-w-3xl text-base font-medium leading-8 text-white/80">{copy.heroDescription}</p>
        </div>
      </div>

      {error && <div className="mt-6 rounded-[1.5rem] border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-700">{error}</div>}
      {message && <div className="mt-6 rounded-[1.5rem] border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-700">{message}</div>}

      <div className="mt-8 rounded-[2rem] border border-slate-200 bg-white p-5 text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.1)] sm:p-7">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.24em] text-[#0f766e] ring-1 ring-teal-100">{copy.shortcutsEyebrow}</p>
            <h3 className="mt-3 text-2xl font-bold leading-tight text-slate-950 sm:text-3xl">{copy.shortcutsTitle}</h3>
          </div>
          <div className="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-[0_14px_34px_rgba(15,23,42,0.18)]">
            {copy.showing(shortcutCards.length, adminSectionIds.length)}
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {shortcutCards.map((item) => {
            const active = activeSection === item.id;
            const tone = getAdminShortcutTone(item.id);
            return (
              <button
                key={`top-shortcut-${item.id}`}
                type="button"
                onClick={() => scrollToAdminSection(item.id)}
                className={`rounded-[1.35rem] border px-4 py-4 text-left transition hover:-translate-y-0.5 ${
                  active ? `${tone.card} ring-2 ring-white` : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-white hover:shadow-[0_14px_34px_rgba(15,23,42,0.08)]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-sm font-bold ${active ? tone.badge : "bg-white text-slate-700"}`}>
                    {item.label.slice(0, 1)}
                  </span>
                  <span className={`text-2xl font-bold leading-none ${active ? tone.value : "text-slate-950"}`}>{item.value}</span>
                </div>
                <div className="mt-4 text-base font-bold text-slate-950">{item.label}</div>
                <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{item.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {overview && (
        <div id="overview" className="mt-8 grid scroll-mt-28 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: copy.overviewLabels.hotels, value: overview.hotelCount, tone: "bg-[#eff6ff] text-[#1d4ed8]" },
            { label: copy.overviewLabels.rooms, value: overview.roomCount, tone: "bg-[#f0fdf4] text-[#15803d]" },
            { label: copy.overviewLabels.readyRooms, value: overview.availableRoomCount, tone: "bg-[#fef3c7] text-[#b45309]" },
            { label: copy.overviewLabels.customers, value: overview.customerCount, tone: "bg-[#fae8ff] text-[#a21caf]" },
            { label: copy.overviewLabels.admins, value: overview.adminCount, tone: "bg-[#ede9fe] text-[#6d28d9]" },
            { label: copy.overviewLabels.bookings, value: overview.bookingCount, tone: "bg-[#fee2e2] text-[#b91c1c]" },
            { label: copy.overviewLabels.revenue, value: formatCurrency(overview.totalRevenue, language), tone: "bg-[#ecfdf5] text-[#047857]" }
          ].map((item) => (
            <article key={item.label} className="rounded-[1.75rem] border border-white bg-white p-5 text-slate-900 shadow-[0_18px_50px_rgba(15,23,42,0.1)] ring-1 ring-slate-100">
              <div className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] ${item.tone}`}>{item.label}</div>
              <div className="mt-4 text-4xl font-bold leading-tight text-slate-950">{item.value}</div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-[1.75rem] border border-cyan-100 bg-white p-5 text-slate-900 shadow-[0_18px_50px_rgba(15,23,42,0.1)]">
          <div className="inline-flex rounded-full bg-[#ecfeff] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#0f766e]">{copy.insights.occupancy}</div>
          <div className="mt-4 text-4xl font-bold text-slate-950">{formatPercent(occupancyRate, language)}</div>
        </article>
        <article className="rounded-[1.75rem] border border-orange-100 bg-white p-5 text-slate-900 shadow-[0_18px_50px_rgba(15,23,42,0.1)]">
          <div className="inline-flex rounded-full bg-[#fff7ed] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#c2410c]">{copy.insights.attentionRooms}</div>
          <div className="mt-4 text-3xl font-bold text-slate-950">{copy.attentionRoomsValue(attentionRoomCount)}</div>
        </article>
        <article className="rounded-[1.75rem] border border-violet-100 bg-white p-5 text-slate-900 shadow-[0_18px_50px_rgba(15,23,42,0.1)]">
          <div className="inline-flex rounded-full bg-[#f5f3ff] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#6d28d9]">{copy.insights.vipCustomer}</div>
          <div className="mt-4 text-xl font-bold text-slate-950">{topCustomer?.fullName ?? copy.vipFallback}</div>
          {topCustomer && <div className="mt-2 text-sm text-slate-600">{formatCurrency(topCustomer.lifetimeValue, language)}</div>}
        </article>
        <article className="rounded-[1.75rem] border border-sky-100 bg-white p-5 text-slate-900 shadow-[0_18px_50px_rgba(15,23,42,0.1)]">
          <div className="inline-flex rounded-full bg-[#eff6ff] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#1d4ed8]">{copy.insights.leadCity}</div>
          <div className="mt-4 text-xl font-bold text-slate-950">
            {leadingCity ? formatCityLabel(leadingCity[0], language) : copy.leadCityFallback}
          </div>
          {leadingCity && <div className="mt-2 text-sm text-slate-600">{copy.attentionRoomsValue(leadingCity[1])}</div>}
        </article>
      </div>

      <div id="resorts" className="mt-12 scroll-mt-28">
        <div className="rounded-[2rem] border border-slate-200 bg-gradient-to-br from-white via-slate-50/70 to-white p-7 text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.1)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.24em] text-[#0f766e] ring-1 ring-teal-100">{copy.hotelsEyebrow}</p>
              <h3 className="mt-3 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">{copy.hotelsTitle}</h3>
            </div>
            <button type="button" onClick={openCreateHotelModal} className="rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-[0_14px_30px_rgba(15,23,42,0.18)] transition hover:bg-[#0f766e]">
              {copy.addHotel}
            </button>
          </div>

          <div className="mt-7 grid gap-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4] lg:max-w-xl"
                placeholder={copy.searchHotelsPlaceholder}
                value={hotelQuery}
                onChange={(event) => setHotelQuery(event.target.value)}
              />
              <div className="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-bold text-white">
                {copy.showing(filteredHotels.length, hotels.length)}
              </div>
            </div>

            {filteredHotels.length === 0 && (
              <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
                {copy.emptyHotels}
              </div>
            )}

            {filteredHotels.map((hotel) => (
              <article key={hotel.hotelId} className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-[0_14px_36px_rgba(15,23,42,0.06)]">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{formatCityLabel(hotel.city, language)}</p>
                    <h4 className="mt-2 text-2xl font-semibold text-slate-950">{hotel.name}</h4>
                    <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">{formatStayDescription(hotel.description, language)}</p>
                    {hotel.tags.length > 0 && (
                      <div className="mt-4">
                        <div className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">{copy.hotelTagsLabel}</div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {hotel.tags.map((tag) => (
                            <span key={`${hotel.hotelId}-tag-${tag}`} className="rounded-full bg-[#ecfeff] px-3 py-1 text-xs font-semibold text-[#0f766e]">
                              {formatHotelTag(tag, language)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditHotelModal(hotel)}
                      className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                    >
                      {copy.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteHotelConfirm(hotel)}
                      className="rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700"
                    >
                      {copy.delete}
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-4">
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.hotelMetrics.rooms}</div>
                    <div className="mt-2 text-lg font-semibold">{hotel.totalRooms}</div>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.hotelMetrics.available}</div>
                    <div className="mt-2 text-lg font-semibold">{hotel.availableRooms}</div>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.hotelMetrics.startingRate}</div>
                    <div className="mt-2 text-lg font-semibold">{formatCurrency(hotel.startingRate, language)}</div>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.hotelMetrics.endingRate}</div>
                    <div className="mt-2 text-lg font-semibold">{formatCurrency(hotel.endingRate, language)}</div>
                  </div>
                </div>

                {hotel.amenities.length > 0 && (
                  <div className="mt-5">
                    <div className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">{copy.hotelAmenitiesLabel}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {hotel.amenities.map((amenity) => (
                        <span key={`${hotel.hotelId}-${amenity}`} className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                          {formatAmenity(amenity, language)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {hotel.images.length > 0 && (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {hotel.images.slice(0, 3).map((image) => (
                      <img key={image} src={image} alt={hotel.name} className="h-32 w-full rounded-2xl object-cover" />
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>

      {hotelModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-8 backdrop-blur-sm"
          onClick={closeHotelModal}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,#082f49,#0f3b46)] p-7 text-white shadow-[0_30px_100px_rgba(15,23,42,0.45)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.35em] text-amber-200">{copy.hotelFormEyebrow(Boolean(hotelForm.hotelId))}</p>
                <h3 className="mt-3 text-2xl font-semibold">{copy.hotelFormTitle}</h3>
                <p className="mt-3 text-sm leading-7 text-white/72">{copy.hotelFormHint(Boolean(hotelForm.hotelId), hotelForm.name)}</p>
              </div>
              <button
                type="button"
                onClick={closeHotelModal}
                className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white/88 transition hover:bg-white/10"
              >
                {copy.closeModal}
              </button>
            </div>

            <form onSubmit={submitHotel} className="mt-6">
              <div className="grid gap-4">
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.hotelNamePlaceholder}
                  value={hotelForm.name}
                  onChange={(event) => setHotelForm({ ...hotelForm, name: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.hotelCityPlaceholder}
                  value={hotelForm.city}
                  onChange={(event) => setHotelForm({ ...hotelForm, city: event.target.value })}
                />
                <textarea
                  className="min-h-32 rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.hotelDescriptionPlaceholder}
                  value={hotelForm.description}
                  onChange={(event) => setHotelForm({ ...hotelForm, description: event.target.value })}
                />
                <textarea
                  className="min-h-20 rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.hotelTagsPlaceholder}
                  value={hotelForm.tagsText}
                  onChange={(event) => setHotelForm({ ...hotelForm, tagsText: event.target.value })}
                />
                <textarea
                  className="min-h-24 rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.hotelAmenitiesPlaceholder}
                  value={hotelForm.amenitiesText}
                  onChange={(event) => setHotelForm({ ...hotelForm, amenitiesText: event.target.value })}
                />
                <textarea
                  className="min-h-32 rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.hotelImagesPlaceholder}
                  value={hotelForm.imagesText}
                  onChange={(event) => setHotelForm({ ...hotelForm, imagesText: event.target.value })}
                />
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving === "hotel" || !hotelFormValid}
                  className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving === "hotel" ? copy.saving : copy.saveHotel(Boolean(hotelForm.hotelId))}
                </button>
                <button
                  type="button"
                  onClick={resetHotelForm}
                  className="rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-white"
                >
                  {copy.resetForm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div id="rooms" className="mt-12 scroll-mt-28">
        <div className="rounded-[2rem] border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/55 to-white p-7 text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.1)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.24em] text-indigo-700 ring-1 ring-indigo-100">{copy.roomInventoryEyebrow}</p>
              <h3 className="mt-3 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">{copy.roomInventoryTitle}</h3>
            </div>
            <button type="button" onClick={openCreateRoomModal} className="rounded-full bg-indigo-700 px-5 py-3 text-sm font-bold text-white shadow-[0_14px_30px_rgba(79,70,229,0.2)] transition hover:bg-indigo-800">
              {copy.addRoom}
            </button>
          </div>

          <div className="mt-7 grid gap-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-1 flex-col gap-3 lg:flex-row">
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                  placeholder={copy.searchRoomsPlaceholder}
                  value={roomQuery}
                  onChange={(event) => setRoomQuery(event.target.value)}
                />
                <select
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4] lg:min-w-52"
                  value={roomStatusFilter}
                  onChange={(event) => setRoomStatusFilter(event.target.value as RoomStatusFilter)}
                >
                  <option value="ALL">{copy.allStatuses}</option>
                  {roomStatusFilters.filter((status) => status !== "ALL").map((status) => (
                    <option key={status} value={status}>
                      {formatRoomStatus(status, language)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="rounded-2xl bg-indigo-700 px-4 py-3 text-sm font-bold text-white">
                {copy.showing(filteredRooms.length, rooms.length)}
              </div>
            </div>

            {filteredRooms.length === 0 && (
              <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
                {copy.emptyRooms}
              </div>
            )}

            {roomInventoryGroups.length > 0 && (
              <div className="rounded-[1.75rem] border border-indigo-100 bg-white p-5 shadow-[0_14px_36px_rgba(99,102,241,0.08)]">
                <p className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.22em] text-indigo-700">{copy.roomInventoryGroupsEyebrow}</p>
                <h4 className="mt-3 text-2xl font-bold text-slate-950">{copy.roomInventoryGroupsTitle}</h4>
                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  {roomInventoryGroups.map((group) => {
                    const basePriceLabel = group.minBasePrice === group.maxBasePrice
                      ? formatCurrency(group.minBasePrice, language)
                      : `${formatCurrency(group.minBasePrice, language)} - ${formatCurrency(group.maxBasePrice, language)}`;
                    const rateLabel = group.minRate === group.maxRate
                      ? formatCurrency(group.minRate, language)
                      : `${formatCurrency(group.minRate, language)} - ${formatCurrency(group.maxRate, language)}`;
                    const deltaLabel = group.minBasePrice === group.maxBasePrice && group.minRate === group.maxRate
                      ? formatRateDelta(group.minBasePrice, group.minRate, language)
                      : language === "vi" ? "Nhiều mức" : "Mixed";
                    const hasSinglePrice = group.minBasePrice === group.maxBasePrice && group.minRate === group.maxRate;

                    return (
                      <article key={group.key} className="rounded-[1.5rem] border border-slate-200 bg-slate-50/70 p-4 shadow-sm">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                          <div className="min-w-0">
                            <h5 className="text-lg font-semibold text-slate-950">{group.roomType}</h5>
                            <p className="mt-1 text-sm text-slate-600">{group.hotelName} · {formatCityLabel(group.city, language)}</p>
                            <p className="mt-2 text-sm text-slate-500">{copy.roomGuestCount(group.maxGuests)}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openCloneRoomModal(group)}
                            className="shrink-0 whitespace-nowrap rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#0f766e] hover:text-[#0f766e]"
                          >
                            {copy.cloneRoomType}
                          </button>
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-3">
                          <div className="rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-100">
                            <div className="text-[0.7rem] font-bold uppercase leading-4 tracking-[0.08em] text-slate-500">{copy.roomGroupTotal}</div>
                            <div className="mt-2 text-2xl font-bold text-slate-950">{group.totalCount}</div>
                          </div>
                          <div className="rounded-2xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-100">
                            <div className="text-[0.7rem] font-bold uppercase leading-4 tracking-[0.08em] text-emerald-700">{copy.roomGroupReady}</div>
                            <div className="mt-2 text-2xl font-bold text-slate-950">{group.availableCount}</div>
                          </div>
                          <div className="rounded-2xl bg-orange-50 px-4 py-3 ring-1 ring-orange-100">
                            <div className="text-[0.7rem] font-bold uppercase leading-4 tracking-[0.08em] text-orange-700">{copy.roomGroupAttention}</div>
                            <div className="mt-2 text-2xl font-bold text-slate-950">{group.attentionCount}</div>
                          </div>
                        </div>

                        <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-4">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-2xl bg-slate-50 px-4 py-3">
                              <div className="text-[0.7rem] font-bold uppercase leading-4 tracking-[0.08em] text-slate-500">{copy.roomMetrics.basePrice}</div>
                              <div className="mt-2 text-base font-bold leading-6 text-slate-950">{basePriceLabel}</div>
                            </div>
                            <div className="rounded-2xl bg-indigo-50 px-4 py-3 ring-1 ring-indigo-100">
                              <div className="text-[0.7rem] font-bold uppercase leading-4 tracking-[0.08em] text-indigo-700">{copy.roomMetrics.rate}</div>
                              <div className="mt-2 text-base font-bold leading-6 text-slate-950">{rateLabel}</div>
                            </div>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-600">{copy.roomMetrics.delta}</span>
                            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ${hasSinglePrice ? rateDeltaBadgeTone(group.minBasePrice, group.minRate) : "bg-slate-100 text-slate-600 ring-slate-200"}`}>
                              {deltaLabel}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {filteredRooms.map((room) => (
              <article key={room.roomId} className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-[0_14px_36px_rgba(15,23,42,0.06)]">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="text-xl font-semibold text-slate-950">{room.roomType}</h4>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(room.status)}`}>{formatRoomStatus(room.status, language)}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{room.hotelName} · {formatCityLabel(room.city, language)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditRoomModal(room)}
                      className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                    >
                      {copy.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteRoomConfirm(room)}
                      className="rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700"
                    >
                      {copy.delete}
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-100">
                    <div className="text-[0.7rem] font-bold uppercase leading-4 tracking-[0.08em] text-slate-500">{copy.roomMetrics.code}</div>
                    <div className="mt-2 text-lg font-semibold">#{room.roomId}</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-100">
                    <div className="text-[0.7rem] font-bold uppercase leading-4 tracking-[0.08em] text-slate-500">{copy.roomMetrics.capacity}</div>
                    <div className="mt-2 text-lg font-semibold">{copy.roomGuestCount(room.maxGuests)}</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-100">
                    <div className="text-[0.7rem] font-bold uppercase leading-4 tracking-[0.08em] text-slate-500">{copy.roomMetrics.basePrice}</div>
                    <div className="mt-2 text-lg font-semibold">{formatCurrency(room.basePrice, language)}</div>
                  </div>
                  <div className="rounded-2xl bg-indigo-50 px-4 py-3 ring-1 ring-indigo-100">
                    <div className="text-[0.7rem] font-bold uppercase leading-4 tracking-[0.08em] text-indigo-700">{copy.roomMetrics.rate}</div>
                    <div className="mt-2 text-lg font-semibold">{formatCurrency(room.rate, language)}</div>
                    <div className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ${rateDeltaBadgeTone(room.basePrice, room.rate)}`}>
                      {copy.roomMetrics.delta}: {formatRateDelta(room.basePrice, room.rate, language)}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {roomModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-8 backdrop-blur-sm"
          onClick={closeRoomModal}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,#082f49,#0f3b46)] p-7 text-white shadow-[0_30px_100px_rgba(15,23,42,0.45)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.35em] text-amber-200">{copy.roomFormEyebrow(roomFormEditing)}</p>
                <h3 className="mt-3 text-2xl font-semibold">{copy.roomModalTitle(roomFormEditing)}</h3>
                <p className="mt-3 text-sm leading-7 text-white/72">{copy.roomFormHint(roomFormEditing, roomForm.roomType)}</p>
              </div>
              <button
                type="button"
                onClick={closeRoomModal}
                className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white/88 transition hover:bg-white/10"
              >
                {copy.closeModal}
              </button>
            </div>

            <form onSubmit={submitRoom} className="mt-6">
              <div className="grid gap-4">
                <select
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none focus:border-amber-200"
                  value={roomForm.hotelId}
                  onChange={(event) => setRoomForm({ ...roomForm, hotelId: event.target.value })}
                >
                  <option value="" className="text-slate-900">{copy.roomHotelPlaceholder}</option>
                  {hotels.map((hotel) => (
                    <option key={hotel.hotelId} value={hotel.hotelId} className="text-slate-900">
                      {hotel.name} · {formatCityLabel(hotel.city, language)}
                    </option>
                  ))}
                </select>

                {!roomFormEditing && (
                  <div className="rounded-[1.5rem] border border-white/10 bg-black/10 p-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-200">{copy.roomQuantityLabel}</div>
                    <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center">
                      <input
                        className="w-full rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200 lg:max-w-40"
                        type="number"
                        min="1"
                        value={roomForm.quantity}
                        onChange={(event) => setRoomForm({ ...roomForm, quantity: event.target.value })}
                      />
                      <div className="flex flex-wrap gap-2">
                        {[1, 5, 10].map((quantityValue) => (
                          <button
                            key={quantityValue}
                            type="button"
                            onClick={() => setRoomForm({ ...roomForm, quantity: String(quantityValue) })}
                            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                              roomQuantity === quantityValue
                                ? "bg-white text-slate-950"
                                : "border border-white/15 text-white/78 hover:bg-white/10"
                            }`}
                          >
                            {quantityValue}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-white/72">
                      {copy.roomQuantityHint(roomQuantityValid ? roomQuantity : 1, roomForm.roomType.trim(), selectedRoomHotel?.name ?? "")}
                    </p>
                  </div>
                )}

                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.roomTypePlaceholder}
                  value={roomForm.roomType}
                  onChange={(event) => setRoomForm({ ...roomForm, roomType: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.roomBasePricePlaceholder}
                  type="number"
                  min="0"
                  value={roomForm.basePrice}
                  onChange={(event) => setRoomForm({ ...roomForm, basePrice: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.roomRatePlaceholder}
                  type="number"
                  min="0"
                  value={roomForm.rate}
                  onChange={(event) => setRoomForm({ ...roomForm, rate: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.roomMaxGuestsPlaceholder}
                  type="number"
                  min="1"
                  value={roomForm.maxGuests}
                  onChange={(event) => setRoomForm({ ...roomForm, maxGuests: event.target.value })}
                />
                <select
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none focus:border-amber-200"
                  value={roomForm.status}
                  onChange={(event) => setRoomForm({ ...roomForm, status: event.target.value })}
                >
                  {["Available", "Booked", "Maintenance"].map((status) => (
                    <option key={status} value={status} className="text-slate-900">
                      {formatRoomStatus(status, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving === "room" || !roomFormValid}
                  className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving === "room" ? copy.saving : copy.saveRoom(roomFormEditing, roomQuantityValid ? roomQuantity : 1)}
                </button>
                <button
                  type="button"
                  onClick={resetRoomForm}
                  className="rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-white"
                >
                  {copy.resetForm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div id="services" className="mt-12 scroll-mt-28">
        <div className="rounded-[2rem] border border-rose-100 bg-gradient-to-br from-white via-rose-50/55 to-white p-7 text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.1)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.24em] text-rose-700 ring-1 ring-rose-100">{copy.servicesEyebrow}</p>
              <h3 className="mt-3 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">{copy.servicesTitle}</h3>
            </div>
            <button type="button" onClick={openCreateServiceModal} className="rounded-full bg-rose-700 px-5 py-3 text-sm font-bold text-white shadow-[0_14px_30px_rgba(190,18,60,0.2)] transition hover:bg-rose-800">
              {copy.addService}
            </button>
          </div>

          <div className="mt-7 grid gap-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4] lg:max-w-xl"
                placeholder={copy.searchServicesPlaceholder}
                value={serviceQuery}
                onChange={(event) => setServiceQuery(event.target.value)}
              />
              <div className="rounded-2xl bg-rose-700 px-4 py-3 text-sm font-bold text-white">
                {copy.showing(filteredAddOnServices.length, addOnServices.length)}
              </div>
            </div>

            {filteredAddOnServices.length === 0 && (
              <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
                {copy.emptyServices}
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredAddOnServices.map((service) => (
                <article key={service.serviceId} className="rounded-[1.75rem] border border-rose-100 bg-white p-5 shadow-[0_14px_36px_rgba(225,29,72,0.08)]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-xl font-bold text-slate-950">{service.name}</h4>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{service.description}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${service.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                      {service.active ? copy.serviceActive : copy.serviceInactive}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3">
                    <div className="rounded-2xl bg-rose-50 px-4 py-3">
                      <div className="text-xs font-bold uppercase tracking-[0.25em] text-rose-700">{copy.serviceMetrics.price}</div>
                      <div className="mt-2 text-xl font-bold text-rose-950">{formatCurrency(service.price, language)}</div>
                    </div>
                    <div className="rounded-2xl bg-white px-4 py-3">
                      <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.serviceMetrics.status}</div>
                      <div className="mt-2 text-sm font-semibold text-slate-950">{service.active ? copy.serviceActive : copy.serviceInactive}</div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditServiceModal(service)}
                      className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                    >
                      {copy.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteServiceConfirm(service)}
                      disabled={!service.active}
                      className="rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {copy.delete}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      {serviceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-8 backdrop-blur-sm"
          onClick={closeServiceModal}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,#082f49,#0f3b46)] p-7 text-white shadow-[0_30px_100px_rgba(15,23,42,0.45)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.35em] text-amber-200">{copy.serviceFormEyebrow(serviceFormEditing)}</p>
                <h3 className="mt-3 text-2xl font-semibold">{copy.serviceFormTitle}</h3>
                <p className="mt-3 text-sm leading-7 text-white/72">{copy.serviceFormHint(serviceFormEditing, serviceForm.name)}</p>
              </div>
              <button
                type="button"
                onClick={closeServiceModal}
                className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white/88 transition hover:bg-white/10"
              >
                {copy.closeModal}
              </button>
            </div>

            <form onSubmit={submitService} className="mt-6">
              <div className="grid gap-4">
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.serviceNamePlaceholder}
                  value={serviceForm.name}
                  onChange={(event) => setServiceForm({ ...serviceForm, name: event.target.value })}
                />
                <textarea
                  className="min-h-28 rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.serviceDescriptionPlaceholder}
                  value={serviceForm.description}
                  onChange={(event) => setServiceForm({ ...serviceForm, description: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.servicePricePlaceholder}
                  type="number"
                  min="0"
                  step="1000"
                  value={serviceForm.price}
                  onChange={(event) => setServiceForm({ ...serviceForm, price: event.target.value })}
                />
                <label className="flex items-center gap-3 rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-sm text-white/86">
                  <input
                    type="checkbox"
                    checked={serviceForm.active}
                    onChange={(event) => setServiceForm({ ...serviceForm, active: event.target.checked })}
                    className="h-4 w-4 accent-amber-200"
                  />
                  {copy.serviceActiveLabel}
                </label>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving === "service" || !serviceFormValid}
                  className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving === "service" ? copy.saving : copy.saveService(serviceFormEditing)}
                </button>
                <button
                  type="button"
                  onClick={resetServiceForm}
                  className="rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-white"
                >
                  {copy.resetForm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div id="customers" className="mt-12 scroll-mt-28">
        <div className="rounded-[2rem] border border-violet-100 bg-gradient-to-br from-white via-violet-50/55 to-white p-7 text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.1)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-violet-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.24em] text-violet-700 ring-1 ring-violet-100">{copy.customersEyebrow}</p>
              <h3 className="mt-3 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">{copy.customersTitle}</h3>
            </div>
            <button type="button" onClick={openCreateCustomerModal} className="rounded-full bg-violet-700 px-5 py-3 text-sm font-bold text-white shadow-[0_14px_30px_rgba(109,40,217,0.2)] transition hover:bg-violet-800">
              {copy.addCustomer}
            </button>
          </div>

          <div className="mt-7 grid gap-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4] lg:max-w-xl"
                placeholder={copy.searchCustomersPlaceholder}
                value={customerQuery}
                onChange={(event) => setCustomerQuery(event.target.value)}
              />
              <div className="rounded-2xl bg-violet-700 px-4 py-3 text-sm font-bold text-white">
                {copy.showing(filteredCustomers.length, customers.length)}
              </div>
            </div>

            {filteredCustomers.length === 0 && (
              <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
                {copy.emptyCustomers}
              </div>
            )}

            {filteredCustomers.map((customer) => (
              <article key={customer.customerId} className="rounded-[1.75rem] border border-violet-100 bg-white p-5 shadow-[0_14px_36px_rgba(124,58,237,0.07)]">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="text-xl font-bold text-slate-950">{customer.fullName}</h4>
                      <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">{formatRole(customer.role, language)}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{customer.email}</p>
                    <p className="mt-1 text-sm text-slate-600">{customer.phone}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCustomerBookings(customer)}
                      className="rounded-full border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-bold text-violet-700 transition hover:bg-violet-100"
                    >
                      {expandedCustomerId === customer.customerId ? copy.hideCustomerBookings : copy.viewCustomerBookings}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditCustomerModal(customer)}
                      className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                    >
                      {copy.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteCustomerConfirm(customer)}
                      className="rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700"
                    >
                      {copy.delete}
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.customerMetrics.joined}</div>
                    <div className="mt-2 text-sm font-semibold">{formatDate(customer.createdAt, language)}</div>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.customerMetrics.bookings}</div>
                    <div className="mt-2 text-lg font-semibold">{customer.bookingCount}</div>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.customerMetrics.lifetimeValue}</div>
                    <div className="mt-2 text-lg font-semibold">{formatCurrency(customer.lifetimeValue, language)}</div>
                  </div>
                </div>

                {expandedCustomerId === customer.customerId && (
                  <div className="mt-6 min-w-0 rounded-[1.5rem] border border-violet-100 bg-violet-50/70 p-4">
                    <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.22em] text-violet-700">{copy.customerBookingsTitle}</p>
                        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{copy.customerBookingsDescription}</p>
                      </div>
                      <div className="rounded-full bg-violet-700 px-4 py-2 text-sm font-bold text-white">
                        {copy.showing(expandedCustomerBookings.length, customer.bookingCount)}
                      </div>
                    </div>

                    {customerBookingLoadingId === customer.customerId && (
                      <div className="mt-4 rounded-2xl border border-dashed border-violet-200 bg-white px-4 py-6 text-sm font-semibold text-violet-700">
                        {copy.customerBookingsLoading}
                      </div>
                    )}

                    {customerBookingLoadingId !== customer.customerId && expandedCustomerBookings.length === 0 && (
                      <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-600">
                        {copy.customerBookingsEmpty}
                      </div>
                    )}

                    {customerBookingLoadingId !== customer.customerId && expandedCustomerBookings.length > 0 && (
                      <div className="mt-4 grid gap-4">
                        {expandedCustomerBookings.map((booking) => {
                          const roomOptions = roomOptionsByBookingId[booking.bookingId] ?? [];
                          const selectedRoomId = selectedReplacementRoomByBookingId[booking.bookingId] ?? "";
                          const selectedRoomOption = roomOptions.find((option) => String(option.roomId) === selectedRoomId) ?? null;
                          const nightCount = getNightCount(booking.checkInDate, booking.checkOutDate);
                          const priceDelta = selectedRoomOption
                            ? (selectedRoomOption.rate - booking.rate) * nightCount
                            : 0;
                          const bookingDisabled = booking.status.toUpperCase() === "CANCELLED";
                          const statusActionKey = `status-${booking.bookingId}`;
                          const roomActionKey = `room-${booking.bookingId}`;
                          const optionActionKey = `options-${booking.bookingId}`;

                          return (
                            <article key={booking.bookingId} className="min-w-0 rounded-[1.35rem] border border-white bg-white p-4 shadow-[0_12px_30px_rgba(88,28,135,0.08)]">
                              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h5 className="text-lg font-bold text-slate-950">{copy.bookingDetailTitle(booking.bookingId)}</h5>
                                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${bookingStatusTone(booking.status)}`}>
                                      {formatBookingStatus(booking.status, language)}
                                    </span>
                                  </div>
                                  <p className="mt-2 text-sm font-semibold text-slate-700">{booking.hotelName} · {formatCityLabel(booking.city, language)}</p>
                                  <p className="mt-1 text-sm text-slate-600">
                                    {copy.bookingStayDates}: {formatDateOnly(booking.checkInDate, language)} - {formatDateOnly(booking.checkOutDate, language)}
                                  </p>
                                </div>

                                <label className="grid min-w-0 gap-2 text-sm font-semibold text-slate-700 xl:min-w-56">
                                  <span>{copy.bookingStatus}</span>
                                  <select
                                    value={booking.status.toUpperCase()}
                                    disabled={bookingAction === statusActionKey}
                                    onChange={(event) => updateCustomerBookingStatus(booking, event.target.value)}
                                    className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {customerBookingStatusOptions.map((status) => (
                                      <option key={status} value={status}>
                                        {formatBookingStatus(status, language)}
                                      </option>
                                    ))}
                                  </select>
                                  {bookingAction === statusActionKey && <span className="text-xs text-violet-700">{copy.bookingActionSaving}</span>}
                                </label>
                              </div>

                              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{copy.bookingCurrentRoom}</div>
                                  <div className="mt-2 text-sm font-bold text-slate-950">#{booking.roomId}</div>
                                  <div className="mt-1 text-sm text-slate-600">{booking.roomType}</div>
                                </div>
                                <div className="rounded-2xl bg-indigo-50 px-4 py-3">
                                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-700">{copy.bookingRoomType}</div>
                                  <div className="mt-2 text-sm font-bold text-indigo-950">{booking.roomType}</div>
                                  <div className="mt-1 text-xs text-indigo-700">{booking.maxGuests} {language === "vi" ? "khách" : "guests"}</div>
                                </div>
                                <div className="rounded-2xl bg-amber-50 px-4 py-3">
                                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">{copy.bookingRoomTotal}</div>
                                  <div className="mt-2 text-sm font-bold text-amber-950">{formatCurrency(booking.roomTotalPrice, language)}</div>
                                  <div className="mt-1 text-xs text-amber-700">{formatCurrency(booking.rate, language)} / {language === "vi" ? "đêm" : "night"}</div>
                                </div>
                                <div className="rounded-2xl bg-emerald-50 px-4 py-3">
                                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">{copy.bookingTotal}</div>
                                  <div className="mt-2 text-sm font-bold text-emerald-950">{formatCurrency(booking.totalPrice, language)}</div>
                                  <div className="mt-1 text-xs text-emerald-700">{copy.bookingServiceTotal}: {formatCurrency(booking.serviceTotalPrice, language)}</div>
                                </div>
                              </div>

                              <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3">
                                <div className="text-xs font-bold uppercase tracking-[0.18em] text-rose-700">{copy.bookingServices}</div>
                                {booking.services.length === 0 ? (
                                  <p className="mt-2 text-sm text-slate-600">{copy.bookingNoServices}</p>
                                ) : (
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {booking.services.map((service) => (
                                      <span key={`${booking.bookingId}-${service.serviceId}`} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-100">
                                        {service.name} x {service.quantity} · {formatCurrency(service.totalPrice, language)}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="mt-4 rounded-2xl border border-violet-100 bg-violet-50 px-4 py-4">
                                <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
                                  <div>
                                    <div className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">{copy.applyRoomChange}</div>
                                    <p className="mt-2 text-sm leading-6 text-slate-600">
                                      {bookingDisabled ? copy.roomOptionsEmpty : copy.customerBookingsDescription}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={bookingDisabled || bookingAction === optionActionKey || roomOptionsLoadingId === booking.bookingId}
                                    onClick={() => loadReplacementRoomOptions(booking)}
                                    className="rounded-full border border-violet-200 bg-white px-4 py-2 text-sm font-bold text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {roomOptionsLoadingId === booking.bookingId ? copy.roomOptionsLoading : copy.loadRoomOptions}
                                  </button>
                                </div>

                                {roomOptionsByBookingId[booking.bookingId] && (
                                  <div className="mt-4 grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                                    {roomOptions.length === 0 ? (
                                      <div className="rounded-2xl border border-dashed border-violet-200 bg-white px-4 py-4 text-sm text-slate-600">
                                        {copy.roomOptionsEmpty}
                                      </div>
                                    ) : (
                                      <>
                                        <label className="grid min-w-0 gap-2 text-sm font-semibold text-slate-700">
                                          <span>{copy.replacementRoomLabel}</span>
                                          <select
                                            value={selectedRoomId}
                                            onChange={(event) => setSelectedReplacementRoomByBookingId((current) => ({
                                              ...current,
                                              [booking.bookingId]: event.target.value
                                            }))}
                                            className="w-full min-w-0 rounded-2xl border border-violet-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                                          >
                                            {roomOptions.map((option) => (
                                              <option key={option.roomId} value={option.roomId}>
                                                {copy.roomOptionSummary(option.roomId, option.roomType, option.maxGuests, formatCurrency(option.rate, language))}
                                              </option>
                                            ))}
                                          </select>
                                          {selectedRoomOption && (
                                            <span className="text-xs text-violet-700">
                                              {copy.roomPriceDelta(formatCurrency(priceDelta, language))}
                                            </span>
                                          )}
                                        </label>
                                        <button
                                          type="button"
                                          disabled={bookingAction === roomActionKey || !selectedRoomId}
                                          onClick={() => changeCustomerBookingRoom(booking)}
                                          className="rounded-full bg-violet-700 px-5 py-3 text-sm font-bold text-white shadow-[0_14px_30px_rgba(109,40,217,0.18)] transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                          {bookingAction === roomActionKey ? copy.bookingActionSaving : copy.applyRoomChange}
                                        </button>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>

                              {booking.status.toUpperCase() !== "CANCELLED" && (
                                <div className="mt-4 flex justify-end">
                                  <button
                                    type="button"
                                    disabled={bookingAction === statusActionKey}
                                    onClick={() => updateCustomerBookingStatus(booking, "CANCELLED")}
                                    className="rounded-full border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {copy.adminCancelBooking}
                                  </button>
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>

      {customerModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-8 backdrop-blur-sm"
          onClick={closeCustomerModal}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,#082f49,#0f3b46)] p-7 text-white shadow-[0_30px_100px_rgba(15,23,42,0.45)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.35em] text-amber-200">{copy.customerFormEyebrow(Boolean(customerForm.customerId))}</p>
                <h3 className="mt-3 text-2xl font-semibold">{copy.customerFormTitle}</h3>
                <p className="mt-3 text-sm leading-7 text-white/72">{copy.customerFormHint(Boolean(customerForm.customerId), customerForm.fullName)}</p>
              </div>
              <button
                type="button"
                onClick={closeCustomerModal}
                className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white/88 transition hover:bg-white/10"
              >
                {copy.closeModal}
              </button>
            </div>

            <form onSubmit={submitCustomer} className="mt-6">
              <div className="grid gap-4">
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.customerNamePlaceholder}
                  value={customerForm.fullName}
                  onChange={(event) => setCustomerForm({ ...customerForm, fullName: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.customerEmailPlaceholder}
                  value={customerForm.email}
                  onChange={(event) => setCustomerForm({ ...customerForm, email: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.customerPhonePlaceholder}
                  value={customerForm.phone}
                  onChange={(event) => setCustomerForm({ ...customerForm, phone: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-white/15 bg-black/15 px-4 py-3 text-white outline-none placeholder:text-white/45 focus:border-amber-200"
                  placeholder={copy.customerPasswordPlaceholder(Boolean(customerForm.customerId))}
                  type="password"
                  value={customerForm.password}
                  onChange={(event) => setCustomerForm({ ...customerForm, password: event.target.value })}
                />
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving === "customer" || !customerFormValid}
                  className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving === "customer" ? copy.saving : copy.saveCustomer(Boolean(customerForm.customerId))}
                </button>
                <button
                  type="button"
                  onClick={resetCustomerForm}
                  className="rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-white"
                >
                  {copy.resetForm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-8 backdrop-blur-sm"
          onClick={closeDeleteConfirm}
        >
          <div
            className="w-full max-w-xl rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,#082f49,#0f3b46)] p-7 text-white shadow-[0_30px_100px_rgba(15,23,42,0.45)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.35em] text-amber-200">{copy.deleteModalTitle}</p>
                <h3 className="mt-3 text-2xl font-semibold">{deleteConfirm.title}</h3>
                <p className="mt-3 text-sm leading-7 text-white/72">{copy.deleteModalSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={closeDeleteConfirm}
                className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white/88 transition hover:bg-white/10"
              >
                {copy.closeModal}
              </button>
            </div>

            <div className="mt-6 grid gap-4">
              <div className="rounded-[1.5rem] border border-white/10 bg-black/10 p-4 text-sm leading-7 text-white/82">
                {deleteConfirm.description}
              </div>
              {deleteConfirm.warning && (
                <div className="rounded-[1.5rem] border border-amber-200/30 bg-amber-300/10 p-4 text-sm leading-7 text-amber-100">
                  {deleteConfirm.warning}
                </div>
              )}
              {deleteConfirm.blockedReason && (
                <div className="rounded-[1.5rem] border border-rose-200/30 bg-rose-300/10 p-4 text-sm leading-7 text-rose-100">
                  <div className="font-semibold">{copy.deleteModalBlocked}</div>
                  <div className="mt-2">{deleteConfirm.blockedReason}</div>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={submitDelete}
                disabled={Boolean(deleteConfirm.blockedReason) || deleting === deleteConfirm.entity}
                className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting === deleteConfirm.entity ? copy.deleting : copy.deleteConfirmButton}
              </button>
              <button
                type="button"
                onClick={closeDeleteConfirm}
                className="rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-white"
              >
                {copy.deleteCancel}
              </button>
            </div>
          </div>
        </div>
      )}

      <div id="revenue" className="mt-12 scroll-mt-28 rounded-[2rem] border border-amber-100 bg-gradient-to-br from-white via-amber-50/55 to-white p-7 text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.1)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.24em] text-amber-800 ring-1 ring-amber-100">{copy.revenueEyebrow}</p>
            <h3 className="mt-3 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">{copy.revenueTitle}</h3>
          </div>
          <p className="max-w-2xl text-sm font-medium leading-7 text-slate-700">{copy.revenueDescription}</p>
        </div>

        <div className="mt-7 rounded-[1.75rem] border border-amber-100 bg-white p-5 shadow-[0_14px_36px_rgba(217,119,6,0.08)]">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.22em] text-amber-800">{copy.reportFilterTitle}</div>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">{copy.reportFilterDescription}</p>
            </div>
            <button
              type="button"
              onClick={resetRevenueFilter}
              className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              {copy.reportReset}
            </button>
          </div>

          <div className="mt-5 grid gap-3 lg:grid-cols-2 xl:grid-cols-[1.1fr,0.8fr,0.8fr,0.9fr,auto]">
            <select
              className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
              value={reportPeriodType}
              onChange={(event) => setReportPeriodType(event.target.value as ReportPeriodType)}
            >
              {reportPeriodTypes.map((periodType) => (
                <option key={periodType} value={periodType}>
                  {copy.reportPeriodOptions[periodType]}
                </option>
              ))}
            </select>

            {reportPeriodType !== "DAY" && (
              <input
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                type="number"
                min="2000"
                placeholder={copy.reportYearLabel}
                value={reportYear}
                onChange={(event) => setReportYear(event.target.value)}
              />
            )}

            {reportPeriodType === "QUARTER" && (
              <select
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                value={reportQuarter}
                onChange={(event) => setReportQuarter(event.target.value)}
              >
                {[1, 2, 3, 4].map((quarterValue) => (
                  <option key={quarterValue} value={quarterValue}>
                    {copy.reportQuarterOption(quarterValue)}
                  </option>
                ))}
              </select>
            )}

            {reportPeriodType === "MONTH" && (
              <select
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                value={reportMonth}
                onChange={(event) => setReportMonth(event.target.value)}
              >
                {Array.from({ length: 12 }, (_, index) => index + 1).map((monthValue) => (
                  <option key={monthValue} value={monthValue}>
                    {copy.reportMonthOption(monthValue)}
                  </option>
                ))}
              </select>
            )}

            {reportPeriodType === "DAY" && (
              <input
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                type="date"
                value={reportDate}
                onChange={(event) => setReportDate(event.target.value)}
              />
            )}

            <button
              type="button"
              onClick={applyRevenueFilter}
              disabled={!reportFormValid || reportLoading}
              className="rounded-full bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-[0_12px_28px_rgba(217,119,6,0.18)] transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {reportLoading ? copy.reportLoading : copy.reportApply}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <div className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700">
              {copy.reportActiveSummary(reportPeriodType, reportYear, reportQuarter, reportMonth, reportDate)}
            </div>
            <div className="rounded-full bg-white px-4 py-2 text-sm text-slate-600">
              {copy.showing(revenueRows.length, revenueRows.length)}
            </div>
          </div>
        </div>

        {revenueRows.length === 0 ? (
          <div className="mt-7 rounded-[1.75rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
            {copy.reportEmpty}
          </div>
        ) : (
          <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {revenueRows.map((row, index) => (
              <article key={`${row.hotelName}-${row.roomId}-${row.periodLabel}-${index}`} className="rounded-[1.75rem] border border-amber-100 bg-white p-5 shadow-[0_14px_36px_rgba(217,119,6,0.08)]">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-xl font-semibold text-slate-950">{row.hotelName}</h4>
                  <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">{copy.rankLabel(row.revenueRank)}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{formatCityLabel(row.city, language)}</p>
                <div className="mt-5 grid gap-3">
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.revenueMetrics.reportPeriod}</div>
                    <div className="mt-2 font-semibold">{row.periodLabel || `${row.bookingQuarter} / ${row.bookingYear}`}</div>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.revenueMetrics.roomCode}</div>
                    <div className="mt-2 font-semibold">#{row.roomId}</div>
                  </div>
                  <div className="rounded-2xl bg-[#ecfdf5] px-4 py-3">
                    <div className="text-xs uppercase tracking-[0.25em] text-[#047857]">{copy.revenueMetrics.revenue}</div>
                    <div className="mt-2 text-xl font-bold text-slate-950">{formatCurrency(row.revenue, language)}</div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Homepage Management */}
      <div id="homepage" className="mt-12 min-w-0 scroll-mt-28">
        <div className="min-w-0 rounded-[2rem] border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/50 to-white p-5 text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.1)] sm:p-7">
          <p className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.24em] text-emerald-700 ring-1 ring-emerald-100">{copy.hpEyebrow}</p>
          <h3 className="mt-3 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">{copy.hpTitle}</h3>

          {/* Services */}
          <div className="mt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h4 className="text-xl font-bold text-slate-950">{copy.hpServicesLabel}</h4>
              <button type="button" onClick={() => setHpConfig((c: any) => ({ ...c, services: [...(c?.services ?? []), { icon: "⭐", nameVi: "", nameEn: "", descVi: "", descEn: "", gradient: "from-slate-50 to-slate-100", border: "border-slate-200", iconBg: "bg-slate-100" }] }))} className="rounded-full bg-emerald-100 px-4 py-2 text-xs font-bold text-emerald-800">{copy.hpAddItem}</button>
            </div>
            <div className="mt-4 grid gap-4">
              {(hpConfig?.services ?? []).map((svc: any, idx: number) => (
                 <div key={idx} className="min-w-0 rounded-2xl border border-emerald-100 bg-white p-4 shadow-[0_12px_28px_rgba(16,185,129,0.06)]">
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
                    <input className="w-16 rounded-xl border border-slate-200 px-2 py-2 text-center text-lg" value={svc.icon} onChange={(e) => { const s = [...(hpConfig.services)]; s[idx] = { ...s[idx], icon: e.target.value }; setHpConfig({ ...hpConfig, services: s }); }} />
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm sm:flex-1" placeholder="Tên VI" value={svc.nameVi} onChange={(e) => { const s = [...(hpConfig.services)]; s[idx] = { ...s[idx], nameVi: e.target.value }; setHpConfig({ ...hpConfig, services: s }); }} />
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm sm:flex-1" placeholder="Name EN" value={svc.nameEn} onChange={(e) => { const s = [...(hpConfig.services)]; s[idx] = { ...s[idx], nameEn: e.target.value }; setHpConfig({ ...hpConfig, services: s }); }} />
                    <button type="button" onClick={() => { const s = [...(hpConfig.services)]; s.splice(idx, 1); setHpConfig({ ...hpConfig, services: s }); }} className="self-start rounded-full border border-rose-200 px-2 py-1 text-xs text-rose-700 sm:self-auto">{copy.hpRemoveItem}</button>
                  </div>
                  <div className="mt-3 grid gap-3 lg:grid-cols-2">
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Mô tả VI" value={svc.descVi} onChange={(e) => { const s = [...(hpConfig.services)]; s[idx] = { ...s[idx], descVi: e.target.value }; setHpConfig({ ...hpConfig, services: s }); }} />
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Desc EN" value={svc.descEn} onChange={(e) => { const s = [...(hpConfig.services)]; s[idx] = { ...s[idx], descEn: e.target.value }; setHpConfig({ ...hpConfig, services: s }); }} />
                  </div>
                  <div className="mt-3 grid gap-3 lg:grid-cols-3">
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs" placeholder="Gradient class" value={svc.gradient} onChange={(e) => { const s = [...(hpConfig.services)]; s[idx] = { ...s[idx], gradient: e.target.value }; setHpConfig({ ...hpConfig, services: s }); }} />
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs" placeholder="Border class" value={svc.border} onChange={(e) => { const s = [...(hpConfig.services)]; s[idx] = { ...s[idx], border: e.target.value }; setHpConfig({ ...hpConfig, services: s }); }} />
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-xs" placeholder="Icon bg class" value={svc.iconBg} onChange={(e) => { const s = [...(hpConfig.services)]; s[idx] = { ...s[idx], iconBg: e.target.value }; setHpConfig({ ...hpConfig, services: s }); }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="mt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h4 className="text-xl font-bold text-slate-950">{copy.hpStatsLabel}</h4>
              <button type="button" onClick={() => setHpConfig((c: any) => ({ ...c, stats: [...(c?.stats ?? []), { value: "0", labelVi: "", labelEn: "" }] }))} className="rounded-full bg-emerald-100 px-4 py-2 text-xs font-bold text-emerald-800">{copy.hpAddItem}</button>
            </div>
            <div className="mt-4 grid gap-3">
              {(hpConfig?.stats ?? []).map((st: any, idx: number) => (
                <div key={idx} className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
                  <input className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold" placeholder="500+" value={st.value} onChange={(e) => { const s = [...(hpConfig.stats)]; s[idx] = { ...s[idx], value: e.target.value }; setHpConfig({ ...hpConfig, stats: s }); }} />
                  <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm sm:flex-1" placeholder="Label VI" value={st.labelVi} onChange={(e) => { const s = [...(hpConfig.stats)]; s[idx] = { ...s[idx], labelVi: e.target.value }; setHpConfig({ ...hpConfig, stats: s }); }} />
                  <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm sm:flex-1" placeholder="Label EN" value={st.labelEn} onChange={(e) => { const s = [...(hpConfig.stats)]; s[idx] = { ...s[idx], labelEn: e.target.value }; setHpConfig({ ...hpConfig, stats: s }); }} />
                  <button type="button" onClick={() => { const s = [...(hpConfig.stats)]; s.splice(idx, 1); setHpConfig({ ...hpConfig, stats: s }); }} className="self-start rounded-full border border-rose-200 px-2 py-1 text-xs text-rose-700 sm:self-auto">{copy.hpRemoveItem}</button>
                </div>
              ))}
            </div>
          </div>

          {/* Articles */}
          <div className="mt-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h4 className="text-xl font-bold text-slate-950">{copy.hpArticlesLabel}</h4>
              <button type="button" onClick={() => setHpConfig((c: any) => ({ ...c, articles: [...(c?.articles ?? []), { imageUrl: "", titleVi: "", titleEn: "", descVi: "", descEn: "", tag: "" }] }))} className="rounded-full bg-emerald-100 px-4 py-2 text-xs font-bold text-emerald-800">{copy.hpAddItem}</button>
            </div>
            <div className="mt-4 grid gap-4">
              {(hpConfig?.articles ?? []).map((art: any, idx: number) => (
                 <div key={idx} className="min-w-0 rounded-2xl border border-emerald-100 bg-white p-4 shadow-[0_12px_28px_rgba(16,185,129,0.06)]">
                  <div className="grid gap-3 lg:grid-cols-3">
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Image URL" value={art.imageUrl} onChange={(e) => { const a = [...(hpConfig.articles)]; a[idx] = { ...a[idx], imageUrl: e.target.value }; setHpConfig({ ...hpConfig, articles: a }); }} />
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Tag" value={art.tag} onChange={(e) => { const a = [...(hpConfig.articles)]; a[idx] = { ...a[idx], tag: e.target.value }; setHpConfig({ ...hpConfig, articles: a }); }} />
                    <button type="button" onClick={() => { const a = [...(hpConfig.articles)]; a.splice(idx, 1); setHpConfig({ ...hpConfig, articles: a }); }} className="self-start rounded-full border border-rose-200 px-2 py-1 text-xs text-rose-700 lg:self-auto">{copy.hpRemoveItem}</button>
                  </div>
                  <div className="mt-3 grid gap-3 lg:grid-cols-2">
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Tiêu đề VI" value={art.titleVi} onChange={(e) => { const a = [...(hpConfig.articles)]; a[idx] = { ...a[idx], titleVi: e.target.value }; setHpConfig({ ...hpConfig, articles: a }); }} />
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Title EN" value={art.titleEn} onChange={(e) => { const a = [...(hpConfig.articles)]; a[idx] = { ...a[idx], titleEn: e.target.value }; setHpConfig({ ...hpConfig, articles: a }); }} />
                  </div>
                  <div className="mt-3 grid gap-3 lg:grid-cols-2">
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Mô tả VI" value={art.descVi} onChange={(e) => { const a = [...(hpConfig.articles)]; a[idx] = { ...a[idx], descVi: e.target.value }; setHpConfig({ ...hpConfig, articles: a }); }} />
                    <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Desc EN" value={art.descEn} onChange={(e) => { const a = [...(hpConfig.articles)]; a[idx] = { ...a[idx], descEn: e.target.value }; setHpConfig({ ...hpConfig, articles: a }); }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="mt-8">
            <h4 className="text-xl font-bold text-slate-950">{copy.hpCtaLabel}</h4>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Tiêu đề VI" value={hpConfig?.cta?.titleVi ?? ""} onChange={(e) => setHpConfig({ ...hpConfig, cta: { ...(hpConfig?.cta ?? {}), titleVi: e.target.value } })} />
              <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Title EN" value={hpConfig?.cta?.titleEn ?? ""} onChange={(e) => setHpConfig({ ...hpConfig, cta: { ...(hpConfig?.cta ?? {}), titleEn: e.target.value } })} />
              <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Nội dung VI" value={hpConfig?.cta?.bodyVi ?? ""} onChange={(e) => setHpConfig({ ...hpConfig, cta: { ...(hpConfig?.cta ?? {}), bodyVi: e.target.value } })} />
              <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Body EN" value={hpConfig?.cta?.bodyEn ?? ""} onChange={(e) => setHpConfig({ ...hpConfig, cta: { ...(hpConfig?.cta ?? {}), bodyEn: e.target.value } })} />
              <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Nút VI" value={hpConfig?.cta?.buttonVi ?? ""} onChange={(e) => setHpConfig({ ...hpConfig, cta: { ...(hpConfig?.cta ?? {}), buttonVi: e.target.value } })} />
              <input className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Button EN" value={hpConfig?.cta?.buttonEn ?? ""} onChange={(e) => setHpConfig({ ...hpConfig, cta: { ...(hpConfig?.cta ?? {}), buttonEn: e.target.value } })} />
            </div>
          </div>

          <button
            type="button"
            disabled={hpSaving}
            onClick={async () => {
              captureScrollForRefresh();
              setHpSaving(true);
              try {
                const body = { ...hpConfig };
                delete body.id;
                await requestJson("/admin/homepage-config", {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(body)
                });
                captureScrollForRefresh();
                setMessage(copy.hpSaved);
              } catch {
                captureScrollForRefresh();
                setError(copy.hpError);
              } finally {
                setHpSaving(false);
              }
            }}
            className="mt-8 rounded-full bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-[0_14px_30px_rgba(4,120,87,0.2)] transition hover:bg-emerald-800 disabled:opacity-50"
          >
            {hpSaving ? copy.hpSaving : copy.hpSave}
          </button>
        </div>
      </div>
    </section>
  );
}
