import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { contarAbiertos } from "@/lib/queries";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Recorridas · INOCUO",
  description: "Recorridas de Antártico Ice SRL. INOCUO, Consultora de Alimentos.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const abiertos = await contarAbiertos();
  return (
    <html lang="es">
      <body>
        <header className="site-header no-print">
          <div className="header-inner">
            <Link className="brand" href="/">
              <img src="/inocuo-logo-claro.png" alt="INOCUO, Consultora de Alimentos" />
            </Link>
            <nav className="nav">
              <Link href="/">Recorridas</Link>
              <Link href="/seguimiento">Seguimiento{abiertos > 0 ? ` (${abiertos})` : ""}</Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
