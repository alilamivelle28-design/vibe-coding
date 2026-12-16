import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./env";

// Rafraîchit la session à chaque visite, pour que l'utilisateur reste connecté.
// `reecriture` : la page à servir à la place (la même avec la langue devant, voir proxy.ts).
export async function updateSession(request: NextRequest, reecriture?: URL) {
  const suite = () => (reecriture ? NextResponse.rewrite(reecriture, { request }) : NextResponse.next({ request }));
  let response = suite();

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = suite();
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Ne rien mettre entre createServerClient et getClaims (sinon déconnexions aléatoires).
  const { data } = await supabase.auth.getClaims();

  // Déjà connecté : la page d'arrivée (connexion) renvoie directement vers l'accueil des connectés.
  if (request.nextUrl.pathname === "/" && data?.claims?.sub) {
    const redirection = NextResponse.redirect(new URL("/accueil", request.url));
    // Garde les cookies de session rafraîchis juste au-dessus.
    response.cookies.getAll().forEach((cookie) => redirection.cookies.set(cookie));
    response.headers.forEach((valeur, cle) => {
      if (cle.toLowerCase() === "cache-control") redirection.headers.set(cle, valeur);
    });
    return redirection;
  }

  return response;
}
