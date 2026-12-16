import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "./Avatar";
import CarteMission from "./CarteMission";
import FilMessages from "./FilMessages";
import { COLONNES_MESSAGE, CLASSES_ETIQUETTE, dateCourte, etiquetteStatut, type Conversation, type Message } from "@/lib/messagerie";
import type { EtatMission } from "@/lib/notes";
import { estAccessoire, estPersonnage } from "@/lib/profil";
import { exigerConnexion } from "@/lib/supabase/connexion";
import { textes } from "@/lib/i18n/serveur";

// La messagerie : la liste des conversations à gauche, le fil à droite.
// Sur téléphone, deux écrans : la liste (/messagerie), puis le fil en plein écran (/messagerie/<id>).
// Une conversation = une demande de contact : visible dès l'envoi, mais on n'écrit qu'après acceptation.
// La base ne renvoie que MES conversations (013_messagerie_demandes.sql).
export default async function Messagerie({ selection }: { selection?: string }) {
  const { supabase, id: moi } = await exigerConnexion();
  const { data, error } = await supabase.rpc("mes_conversations");
  const conversations = (data ?? []) as Conversation[];
  const choisie = selection ? conversations.find((c) => c.id === selection) : undefined;
  if (selection && !error && !choisie) notFound();

  // Les pdp : liens temporaires vers l'espace privé des photos, tous d'un coup.
  const chemins = [...new Set(conversations.map((c) => c.photo).filter((c): c is string => !!c))];
  const liens = new Map<string, string>();
  if (chemins.length) {
    const { data: signes } = await supabase.storage.from("photos").createSignedUrls(chemins, 3600);
    for (const l of signes ?? []) if (l.path && l.signedUrl) liens.set(l.path, l.signedUrl);
  }
  const textesSite = await textes();
  const t = textesSite.messagerie;
  const etiquetteChoisie = choisie ? etiquetteStatut(choisie, textesSite.statuts) : null;
  const lienPhoto = (c: Conversation) => (c.photo ? (liens.get(c.photo) ?? null) : null);

  let messages: Message[] = [];
  // La mission (terminée ? déjà notée ?) : seulement pour une demande acceptée (016_notes.sql).
  let mission: EtatMission | null = null;
  if (choisie?.statut === "acceptee") {
    const [{ data: lus }, { data: etat }] = await Promise.all([
      supabase
        .from("messages")
        .select(COLONNES_MESSAGE)
        .eq("demande", choisie.id)
        .order("cree_le", { ascending: true })
        .limit(500),
      supabase.rpc("etat_mission", { mission: choisie.id }).maybeSingle<EtatMission>(),
    ]);
    messages = (lus ?? []) as Message[];
    mission = etat ?? null;
  }

  return (
    <div className="grid h-[calc(100dvh-11.5rem)] min-h-[420px] overflow-hidden rounded-[28px] border-2 border-noir/10 bg-white grid-cols-[minmax(0,1fr)] md:grid-cols-[320px_minmax(0,1fr)] lg:grid-cols-[360px_minmax(0,1fr)]">
      {/* La liste : cachée sur téléphone quand une conversation est ouverte. */}
      <nav
        aria-label={t.mesConversations}
        className={`min-h-0 flex-col overflow-y-auto border-noir/10 bg-lavande/60 md:flex md:border-r-2 ${choisie ? "hidden" : "flex"}`}
      >
        {error ? (
          <p role="alert" className="p-5 font-semibold text-rouge">
            {t.erreur}
          </p>
        ) : conversations.length === 0 ? (
          <AucuneConversation />
        ) : (
          <ul>
            {conversations.map((c) => {
              const active = c.id === choisie?.id;
              const deMoi = c.dernier_texte ? c.dernier_auteur === moi : c.je_demande;
              const apercu = c.dernier_texte ?? c.demande_texte;
              const etiquette = etiquetteStatut(c, textesSite.statuts);
              return (
                <li key={c.id}>
                  <Link
                    href={`/messagerie/${c.id}`}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 border-b border-noir/10 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-rouge ${active ? "bg-violet" : "hover:bg-lavande"}`}
                  >
                    <Avatar
                      prenom={c.prenom}
                      photo={lienPhoto(c)}
                      personnage={estPersonnage(c.personnage) ? c.personnage : null}
                      accessoire={estAccessoire(c.accessoire) ? c.accessoire : null}
                      className="size-12 text-lg"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`truncate ${c.non_lus ? "font-bold" : "font-semibold"}`}>{c.prenom}</span>
                        <span className="shrink-0 text-xs text-noir/60">{dateCourte(c.dernier_le, new Date(), textesSite.dates)}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        {etiquette && (
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${CLASSES_ETIQUETTE[etiquette.couleur]}`}>
                            {etiquette.texte}
                          </span>
                        )}
                        <span className="truncate text-xs font-semibold uppercase tracking-wide text-violet-fonce">{c.titre}</span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${c.non_lus ? "font-semibold text-noir" : "text-noir/70"}`}>
                          {apercu ? `${deMoi ? t.toi : ""}${apercu}` : t.disBonjour}
                        </span>
                        {c.non_lus > 0 && (
                          <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-rouge px-1.5 text-xs leading-5 text-white">
                            {c.non_lus}
                            <span className="sr-only">{t.nonLus(c.non_lus)}</span>
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      {/* Le fil : caché sur téléphone tant qu'aucune conversation n'est ouverte. */}
      <section aria-label={choisie ? t.conversationAvec(choisie.prenom) : t.conversation} className={`min-h-0 min-w-0 flex-col md:flex ${choisie ? "flex" : "hidden"}`}>
        {choisie ? (
          <>
            <header className="flex items-center gap-3 border-b-2 border-noir/10 px-4 py-3">
              <Link
                href="/messagerie"
                aria-label={t.retour}
                className="-ml-1 grid size-9 place-items-center rounded-full text-xl hover:bg-gris md:hidden"
              >
                ←
              </Link>
              <Link href={`/profil/${choisie.autre}`} className="flex min-w-0 flex-1 items-center gap-3 hover:text-rouge">
                <Avatar
                  prenom={choisie.prenom}
                  photo={lienPhoto(choisie)}
                  personnage={estPersonnage(choisie.personnage) ? choisie.personnage : null}
                  accessoire={estAccessoire(choisie.accessoire) ? choisie.accessoire : null}
                  className="size-11 text-lg"
                />
                <span className="min-w-0">
                  <span className="block truncate font-titres text-2xl uppercase leading-none">{choisie.prenom}</span>
                  <span className="flex items-center gap-1.5">
                    {etiquetteChoisie && (
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${CLASSES_ETIQUETTE[etiquetteChoisie.couleur]}`}>
                        {etiquetteChoisie.texte}
                      </span>
                    )}
                    <span className="truncate text-xs font-semibold uppercase tracking-wide text-violet-fonce">
                      {t.aProposDe(choisie.titre)}
                    </span>
                  </span>
                </span>
              </Link>
            </header>
            {mission && (
              <CarteMission
                key={choisie.id}
                demande={choisie.id}
                prenom={choisie.prenom}
                etat={mission}
              />
            )}
            <FilMessages
              key={`${choisie.id}-${choisie.statut}`}
              conversation={choisie}
              moi={moi}
              initiaux={messages}
            />
          </>
        ) : (
          <div className="grid flex-1 place-items-center p-8 text-center">
            <div>
              <p className="font-manuscrit text-4xl text-violet-fonce">{t.choisis}</p>
              <p className="mt-2 text-noir/70">
                {t.choisisTexte}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

async function AucuneConversation() {
  const t = (await textes()).messagerie;
  return (
    <div className="p-6">
      <p className="font-manuscrit text-3xl text-rouge">{t.aucune}</p>
      <p className="mt-2 text-sm text-noir/70">
        {t.aucuneTexte}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href="/annonces"
          className="bg-noir px-4 py-2 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge"
        >
          {t.voirAnnonces}
        </Link>
        <Link
          href="/profil/modifier#demandes-recues"
          className="border border-noir bg-white px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white"
        >
          {t.mesDemandes}
        </Link>
      </div>
    </div>
  );
}
