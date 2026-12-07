/** Mentre una schermata si carica: scheletri al posto dei contenuti (stile iOS), mai una pagina vuota. */
export default function Loading() {
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 76 }} aria-busy="true" aria-label="Caricamento">
      <div className="lg-skel" style={{ height: 44, width: "55%" }} />
      <div className="lg-skel" style={{ height: 170, borderRadius: 28 }} />
      <div className="lg-skel" style={{ height: 120, borderRadius: 20 }} />
      <div className="lg-skel" style={{ height: 120, borderRadius: 20 }} />
    </main>
  );
}
