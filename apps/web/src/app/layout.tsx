import type { Metadata } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "DocBot AI - Enterprise Chatbots Powered by Azure AI",
  description: "Build custom AI chatbots trained on your company documents. No coding required. Powered by Azure AI & GPT-4.",
  keywords: ["AI", "Chatbot", "RAG", "Azure", "Document AI", "GPT-4", "Enterprise", "SaaS"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <body className={`${manrope.variable} ${spaceGrotesk.variable} min-h-screen bg-background font-sans text-foreground antialiased`}>
        <Providers>
          <div className="relative isolate min-h-screen overflow-x-hidden">
            {children}
          </div>
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}

