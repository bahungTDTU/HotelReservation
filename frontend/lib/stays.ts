import { DEFAULT_LANGUAGE, type Language } from "@/lib/i18n";

export type SearchFilters = {
  city: string;
  guests: number;
  rooms: number;
  checkInDate: string;
  checkOutDate: string;
};

export type StaySearchResult = {
  hotelId: number;
  name: string;
  city: string;
  availableRoomCount: number;
  recommendedRoomCount: number;
  recommendedGuestCapacity: number;
  startingRate: number;
  endingRate: number;
  description: string;
  tags: string[];
  amenities: string[];
  images: string[];
};

export type ChainHotel = {
  hotelId: number;
  name: string;
  city: string;
  roomCount: number;
  startingRate: number | null;
  endingRate: number | null;
  description: string;
  tags: string[];
  amenities: string[];
  images: string[];
};

export type RoomOption = {
  roomId: number;
  roomType: string;
  rate: number;
  status: string;
  maxGuests: number;
};

export type StayDetail = {
  hotelId: number;
  name: string;
  city: string;
  availableRoomCount: number;
  startingRate: number | null;
  endingRate: number | null;
  description: string;
  tags: string[];
  amenities: string[];
  images: string[];
  rooms: RoomOption[];
};

export type RecommendedRoomSelection = {
  roomIds: number[];
  totalCapacity: number;
  totalPrice: number;
  meetsGuestCapacity: boolean;
};

export type StayPeriod = {
  checkInDate: string;
  checkOutDate: string;
};

const CITY_QUERY_MAP: Record<string, string> = {
  "da nang": "Da Nang",
  "đà nẵng": "Da Nang",
  "ho chi minh city": "Ho Chi Minh City",
  "hồ chí minh": "Ho Chi Minh City",
  "hồ chí minh city": "Ho Chi Minh City",
  "thanh pho ho chi minh": "Ho Chi Minh City",
  "thành phố hồ chí minh": "Ho Chi Minh City",
  "tp ho chi minh": "Ho Chi Minh City",
  "tp hồ chí minh": "Ho Chi Minh City",
  "tp. ho chi minh": "Ho Chi Minh City",
  "tp. hồ chí minh": "Ho Chi Minh City",
  "nha trang": "Nha Trang"
};

const CITY_LABELS: Record<Language, Record<string, string>> = {
  vi: {
    "Da Nang": "Đà Nẵng",
    "Ho Chi Minh City": "TP. Hồ Chí Minh",
    "Nha Trang": "Nha Trang"
  },
  en: {
    "Da Nang": "Da Nang",
    "Ho Chi Minh City": "Ho Chi Minh City",
    "Nha Trang": "Nha Trang"
  }
};

const CITY_FALLBACKS: Record<string, string> = {
  "Nha Trang": "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1400&q=80",
  "Da Nang": "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80",
  "Ho Chi Minh City": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80"
};

const STAY_DESCRIPTION_LABELS: Record<Language, Record<string, string>> = {
  vi: {
    "luxury beachfront resort with premium spa, pool, and gym.":
      "Resort cao cấp sát biển với spa, hồ bơi và phòng gym, phù hợp cho kỳ nghỉ thư giãn.",
    "luxury beachfront resort with premium spa, private beach access and flexible room combinations for group travel.":
      "Resort cao cấp sát biển với spa, bãi biển riêng và nhiều lựa chọn ghép phòng linh hoạt cho nhóm khách.",
    "elegant seaside retreat with family-friendly services.":
      "Khu nghỉ dưỡng ven biển thanh lịch với dịch vụ phù hợp cho gia đình.",
    "elegant seaside retreat with family-friendly services and larger suites suitable for multi-room bookings.":
      "Khu nghỉ dưỡng ven biển thanh lịch với dịch vụ thân thiện cho gia đình và các hạng suite rộng phù hợp đặt nhiều phòng.",
    "business hotel in the city center with modern facilities.":
      "Khách sạn trung tâm thành phố với tiện nghi hiện đại, phù hợp cho công tác hoặc nghỉ ngắn ngày.",
    "business hotel in the city center with polished amenities for short city breaks and executive stays.":
      "Khách sạn trung tâm với tiện ích chỉn chu, phù hợp cho kỳ nghỉ ngắn trong phố hoặc chuyến công tác."
  },
  en: {
    "luxury beachfront resort with premium spa, pool, and gym.":
      "Luxury beachfront resort with premium spa, pool, and gym.",
    "luxury beachfront resort with premium spa, private beach access and flexible room combinations for group travel.":
      "Luxury beachfront resort with premium spa, private beach access, and flexible room combinations for group travel.",
    "elegant seaside retreat with family-friendly services.":
      "Elegant seaside retreat with family-friendly services.",
    "elegant seaside retreat with family-friendly services and larger suites suitable for multi-room bookings.":
      "Elegant seaside retreat with family-friendly services and larger suites suitable for multi-room bookings.",
    "business hotel in the city center with modern facilities.":
      "Business hotel in the city center with modern facilities.",
    "business hotel in the city center with polished amenities for short city breaks and executive stays.":
      "Business hotel in the city center with polished amenities for short city breaks and executive stays."
  }
};

