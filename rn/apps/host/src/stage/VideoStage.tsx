// The video on the big screen in the old host's look (public/host.html .host-video-container,
// public/host-room-quiz.js showHostVideoExercise): the purple card with the white frame, the
// video, its captions (WebVTT, syncHostVideoCaptionDisplay) and the control bar that hides while
// it plays: play, time, scrubber, speed, caption language, captions on/off and sound.
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type GestureResponderEvent } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { LinearGradient } from "expo-linear-gradient";
import { useEvent } from "expo";
import { VideoView, type VideoPlayer } from "expo-video";
import Svg, { Path, Rect } from "react-native-svg";
import { cueAt, parseWebVtt, type CaptionCue, type CaptionTrack } from "@lango/core";
import { useI18n } from "@lango/ui";
import { RoomBar, T } from "./kit.tsx";
import { web } from "./css.ts";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const ORANGE = ["#FFE082", "#FFC947", "#FF9F43", "#F97316"] as const;

function clock(sec: number): string {
  const n = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}

function useCues(url: string): CaptionCue[] {
  const [cues, setCues] = useState<CaptionCue[]>([]);
  useEffect(() => {
    setCues([]);
    if (!url) return;
    let alive = true;
    fetch(url)
      .then((r) => (r.ok ? r.text() : ""))
      .then((text) => alive && setCues(parseWebVtt(text)), () => {});
    return () => {
      alive = false;
    };
  }, [url]);
  return cues;
}

export function VideoStage({ player, tracks, trackUrl, ended, onReplay }: { player: VideoPlayer; tracks: CaptionTrack[]; trackUrl: (t: CaptionTrack) => string; ended: boolean; onReplay: () => void }) {
  const { t } = useI18n();
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const { currentTime } = useEvent(player, "timeUpdate", { currentTime: 0, currentLiveTimestamp: null, currentOffsetFromLive: null, bufferedPosition: 0 });
  const { muted } = useEvent(player, "mutedChange", { muted: player.muted });
  const [speed, setSpeed] = useState(1);
  const [lang, setLang] = useState(0);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [controls, setControls] = useState(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [barWidth, setBarWidth] = useState(597);

  useEffect(() => {
    player.timeUpdateEventInterval = 0.25;
  }, [player]);
  const track = tracks[lang] || null;
  const cues = useCues(track ? trackUrl(track) : "");
  const caption = captionsOn ? cueAt(cues, currentTime) : "";
  const duration = player.duration || 0;

  // The bar stays while paused; while playing it goes after a moment and comes back on a touch.
  const wake = () => {
    setControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControls(false), 2600);
  };
  useEffect(() => {
    if (isPlaying) wake();
    else {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setControls(true);
    }
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [isPlaying]);

  const toggle = () => {
    wake();
    if (isPlaying) player.pause();
    else if (ended) onReplay();
    else player.play();
  };
  const seek = (e: GestureResponderEvent) => {
    wake();
    if (!duration) return;
    player.currentTime = Math.max(0, Math.min(1, e.nativeEvent.locationX / barWidth)) * duration;
  };
  const nextSpeed = () => {
    wake();
    const v = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(v);
    player.playbackRate = v;
  };
  const share = duration ? Math.min(1, currentTime / duration) : 0;

  return (
    <>
      <RoomBar />
      <LinearGradient colors={["rgba(177,25,128,0.8)", "rgba(116,60,155,0.8)"]} start={{ x: 0, y: 0.47 }} end={{ x: 1, y: 0.53 }} style={s.card} />
      <View style={s.frame}>
        <VideoView player={player} style={s.video} contentFit="cover" nativeControls={false} />
        <FocusPressable style={StyleSheet.absoluteFill} onPress={toggle} accessibilityLabel={isPlaying ? t("video.pause") : t("video.play")} testID="video-surface" />
        {!!caption && (
          <View style={[s.caption, { bottom: controls ? 129 : 36 }]} pointerEvents="none" accessibilityLiveRegion="polite">
            <T w={800} size={33} color="#FFFFFF" style={[s.captionText, web({ textShadow: "0 3px 0 rgba(0,0,0,0.45)" })]}>
              {caption}
            </T>
          </View>
        )}
      </View>
      {controls && (
        <LinearGradient colors={["rgba(177,25,128,0.86)", "rgba(116,60,155,0.86)"]} style={[s.bar, web({ boxShadow: "0 12px 0 rgba(0,0,0,0.18), 0 3px 18px rgba(255,105,180,0.45), inset 0 0 15px rgba(255,255,255,0.35)" })]}>
          <Circle onPress={toggle} label={isPlaying ? t("video.pause") : t("video.play")} testID="play-pause">
            <Svg width={26} height={26} viewBox="0 0 24 24">
              {isPlaying ? (
                <>
                  <Rect x={5} y={4} width={5} height={16} rx={1.5} fill="#fff" />
                  <Rect x={14} y={4} width={5} height={16} rx={1.5} fill="#fff" />
                </>
              ) : (
                <Path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" fill="#fff" />
              )}
            </Svg>
          </Circle>
          <T size={27} color="#FFFFFF" style={s.time}>
            {clock(currentTime)}
          </T>
          <FocusPressable onPress={seek} onLayout={(e) => setBarWidth(e.nativeEvent.layout.width || 597)} style={s.scrub} accessibilityRole="adjustable" accessibilityLabel={`${clock(currentTime)} / ${clock(duration)}`} testID="video-scrub">
            <View style={[s.scrubFill, { width: `${share * 100}%` }]} />
            <View style={[s.knob, { left: Math.max(0, Math.min(barWidth - 51, share * barWidth - 25.5)) }]} />
          </FocusPressable>
          <T size={27} color="#FFFFFF" style={s.time}>
            {clock(duration)}
          </T>
          <Chip label={`${speed}x`} width={66} onPress={nextSpeed} testID="video-speed" />
          {(
            <Chip
              label={track?.label || "EN"}
              width={68}
              on={tracks.length > 0}
              disabled={tracks.length < 2}
              onPress={() => {
                wake();
                if (tracks.length) setLang((n) => (n + 1) % tracks.length);
              }}
              testID="video-caption-language"
            />
          )}
          <Chip
            // The old page's chip says 字幕 in every language (host.html #host-video-cc); its spoken name is translated.
            label="字幕"
            size={21}
            width={79}
            on={captionsOn && tracks.length > 0}
            disabled={!tracks.length}
            onPress={() => {
              wake();
              setCaptionsOn((v) => !v);
            }}
            a11y={tracks.length ? (captionsOn ? t("video.hideSubtitles") : t("video.showSubtitles")) : t("video.noSubtitles")}
            testID="video-captions"
          />
          <Circle
            onPress={() => {
              wake();
              player.muted = !player.muted;
            }}
            label={muted ? t("video.unmute") : t("video.mute")}
            testID="video-sound"
          >
            <Svg width={28} height={28} viewBox="0 0 24 24">
              <Path d="M4 9v6h4l5 4V5L8 9H4z" fill="#fff" />
              {muted ? <Path d="M16 9l5 6M21 9l-5 6" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" /> : <Path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" strokeWidth={2} strokeLinecap="round" fill="none" />}
            </Svg>
          </Circle>
        </LinearGradient>
      )}
    </>
  );
}

function Circle({ onPress, label, testID, children }: { onPress: () => void; label: string; testID: string; children: React.ReactNode }) {
  return (
    <FocusPressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
      <LinearGradient colors={ORANGE} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[s.circle, web({ boxShadow: "inset 0 -3px 0 rgba(0,0,0,0.12), 0 4px 0 rgba(194,65,12,0.45)" })]}>
        {children}
      </LinearGradient>
    </FocusPressable>
  );
}

