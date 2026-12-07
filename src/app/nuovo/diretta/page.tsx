import { PublicChrome } from "../Chrome";
import { LargeTitle } from "../LargeTitle";
import { NuovaDiretta } from "./NuovaDiretta";

export const metadata = { title: "Diretta" };

/** Pagina Diretta 2.0: stesso video, stesso punteggio, stessa logica di /diretta (sposta solo l'aspetto). */
export default function DirettaNuova() {
  return (
    <>
      <PublicChrome />
      <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
        <LargeTitle title="Diretta" eyebrow="Volley Lignano" />
        <NuovaDiretta />
      </main>
    </>
  );
}
