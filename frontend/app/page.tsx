"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useLanguage } from "@/components/LanguageProvider";
import { AdaptiveImageOverlay } from "@/components/AdaptiveImageOverlay";
import { TopBar } from "@/components/TopBar";
import { StaySearchResult, formatCityLabel, formatCurrency, formatHotelTag, formatStayDescription, getDefaultStayPeriod, getPrimaryImage } from "@/lib/stays";

export default function HomePage() {
  const { language } = useLanguage();
  const [featured, setFeatured] = useState<StaySearchResult[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [hpConfig, setHpConfig] = useState<any>(null);

  const copy = language === "vi"
    ? {
        eyebrow: "Global Hotel Reservation Engine",
        heroTitle: "Kỳ nghỉ trong mơ\nbắt đầu tại đây",
        heroBody: "Khám phá hàng trăm khách sạn và resort đẳng cấp trên khắp Việt Nam. Đặt phòng dễ dàng, trải nghiệm hoàn hảo.",
        searchCta: "Tìm phòng ngay",
        curated: "Gợi ý nổi bật",
        curatedTitle: "Một vài điểm lưu trú nổi bật",
        curatedBody: "Xem nhanh sức chứa, mức giá và tiện ích chính.",
        fromPrice: "Giá từ",
        viewDetail: "Xem chi tiết",
        viewAll: "Xem tất cả khách sạn →",
        servicesEyebrow: "Dịch vụ đẳng cấp",
        servicesTitle: "Trải nghiệm đặc quyền tại mọi điểm đến",
        serviceSpa: "Spa & Chăm sóc sức khỏe", serviceSpaDesc: "Thư giãn với liệu trình spa đẳng cấp 5 sao.",
        serviceDining: "Ẩm thực cao cấp", serviceDiningDesc: "Khám phá ẩm thực từ đầu bếp hàng đầu.",
        servicePool: "Hồ bơi & Bãi biển", servicePoolDesc: "Hồ bơi vô cực và bãi biển riêng tư.",
        serviceTransfer: "Đưa đón sân bay", serviceTransferDesc: "Dịch vụ đưa đón tận nơi, đúng giờ.",
        serviceGym: "Phòng tập hiện đại", serviceGymDesc: "Trang thiết bị đẳng cấp quốc tế.",
        serviceConcierge: "Hỗ trợ 24/7", serviceConciergeDesc: "Đội ngũ concierge luôn sẵn sàng.",
        experienceEyebrow: "Khoảnh khắc đáng nhớ",
        experienceTitle: "Những trải nghiệm không thể bỏ lỡ",
        expPool: "Hồ bơi vô cực", expSpa: "Spa thư giãn", expDining: "Ẩm thực tinh hoa", expBeach: "Bãi biển riêng tư",
        statsRooms: "Phòng nghỉ", statsDestinations: "Điểm đến", statsGuests: "Khách phục vụ", statsSupport: "Hỗ trợ",
        articlesEyebrow: "Cẩm nang du lịch",
        articlesTitle: "Khám phá thêm về điểm đến của bạn",
        articleRead: "Đọc thêm →",
        article1Title: "Mùa hè tại Nha Trang – top trải nghiệm không thể bỏ lỡ",
        article1Desc: "Từ lặn biển đến thưởng thức hải sản tươi sống, Nha Trang là điểm đến lý tưởng cho mùa hè.",
        article2Title: "Đà Nẵng – Thành phố đáng sống nhất Việt Nam",
        article2Desc: "Khám phá Bà Nà Hills, cầu Vàng và những resort đẳng cấp bên bờ biển Mỹ Khê.",
        article3Title: "Bí quyết chọn phòng khách sạn hoàn hảo",
        article3Desc: "Hướng dẫn chi tiết giúp bạn chọn đúng loại phòng phù hợp với nhu cầu và ngân sách.",
        ctaTitle: "Sẵn sàng cho kỳ nghỉ tiếp theo?",
        ctaBody: "Đặt phòng ngay để nhận ưu đãi tốt nhất từ hệ thống khách sạn đẳng cấp trên toàn quốc.",
        ctaButton: "Khám phá ngay"
      }
    : {
        eyebrow: "Global Hotel Reservation Engine",
        heroTitle: "Your dream vacation\nstarts here",
        heroBody: "Discover hundreds of premium hotels and resorts across Vietnam. Easy booking, perfect experiences.",
        searchCta: "Find a room",
        curated: "Featured picks",
        curatedTitle: "A few standout stays",
        curatedBody: "Compare capacity, price, and key amenities at a glance.",
        fromPrice: "Starting from",
        viewDetail: "View details",
        viewAll: "View all hotels →",
        servicesEyebrow: "World-class services",
        servicesTitle: "Premium experiences at every destination",
        serviceSpa: "Spa & Wellness", serviceSpaDesc: "Rejuvenate with 5-star spa treatments.",
        serviceDining: "Fine Dining", serviceDiningDesc: "Cuisine crafted by top chefs.",
        servicePool: "Pool & Beach", servicePoolDesc: "Infinity pools and private beaches.",
        serviceTransfer: "Airport Transfer", serviceTransferDesc: "Convenient, punctual pickup service.",
        serviceGym: "Modern Fitness", serviceGymDesc: "International-standard equipment.",
        serviceConcierge: "24/7 Support", serviceConciergeDesc: "Concierge always at your service.",
        experienceEyebrow: "Unforgettable moments",
        experienceTitle: "Experiences you can't miss",
        expPool: "Infinity Pools", expSpa: "Relaxing Spa", expDining: "Gourmet Dining", expBeach: "Private Beach",
        statsRooms: "Rooms", statsDestinations: "Destinations", statsGuests: "Guests served", statsSupport: "Support",
        articlesEyebrow: "Travel guide",
        articlesTitle: "Discover more about your destination",
        articleRead: "Read more →",
        article1Title: "Summer in Nha Trang – top experiences you can't miss",
        article1Desc: "From snorkeling to fresh seafood, Nha Trang is the ideal summer destination.",
        article2Title: "Da Nang – Vietnam's most livable city",
        article2Desc: "Explore Ba Na Hills, Golden Bridge and world-class beachfront resorts.",
        article3Title: "How to choose the perfect hotel room",
        article3Desc: "A detailed guide to picking the right room type for your needs and budget.",
        ctaTitle: "Ready for your next getaway?",
        ctaBody: "Book today for the best rates at premium hotels nationwide.",
        ctaButton: "Explore now"
      };

  useEffect(() => {
    const loadFeatured = async () => {
      setFeaturedLoading(true);
      try {
        const defaults = getDefaultStayPeriod();
        const params = new URLSearchParams({ guests: "2", rooms: "1", checkInDate: defaults.checkInDate, checkOutDate: defaults.checkOutDate });
        const response = await fetch(`/api/stays/search?${params.toString()}`, { cache: "no-store" });
        const data = (await response.json()) as StaySearchResult[];
        setFeatured(Array.isArray(data) ? data.slice(0, 3) : []);
      } catch {
        setFeatured([]);
      } finally {
        setFeaturedLoading(false);
      }
    };

    const loadHpConfig = async () => {
      try {
        const r = await fetch("/api/homepage-config", { cache: "no-store" });
        if (r.ok) { const d = await r.json(); if (d) setHpConfig(d); }
      } catch { /* use defaults */ }
    };

    loadFeatured();
    loadHpConfig();
  }, []);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.95),_rgba(234,245,242,0.9)_42%,_#d6e7e2_100%)] text-slate-900">
      <TopBar />

      {/* Hero */}
      <AdaptiveImageOverlay
          src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1800&q=82"
          alt="Global Hotel"
          className="relative isolate min-h-[62vh] overflow-hidden"
          sampleRegion="left"
          overlayVariant="hero"
        >
          {(tone) => (
            <div className="relative mx-auto flex min-h-[62vh] max-w-7xl items-center px-6 py-20 lg:px-10">
              <div className="max-w-2xl">
                <div className={`inline-flex h-16 w-16 items-center justify-center rounded-2xl border text-xl font-semibold backdrop-blur ${tone.badgeClassName}`}>
                  GH
                </div>
                <p className={`mt-8 text-sm uppercase tracking-[0.45em] ${tone.accentClassName}`}>{copy.eyebrow}</p>
                <h1 className={`mt-4 whitespace-pre-line text-5xl font-semibold leading-tight lg:text-6xl ${tone.textClassName}`}>{copy.heroTitle}</h1>
                <p className={`mt-5 max-w-xl text-lg leading-8 ${tone.mutedTextClassName}`}>{copy.heroBody}</p>
                <Link
                  href="/search"
                  className={`mt-8 inline-flex rounded-full px-8 py-4 text-base font-semibold shadow-[0_16px_40px_rgba(0,0,0,0.15)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_rgba(0,0,0,0.2)] ${
                    tone.textTone === "dark" ? "bg-slate-950 text-white" : "bg-white text-slate-950"
                  }`}
                >
                  {copy.searchCta}
                </Link>
              </div>
            </div>
          )}
      </AdaptiveImageOverlay>

      {/* Featured stays */}
      {!featuredLoading && featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-14 lg:px-10">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-[#0f766e]">{copy.curated}</p>
              <h2 className="mt-2 text-3xl font-semibold text-slate-950">{copy.curatedTitle}</h2>
            </div>
            <Link href="/hotels" className="text-sm font-semibold text-[#0f766e] transition hover:underline">{copy.viewAll}</Link>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {featured.map((stay) => (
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
                  <div className="mt-5 flex flex-wrap gap-2">
                    {(stay.tags ?? []).slice(0, 3).map((tag) => (
                      <span key={`${stay.hotelId}-tag-${tag}`} className="rounded-full bg-[#ecfeff] px-3 py-1 text-xs font-semibold text-[#0f766e]">
                        {formatHotelTag(tag, language)}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{copy.fromPrice}</p>
                      <p className="mt-2 text-xl font-semibold text-slate-950">{formatCurrency(stay.startingRate, language)}</p>
                    </div>
                    <Link
                      href={`/stays/${stay.hotelId}`}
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
      )}

      {/* Services */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">
        <div className="text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-[#0f766e]">{copy.servicesEyebrow}</p>
          <h2 className="mt-3 text-3xl font-semibold text-slate-950 sm:text-4xl">{copy.servicesTitle}</h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(hpConfig?.services ?? [
            { icon: "🧖", nameVi: copy.serviceSpa, nameEn: copy.serviceSpa, descVi: copy.serviceSpaDesc, descEn: copy.serviceSpaDesc, gradient: "from-teal-50 to-cyan-50", border: "border-teal-200", iconBg: "bg-teal-100" },
            { icon: "🍽️", nameVi: copy.serviceDining, nameEn: copy.serviceDining, descVi: copy.serviceDiningDesc, descEn: copy.serviceDiningDesc, gradient: "from-amber-50 to-orange-50", border: "border-amber-200", iconBg: "bg-amber-100" },
            { icon: "🏊", nameVi: copy.servicePool, nameEn: copy.servicePool, descVi: copy.servicePoolDesc, descEn: copy.servicePoolDesc, gradient: "from-sky-50 to-blue-50", border: "border-sky-200", iconBg: "bg-sky-100" },
            { icon: "✈️", nameVi: copy.serviceTransfer, nameEn: copy.serviceTransfer, descVi: copy.serviceTransferDesc, descEn: copy.serviceTransferDesc, gradient: "from-violet-50 to-purple-50", border: "border-violet-200", iconBg: "bg-violet-100" },
            { icon: "💪", nameVi: copy.serviceGym, nameEn: copy.serviceGym, descVi: copy.serviceGymDesc, descEn: copy.serviceGymDesc, gradient: "from-rose-50 to-pink-50", border: "border-rose-200", iconBg: "bg-rose-100" },
            { icon: "🔔", nameVi: copy.serviceConcierge, nameEn: copy.serviceConcierge, descVi: copy.serviceConciergeDesc, descEn: copy.serviceConciergeDesc, gradient: "from-indigo-50 to-blue-50", border: "border-indigo-200", iconBg: "bg-indigo-100" },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ]).map((s: any, i: number) => (
            <div key={i} className={`group rounded-[2rem] border ${s.border} bg-gradient-to-br ${s.gradient} p-6 transition hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(15,23,42,0.1)]`}>
              <div className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl text-2xl ${s.iconBg}`}>{s.icon}</div>
              <h3 className="mt-4 text-lg font-semibold text-slate-950">{language === "vi" ? s.nameVi : s.nameEn}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">{language === "vi" ? s.descVi : s.descEn}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Experience Gallery */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">
        <div className="text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-[#0f766e]">{copy.experienceEyebrow}</p>
          <h2 className="mt-3 text-3xl font-semibold text-slate-950 sm:text-4xl">{copy.experienceTitle}</h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
          <AdaptiveImageOverlay
            src="https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80"
            alt=""
            className="group relative overflow-hidden rounded-[2rem] sm:col-span-2 lg:row-span-2"
            imageClassName="h-full min-h-[300px] w-full object-cover transition duration-700 group-hover:scale-105"
          >
            {(tone) => (
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <p className={`text-xl font-semibold ${tone.textClassName}`}>{copy.expPool}</p>
              </div>
            )}
          </AdaptiveImageOverlay>
          <AdaptiveImageOverlay
            src="https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=800&q=80"
            alt=""
            className="group relative overflow-hidden rounded-[2rem]"
            imageClassName="h-full min-h-[200px] w-full object-cover transition duration-700 group-hover:scale-105"
          >
            {(tone) => (
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <p className={`font-semibold ${tone.textClassName}`}>{copy.expSpa}</p>
              </div>
            )}
          </AdaptiveImageOverlay>
          <AdaptiveImageOverlay
            src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80"
            alt=""
            className="group relative overflow-hidden rounded-[2rem]"
            imageClassName="h-full min-h-[200px] w-full object-cover transition duration-700 group-hover:scale-105"
          >
            {(tone) => (
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <p className={`font-semibold ${tone.textClassName}`}>{copy.expDining}</p>
              </div>
            )}
          </AdaptiveImageOverlay>
          <AdaptiveImageOverlay
            src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80"
            alt=""
            className="group relative overflow-hidden rounded-[2rem]"
            imageClassName="h-full min-h-[200px] w-full object-cover transition duration-700 group-hover:scale-105"
          >
            {(tone) => (
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <p className={`font-semibold ${tone.textClassName}`}>{copy.expBeach}</p>
              </div>
            )}
          </AdaptiveImageOverlay>
          <AdaptiveImageOverlay
            src="https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80"
            alt=""
            className="group relative overflow-hidden rounded-[2rem]"
            imageClassName="h-full min-h-[200px] w-full object-cover transition duration-700 group-hover:scale-105"
          >
            {(tone) => (
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <p className={`font-semibold ${tone.textClassName}`}>{language === "vi" ? "Phòng nghỉ sang trọng" : "Luxury Suites"}</p>
              </div>
            )}
          </AdaptiveImageOverlay>
        </div>
      </section>

      {/* Stats */}
      <AdaptiveImageOverlay
        src="https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&w=1800&q=80"
        alt=""
        className="relative overflow-hidden"
        overlayVariant="full"
        sampleRegion="center"
      >
        {(tone) => (
          <div className="relative mx-auto grid max-w-7xl gap-8 px-6 py-20 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
            {(hpConfig?.stats ?? [
              { value: "500+", labelVi: copy.statsRooms, labelEn: copy.statsRooms },
              { value: "50+", labelVi: copy.statsDestinations, labelEn: copy.statsDestinations },
              { value: "10K+", labelVi: copy.statsGuests, labelEn: copy.statsGuests },
              { value: "24/7", labelVi: copy.statsSupport, labelEn: copy.statsSupport },
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ]).map((stat: any, i: number) => (
              <div key={i} className="text-center">
                <div className={`text-5xl font-semibold lg:text-6xl ${tone.textClassName}`}>{stat.value}</div>
                <div className={`mt-3 text-sm uppercase tracking-[0.3em] ${tone.accentClassName}`}>{language === "vi" ? stat.labelVi : stat.labelEn}</div>
              </div>
            ))}
          </div>
        )}
      </AdaptiveImageOverlay>

      {/* Articles */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
        <div className="text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-[#0f766e]">{copy.articlesEyebrow}</p>
          <h2 className="mt-3 text-3xl font-semibold text-slate-950 sm:text-4xl">{copy.articlesTitle}</h2>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {(hpConfig?.articles ?? [
            { imageUrl: "https://images.unsplash.com/photo-1559628233-100c798642d4?auto=format&fit=crop&w=800&q=80", titleVi: copy.article1Title, titleEn: copy.article1Title, descVi: copy.article1Desc, descEn: copy.article1Desc, tag: "Nha Trang" },
            { imageUrl: "https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=800&q=80", titleVi: copy.article2Title, titleEn: copy.article2Title, descVi: copy.article2Desc, descEn: copy.article2Desc, tag: "Đà Nẵng" },
            { imageUrl: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80", titleVi: copy.article3Title, titleEn: copy.article3Title, descVi: copy.article3Desc, descEn: copy.article3Desc, tag: "Guide" },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ]).map((a: any, i: number) => (
            <article key={i} className="group overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_16px_48px_rgba(15,23,42,0.06)] transition hover:-translate-y-1 hover:shadow-[0_24px_64px_rgba(15,23,42,0.12)]">
              <AdaptiveImageOverlay
                src={a.imageUrl}
                alt=""
                className="relative h-52 overflow-hidden"
                imageClassName="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                overlayVariant="none"
                sampleRegion="full"
              >
                {(tone) => (
                  <span className={`absolute left-4 top-4 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur ${tone.badgeClassName}`}>
                    {a.tag}
                  </span>
                )}
              </AdaptiveImageOverlay>
              <div className="p-6">
                <h3 className="text-lg font-semibold leading-7 text-slate-950">{language === "vi" ? a.titleVi : a.titleEn}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{language === "vi" ? a.descVi : a.descEn}</p>
                <p className="mt-4 text-sm font-semibold text-[#0f766e]">{copy.articleRead}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-20 lg:px-10">
        <div className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#0f172a,#1e3a5f,#0f766e)] px-8 py-16 text-center text-white shadow-[0_30px_90px_rgba(15,23,42,0.25)] sm:px-16 sm:py-20">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/5" />
          <div className="absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-white/5" />
          <div className="relative">
            <h2 className="text-3xl font-semibold sm:text-4xl">{language === "vi" ? (hpConfig?.cta?.titleVi ?? copy.ctaTitle) : (hpConfig?.cta?.titleEn ?? copy.ctaTitle)}</h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-white/75">{language === "vi" ? (hpConfig?.cta?.bodyVi ?? copy.ctaBody) : (hpConfig?.cta?.bodyEn ?? copy.ctaBody)}</p>
            <Link href="/search" className="mt-8 inline-flex rounded-full bg-white px-8 py-4 text-sm font-semibold text-slate-950 shadow-[0_16px_40px_rgba(0,0,0,0.15)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_rgba(0,0,0,0.2)]">
              {language === "vi" ? (hpConfig?.cta?.buttonVi ?? copy.ctaButton) : (hpConfig?.cta?.buttonEn ?? copy.ctaButton)}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