// .host-video-text-btn; greyed out (:disabled) when the video has nothing to switch.
function Chip({ label, width, onPress, on = true, disabled, size = 22.5, a11y, testID }: { label: string; width: number; onPress: () => void; on?: boolean; disabled?: boolean; size?: number; a11y?: string; testID: string }) {
  return (
    <FocusPressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={a11y || label} accessibilityState={{ selected: on, disabled: !!disabled }} testID={testID} style={[s.chip, { width }, disabled ? { opacity: 0.42, backgroundColor: "rgba(255,255,255,0.1)" } : { opacity: on ? 1 : 0.6 }]}>
      <T size={size} color={disabled ? "rgba(255,255,255,0.75)" : "#FFFFFF"}>
        {label}
      </T>
    </FocusPressable>
  );
}

const s = StyleSheet.create({
  card: { position: "absolute", left: 246, top: 138, width: 1428, height: 836, borderRadius: 60, borderWidth: 6, borderColor: "#FC7DBA" },
  frame: { position: "absolute", left: 318, top: 195, width: 1284, height: 722, backgroundColor: "#000000", overflow: "hidden" },
  video: { width: "100%", height: "100%" },
  caption: { position: "absolute", left: 42, right: 42, paddingVertical: 12, paddingHorizontal: 21, borderRadius: 21, backgroundColor: "rgba(20,12,40,0.55)", alignItems: "center" },
  captionText: { lineHeight: 45, textAlign: "center" },
  bar: {
    position: "absolute",
    left: 348,
    top: 810,
    width: 1224,
    height: 81,
    borderRadius: 999,
    borderWidth: 4.5,
    borderColor: "rgba(255,255,255,0.5)",
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 18.5,
    gap: 15,
  },
  circle: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center" },
  time: { width: 72, textAlign: "center" },
  scrub: { width: 597, height: 27, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.35)", justifyContent: "center" },
  // ::-webkit-slider-thumb: 34px with a 4px edge, in the 1.5x bar.
  knob: { position: "absolute", top: -12, width: 51, height: 51, borderRadius: 26, backgroundColor: "#FD7EC2", borderWidth: 6, borderColor: "rgba(255,255,255,0.78)", ...web({ backgroundImage: "linear-gradient(180deg, #ff7fca 0%, #fc7dba 100%)", boxShadow: "0 6px 0 rgba(0,0,0,0.2), 0 0 18px rgba(255,105,180,0.75)" }) },
  scrubFill: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "#FFD84D", borderRadius: 999 },
  chip: { height: 51, borderRadius: 999, borderWidth: 3, borderColor: "rgba(255,255,255,0.55)", backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
});
