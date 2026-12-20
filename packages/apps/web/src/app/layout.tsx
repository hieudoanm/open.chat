import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenChat",
  description: "A self-hosted Slack-style team messaging workspace",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="openchat-light" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
