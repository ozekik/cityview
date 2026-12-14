import type { CoordinateSystem } from "../coordinates";
import type { CityJSON } from "../types/CityJSON";
import { decoder, type Header } from "./transform";

function* lines(text: string, start = 0) {
  while (start < text.length) {
    const newline = text.indexOf("\n", start);
    const end = newline === -1 ? text.length : newline;
    const line = text.slice(start, end).trim();
    start = end + 1;
    if (line) yield { line, next: start };
  }
}

export function readSequence(text: string, system: CoordinateSystem) {
  const first = lines(text).next();
  const header: Header = first.done ? {} : JSON.parse(first.value.line);
  const start = first.done ? text.length : first.value.next;
  // Restart at the first feature without retaining the parsed sequence.
  function* features(): Generator<CityJSON> {
    for (const { line } of lines(text, start)) yield JSON.parse(line);
  }
  return { decode: decoder(header, system), features };
}
