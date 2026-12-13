import { atom } from "jotai";

export const originAtom = atom<{ lat?: number; lon?: number }>({
  lat: undefined,
  lon: undefined,
});
