import { Dimensions } from "react-native";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

export { SCREEN_W };
export const CARD_W = SCREEN_W - 32;
export const CARD_H = SCREEN_H * 0.62;
export const SWIPE_THRESHOLD = 100;
export const DAILY_LIMIT = 50;

export type DiscoverPeer = {
  id: string;
  name: string;
  department: string;
  level: string;
  hideLevel: boolean;
  interests: string[];
  bio_headline: string | null;
  intent: string | null;
  social_energy: string | null;
  profileImage: string | null;
  images: string[] | null;
  prompt_question: string | null;
  prompt_answer: string | null;
  verificationStatus: string;
  city: string | null;
  neighborhood: string | null;
};

export function calcMatch(mine: string[], theirs: string[]): number {
  if (!mine.length || !theirs.length) return 0;
  const union = new Set([...mine, ...theirs]);
  const shared = theirs.filter((i) => mine.includes(i));
  return Math.round((shared.length / union.size) * 100);
}
