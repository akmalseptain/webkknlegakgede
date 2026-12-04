import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Pixelify_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const pixelifySans = Pixelify_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-pixel",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: "KKN 03 Lebakgede | Portal Edukasi & Koordinasi RW 08 sampai RW 11",
  description:
    "Portal edukasi dan koordinasi Kelompok 3 KKN Kelurahan Lebakgede UNIKOM: jadwal kelas warga, penanggung jawab RW 08 hingga RW 11, struktur tim, serta arsip dokumentasi Google Drive.",
  icons: {
    icon: `${basePath}/unikom-logo-2025.png`,
  },
};

const themeInitScript = `(function(){try{var saved=localStorage.getItem("kkn-theme");if(saved==="light"||saved==="dark"){document.documentElement.setAttribute("data-theme",saved);return;}if(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches){document.documentElement.setAttribute("data-theme","dark");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-theme="light"
      className={`${inter.variable} ${pixelifySans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased">
        <a href="#main-content" className="skip-link">
          Lewati ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
