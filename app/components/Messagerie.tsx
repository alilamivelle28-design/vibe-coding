import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "./Avatar";
import FilMessages from "./FilMessages";
import { COLONNES_MESSAGE, dateCourte, etiquetteStatut, type Conversation, type Message } from "@/lib/messagerie";
import { estAccessoire, estPersonnage } from "@/lib/profil";
import { exigerConnexion } from "@/lib/supabase/connexion";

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
  const lienPhoto = (c: Conversation) => (c.photo ? (liens.get(c.photo) ?? null) : null);

  let messages: Message[] = [];
  if (choisie?.statut === "acceptee") {
    const { data: lus } = await supabase
      .from("messages")
      .select(COLONNES_MESSAGE)
      .eq("demande", choisie.id)
      .order("cree_le", { ascending: true })
      .limit(500);
    messages = (lus ?? []) as Message[];
  }

  return (
    <div className="grid h-[calc(100dvh-9.5rem)] min-h-[420px] overflow-hidden rounded-[28px] border-2 border-noir/10 bg-white grid-cols-[minmax(0,1fr)] md:grid-cols-[320px_minmax(0,1fr)] lg:grid-cols-[360px_minmax(0,1fr)]">
      {/* La liste : cachée sur téléphone quand une conversation est ouverte. */}
      <nav
        aria-label="Mes conversations"
        className={`min-h-0 flex-col overflow-y-auto border-noir/10 bg-lavande/60 md:flex md:border-r-2 ${choisie ? "hidden" : "flex"}`}
      >
        {error ? (
          <p role="alert" className="p-5 font-semibold text-rouge">
            Les conversations n&apos;ont pas pu être chargées. Recharge la page dans un instant.
          </p>
        ) : conversations.length === 0 ? (
          <AucuneConversation />
        ) : (
          <ul>
            {conversations.map((c) => {
              const active = c.id === choisie?.id;
              const deMoi = c.dernier_texte ? c.dernier_auteur === moi : c.je_demande;
              const apercu = c.dernier_texte ?? c.demande_texte;
              const etiquette = etiquetteStatut(c.statut);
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
                        <span className="shrink-0 text-xs text-noir/60">{dateCourte(c.dernier_le)}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        {etiquette && (
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.statut === "refusee" ? "bg-gris text-noir/70" : "bg-jaune text-noir"}`}
                          >
                            {etiquette}
                          </span>
                        )}
                        <span className="truncate text-xs font-semibold uppercase tracking-wide text-violet-fonce">{c.titre}</span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${c.non_lus ? "font-semibold text-noir" : "text-noir/70"}`}>
                          {apercu ? `${deMoi ? "Toi : " : ""}${apercu}` : "Dis bonjour 👋"}
                        </span>
                        {c.non_lus > 0 && (
                          <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-rouge px-1.5 text-xs leading-5 text-white">
                            {c.non_lus}
                            <span className="sr-only"> non lu{c.non_lus > 1 ? "s" : ""}</span>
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
      <section aria-label={choisie ? `Conversation avec ${choisie.prenom}` : "Conversation"} className={`min-h-0 min-w-0 flex-col md:flex ${choisie ? "flex" : "hidden"}`}>
        {choisie ? (
          <>
            <header className="flex items-center gap-3 border-b-2 border-noir/10 px-4 py-3">
              <Link
                href="/messagerie"
                aria-label="Retour aux conversations"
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
                    {etiquetteStatut(choisie.statut) && (
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${choisie.statut === "refusee" ? "bg-gris text-noir/70" : "bg-jaune text-noir"}`}
                      >
                        {etiquetteStatut(choisie.statut)}
                      </span>
                    )}
                    <span className="truncate text-xs font-semibold uppercase tracking-wide text-violet-fonce">
                      À propos de « {choisie.titre} »
                    </span>
                  </span>
                </span>
              </Link>
            </header>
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
              <p className="font-manuscrit text-4xl text-violet-fonce">choisis une conversation.</p>
              <p className="mt-2 text-noir/70">
                Tes demandes de contact, envoyées et reçues. Une fois la demande acceptée, vous pouvez vous écrire.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function AucuneConversation() {
  return (
    <div className="p-6">
      <p className="font-manuscrit text-3xl text-rouge">pas encore de conversation.</p>
      <p className="mt-2 text-sm text-noir/70">
        Demande le contact sur une annonce : la demande apparaît ici, « en attente », puis tu peux écrire dès
        qu&apos;elle est acceptée.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href="/annonces"
          className="bg-noir px-4 py-2 font-titres text-base uppercase tracking-wide text-white hover:bg-rouge"
        >
          Voir les annonces
        </Link>
        <Link
          href="/profil/modifier#demandes-recues"
          className="border border-noir bg-white px-4 py-2 text-sm font-bold uppercase tracking-wide hover:bg-noir hover:text-white"
        >
          Mes demandes
        </Link>
      </div>
    </div>
  );
}
