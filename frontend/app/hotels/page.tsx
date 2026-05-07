"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { TopBar } from "@/components/TopBar";
import { AdaptiveImageOverlay } from "@/components/AdaptiveImageOverlay";
import { useLanguage } from "@/components/LanguageProvider";
import {
  ChainHotel,
  formatAmenity,
  formatCityLabel,
  formatCurrency,
  formatHotelTag,
  formatStayDescription,
  getPrimaryImage,
  normalizeCityInput
} from "@/lib/stays";

function buildSearchHref(city: string) {
  const params = new URLSearchParams({ city: normalizeCityInput(city) });
  return `/search?${params.toString()}`;
}

export default function HotelsPage() {
  const { language } = useLanguage();
  const [hotels, setHotels] = useState<ChainHotel[]>([]);
  const [query, setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const copy = language === "vi"
    ? {
        eyebrow: "Chuỗi Global Hotel",
        title: "Tất cả khách sạn hiện có",
        body: "Xem toàn bộ khách sạn và resort đang có trong hệ thống, sau đó mở chi tiết để chọn loại phòng phù hợp.",
        searchLabel: "Tìm khách sạn",
        searchPlaceholder: "Nhập tên khách sạn hoặc thành phố",
        allCities: "Tất cả điểm đến",
        hotels: "Khách sạn",
        destinations: "Điểm đến",
        rooms: "Phòng trong hệ thống",
        fromPrice: "Giá từ",
        priceRange: "Khoảng giá",
        amenities: "Tiện ích",
        viewDetail: "Xem chi tiết",
        findRooms: "Tìm phòng tại đây",
        loading: "Đang tải danh sách khách sạn trong chuỗi...",
        unavailable: "Hiện chưa thể tải danh sách khách sạn. Vui lòng thử lại sau.",
        empty: "Chưa có khách sạn nào trong hệ thống.",
        emptyFiltered: "Không tìm thấy khách sạn phù hợp với bộ lọc hiện tại.",
        clear: "Xóa lọc",
        resultSummary: (count: number) => `${count} khách sạn phù hợp`
      }
    : {
        eyebrow: "Global Hotel chain",
        title: "All current hotels",
        body: "Browse every hotel and resort in the system, then open details to choose the right room type.",
        searchLabel: "Search hotels",
        searchPlaceholder: "Enter hotel name or city",
        allCities: "All destinations",
        hotels: "Hotels",
        destinations: "Destinations",
        rooms: "Rooms in system",
        fromPrice: "Starting from",
        priceRange: "Price range",
        amenities: "Amenities",
        viewDetail: "View details",
        findRooms: "Find rooms here",
        loading: "Loading hotels in the chain...",
        unavailable: "We cannot load the hotel list right now. Please try again later.",
        empty: "There are no hotels in the system yet.",
        emptyFiltered: "No hotel matches the current filters.",
        clear: "Clear filters",
        resultSummary: (count: number) => `${count} matching hotel${count === 1 ? "" : "s"}`
      };

  useEffect(() => {
    const loadHotels = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/hotels", { cache: "no-store" });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.message ?? copy.unavailable);
        }

        setHotels(Array.isArray(payload) ? payload : []);
      } catch (loadError) {
        setHotels([]);
        setError(loadError instanceof Error ? loadError.message : copy.unavailable);
      } finally {
        setLoading(false);
      }
    };

    loadHotels();
  }, [copy.unavailable]);

  const cityOptions = useMemo(() => {
    return Array.from(new Set(hotels.map((hotel) => hotel.city).filter(Boolean))).sort((left, right) =>
      formatCityLabel(left, language).localeCompare(formatCityLabel(right, language), language === "vi" ? "vi" : "en")
    );
  }, [hotels, language]);

  const filteredHotels = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return hotels.filter((hotel) => {
      const matchesCity = !selectedCity || hotel.city === selectedCity;
      if (!matchesCity) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const haystack = [
        hotel.name,
        formatCityLabel(hotel.city, language),
        ...(hotel.tags ?? []).map((tag) => formatHotelTag(tag, language)),
        ...(hotel.amenities ?? []).map((amenity) => formatAmenity(amenity, language))
      ].join(" ").toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [hotels, language, query, selectedCity]);

  const totalRooms = useMemo(() => hotels.reduce((sum, hotel) => sum + (hotel.roomCount ?? 0), 0), [hotels]);
  const lowestRate = useMemo(() => {
    const rates = hotels
      .map((hotel) => hotel.startingRate)
      .filter((rate): rate is number => typeof rate === "number" && Number.isFinite(rate));

    return rates.length > 0 ? Math.min(...rates) : null;
  }, [hotels]);

  const resetFilters = () => {
    setQuery("");
    setSelectedCity("");
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.95),_rgba(241,245,249,0.92)_42%,_#dbeafe_100%)] text-slate-900">
      <TopBar />

      <AdaptiveImageOverlay
          src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1800&q=82"
          alt="Global Hotel"
          className="relative isolate overflow-hidden bg-slate-950"
          imageClassName="absolute inset-0 h-full w-full object-cover"
          overlayVariant="hero"
          sampleRegion="left"
          forcedTextTone="light"
        >
          {(tone) => (
            <div className="relative mx-auto grid max-w-7xl gap-10 px-6 py-16 lg:grid-cols-[1.2fr_0.8fr] lg:px-10 lg:py-20">
              <div>
                <p className={`text-sm uppercase tracking-[0.38em] ${tone.accentClassName}`}>{copy.eyebrow}</p>
                <h1 className={`mt-4 max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl ${tone.textClassName}`}>{copy.title}</h1>
                <p className={`mt-5 max-w-2xl text-lg leading-8 ${tone.mutedTextClassName}`}>{copy.body}</p>
              </div>

              <div className="grid gap-3 self-end sm:grid-cols-3 lg:grid-cols-1">
                <div className={`rounded-2xl border px-5 py-4 backdrop-blur ${tone.badgeClassName}`}>
                  <p className="text-3xl font-semibold">{hotels.length}</p>
                  <p className={`mt-1 text-sm ${tone.textTone === "dark" ? "text-slate-700" : "text-white/70"}`}>{copy.hotels}</p>
                </div>
                <div className={`rounded-2xl border px-5 py-4 backdrop-blur ${tone.badgeClassName}`}>
                  <p className="text-3xl font-semibold">{cityOptions.length}</p>
                  <p className={`mt-1 text-sm ${tone.textTone === "dark" ? "text-slate-700" : "text-white/70"}`}>{copy.destinations}</p>
                </div>
                <div className={`rounded-2xl border px-5 py-4 backdrop-blur ${tone.badgeClassName}`}>
                  <p className="text-3xl font-semibold">{totalRooms}</p>
                  <p className={`mt-1 text-sm ${tone.textTone === "dark" ? "text-slate-700" : "text-white/70"}`}>{copy.rooms}</p>
                </div>
              </div>
            </div>
          )}
      </AdaptiveImageOverlay>

      <section className="mx-auto -mt-8 max-w-7xl px-6 lg:px-10">
        <div className="relative rounded-[2rem] border border-white/70 bg-white/[0.92] p-5 shadow-[0_24px_70px_rgba(15,23,42,0.14)] backdrop-blur-xl">
          <div className="grid gap-4 lg:grid-cols-[1fr_280px_auto] lg:items-end">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-[0.28em] text-[#0f766e]">{copy.searchLabel}</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={copy.searchPlaceholder}
                className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0f766e] focus:bg-white focus:ring-4 focus:ring-teal-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-[0.28em] text-indigo-600">{copy.destinations}</span>
              <select
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.target.value)}
                className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              >
                <option value="">{copy.allCities}</option>
                {cityOptions.map((city) => (
                  <option key={city} value={city}>
                    {formatCityLabel(city, language)}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={resetFilters}
              className="h-12 rounded-2xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:text-slate-950"
            >
              {copy.clear}
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-[#0f766e]">{copy.hotels}</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">{copy.resultSummary(filteredHotels.length)}</h2>
          </div>
          <div className="rounded-2xl bg-amber-50 px-5 py-3 text-sm text-amber-800">
            <span className="font-semibold">{copy.fromPrice}: </span>
            {formatCurrency(lowestRate, language)}
          </div>
        </div>

        {error && <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>}

        {loading && (
          <div className="mt-8 rounded-[2rem] border border-white/70 bg-white/80 px-6 py-10 text-center text-slate-600 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
            {copy.loading}
          </div>
        )}

        {!loading && !error && hotels.length === 0 && (
          <div className="mt-8 rounded-[2rem] border border-dashed border-slate-300 bg-white/75 px-6 py-10 text-center text-slate-600">
            {copy.empty}
          </div>
        )}

        {!loading && !error && hotels.length > 0 && filteredHotels.length === 0 && (
          <div className="mt-8 rounded-[2rem] border border-dashed border-slate-300 bg-white/75 px-6 py-10 text-center text-slate-600">
            {copy.emptyFiltered}
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {filteredHotels.map((hotel) => (
            <article key={hotel.hotelId} className="overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
              <AdaptiveImageOverlay
                src={getPrimaryImage(hotel.images, hotel.city)}
                alt={hotel.name}
                className="relative h-64"
                imageClassName="h-full w-full object-cover"
                sampleRegion="bottom"
                overlayVariant="bottom"
              >
                {(tone) => (
                  <>
                    <div className="absolute left-5 top-5 rounded-full border border-white/70 bg-white/[0.92] px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-slate-950 shadow-[0_12px_34px_rgba(15,23,42,0.18)] backdrop-blur">
                      {formatCityLabel(hotel.city, language)}
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 p-5">
                      <h3 className={`text-2xl font-semibold leading-snug ${tone.textClassName}`}>{hotel.name}</h3>
                      <p className={`mt-1 text-sm ${tone.mutedTextClassName}`}>
                        {hotel.roomCount} {language === "vi" ? "phòng" : hotel.roomCount === 1 ? "room" : "rooms"}
                      </p>
                    </div>
                  </>
                )}
              </AdaptiveImageOverlay>

              <div className="p-6">
                <p className="line-clamp-3 text-sm leading-7 text-slate-600">{formatStayDescription(hotel.description, language)}</p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {(hotel.tags ?? []).slice(0, 3).map((tag) => (
                    <span key={`${hotel.hotelId}-tag-${tag}`} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {formatHotelTag(tag, language)}
                    </span>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl bg-rose-50 px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-rose-600">{copy.amenities}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(hotel.amenities ?? []).slice(0, 4).map((amenity) => (
                      <span key={`${hotel.hotelId}-amenity-${amenity}`} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600">
                        {formatAmenity(amenity, language)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 rounded-2xl bg-amber-50 px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-700">{copy.priceRange}</p>
                  <p className="mt-2 text-xl font-semibold text-slate-950">
                    {hotel.startingRate === hotel.endingRate
                      ? formatCurrency(hotel.startingRate, language)
                      : `${formatCurrency(hotel.startingRate, language)} - ${formatCurrency(hotel.endingRate, language)}`}
                  </p>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <Link
                    href={`/stays/${hotel.hotelId}`}
                    className="rounded-full bg-slate-950 px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#0f766e]"
                  >
                    {copy.viewDetail}
                  </Link>
                  <Link
                    href={buildSearchHref(hotel.city)}
                    className="rounded-full border border-[#0f766e] px-5 py-3 text-center text-sm font-semibold text-[#0f766e] transition hover:bg-[#ecfeff]"
                  >
                    {copy.findRooms}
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
