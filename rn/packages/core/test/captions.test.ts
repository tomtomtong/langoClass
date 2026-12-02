import { test } from "node:test";
import assert from "node:assert/strict";
import { captionTracksOf, cueAt, parseWebVtt } from "../src/host/captions.ts";

test("caption tracks come from captionTracks, then the legacy url", () => {
  const ex: any = { type: "video", items: [{ captionTracks: [{ lang: "zh-HK", url: "/a.vtt" }, { language: "en", captionUrl: "/b.vtt" }], subtitleUrl: "/c.vtt" }] };
  assert.deepEqual(captionTracksOf(ex).map((t) => [t.language, t.url, t.label]), [["zh", "/a.vtt", "中文"], ["en", "/b.vtt", "EN"]]);
  assert.deepEqual(captionTracksOf({ type: "mcq" } as any), []);
});

test("WebVTT cues are read with ids, hours and line breaks", () => {
  const cues = parseWebVtt("WEBVTT\n\n1\n00:00:01.000 --> 00:00:02.500\nHello\nthere\n\n00:03.000 --> 00:04.000 align:start\nApple\n");
  assert.deepEqual(cues, [{ start: 1, end: 2.5, text: "Hello\nthere" }, { start: 3, end: 4, text: "Apple" }]);
  assert.equal(cueAt(cues, 3.5), "Apple");
  assert.equal(cueAt(cues, 2.7), "");
});
