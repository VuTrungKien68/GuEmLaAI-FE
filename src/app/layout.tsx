import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HoaLacRiviu - Review Quán ăn khắp Việt Nam",
  description:
    "Khám phá và chia sẻ những trải nghiệm ẩm thực tuyệt vời khắp Việt Nam",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body
        className="antialiased"
        style={{
          fontFamily: '"Segoe UI", system-ui, -apple-system, sans-serif',
        }}
        suppressHydrationWarning={true}
      >
        {children}
      </body>
    </html>
  );
}
