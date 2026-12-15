import { Suspense } from "react";
import { notFound } from "next/navigation";
import EnTete from "@/app/components/EnTete";
import Messagerie from "@/app/components/Messagerie";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Une conversation ouverte. La base refuse toute conversation dont je ne suis pas l'un des deux participants.
export default function PageConversation({ params }: PageProps<"/messagerie/[id]">) {
  return (
    <>
      <EnTete chemin={[{ texte: "Messagerie", href: "/messagerie" }, { texte: "Conversation" }]} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-6">
        <h1 className="sr-only">Messagerie</h1>
        <Suspense fallback={<p className="mt-4 text-noir/60">Chargement de la conversation…</p>}>
          <Conversation params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function Conversation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  return <Messagerie selection={id} />;
}
