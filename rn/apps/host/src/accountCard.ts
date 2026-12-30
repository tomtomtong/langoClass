// The family's account in Settings: who is signed in, and the button to sign in or out. Null where nobody can sign in.
import { useState } from "react";
import { useI18n } from "@lango/ui";
import { FAMILY } from "./family.ts";
import { signOutFamily, useFamilyAccount } from "./familyAccount.ts";
import { signInHref } from "./familyLessons.ts";
import { useHostSession } from "./HostSession.tsx";
import { nav } from "./stage/Transition.tsx";

export type AccountCard = { title: string; line: string; button: string; signedIn: boolean; press: () => void };
export function useAccountCard(): AccountCard | null {
  const { t } = useI18n();
  const { api } = useHostSession();
  const account = useFamilyAccount();
  const [failed, setFailed] = useState(false);
  if (!FAMILY || (!account.signedIn && !account.canSignIn)) return null;
  if (!account.signedIn) return { title: t("play.account"), line: t("play.accountOut"), button: t("play.signIn"), signedIn: false, press: () => nav.replace(signInHref()) };
  return {
    title: account.name ? `${t("play.account")} · ${account.name}` : t("play.account"),
    line: t(failed ? "play.openFailed" : "play.accountIn"),
    button: t("play.signOut"),
    signedIn: true,
    press: () => {
      setFailed(false);
      signOutFamily(api).catch(() => setFailed(true));
    },
  };
}
