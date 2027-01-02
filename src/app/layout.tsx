import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { cookies } from "next/headers";

import { THEME_COOKIE, themeOf } from "@/domain/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SIRAMA",
    template: "%s · SIRAMA",
  },
  description: "Sistem Informasi Rak, Aset & Maintenance",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

/**
 * Tema dari cookie ditulis sebagai data-theme di <html> (PR 17), sehingga halaman pertama sudah
 * berwarna benar. Pilihan tema di browser mengganti atribut ini langsung (lib/use-theme.ts).
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const theme = themeOf((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html
      lang="id"
      data-theme={theme}
      className={`${GeistSans.variable} ${GeistMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
