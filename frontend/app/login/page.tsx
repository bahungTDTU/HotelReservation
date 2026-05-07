// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
"use client";

import { AuthPanel } from "@/components/AuthPanel";
import { useLanguage } from "@/components/LanguageProvider";
import { TopBar } from "@/components/TopBar";

export default function LoginPage() {
  const { language } = useLanguage();
  const copy = language === "vi"
    ? {
        eyebrow: "Truy cập tài khoản",
        title: "Đăng nhập để lưu hồ sơ, xem lịch sử và xác nhận đặt phòng",
        description:
          "Trải nghiệm mới cho phép bạn xem trước danh sách và trang chi tiết, nhưng thao tác xác nhận đặt phòng chỉ mở đầy đủ sau khi xác thực.",
        points: [
          "Đăng nhập an toàn hoặc tạo mới tài khoản khách hàng.",
          "Lưu token, hồ sơ và vai trò cho các bước đặt phòng tiếp theo.",
          "Tài khoản quản trị vẫn được backend kiểm tra quyền như hiện tại."
        ]
      }
    : {
        eyebrow: "Account Access",
        title: "Sign in to save your profile, review history, and confirm bookings",
        description:
          "The new experience lets you browse stays and detail pages first, but confirming a reservation is only fully available after authentication.",
        points: [
          "Sign in securely or create a new customer account.",
          "Keep your token, profile, and role ready for the next booking steps.",
          "Admin accounts are still enforced by backend authorization."
        ]
      };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.95),_rgba(229,245,240,0.92)_45%,_#d9ebe5_100%)]">
      <TopBar />
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 lg:grid-cols-2 lg:px-10">
        <section className="rounded-[2rem] bg-[linear-gradient(140deg,#0f172a,#115e59)] p-8 text-white shadow-[0_30px_100px_rgba(15,23,42,0.25)]">
          <p className="text-sm uppercase tracking-[0.35em] text-amber-200">{copy.eyebrow}</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight">{copy.title}</h1>
          <p className="mt-4 text-white/72">{copy.description}</p>
          <div className="mt-8 grid gap-3 text-sm text-white/76">
            {copy.points.map((point) => (
              <div key={point} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
                {point}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[2rem] bg-white p-8 text-slate-900 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
          <AuthPanel />
        </section>
      </div>
    </main>
  );
}
