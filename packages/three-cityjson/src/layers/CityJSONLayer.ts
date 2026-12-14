import type { Bounds } from "./viewport";
import type { FillColor } from "../layers/styles";
import { BaseLayer } from "./BaseLayer";

export class CityJSONLayer extends BaseLayer {
  readonly type = "CityJSONLayer";
  id?: string;
  visible = true;
  opacity = 1;
  getFillColor?: FillColor;
  url?: string;
  bounds?: Bounds;
  lodByDistance?: [number, number][];
  private blob?: { text: string; url: string };

  constructor(
    public data: string | object | null,
    public format: "cityjson" | "cityjsonseq" = "cityjson",
  ) {
    super();
  }

  /** For URL-based clients. Call dispose() when the URL is no longer needed. */
  getUrl(): string {
    if (this.url) return this.url;
    if (!this.data) throw new Error("No data or url provided");
    const text =
      typeof this.data === "string" ? this.data : JSON.stringify(this.data);
    if (this.blob?.text !== text) {
      this.dispose();
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
      this.blob = { text, url };
    }
    return this.blob.url + (this.format === "cityjsonseq" ? "#format=seq" : "");
  }

  dispose() {
    if (this.blob) URL.revokeObjectURL(this.blob.url);
    this.blob = undefined;
  }
}
