import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pitstop | Hotwheels Price Tracker",
  description: "Track your favorite Hotwheels prices across Indian marketplaces.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
