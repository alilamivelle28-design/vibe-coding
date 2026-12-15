// Message pour un étudiant qui arrive sur une page de gestion des événements sans être administrateur.
export default function ReserveAdmins() {
  return (
    <div className="rounded-[28px] border border-dashed border-noir/40 p-8 text-center">
      <p className="font-manuscrit text-3xl text-rouge">réservé aux administrateurs de l&apos;école.</p>
      <p className="mt-2 text-noir/70">Les événements sont publiés par l&apos;école. Tu peux aider sur leurs tâches depuis les annonces.</p>
    </div>
  );
}
