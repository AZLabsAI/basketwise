import type { Metadata, Viewport } from "next";
import { Google_Sans_Flex } from "next/font/google";
import "./globals.css";

const font = Google_Sans_Flex({ subsets: ["latin"], display: "swap", variable: "--font-google-sans" });

const description =
  "Plan seven dinners, set your budget, and see which supermarket is cheapest, using real shelf prices in the US, UK and South Africa.";

export const metadata: Metadata = {
  metadataBase: new URL("https://basketwise.azlabs.ai"),
  title: "Basketwise — a week of dinners, priced at real supermarkets",
  description,
  openGraph: { title: "Basketwise", description, url: "/", siteName: "Basketwise", type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f5f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c0f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${font.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
