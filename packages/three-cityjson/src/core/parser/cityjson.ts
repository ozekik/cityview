import type { CoordinateSystem } from "../coordinates";
import type { CityJSON } from "../types/CityJSON";
import { readSequence } from "./cityjsonseq";
import { decoder, type Header } from "./transform";

export type Format = "cityjson" | "cityjsonseq";

export function inferFormat(url: string, fallback: Format): Format {
  return /jsonl$/i.test(url.split(/[?#]/, 1)[0]) || url.endsWith("#format=seq")
    ? "cityjsonseq"
    : fallback;
}

export function readDocument(
  text: string,
  format: Format,
  system: CoordinateSystem,
) {
  if (format === "cityjsonseq") return readSequence(text, system);
  const document: CityJSON & Header = JSON.parse(text);
  return { decode: decoder(document, system), features: () => [document] };
}
