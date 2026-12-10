import type { Metadata, Viewport } from "next";
import { LOVE_STORY_CONFIG, STORY_PALETTE } from "@/config/loveStoryConfig";
import "./globals.css";

export const metadata: Metadata = {
  title: LOVE_STORY_CONFIG.metadata.title,
  description: LOVE_STORY_CONFIG.metadata.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: STORY_PALETTE.warmIvory,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;500&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
