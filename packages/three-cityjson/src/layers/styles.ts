import { Color } from "three";

export type FillColor =
  | string
  | ({ field: string; default?: string | null } & (
      | { type: "categorical"; colors: Record<string, string> }
      | {
          type: "continuous";
          domain: [number, number];
          palette: "viridis" | string[];
        }
    ));
export type Colors = { default: string; select: string };

const viridis = [
  "#440154",
  "#482878",
  "#3e4989",
  "#31688e",
  "#26828e",
  "#1f9e89",
  "#35b779",
  "#6ece58",
  "#b5de2b",
  "#fde725",
];
function valid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(value) ||
      Object.prototype.hasOwnProperty.call(Color.NAMES, value))
  );
}

export function objectColor(
  data: { attributes?: Record<string, unknown> },
  colors: Colors,
  fill?: FillColor,
) {
  if (!fill) return new Color(colors.default);
  if (typeof fill === "string") {
    const match = fill.match(
      /^(?:item\s*=>\s*item\.)?attributes\.([\w-]+)$|^item\s*=>\s*item\.([\w-]+)$/,
    );
    const value = match ? data.attributes?.[match[1] ?? match[2]] : fill;
    return new Color(valid(value) ? value : colors.default);
  }
  const fallback = valid(fill.default) ? fill.default : colors.default;
  const value = data.attributes?.[fill.field];
  if (fill.type === "categorical") {
    const color = value == null ? undefined : fill.colors[String(value)];
    return new Color(valid(color) ? color : fallback);
  }
  const [low, high] = fill.domain;
  if (typeof value !== "number" || !Number.isFinite(value) || !(low < high))
    return new Color(fallback);
  const palette = fill.palette === "viridis" ? viridis : fill.palette;
  const t =
    Math.max(0, Math.min(1, (value - low) / (high - low))) *
    (palette.length - 1);
  const i = Math.min(Math.floor(t), palette.length - 2);
  if (!valid(palette[i]) || !valid(palette[i + 1])) return new Color(fallback);
  return new Color(palette[i])
    .convertLinearToSRGB()
    .lerp(new Color(palette[i + 1]).convertLinearToSRGB(), t - i)
    .convertSRGBToLinear();
}
