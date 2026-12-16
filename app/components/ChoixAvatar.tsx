"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Avatar, { Personnage } from "./Avatar";
import { GrilleGif, MentionGiphy, useMemesGif, useTexteErreurGif, type GifCharge } from "./GalerieGif";
import { cheminPdpGif, cheminPdpMemeLocal, gifDuChemin, MEMES_LOCAUX, memeLocalDuChemin } from "@/lib/giphy";
import {
  ACCESSOIRES,
  PERSONNAGES,
  PHOTO_COTE,
  PHOTO_TAILLE_MAX,
  type Accessoire,
  type Personnage as CouleurPersonnage,
} from "@/lib/profil";
import { createClient } from "@/lib/supabase/client";
import { useTextes } from "@/lib/i18n/client";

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
  const [envoi, setEnvoi] = useState<"photo" | "personnage" | "gif" | null>(null);
  // Le mème choisi : identifiant GIPHY, ou « local-<clé> » pour un mème rangé sur le site.
  const memeLocal = MEMES_LOCAUX.find((m) => m.image === memeLocalDuChemin(photo));
  const gifChoisi = gifDuChemin(photo) ?? (memeLocal ? `local-${memeLocal.cle}` : null);
  const memesLocaux: GifCharge[] = MEMES_LOCAUX.map((m) => ({ id: `local-${m.cle}`, cle: m.cle, titre: "", apercu: m.image, image: m.image }));
  const memes = useMemesGif();
  const texteErreurGif = useTexteErreurGif();
  const [erreur, setErreur] = useState<string | null>(null);
  const router = useRouter();
  const textesSite = useTextes();
  const t = textesSite.avatar;

  async function retirerFichier(chemin: string | null) {
    // Ménage sans bloquer : si ça échoue, l'ancienne photo n'est plus affichée de toute façon.
    // Une pdp mème n'a pas de fichier déposé : le GIF reste chez GIPHY, le mème local est dans public/memes.
    if (chemin && !gifDuChemin(chemin) && !memeLocalDuChemin(chemin)) await createClient().storage.from("photos").remove([chemin]);
  }

  async function deposer(fichier: File | undefined) {
    if (!fichier) return;
    setErreur(null);
    if (!fichier.type.startsWith("image/")) {
      setErreur(t.choisisImage);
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
      setErreur(t.photoEchec);
    }
    setEnvoi(null);
  }

  // Un mème GIF devient ma pdp : on garde seulement son identifiant GIPHY (aucun fichier déposé).
  async function choisirGif(gif: GifCharge) {
    if (gif.id === gifChoisi) return;
    setErreur(null);
    setEnvoi("gif");
    const chemin = gif.image && gif.cle ? cheminPdpMemeLocal(id, gif.cle) : cheminPdpGif(id, gif.id);
    const { error } = await createClient().from("profils_publics").update({ photo: chemin }).eq("id", id);
    if (error) setErreur(t.gifEchec);
    else {
      await retirerFichier(photo);
      router.refresh();
    }
    setEnvoi(null);
  }

  async function retirerPhoto() {
    setErreur(null);
    setEnvoi("photo");
    const { error } = await createClient().from("profils_publics").update({ photo: null }).eq("id", id);
    if (error) setErreur(t.retraitEchec);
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
    if (error) setErreur(t.personnageEchec);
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
            {envoi === "photo" ? textesSite.commun.envoi : photo && !gifChoisi ? t.changerPhoto : t.mettrePhoto}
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
              {gifChoisi ? t.retirerGif : t.retirerPhoto}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-noir/70">
          {t.aidePhoto}
        </p>

        <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="text-sm font-semibold">{t.ouMeme}</p>
          <MentionGiphy />
        </div>
        <div className="mt-3">
          {memes === null ? (
            <p className="mb-2 text-sm text-noir/70">{textesSite.gif.chargement}</p>
          ) : (
            "erreur" in memes && <p className="mb-2 text-sm text-noir/70">{texteErreurGif(memes.erreur)}</p>
          )}
          {/* Les mèmes du site s'affichent même si GIPHY ne répond pas. */}
          <GrilleGif
              rondes
              fixes
              gifs={[...(memes && "gifs" in memes ? memes.gifs : []), ...memesLocaux]}
              choisi={gifChoisi}
              desactive={envoi !== null}
              choisir={choisirGif}
              etiquette={(g) => (g.cle && t.memesGif[g.cle]) || g.titre || "GIF"}
            />
        </div>

        <p className="mt-5 text-sm font-semibold">{t.ouPersonnage}</p>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-noir/60">{t.saCouleur}</p>
        <ul className="mt-2 flex flex-wrap gap-3">
          {(Object.keys(PERSONNAGES) as CouleurPersonnage[]).map((c) => {
            const choisi = !photo && personnage === c;
            return (
              <li key={c}>
                <button
                  type="button"
                  disabled={envoi !== null}
                  aria-pressed={choisi}
                  aria-label={t.personnage(t.couleurs[c] ?? PERSONNAGES[c].nom)}
                  onClick={() => choisir({ personnage: c })}
                  className={pastille(choisi)}
                >
                  <Personnage couleur={c} accessoire={accessoire} className="size-full" />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-noir/60">{t.sonAccessoire}</p>
        <ul className="mt-2 flex flex-wrap gap-3">
          {([null, ...Object.keys(ACCESSOIRES)] as (Accessoire | null)[]).map((a) => {
            const choisi = !photo && personnage !== null && accessoire === a;
            return (
              <li key={a ?? "aucun"} className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  disabled={envoi !== null}
                  aria-pressed={choisi}
                  aria-label={a ? (t.accessoires[a] ?? ACCESSOIRES[a]) : t.sansAccessoire}
                  onClick={() => choisir({ accessoire: a })}
                  className={pastille(choisi)}
                >
                  <Personnage couleur={couleur} accessoire={a} className="size-full" />
                </button>
                <span aria-hidden className="text-xs text-noir/70">
                  {a ? (t.accessoires[a] ?? ACCESSOIRES[a]) : t.aucun}
                </span>
              </li>
            );
          })}
        </ul>
        {photo && <p className="mt-2 text-xs text-noir/70">{t.retirePhoto}</p>}

        {erreur && (
          <p role="alert" className="mt-3 text-sm font-semibold text-rouge">
            {erreur}
          </p>
        )}
      </div>
    </div>
  );
}
