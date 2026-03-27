import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Your Operations Hub",
  description: "Monitor your AI agents and manage requests",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
