// Traductions des messages d'erreur écrits en français dans lib/ et dans les routes d'API.
// Ces messages sont vérifiés par les tests : on ne les change pas, on les traduit à l'affichage.
// Clé : la phrase française exacte. Un message absent d'ici (ex. qui cite le texte de l'étudiant) reste en français.
import { DESCRIPTION_MAX, DESCRIPTION_MIN, TITRE_MAX, TITRE_MIN } from "../../annonces";
import { COMPETENCE_MAX, COMPETENCES_MAX } from "../../competences";
import { MESSAGE_MAX, MESSAGE_MIN } from "../../demandes";
import {
  EVENEMENT_DESCRIPTION_MAX,
  EVENEMENT_DESCRIPTION_MIN,
  EVENEMENT_TITRE_MAX,
  EVENEMENT_TITRE_MIN,
  HORAIRES_MAX,
  LIEU_MAX,
  TACHE_DESCRIPTION_MAX,
  TACHE_DESCRIPTION_MIN,
  TACHE_TITRE_MAX,
  TACHE_TITRE_MIN,
} from "../../evenements";
import { TEXTE_MAX } from "../../messagerie";
import { ADRESSE_MAX, NOM_MAX, NOM_UTILISATEUR_MAX, NOM_UTILISATEUR_MIN } from "../../inscription";
import { PASSWORD_MIN_LENGTH } from "../../password";
import {
  A_PROPOS_MAX,
  A_PROPOS_MIN,
  ALTERNANCE_MAX,
  DESCRIPTION_EXPERIENCE_MAX,
  FORMATION_MAX,
  INTITULE_MAX,
  PERIODE_MAX,
  STRUCTURE_MAX,
} from "../../profil";
import { IDEE_MAX, PHRASE_MAX } from "../../redaction";

type Traduction = { en: string; es: string };

const SUITE_ANNONCE = " Tu peux écrire ton annonce à la main.";
const SUITE_MESSAGE = " Tu peux écrire ton message à la main.";
const SUITE_ANNONCE_T: Traduction = { en: " You can write your listing by hand.", es: " Puedes escribir tu anuncio a mano." };
const SUITE_MESSAGE_T: Traduction = { en: " You can write your message by hand.", es: " Puedes escribir tu mensaje a mano." };

