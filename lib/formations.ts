// Les formations de l'ESP, relevées une fois sur https://espub.org/formations/ (décembre 2026).
// Liste en dur : le site n'est pas relu à chaque visite. À mettre à jour à la main si l'école change son offre.
// La valeur enregistrée dans le profil est le nom affiché ; « Autre » permet d'écrire une formation absente de la liste.
export const FAMILLES_FORMATIONS = [
  { nom: "Prépa", formations: ["Prépa Humanités"] },
  {
    nom: "Bachelor",
    formations: [
      "Bachelor 1 & 2 Communication & Marketing",
      "Bachelor 3 Stratégie de marque & communication",
      "Bachelor 3 Création de contenu & publicité",
      "Bachelor 3 Cycle intensif stratégie de marque & communication",
      "Bachelor 3 Production événementielle",
      "Bachelor 3 International Brand Communication",
      "Bachelor 3 Marketing digital, growth & IA",
      "Bachelor 3 Vidéo & techniques de production",
      "Bachelor Européen Content Creation",
    ],
  },
  {
    nom: "Mastère",
    formations: [
      "Mastère Brand Design & Creative Strategy",
      "Mastère Communication corporate, RSE & stratégie d'impact",
      "Mastère Direction artistique, publicité & média",
      "Mastère E-commerce & Digital business",
      "Mastère Global Brand Strategy & Management",
      "Mastère Management de talents & Marketing d'influence",
      "Mastère Marketing de l'entertainment & des industries créatives",
      "Mastère Marketing d'influence & événementiel",
      "Mastère Media, Data & Growth Strategy",
      "Mastère Planning stratégique, marques & tendances",
      "Mastère User Experience & User Interface",
      "Mastère Vidéo, Motion & Creative Content",
    ],
  },
  {
    nom: "Autres programmes",
    formations: ["Parcours Excellence (Programme Grande École)", "Formation Communication & IA générative"],
  },
] as const;

export const FORMATIONS: readonly string[] = FAMILLES_FORMATIONS.flatMap((famille) => famille.formations);

export function estFormationDeLaListe(valeur: string): boolean {
  return FORMATIONS.includes(valeur);
}
