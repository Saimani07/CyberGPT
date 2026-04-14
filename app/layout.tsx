// app/layout.tsx
// Root layout — sets up dark theme, providers, fonts

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/shared/providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GPTClone — AI Chat",
    template: "%s | GPTClone",
  },
  description: "A production-grade AI chat application powered by OpenAI",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased bg-[#212121] text-white`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