const liste: [string, Traduction][] = [
  // Connexion (lib/messages-auth.ts, lib/inscription.ts, lib/password.ts)
  ["Adresse ou mot de passe incorrect.", { en: "Wrong email or password.", es: "Correo o contraseña incorrectos." }],
  [
    "Confirme d'abord ton adresse : clique sur le lien reçu par mail.",
    {
      en: "Confirm your email first: click the link we sent you.",
      es: "Primero confirma tu correo: haz clic en el enlace que te enviamos.",
    },
  ],
  [
    "Un compte existe déjà avec cette adresse. Connecte-toi ou utilise « Mot de passe oublié ? ».",
    {
      en: "An account already exists with this email. Log in or use “Forgot your password?”.",
      es: "Ya existe una cuenta con este correo. Inicia sesión o usa «¿Olvidaste tu contraseña?».",
    },
  ],
  [
    "Ce mot de passe est trop faible, choisis-en un plus long.",
    { en: "This password is too weak, choose a longer one.", es: "Esta contraseña es demasiado débil, elige una más larga." },
  ],
  [
    "Choisis un mot de passe différent de l'ancien.",
    { en: "Choose a password different from your old one.", es: "Elige una contraseña distinta de la anterior." },
  ],
  [
    "Trop de mails envoyés pour l'instant. Réessaie dans quelques minutes.",
    { en: "Too many emails sent for now. Try again in a few minutes.", es: "Demasiados correos enviados por ahora. Inténtalo de nuevo en unos minutos." },
  ],
  [
    "Inscription refusée : vérifie que ton adresse se termine par @mail-esd.com et que tous les champs sont remplis.",
    {
      en: "Sign-up refused: check that your email ends with @mail-esd.com and that every field is filled in.",
      es: "Registro rechazado: comprueba que tu correo termina en @mail-esd.com y que todos los campos están completos.",
    },
  ],
  [
    "Une erreur est survenue, réessaie dans un instant.",
    { en: "Something went wrong, try again in a moment.", es: "Algo ha fallado, inténtalo de nuevo en un momento." },
  ],
  ["Entre ton prénom.", { en: "Enter your first name.", es: "Escribe tu nombre." }],
  [
    `Choisis un nom d'utilisateur de ${NOM_UTILISATEUR_MIN} à ${NOM_UTILISATEUR_MAX} caractères : lettres sans accent, chiffres, point ou tiret bas.`,
    {
      en: `Choose a username of ${NOM_UTILISATEUR_MIN} to ${NOM_UTILISATEUR_MAX} characters: letters without accents, numbers, dot or underscore.`,
      es: `Elige un nombre de usuario de ${NOM_UTILISATEUR_MIN} a ${NOM_UTILISATEUR_MAX} caracteres: letras sin tilde, números, punto o guion bajo.`,
    },
  ],
  [
    "Ce nom d'utilisateur est déjà pris, choisis-en un autre.",
    { en: "This username is already taken, choose another one.", es: "Este nombre de usuario ya está ocupado, elige otro." },
  ],
  [
    `Le nom doit faire au plus ${NOM_MAX} caractères.`,
    { en: `Your last name must be ${NOM_MAX} characters at most.`, es: `El apellido debe tener como máximo ${NOM_MAX} caracteres.` },
  ],
  [
    `L'adresse doit faire au plus ${ADRESSE_MAX} caractères.`,
    { en: `Your address must be ${ADRESSE_MAX} characters at most.`, es: `La dirección debe tener como máximo ${ADRESSE_MAX} caracteres.` },
  ],
  [
    "Entre un numéro de téléphone valide, par exemple 06 12 34 56 78.",
    { en: "Enter a valid phone number, for example 06 12 34 56 78.", es: "Escribe un número de teléfono válido, por ejemplo 06 12 34 56 78." },
  ],
  [
    `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`,
    {
      en: `Your password must be at least ${PASSWORD_MIN_LENGTH} characters long.`,
      es: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
    },
  ],
  [
    "Les deux mots de passe ne sont pas identiques.",
    { en: "The two passwords don't match.", es: "Las dos contraseñas no coinciden." },
  ],

  // Annonces (lib/annonces.ts)
  ["Choisis si tu proposes ou si tu cherches.", { en: "Choose whether you're offering or looking.", es: "Elige si ofreces o si buscas." }],
  ["Choisis une catégorie.", { en: "Choose a category.", es: "Elige una categoría." }],
  ["Choisis ton campus.", { en: "Choose your campus.", es: "Elige tu campus." }],
  [
    `Le titre doit faire au moins ${TITRE_MIN} caractères.`,
    { en: `The title must be at least ${TITRE_MIN} characters long.`, es: `El título debe tener al menos ${TITRE_MIN} caracteres.` },
  ],
  [
    `Le titre doit faire au plus ${TITRE_MAX} caractères.`,
    { en: `The title must be ${TITRE_MAX} characters at most.`, es: `El título debe tener como máximo ${TITRE_MAX} caracteres.` },
  ],
  [
    `La description doit faire au moins ${DESCRIPTION_MIN} caractères.`,
    {
      en: `The description must be at least ${DESCRIPTION_MIN} characters long.`,
      es: `La descripción debe tener al menos ${DESCRIPTION_MIN} caracteres.`,
    },
  ],
  [
    `La description doit faire au plus ${DESCRIPTION_MAX} caractères.`,
    {
      en: `The description must be ${DESCRIPTION_MAX} characters at most.`,
      es: `La descripción debe tener como máximo ${DESCRIPTION_MAX} caracteres.`,
    },
  ],

  // Demandes de contact (lib/demandes.ts)
  [
    `Ton message doit faire au moins ${MESSAGE_MIN} caractères.`,
    { en: `Your message must be at least ${MESSAGE_MIN} characters long.`, es: `Tu mensaje debe tener al menos ${MESSAGE_MIN} caracteres.` },
  ],
  [
    `Ton message doit faire au plus ${MESSAGE_MAX} caractères.`,
    { en: `Your message must be ${MESSAGE_MAX} characters at most.`, es: `Tu mensaje debe tener como máximo ${MESSAGE_MAX} caracteres.` },
  ],
  [
    "Tu as déjà demandé le contact pour cette annonce.",
    { en: "You've already asked for contact on this listing.", es: "Ya pediste el contacto para este anuncio." },
  ],
  [
    "C'est ton annonce : tu ne peux pas te demander le contact.",
    { en: "This is your listing: you can't ask yourself for contact.", es: "Es tu anuncio: no puedes pedirte el contacto a ti." },
  ],
  ["Cette annonce n'existe plus.", { en: "This listing no longer exists.", es: "Este anuncio ya no existe." }],
  [
    "La demande n'est pas partie. Vérifie ta connexion, puis réessaie.",
    { en: "The request wasn't sent. Check your connection, then try again.", es: "La solicitud no se envió. Revisa tu conexión y vuelve a intentarlo." },
  ],

  // Messagerie (lib/messagerie.ts)
  ["Écris quelque chose avant d'envoyer.", { en: "Write something before sending.", es: "Escribe algo antes de enviar." }],
  [
    `Ton message doit faire au plus ${TEXTE_MAX} caractères.`,
    { en: `Your message must be ${TEXTE_MAX} characters at most.`, es: `Tu mensaje debe tener como máximo ${TEXTE_MAX} caracteres.` },
  ],

  // Compétences et CV (lib/competences.ts)
  ["La liste des compétences est illisible, réessaie.", { en: "The skills list can't be read, try again.", es: "La lista de habilidades no se puede leer, inténtalo de nuevo." }],
  [`Garde au plus ${COMPETENCES_MAX} compétences.`, { en: `Keep ${COMPETENCES_MAX} skills at most.`, es: `Conserva como máximo ${COMPETENCES_MAX} habilidades.` }],
  [
    "Une compétence est vide : remplis-la ou supprime-la.",
    { en: "A skill is empty: fill it in or remove it.", es: "Una habilidad está vacía: complétala o elimínala." },
  ],
  [
    `Chaque compétence fait au plus ${COMPETENCE_MAX} caractères.`,
    { en: `Each skill is ${COMPETENCE_MAX} characters at most.`, es: `Cada habilidad tiene como máximo ${COMPETENCE_MAX} caracteres.` },
  ],
  ["Le fichier est vide.", { en: "The file is empty.", es: "El archivo está vacío." }],
  [
    "Le CV dépasse 5 Mo : enregistre-le en plus léger et réessaie.",
    { en: "Your CV is over 5 MB: save a lighter version and try again.", es: "Tu CV supera los 5 MB: guárdalo más ligero y vuelve a intentarlo." },
  ],
  ["Dépose ton CV au format PDF.", { en: "Upload your CV as a PDF.", es: "Sube tu CV en formato PDF." }],

  // Profil (lib/profil.ts)
  ["Choisis un campus de la liste.", { en: "Choose a campus from the list.", es: "Elige un campus de la lista." }],
  [
    "Donne un intitulé à ton expérience (ex. : Stage photo).",
    { en: "Give your experience a title (e.g. Photo internship).", es: "Ponle un título a tu experiencia (p. ej.: Prácticas de fotografía)." },
  ],

  // Événements (lib/evenements.ts)
  [
    `Le titre doit faire au moins ${EVENEMENT_TITRE_MIN} caractères.`,
    { en: `The title must be at least ${EVENEMENT_TITRE_MIN} characters long.`, es: `El título debe tener al menos ${EVENEMENT_TITRE_MIN} caracteres.` },
  ],
  [
    `Le titre doit faire au plus ${EVENEMENT_TITRE_MAX} caractères.`,
    { en: `The title must be ${EVENEMENT_TITRE_MAX} characters at most.`, es: `El título debe tener como máximo ${EVENEMENT_TITRE_MAX} caracteres.` },
  ],
  [
    `La description doit faire au moins ${EVENEMENT_DESCRIPTION_MIN} caractères.`,
    {
      en: `The description must be at least ${EVENEMENT_DESCRIPTION_MIN} characters long.`,
      es: `La descripción debe tener al menos ${EVENEMENT_DESCRIPTION_MIN} caracteres.`,
    },
  ],
  [
    `La description doit faire au plus ${EVENEMENT_DESCRIPTION_MAX} caractères.`,
    {
      en: `The description must be ${EVENEMENT_DESCRIPTION_MAX} characters at most.`,
      es: `La descripción debe tener como máximo ${EVENEMENT_DESCRIPTION_MAX} caracteres.`,
    },
  ],
  ["Choisis la date de début.", { en: "Choose the start date.", es: "Elige la fecha de inicio." }],
  ["La date de fin n'est pas valide.", { en: "The end date isn't valid.", es: "La fecha de fin no es válida." }],
  [
    "La date de fin doit être après la date de début.",
    { en: "The end date must be after the start date.", es: "La fecha de fin debe ser posterior a la de inicio." },
  ],
  [
    `Les horaires doivent faire au plus ${HORAIRES_MAX} caractères.`,
    { en: `Opening hours must be ${HORAIRES_MAX} characters at most.`, es: `El horario debe tener como máximo ${HORAIRES_MAX} caracteres.` },
  ],
  [
    `Le lieu doit faire au plus ${LIEU_MAX} caractères.`,
    { en: `The place must be ${LIEU_MAX} characters at most.`, es: `El lugar debe tener como máximo ${LIEU_MAX} caracteres.` },
  ],
  [
    "Le lien doit commencer par https:// (sans espace).",
    { en: "The link must start with https:// (no spaces).", es: "El enlace debe empezar por https:// (sin espacios)." },
  ],
  [
    `Le nom de la tâche doit faire au moins ${TACHE_TITRE_MIN} caractères.`,
    { en: `The task name must be at least ${TACHE_TITRE_MIN} characters long.`, es: `El nombre de la tarea debe tener al menos ${TACHE_TITRE_MIN} caracteres.` },
  ],
  [
    `Le nom de la tâche doit faire au plus ${TACHE_TITRE_MAX} caractères.`,
    { en: `The task name must be ${TACHE_TITRE_MAX} characters at most.`, es: `El nombre de la tarea debe tener como máximo ${TACHE_TITRE_MAX} caracteres.` },
  ],
  [
    `La description doit faire au moins ${TACHE_DESCRIPTION_MIN} caractères.`,
    {
      en: `The description must be at least ${TACHE_DESCRIPTION_MIN} characters long.`,
      es: `La descripción debe tener al menos ${TACHE_DESCRIPTION_MIN} caracteres.`,
    },
  ],
  [
    `La description doit faire au plus ${TACHE_DESCRIPTION_MAX} caractères.`,
    {
      en: `The description must be ${TACHE_DESCRIPTION_MAX} characters at most.`,
      es: `La descripción debe tener como máximo ${TACHE_DESCRIPTION_MAX} caracteres.`,
    },
  ],

  // Assistant de rédaction (lib/redaction.ts) et routes d'API des IA
  [
    "Écris d'abord quelques mots sur ce que tu proposes ou cherches (ex. : « je fais des photos »).",
    {
      en: "First write a few words about what you offer or need (e.g. “I take photos”).",
      es: "Primero escribe unas palabras sobre lo que ofreces o buscas (p. ej.: «hago fotos»).",
    },
  ],
  [`Résume en ${PHRASE_MAX} caractères au plus.`, { en: `Keep it to ${PHRASE_MAX} characters at most.`, es: `Resúmelo en ${PHRASE_MAX} caracteres como máximo.` }],
  ["Ton idée doit être un texte.", { en: "Your idea must be text.", es: "Tu idea debe ser un texto." }],
  [
    `Résume ton idée en ${IDEE_MAX} caractères au plus, ou vide la case.`,
    { en: `Keep your idea to ${IDEE_MAX} characters at most, or clear the box.`, es: `Resume tu idea en ${IDEE_MAX} caracteres como máximo, o vacía la casilla.` },
  ],
  ["L'assistant IA n'est pas encore branché.", { en: "The AI assistant isn't set up yet.", es: "El asistente de IA aún no está conectado." }],
  ["L'IA met trop de temps à répondre.", { en: "The AI is taking too long to answer.", es: "La IA tarda demasiado en responder." }],
  ["L'IA ne répond pas pour le moment.", { en: "The AI isn't answering right now.", es: "La IA no responde en este momento." }],
  ["La proposition de l'IA était inutilisable.", { en: "The AI's suggestion couldn't be used.", es: "La propuesta de la IA no se podía usar." }],
  ["Connecte-toi pour utiliser l'assistant.", { en: "Log in to use the assistant.", es: "Inicia sesión para usar el asistente." }],
  ["Annonce introuvable.", { en: "Listing not found.", es: "Anuncio no encontrado." }],
  ["Conversation introuvable.", { en: "Conversation not found.", es: "Conversación no encontrada." }],
  [
    "Écris d'abord un brouillon, l'IA l'améliore ensuite.",
    { en: "Write a draft first, then the AI polishes it.", es: "Escribe primero un borrador y la IA lo mejora después." },
  ],
  [
    "Attends sa réponse : les idées arrivent quand l'autre t'a écrit.",
    { en: "Wait for their reply: ideas show up once they've written to you.", es: "Espera su respuesta: las ideas llegan cuando la otra persona te escribe." },
  ],
  ["Connecte-toi pour déposer ton CV.", { en: "Log in to upload your CV.", es: "Inicia sesión para subir tu CV." }],
  ["Aucun fichier reçu.", { en: "No file received.", es: "No se recibió ningún archivo." }],
  ["La réponse de l'IA était illisible.", { en: "The AI's answer couldn't be read.", es: "La respuesta de la IA no se podía leer." }],
];

