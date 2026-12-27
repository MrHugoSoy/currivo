import type { Metadata } from "next";
import { headers } from "next/headers";
import Navbar from "@/components/Navbar";
import Pricing from "@/components/Pricing";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Precios",
  description: "Tu primer CV es gratis. Plan Pro mensual que puedes cancelar cuando quieras, o Lifetime con un solo pago. CVs ilimitados para México, USA y Canadá.",
  alternates: { canonical: "https://resumika.com/precios" },
  openGraph: {
    title: "Precios — resumika",
    description: "Tu primer CV es gratis. Pro mensual o Lifetime con pago único.",
    url: "https://resumika.com/precios",
    siteName: "resumika",
    images: ["/opengraph-image"],
  },
};

export default async function PreciosPage() {
  const hdrs = await headers();
  const country = hdrs.get("x-vercel-ip-country") ?? "MX";
  const currency = country === "US" ? "USD" : country === "CA" ? "CAD" : "MXN";

  return (
    <>
      <Navbar />
      <main style={{ paddingTop: 68 }}>
        <Pricing currency={currency} asPageTitle />
      </main>
      <Footer />
    </>
  );
}
