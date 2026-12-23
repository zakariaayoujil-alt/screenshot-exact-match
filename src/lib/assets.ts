import stageSpotlight from "@/assets/backgrounds/stage_spotlight.jpg.asset.json";
import stageFront from "@/assets/backgrounds/stage_front.jpg.asset.json";
import riadCourtyard from "@/assets/backgrounds/riad_courtyard.jpg.asset.json";
import darkTexture from "@/assets/backgrounds/dark_texture.jpg.asset.json";
import masksLogo from "@/assets/brand/theatro_masks_logo.png.asset.json";
import ambience from "@/assets/audio/theatro_ambience.mp3.asset.json";
import insideVideo from "@/assets/moments/inside_teatro.mp4.asset.json";
import insidePoster from "@/assets/moments/inside_teatro_poster.jpg.asset.json";
import stageSolo from "@/assets/theatre/stage_solo.jpg.asset.json";
import stageDuo from "@/assets/theatre/stage_duo.jpg.asset.json";
import stageSketch from "@/assets/theatre/stage_sketch.jpg.asset.json";
import stageRehearsal from "@/assets/theatre/stage_rehearsal.jpg.asset.json";
import audienceAddress from "@/assets/theatre/audience_address.jpg.asset.json";
import audienceGesture from "@/assets/theatre/audience_gesture.jpg.asset.json";
import audienceRows from "@/assets/theatre/audience_rows.jpg.asset.json";
import audienceClose from "@/assets/theatre/audience_close.jpg.asset.json";
import m05 from "@/assets/moments/moment_05.jpg.asset.json";
import m06 from "@/assets/moments/moment_06.jpg.asset.json";
import m13 from "@/assets/moments/moment_13.jpg.asset.json";
import m16 from "@/assets/moments/moment_16.jpg.asset.json";
import m17 from "@/assets/moments/moment_17.jpg.asset.json";
import m18 from "@/assets/moments/moment_18.jpg.asset.json";
import m19 from "@/assets/moments/moment_19.jpg.asset.json";
import m27 from "@/assets/moments/moment_27.jpg.asset.json";
import m41 from "@/assets/moments/moment_41.jpg.asset.json";
import m42 from "@/assets/moments/moment_42.jpg.asset.json";
import m43 from "@/assets/moments/moment_43.jpg.asset.json";
import m44 from "@/assets/moments/moment_44.jpg.asset.json";
import m45 from "@/assets/moments/moment_45.jpg.asset.json";
import m46 from "@/assets/moments/moment_46.jpg.asset.json";
import m47 from "@/assets/moments/moment_47.jpg.asset.json";
import m48 from "@/assets/moments/moment_48.jpg.asset.json";
import m50 from "@/assets/moments/moment_50.jpg.asset.json";
import m55 from "@/assets/moments/moment_55.jpg.asset.json";
import m60 from "@/assets/moments/moment_60.jpg.asset.json";
import m61 from "@/assets/moments/moment_61.jpg.asset.json";
import m62 from "@/assets/moments/moment_62.jpg.asset.json";
import m64 from "@/assets/moments/moment_64.jpg.asset.json";
import m66 from "@/assets/moments/moment_66.jpg.asset.json";

/** Files supplied by the club. Each one has a single intended place on the site. */
export const media = {
  stageSpotlight: stageSpotlight.url,
  stageFront: stageFront.url,
  riadCourtyard: riadCourtyard.url,
  darkTexture: darkTexture.url,
  masksLogo: masksLogo.url,
  ambience: ambience.url,
  insideVideo: insideVideo.url,
  insidePoster: insidePoster.url,
  guitarSinger: m05.url,
  keyboard: m06.url,
  candleGroup: m13.url,
  candleHall: m16.url,
  ensemble: m17.url,
  oud: m18.url,
  singerTrio: m19.url,
  violin: m27.url,
  saxophone: m48.url,
  candleFloor: m50.url,
  singer: m55.url,
  teamPoster: m61.url,
  guitarViolin: m66.url,
} as const;

/** Length of the homepage film, shown on its preview. */
export const INSIDE_VIDEO_LENGTH = "1:01";

/** Theatre photographs supplied by the club, in display order: on stage first, then with the audience. */
export const theatreGallery = [
  stageSolo.url,
  stageDuo.url,
  audienceAddress.url,
  stageSketch.url,
  audienceRows.url,
  stageRehearsal.url,
  audienceGesture.url,
  audienceClose.url,
] as const;

/** The bureau, exactly as announced on the club's "Meet our team" posters. */
export const bureau = [
  { name: "Salma", role: "Présidente", image: m62.url },
  { name: "Fatimazohra", role: "Vice-présidente", image: m44.url },
  { name: "Aya", role: "Trésorière", image: m42.url },
  { name: "Sara", role: "Secrétaire", image: m45.url },
  { name: "Salah", role: "Chef de théâtre", image: m41.url },
  { name: "Jaafar", role: "Chef de musique", image: m46.url },
  { name: "Ayman", role: "Conseiller du club", image: m43.url },
  { name: "Arwa", role: "Chef interne externe", image: m47.url },
  { name: "Remaysae", role: "Chef de design", image: m60.url },
  { name: "Chaymae", role: "Chef média", image: m64.url },
] as const;
