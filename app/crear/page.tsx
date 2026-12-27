import Navbar from "@/components/Navbar";
import Generator from "@/components/Generator";
import EditCVLoader from "@/components/EditCVLoader";
import Footer from "@/components/Footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Crear CV",
  alternates: { canonical: "https://resumika.com/crear" },
  description: "Crea tu CV con IA en minutos: llena el formulario y obtén un formato adaptado a México, Estados Unidos o Canadá. Tu primer CV es gratis.",
};

type Props = { searchParams: Promise<{ edit?: string }> };

export default async function CrearPage({ searchParams }: Props) {
  const { edit } = await searchParams;

  return (
    <>
      <Navbar />
      <main style={{ paddingTop: 68 }}>
        {edit ? <EditCVLoader slug={edit} /> : <Generator />}
      </main>
      <Footer />
    </>
  );
}