const AMENITY_LABELS: Record<Language, Record<string, string>> = {
  vi: {
    "free-wifi": "Wi-Fi miễn phí",
    wifi: "Wi-Fi",
    "ocean-view": "Hướng biển",
    "city-view": "View thành phố",
    breakfast: "Bữa sáng",
    "breakfast-included": "Bao gồm bữa sáng",
    pool: "Hồ bơi",
    spa: "Spa",
    gym: "Phòng gym",
    parking: "Bãi đỗ xe",
    "free-parking": "Đỗ xe miễn phí",
    restaurant: "Nhà hàng",
    bar: "Quầy bar",
    "airport-shuttle": "Đưa đón sân bay",
    "family-friendly": "Phù hợp gia đình",
    "family-room": "Phòng gia đình",
    beachfront: "Sát biển",
    laundry: "Giặt là"
  },
  en: {
    "free-wifi": "Free Wi-Fi",
    wifi: "Wi-Fi",
    "ocean-view": "Ocean view",
    "city-view": "City view",
    breakfast: "Breakfast",
    "breakfast-included": "Breakfast included",
    pool: "Pool",
    spa: "Spa",
    gym: "Gym",
    parking: "Parking",
    "free-parking": "Free parking",
    restaurant: "Restaurant",
    bar: "Bar",
    "airport-shuttle": "Airport shuttle",
    "family-friendly": "Family-friendly",
    "family-room": "Family room",
    beachfront: "Beachfront",
    laundry: "Laundry"
  }
};

const HOTEL_TAG_LABELS: Record<Language, Record<string, string>> = {
  vi: {
    beachfront: "Sát biển",
    "near-beach": "Gần biển",
    luxury: "Cao cấp",
    family: "Gia đình",
    "family-friendly": "Phù hợp gia đình",
    wellness: "Chăm sóc sức khỏe",
    business: "Công tác",
    "city-center": "Trung tâm",
    romantic: "Lãng mạn",
    "group-friendly": "Phù hợp nhóm",
    "multi-room": "Đặt nhiều phòng",
    resort: "Resort",
    premium: "Cao cấp"
  },
  en: {
    beachfront: "Beachfront",
    "near-beach": "Near beach",
    luxury: "Luxury",
    family: "Family",
    "family-friendly": "Family-friendly",
    wellness: "Wellness",
    business: "Business",
    "city-center": "City center",
    romantic: "Romantic",
    "group-friendly": "Group-friendly",
    "multi-room": "Multi-room",
    resort: "Resort",
    premium: "Premium"
  }
};

const ROOM_STATUS_LABELS: Record<Language, Record<string, string>> = {
  vi: {
    available: "Sẵn sàng",
    booked: "Đã đặt",
    maintenance: "Bảo trì"
  },
  en: {
    available: "Available",
    booked: "Booked",
    maintenance: "Maintenance"
  }
};

const ROLE_LABELS: Record<Language, Record<string, string>> = {
  vi: {
    ADMIN: "Quản trị viên",
    CUSTOMER: "Khách hàng"
  },
  en: {
    ADMIN: "Administrator",
    CUSTOMER: "Customer"
  }
};

