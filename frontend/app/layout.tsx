// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
import type { Metadata } from "next";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Global Hotel Reservation Engine",
  description: "Nền tảng đặt phòng khách sạn | Hotel reservation platform built with Next.js, Spring Boot, SQL Server, and MongoDB."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#f5fbfa] text-slate-900 antialiased">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
