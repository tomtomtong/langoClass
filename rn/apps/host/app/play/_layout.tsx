// The family host: play at home on one big screen with everyone's phones, with no login. Only
// the web page opened at /host-next/play is one (src/family.ts); in the app and the teacher's host these are shut.
import { Redirect, Slot } from "expo-router";
import { FAMILY } from "../../src/family.ts";

export default function FamilyLayout() {
  return FAMILY ? <Slot /> : <Redirect href="/" />;
}
