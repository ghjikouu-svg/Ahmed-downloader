import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "لَقطة — تنزيل فيديوهات TikTok وInstagram بأعلى جودة",
  description:
    "عاين المقاطع العامة من TikTok وInstagram قبل تنزيلها بأعلى جودة يوفّرها المصدر. بدون تسجيل دخول.",
  applicationName: "لَقطة",
  keywords: ["تنزيل فيديو", "TikTok", "Instagram", "Reels", "معاينة الفيديو"],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased">{children}</body>
    </html>
  );
}
