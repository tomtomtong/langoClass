// Signing a family in with their Lango parent account: this screen shows a QR code, a parent opens it on a phone, signs
// in to the parent app there and says yes, and this screen signs in by itself (worker/family.js). On one device the
// parent app opens here instead and comes back. ?to=<lesson>: the lesson it was for, opened again afterwards.
import { useEffect, useRef, useState } from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { formatPairCode } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../../src/HostSession.tsx";
import { loadAccount, useFamilyAccount } from "../../src/familyAccount.ts";
import { setLinkLesson } from "../../src/oldHost.ts";
import { loadJson, removeKey, saveJson } from "../../src/storage";
import { ParentPage, parentLang } from "../../src/stage/ParentPage.tsx";
import { nav } from "../../src/stage/Transition.tsx";

const CLAIM_EVERY_MS = 2000;
// The code this screen waits on, kept while this same device is away in the parent app.
const WAITING_KEY = "lango_play_sign_in";
type Waiting = { code: string; claimId: string; url: string; ends: number; to: string };

export default function FamilySignIn() {
  const { t } = useI18n();
  const { api, prefs } = useHostSession();
  const { to = "" } = useLocalSearchParams<{ to?: string }>();
  const account = useFamilyAccount();
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const [state, setState] = useState<"loading" | "waiting" | "expired" | "error">("loading");
  const [round, setRound] = useState(0);
  const lesson = useRef(to);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    setState("loading");
    const wait = (sign: Waiting) => {
      setWaiting(sign);
      setState("waiting");
      const ask = async () => {
        if (!alive) return;
        if (Date.now() >= sign.ends) return over();
        const status = await api.familySignInClaim(sign.claimId).catch(() => "waiting" as const);
        if (!alive) return;
        if (status === "done") {
          removeKey(WAITING_KEY);
          return void loadAccount(api);
        }
        if (status === "expired") return over();
        timer = setTimeout(ask, CLAIM_EVERY_MS);
      };
      void ask();
    };
    const over = () => {
      removeKey(WAITING_KEY);
      setState("expired");
    };
    const kept = loadJson<Waiting | null>(WAITING_KEY, null);
    if (kept && kept.ends > Date.now() && !round) {
      lesson.current ||= kept.to;
      wait(kept);
    } else {
      api
        .familySignInStart()
        .then((made) => {
          const sign = { code: made.code, claimId: made.claimId, url: made.url, ends: Date.now() + made.expiresIn * 1000, to: lesson.current };
          if (alive) wait(sign);
        })
        .catch(() => alive && setState("error"));
    }
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [api, round]);

  // Signed in, now or before: on to the lesson, or home.
  if (account.signedIn) {
    setLinkLesson(lesson.current);
    return <Redirect href={lesson.current ? "/play/courses" : "/play"} />;
  }

  const back = () => {
    removeKey(WAITING_KEY);
    setLinkLesson(lesson.current);
    nav.replace(lesson.current ? "/play/courses" : "/play");
  };
  const url = waiting ? `${waiting.url}&lang=${parentLang(prefs.locale)}` : "";
  const here = () => {
    if (!waiting) return;
    saveJson(WAITING_KEY, { ...waiting, to: lesson.current });
    window.location.assign(`${url}&back=1`);
  };
  const again = () => setRound((n) => n + 1);
  const code = waiting ? formatPairCode(waiting.code) : "";
  const problem = state === "expired" ? t("play.codeOver") : state === "error" ? t("play.openFailed") : "";
  return (
    <ParentPage
      id="sign-in"
      title={t("play.signInTitle")}
      onBack={back}
      url={problem ? "" : url}
      code={problem ? "" : code}
      text={problem || t("play.signInBody")}
      wrong={!!problem}
      steps={problem ? [] : [t("play.signIn1"), t("play.signIn2"), t("play.signIn3")]}
      button={problem ? { label: t("play.newCode"), onPress: again, testID: "sign-in-again" } : { label: t("play.signInHere"), onPress: here, disabled: !waiting, testID: "sign-in-here" }}
      main={!!problem}
    />
  );
}
