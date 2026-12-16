// Page d'accueil des connectés : de quoi résumer chaque page de l'appli.

// Les étapes qui font un profil complet, dans l'ordre où on les propose. Chaque lien mène au bon bloc
// de « Modifier le profil ». Seulement des infos publiques : aucune coordonnée n'entre en compte.
export type ProfilPourCompletude = {
  photo: string | null;
  personnage: string | null;
  campus: string | null;
  formation: string | null;
  a_propos: string | null;
  competences: number;
  experiences: number;
};

export type EtapeProfil = { texte: string; lien: string; faite: boolean };

// `textes` : les 6 phrases dans la langue du site (le français par défaut), dans le même ordre.
const TEXTES_ETAPES = [
  "Choisis une photo ou un personnage",
  "Indique ton campus",
  "Indique ta formation",
  "Présente-toi en quelques lignes",
  "Dépose ton CV pour tes compétences",
  "Ajoute une expérience",
];
export function etapesProfil(p: ProfilPourCompletude, textes: readonly string[] = TEXTES_ETAPES): EtapeProfil[] {
  return [
    { texte: textes[0], lien: "/profil/modifier#profil-public", faite: !!(p.photo || p.personnage) },
    { texte: textes[1], lien: "/profil/modifier#profil-public", faite: !!p.campus },
    { texte: textes[2], lien: "/profil/modifier#profil-public", faite: !!p.formation?.trim() },
    { texte: textes[3], lien: "/profil/modifier#profil-public", faite: !!p.a_propos?.trim() },
    { texte: textes[4], lien: "/profil/modifier#mes-competences", faite: p.competences > 0 },
    { texte: textes[5], lien: "/profil/modifier#mes-experiences", faite: p.experiences > 0 },
  ];
}

// Pourcentage d'étapes faites, arrondi (0 à 100).
export function pourcentageProfil(etapes: EtapeProfil[]): number {
  if (etapes.length === 0) return 100;
  return Math.round((100 * etapes.filter((e) => e.faite).length) / etapes.length);
}

// Les compteurs de la messagerie, à partir de mes conversations (une par demande de contact).
export function compteursMessagerie(conversations: { statut: string; je_demande: boolean; non_lus: number }[]) {
  let nonLus = 0;
  let recues = 0;
  let envoyees = 0;
  for (const c of conversations) {
    nonLus += c.non_lus > 0 ? c.non_lus : 0;
    if (c.statut === "en_attente") {
      if (c.je_demande) envoyees++;
      else recues++;
    }
  }
  return { nonLus, recues, envoyees };
}

// « Bonjour » le jour, « Bonsoir » à partir de 18 h (heure de Paris).
export function salutation(
  maintenant: Date = new Date(),
  mots: { bonjour: string; bonsoir: string } = { bonjour: "Bonjour", bonsoir: "Bonsoir" },
): string {
  const heure = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" })
      .formatToParts(maintenant)
      .find((p) => p.type === "hour")?.value ?? 12,
  );
  return heure >= 18 || heure < 5 ? mots.bonsoir : mots.bonjour;
}
