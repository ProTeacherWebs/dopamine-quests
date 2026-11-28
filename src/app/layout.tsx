import type { Metadata } from "next";
import { JetBrains_Mono, Nunito } from "next/font/google";
import { DopamineBurst } from "@/components/DopamineBurst";
import { TopNav } from "@/components/TopNav";
import { QuestProvider } from "@/context/QuestContext";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Дофамин-квесты — бережный СДВГ-планировщик",
  description:
    "Геймификация рутины с микропобедами без перегруза и чувства вины. Голосовой ввод и разбор задач через Gemini 3.1 Flash Lite.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${nunito.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#12141c] text-[#f3f4f8]">
        <QuestProvider>
          <TopNav />
          <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-16">
            {children}
          </main>
          <DopamineBurst />
        </QuestProvider>
      </body>
    </html>
  );
}
