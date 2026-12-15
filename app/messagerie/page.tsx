import { Suspense } from "react";
import EnTete from "@/app/components/EnTete";
import Messagerie from "@/app/components/Messagerie";

// La messagerie : une conversation par demande de contact acceptée. Réservée aux connectés.
export default function PageMessagerie() {
  return (
    <>
      <EnTete chemin={[{ texte: "Messagerie" }]} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-6">
        <h1 className="sr-only">Messagerie</h1>
        <Suspense fallback={<p className="mt-4 text-noir/60">Chargement des conversations…</p>}>
          <Messagerie />
        </Suspense>
      </main>
    </>
  );
}
