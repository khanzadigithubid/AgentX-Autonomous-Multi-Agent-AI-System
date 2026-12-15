import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";

export const metadata: Metadata = {
  title: "AgentX – Autonomous Multi-Agent AI System",
  description: "A production-grade multi-agent AI platform for autonomous task execution",
  keywords: ["AI", "Multi-Agent", "LangGraph", "Autonomous AI", "AgentX"],
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-[#0a0a1a] text-white antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