const BOOKING_STATUS_LABELS: Record<Language, Record<string, string>> = {
  vi: {
    BOOKED: "Đã đặt",
    CONFIRMED: "Đã xác nhận",
    PENDING: "Chờ xác nhận",
    CHECKED_IN: "Đã nhận phòng",
    COMPLETED: "Hoàn tất",
    CANCELLED: "Đã hủy"
  },
  en: {
    BOOKED: "Booked",
    CONFIRMED: "Confirmed",
    PENDING: "Pending",
    CHECKED_IN: "Checked in",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled"
  }
};

function humanizeLabel(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join(" ");
}

export function normalizeNumber(value: string | null, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function formatDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateInputValue(value: string | null | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function differenceInCalendarDays(startDate: Date, endDate: Date) {
  const start = Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const end = Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  return Math.round((end - start) / 86_400_000);
}

export function getMinimumCheckInDate() {
  return formatDateInputValue(new Date());
}

export function getNextDateInputValue(value: string) {
  const parsed = parseDateInputValue(value) ?? parseDateInputValue(getMinimumCheckInDate())!;
  const nextDate = new Date(parsed);
  nextDate.setDate(nextDate.getDate() + 1);
  return formatDateInputValue(nextDate);
}

export function getDefaultStayPeriod(): StayPeriod {
  const checkInDate = new Date();
  checkInDate.setDate(checkInDate.getDate() + 1);
  const checkOutDate = new Date(checkInDate);
  checkOutDate.setDate(checkOutDate.getDate() + 1);

  return {
    checkInDate: formatDateInputValue(checkInDate),
    checkOutDate: formatDateInputValue(checkOutDate)
  };
}

export function normalizeStayPeriod(checkInDate?: string | null, checkOutDate?: string | null): StayPeriod {
  const defaults = getDefaultStayPeriod();
  const minimumCheckInDate = parseDateInputValue(getMinimumCheckInDate())!;
  let normalizedCheckInDate = parseDateInputValue(checkInDate) ?? parseDateInputValue(defaults.checkInDate)!;
  const normalizedCheckOutDate = parseDateInputValue(checkOutDate) ?? parseDateInputValue(defaults.checkOutDate)!;

  if (normalizedCheckInDate < minimumCheckInDate) {
    normalizedCheckInDate = parseDateInputValue(defaults.checkInDate)!;
  }

  if (normalizedCheckOutDate <= normalizedCheckInDate) {
    const adjustedCheckOutDate = new Date(normalizedCheckInDate);
    adjustedCheckOutDate.setDate(adjustedCheckOutDate.getDate() + 1);
    return {
      checkInDate: formatDateInputValue(normalizedCheckInDate),
      checkOutDate: formatDateInputValue(adjustedCheckOutDate)
    };
  }

  return {
    checkInDate: formatDateInputValue(normalizedCheckInDate),
    checkOutDate: formatDateInputValue(normalizedCheckOutDate)
  };
}

export function getStayNightCount(checkInDate: string, checkOutDate: string) {
  const normalized = normalizeStayPeriod(checkInDate, checkOutDate);
  const startDate = parseDateInputValue(normalized.checkInDate)!;
  const endDate = parseDateInputValue(normalized.checkOutDate)!;
  return Math.max(1, differenceInCalendarDays(startDate, endDate));
}

export function normalizeCityInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }

  return CITY_QUERY_MAP[trimmed.toLowerCase()] ?? trimmed;
}

export function formatCityLabel(value: string, language: Language = DEFAULT_LANGUAGE) {
  const canonical = normalizeCityInput(value);
  return CITY_LABELS[language][canonical] ?? canonical;
}

export function formatCurrency(value: number | null | undefined, language: Language = DEFAULT_LANGUAGE) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return language === "vi" ? "Liên hệ" : "Contact us";
  }
  const locale = language === "vi" ? "vi-VN" : "en-US";
  const currencyLabel = language === "vi" ? "VNĐ" : "VND";
  return `${value.toLocaleString(locale)} ${currencyLabel}`;
}

