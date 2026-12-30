// A lesson the family does not have yet: a parent gets it in the parent app, with Lango Plus or Lango Coin (this site
// takes no money), and this screen unlocks by itself. ?lesson=<id>. The parent app comes back here on one device.
import { useEffect } from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { lessonGate, storeLink } from "@lango/core";
import { useI18n } from "@lango/ui";
import { useHostSession } from "../../src/HostSession.tsx";
import { loadAccount, useFamilyAccount } from "../../src/familyAccount.ts";
import { signInHref, useFamilyLessons, useStartFamily } from "../../src/familyLessons.ts";
import { setLinkLesson } from "../../src/oldHost.ts";
import { ParentPage, parentLang } from "../../src/stage/ParentPage.tsx";
import { nav } from "../../src/stage/Transition.tsx";

// The server asks the parent app at most every few seconds (worker/family-store.js).
const LOOK_EVERY_MS = 4000;

export default function FamilyUnlock() {
  const { t } = useI18n();
  const { api, prefs } = useHostSession();
  const { lesson = "" } = useLocalSearchParams<{ lesson?: string }>();
  const account = useFamilyAccount();
  const { data: lessons, error: loadError } = useFamilyLessons();
  const { start, opening, error } = useStartFamily();
  const course = lessons?.find((item) => item.lessonId === lesson) || null;
  const gate = course && account.ready ? lessonGate(course, account, Date.now()) : null;
  const waiting = gate === "buy" && account.signedIn;

  useEffect(() => {
    if (!waiting) return;
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    const look = async () => {
      await loadAccount(api, true);
      if (alive) timer = setTimeout(look, LOOK_EVERY_MS);
    };
    void look();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [api, waiting]);

  const back = () => {
    setLinkLesson(lesson);
    nav.replace("/play/courses");
  };
  // Nobody to buy it for yet; or it is gone, or not for sale.
  if (course && account.ready && !account.signedIn && gate !== "yes") return <Redirect href={signInHref(course) as any} />;
  if ((lessons && !course) || gate === "soon" || gate === "shut") return <Redirect href="/play/courses" />;

  if (gate === "yes")
    return (
      <ParentPage
        id="unlock"
        title={t("play.unlocked")}
        onBack={back}
        url=""
        cover={course}
        text={error || t("play.unlockedBody", { name: course!.name })}
        wrong={!!error}
        steps={[]}
        button={{ label: t(opening ? "class.creating" : "play.start"), onPress: () => void start(course!), disabled: opening, testID: "unlock-start" }}
        main
      />
    );

  const lang = parentLang(prefs.locale);
  const how = course?.tier === "special" ? "play.unlockSpecial" : course?.coins ? "play.unlockBoth" : "play.unlockPlus";
  const failed = !!loadError && !lessons;
  return (
    <ParentPage
      id="unlock"
      title={t("play.unlockTitle")}
      onBack={back}
      url={waiting ? storeLink(account, lesson, lang) : ""}
      text={failed ? t("play.openFailed") : course ? t(how, { name: course.name, n: course.coins || 0 }) : t("course.loading")}
      wrong={failed}
      steps={failed ? [] : [t("play.signIn1"), t("play.unlock2"), t("play.unlock3")]}
      button={{ label: t("play.unlockHere"), onPress: () => window.location.assign(storeLink(account, lesson, lang, true)), disabled: !waiting, testID: "unlock-here" }}
    />
  );
}
