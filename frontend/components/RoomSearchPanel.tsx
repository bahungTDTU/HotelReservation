// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { SearchFilters, formatCityLabel, getDefaultStayPeriod, getMinimumCheckInDate, getNextDateInputValue, normalizeCityInput, normalizeStayPeriod } from "@/lib/stays";

type Props = {
  initialValue?: SearchFilters;
  destinations?: string[];
  destinationsLoading?: boolean;
  loading?: boolean;
  onSearch: (filters: SearchFilters) => void;
};

export function RoomSearchPanel({
  initialValue,
  destinations = [],
  destinationsLoading = false,
  loading = false,
  onSearch
}: Props) {
  const { language } = useLanguage();
  const fallbackStayPeriod = useMemo(() => getDefaultStayPeriod(), []);
  const defaults = initialValue ?? { city: "", guests: 2, rooms: 1, ...fallbackStayPeriod };
  const [city, setCity] = useState(defaults.city);
  const [guests, setGuests] = useState(defaults.guests);
  const [rooms, setRooms] = useState(defaults.rooms);
  const [checkInDate, setCheckInDate] = useState(defaults.checkInDate);
  const [checkOutDate, setCheckOutDate] = useState(defaults.checkOutDate);

  const copy = language === "vi"
    ? {
        destination: "Điểm đến",
        destinationPlaceholder: "Chọn điểm đến",
        destinationsLoading: "Đang tải điểm đến...",
        noDestinations: "Chưa có điểm đến nào",
        checkIn: "Nhận phòng",
        checkOut: "Trả phòng",
        guests: "Số khách",
        rooms: "Số phòng",
        tripPresets: "Nhu cầu phổ biến",
        summary: (destination: string, guestCount: number, roomCount: number, startDate: string, endDate: string) =>
          `Đang tìm cho ${guestCount} khách, ${roomCount} phòng tại ${destination}, từ ${startDate} đến ${endDate}.`,
        loading: "Đang tìm...",
        submit: "Tìm chỗ lưu trú"
      }
    : {
        destination: "Destination",
        destinationPlaceholder: "Choose a destination",
        destinationsLoading: "Loading destinations...",
        noDestinations: "No destinations yet",
        checkIn: "Check-in",
        checkOut: "Check-out",
        guests: "Guests",
        rooms: "Rooms",
        tripPresets: "Popular trip setups",
        summary: (destination: string, guestCount: number, roomCount: number, startDate: string, endDate: string) =>
          `Searching for ${guestCount} guests and ${roomCount} rooms in ${destination}, from ${startDate} to ${endDate}.`,
        loading: "Searching...",
        submit: "Find stays"
      };
  const tripPresets = language === "vi"
    ? [
        { label: "Cặp đôi", guests: 2, rooms: 1 },
        { label: "Gia đình", guests: 4, rooms: 2 },
        { label: "Nhóm bạn", guests: 6, rooms: 3 },
        { label: "Đi công tác", guests: 1, rooms: 1 }
      ]
    : [
        { label: "Couple", guests: 2, rooms: 1 },
        { label: "Family", guests: 4, rooms: 2 },
        { label: "Friends", guests: 6, rooms: 3 },
        { label: "Business", guests: 1, rooms: 1 }
      ];

  const destinationOptions = useMemo(() => destinations
    .map((destination) => normalizeCityInput(destination))
    .filter(Boolean)
    .filter((destination, index, items) => items.findIndex((item) => item.toLowerCase() === destination.toLowerCase()) === index)
    .sort((left, right) => formatCityLabel(left, language).localeCompare(formatCityLabel(right, language))), [destinations, language]);

  useEffect(() => {
    setCity(defaults.city);
    setGuests(defaults.guests);
    setRooms(defaults.rooms);
    setCheckInDate(defaults.checkInDate);
    setCheckOutDate(defaults.checkOutDate);
  }, [defaults.city, defaults.guests, defaults.rooms, defaults.checkInDate, defaults.checkOutDate]);

  useEffect(() => {
    if (!city.trim() || destinationOptions.length === 0) {
      return;
    }

    const normalizedCity = normalizeCityInput(city);
    const stillAvailable = destinationOptions.some((destination) => destination.toLowerCase() === normalizedCity.toLowerCase());
    if (!stillAvailable) {
      setCity("");
    }
  }, [city, destinationOptions]);

  const normalizedGuests = guests > 0 ? guests : 1;
  const normalizedRooms = rooms > 0 ? rooms : 1;
  const normalizedStayPeriod = normalizeStayPeriod(checkInDate, checkOutDate);
  const minimumCheckInDate = getMinimumCheckInDate();
  const minimumCheckOutDate = getNextDateInputValue(normalizedStayPeriod.checkInDate);
  const destinationReady = destinationOptions.length > 0 && city.trim().length > 0;
  const summaryDestination = destinationReady ? formatCityLabel(city.trim(), language) : copy.destinationPlaceholder;

  const submit = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!destinationReady) {
      return;
    }

    onSearch({
      city: city.trim(),
      guests: normalizedGuests,
      rooms: normalizedRooms,
      checkInDate: normalizedStayPeriod.checkInDate,
      checkOutDate: normalizedStayPeriod.checkOutDate
    });
  };

  return (
    <form
      onSubmit={submit}
      className="grid gap-4 rounded-[2rem] border border-white/50 bg-white/85 p-5 shadow-[0_30px_90px_rgba(15,23,42,0.16)] backdrop-blur md:grid-cols-2 xl:grid-cols-[1.35fr_0.9fr_0.9fr_0.7fr_0.7fr_auto]"
    >
      <label className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{copy.destination}</span>
        <select
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          disabled={destinationsLoading || destinationOptions.length === 0}
          required
        >
          <option value="">
            {destinationsLoading
              ? copy.destinationsLoading
              : destinationOptions.length === 0
                ? copy.noDestinations
                : copy.destinationPlaceholder}
          </option>
          {destinationOptions.map((destination) => (
            <option key={destination} value={destination}>
              {formatCityLabel(destination, language)}
            </option>
          ))}
        </select>
      </label>

      <label className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{copy.checkIn}</span>
        <input
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
          type="date"
          min={minimumCheckInDate}
          value={normalizedStayPeriod.checkInDate}
          onChange={(e) => setCheckInDate(e.target.value)}
        />
      </label>

      <label className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{copy.checkOut}</span>
        <input
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
          type="date"
          min={minimumCheckOutDate}
          value={normalizedStayPeriod.checkOutDate}
          onChange={(e) => setCheckOutDate(e.target.value)}
        />
      </label>

      <label className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{copy.guests}</span>
        <input
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
          type="number"
          min={1}
          value={guests}
          onChange={(e) => setGuests(Number(e.target.value))}
        />
      </label>

      <label className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{copy.rooms}</span>
        <input
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
          type="number"
          min={1}
          value={rooms}
          onChange={(e) => setRooms(Number(e.target.value))}
        />
      </label>

      <button
        type="submit"
        disabled={loading || !destinationReady}
        className="rounded-2xl bg-[#0f172a] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0f766e] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 disabled:active:scale-100"
      >
        {loading ? copy.loading : copy.submit}
      </button>

      <div className="md:col-span-full">
        <div className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">{copy.tripPresets}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          {tripPresets.map((preset) => {
            const active = normalizedGuests === preset.guests && normalizedRooms === preset.rooms;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setGuests(preset.guests);
                  setRooms(preset.rooms);
                }}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition active:scale-[0.97] ${
                  active
                    ? "bg-[#0f766e] text-white shadow-[0_10px_28px_rgba(13,148,136,0.22)] ring-2 ring-[#99f6e4]"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {preset.label} · {preset.guests}/{preset.rooms}
              </button>
            );
          })}
        </div>
      </div>

      <div className="md:col-span-full rounded-[1.5rem] border border-teal-100 bg-teal-50/90 px-4 py-4 text-sm leading-6 text-slate-600">
        {copy.summary(summaryDestination, normalizedGuests, normalizedRooms, normalizedStayPeriod.checkInDate, normalizedStayPeriod.checkOutDate)}
      </div>
    </form>
  );
}
