import { Suspense } from "react";
import Link from "next/link";
import BoutonPublier from "@/app/components/BoutonPublier";
import BoutonSupprimer from "@/app/components/BoutonSupprimer";
import CarteAnnonce, { COLONNES_ANNONCE, type Annonce } from "@/app/components/CarteAnnonce";
import CarteDemande from "@/app/components/CarteDemande";
import ChoixAvatar from "@/app/components/ChoixAvatar";
import EditeurCompetences from "@/app/components/EditeurCompetences";
import EditeurExperiences from "@/app/components/EditeurExperiences";
import FormulaireProfil from "@/app/components/FormulaireProfil";
import EnTete from "@/app/components/EnTete";
import { lienPhoto } from "@/app/components/FicheProfil";
import type { Demande } from "@/lib/demandes";
import { COLONNES_EXPERIENCE, type Experience } from "@/lib/profil";
import { exigerConnexion } from "@/lib/supabase/connexion";

// « Modifier le profil » : page enfant de « Profil », réservée à la personne connectée (ce sont toujours SES infos).
// Le profil public, lui, est sur /profil (et /profil/[id] pour les autres).
export default function ModifierProfil() {
  return (
    <>
      <EnTete />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-4">
        <Suspense fallback={<p className="text-noir/60">Chargement de ton profil…</p>}>
          <ContenuProfil />
        </Suspense>
      </main>
    </>
  );
}

