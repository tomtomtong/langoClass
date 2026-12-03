// The old page's Lottie animations (/assets/lottie, played with lottie-web from the same CDN as
// public/host.html). Web only; elsewhere the fallback shows.
import { useEffect, useRef, type ReactNode } from "react";
import { Platform, View, type StyleProp, type ViewStyle } from "react-native";

const LOTTIE_SRC = "https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie.min.js";
let loading: Promise<any> | null = null;
function lottieWeb(): Promise<any> {
  const w = globalThis as any;
  if (w.lottie) return Promise.resolve(w.lottie);
  if (!loading)
    loading = new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = LOTTIE_SRC;
      tag.async = true;
      tag.onload = () => resolve(w.lottie);
      tag.onerror = () => {
        loading = null;
        reject(new Error("lottie"));
      };
      document.head.appendChild(tag);
    });
  return loading;
}

export function Lottie({ path, origin, style, loop = true, fallback }: { path: string; origin: string; style?: StyleProp<ViewStyle>; loop?: boolean; fallback?: ReactNode }) {
  const box = useRef<any>(null);
  useEffect(() => {
    if (Platform.OS !== "web" || !path) return;
    let anim: any = null;
    let alive = true;
    lottieWeb().then(
      (lottie) => {
        if (!alive || !box.current || !lottie) return;
        anim = lottie.loadAnimation({ container: box.current, renderer: "svg", loop, autoplay: true, path: `${origin.replace(/\/+$/, "")}${path}` });
      },
      () => {}
    );
    return () => {
      alive = false;
      anim?.destroy();
    };
  }, [path, origin, loop]);
  if (Platform.OS !== "web") return <View style={style}>{fallback}</View>;
  return <View ref={box} style={style} accessible={false} />;
}

// The list's icon for each exercise type (host.js renderExerciseItem).
export function exerciseLottie(type: string): string {
  // type as normalizeExerciseType gives it.
  switch (type) {
    case "video":
      return "/assets/lottie/video-player.json";
    case "buzzin":
    case "openanswer":
      return "/assets/lottie/buzz_in_logo.json";
    case "fastmcquiz":
      return "/assets/lottie/FastMC_logo.json";
    case "mcquiz":
      return "/assets/lottie/MC_logo.json";
    case "imageassignment":
      return "/assets/lottie/image_assignment_logo.json";
    case "voiceassignment":
      return "/assets/lottie/voice_assignment_logo.json";
    default:
      return "";
  }
}
