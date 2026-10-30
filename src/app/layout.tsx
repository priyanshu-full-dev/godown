import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Godown - Warehouse & Inventory Management",
  description: "Warehouse management, inventory, and staff attendance system.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
