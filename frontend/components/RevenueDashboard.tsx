// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
"use client";

import { useEffect, useState } from "react";

type RevenueRow = {
  hotelName: string;
  quarter: string;
  roomCode: string;
  revenue: number;
  rank: number;
};

export function RevenueDashboard() {
  const [rows, setRows] = useState<RevenueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";
        const response = await fetch(`${baseUrl}/admin/reports/top-revenue`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("customerToken") ?? ""}`
          }
        });
        if (!response.ok) {
          throw new Error("Failed to load revenue report");
        }
        const data = await response.json();
        setRows(data.map((item: any) => ({
          hotelName: item.hotelName ?? item.HotelName,
          quarter: item.bookingQuarter ? `Q${item.bookingQuarter} ${item.bookingYear}` : item.quarter ?? `${item.BookingQuarter} ${item.BookingYear}`,
          roomCode: item.roomCode ?? item.RoomCode ?? `Room ${item.roomId ?? item.RoomID}`,
          revenue: Number(item.revenue ?? item.Revenue ?? 0),
          rank: Number(item.revenueRank ?? item.RevenueRank ?? 0)
        })));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) {
    return <div className="min-h-screen bg-slate-950 px-6 py-10 text-white">Loading revenue dashboard...</div>;
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
          <p className="text-sm uppercase tracking-[0.3em] text-amber-200">Admin Dashboard</p>
          <h1 className="mt-3 text-4xl font-semibold">Top 3 Rooms by Revenue per Quarter</h1>
          <p className="mt-4 max-w-3xl text-white/70">Realtime report from SQL Server window-function query.</p>
          {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => (
            <article key={`${row.hotelName}-${row.roomCode}-${row.quarter}`} className="rounded-3xl bg-white p-6 text-slate-900 shadow-lg">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{row.hotelName}</h2>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">{row.quarter}</span>
              </div>
              <div className="mt-4">
                <p className="text-sm text-slate-500">Rank</p>
                <p className="text-2xl font-semibold text-amber-600">#{row.rank}</p>
              </div>
              <div className="mt-4">
                <p className="text-sm text-slate-500">Room</p>
                <p className="font-medium">{row.roomCode}</p>
              </div>
              <div className="mt-4">
                <p className="text-sm text-slate-500">Revenue</p>
                <p className="font-semibold text-emerald-600">{row.revenue.toLocaleString("en-US")} VND</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
