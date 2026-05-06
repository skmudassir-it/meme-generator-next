import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Meme Generator | Browse Reddit Memes",
  description:
    "Browse the hottest memes from Reddit. View, share, and enjoy a curated gallery of the internet's funniest content.",
  keywords: ["memes", "reddit", "meme generator", "funny", "gallery"],
  openGraph: {
    title: "Meme Generator | Browse Reddit Memes",
    description: "Browse the hottest memes from Reddit.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-dark-bg text-foreground">
        {children}
      </body>
    </html>
  );
}
