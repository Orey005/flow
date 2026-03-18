import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PipelineProvider } from "@/hooks/usePipeline";
import PipelineStepper from "@/components/layout/PipelineStepper";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Flow — Photography Pipeline",
  description: "E-commerce image optimization pipeline",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen`}>
        <PipelineProvider>
          <PipelineStepper />
          <main className="max-w-7xl mx-auto px-6 py-8">
            {children}
          </main>
        </PipelineProvider>
      </body>
    </html>
  );
}
