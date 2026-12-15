"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Avatar, { Personnage } from "./Avatar";
import {
  ACCESSOIRES,
  PERSONNAGES,
  PHOTO_COTE,
  PHOTO_TAILLE_MAX,
  type Accessoire,
  type Personnage as CouleurPersonnage,
} from "@/lib/profil";
import { createClient } from "@/lib/supabase/client";

const boutonSecondaire =
  "border border-noir bg-white px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white disabled:opacity-60";

// Recadre la photo en carré au centre et la réduit (JPEG), dans le navigateur, avant l'envoi.
async function preparerPhoto(fichier: File): Promise<Blob> {
  const image = await createImageBitmap(fichier);
  const cote = Math.min(image.width, image.height);
  const toile = document.createElement("canvas");
  toile.width = PHOTO_COTE;
  toile.height = PHOTO_COTE;
  const dessin = toile.getContext("2d");
  if (!dessin) throw new Error("canvas");
  dessin.drawImage(
    image,
    (image.width - cote) / 2,
    (image.height - cote) / 2,
    cote,
    cote,
    0,
    0,
    PHOTO_COTE,
    PHOTO_COTE,
  );
  image.close();
  const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new Error("jpeg");
  return blob;
}

// Ma photo de profil, ou un personnage au choix. Une photo passe avant le personnage.
export default function ChoixAvatar({
  id,
  prenom,
  photo,
  lienPhoto,
  personnage,
  accessoire,
}: {
  id: string;
  prenom: string;
  photo: string | null; // chemin de la photo actuelle dans l'espace « photos »
  lienPhoto: string | null; // lien temporaire pour l'afficher
  personnage: CouleurPersonnage | null;
  accessoire: Accessoire | null;
}) {
  // Couleur affichée dans les choix d'accessoire : celle déjà choisie, sinon violet.
  const couleur = personnage ?? "violet";
  const [envoi, setEnvoi] = useState<"photo" | "personnage" | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const router = useRouter();

  async function retirerFichier(chemin: string | null) {
    // Ménage sans bloquer : si ça échoue, l'ancienne photo n'est plus affichée de toute façon.
    if (chemin) await createClient().storage.from("photos").remove([chemin]);
  }

  async function deposer(fichier: File | undefined) {
    if (!fichier) return;
    setErreur(null);
    if (!fichier.type.startsWith("image/")) {
      setErreur("Choisis une image (JPEG, PNG…).");
      return;
    }
    setEnvoi("photo");
    try {
      const blob = await preparerPhoto(fichier);
      if (blob.size > PHOTO_TAILLE_MAX) throw new Error("taille");
      const supabase = createClient();
      const chemin = `${id}/${Date.now()}.jpg`;
      const { error: erreurDepot } = await supabase.storage
        .from("photos")
        .upload(chemin, blob, { contentType: "image/jpeg", upsert: false });
      if (erreurDepot) throw erreurDepot;
      const { error } = await supabase.from("profils_publics").update({ photo: chemin }).eq("id", id);
      if (error) {
        await retirerFichier(chemin);
        throw error;
      }
      await retirerFichier(photo);
      router.refresh();
    } catch {
      setErreur("La photo n'a pas pu être envoyée. Essaie une autre image (JPEG ou PNG), ou choisis un personnage.");
    }
    setEnvoi(null);
  }

  async function retirerPhoto() {
    setErreur(null);
    setEnvoi("photo");
    const { error } = await createClient().from("profils_publics").update({ photo: null }).eq("id", id);
    if (error) setErreur("La photo n'a pas pu être retirée, réessaie.");
    else {
      await retirerFichier(photo);
      router.refresh();
    }
    setEnvoi(null);
  }

  // Choisir une couleur ou un accessoire montre le personnage à la place de la photo : la photo est donc retirée.
  async function choisir(changement: { personnage?: CouleurPersonnage; accessoire?: Accessoire | null }) {
    setErreur(null);
    setEnvoi("personnage");
    const { error } = await createClient()
      .from("profils_publics")
      .update({
        personnage: changement.personnage ?? couleur,
        accessoire: changement.accessoire === undefined ? accessoire : changement.accessoire,
        photo: null,
      })
      .eq("id", id);
    if (error) setErreur("Le personnage n'a pas pu être enregistré, réessaie.");
    else {
      await retirerFichier(photo);
      router.refresh();
    }
    setEnvoi(null);
  }

  const pastille = (choisi: boolean) =>
    `block size-16 overflow-hidden rounded-full border-4 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge disabled:opacity-60 ${
      choisi ? "border-noir" : "border-white"
    }`;

  return (
    <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-start">
      <Avatar
        prenom={prenom}
        photo={lienPhoto}
        personnage={personnage}
        accessoire={accessoire}
        className="size-28 border-4 border-white text-5xl sm:size-32"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-3">
          <label className={`${boutonSecondaire} cursor-pointer ${envoi ? "pointer-events-none opacity-60" : ""}`}>
            {envoi === "photo" ? "Envoi…" : photo ? "Changer de photo" : "Mettre une photo"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={envoi !== null}
              onChange={(e) => {
                deposer(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {photo && (
            <button type="button" disabled={envoi !== null} onClick={retirerPhoto} className={boutonSecondaire}>
              Retirer la photo
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-noir/70">
          Visible seulement par les étudiants connectés. Recadrée en carré avant l&apos;envoi.
        </p>

        <p className="mt-5 text-sm font-semibold">Ou choisis ton personnage :</p>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-noir/60">Sa couleur</p>
        <ul className="mt-2 flex flex-wrap gap-3">
          {(Object.keys(PERSONNAGES) as CouleurPersonnage[]).map((c) => {
            const choisi = !photo && personnage === c;
            return (
              <li key={c}>
                <button
                  type="button"
                  disabled={envoi !== null}
                  aria-pressed={choisi}
                  aria-label={`Personnage ${PERSONNAGES[c].nom}`}
                  onClick={() => choisir({ personnage: c })}
                  className={pastille(choisi)}
                >
                  <Personnage couleur={c} accessoire={accessoire} className="size-full" />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-noir/60">Son accessoire</p>
        <ul className="mt-2 flex flex-wrap gap-3">
          {([null, ...Object.keys(ACCESSOIRES)] as (Accessoire | null)[]).map((a) => {
            const choisi = !photo && personnage !== null && accessoire === a;
            return (
              <li key={a ?? "aucun"} className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  disabled={envoi !== null}
                  aria-pressed={choisi}
                  aria-label={a ? ACCESSOIRES[a] : "Sans accessoire"}
                  onClick={() => choisir({ accessoire: a })}
                  className={pastille(choisi)}
                >
                  <Personnage couleur={couleur} accessoire={a} className="size-full" />
                </button>
                <span aria-hidden className="text-xs text-noir/70">
                  {a ? ACCESSOIRES[a] : "Aucun"}
                </span>
              </li>
            );
          })}
        </ul>
        {photo && <p className="mt-2 text-xs text-noir/70">Choisir un personnage retire ta photo.</p>}

        {erreur && (
          <p role="alert" className="mt-3 text-sm font-semibold text-rouge">
            {erreur}
          </p>
        )}
      </div>
    </div>
  );
}