export function formatAmenity(value: string, language: Language = DEFAULT_LANGUAGE) {
  const normalized = value.trim().toLowerCase();
  return AMENITY_LABELS[language][normalized] ?? humanizeLabel(value);
}

export function formatHotelTag(value: string, language: Language = DEFAULT_LANGUAGE) {
  const normalized = value.trim().toLowerCase();
  return HOTEL_TAG_LABELS[language][normalized] ?? humanizeLabel(value);
}

export function formatStayDescription(value: string, language: Language = DEFAULT_LANGUAGE) {
  const normalized = value.trim().toLowerCase();
  return STAY_DESCRIPTION_LABELS[language][normalized] ?? value;
}

export function formatRoomStatus(value: string, language: Language = DEFAULT_LANGUAGE) {
  const normalized = value.trim().toLowerCase();
  return ROOM_STATUS_LABELS[language][normalized] ?? humanizeLabel(value);
}

export function formatRole(value: string, language: Language = DEFAULT_LANGUAGE) {
  const normalized = value.trim().toUpperCase();
  return ROLE_LABELS[language][normalized] ?? humanizeLabel(value);
}

export function formatBookingStatus(value: string, language: Language = DEFAULT_LANGUAGE) {
  const normalized = value.trim().toUpperCase();
  return BOOKING_STATUS_LABELS[language][normalized] ?? humanizeLabel(value);
}

export function getPrimaryImage(images: string[] | null | undefined, city?: string) {
  const usable = (images ?? []).find((image) => image && !image.includes("example.com"));
  return usable ?? CITY_FALLBACKS[city ?? ""] ?? "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1400&q=80";
}

export function buildStayHref(hotelId: number, filters: SearchFilters) {
  const params = new URLSearchParams({
    city: filters.city,
    guests: String(filters.guests),
    rooms: String(filters.rooms),
    checkInDate: filters.checkInDate,
    checkOutDate: filters.checkOutDate
  });
  return `/stays/${hotelId}?${params.toString()}`;
}

type SelectionCandidate = {
  roomIds: number[];
  totalCapacity: number;
  totalPrice: number;
};

function compareRoomIds(left: number[], right: number[]) {
  const maxLength = Math.max(left.length, right.length);
  for (let index = 0; index < maxLength; index += 1) {
    const leftValue = left[index] ?? Number.POSITIVE_INFINITY;
    const rightValue = right[index] ?? Number.POSITIVE_INFINITY;
    if (leftValue !== rightValue) {
      return leftValue - rightValue;
    }
  }
  return 0;
}

function preferLowerPrice(left: SelectionCandidate, right: SelectionCandidate) {
  if (left.totalPrice !== right.totalPrice) {
    return left.totalPrice < right.totalPrice;
  }
  return compareRoomIds(left.roomIds, right.roomIds) < 0;
}

function finalizeSelection(candidate: SelectionCandidate | null, requestedGuests: number): RecommendedRoomSelection | null {
  if (!candidate) {
    return null;
  }

  const targetGuests = requestedGuests > 0 ? requestedGuests : 1;
  return {
    roomIds: candidate.roomIds,
    totalCapacity: candidate.totalCapacity,
    totalPrice: candidate.totalPrice,
    meetsGuestCapacity: candidate.totalCapacity >= targetGuests
  };
}

export function summarizeSelectedRooms(
  rooms: RoomOption[],
  roomIds: number[],
  requestedGuests: number
): RecommendedRoomSelection | null {
  if (roomIds.length === 0) {
    return null;
  }

  const selectedRooms = roomIds
    .map((roomId) => rooms.find((room) => room.roomId === roomId))
    .filter((room): room is RoomOption => Boolean(room));

  if (selectedRooms.length === 0) {
    return null;
  }

  return finalizeSelection({
    roomIds: selectedRooms.map((room) => room.roomId),
    totalCapacity: selectedRooms.reduce((sum, room) => sum + room.maxGuests, 0),
    totalPrice: selectedRooms.reduce((sum, room) => sum + room.rate, 0)
  }, requestedGuests);
}

