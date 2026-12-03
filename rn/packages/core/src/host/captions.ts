// Video captions, as on the old host (public/exercise-utils.js captionTracksFromExercise,
// public/host-room-quiz.js parseHostVideoWebVtt): the caption files a video exercise names, read
// from WebVTT, and the line to show at a moment.
import type { CmsExercise } from "./api.ts";
import { normalizeExerciseType } from "../room/exercise.ts";

export type CaptionTrack = { language: string; label: string; name: string; url: string };
export type CaptionCue = { start: number; end: number; text: string };

export const CAPTION_LANGUAGES = [
  { code: "en", label: "EN", name: "English" },
  { code: "zh", label: "中文", name: "Chinese" },
  { code: "yue", label: "粵", name: "Cantonese" },
  { code: "ja", label: "日本語", name: "Japanese" },
  { code: "ko", label: "한국어", name: "Korean" },
];

export function captionLanguage(value: unknown, fallback = "en"): string {
  const code = String(value || "").trim().toLowerCase().split(/[-_]/)[0];
  if (CAPTION_LANGUAGES.some((entry) => entry.code === code)) return code;
  const back = String(fallback || "en").trim().toLowerCase().split(/[-_]/)[0];
  return CAPTION_LANGUAGES.some((entry) => entry.code === back) ? back : "en";
}

export function captionTracksOf(exercise: CmsExercise | null | undefined): CaptionTrack[] {
  if (!exercise || normalizeExerciseType(exercise.type) !== "video") return [];
  const item: any = (Array.isArray((exercise as any).items) ? (exercise as any).items[0] : null) || {};
  const tracks: CaptionTrack[] = [];
  const seen = new Set<string>();
  const push = (lang: unknown, raw: unknown) => {
    const url = String(raw || "").trim();
    const language = captionLanguage(lang);
    if (!url || seen.has(language)) return;
    seen.add(language);
    const meta = CAPTION_LANGUAGES.find((entry) => entry.code === language) || { label: language.toUpperCase(), name: language };
    tracks.push({ language, label: meta.label, name: meta.name, url });
  };
  for (const track of Array.isArray(item.captionTracks) ? item.captionTracks : []) push(track?.language || track?.lang || track?.code, track?.url || track?.captionUrl);
  const legacy = item.captionUrl || item.subtitleUrl || item.captionsUrl || item.caption_url || "";
  if (legacy) push(item.captionLanguage || item.captionLang || "en", legacy);
  return tracks;
}

function seconds(value: string): number {
  const m = String(value || "").trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/);
  if (!m) return NaN;
  return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0) + Number(String(m[4] || "0").padEnd(3, "0").slice(0, 3)) / 1000;
}

export function parseWebVtt(text: string): CaptionCue[] {
  const lines = String(text || "").replace(/^﻿/, "").replace(/\r/g, "").split("\n");
  const cues: CaptionCue[] = [];
  let i = /^WEBVTT/i.test(lines[0] || "") ? 1 : 0;
  while (i < lines.length) {
    while (i < lines.length && !lines[i].trim()) i++;
    if (i >= lines.length) break;
    let line = lines[i].trim();
    if (/^\d+$/.test(line)) line = (lines[++i] || "").trim();
    const timing = line.match(/^((?:\d{1,2}:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,3})?)\s*-->\s*((?:\d{1,2}:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,3})?)/);
    i++;
    if (!timing) continue;
    const text: string[] = [];
    while (i < lines.length && lines[i].trim()) text.push(lines[i++].trim());
    const start = seconds(timing[1]);
    const end = seconds(timing[2]);
    if (Number.isFinite(start) && Number.isFinite(end) && end > start && text.length) cues.push({ start, end, text: text.join("\n") });
  }
  return cues;
}

export function cueAt(cues: CaptionCue[] | undefined, time: number): string {
  const cue = (cues || []).find((c) => time >= c.start && time < c.end);
  return cue ? cue.text : "";
}
