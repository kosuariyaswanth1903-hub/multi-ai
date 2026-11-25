import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MULTI-AI — Collective Intelligence",
  description: "A human-supervised workspace for multiple AI models and agents."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
