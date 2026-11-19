import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SketchupVideoConstrutora } from "./SketchupVideoConstrutora";

describe("SketchupVideoConstrutora", () => {
  it("deve renderizar sem erros em SSR/DOM", () => {
    const html = renderToString(<SketchupVideoConstrutora />);
    expect(html).toContain("Estúdio 3D");
  });
});