export function recommendRoomSelection(
  rooms: RoomOption[],
  requestedRooms: number,
  requestedGuests: number
): RecommendedRoomSelection | null {
  if (rooms.length === 0 || requestedRooms < 1) {
    return null;
  }

  const targetRoomCount = Math.min(requestedRooms, rooms.length);
  const targetGuests = requestedGuests > 0 ? requestedGuests : 1;
  const sortedRooms = [...rooms].sort(
    (left, right) => left.rate - right.rate || right.maxGuests - left.maxGuests || left.roomId - right.roomId
  );
  const capacityCeiling = [...rooms]
    .sort((left, right) => right.maxGuests - left.maxGuests || left.rate - right.rate || left.roomId - right.roomId)
    .slice(0, targetRoomCount)
    .reduce((sum, room) => sum + room.maxGuests, 0);

  if (capacityCeiling === 0) {
    return null;
  }

  const dp: Array<Array<SelectionCandidate | null>> = Array.from({ length: targetRoomCount + 1 }, () =>
    Array.from({ length: capacityCeiling + 1 }, () => null)
  );
  dp[0][0] = { roomIds: [], totalCapacity: 0, totalPrice: 0 };

  for (const room of sortedRooms) {
    for (let count = targetRoomCount - 1; count >= 0; count -= 1) {
      for (let capacity = 0; capacity <= capacityCeiling - room.maxGuests; capacity += 1) {
        const current = dp[count][capacity];
        if (!current) {
          continue;
        }

        const nextCapacity = capacity + room.maxGuests;
        const candidate: SelectionCandidate = {
          roomIds: [...current.roomIds, room.roomId],
          totalCapacity: nextCapacity,
          totalPrice: current.totalPrice + room.rate
        };

        const existing = dp[count + 1][nextCapacity];
        if (!existing || preferLowerPrice(candidate, existing)) {
          dp[count + 1][nextCapacity] = candidate;
        }
      }
    }
  }

  const candidates = dp[targetRoomCount].filter((candidate): candidate is SelectionCandidate => candidate !== null);
  if (candidates.length === 0) {
    return null;
  }

  let bestMatch: SelectionCandidate | null = null;
  let strongestFallback: SelectionCandidate | null = null;

  for (const candidate of candidates) {
    if (
      !strongestFallback ||
      candidate.totalCapacity > strongestFallback.totalCapacity ||
      (candidate.totalCapacity === strongestFallback.totalCapacity && preferLowerPrice(candidate, strongestFallback))
    ) {
      strongestFallback = candidate;
    }

    if (candidate.totalCapacity < targetGuests) {
      continue;
    }

    if (
      !bestMatch ||
      candidate.totalCapacity < bestMatch.totalCapacity ||
      (candidate.totalCapacity === bestMatch.totalCapacity && preferLowerPrice(candidate, bestMatch))
    ) {
      bestMatch = candidate;
    }
  }

  const winner = bestMatch ?? strongestFallback;
  if (!winner) {
    return null;
  }

  return finalizeSelection(winner, targetGuests);
}

export function selectLowestTotalPriceRooms(
  rooms: RoomOption[],
  requestedRooms: number,
  requestedGuests: number
): RecommendedRoomSelection | null {
  const targetRoomCount = Math.min(requestedRooms, rooms.length);
  if (targetRoomCount < 1) {
    return null;
  }

  const selectedRooms = [...rooms]
    .sort((left, right) => left.rate - right.rate || right.maxGuests - left.maxGuests || left.roomId - right.roomId)
    .slice(0, targetRoomCount);

  return summarizeSelectedRooms(selectedRooms, selectedRooms.map((room) => room.roomId), requestedGuests);
}

export function selectMostSpaciousRooms(
  rooms: RoomOption[],
  requestedRooms: number,
  requestedGuests: number
): RecommendedRoomSelection | null {
  const targetRoomCount = Math.min(requestedRooms, rooms.length);
  if (targetRoomCount < 1) {
    return null;
  }

  const selectedRooms = [...rooms]
    .sort((left, right) => right.maxGuests - left.maxGuests || left.rate - right.rate || left.roomId - right.roomId)
    .slice(0, targetRoomCount);

  return summarizeSelectedRooms(selectedRooms, selectedRooms.map((room) => room.roomId), requestedGuests);
}
