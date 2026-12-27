import type { Metadata } from "next";
import { assetUrl } from "@/lib/assets";
import "./globals.css";

const SITE_URL = "https://dhruvtutorials.github.io/Dhruv_rana_portfolio/";
const SITE_TITLE = "Dhruv Rana · WordPress & Shopify Full-Stack Developer";
const SITE_DESCRIPTION =
  "Portfolio of Dhruv Rana — MCA Student, WordPress & Shopify Full-Stack Developer (Python, Django, PHP, MySQL) based in Surat, Gujarat. 29+ live client websites & engineering systems.";

export const metadata: Metadata = {
  metadataBase: new URL("https://dhruvtutorials.github.io"),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: [
    "Dhruv Rana",
    "WordPress Developer",
    "Shopify Developer",
    "Full-Stack Developer",
    "Python Django Developer",
    "PHP MySQL",
    "WooCommerce",
    "Surat Web Developer",
    "Dhruv Rana Portfolio",
  ],
  authors: [{ name: "Dhruv Rana", url: SITE_URL }],
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Dhruv Rana Portfolio",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_IN",
    images: [
      {
        url: assetUrl("/images/og-cover.png"),
        width: 1200,
        height: 630,
        alt: "Dhruv Rana — WordPress & Shopify Full-Stack Developer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [assetUrl("/images/og-cover.png")],
  },
  icons: {
    icon: assetUrl("/images/favicon.png"),
    shortcut: assetUrl("/images/favicon.png"),
    apple: assetUrl("/images/favicon.png"),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href={assetUrl("/images/favicon.png")} type="image/png" />
        <link rel="apple-touch-icon" href={assetUrl("/images/favicon.png")} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@500&family=JetBrains+Mono:wght@400;500;700&family=UnifrakturMaguntia&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
