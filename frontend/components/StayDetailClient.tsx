"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookingButton, type BookingAddOnSelection, type BookingReviewService } from "@/components/BookingButton";
import { useLanguage } from "@/components/LanguageProvider";
import { TopBar } from "@/components/TopBar";
import {
  StayDetail,
  type RoomOption,
  formatAmenity,
  formatCityLabel,
  formatCurrency,
  formatHotelTag,
  formatStayDescription,
  getStayNightCount,
  getMinimumCheckInDate,
  getNextDateInputValue,
  getPrimaryImage,
  normalizeNumber,
  normalizeStayPeriod,
  recommendRoomSelection,
  selectLowestTotalPriceRooms,
  selectMostSpaciousRooms
} from "@/lib/stays";

type Props = {
  hotelId: string;
};

type RoomSelectionGroup = {
  key: string;
  roomType: string;
  rate: number;
  maxGuests: number;
  rooms: RoomOption[];
  selectedIds: number[];
};

type AddOnService = {
  serviceId: number;
  name: string;
  description: string;
  price: number;
  active: boolean;
};

type TripPurpose = "family" | "couple" | "business" | "friends";

type SmartBundleKind = "value" | "balanced" | "premium";

type BookingMode = "smart" | "manual";

type SmartBundle = {
  kind: SmartBundleKind;
  roomIds: number[];
  serviceQuantities: Record<number, number>;
  roomTotal: number;
  serviceTotal: number;
  totalPrice: number;
  cancellationFeeEstimate: number;
  totalCapacity: number;
};

type TimelineTone = "arrival" | "room" | "service" | "checkout" | "cost";

type TimelineItem = {
  key: string;
  time: string;
  title: string;
  body: string;
  tone: TimelineTone;
};

type TimelineGroup = {
  key: string;
  label: string;
  items: TimelineItem[];
};

const CANCELLATION_FEE_ESTIMATE_RATE = 0.2;

function buildRoomSelectionGroups(rooms: RoomOption[], selectedRoomIds: number[]): RoomSelectionGroup[] {
  const selectedSet = new Set(selectedRoomIds);
  const groupMap = new Map<string, RoomSelectionGroup>();

  rooms.forEach((room) => {
    const key = `${room.roomType}-${room.rate}-${room.maxGuests}`;
    const current = groupMap.get(key);
    if (current) {
      current.rooms.push(room);
      if (selectedSet.has(room.roomId)) {
        current.selectedIds.push(room.roomId);
      }
      return;
    }

    groupMap.set(key, {
      key,
      roomType: room.roomType,
      rate: room.rate,
      maxGuests: room.maxGuests,
      rooms: [room],
      selectedIds: selectedSet.has(room.roomId) ? [room.roomId] : []
    });
  });

  return Array.from(groupMap.values()).sort(
    (left, right) => right.maxGuests - left.maxGuests || left.rate - right.rate || left.roomType.localeCompare(right.roomType)
  );
}

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function serviceMatches(service: AddOnService, keywords: string[]) {
  const text = normalizeSearchText(`${service.name} ${service.description}`);
  return keywords.some((keyword) => text.includes(keyword));
}

function findService(services: AddOnService[], keywords: string[]) {
  return services.find((service) => serviceMatches(service, keywords));
}

function reviewServiceMatches(service: BookingReviewService, keywords: string[]) {
  const text = normalizeSearchText(service.name);
  return keywords.some((keyword) => text.includes(keyword));
}

function findReviewService(services: BookingReviewService[], keywords: string[]) {
  return services.find((service) => reviewServiceMatches(service, keywords));
}

function boundedServiceQuantity(quantity: number) {
  return Math.max(0, Math.min(quantity, 20));
}

function addServiceQuantity(target: Record<number, number>, service: AddOnService | undefined, quantity: number) {
  if (!service || quantity < 1) {
    return;
  }

  target[service.serviceId] = boundedServiceQuantity(quantity);
}

function buildSmartServiceQuantities(
  kind: SmartBundleKind,
  purpose: TripPurpose,
  services: AddOnService[],
  requestedGuests: number,
  stayNightCount: number
) {
  const quantities: Record<number, number> = {};
  const breakfast = findService(services, ["breakfast", "bua sang", "buffet"]);
  const transfer = findService(services, ["transfer", "airport", "san bay", "dua don"]);
  const spa = findService(services, ["spa"]);
  const guestUnits = boundedServiceQuantity(Math.max(1, requestedGuests) * Math.max(1, stayNightCount));

  if (kind === "value") {
    return quantities;
  }

  if (purpose === "business") {
    addServiceQuantity(quantities, transfer, 1);
    addServiceQuantity(quantities, breakfast, Math.max(1, Math.min(guestUnits, requestedGuests)));
  }

  if (purpose === "family") {
    addServiceQuantity(quantities, breakfast, guestUnits);
    if (kind === "premium") {
      addServiceQuantity(quantities, transfer, 1);
    }
  }

  if (purpose === "couple") {
    addServiceQuantity(quantities, spa, Math.min(2, Math.max(1, requestedGuests)));
    if (kind === "premium") {
      addServiceQuantity(quantities, breakfast, guestUnits);
    }
  }

  if (purpose === "friends") {
    addServiceQuantity(quantities, breakfast, Math.max(1, Math.min(guestUnits, requestedGuests)));
    if (kind === "premium") {
      addServiceQuantity(quantities, transfer, 1);
      addServiceQuantity(quantities, spa, Math.min(4, Math.max(1, requestedGuests)));
    }
  }

  if (kind === "balanced" && Object.keys(quantities).length === 0) {
    addServiceQuantity(quantities, breakfast, Math.max(1, Math.min(guestUnits, requestedGuests)));
  }

  if (kind === "premium") {
    addServiceQuantity(quantities, transfer, quantities[transfer?.serviceId ?? -1] ?? 1);
    addServiceQuantity(quantities, spa, quantities[spa?.serviceId ?? -1] ?? Math.min(2, Math.max(1, requestedGuests)));
  }

  return quantities;
}

function calculateServiceTotal(services: AddOnService[], quantities: Record<number, number>) {
  return services.reduce((sum, service) => {
    const quantity = quantities[service.serviceId] ?? 0;
    return sum + service.price * quantity;
  }, 0);
}

function sameNumberSet(left: number[], right: number[]) {
  if (left.length !== right.length) {
    return false;
  }
  const rightSet = new Set(right);
  return left.every((value) => rightSet.has(value));
}

function sameServiceQuantities(left: Record<number, number>, right: Record<number, number>) {
  const normalize = (value: Record<number, number>) =>
    Object.entries(value)
      .filter(([, quantity]) => quantity > 0)
      .sort(([leftId], [rightId]) => Number(leftId) - Number(rightId));
  const leftEntries = normalize(left);
  const rightEntries = normalize(right);

  if (leftEntries.length !== rightEntries.length) {
    return false;
  }

  return leftEntries.every(([serviceId, quantity], index) => {
    const [rightServiceId, rightQuantity] = rightEntries[index];
    return serviceId === rightServiceId && quantity === rightQuantity;
  });
}

