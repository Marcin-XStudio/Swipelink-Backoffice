import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "@/app/globals.css";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "Swipelink Backoffice",
  description: "Swipelink admin backoffice",
};

export const viewport: Viewport = {
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased w-full">
        {children}
        <Suspense fallback={null}>
          <Toaster richColors />
          <SpeedInsights />
        </Suspense>
      </body>
    </html>
  );
}