// Les messages des routes d'IA se terminent par une phrase commune : on ajoute ces variantes.
const AVEC_SUITE = [
  "L'assistant IA n'est pas encore branché.",
  "L'IA met trop de temps à répondre.",
  "L'IA ne répond pas pour le moment.",
  "La proposition de l'IA était inutilisable.",
  "Annonce introuvable.",
  "Conversation introuvable.",
];

// Les champs du profil vérifiés par lib/profil.ts : « <champ> : au moins N caractères », etc.
const CHAMPS: [string, Traduction, number, number][] = [
  ["L'entreprise", { en: "The company", es: "La empresa" }, 2, ALTERNANCE_MAX],
  ["L'intitulé du poste", { en: "The job title", es: "El puesto" }, 2, ALTERNANCE_MAX],
  ["La formation", { en: "The programme", es: "La formación" }, 2, FORMATION_MAX],
  ["« À propos »", { en: "“About”", es: "«Sobre mí»" }, A_PROPOS_MIN, A_PROPOS_MAX],
  ["L'intitulé", { en: "The title", es: "El título" }, 2, INTITULE_MAX],
  ["La structure", { en: "The organisation", es: "La organización" }, 2, STRUCTURE_MAX],
  ["La période", { en: "The period", es: "El periodo" }, 2, PERIODE_MAX],
  ["La description", { en: "The description", es: "La descripción" }, 2, DESCRIPTION_EXPERIENCE_MAX],
];

