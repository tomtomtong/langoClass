// A web view does not exist on the Apple TV, so its native code is left out of that build
// (EXPO_TV=1, the "production-tv" profile in eas.json). src/lecture/LectureView.native.tsx shows
// a message there instead. The iPad build is not changed.
const tv = ["1", "true"].includes(String(process.env.EXPO_TV || "").toLowerCase());

module.exports = {
  dependencies: tv ? { "react-native-webview": { platforms: { ios: null, tvos: null } } } : {},
};
