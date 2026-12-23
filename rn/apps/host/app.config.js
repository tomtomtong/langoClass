// app.json holds the settings for the iPad and Android. The Apple TV build (EXPO_TV=1, the
// "production-tv" profile in eas.json) is the same App Store app, so it keeps the iPad's bundle ID.
// EAS stores one signing profile per project and bundle ID, and tvOS needs its own, so the Apple TV
// build has its own EAS project (@lango.hk/lango-class-tv): in the iPad's it would replace the iPad's.
const tv = ["1", "true"].includes(String(process.env.EXPO_TV || "").toLowerCase());

const tvProjectId = "e893953c-3391-4218-b0d9-32b4b2692d34";

const appleTVImages = {
  icon: "./assets/tv/icon-1280x768.png",
  iconSmall: "./assets/tv/icon-400x240.png",
  iconSmall2x: "./assets/tv/icon-800x480.png",
  topShelf: "./assets/tv/shelf-1920x720.png",
  topShelf2x: "./assets/tv/shelf-3840x1440.png",
  topShelfWide: "./assets/tv/shelf-wide-2320x720.png",
  topShelfWide2x: "./assets/tv/shelf-wide-4640x1440.png",
};

module.exports = ({ config }) => {
  if (!tv) return config;
  return {
    ...config,
    slug: "lango-class-tv",
    extra: { ...config.extra, eas: { ...config.extra.eas, projectId: tvProjectId } },
    updates: { ...config.updates, url: `https://u.expo.dev/${tvProjectId}` },
    plugins: config.plugins.map((plugin) => {
      const [name, options] = Array.isArray(plugin) ? plugin : [plugin];
      if (name === "@react-native-tvos/config-tv") return [name, { ...options, isTV: true, appleTVImages }];
      // An Apple TV cannot record, so its app does not ask for the microphone.
      if (name === "expo-audio") return [name, { ...options, microphonePermission: false }];
      return plugin;
    }),
  };
};
