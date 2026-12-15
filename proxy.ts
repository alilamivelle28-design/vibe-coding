import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { COOKIE_LANGUE, cheminAvecLangue, cheminSansLangue, langueDuCookie } from "@/lib/i18n/langues";

export async function proxy(request: NextRequest) {
  // Langue : /annonces est servie par /fr/annonces (ou /en, /es selon le cookie), sans changer l'adresse.
  const chemin = request.nextUrl.pathname;
  let reecriture: URL | undefined;
  if (cheminSansLangue(chemin)) {
    reecriture = request.nextUrl.clone();
    reecriture.pathname = cheminAvecLangue(chemin, langueDuCookie(request.cookies.get(COOKIE_LANGUE)?.value));
  }
  return await updateSession(request, reecriture);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
