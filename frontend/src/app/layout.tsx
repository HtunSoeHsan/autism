import type { Metadata } from "next";
import "./globals.css";
import { SensoryProvider } from "@/context/SensoryContext";

export const metadata: Metadata = {
  title: "AI Virtual Companion for Autism Support",
  description: "Sensory-friendly companion assistant offering real-time speech interaction, air drawing canvas, and caregiver meltdown mitigation dashboard.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="my">
      <body>
        <SensoryProvider>
          {children}
        </SensoryProvider>
      </body>
    </html>
  );
}
