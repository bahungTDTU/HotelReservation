"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { useLanguage } from "@/components/LanguageProvider";
import { AdaptiveImageOverlay } from "@/components/AdaptiveImageOverlay";
import { RoomSearchPanel } from "@/components/RoomSearchPanel";
import { TopBar } from "@/components/TopBar";
import { SearchFilters, StaySearchResult, buildStayHref, formatAmenity, formatCityLabel, formatCurrency, formatHotelTag, formatStayDescription, getDefaultStayPeriod, getPrimaryImage, normalizeCityInput } from "@/lib/stays";

function createDefaultFilters(): SearchFilters {
  return {
    city: "",
    guests: 2,
    rooms: 1,
    ...getDefaultStayPeriod()
  };
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.95),_rgba(234,245,242,0.9)_42%,_#d6e7e2_100%)]"><TopBar /><div className="mx-auto max-w-7xl px-6 py-20 text-center text-slate-600">Loading...</div></div>}>
      <SearchPageContent />
    </Suspense>
  );
}

function SearchPageContent() {
  const { language } = useLanguage();
  const searchParams = useSearchParams();
  const [results, setResults] = useState<StaySearchResult[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);
  const [lastSearch, setLastSearch] = useState<SearchFilters>(() => {
    const city = searchParams.get("city") ?? "";
    const guests = Number(searchParams.get("guests")) || 2;
    const rooms = Number(searchParams.get("rooms")) || 1;
    const checkInDate = searchParams.get("checkInDate") ?? "";
    const checkOutDate = searchParams.get("checkOutDate") ?? "";
    if (city || checkInDate || checkOutDate) {
      const defaults = getDefaultStayPeriod();
      return { city, guests, rooms, checkInDate: checkInDate || defaults.checkInDate, checkOutDate: checkOutDate || defaults.checkOutDate };
    }
    return createDefaultFilters();
  });
  const [loading, setLoading] = useState(false);
  const [destinationsLoading, setDestinationsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const copy = language === "vi"
    ? {
        searchUnavailable: "Hiện chưa thể tìm chỗ lưu trú. Vui lòng thử lại sau.",
        pageEyebrow: "Tìm kiếm chỗ lưu trú",
        pageTitle: "Khám phá khách sạn & resort",
        pageBody: "Chọn điểm đến, ngày lưu trú, số khách và số phòng để tìm nơi lưu trú phù hợp nhất.",
        quickSearch: "Tìm nhanh",
        quickTitle: "Chọn điểm đến, số khách và số phòng",
        quickBody: "Kết quả chỉ lấy từ phòng còn trống và đủ sức chứa trong hệ thống.",
        destinationsLoading: "Đang tải điểm đến...",
        matching: "Lưu trú phù hợp",
        resultsTitle: (guests: number, rooms: number, city: string, checkInDate: string, checkOutDate: string) =>
          `Kết quả cho ${guests} khách, ${rooms} phòng${city ? ` tại ${formatCityLabel(city, language)}` : ""} từ ${checkInDate} đến ${checkOutDate}`,
        resultBody: "Xem nhanh sức chứa, phòng còn trống, mức giá và tiện ích chính.",
        loading: "Đang tìm những khách sạn phù hợp với yêu cầu của bạn...",
        empty: "Không có khách sạn hoặc resort nào khớp yêu cầu hiện tại. Thử giảm số phòng, số khách hoặc đổi điểm đến.",
        capacity: "Sức chứa",
        availableRooms: "Phòng còn trống",
        fromPrice: "Giá từ",
        viewDetail: "Xem chi tiết",
        backHome: "← Về trang chủ",
        startSearch: "Chọn điểm đến và nhấn \"Tìm chỗ lưu trú\" để bắt đầu.",
      }
    : {
        searchUnavailable: "We cannot search stays right now. Please try again later.",
        pageEyebrow: "Stay search",
        pageTitle: "Discover hotels & resorts",
        pageBody: "Choose a destination, dates, guests, and rooms to find the best stay for you.",
        quickSearch: "Quick Search",
        quickTitle: "Choose destination, guests, and rooms",
        quickBody: "Results come from live availability and room capacity.",
        destinationsLoading: "Loading destinations...",
        matching: "Matching stays",
        resultsTitle: (guests: number, rooms: number, city: string, checkInDate: string, checkOutDate: string) =>
          `Results for ${guests} guest${guests > 1 ? "s" : ""}, ${rooms} room${rooms > 1 ? "s" : ""}${city ? ` in ${formatCityLabel(city, language)}` : ""}, ${checkInDate} to ${checkOutDate}`,
        resultBody: "Compare capacity, rooms available, price, and key amenities at a glance.",
        loading: "Searching for stays that match your request...",
        empty: "No hotel or resort matches the current request. Try fewer rooms, fewer guests, or another destination.",
        capacity: "Capacity",
        availableRooms: "Rooms available",
        fromPrice: "Starting from",
        viewDetail: "View details",
        backHome: "← Back to home",
        startSearch: "Choose a destination and click \"Find stays\" to begin.",
      };

  useEffect(() => {
    const loadDestinations = async () => {
      setDestinationsLoading(true);
      try {
        const response = await fetch("/api/stays/destinations", { cache: "no-store" });
        const data = (await response.json()) as string[];
        setDestinations(Array.isArray(data) ? data : []);
      } catch {
        setDestinations([]);
      } finally {
        setDestinationsLoading(false);
      }
    };

    loadDestinations();
  }, []);

  // auto-search if URL has params
  useEffect(() => {
    if (lastSearch.city && lastSearch.checkInDate && lastSearch.checkOutDate && !hasSearched) {
      handleSearch(lastSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinationsLoading]);

  const handleSearch = async (filters: SearchFilters) => {
    setLoading(true);
    setError(null);
    setHasSearched(true);
    setLastSearch(filters);
    setResults([]);

    try {
      const params = new URLSearchParams({
        city: normalizeCityInput(filters.city),
        guests: String(filters.guests),
        rooms: String(filters.rooms),
        checkInDate: filters.checkInDate,
        checkOutDate: filters.checkOutDate
      });
      const response = await fetch(`/api/stays/search?${params.toString()}`, { cache: "no-store" });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.message ?? copy.searchUnavailable);
      }

      setResults(Array.isArray(payload) ? payload : []);

      // update URL without reload
      const url = new URL(window.location.href);
      url.searchParams.set("city", normalizeCityInput(filters.city));
      url.searchParams.set("guests", String(filters.guests));
      url.searchParams.set("rooms", String(filters.rooms));
      url.searchParams.set("checkInDate", filters.checkInDate);
      url.searchParams.set("checkOutDate", filters.checkOutDate);
      window.history.replaceState({}, "", url.toString());
    } catch (searchError) {
      setResults([]);
      setError(searchError instanceof Error ? searchError.message : copy.searchUnavailable);
    } finally {
      setLoading(false);
    }
  };

  const destinationCards = destinations.slice(0, 4);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.95),_rgba(234,245,242,0.9)_42%,_#d6e7e2_100%)] text-slate-900">
      <TopBar />

      {/* Hero / Header */}
      <section className="relative isolate overflow-hidden bg-[linear-gradient(135deg,#0f172a,#1e3a5f,#0f766e)]">
        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-white/5" />
        <div className="absolute -bottom-32 -left-32 h-72 w-72 rounded-full bg-white/5" />
        <div className="relative mx-auto max-w-7xl px-6 py-14 lg:px-10 lg:py-16">
          <Link href="/" className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-white/90 backdrop-blur transition hover:bg-white/15">
            {copy.backHome}
          </Link>
          <p className="mt-6 text-sm uppercase tracking-[0.35em] text-[#fde68a]">{copy.pageEyebrow}</p>
          <h1 className="mt-3 text-4xl font-semibold text-white lg:text-5xl">{copy.pageTitle}</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-white/75">{copy.pageBody}</p>
        </div>
      </section>

      {/* Search Panel */}
      <section className="relative z-10 mx-auto -mt-6 max-w-7xl px-6 lg:px-10">
        <div className="rounded-[2rem] border border-white/70 bg-white/90 p-5 text-slate-900 shadow-[0_30px_90px_rgba(15,23,42,0.16)] backdrop-blur-xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-[#0f766e]">{copy.quickSearch}</p>
              <h2 className="mt-2 text-2xl font-semibold">{copy.quickTitle}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{copy.quickBody}</p>
            </div>
            {!destinationsLoading && destinationCards.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {destinationCards.map((destination) => (
                  <button
                    key={destination}
                    type="button"
                    onClick={() => handleSearch({ ...createDefaultFilters(), city: destination })}
                    className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-[#0f766e] hover:bg-[#ecfeff] hover:text-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#99f6e4]"
                  >
                    {formatCityLabel(destination, language)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-5">
            <RoomSearchPanel
              initialValue={lastSearch}
              destinations={destinations}
              destinationsLoading={destinationsLoading}
              loading={loading}
              onSearch={handleSearch}
            />
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="mx-auto max-w-7xl px-6 py-14 lg:px-10">
        {hasSearched && (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-[#0f766e]">{copy.matching}</p>
              <h2 className="mt-2 text-3xl font-semibold text-slate-950">
                {copy.resultsTitle(lastSearch.guests, lastSearch.rooms, lastSearch.city, lastSearch.checkInDate, lastSearch.checkOutDate)}
              </h2>
            </div>
            <p className="max-w-2xl text-sm leading-7 text-slate-600">{copy.resultBody}</p>
          </div>
        )}

        {!hasSearched && (
          <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center text-slate-600">
            <div className="mx-auto max-w-md">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-100 text-3xl">🔍</div>
              <p className="text-lg font-semibold text-slate-800">{copy.quickSearch}</p>
              <p className="mt-2 text-sm leading-7">{copy.startSearch}</p>
            </div>
          </div>
        )}

        {error && <div className="mt-6 rounded-[1.75rem] border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>}

        {loading && (
          <div className="mt-8 rounded-[2rem] border border-white/70 bg-white/80 px-6 py-10 text-center text-slate-600 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
            {copy.loading}
          </div>
        )}

        {!loading && hasSearched && results.length === 0 && (
          <div className="mt-8 rounded-[2rem] border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center text-slate-600">
            {copy.empty}
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {results.map((stay) => (
            <article key={stay.hotelId} className="overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
              <AdaptiveImageOverlay
                src={getPrimaryImage(stay.images, stay.city)}
                alt={stay.name}
                className="relative h-60"
                imageClassName="h-full w-full object-cover"
                sampleRegion="bottom"
                overlayVariant="bottom"
              >
                {(tone) => (
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <p className={`text-xs uppercase tracking-[0.3em] ${tone.accentClassName}`}>{formatCityLabel(stay.city, language)}</p>
                    <h3 className={`mt-2 text-2xl font-semibold ${tone.textClassName}`}>{stay.name}</h3>
                  </div>
                )}
              </AdaptiveImageOverlay>

              <div className="p-6">
                <p className="text-sm leading-7 text-slate-600">{formatStayDescription(stay.description, language)}</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#ecfeff] px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.25em] text-[#0f766e]">{copy.capacity}</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">
                      {stay.recommendedGuestCapacity} {language === "vi" ? "khách" : stay.recommendedGuestCapacity > 1 ? "guests" : "guest"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#fff7ed] px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.25em] text-[#c2410c]">{copy.availableRooms}</p>
                    <p className="mt-2 text-lg font-semibold text-slate-900">
                      {stay.recommendedRoomCount}/{stay.availableRoomCount} {language === "vi" ? "phòng" : stay.availableRoomCount > 1 ? "rooms" : "room"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {(stay.tags ?? []).slice(0, 3).map((tag) => (
                    <span key={`${stay.hotelId}-tag-${tag}`} className="rounded-full bg-[#ecfeff] px-3 py-1 text-xs font-semibold text-[#0f766e]">
                      {formatHotelTag(tag, language)}
                    </span>
                  ))}
                  {(stay.amenities ?? []).slice(0, 4).map((amenity) => (
                    <span key={amenity} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                      {formatAmenity(amenity, language)}
                    </span>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.fromPrice}</p>
                    <p className="mt-2 text-xl font-semibold text-slate-950">{formatCurrency(stay.startingRate, language)}</p>
                  </div>
                  <Link
                    href={buildStayHref(stay.hotelId, lastSearch)}
                    className="rounded-full bg-[#0f172a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f766e]"
                  >
                    {copy.viewDetail}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
