import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Godown - Interior Design & Raw Material Dashboard",
  description: "Advanced Sales, Billing, Inventory, and Shipment management dashboard for PVC boards and raw materials.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="glow-bg">
          <div className="glow-orb orb-1"></div>
          <div className="glow-orb orb-2"></div>
          <div className="glow-orb orb-3"></div>
        </div>
        {children}
      </body>
    </html>
  );
}
