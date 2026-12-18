import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { ViewTransitions } from "next-view-transitions";
import type { ReactNode } from "react";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  style: ["normal", "italic"],
  variable: "--font-archivo",
  display: "swap",
});

const title = "Best Kebab | Kebabs, Pizza & Burgers in Thornton-Cleveleys";
const description =
  "Best Kebab: takeaway kebabs, pizza and burgers in Thornton-Cleveleys. See the menu with prices and order online for collection or delivery.";
const siteUrl = "https://www.bestkebabandpizza.co.uk";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s | Best Kebab" },
  description,
  applicationName: "Best Kebab",
  authors: [{ name: "Best Kebab", url: siteUrl }],
  keywords: [
    "Best Kebab",
    "Best Kebab Thornton-Cleveleys",
    "takeaway in Thornton-Cleveleys",
    "Kebab takeaway Thornton-Cleveleys",
    "Pizza takeaway Thornton-Cleveleys",
    "Burgers takeaway Thornton-Cleveleys",
    "Kebab takeaway",
    "Pizza takeaway",
    "Burgers takeaway",
    "Best Kebab menu",
    "order online",
  ],
  creator: "Best Kebab",
  publisher: "Best Kebab",
  robots: { index: false, follow: false },
  category: "Food & Dining",
  classification: "Restaurant Website",
  formatDetection: { telephone: true },
  alternates: { canonical: siteUrl },
  appleWebApp: {
    capable: true,
    title: "Best Kebab",
    statusBarStyle: "default",
  },
  other: { "mobile-web-app-capable": "yes" },
  openGraph: {
    title,
    description,
    url: siteUrl,
    siteName: "Best Kebab",
    locale: "en_GB",
    type: "website",
  },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = {
  themeColor: "#06080e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <ViewTransitions>
      <html lang="en-GB" className={`${archivo.variable} antialiased`}>
        <body className="min-h-full">{children}</body>
      </html>
    </ViewTransitions>
  );
}
