import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AKTK Target Tracker",
  description: "Monthly YouTube long-form target tracker for the AKTK network.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
