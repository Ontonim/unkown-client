"use client";

import { useNavDirection } from "@/hooks/ui/useNavDirection";

/** Renders nothing: it only marks back navigations for the screen transition. */
export function NavDirection() {
  useNavDirection();
  return null;
}
