import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SisaBaik",
  description: "Donasi surplus makanan warung & kantin, diukur dalam kg",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* TODO(I6) bungkus children dengan <AppShell> (header + BottomNav per peran) */}
      {/* TODO(I6) bungkus children dengan <AppShell> (header + BottomNav per peran) */}
      {/* TODO(I6) bungkus children dengan <AppShell> (header + BottomNav per peran) */}
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
