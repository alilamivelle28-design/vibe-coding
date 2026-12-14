import { type NextRequest } from "next/server";
import { confirmerLien } from "@/lib/supabase/confirmer";

// Lien du mail de confirmation d'inscription : le compte est ouvert, on arrive sur le flux d'annonces.
export async function GET(request: NextRequest) {
  return confirmerLien(request, "/annonces");
}
