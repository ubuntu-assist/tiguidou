import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { services } from "../../server/services";
import { SESSION_COOKIE } from "../../server/sessions";

export const metadata: Metadata = { title: "Ton espace" };
export const dynamic = "force-dynamic";

export default async function SpacePage() {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  const s = services();
  const candidateId = await s.sessions.read(cookie, s.clock.now());
  if (candidateId === null) redirect("/connexion");
  return (
    <>
      <h1 className="mt-8 font-display text-3xl font-bold text-indigo">Ton espace</h1>
      <p className="mt-2">Connexion réussie.</p>
    </>
  );
}
