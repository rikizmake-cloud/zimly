import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zimly — השכרת נופש בישראל",
  description: "פלטפורמה חכמה לניהול דירות נופש — הזמנות, חוזים, תשלומים ועוד",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body className="antialiased">{children}</body>
    </html>
  );
}