async function ContenuProfil() {
  const { supabase, id } = await exigerConnexion();

  const [
    { data: publics },
    { data: prives },
    { data: mesAnnonces },
    { data: recues },
    { data: envoyees },
    { data: mesCompetences },
    { data: mesExperiences },
  ] = await Promise.all([
    supabase.from("profils_publics").select("prenom, alternance, alternance_entreprise, alternance_poste, formation, campus, a_propos, personnage, accessoire, photo").eq("id", id).single(),
    supabase.from("profils_prives").select("nom, email, telephone, adresse").eq("id", id).single(),
    supabase
      .from("annonces")
      .select(COLONNES_ANNONCE)
      .eq("auteur", id)
      .order("cree_le", { ascending: false })
      .overrideTypes<Annonce[], { merge: false }>(),
    supabase.rpc("mes_demandes_recues"),
    supabase.rpc("mes_demandes_envoyees"),
    supabase.from("competences").select("libelle").eq("utilisateur", id).order("cree_le").order("libelle"),
    supabase
      .from("experiences")
      .select(COLONNES_EXPERIENCE)
      .eq("utilisateur", id)
      .order("cree_le", { ascending: false })
      .overrideTypes<Experience[], { merge: false }>(),
  ]);

  // Les deux fonctions de la base renvoient des lignes au format Demande (voir 003_demandes.sql).
  const photo = await lienPhoto(supabase, publics?.photo ?? null);

  const demandesRecues = (recues ?? []) as Demande[];
  const demandesEnvoyees = (envoyees ?? []) as Demande[];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/profil" className="text-sm font-semibold underline underline-offset-4 hover:text-rouge">
            ← Mon profil
          </Link>
          <h1 className="mt-2 font-titres text-5xl uppercase">Modifier le profil</h1>
        </div>
        <Link
          href="/profil"
          className="border border-noir px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white"
        >
          Voir mon profil public
        </Link>
      </div>
      <p className="mt-2 font-manuscrit text-3xl text-rouge">seulement toi vois cette page.</p>

      <section id="profil-public" className="mt-8 scroll-mt-6 rounded-[28px] bg-lavande p-7">
        <h2 className="font-titres text-3xl uppercase">Mon profil public</h2>
        <p className="mt-1 text-sm text-noir/80">
          Visible par les étudiants connectés, avec ton prénom. Tout est facultatif. Jamais de coordonnées ici : elles
          restent privées jusqu&apos;à ton accord.
        </p>
        <ChoixAvatar
          id={id}
          prenom={publics?.prenom ?? ""}
          photo={publics?.photo ?? null}
          lienPhoto={photo}
          personnage={publics?.personnage ?? null}
          accessoire={publics?.accessoire ?? null}
        />
        <FormulaireProfil
          id={id}
          initial={{
            alternance: publics?.alternance ?? false,
            entreprise: publics?.alternance_entreprise ?? "",
            poste: publics?.alternance_poste ?? "",
            formation: publics?.formation ?? "",
            campus: publics?.campus ?? "",
            a_propos: publics?.a_propos ?? "",
          }}
        />
      </section>

      <section id="mes-informations" className="mt-12 scroll-mt-6 rounded-[28px] bg-gris p-7">
        <h2 className="font-titres text-2xl uppercase">
          Mes informations
          <span className="ml-2 rounded-full bg-noir px-2 py-0.5 align-middle font-sans text-xs font-semibold normal-case tracking-normal text-white">
            🔒 Visibles seulement par toi
          </span>
        </h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <Info nom="Prénom · visible par tous" valeur={publics?.prenom} />
          <Info nom="Nom · jamais partagé" valeur={prives?.nom} />
          <Info nom="E-mail · partagé si tu acceptes une demande" valeur={prives?.email} />
          <Info nom="Téléphone · partagé si tu acceptes une demande" valeur={prives?.telephone} />
          <Info nom="Adresse · jamais partagée" valeur={prives?.adresse} />
        </dl>
      </section>

      <section id="mes-competences" className="mt-12 scroll-mt-6 rounded-[28px] bg-jaune/50 p-7">
        <h2 className="font-titres text-3xl uppercase">Mes compétences</h2>
        <p className="mt-1 text-sm text-noir/80">
          Visibles par les étudiants connectés, avec ton prénom. Jamais tes coordonnées.
        </p>
        <EditeurCompetences
          actuelles={(mesCompetences ?? []).map((c) => c.libelle)}
          nombreExperiences={mesExperiences?.length ?? 0}
        />
      </section>

      <section id="mes-experiences" className="mt-12 scroll-mt-6 rounded-[28px] bg-rose p-7">
        <h2 className="font-titres text-3xl uppercase">Mes expériences</h2>
        <p className="mt-1 text-sm text-noir/80">
          Astuce : « Remplir avec mon CV », dans{" "}
          <a href="#mes-competences" className="font-semibold underline underline-offset-4 hover:text-rouge">
            Mes compétences
          </a>
          , te propose aussi tes expériences.
        </p>
        <EditeurExperiences experiences={mesExperiences ?? []} />
      </section>

      <section id="demandes-recues" className="mt-12 scroll-mt-6">
        <h2 className="font-titres text-3xl uppercase">Demandes reçues</h2>
        <p className="mt-1 text-sm text-noir/70">
          Si tu acceptes, vous voyez chacun le téléphone et l&apos;e-mail de l&apos;autre. Si tu refuses, la personne
          n&apos;est pas prévenue.
        </p>
        {demandesRecues.length ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {demandesRecues.map((demande) => (
              <CarteDemande key={demande.id} demande={demande} recue />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-noir/70">Aucune demande reçue pour l&apos;instant.</p>
        )}
      </section>

      <section id="demandes-envoyees" className="mt-12 scroll-mt-6">
        <h2 className="font-titres text-3xl uppercase">Demandes envoyées</h2>
        {demandesEnvoyees.length ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {demandesEnvoyees.map((demande) => (
              <CarteDemande key={demande.id} demande={demande} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-noir/70">
            Tu n&apos;as pas encore demandé de contact.{" "}
            <Link href="/annonces" className="font-semibold underline underline-offset-4 hover:text-rouge">
              Voir les annonces
            </Link>
          </p>
        )}
      </section>

      <section id="mes-annonces" className="mt-12 scroll-mt-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-titres text-3xl uppercase">Mes annonces</h2>
          <BoutonPublier />
        </div>
        {mesAnnonces?.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {mesAnnonces.map((annonce) => (
              <CarteAnnonce key={annonce.id} annonce={{ ...annonce, lienPhoto: photo }}>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    href={`/annonces/${annonce.id}/modifier`}
                    className="border border-noir px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white"
                  >
                    Modifier
                  </Link>
                  <BoutonSupprimer id={annonce.id} titre={annonce.titre} />
                </div>
              </CarteAnnonce>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-noir/70">Tu n&apos;as pas encore publié d&apos;annonce.</p>
        )}
      </section>
    </>
  );
}

function Info({ nom, valeur }: { nom: string; valeur?: string | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-noir/60">{nom}</dt>
      <dd className="mt-0.5">{valeur ?? "—"}</dd>
    </div>
  );
}

