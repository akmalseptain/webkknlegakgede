import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kelompok 3 KKN Lebakgede | Portal Koordinasi RW 08 sampai RW 11",
  description:
    "Portal informasi resmi Kelompok 3 KKN Kelurahan Lebakgede: pembagian penanggung jawab RW 08 hingga RW 11, struktur pengurus, jadwal kelas, dan arsip dokumentasi.",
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
      className={`${fraunces.variable} ${plusJakarta.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Lewati ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
