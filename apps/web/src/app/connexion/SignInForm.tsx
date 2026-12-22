"use client";

import { SMS_FALLBACK_OFFER } from "@tiguidou/domain";
import { Button } from "@tiguidou/ui";
import { useActionState } from "react";

import { signInAction } from "./actions";
import { INITIAL_SIGN_IN_STATE } from "./state";

const FIELD = "mt-1 block min-h-11 w-full rounded-sm border border-line bg-white px-3 text-base text-indigo";
const LABEL = "block font-text text-sm font-bold text-indigo";

export function SignInForm() {
  const [state, action, pending] = useActionState(signInAction, INITIAL_SIGN_IN_STATE);
  const alert =
    state.message === null ? null : (
      <p role="alert" className="mt-4 rounded-sm bg-white p-3 text-sm text-rose-deep">
        {state.message}
      </p>
    );

  if (state.step === "code") {
    return (
      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="intent" value="verify" />
        <input type="hidden" name="country" value={state.country} />
        <input type="hidden" name="phone" value={state.phone} />
        <label className={LABEL}>
          Code reçu
          <input
            name="code"
            className={`${FIELD} tracking-widest`}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
          />
        </label>
        <Button type="submit" disabled={pending} className="w-full">
          Me connecter
        </Button>
        {alert}
      </form>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="intent" value="request" />
      <label className={LABEL}>
        Pays
        <select name="country" defaultValue={state.country} className={FIELD}>
          <option value="CM">Cameroun</option>
          <option value="CI">Côte d&apos;Ivoire</option>
        </select>
      </label>
      <label className={LABEL}>
        Ton numéro de téléphone
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          defaultValue={state.phone}
          className={FIELD}
          required
        />
      </label>
      <fieldset>
        <legend className={LABEL}>Recevoir le code</legend>
        <div className="mt-2 flex gap-6">
          <label className="flex min-h-11 items-center gap-2 text-base">
            <input
              type="radio"
              name="channel"
              value="whatsapp"
              defaultChecked
              className="size-5 accent-indigo"
            />
            Par WhatsApp
          </label>
          <label className="flex min-h-11 items-center gap-2 text-base">
            <input type="radio" name="channel" value="sms" className="size-5 accent-indigo" />
            Par SMS
          </label>
        </div>
      </fieldset>
      <Button type="submit" disabled={pending} className="w-full">
        Recevoir mon code
      </Button>
      {state.offerSms && (
        <Button
          type="submit"
          name="intent"
          value="request-sms"
          variant="secondary"
          disabled={pending}
          className="w-full"
        >
          {SMS_FALLBACK_OFFER}
        </Button>
      )}
      {alert}
    </form>
  );
}
