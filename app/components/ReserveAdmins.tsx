import { textes } from "@/lib/i18n/serveur";

// Message pour un étudiant qui arrive sur une page de gestion des événements sans être administrateur.
export default async function ReserveAdmins() {
  const t = (await textes()).evenements;
  return (
    <div className="rounded-[28px] border border-dashed border-noir/40 p-8 text-center">
      <p className="font-manuscrit text-3xl text-rouge">{t.reserveAdmins}</p>
      <p className="mt-2 text-noir/70">{t.reserveAdminsTexte}</p>
    </div>
  );
}
