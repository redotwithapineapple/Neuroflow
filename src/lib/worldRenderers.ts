import { renderCategoryA } from "./worldRenderersA";
import { renderCategoryB } from "./worldRenderersB";
import type { SceneRenderContext } from "./scenePrimitives";

export function renderWorldScene(worldId: string, s: SceneRenderContext): void {
  if (renderCategoryA(worldId, s)) return;
  if (renderCategoryB(worldId, s)) return;
  // Ultimate safety fallback if an unknown world ID ever arrives
  renderCategoryA("midnight-library", s);
}
