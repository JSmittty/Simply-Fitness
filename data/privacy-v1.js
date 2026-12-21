/* Privacy text: drafted by the Exercise Science Researcher (18 Dec 2026), approved as drafted by Jason (21 Dec 2026).
 * Shown before the first YouTube video and always in Settings. Don't reword without Jason's approval.
 * Paragraph = list of strings and { t: link text, u: url }. Bump `version` if the text changes: people are then asked to agree again. */
window.SF_DATA.privacy = {
  version: 1,
  title: "Privacy",
  text: [
    ["Simply Fitness keeps everything you enter on this phone: your health check answers, workouts, weights and history. We don't have accounts or a server, so we never receive or share any of it. Deleting the app deletes it."],
    [{ b: "Exercise videos." }, " Some \"Watch how\" videos are shown by YouTube, using YouTube API Services. A YouTube video loads only when you tap \"Watch how\". Once it loads, YouTube (Google) may collect information such as your device, IP address and viewing activity, and may place cookies or similar technology on your device. YouTube may also show ads. This is covered by the ",
      { t: "Google Privacy Policy", u: "https://policies.google.com/privacy" }, ", not by us. By watching these videos you agree to ", { t: "YouTube's Terms of Service", u: "https://www.youtube.com/t/terms" }, "."],
    ["Some videos come from US military sources (DVIDS). They are public domain and show no endorsement by the US government."]
  ]
};
