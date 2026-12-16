import { Suspense } from "react";
import Link from "next/link";
import BoutonPublier from "@/app/components/BoutonPublier";
import BoutonSupprimer from "@/app/components/BoutonSupprimer";
import CarteAnnonce, { COLONNES_ANNONCE, type Annonce } from "@/app/components/CarteAnnonce";
import CarteDemande from "@/app/components/CarteDemande";
import ChoixAvatar from "@/app/components/ChoixAvatar";
import EditeurCompetences from "@/app/components/EditeurCompetences";
import EditeurExperiences from "@/app/components/EditeurExperiences";
import FormulaireInfos from "@/app/components/FormulaireInfos";
import FormulaireProfil from "@/app/components/FormulaireProfil";
import EnTete from "@/app/components/EnTete";
import RelanceAnnonce from "@/app/components/RelanceAnnonce";
import { lienPhoto } from "@/app/components/FicheProfil";
import { JOURS_RAPPEL, joursAvantExpiration } from "@/lib/annonces";
import type { Demande } from "@/lib/demandes";
import { COLONNES_EXPERIENCE, type Experience } from "@/lib/profil";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

// « Modifier le profil » : page enfant de « Profil », réservée à la personne connectée (ce sont toujours SES infos).
// Le profil public, lui, est sur /profil (et /profil/[id] pour les autres).
export default async function ModifierProfil() {
  const textesSite = await textes();
  const f = textesSite.filAriane;
  return (
    <>
      <EnTete chemin={[{ texte: f.profil, href: "/profil" }, { texte: f.modifierProfil }]} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-4">
        <Suspense fallback={<p className="text-noir/60">{textesSite.pages.chargementTonProfil}</p>}>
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
    supabase.from("profils_publics").select("prenom, nom_utilisateur, alternance, alternance_entreprise, alternance_poste, formation, campus, a_propos, personnage, accessoire, photo").eq("id", id).single(),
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
  const maintenant = new Date().getTime();

  const demandesRecues = (recues ?? []) as Demande[];
  const demandesEnvoyees = (envoyees ?? []) as Demande[];
  const textesSite = await textes();
  const t = textesSite.modifierProfil;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-titres text-5xl uppercase">{t.titre}</h1>
        </div>
        <Link
          href="/profil"
          className="border border-noir px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white"
        >
          {t.voirProfilPublic}
        </Link>
      </div>
      <p className="mt-2 font-manuscrit text-3xl text-rouge">{t.accroche}</p>

      <section id="profil-public" className="mt-8 scroll-mt-6 rounded-[28px] bg-lavande p-7">
        <h2 className="font-titres text-3xl uppercase">{t.profilPublic}</h2>
        <p className="mt-1 text-sm text-noir/80">
          {t.profilPublicTexte}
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
          {t.mesInformations}
          <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-noir px-2 py-0.5 align-middle font-sans text-xs font-semibold normal-case tracking-normal text-white">
            {t.visiblesParToi}
          </span>
        </h2>
        <p className="mt-1 text-sm text-noir/80">{t.mesInformationsTexte}</p>
        <FormulaireInfos
          id={id}
          prenom={publics?.prenom ?? ""}
          email={prives?.email ?? ""}
          initial={{
            nomUtilisateur: publics?.nom_utilisateur ?? "",
            nom: prives?.nom ?? "",
            telephone: prives?.telephone ?? "",
            adresse: prives?.adresse ?? "",
          }}
        />
      </section>

      <section id="mes-competences" className="mt-12 scroll-mt-6 rounded-[28px] bg-jaune/50 p-7">
        <h2 className="font-titres text-3xl uppercase">{t.mesCompetences}</h2>
        <p className="mt-1 text-sm text-noir/80">
          {t.mesCompetencesTexte}
        </p>
        <EditeurCompetences
          actuelles={(mesCompetences ?? []).map((c) => c.libelle)}
          nombreExperiences={mesExperiences?.length ?? 0}
        />
      </section>

      <section id="mes-experiences" className="mt-12 scroll-mt-6 rounded-[28px] bg-rose p-7">
        <h2 className="font-titres text-3xl uppercase">{t.mesExperiences}</h2>
        <p className="mt-1 text-sm text-noir/80">
          {t.astuceAvant}{" "}
          <a href="#mes-competences" className="font-semibold underline underline-offset-4 hover:text-rouge">
            {t.mesCompetences}
          </a>
          {t.astuceApres}
        </p>
        <EditeurExperiences experiences={mesExperiences ?? []} />
      </section>

      <section id="demandes-recues" className="mt-12 scroll-mt-6">
        <h2 className="font-titres text-3xl uppercase">{t.demandesRecues}</h2>
        <p className="mt-1 text-sm text-noir/70">
          {t.demandesRecuesTexte}
        </p>
        {demandesRecues.length ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {demandesRecues.map((demande) => (
              <CarteDemande key={demande.id} demande={demande} recue t={textesSite} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-noir/70">{t.aucuneRecue}</p>
        )}
      </section>

      <section id="demandes-envoyees" className="mt-12 scroll-mt-6">
        <h2 className="font-titres text-3xl uppercase">{t.demandesEnvoyees}</h2>
        {demandesEnvoyees.length ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {demandesEnvoyees.map((demande) => (
              <CarteDemande key={demande.id} demande={demande} t={textesSite} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-noir/70">
            {t.aucuneEnvoyee}{" "}
            <Link href="/annonces" className="font-semibold underline underline-offset-4 hover:text-rouge">
              {t.voirAnnonces}
            </Link>
          </p>
        )}
      </section>

      <section id="mes-annonces" className="mt-12 scroll-mt-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-titres text-3xl uppercase">{t.mesAnnonces}</h2>
          <BoutonPublier />
        </div>
        {mesAnnonces?.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {mesAnnonces.map((annonce) => (
              <CarteAnnonce key={annonce.id} t={textesSite} annonce={{ ...annonce, lienPhoto: photo }}>
                {/* Expire dans 7 jours ou moins (ou déjà expirée) : on prévient et on propose de relancer. */}
                {!annonce.evenement && annonce.modifie_le && joursAvantExpiration(annonce.modifie_le, maintenant) <= JOURS_RAPPEL && (
                  <RelanceAnnonce
                    id={annonce.id}
                    titre={annonce.titre}
                    jours={joursAvantExpiration(annonce.modifie_le, maintenant)}
                  />
                )}
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    href={`/annonces/${annonce.id}/modifier`}
                    className="border border-noir px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white"
                  >
                    {textesSite.commun.modifier}
                  </Link>
                  <BoutonSupprimer id={annonce.id} titre={annonce.titre} />
                </div>
              </CarteAnnonce>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-noir/70">{t.aucuneAnnonce}</p>
        )}
      </section>
    </>
  );
}
