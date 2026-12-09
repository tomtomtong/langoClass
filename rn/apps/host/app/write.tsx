// Writing practice (stroke order): watch a character being written, trace it, get it graded.
// Open from Home; the learner can be the teacher on a tablet or a student sitting at the host.
import { Redirect, router } from "expo-router";
import { useI18n } from "@lango/ui";
import { WritingPractice, writingT } from "@lango/writing";
import { useHostSession } from "../src/HostSession.tsx";
import { Screen } from "../src/kit.tsx";

export default function Write() {
  const { locale } = useI18n();
  const { user } = useHostSession();
  if (!user) return <Redirect href="/" />;
  const goHome = () => router.replace("/home");
  return (
    <Screen title={writingT(locale)("entry")} onBack={goHome}>
      <WritingPractice locale={locale} onExit={goHome} maxCanvas={480} showTitle={false} />
    </Screen>
  );
}
