import type { Metadata } from "next";
import { assetUrl } from "@/lib/assets";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dhruv Rana · WordPress & Shopify Full-Stack Developer",
  description:
    "Portfolio of Dhruv Rana — MCA Student, WordPress & Shopify Full-Stack Developer (Python, Django, PHP, MySQL) based in Surat, Gujarat.",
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
