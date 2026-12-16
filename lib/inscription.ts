// L'inscription ne demande que le prénom et le nom d'utilisateur (plus l'e-mail et le mot de passe, vérifiés à part).
export type InfosInscription = {
  prenom: string;
  nomUtilisateur: string;
};

// Les infos confidentielles, toutes facultatives, remplies dans « Modifier le profil ».
export type InfosPrivees = {
  nom: string;
  telephone: string;
  adresse: string;
};

export const NOM_MAX = 80;
export const ADRESSE_MAX = 200;
export const NOM_UTILISATEUR_MIN = 3;
export const NOM_UTILISATEUR_MAX = 20;

// Même règle que la base (018_inscription_simple.sql) : minuscules sans accent, chiffres, point ou tiret bas.
const FORMAT_NOM_UTILISATEUR = new RegExp(`^[a-z0-9._]{${NOM_UTILISATEUR_MIN},${NOM_UTILISATEUR_MAX}}$`);

// « Nina.Photo » devient « nina.photo » : la base enregistre le nom d'utilisateur en minuscules.
export function normaliserNomUtilisateur(valeur: string): string {
  return valeur.trim().toLowerCase();
}

export function isNomUtilisateur(valeur: string): boolean {
  return FORMAT_NOM_UTILISATEUR.test(normaliserNomUtilisateur(valeur));
}

// Numéro français : 0X XX XX XX XX ou +33 X XX XX XX XX (espaces, points et tirets acceptés).
export function isPhoneNumber(value: string): boolean {
  const chiffres = value.replace(/[\s.-]/g, "");
  return /^(0[1-9]\d{8}|\+33[1-9]\d{8})$/.test(chiffres);
}

const MESSAGE_NOM_UTILISATEUR = `Choisis un nom d'utilisateur de ${NOM_UTILISATEUR_MIN} à ${NOM_UTILISATEUR_MAX} caractères : lettres sans accent, chiffres, point ou tiret bas.`;

// Renvoie un message d'erreur à afficher, ou null si tout est valide.
export function validateInscription(infos: InfosInscription): string | null {
  if (infos.prenom.trim() === "") return "Entre ton prénom.";
  if (!isNomUtilisateur(infos.nomUtilisateur)) return MESSAGE_NOM_UTILISATEUR;
  return null;
}

export function validerNomUtilisateur(valeur: string): string | null {
  return isNomUtilisateur(valeur) ? null : MESSAGE_NOM_UTILISATEUR;
}

// Tout est facultatif ; ce qui est rempli doit être valide.
export function validerInfosPrivees(infos: InfosPrivees): string | null {
  if (infos.nom.trim().length > NOM_MAX) return `Le nom doit faire au plus ${NOM_MAX} caractères.`;
  if (infos.telephone.trim() !== "" && !isPhoneNumber(infos.telephone)) {
    return "Entre un numéro de téléphone valide, par exemple 06 12 34 56 78.";
  }
  if (infos.adresse.trim().length > ADRESSE_MAX) return `L'adresse doit faire au plus ${ADRESSE_MAX} caractères.`;
  return null;
}

export const MESSAGE_NOM_PRIS = "Ce nom d'utilisateur est déjà pris, choisis-en un autre.";

// Idées de pseudo drôles, façon réseaux sociaux, construites à partir du prénom (« {p} » = prénom nettoyé).
// Les mêmes dans toutes les langues : ce sont des références virales, pas des phrases à traduire.
export const MODELES_PSEUDO = [
  "{p}.goat",
  "{p}_aura",
  "pov.{p}",
  "{p}.rizz",
  "{p}.slay",
  "{p}_main_char",
  "{p}.no.skill.issue",
  "{p}.lowkey.pro",
  "t.es.pas.cap.{p}",
  "{p}.aura.max",
  "{p}_le_goat",
  "{p}.sigma",
  "not.{p}.again",
  "{p}.npc.free",
  "{p}.mode.boss",
  "its.giving.{p}",
];

// « Élodie-Anne » devient « elodieanne » : sans accent, minuscules, lettres et chiffres seulement.
export function prenomPourPseudo(prenom: string): string {
  return prenom
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// Jusqu'à `nombre` idées valides (3 à 20 caractères), à partir de la position `depart` dans la liste
// (le bouton « autres idées » avance la position). Prénom vide : aucune idée.
export function ideesPseudo(prenom: string, depart = 0, nombre = 4): string[] {
  const p = prenomPourPseudo(prenom);
  if (!p) return [];
  const idees: string[] = [];
  for (let i = 0; i < MODELES_PSEUDO.length && idees.length < nombre; i++) {
    const modele = MODELES_PSEUDO[(depart + i) % MODELES_PSEUDO.length];
    // Un prénom très long est raccourci pour que le pseudo tienne en 20 caractères.
    const place = NOM_UTILISATEUR_MAX - (modele.length - 3);
    const idee = modele.replace("{p}", p.slice(0, Math.max(place, 0)));
    if (place >= 2 && isNomUtilisateur(idee) && !idees.includes(idee)) idees.push(idee);
  }
  return idees;
}
