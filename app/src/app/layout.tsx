import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "@/app/globals.css";
import { Toaster } from "sonner";
import { QueryClientProvider } from "@/components/providers/query-client-provider";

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
        <QueryClientProvider>{children}</QueryClientProvider>
        <Suspense fallback={null}>
          <Toaster richColors />
        </Suspense>
      </body>
    </html>
  );
}