export function StayDetailClient({ hotelId }: Props) {
  const { language } = useLanguage();
  const searchParams = useSearchParams();
  const requestedGuests = normalizeNumber(searchParams.get("guests"), 1);
  const initialRequestedRooms = normalizeNumber(searchParams.get("rooms"), 1);
  const requestedCity = searchParams.get("city") ?? "";
  const urlCheckIn = searchParams.get("checkInDate");
  const urlCheckOut = searchParams.get("checkOutDate");
  const hasDatesFromUrl = Boolean(urlCheckIn && urlCheckOut);

  const initialStayPeriod = normalizeStayPeriod(urlCheckIn, urlCheckOut);
  const [editCheckIn, setEditCheckIn] = useState(initialStayPeriod.checkInDate);
  const [editCheckOut, setEditCheckOut] = useState(initialStayPeriod.checkOutDate);
  const [datesConfirmed, setDatesConfirmed] = useState(hasDatesFromUrl);
  const stayPeriod = normalizeStayPeriod(editCheckIn, editCheckOut);

  const [detail, setDetail] = useState<StayDetail | null>(null);
  const [selectedRoomIds, setSelectedRoomIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(hasDatesFromUrl);
  const [error, setError] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [addOnServices, setAddOnServices] = useState<AddOnService[]>([]);
  const [selectedServiceQuantities, setSelectedServiceQuantities] = useState<Record<number, number>>({});
  const [tripPurpose, setTripPurpose] = useState<TripPurpose>("family");
  const [budgetInput, setBudgetInput] = useState("");
  const [bookingMode, setBookingMode] = useState<BookingMode>("smart");

  const copy = language === "vi"
    ? {
        loadError: "Hiện chưa thể tải thông tin chỗ lưu trú.",
        loginRequired: "Đăng nhập để hoàn tất đặt phòng.",
        chooseAtLeastOne: "Chọn ít nhất một loại phòng để đặt.",
        guestCapacityWarning: (capacity: number) => `Các phòng đang chọn đang đáp ứng ${capacity} khách, thấp hơn nhu cầu ban đầu.`,
        loading: "Đang tải thông tin chi tiết chỗ lưu trú...",
        notFound: "Không tìm thấy thông tin khách sạn hoặc resort này.",
        back: "← Quay lại",
        chooseDatesEyebrow: "Chọn ngày lưu trú",
        chooseDatesTitle: "Vui lòng chọn ngày nhận phòng và trả phòng",
        chooseDatesBody: "Chọn khoảng thời gian bạn muốn lưu trú để xem phòng còn trống và giá phòng.",
        chooseDatesCheckIn: "Nhận phòng",
        chooseDatesCheckOut: "Trả phòng",
        chooseDatesSubmit: "Xem phòng trống",
        chooseDatesChange: "Đổi ngày lưu trú",
        noRoomsForDates: "Không còn phòng trống cho khoảng thời gian này. Vui lòng chọn ngày khác.",
        noRoomsForDatesShort: "Hết phòng cho kỳ lưu trú này",
        tripFit: "Nhu cầu chuyến đi",
        tripTitle: "Yêu cầu hiện tại của bạn",
        bookingModeEyebrow: "Cách đặt phòng",
        bookingModeTitle: "Chọn cách bạn muốn đặt",
        bookingModeBody: "Bạn có thể dùng gói gợi ý thông minh hoặc tự chọn hạng phòng theo cách truyền thống. Hai cách đều dùng chung tóm tắt và được backend xác nhận khi đặt.",
        smartModeLabel: "Gợi ý đặt phòng",
        smartModeHint: "Tự ghép phòng, dịch vụ và phí hủy dự kiến thành các gói có giải thích.",
        manualModeLabel: "Đặt phòng bình thường",
        manualModeHint: "Tự chọn từng hạng phòng và số lượng như luồng đặt phòng truyền thống.",
        destination: "Điểm đến",
        stayDates: "Kỳ lưu trú",
        checkIn: "Nhận phòng",
        checkOut: "Trả phòng",
        guests: "Số khách",
        roomsRequested: "Số phòng gợi ý ban đầu",
        selectedCountTitle: "Số phòng đã chọn",
        selectedCountHint: "Chọn số lượng theo từng hạng phòng. Hệ thống sẽ tự giữ phòng cụ thể khi bạn xác nhận.",
        selectedCountValue: (count: number) => `${count} phòng`,
        clearSelection: "Bỏ chọn tất cả",
        availableNow: "Phòng còn trống",
        availableRooms: "Hạng phòng còn trống",
        availableTitle: "Chọn loại phòng phù hợp",
        priceRange: (start: number | null, end: number | null) => `Giá tham khảo từ ${formatCurrency(start ?? undefined, language)} đến ${formatCurrency(end ?? undefined, language)} mỗi đêm`,
        roomCapacity: (count: number) => `Tối đa ${count} khách/phòng`,
        roomGroupCount: (count: number) => `Còn ${count} phòng cùng hạng`,
        selectedGroupCount: (count: number) => `Đã chọn ${count}`,
        selectedTypeCapacity: (count: number) => `Sức chứa đã chọn: ${count} khách`,
        quantityLabel: "Số lượng phòng",
        quantityHint: (count: number) => `Có thể chọn tối đa ${count} phòng cho hạng này.`,
        decreaseType: (roomType: string) => `Giảm số lượng ${roomType}`,
        increaseType: (roomType: string) => `Tăng số lượng ${roomType}`,
        perNight: "mỗi đêm / phòng",
        typeTotal: (amount: string) => `Tạm tính kỳ lưu trú: ${amount}`,
        selected: "Đã chọn",
        selectRoom: "Chọn hạng phòng",
        recommended: "Gợi ý tối ưu",
        applyRecommendation: "Áp dụng gợi ý tốt nhất",
        presetSummary: (capacity: number, total: string) => `Sức chứa ${capacity} khách · ${total}`,
        presetCoverageOk: "Đủ sức chứa cho yêu cầu hiện tại.",
        presetCoverageMiss: "Chưa đủ sức chứa, nhưng là tổ hợp mạnh nhất theo tiêu chí này.",
        noRooms: "Khách sạn hiện không còn phòng trống để đặt ngay.",
        smartEyebrow: "Gợi ý độc quyền",
        smartTitle: "Smart Stay Bundle",
        smartBody: "Hệ thống tự ghép phòng còn trống, dịch vụ mua thêm và phí hủy dự kiến để tạo gói lưu trú có giải thích rõ ràng.",
        smartPurposeLabel: "Mục đích chuyến đi",
        smartBudgetLabel: "Ngân sách tối đa",
        smartBudgetPlaceholder: "Ví dụ: 10000000",
        smartBudgetHelp: "Để trống nếu bạn muốn xem mọi gói phù hợp.",
        purposeFamily: "Gia đình",
        purposeCouple: "Cặp đôi",
        purposeBusiness: "Công tác",
        purposeFriends: "Nhóm bạn",
        bundleValueTitle: "Gói tiết kiệm",
        bundleBalancedTitle: "Gói cân bằng",
        bundlePremiumTitle: "Gói nghỉ dưỡng cao cấp",
        bundleValueBody: "Ưu tiên tổng tiền thấp nhất nhưng vẫn giữ đúng số phòng bạn cần.",
        bundleBalancedBody: "Cân bằng giữa giá, sức chứa và dịch vụ phù hợp mục đích chuyến đi.",
        bundlePremiumBody: "Ưu tiên phòng rộng và trải nghiệm trọn gói với nhiều dịch vụ hơn.",
        bundleRoomTotal: "Tiền phòng",
        bundleServiceTotal: "Dịch vụ",
        bundleCancellationFee: "Phí hủy dự kiến",
        bundleCapacity: "Sức chứa",
        bundleNoServices: "Không thêm dịch vụ để giữ chi phí thấp.",
        bundleBudgetFit: "Trong ngân sách",
        bundleBudgetOver: "Vượt ngân sách",
        bundleApply: "Áp dụng gói này",
        bundleApplied: "Đang áp dụng",
        bundleWhy: "Vì sao phù hợp",
        bundleServices: "Dịch vụ kèm theo",
        bundleReasonCancellation: "Tính trước phí hủy 20% để khách thấy rủi ro chi phí trước khi đặt.",
        bundleReasonValue: "Chọn tổ hợp phòng có tổng tiền thấp nhất từ phòng còn trống thật.",
        bundleReasonBalanced: "Tự thêm dịch vụ phù hợp mục đích chuyến đi nhưng vẫn kiểm soát tổng tiền.",
        bundleReasonPremium: "Chọn tổ hợp phòng rộng nhất và thêm dịch vụ cao cấp để tăng trải nghiệm.",
        bundlePurposeFamily: "Ưu tiên bữa sáng và đưa đón để giảm thao tác cho gia đình.",
        bundlePurposeCouple: "Ưu tiên spa và trải nghiệm nghỉ dưỡng cho cặp đôi.",
        bundlePurposeBusiness: "Ưu tiên đưa đón và bữa sáng nhanh cho lịch công tác.",
        bundlePurposeFriends: "Ưu tiên sức chứa và tiện ích dùng chung cho nhóm bạn.",
        selectionGuideEyebrow: "Đi tiếp như thế nào",
        selectionGuideTitle: "Chọn hạng phòng, hệ thống sẽ tự giữ phòng cụ thể.",
        selectionGuideBody: "Bạn chỉ cần chọn hạng phòng. Số lượng, sức chứa và tổng tạm tính sẽ tự cập nhật ở phần tóm tắt.",
        loginToContinue: "Đăng nhập để đặt ngay",
        summaryEyebrow: "Tóm tắt đặt phòng",
        selectedRooms: "Phòng đã chọn",
        selectedRoomList: "Hạng phòng trong lựa chọn hiện tại",
        noSelectedRooms: "Bạn chưa chọn hạng phòng nào.",
        timelineEyebrow: "Lịch trình thông minh",
        timelineTitle: "Lịch trình lưu trú cá nhân hóa",
        timelineBody: "Các mốc chính được sắp theo ngày dựa trên hạng phòng, dịch vụ và mục đích chuyến đi bạn đang chọn.",
        timelineWaiting: "Chọn hạng phòng hoặc áp dụng Smart Stay Bundle để tạo lịch trình.",
        timelineDay: (day: number) => `Ngày ${day}`,
        timelineArrivalTitle: "Nhận phòng và ổn định lưu trú",
        timelineArrivalBody: (hotelName: string, city: string) => `Nhận phòng tại ${hotelName}, ${formatCityLabel(city, language)}.`,
        timelineRoomsTitle: "Bố trí hạng phòng đã chọn",
        timelineRoomsBody: (summary: string) => `Lưu trú với ${summary}.`,
        timelineTransferTitle: "Đưa đón ngày đến",
        timelineTransferBody: (name: string, quantity: number) => `${name} x ${quantity} được đưa vào lịch trình ngày đến.`,
        timelineBreakfastTitle: "Bữa sáng trong kỳ lưu trú",
        timelineBreakfastBody: (name: string, quantity: number) => `${name} x ${quantity} được phân bổ cho kỳ lưu trú.`,
        timelineSpaTitle: "Thư giãn trong khu nghỉ",
        timelineSpaBody: (name: string, quantity: number) => `${name} x ${quantity} được gợi ý vào khung chiều tối.`,
        timelinePurposeTitle: "Nhịp lưu trú theo nhu cầu",
        timelinePurposeFamily: "Giữ buổi sáng nhẹ nhàng, có thời gian nghỉ giữa ngày và ưu tiên tiện ích cho gia đình.",
        timelinePurposeCouple: "Ưu tiên khoảng thời gian riêng tư, thư giãn và dùng dịch vụ nghỉ dưỡng.",
        timelinePurposeBusiness: "Ưu tiên lịch gọn, di chuyển nhanh và khoảng trống cho công việc.",
        timelinePurposeFriends: "Ưu tiên lịch linh hoạt, nhiều thời gian dùng tiện ích chung cho nhóm.",
        timelineNoServiceTitle: "Không có dịch vụ mua thêm",
        timelineNoServiceBody: "Lịch trình hiện tập trung vào nhận phòng, nghỉ ngơi và trả phòng.",
        timelineCheckoutTitle: "Trả phòng",
        timelineCheckoutBody: (date: string) => `Trả phòng vào ${date}.`,
        timelineCostTitle: "Chi phí minh bạch trước khi xác nhận",
        timelineCostBody: (total: string, cancellation: string) => `Tạm tính ${total}; phí hủy dự kiến theo chính sách hiện tại là ${cancellation}.`,
        addOnsEyebrow: "Dịch vụ mua thêm",
        addOnsTitle: "Chọn thêm tiện ích cho kỳ lưu trú",
        addOnsHint: "Các dịch vụ này do admin quản lý và được backend xác nhận giá khi tạo booking.",
        noAddOns: "Hiện chưa có dịch vụ mua thêm khả dụng.",
        addOnQuantity: "Số lượng",
        addOnTotal: "Tổng dịch vụ",
        selectedAddOnCount: (count: number) => `Đã chọn ${count}`,
        decreaseService: (name: string) => `Giảm số lượng ${name}`,
        increaseService: (name: string) => `Tăng số lượng ${name}`,
        capacity: "Sức chứa",
        serverTotal: "Tổng kỳ lưu trú tạm tính",
        recommendationEyebrow: "Tổ hợp gợi ý",
        recommendationFit: (capacity: number, total: string) => `Gợi ý hiện tại đáp ứng ${capacity} khách với tổng kỳ lưu trú ${total}.`,
        recommendationMiss: (capacity: number, total: string) => `Tổ hợp tốt nhất hiện còn chỉ đáp ứng ${capacity} khách với tổng kỳ lưu trú ${total}.`,
        selectionStatus: "Trạng thái lựa chọn",
        selectionEmpty: "Chưa có phòng nào được chọn.",
        selectionReady: "Lựa chọn hiện tại đã sẵn sàng để gửi sang backend.",
        needMoreCapacity: (count: number) => `Nếu giữ nhu cầu ${requestedGuests} khách, bạn còn thiếu sức chứa cho ${count} khách.`,
        limitedAvailability: (count: number) => `Hiện còn ${count} phòng trống cho kỳ lưu trú này.`,
        confirm: "Xác nhận đặt phòng",
        notesEyebrow: "Lưu ý khi đặt phòng",
        notes: [
          (rooms: number) => `Bạn chỉ chọn loại phòng và số lượng; hệ thống tự phân phòng cụ thể từ ${rooms} phòng còn trống.`,
          (_rooms: number) => "Giá cuối cùng được backend xác nhận từ rate của phòng, không lấy cứng từ client.",
          (_rooms: number) => "Nếu một phòng vừa được khách khác giữ trước, backend sẽ báo xung đột và bạn cần chọn lại."
        ]
      }
    : {
        loadError: "We cannot load the stay details right now.",
        loginRequired: "Log in to complete the booking.",
        chooseAtLeastOne: "Select at least one room type to book.",
        guestCapacityWarning: (capacity: number) => `Your current selection covers ${capacity} guest${capacity === 1 ? "" : "s"}, below the original request.`,
        loading: "Loading stay details...",
        notFound: "We could not find this hotel or resort.",
        back: "← Back",
        chooseDatesEyebrow: "Choose your stay dates",
        chooseDatesTitle: "Please select check-in and check-out dates",
        chooseDatesBody: "Choose your desired stay period to see available rooms and pricing.",
        chooseDatesCheckIn: "Check-in",
        chooseDatesCheckOut: "Check-out",
        chooseDatesSubmit: "Check availability",
        chooseDatesChange: "Change dates",
        noRoomsForDates: "No rooms are available for this period. Please try different dates.",
        noRoomsForDatesShort: "No rooms for this stay period",
        tripFit: "Trip Fit",
        tripTitle: "Your current request",
        bookingModeEyebrow: "Booking method",
        bookingModeTitle: "Choose how you want to book",
        bookingModeBody: "Use a smart recommended bundle or manually choose room types in the traditional flow. Both paths share the same summary and are confirmed by the backend when booking.",
        smartModeLabel: "Booking recommendation",
        smartModeHint: "Combines rooms, services, and cancellation estimate into explainable bundles.",
        manualModeLabel: "Normal booking",
        manualModeHint: "Manually choose each room type and quantity in the traditional booking flow.",
        destination: "Destination",
        stayDates: "Stay period",
        checkIn: "Check-in",
        checkOut: "Check-out",
        guests: "Guests",
        roomsRequested: "Original room suggestion",
        selectedCountTitle: "Selected rooms",
        selectedCountHint: "Choose quantities by room type. The system assigns concrete rooms when you confirm.",
        selectedCountValue: (count: number) => `${count} room${count === 1 ? "" : "s"}`,
        clearSelection: "Clear selection",
        availableNow: "Available now",
        availableRooms: "Available room types",
        availableTitle: "Choose the room type that fits",
        priceRange: (start: number | null, end: number | null) => `Reference rates from ${formatCurrency(start ?? undefined, language)} to ${formatCurrency(end ?? undefined, language)} per night`,
        roomCapacity: (count: number) => `Up to ${count} guest${count > 1 ? "s" : ""}/room`,
        roomGroupCount: (count: number) => `${count} room${count === 1 ? "" : "s"} left in this type`,
        selectedGroupCount: (count: number) => `${count} selected`,
        selectedTypeCapacity: (count: number) => `Selected capacity: ${count} guest${count === 1 ? "" : "s"}`,
        quantityLabel: "Room quantity",
        quantityHint: (count: number) => `You can select up to ${count} room${count === 1 ? "" : "s"} in this type.`,
        decreaseType: (roomType: string) => `Decrease ${roomType} quantity`,
        increaseType: (roomType: string) => `Increase ${roomType} quantity`,
        perNight: "per night / room",
        typeTotal: (amount: string) => `Estimated stay total: ${amount}`,
        selected: "Selected",
        selectRoom: "Select room type",
        recommended: "Best fit",
        applyRecommendation: "Apply best-fit suggestion",
        presetSummary: (capacity: number, total: string) => `Capacity ${capacity} guests · ${total}`,
        presetCoverageOk: "Covers the current request.",
        presetCoverageMiss: "Still below the guest target, but strongest for this strategy.",
        noRooms: "This hotel currently has no rooms available for immediate booking.",
        smartEyebrow: "Exclusive recommendation",
        smartTitle: "Smart Stay Bundle",
        smartBody: "The system combines live rooms, extra services, and the estimated cancellation fee into clear, explainable stay bundles.",
        smartPurposeLabel: "Trip purpose",
        smartBudgetLabel: "Maximum budget",
        smartBudgetPlaceholder: "Example: 10000000",
        smartBudgetHelp: "Leave blank to compare every suitable bundle.",
        purposeFamily: "Family",
        purposeCouple: "Couple",
        purposeBusiness: "Business",
        purposeFriends: "Friends",
        bundleValueTitle: "Value bundle",
        bundleBalancedTitle: "Balanced bundle",
        bundlePremiumTitle: "Premium retreat bundle",
        bundleValueBody: "Prioritizes the lowest total while keeping your requested room count.",
        bundleBalancedBody: "Balances price, capacity, and services that fit your trip purpose.",
        bundlePremiumBody: "Prioritizes spacious rooms and a fuller service experience.",
        bundleRoomTotal: "Room total",
        bundleServiceTotal: "Services",
        bundleCancellationFee: "Estimated cancellation fee",
        bundleCapacity: "Capacity",
        bundleNoServices: "No extra services are added to keep the cost low.",
        bundleBudgetFit: "Within budget",
        bundleBudgetOver: "Over budget",
        bundleApply: "Apply this bundle",
        bundleApplied: "Applied",
        bundleWhy: "Why it fits",
        bundleServices: "Included services",
        bundleReasonCancellation: "Shows the 20% cancellation fee estimate before checkout.",
        bundleReasonValue: "Chooses the lowest-price room combination from live availability.",
        bundleReasonBalanced: "Adds purpose-fit services while keeping the total controlled.",
        bundleReasonPremium: "Chooses the most spacious room combination and adds premium services.",
        bundlePurposeFamily: "Prioritizes breakfast and transfer support for easier family travel.",
        bundlePurposeCouple: "Prioritizes spa and resort-style extras for couples.",
        bundlePurposeBusiness: "Prioritizes transfer and quick breakfast for business schedules.",
        bundlePurposeFriends: "Prioritizes capacity and shared extras for a group trip.",
        selectionGuideEyebrow: "What to do next",
        selectionGuideTitle: "Choose room types; the system assigns the exact rooms.",
        selectionGuideBody: "Choose the room type and the summary will update quantity, capacity, and estimated total automatically.",
        loginToContinue: "Log in to book now",
        summaryEyebrow: "Reservation Summary",
        selectedRooms: "Selected rooms",
        selectedRoomList: "Room types in your current selection",
        noSelectedRooms: "You have not selected a room type yet.",
        timelineEyebrow: "Smart itinerary",
        timelineTitle: "Personalized Stay Timeline",
        timelineBody: "Key moments are arranged by stay day from the room types, services, and trip purpose you are choosing.",
        timelineWaiting: "Select a room type or apply a Smart Stay Bundle to generate the timeline.",
        timelineDay: (day: number) => `Day ${day}`,
        timelineArrivalTitle: "Check in and settle in",
        timelineArrivalBody: (hotelName: string, city: string) => `Check in at ${hotelName}, ${formatCityLabel(city, language)}.`,
        timelineRoomsTitle: "Selected room-type setup",
        timelineRoomsBody: (summary: string) => `Stay with ${summary}.`,
        timelineTransferTitle: "Arrival transfer",
        timelineTransferBody: (name: string, quantity: number) => `${name} x ${quantity} is added to arrival day.`,
        timelineBreakfastTitle: "Breakfast during the stay",
        timelineBreakfastBody: (name: string, quantity: number) => `${name} x ${quantity} is allocated across the stay.`,
        timelineSpaTitle: "Resort relaxation",
        timelineSpaBody: (name: string, quantity: number) => `${name} x ${quantity} is suggested for the late afternoon.`,
        timelinePurposeTitle: "Trip rhythm",
        timelinePurposeFamily: "Keeps mornings light, leaves midday rest time, and prioritizes family-friendly convenience.",
        timelinePurposeCouple: "Prioritizes private time, relaxation, and resort-style services.",
        timelinePurposeBusiness: "Prioritizes a compact schedule, fast transfers, and room for work.",
        timelinePurposeFriends: "Prioritizes a flexible rhythm and shared amenities for the group.",
        timelineNoServiceTitle: "No extra services selected",
        timelineNoServiceBody: "The timeline currently focuses on check-in, rest time, and checkout.",
        timelineCheckoutTitle: "Checkout",
        timelineCheckoutBody: (date: string) => `Checkout on ${date}.`,
        timelineCostTitle: "Transparent cost before confirmation",
        timelineCostBody: (total: string, cancellation: string) => `Estimated total is ${total}; the current policy cancellation estimate is ${cancellation}.`,
        addOnsEyebrow: "Extra services",
        addOnsTitle: "Add services to your stay",
        addOnsHint: "These services are managed by admin and repriced by the backend when the booking is created.",
        noAddOns: "No extra services are currently available.",
        addOnQuantity: "Quantity",
        addOnTotal: "Service total",
        selectedAddOnCount: (count: number) => `${count} selected`,
        decreaseService: (name: string) => `Decrease ${name}`,
        increaseService: (name: string) => `Increase ${name}`,
        capacity: "Capacity",
        serverTotal: "Estimated stay total",
        recommendationEyebrow: "Suggested bundle",
        recommendationFit: (capacity: number, total: string) => `The current suggestion covers ${capacity} guests with an estimated stay total of ${total}.`,
        recommendationMiss: (capacity: number, total: string) => `The strongest bundle still only covers ${capacity} guests with an estimated stay total of ${total}.`,
        selectionStatus: "Selection status",
        selectionEmpty: "No rooms selected yet.",
        selectionReady: "Your current selection is ready to send to the backend.",
        needMoreCapacity: (count: number) => `For the original ${requestedGuests}-guest request, you still need capacity for ${count} more guest${count === 1 ? "" : "s"}.`,
        limitedAvailability: (count: number) => `${count} rooms are available for this stay period.`,
        confirm: "Confirm booking",
        notesEyebrow: "Booking Notes",
        notes: [
          (rooms: number) => `You choose room type and quantity; the system assigns concrete rooms from ${rooms} available room${rooms > 1 ? "s" : ""}.`,
          (_rooms: number) => "The final price is confirmed by the backend from room rates instead of trusting the client payload.",
          (_rooms: number) => "If another guest reserves a room first, the backend will return a conflict and ask you to choose again."
        ]
      };

  const loadDetail = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        checkInDate: stayPeriod.checkInDate,
        checkOutDate: stayPeriod.checkOutDate
      });
      const response = await fetch(`/api/stays/${hotelId}?${params.toString()}`, { cache: "no-store" });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.message ?? copy.loadError);
      }

      setDetail(payload);
    } catch (detailError) {
      setDetail(null);
      setError(detailError instanceof Error ? detailError.message : copy.loadError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (datesConfirmed) {
      loadDetail();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hotelId, stayPeriod.checkInDate, stayPeriod.checkOutDate, datesConfirmed]);

  const handleConfirmDates = () => {
    setDatesConfirmed(true);
    setSelectedRoomIds([]);
    setSelectedServiceQuantities({});
  };

  const handleChangeDates = () => {
    setDatesConfirmed(false);
    setDetail(null);
    setError(null);
    setLoading(false);
    setSelectedRoomIds([]);
    setSelectedServiceQuantities({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const datepickerMinCheckIn = getMinimumCheckInDate();
  const datepickerMinCheckOut = getNextDateInputValue(editCheckIn);

  const noRoomsAvailable = datesConfirmed && !loading && detail !== null && detail.rooms.length === 0;

  useEffect(() => {
    const loadAddOnServices = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api"}/guest/add-on-services`, { cache: "no-store" });
        if (!response.ok) {
          setAddOnServices([]);
          return;
        }
        const payload = await response.json();
        setAddOnServices(Array.isArray(payload) ? payload : []);
      } catch {
        setAddOnServices([]);
      }
    };

    loadAddOnServices();
  }, []);

  useEffect(() => {
    const syncSession = () => setIsLoggedIn(Boolean(localStorage.getItem("customerToken")));
    syncSession();
    window.addEventListener("storage", syncSession);
    window.addEventListener("auth-changed", syncSession);
    return () => {
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("auth-changed", syncSession);
    };
  }, []);

  useEffect(() => {
    if (!detail) {
      return;
    }

    setSelectedRoomIds((current) => current.filter((roomId) => detail.rooms.some((room) => room.roomId === roomId)));
  }, [detail]);

  const applyRecommendation = () => {
    if (!detail) {
      return;
    }

    const requestedRoomCount = Math.min(initialRequestedRooms, detail.rooms.length);
    const suggestedRoomIds =
      recommendRoomSelection(detail.rooms, requestedRoomCount, requestedGuests)?.roomIds ??
      detail.rooms.slice(0, requestedRoomCount).map((room) => room.roomId);
    setSelectedRoomIds(suggestedRoomIds);
  };

  const stayNightCount = getStayNightCount(stayPeriod.checkInDate, stayPeriod.checkOutDate);
  const formatStayTotal = (amount: number | null | undefined) =>
    typeof amount === "number" ? formatCurrency(amount * stayNightCount, language) : formatCurrency(amount, language);
  const selectedRooms = detail?.rooms.filter((room) => selectedRoomIds.includes(room.roomId)) ?? [];
  const selectedCapacity = selectedRooms.reduce((sum, room) => sum + room.maxGuests, 0);
  const roomTotalPrice = selectedRooms.reduce((sum, room) => sum + room.rate, 0) * stayNightCount;
  const selectedAddOnServices: BookingReviewService[] = addOnServices
    .map((service) => {
      const quantity = selectedServiceQuantities[service.serviceId] ?? 0;
      return {
        serviceId: service.serviceId,
        name: service.name,
        price: service.price,
        quantity,
        totalPrice: service.price * quantity
      };
    })
    .filter((service) => (service.quantity ?? 0) > 0);
  const selectedAddOnTotal = selectedAddOnServices.reduce((sum, service) => sum + (service.totalPrice ?? 0), 0);
  const selectedServicePayload: BookingAddOnSelection[] = selectedAddOnServices.map((service) => ({
    serviceId: service.serviceId ?? 0,
    quantity: service.quantity ?? 1
  })).filter((service) => service.serviceId > 0);
  const totalPrice = roomTotalPrice + selectedAddOnTotal;
  const maxSelectableRooms = detail?.rooms.length ?? 0;
  const requestedRoomCount = detail ? Math.min(initialRequestedRooms, Math.max(detail.rooms.length, 1)) : initialRequestedRooms;
  const parsedBudget = useMemo(() => {
    const numeric = Number(budgetInput.replace(/[^\d]/g, ""));
    return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
  }, [budgetInput]);
  const smartBundles = useMemo<SmartBundle[]>(() => {
    if (!detail || detail.rooms.length === 0) {
      return [];
    }

    return [
      { kind: "value" as const, selection: selectLowestTotalPriceRooms(detail.rooms, requestedRoomCount, requestedGuests) },
      { kind: "balanced" as const, selection: recommendRoomSelection(detail.rooms, requestedRoomCount, requestedGuests) },
      { kind: "premium" as const, selection: selectMostSpaciousRooms(detail.rooms, requestedRoomCount, requestedGuests) }
    ].flatMap(({ kind, selection }) => {
      if (!selection) {
        return [];
      }

      const serviceQuantities = buildSmartServiceQuantities(kind, tripPurpose, addOnServices, requestedGuests, stayNightCount);
      const roomTotal = selection.totalPrice * stayNightCount;
      const serviceTotal = calculateServiceTotal(addOnServices, serviceQuantities);
      const total = roomTotal + serviceTotal;

      return [{
        kind,
        roomIds: selection.roomIds,
        serviceQuantities,
        roomTotal,
        serviceTotal,
        totalPrice: total,
        cancellationFeeEstimate: total * CANCELLATION_FEE_ESTIMATE_RATE,
        totalCapacity: selection.totalCapacity
      }];
    });
  }, [addOnServices, detail, requestedGuests, requestedRoomCount, stayNightCount, tripPurpose]);
  const hasSelectedRooms = selectedRooms.length > 0;
  const meetsGuestCapacity = selectedCapacity >= requestedGuests;
  const recommendation = detail ? recommendRoomSelection(detail.rooms, requestedRoomCount, requestedGuests) : null;
  const recommendedRoomIds = recommendation?.roomIds ?? [];
  const recommendedRoomIdSet = new Set(recommendedRoomIds);
  const roomGroups = useMemo(
    () => buildRoomSelectionGroups(detail?.rooms ?? [], selectedRoomIds),
    [detail?.rooms, selectedRoomIds]
  );
  const selectedRoomGroups = useMemo(
    () => roomGroups.filter((group) => group.selectedIds.length > 0),
    [roomGroups]
  );
  const timelineGroups = useMemo<TimelineGroup[]>(() => {
    if (!detail || selectedRoomGroups.length === 0) {
      return [];
    }

    const roomSummary = selectedRoomGroups
      .map((group) => `${group.roomType} x ${group.selectedIds.length}`)
      .join(", ");
    const transferService = findReviewService(selectedAddOnServices, ["transfer", "airport", "san bay", "dua don"]);
    const breakfastService = findReviewService(selectedAddOnServices, ["breakfast", "bua sang", "buffet"]);
    const spaService = findReviewService(selectedAddOnServices, ["spa"]);
    const serviceIdsInTimeline = new Set(
      [transferService?.serviceId, breakfastService?.serviceId, spaService?.serviceId]
        .filter((serviceId): serviceId is number => typeof serviceId === "number")
    );
    const extraService = selectedAddOnServices.find(
      (service) => typeof service.serviceId !== "number" || !serviceIdsInTimeline.has(service.serviceId)
    );
    const purposeBody = (() => {
      if (tripPurpose === "family") {
        return copy.timelinePurposeFamily;
      }
      if (tripPurpose === "couple") {
        return copy.timelinePurposeCouple;
      }
      if (tripPurpose === "business") {
        return copy.timelinePurposeBusiness;
      }
      return copy.timelinePurposeFriends;
    })();

    const arrivalItems: TimelineItem[] = [
      {
        key: "arrival-checkin",
        time: "14:00",
        title: copy.timelineArrivalTitle,
        body: copy.timelineArrivalBody(detail.name, detail.city),
        tone: "arrival"
      },
      {
        key: "arrival-rooms",
        time: "15:00",
        title: copy.timelineRoomsTitle,
        body: copy.timelineRoomsBody(roomSummary),
        tone: "room"
      }
    ];

    if (transferService) {
      arrivalItems.push({
        key: "arrival-transfer",
        time: "16:00",
        title: copy.timelineTransferTitle,
        body: copy.timelineTransferBody(transferService.name, transferService.quantity ?? 1),
        tone: "service"
      });
    }

    if (stayNightCount === 1 && spaService) {
      arrivalItems.push({
        key: "arrival-spa",
        time: "17:30",
        title: copy.timelineSpaTitle,
        body: copy.timelineSpaBody(spaService.name, spaService.quantity ?? 1),
        tone: "service"
      });
    }

    const groups: TimelineGroup[] = [
      {
        key: "arrival",
        label: copy.timelineDay(1),
        items: arrivalItems
      }
    ];

    if (stayNightCount > 1) {
      const stayItems: TimelineItem[] = [];
      if (breakfastService) {
        stayItems.push({
          key: "stay-breakfast",
          time: "07:30",
          title: copy.timelineBreakfastTitle,
          body: copy.timelineBreakfastBody(breakfastService.name, breakfastService.quantity ?? 1),
          tone: "service"
        });
      }

      stayItems.push({
        key: "stay-purpose",
        time: "10:00",
        title: copy.timelinePurposeTitle,
        body: purposeBody,
        tone: "arrival"
      });

      if (spaService) {
        stayItems.push({
          key: "stay-spa",
          time: "17:30",
          title: copy.timelineSpaTitle,
          body: copy.timelineSpaBody(spaService.name, spaService.quantity ?? 1),
          tone: "service"
        });
      } else if (extraService) {
        stayItems.push({
          key: `stay-service-${extraService.serviceId ?? extraService.name}`,
          time: "16:00",
          title: extraService.name,
          body: copy.timelineBreakfastBody(extraService.name, extraService.quantity ?? 1),
          tone: "service"
        });
      }

      groups.push({
        key: "stay",
        label: copy.timelineDay(2),
        items: stayItems
      });
    } else {
      arrivalItems.push({
        key: "arrival-purpose",
        time: "18:30",
        title: copy.timelinePurposeTitle,
        body: purposeBody,
        tone: "arrival"
      });
    }

    const checkoutItems: TimelineItem[] = [];
    if (breakfastService && stayNightCount === 1) {
      checkoutItems.push({
        key: "checkout-breakfast",
        time: "07:30",
        title: copy.timelineBreakfastTitle,
        body: copy.timelineBreakfastBody(breakfastService.name, breakfastService.quantity ?? 1),
        tone: "service"
      });
    }

    if (selectedAddOnServices.length === 0) {
      checkoutItems.push({
        key: "checkout-no-service",
        time: "09:30",
        title: copy.timelineNoServiceTitle,
        body: copy.timelineNoServiceBody,
        tone: "room"
      });
    }

    checkoutItems.push(
      {
        key: "checkout",
        time: "11:00",
        title: copy.timelineCheckoutTitle,
        body: copy.timelineCheckoutBody(stayPeriod.checkOutDate),
        tone: "checkout"
      },
      {
        key: "checkout-cost",
        time: language === "vi" ? "Trước xác nhận" : "Before confirm",
        title: copy.timelineCostTitle,
        body: copy.timelineCostBody(
          formatCurrency(totalPrice, language),
          formatCurrency(totalPrice * CANCELLATION_FEE_ESTIMATE_RATE, language)
        ),
        tone: "cost"
      }
    );

    groups.push({
      key: "checkout",
      label: copy.timelineDay(stayNightCount + 1),
      items: checkoutItems
    });

    return groups;
  }, [copy, detail, language, selectedAddOnServices, selectedRoomGroups, stayNightCount, stayPeriod.checkOutDate, totalPrice, tripPurpose]);
  const remainingGuests = Math.max(requestedGuests - selectedCapacity, 0);
  const statusMessages = [
    detail ? copy.limitedAvailability(detail.availableRoomCount) : null,
    !hasSelectedRooms ? copy.selectionEmpty : null,
    hasSelectedRooms && remainingGuests > 0 ? copy.needMoreCapacity(remainingGuests) : null,
    !isLoggedIn ? copy.loginRequired : null,
    isLoggedIn && hasSelectedRooms && remainingGuests === 0 ? copy.selectionReady : null
  ].filter((message): message is string => Boolean(message));
  const recommendationMessage = recommendation
    ? recommendation.meetsGuestCapacity
      ? copy.recommendationFit(recommendation.totalCapacity, formatStayTotal(recommendation.totalPrice))
      : copy.recommendationMiss(recommendation.totalCapacity, formatStayTotal(recommendation.totalPrice))
    : null;
  const selectionReadyState = isLoggedIn && hasSelectedRooms && meetsGuestCapacity;
  const loginRedirectHref = (() => {
    const query = searchParams.toString();
    const returnPath = query ? `/stays/${hotelId}?${query}` : `/stays/${hotelId}`;
    return `/login?redirect=${encodeURIComponent(returnPath)}`;
  })();

  const disabledReason = !hasSelectedRooms
      ? copy.chooseAtLeastOne
      : null;

  const setRoomTypeQuantity = (group: RoomSelectionGroup, nextQuantity: number) => {
    const boundedQuantity = Math.max(0, Math.min(nextQuantity, group.rooms.length));
    const groupRoomIds = new Set(group.rooms.map((room) => room.roomId));

    setSelectedRoomIds((current) => {
      const currentGroupIds = current.filter((roomId) => groupRoomIds.has(roomId));
      let nextGroupIds = currentGroupIds.slice(0, boundedQuantity);

      if (nextGroupIds.length < boundedQuantity) {
        const nextGroupIdSet = new Set(nextGroupIds);
        const additionalIds = group.rooms
          .map((room) => room.roomId)
          .filter((roomId) => !nextGroupIdSet.has(roomId))
          .slice(0, boundedQuantity - nextGroupIds.length);
        nextGroupIds = [...nextGroupIds, ...additionalIds];
      }

      return [
        ...current.filter((roomId) => !groupRoomIds.has(roomId)),
        ...nextGroupIds
      ];
    });
  };

  const setServiceQuantity = (serviceId: number, nextQuantity: number) => {
    const boundedQuantity = Math.max(0, Math.min(nextQuantity, 20));
    setSelectedServiceQuantities((current) => {
      if (boundedQuantity === 0) {
        const { [serviceId]: _removed, ...rest } = current;
        return rest;
      }
      return { ...current, [serviceId]: boundedQuantity };
    });
  };

  const purposeOptions: Array<{ value: TripPurpose; label: string }> = [
    { value: "family", label: copy.purposeFamily },
    { value: "couple", label: copy.purposeCouple },
    { value: "business", label: copy.purposeBusiness },
    { value: "friends", label: copy.purposeFriends }
  ];

  const bookingModeOptions: Array<{ value: BookingMode; label: string; hint: string }> = [
    { value: "smart", label: copy.smartModeLabel, hint: copy.smartModeHint },
    { value: "manual", label: copy.manualModeLabel, hint: copy.manualModeHint }
  ];

  const getBundleTitle = (kind: SmartBundleKind) => {
    if (kind === "value") {
      return copy.bundleValueTitle;
    }
    if (kind === "balanced") {
      return copy.bundleBalancedTitle;
    }
    return copy.bundlePremiumTitle;
  };

  const getBundleBody = (kind: SmartBundleKind) => {
    if (kind === "value") {
      return copy.bundleValueBody;
    }
    if (kind === "balanced") {
      return copy.bundleBalancedBody;
    }
    return copy.bundlePremiumBody;
  };

  const getBundleReason = (kind: SmartBundleKind) => {
    if (kind === "value") {
      return copy.bundleReasonValue;
    }
    if (kind === "balanced") {
      return copy.bundleReasonBalanced;
    }
    return copy.bundleReasonPremium;
  };

  const getPurposeReason = () => {
    if (tripPurpose === "family") {
      return copy.bundlePurposeFamily;
    }
    if (tripPurpose === "couple") {
      return copy.bundlePurposeCouple;
    }
    if (tripPurpose === "business") {
      return copy.bundlePurposeBusiness;
    }
    return copy.bundlePurposeFriends;
  };

  const getBundleServiceLabels = (bundle: SmartBundle) =>
    addOnServices
      .filter((service) => (bundle.serviceQuantities[service.serviceId] ?? 0) > 0)
      .map((service) => `${service.name} x ${bundle.serviceQuantities[service.serviceId]}`);

  const isSmartBundleApplied = (bundle: SmartBundle) =>
    sameNumberSet(bundle.roomIds, selectedRoomIds) && sameServiceQuantities(bundle.serviceQuantities, selectedServiceQuantities);

  const applySmartBundle = (bundle: SmartBundle) => {
    setSelectedRoomIds(bundle.roomIds);
    setSelectedServiceQuantities(bundle.serviceQuantities);
  };

  const getBundleToneClasses = (kind: SmartBundleKind) => {
    if (kind === "value") {
      return {
        article: "border-emerald-200 bg-gradient-to-br from-white via-emerald-50/60 to-white shadow-[0_18px_48px_rgba(16,185,129,0.16)]",
        accent: "from-emerald-500 via-teal-500 to-sky-500",
        title: "text-emerald-950",
        totalPanel: "border-emerald-300 bg-emerald-950 text-white shadow-[0_18px_36px_rgba(6,78,59,0.22)]",
        totalLabel: "text-emerald-100",
        totalValue: "text-white",
        button: "bg-emerald-700 text-white shadow-[0_12px_28px_rgba(4,120,87,0.24)] hover:bg-emerald-800"
      };
    }

    if (kind === "balanced") {
      return {
        article: "border-sky-200 bg-gradient-to-br from-white via-sky-50/70 to-amber-50/70 shadow-[0_18px_48px_rgba(14,165,233,0.16)]",
        accent: "from-sky-500 via-cyan-500 to-amber-400",
        title: "text-sky-950",
        totalPanel: "border-sky-300 bg-sky-950 text-white shadow-[0_18px_36px_rgba(12,74,110,0.22)]",
        totalLabel: "text-sky-100",
        totalValue: "text-white",
        button: "bg-sky-700 text-white shadow-[0_12px_28px_rgba(2,132,199,0.24)] hover:bg-sky-800"
      };
    }

    return {
      article: "border-violet-200 bg-gradient-to-br from-white via-violet-50/70 to-amber-50/70 shadow-[0_18px_48px_rgba(124,58,237,0.16)]",
      accent: "from-violet-600 via-fuchsia-500 to-amber-400",
      title: "text-violet-950",
      totalPanel: "border-violet-300 bg-violet-950 text-white shadow-[0_18px_36px_rgba(76,29,149,0.24)]",
      totalLabel: "text-violet-100",
      totalValue: "text-white",
      button: "bg-violet-700 text-white shadow-[0_12px_28px_rgba(109,40,217,0.24)] hover:bg-violet-800"
    };
  };

  const getTimelineDotClass = (tone: TimelineTone) => {
    if (tone === "arrival") {
      return "bg-sky-600 text-white";
    }
    if (tone === "room") {
      return "bg-indigo-600 text-white";
    }
    if (tone === "service") {
      return "bg-rose-600 text-white";
    }
    if (tone === "checkout") {
      return "bg-emerald-600 text-white";
    }
    return "bg-amber-500 text-slate-950";
  };

  const getTimelineTimeClass = (tone: TimelineTone) => {
    if (tone === "arrival") {
      return "bg-sky-50 text-sky-800";
    }
    if (tone === "room") {
      return "bg-indigo-50 text-indigo-800";
    }
    if (tone === "service") {
      return "bg-rose-50 text-rose-800";
    }
    if (tone === "checkout") {
      return "bg-emerald-50 text-emerald-800";
    }
    return "bg-amber-50 text-amber-900";
  };

  if (loading && !detail) {
    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#ffffff,_#dceee8)]">
        <TopBar />
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-10">
          <div className="rounded-[2rem] bg-white/80 p-6 text-slate-600 shadow-[0_20px_70px_rgba(15,23,42,0.08)] sm:p-10">
            {copy.loading}
          </div>
        </div>
      </main>
    );
  }

  if (!detail && error) {
    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#ffffff,_#dceee8)]">
        <TopBar />
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-10">
          <div className="rounded-[2rem] border border-rose-200 bg-white p-6 text-rose-700 shadow-[0_20px_70px_rgba(15,23,42,0.08)] sm:p-10">
            {error ?? copy.notFound}
          </div>
        </div>
      </main>
    );
  }

  /* ---------- Date picker gate (no dates from URL, no data yet) ---------- */
  if (!datesConfirmed && !detail) {
    return (
      <main className="min-h-screen bg-[linear-gradient(180deg,#f5fbfa_0%,#e4efeb_100%)] text-slate-900">
        <TopBar />
        <section className="relative isolate overflow-hidden bg-[linear-gradient(135deg,#0f172a,#1e3a5f,#0f766e)]">
          <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-white/5" />
          <div className="absolute -bottom-32 -left-32 h-72 w-72 rounded-full bg-white/5" />
          <div className="relative mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
            <Link href="/search" className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-white/90 backdrop-blur transition hover:bg-white/15">
              {copy.back}
            </Link>
            <p className="mt-8 text-sm uppercase tracking-[0.35em] text-[#fde68a]">{copy.chooseDatesEyebrow}</p>
            <h1 className="mt-3 text-4xl font-semibold text-white lg:text-5xl">{copy.chooseDatesTitle}</h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-white/75">{copy.chooseDatesBody}</p>
          </div>
        </section>

        <section className="relative z-10 mx-auto -mt-8 max-w-2xl px-6 lg:px-10">
          <div className="rounded-[2rem] border border-white/70 bg-white/95 p-6 text-slate-900 shadow-[0_30px_90px_rgba(15,23,42,0.16)] backdrop-blur-xl sm:p-8">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{copy.chooseDatesCheckIn}</span>
                <input
                  type="date"
                  min={datepickerMinCheckIn}
                  value={editCheckIn}
                  onChange={(e) => setEditCheckIn(e.target.value)}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                />
              </label>
              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{copy.chooseDatesCheckOut}</span>
                <input
                  type="date"
                  min={datepickerMinCheckOut}
                  value={editCheckOut}
                  onChange={(e) => setEditCheckOut(e.target.value)}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={handleConfirmDates}
              className="mt-6 w-full rounded-2xl bg-[#0f172a] px-6 py-4 text-base font-semibold text-white transition hover:bg-[#0f766e] active:scale-[0.98]"
            >
              {copy.chooseDatesSubmit}
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (!detail) {
    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#ffffff,_#dceee8)]">
        <TopBar />
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-10">
          <div className="rounded-[2rem] bg-white/80 p-6 text-slate-600 shadow-[0_20px_70px_rgba(15,23,42,0.08)] sm:p-10">
            {copy.loading}
          </div>
        </div>
      </main>
    );
  }

  const heroImage = getPrimaryImage(detail.images, detail.city);

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f5fbfa_0%,#e4efeb_100%)] text-slate-900">
      <TopBar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImage} alt={detail.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(110deg,rgba(15,23,42,0.88),rgba(15,118,110,0.72),rgba(15,23,42,0.38))]" />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:px-10 lg:py-20">
          <div className="text-white">
            <Link href="/search" className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-white/90 backdrop-blur">
              {copy.back}
            </Link>
            <p className="mt-8 text-xs uppercase tracking-[0.28em] text-[#fde68a] sm:text-sm sm:tracking-[0.35em]">{formatCityLabel(detail.city, language)}</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">{detail.name}</h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/78 sm:text-lg sm:leading-8">{formatStayDescription(detail.description, language)}</p>

            <div className="mt-8 flex flex-wrap gap-2">
              {(detail.tags ?? []).map((tag) => (
                <span key={`tag-${tag}`} className="rounded-full border border-[#99f6e4]/40 bg-[#0f766e]/50 px-3 py-2 text-xs font-semibold text-white backdrop-blur">
                  {formatHotelTag(tag, language)}
                </span>
              ))}
              {(detail.amenities ?? []).map((amenity) => (
                <span key={amenity} className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white/85 backdrop-blur">
                  {formatAmenity(amenity, language)}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/15 bg-white/12 p-5 text-white shadow-[0_30px_120px_rgba(15,23,42,0.28)] backdrop-blur-xl sm:p-6">
            <p className="text-xs uppercase tracking-[0.28em] text-[#fde68a] sm:text-sm sm:tracking-[0.35em]">{copy.tripFit}</p>
            <h2 className="mt-3 text-xl font-semibold sm:text-2xl">{copy.tripTitle}</h2>
            <div className="mt-6 grid gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/10 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.25em] text-white/58">{copy.destination}</div>
                <div className="mt-2 text-lg font-semibold">{formatCityLabel(requestedCity || detail.city, language)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/10 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.25em] text-white/58">{copy.stayDates}</div>
                <div className="mt-2 break-words text-lg font-semibold">{stayPeriod.checkInDate} - {stayPeriod.checkOutDate}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/10 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.25em] text-white/58">{copy.guests}</div>
                <div className="mt-2 text-lg font-semibold">{requestedGuests}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/10 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.25em] text-white/58">{copy.availableNow}</div>
                <div className="mt-2 text-lg font-semibold">
                  {detail.availableRoomCount} {language === "vi" ? "phòng" : detail.availableRoomCount > 1 ? "rooms" : "room"}
                </div>
              </div>
              <button
                type="button"
                onClick={handleChangeDates}
                className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                {copy.chooseDatesChange}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* No rooms notification */}
      {noRoomsAvailable && (
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-10">
          <div className="rounded-[2rem] border border-l-4 border-amber-200 border-l-amber-500 bg-amber-50 px-6 py-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-800">{copy.noRoomsForDatesShort}</p>
                <p className="mt-2 text-sm leading-7 text-slate-700">{copy.noRoomsForDates}</p>
              </div>
              <button
                type="button"
                onClick={handleChangeDates}
                className="shrink-0 rounded-full bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700"
              >
                {copy.chooseDatesChange}
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 sm:py-12 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] lg:px-10">
        <div className="rounded-[2rem] border border-sky-100 bg-gradient-to-br from-white via-sky-50/45 to-white p-5 shadow-[0_28px_80px_rgba(15,23,42,0.12)] sm:p-8">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <p className="inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.28em] text-[#0f766e] ring-1 ring-teal-100 sm:text-sm sm:tracking-[0.35em]">{copy.bookingModeEyebrow}</p>
              <h2 className="mt-4 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">{copy.bookingModeTitle}</h2>
              <p className="mt-4 max-w-2xl text-base font-medium leading-8 text-slate-700">{copy.bookingModeBody}</p>
            </div>
            <div className="flex flex-col gap-3 xl:items-end">
              <div className="rounded-[1.35rem] border border-amber-200 bg-amber-50 px-5 py-4 text-base font-bold leading-7 text-amber-950 shadow-[0_14px_34px_rgba(217,119,6,0.12)] xl:max-w-xs">
                {copy.priceRange(detail.startingRate, detail.endingRate)}
              </div>
            </div>
          </div>

          <div className="mt-7 grid gap-3 rounded-[1.75rem] border border-slate-200 bg-white/80 p-2 shadow-inner sm:grid-cols-2">
            {bookingModeOptions.map((option) => {
              const active = bookingMode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setBookingMode(option.value)}
                  aria-pressed={active}
                  className={`rounded-[1.35rem] border px-5 py-5 text-left transition ${
                    active
                      ? option.value === "smart"
                        ? "border-sky-300 bg-white text-slate-950 shadow-[0_18px_42px_rgba(14,165,233,0.18)] ring-2 ring-sky-100"
                        : "border-indigo-300 bg-white text-slate-950 shadow-[0_18px_42px_rgba(99,102,241,0.18)] ring-2 ring-indigo-100"
                      : "border-transparent bg-transparent text-slate-600 hover:bg-white/72"
                  }`}
                >
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                    option.value === "smart"
                      ? active ? "bg-sky-100 text-sky-800" : "bg-slate-200 text-slate-600"
                      : active ? "bg-indigo-100 text-indigo-800" : "bg-slate-200 text-slate-600"
                  }`}>
                    {option.label}
                  </span>
                  <span className={`mt-4 block text-base leading-7 ${active ? "font-semibold text-slate-950" : "font-medium text-slate-600"}`}>{option.hint}</span>
                </button>
              );
            })}
          </div>

          {bookingMode === "smart" && smartBundles.length > 0 && (
            <section className="mt-7 overflow-hidden rounded-[1.75rem] border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-amber-50 shadow-[0_18px_52px_rgba(14,165,233,0.16)]">
              <div className="border-b border-sky-100 bg-white/72 px-5 py-5">
              <div className="flex flex-col gap-5">
                <div className="max-w-2xl">
                  <p className="inline-flex rounded-full bg-sky-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.24em] text-sky-800">{copy.smartEyebrow}</p>
                  <h3 className="mt-3 text-3xl font-bold leading-tight text-slate-950">{copy.smartTitle}</h3>
                  <p className="mt-4 text-base font-medium leading-8 text-slate-700">{copy.smartBody}</p>
                </div>
                <div className="grid gap-4 lg:grid-cols-[minmax(220px,280px)_minmax(0,1fr)]">
                  <label className="grid gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{copy.smartBudgetLabel}</span>
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={budgetInput}
                      onChange={(event) => setBudgetInput(event.target.value)}
                      placeholder={copy.smartBudgetPlaceholder}
                      className="h-[3.25rem] rounded-2xl border border-sky-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                    />
                    <span className="text-xs leading-5 text-slate-500">{copy.smartBudgetHelp}</span>
                  </label>
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{copy.smartPurposeLabel}</span>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {purposeOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setTripPurpose(option.value)}
                          className={`rounded-2xl border px-3 py-3 text-sm font-semibold transition ${
                            tripPurpose === option.value
                              ? "border-sky-700 bg-sky-700 text-white shadow-[0_12px_28px_rgba(2,132,199,0.24)]"
                              : "border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50"
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              </div>

              <div className="grid gap-4 px-5 py-5">
                {smartBundles.map((bundle) => {
                  const services = getBundleServiceLabels(bundle);
                  const applied = isSmartBundleApplied(bundle);
                  const overBudget = parsedBudget !== null && bundle.totalPrice > parsedBudget;
                  const tone = getBundleToneClasses(bundle.kind);

                  return (
                    <article key={bundle.kind} className={`relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border p-5 ${tone.article}`}>
                      <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${tone.accent}`} />
                      <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <h4 className={`text-2xl font-bold leading-tight sm:text-3xl ${tone.title}`}>{getBundleTitle(bundle.kind)}</h4>
                          <p className="mt-3 max-w-3xl text-base leading-7 text-slate-700">{getBundleBody(bundle.kind)}</p>
                        </div>
                        <div className={`shrink-0 rounded-[1.25rem] border px-4 py-3 text-left sm:min-w-[220px] sm:text-right ${tone.totalPanel}`}>
                          <div className={`text-[11px] font-bold uppercase tracking-[0.2em] ${tone.totalLabel}`}>{copy.serverTotal}</div>
                          <div className={`mt-1 text-2xl font-bold leading-tight ${tone.totalValue}`}>{formatCurrency(bundle.totalPrice, language)}</div>
                        </div>
                      </div>

                      {parsedBudget !== null && (
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                            overBudget ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
                          }`}>
                            {overBudget ? copy.bundleBudgetOver : copy.bundleBudgetFit}
                          </span>
                        </div>
                      )}

                      <div className="mt-5 grid gap-3 md:grid-cols-2">
                        <div className="rounded-[1.15rem] border border-slate-200 bg-white/90 px-4 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
                          <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">{copy.bundleRoomTotal}</span>
                          <span className="mt-1 block text-xl font-bold leading-tight text-slate-950">{formatCurrency(bundle.roomTotal, language)}</span>
                        </div>
                        <div className="rounded-[1.15rem] border border-rose-200 bg-rose-50 px-4 py-3 shadow-[0_10px_24px_rgba(225,29,72,0.06)]">
                          <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-rose-700">{copy.bundleServiceTotal}</span>
                          <span className="mt-1 block text-xl font-bold leading-tight text-rose-950">{formatCurrency(bundle.serviceTotal, language)}</span>
                        </div>
                        <div className="rounded-[1.15rem] border border-amber-200 bg-amber-50 px-4 py-3 shadow-[0_10px_24px_rgba(217,119,6,0.07)]">
                          <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-amber-800">{copy.bundleCancellationFee}</span>
                          <span className="mt-1 block text-xl font-bold leading-tight text-amber-950">{formatCurrency(bundle.cancellationFeeEstimate, language)}</span>
                        </div>
                        <div className="rounded-[1.15rem] border border-sky-200 bg-sky-50 px-4 py-3 shadow-[0_10px_24px_rgba(14,165,233,0.07)]">
                          <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-sky-800">{copy.bundleCapacity}</span>
                          <span className="mt-1 block text-xl font-bold leading-tight text-sky-950">
                            {bundle.totalCapacity}/{requestedGuests} {language === "vi" ? "khách" : requestedGuests === 1 ? "guest" : "guests"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(260px,0.9fr)]">
                        <div className="rounded-[1.25rem] border border-amber-200 bg-white/92 px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
                          <div className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-amber-900">{copy.bundleWhy}</div>
                          <div className="mt-4 grid gap-3 text-sm leading-6 text-slate-700">
                            {[getBundleReason(bundle.kind), getPurposeReason(), copy.bundleReasonCancellation].map((reason, index) => (
                              <p key={`${bundle.kind}-reason-${index}`} className="border-l-2 border-amber-300 pl-3">{reason}</p>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-[1.25rem] border border-rose-200 bg-white/92 px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.06)]">
                          <div className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-rose-800">{copy.bundleServices}</div>
                          {services.length > 0 ? (
                            <div className="mt-4 flex flex-wrap gap-2">
                              {services.map((service) => (
                                <span key={`${bundle.kind}-${service}`} className="rounded-full bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-[0_8px_18px_rgba(225,29,72,0.18)]">
                                  {service}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-4 text-sm font-medium leading-6 text-slate-600">{copy.bundleNoServices}</p>
                          )}
                        </div>
                      </div>

                      <div className="mt-auto pt-5">
                        <button
                          type="button"
                          onClick={() => applySmartBundle(bundle)}
                          className={`mt-3 w-full rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                            applied
                              ? "border border-emerald-300 bg-emerald-50 text-emerald-700"
                              : tone.button
                          }`}
                        >
                          {applied ? copy.bundleApplied : copy.bundleApply}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {bookingMode === "manual" && (
            <>
              <div className="mt-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-indigo-700 sm:text-sm sm:tracking-[0.35em]">{copy.availableRooms}</p>
                  <h3 className="mt-2 text-2xl font-semibold text-slate-950">{copy.availableTitle}</h3>
                </div>
                {recommendedRoomIds.length > 0 && (
                  <button
                    type="button"
                    onClick={applyRecommendation}
                    className="rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 transition hover:border-amber-500 hover:bg-amber-100"
                  >
                    {copy.applyRecommendation}
                  </button>
                )}
              </div>

              <div className="mt-6 rounded-[1.75rem] border border-indigo-200 bg-gradient-to-br from-indigo-50 via-violet-50 to-white px-5 py-5 shadow-[0_16px_40px_rgba(99,102,241,0.12)]">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-indigo-800">{copy.selectedCountTitle}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">{copy.selectedCountHint}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(99,102,241,0.25)]">
                      {copy.selectedCountValue(selectedRooms.length)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedRoomIds([])}
                      disabled={selectedRoomIds.length === 0}
                      className="rounded-full border border-indigo-300 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:border-indigo-600 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {copy.clearSelection}
                    </button>
                  </div>
                </div>
              </div>

              <div className={`mt-6 rounded-[1.75rem] border border-l-4 px-5 py-5 shadow-[0_14px_38px_rgba(15,23,42,0.06)] ${
                selectionReadyState
                  ? "border-emerald-300 border-l-emerald-600 bg-emerald-50"
                  : "border-amber-300 border-l-amber-500 bg-amber-50"
              }`}>
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div className="flex-1">
                    <p className={`text-xs font-semibold uppercase tracking-[0.28em] ${
                      selectionReadyState ? "text-emerald-700" : "text-amber-700"
                    }`}>
                      {copy.selectionGuideEyebrow}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-950 sm:text-xl">{copy.selectionGuideTitle}</h3>
                    <p className="mt-3 text-sm leading-6 text-slate-700">{copy.selectionGuideBody}</p>
                    <div className="mt-4 grid gap-2 text-sm leading-6">
                      {statusMessages.map((message) => (
                        <div key={message} className="rounded-2xl border border-white bg-white px-4 py-3 text-slate-800 shadow-[0_8px_20px_rgba(15,23,42,0.04)]">
                          {message}
                        </div>
                      ))}
                    </div>
                  </div>

                  {!isLoggedIn && (
                    <Link
                      href={loginRedirectHref}
                      className="inline-flex rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f766e]"
                    >
                      {copy.loginToContinue}
                    </Link>
                  )}
                </div>
              </div>

              <div className="mt-8 grid gap-4">
                {roomGroups.map((group) => {
                  const selectedCount = group.selectedIds.length;
                  const active = selectedCount > 0;
                  const groupIsRecommended = group.rooms.some((room) => recommendedRoomIdSet.has(room.roomId));
                  return (
                    <article
                      key={group.key}
                      className={`rounded-[1.75rem] border border-l-4 p-5 text-left transition ${
                        active
                          ? "border-indigo-400 border-l-indigo-600 bg-indigo-50/70 shadow-[0_18px_50px_rgba(99,102,241,0.18)] ring-2 ring-indigo-200"
                          : "border-slate-200 border-l-slate-300 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:border-l-indigo-400 hover:shadow-[0_14px_38px_rgba(15,23,42,0.08)]"
                      }`}
                    >
                      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="text-xl font-semibold text-slate-950">{group.roomType}</h3>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                              {copy.roomGroupCount(group.rooms.length)}
                            </span>
                            {groupIsRecommended && (
                              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                                {copy.recommended}
                              </span>
                            )}
                            {active && (
                              <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
                                {copy.selectedGroupCount(selectedCount)}
                              </span>
                            )}
                          </div>
                          <p className="mt-3 text-sm leading-7 text-slate-600">
                            {copy.roomCapacity(group.maxGuests)}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 lg:text-right">
                          <div className="text-lg font-semibold text-slate-950">{formatCurrency(group.rate, language)}</div>
                          <div className="mt-1 text-xs font-medium text-amber-800">{copy.perNight}</div>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">{copy.availableNow}</div>
                          <div className="mt-2 text-lg font-semibold text-slate-950">{group.rooms.length}</div>
                        </div>
                        <div className="rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3">
                          <div className="text-xs uppercase tracking-[0.2em] text-cyan-800">{copy.capacity}</div>
                          <div className="mt-2 text-lg font-semibold text-slate-950">
                            {group.maxGuests} {language === "vi" ? "khách/phòng" : group.maxGuests === 1 ? "guest/room" : "guests/room"}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3">
                          <div className="text-xs uppercase tracking-[0.2em] text-indigo-700">{copy.selectedRooms}</div>
                          <div className="mt-2 text-lg font-semibold text-slate-950">{selectedCount}</div>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{copy.quantityLabel}</div>
                          <p className="mt-2 text-sm leading-6 text-slate-600">{copy.quantityHint(group.rooms.length)}</p>
                          {active && (
                            <p className="mt-2 text-sm font-semibold text-indigo-700">
                              {copy.selectedTypeCapacity(group.maxGuests * selectedCount)}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                          <button
                            type="button"
                            aria-label={copy.decreaseType(group.roomType)}
                            onClick={() => setRoomTypeQuantity(group, selectedCount - 1)}
                            disabled={selectedCount === 0}
                            className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 bg-white text-xl font-semibold text-slate-700 transition hover:border-[#0f766e] hover:text-[#0f766e] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            -
                          </button>
                          <div className="grid h-12 min-w-16 place-items-center rounded-full border border-slate-200 bg-white px-5 text-base font-semibold text-slate-950 shadow-[0_10px_28px_rgba(15,23,42,0.08)]">
                            {selectedCount}
                          </div>
                          <button
                            type="button"
                            aria-label={copy.increaseType(group.roomType)}
                            onClick={() => setRoomTypeQuantity(group, selectedCount + 1)}
                            disabled={selectedCount >= group.rooms.length}
                            className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 bg-white text-xl font-semibold text-slate-700 transition hover:border-[#0f766e] hover:text-[#0f766e] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {active && (
                        <p className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm font-semibold text-indigo-700">
                          {copy.typeTotal(formatCurrency(group.rate * selectedCount * stayNightCount, language))}
                        </p>
                      )}
                    </article>
                  );
                })}

                {detail.rooms.length === 0 && (
                  <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
                    {copy.noRooms}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <div className="overflow-hidden rounded-[2rem] border border-indigo-100 bg-gradient-to-b from-slate-50 via-white to-indigo-50/40 shadow-[0_24px_70px_rgba(15,23,42,0.14)]">
            <img src={heroImage} alt={detail.name} className="h-48 w-full object-cover sm:h-56" />
            <div className="p-5 sm:p-6">
              <p className="text-xs uppercase tracking-[0.28em] text-[#0f766e] sm:text-sm sm:tracking-[0.35em]">{copy.summaryEyebrow}</p>
              <div className="mt-5 grid gap-4">
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-4">
                  <div className="text-xs uppercase tracking-[0.25em] text-indigo-700">{copy.selectedRooms}</div>
                  <div className="mt-2 text-2xl font-semibold text-indigo-950">{copy.selectedCountValue(selectedRooms.length)}</div>
                </div>
                <div className="rounded-2xl border border-violet-200 bg-violet-50 px-4 py-4">
                  <div className="text-xs uppercase tracking-[0.25em] text-violet-700">{copy.capacity}</div>
                  <div className="mt-2 text-2xl font-semibold text-violet-950">
                    {selectedCapacity}/{requestedGuests} {language === "vi" ? "khách" : requestedGuests > 1 ? "guests" : "guest"}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950 px-4 py-4 text-white">
                  <div className="text-xs uppercase tracking-[0.25em] text-amber-200">{copy.serverTotal}</div>
                  <div className="mt-2 text-2xl font-semibold text-white">{formatCurrency(totalPrice, language)}</div>
                </div>
              </div>

              {recommendationMessage && (
                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-slate-700">
                  <div className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-800">{copy.recommendationEyebrow}</div>
                  <p className="mt-2 leading-6">{recommendationMessage}</p>
                </div>
              )}

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.selectedRoomList}</div>
                <div className="mt-3 grid gap-2">
                  {selectedRooms.length === 0 && (
                    <p className="text-sm text-slate-600">{copy.noSelectedRooms}</p>
                  )}
                  {selectedRoomGroups.map((group) => (
                    <div key={`selected-${group.key}`} className="flex flex-col gap-3 rounded-2xl bg-white px-4 py-3 text-sm text-slate-700 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {group.roomType} x {group.selectedIds.length}
                        </div>
                        <div className="mt-1 text-slate-500">
                          {copy.selectedTypeCapacity(group.maxGuests * group.selectedIds.length)}
                        </div>
                      </div>
                      <div className="font-semibold text-slate-900 sm:text-right">{formatCurrency(group.rate * group.selectedIds.length * stayNightCount, language)}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 overflow-hidden rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-amber-50/60 shadow-[0_18px_46px_rgba(225,29,72,0.12)]">
                <div className="border-b border-rose-100 bg-white/70 px-4 py-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-[0.25em] text-rose-700">{copy.addOnsEyebrow}</div>
                      <h3 className="mt-2 text-xl font-bold leading-tight text-rose-950">{copy.addOnsTitle}</h3>
                    </div>
                    <div className="shrink-0 rounded-2xl bg-rose-700 px-4 py-3 text-left text-white shadow-[0_12px_28px_rgba(190,18,60,0.22)] sm:text-right">
                      <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-100">{copy.addOnTotal}</div>
                      <div className="mt-1 text-lg font-bold leading-tight">{formatCurrency(selectedAddOnTotal, language)}</div>
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-medium leading-6 text-slate-700">{copy.addOnsHint}</p>
                </div>

                <div className="grid gap-3 px-4 py-4">
                  {addOnServices.length === 0 && (
                    <p className="rounded-2xl bg-white px-4 py-3 text-sm text-slate-600">{copy.noAddOns}</p>
                  )}
                  {addOnServices.map((service) => {
                    const quantity = selectedServiceQuantities[service.serviceId] ?? 0;
                    return (
                      <div
                        key={service.serviceId}
                        className={`rounded-2xl border px-4 py-4 transition ${
                          quantity > 0
                            ? "border-rose-300 bg-rose-50/80 shadow-[0_14px_32px_rgba(225,29,72,0.12)] ring-2 ring-rose-100"
                            : "border-rose-100 bg-white shadow-[0_10px_26px_rgba(15,23,42,0.05)] hover:border-rose-200"
                        }`}
                      >
                        <div className="flex flex-col gap-3">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <div className="text-lg font-bold leading-tight text-slate-950">{service.name}</div>
                              {service.description && <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{service.description}</p>}
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                              <span className="rounded-full bg-rose-700 px-3 py-1.5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(190,18,60,0.2)]">
                                {formatCurrency(service.price, language)}
                              </span>
                              {quantity > 0 && (
                                <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-rose-700 shadow-[0_8px_18px_rgba(225,29,72,0.12)]">
                                  {copy.selectedAddOnCount(quantity)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col gap-3 rounded-2xl border border-white bg-white/78 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">{copy.addOnQuantity}</div>
                            <div className="flex items-center justify-between gap-3 sm:justify-end">
                              <button
                                type="button"
                                aria-label={copy.decreaseService(service.name)}
                                onClick={() => setServiceQuantity(service.serviceId, quantity - 1)}
                                disabled={quantity === 0}
                                className="grid h-11 w-11 place-items-center rounded-full border border-rose-200 bg-white text-xl font-bold text-rose-700 transition hover:border-rose-500 hover:bg-rose-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300"
                              >
                                -
                              </button>
                              <div className={`grid h-12 min-w-16 place-items-center rounded-full border px-5 text-lg font-bold shadow-[0_10px_28px_rgba(15,23,42,0.08)] ${
                                quantity > 0
                                  ? "border-rose-300 bg-rose-700 text-white"
                                  : "border-slate-200 bg-white text-slate-950"
                              }`}>
                                {quantity}
                              </div>
                              <button
                                type="button"
                                aria-label={copy.increaseService(service.name)}
                                onClick={() => setServiceQuantity(service.serviceId, quantity + 1)}
                                className="grid h-11 w-11 place-items-center rounded-full border border-rose-200 bg-white text-xl font-bold text-rose-700 transition hover:border-rose-500 hover:bg-rose-50"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.25em] text-emerald-700">{copy.timelineEyebrow}</p>
                <h3 className="mt-2 text-base font-semibold text-slate-950">{copy.timelineTitle}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{copy.timelineBody}</p>

                {timelineGroups.length === 0 ? (
                  <div className="mt-4 rounded-2xl border border-dashed border-emerald-200 bg-white/78 px-4 py-4 text-sm leading-6 text-slate-600">
                    {copy.timelineWaiting}
                  </div>
                ) : (
                  <div className="mt-5 grid gap-5">
                    {timelineGroups.map((group) => (
                      <div key={group.key} className="rounded-2xl border border-white bg-white/82 px-4 py-4 shadow-[0_10px_28px_rgba(15,23,42,0.06)]">
                        <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{group.label}</div>
                        <div className="mt-4 grid gap-3">
                          {group.items.map((item) => (
                            <div key={item.key} className="relative pl-8">
                              <div className={`absolute left-0 top-1 grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${getTimelineDotClass(item.tone)}`}>
                                {item.time === (language === "vi" ? "Trước xác nhận" : "Before confirm") ? "!" : ""}
                              </div>
                              <div className="rounded-2xl border border-slate-100 bg-white px-3 py-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${getTimelineTimeClass(item.tone)}`}>
                                    {item.time}
                                  </span>
                                  <span className="break-words text-sm font-semibold text-slate-950">{item.title}</span>
                                </div>
                                <p className="mt-2 break-words text-sm leading-6 text-slate-600">{item.body}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6">
                <BookingButton
                  roomIds={selectedRoomIds}
                  totalPrice={totalPrice}
                  checkInDate={stayPeriod.checkInDate}
                  checkOutDate={stayPeriod.checkOutDate}
                  selectedServices={selectedServicePayload}
                  reviewSummary={{
                    hotelName: detail.name,
                    city: detail.city,
                    nightCount: stayNightCount,
                    totalGuestCapacity: selectedCapacity,
                    services: selectedAddOnServices,
                    rooms: selectedRoomGroups.map((group) => ({
                      roomType: group.roomType,
                      quantity: group.selectedIds.length,
                      maxGuests: group.maxGuests * group.selectedIds.length,
                      totalPrice: group.rate * group.selectedIds.length * stayNightCount
                    }))
                  }}
                  disabled={Boolean(disabledReason)}
                  disabledReason={disabledReason}
                  onBooked={loadDetail}
                  label={copy.confirm}
                />
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#0f172a] p-6 text-white shadow-[0_24px_70px_rgba(15,23,42,0.24)]">
            <p className="text-sm uppercase tracking-[0.35em] text-[#fde68a]">{copy.notesEyebrow}</p>
            <div className="mt-4 grid gap-3 text-sm leading-7 text-white/76">
              {copy.notes.map((note, index) => (
                <div key={index} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  {note(maxSelectableRooms)}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
