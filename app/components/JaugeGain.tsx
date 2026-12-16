import { CAMPUS, type Campus } from "@/lib/annonces";
import { calculerGain, EMOJIS_BADGE, MISSIONS_BADGE } from "@/lib/notes";
import type { Dictionnaire } from "@/lib/i18n/textes";

// Ce qu'il faut pour personnaliser la jauge : MES missions (mes_missions_par_categorie, 017),
// mon total, et le top 10 « missions » de mon campus. Chargé une fois par la page des annonces.
export type Progression = {
  moi: string;
  parCategorie: Record<string, number>;
  total: number;
  campus: Campus | null;
  classementCampus: { id: string; nb_missions: number }[] | null;
};

// La jauge « ce que tu y gagnes », sur une annonce « Je cherche » d'un autre étudiant :
// si je rends ce service, où en est mon badge de la catégorie, et ma place au classement de mon campus.
export default function JaugeGain({
  categorie,
  progression,
  t: textesSite,
}: {
  categorie: string;
  progression: Progression;
  t: Dictionnaire;
}) {
  const t = textesSite.annonces.jauge;
  const nom = textesSite.fiche.badgesDroles[categorie]?.nom ?? textesSite.listes.categories[categorie] ?? categorie;
  const g = calculerGain(
    progression.parCategorie[categorie] ?? 0,
    progression.total,
    progression.classementCampus,
    progression.moi,
  );
  const campus = progression.campus ? CAMPUS[progression.campus] : null;

  return (
    <div className="mt-3 rounded-2xl bg-lavande px-3 py-2.5 text-sm">
      <p className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wide text-violet-fonce">🎯 {t.titre}</span>
        {!g.dejaBadge && <span className="text-xs text-noir/60">{t.progression(g.avant, MISSIONS_BADGE)}</span>}
      </p>
      <div className="mt-1.5 flex items-center gap-2">
        <span aria-hidden className={`text-xl leading-none ${g.dejaBadge || g.restant === 0 ? "" : "opacity-50 grayscale"}`}>
          {EMOJIS_BADGE[categorie] ?? "⭐"}
        </span>
        {/* 3 cases : missions déjà faites, celle-ci (qui clignote doucement), celles qui restent. */}
        {!g.dejaBadge && (
          <span aria-hidden className="flex flex-1 gap-1">
            {Array.from({ length: MISSIONS_BADGE }, (_, i) => (
              <span
                key={i}
                className={`h-2.5 flex-1 rounded-full ${
                  i < g.avant ? "bg-violet-fonce" : i === g.avant ? "animate-pulse bg-jaune ring-1 ring-noir/30" : "bg-white"
                }`}
              />
            ))}
          </span>
        )}
      </div>
      <p className="mt-1.5 font-semibold leading-snug">
        {g.dejaBadge ? t.dejaBadge(nom) : g.restant === 0 ? t.badgeAuBout(nom) : t.encore(g.restant, nom)}
      </p>
      {campus && g.rangApres !== null && (
        <p className="mt-0.5 text-xs text-noir/70">
          {g.rangApres > 10
            ? t.horsTop(campus)
            : g.rangAvant === g.rangApres
              ? g.rangApres === 1
                ? t.resteNumeroUn(campus)
                : t.garde(g.rangApres, campus)
              : t.rang(g.rangApres, campus)}
        </p>
      )}
    </div>
  );
}
