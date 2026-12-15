import { Suspense } from "react";
import EnTete from "@/app/components/EnTete";
import Messagerie from "@/app/components/Messagerie";
import { textes } from "@/lib/i18n/serveur";

// La messagerie : une conversation par demande de contact acceptée. Réservée aux connectés.
export default async function PageMessagerie() {
  const t = await textes();
  const f = t.filAriane;
  return (
    <>
      <EnTete chemin={[{ texte: f.messagerie }]} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-6">
        <h1 className="sr-only">{f.messagerie}</h1>
        <Suspense fallback={<p className="mt-4 text-noir/60">{t.pages.chargementConversations}</p>}>
          <Messagerie />
        </Suspense>
      </main>
    </>
  );
}
