// The video on the big screen (host-room-quiz.js showHostVideoExercise): the 16:9 screen of the
// exercise stage, the captions (WebVTT) and the control bar that hides while it plays: play, time,
// scrubber, speed, caption language, captions on/off and sound.
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type GestureResponderEvent } from "react-native";
import { FocusPressable } from "../FocusPressable.tsx";
import { useEvent } from "expo";
import { VideoView, type VideoPlayer } from "expo-video";
import Svg, { Path, Rect } from "react-native-svg";
import { cueAt, parseWebVtt, type CaptionCue, type CaptionTrack } from "@lango/core";
import { useI18n } from "@lango/ui";
import { T } from "./kit.tsx";
import { GOLD, SCREEN } from "./show.tsx";
import { Enter } from "./Impact.tsx";
import { web } from "./css.ts";

const INK = "#2B1D62";
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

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
      <View style={s.frame}>
        <VideoView player={player} style={s.video} contentFit="cover" nativeControls={false} />
        <FocusPressable style={StyleSheet.absoluteFill} onPress={toggle} accessibilityLabel={isPlaying ? t("video.pause") : t("video.play")} testID="video-surface" />
        {!!caption && (
          <View style={[s.caption, { bottom: controls ? 150 : 40 }]} pointerEvents="none" accessibilityLiveRegion="polite">
            <T w={800} size={42} color="#FFFFFF" style={s.captionText}>
              {caption}
            </T>
          </View>
        )}
      </View>
      {controls && (
        <Enter style={s.bar} from={{ y: 24 }} duration={260}>
          <Circle onPress={toggle} label={isPlaying ? t("video.pause") : t("video.play")} testID="play-pause">
            <Svg width={26} height={26} viewBox="0 0 24 24">
              {isPlaying ? (
                <>
                  <Rect x={5} y={4} width={5} height={16} rx={1.5} fill={INK} />
                  <Rect x={14} y={4} width={5} height={16} rx={1.5} fill={INK} />
                </>
              ) : (
                <Path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" fill={INK} />
              )}
            </Svg>
          </Circle>
          <T size={30} color="#FFFFFF" style={s.time}>
            {clock(currentTime)}
          </T>
          <FocusPressable onPress={seek} onLayout={(e) => setBarWidth(e.nativeEvent.layout.width || 597)} style={s.scrub} accessibilityRole="adjustable" accessibilityLabel={`${clock(currentTime)} / ${clock(duration)}`} testID="video-scrub">
            <View style={s.track} pointerEvents="none">
              <View style={[s.scrubFill, { width: `${share * 100}%` }]} />
            </View>
            <View style={[s.knob, { left: Math.max(0, Math.min(barWidth - 38, share * barWidth - 19)) }]} pointerEvents="none" />
          </FocusPressable>
          <T size={30} color="#FFFFFF" style={s.time}>
            {clock(duration)}
          </T>
          <Chip label={`${speed}x`} width={92} onPress={nextSpeed} testID="video-speed" />
          {(
            <Chip
              label={track?.label || "EN"}
              width={92}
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
            size={26}
            width={92}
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
              <Path d="M4 9v6h4l5 4V5L8 9H4z" fill={INK} />
              {muted ? <Path d="M16 9l5 6M21 9l-5 6" stroke={INK} strokeWidth={2.2} strokeLinecap="round" /> : <Path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke={INK} strokeWidth={2} strokeLinecap="round" fill="none" />}
            </Svg>
          </Circle>
        </Enter>
      )}
    </>
  );
}

function Circle({ onPress, label, testID, children }: { onPress: () => void; label: string; testID: string; children: React.ReactNode }) {
  return (
    <FocusPressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
      <View style={s.circle}>
        {children}
      </View>
    </FocusPressable>
  );
}

// .host-video-text-btn; greyed out (:disabled) when the video has nothing to switch.
function Chip({ label, width, onPress, on = true, disabled, size = 28, a11y, testID }: { label: string; width: number; onPress: () => void; on?: boolean; disabled?: boolean; size?: number; a11y?: string; testID: string }) {
  return (
    <FocusPressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={a11y || label} accessibilityState={{ selected: on, disabled: !!disabled }} testID={testID} style={[s.chip, { width }, disabled ? { opacity: 0.42, backgroundColor: "rgba(255,255,255,0.1)" } : { opacity: on ? 1 : 0.6 }]}>
      <T size={size} color={disabled ? "rgba(255,255,255,0.75)" : "#FFFFFF"}>
        {label}
      </T>
    </FocusPressable>
  );
}

const s = StyleSheet.create({
  frame: { position: "absolute", ...SCREEN, borderRadius: 40, backgroundColor: "#000000", overflow: "hidden", ...web({ boxShadow: "0 26px 60px rgba(20,10,50,0.45)" }) },
  video: { width: "100%", height: "100%" },
  caption: { position: "absolute", left: 60, right: 60, alignItems: "center" },
  captionText: { lineHeight: 56, textAlign: "center", paddingVertical: 10, paddingHorizontal: 28, borderRadius: 20, backgroundColor: "rgba(20,12,40,0.72)", overflow: "hidden" },
  bar: { position: "absolute", left: SCREEN.left + 32, width: SCREEN.width - 64, top: SCREEN.top + SCREEN.height - 124, height: 96, borderRadius: 48, backgroundColor: "rgba(43,29,98,0.92)", flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 18 },
  circle: { width: 70, height: 70, borderRadius: 35, backgroundColor: GOLD, alignItems: "center", justifyContent: "center" },
  time: { minWidth: 78, textAlign: "center", fontVariant: ["tabular-nums"] },
  scrub: { flex: 1, height: 64, justifyContent: "center" },
  track: { height: 14, borderRadius: 7, backgroundColor: "rgba(255,255,255,0.3)", overflow: "hidden" },
  scrubFill: { height: 14, backgroundColor: GOLD },
  knob: { position: "absolute", top: 13, width: 38, height: 38, borderRadius: 19, backgroundColor: "#FFFFFF" },
  chip: { height: 64, borderRadius: 32, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
});