export function erreursTraduites(langue: "en" | "es"): Record<string, string> {
  const resultat: Record<string, string> = {};
  for (const [fr, t] of liste) resultat[fr] = t[langue];
  const index = Object.fromEntries(liste);
  for (const fr of AVEC_SUITE) {
    resultat[fr + SUITE_ANNONCE] = index[fr][langue] + SUITE_ANNONCE_T[langue];
    resultat[fr + SUITE_MESSAGE] = index[fr][langue] + SUITE_MESSAGE_T[langue];
  }
  for (const [nom, t, min, max] of CHAMPS) {
    const n = t[langue];
    resultat[`${nom} : au moins ${min} caractères (ou laisse vide).`] =
      langue === "en"
        ? `${n}: at least ${min} characters (or leave it empty).`
        : `${n}: al menos ${min} caracteres (o déjalo vacío).`;
    resultat[`${nom} : au plus ${max} caractères.`] =
      langue === "en" ? `${n}: ${max} characters at most.` : `${n}: ${max} caracteres como máximo.`;
    resultat[`${nom} ressemble à des coordonnées (e-mail, lien ou téléphone) : elles restent privées, retire-les.`] =
      langue === "en"
        ? `${n} looks like contact details (email, link or phone): they stay private, remove them.`
        : `${n} parece contener datos de contacto (correo, enlace o teléfono): son privados, quítalos.`;
  }
  return resultat;
}
