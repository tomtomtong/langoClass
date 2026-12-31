// The family's account in Settings: who is signed in, and the button to sign in or out. Null where nobody can sign in.
import { useEffect, useState } from "react";
import { Linking } from "react-native";
import { useI18n } from "@lango/ui";
import { FAMILY } from "./family.ts";
import { loadAccount, signOutFamily, useFamilyAccount } from "./familyAccount.ts";
import { dateOf, signInHref } from "./familyLessons.ts";
import { useHostSession } from "./HostSession.tsx";
import { parentLang } from "./stage/ParentPage.tsx";
import { nav } from "./stage/Transition.tsx";

// Opens the parent app's privacy policy in this screen's language. Null where there is none to open.
export function usePrivacy(): (() => void) | null {
  const { prefs } = useHostSession();
  const { privacy } = useFamilyAccount();
  return FAMILY && privacy ? () => void Linking.openURL(`${privacy}?lang=${parentLang(prefs.locale)}`) : null;
}

export type AccountCard = { title: string; line: string; button: string; signedIn: boolean; press: () => void };
export function useAccountCard(): AccountCard | null {
  const { t } = useI18n();
  const { api, prefs } = useHostSession();
  const account = useFamilyAccount();
  const [failed, setFailed] = useState(false);
  // Coins and Lango Plus change in the parent app.
  useEffect(() => {
    if (FAMILY) void loadAccount(api, true);
  }, [api]);
  if (!FAMILY || (!account.signedIn && !account.canSignIn)) return null;
  if (!account.signedIn) return { title: t("play.account"), line: t("play.accountOut"), button: t("play.signIn"), signedIn: false, press: () => nav.replace(signInHref()) };
  const has = [account.plusUntil > Date.now() ? t("play.accountPlus", { date: dateOf(account.plusUntil, prefs.locale) }) : t("play.accountNoPlus"), t("play.coins", { n: account.coins ?? 0 })].join(" · ");
  return {
    title: account.name ? `${t("play.account")} · ${account.name}` : t("play.account"),
    line: failed ? t("play.openFailed") : account.coins === null ? t("play.accountIn") : has,
    button: t("play.signOut"),
    signedIn: true,
    press: () => {
      setFailed(false);
      signOutFamily(api).catch(() => setFailed(true));
    },
  };
}
