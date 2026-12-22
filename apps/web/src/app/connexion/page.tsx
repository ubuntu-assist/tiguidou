import type { Metadata } from "next";

import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Connexion" };

export default function SignInPage() {
  return (
    <>
      <h1 className="mt-8 font-display text-3xl font-bold text-indigo">Connexion</h1>
      <p className="mt-2">Reçois un code par WhatsApp ou par SMS.</p>
      <SignInForm />
    </>
  );
}
