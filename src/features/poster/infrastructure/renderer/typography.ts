import { posterTitleWeight } from "@/core/fonts";
import { formatCoordinates } from "@/shared/geo/posterBounds";
import type { Coordinate } from "@/shared/geo/types";
import { withAlpha } from "@/shared/utils/color";
import type { ResolvedTheme } from "@/features/theme/domain/types";
import {
  TEXT_DIMENSION_REFERENCE_PX,
  CITY_FONT_BASE_PX,
  COUNTRY_FONT_BASE_PX,
  COORDS_FONT_BASE_PX,
  TEXT_GLOW_BLURS,
  formatCityLabel,
  computeCityFontScale,
} from "@/features/poster/domain/textLayout";
import {
  buildPosterLayout,
  type PosterStyleTemplate,
} from "@/features/poster/domain/posterStyleTemplates";

/**
 * Draws only the glow of what `draw` paints: a copy far off the canvas casts
 * its shadow back into place, so the text itself is drawn once, as without
 * glow. `draw` gets the x offset to paint at.
 */
function drawGlow(
  ctx: CanvasRenderingContext2D,
  color: string,
  blurs: number[],
  draw: (dx: number) => void,
): void {
  const offset = ctx.canvas.width + 10000;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowOffsetX = offset;
  for (const blur of blurs) {
    ctx.shadowBlur = blur;
    draw(-offset);
  }
  ctx.restore();
}

export function drawPosterText(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: ResolvedTheme,
  center: Coordinate,
  city: string,
  country: string,
  fontFamily: string | undefined,
  showPosterText: boolean,
  template: PosterStyleTemplate = buildPosterLayout(),
  /** Pre-formatted coordinates; "" hides them. */
  coordinateText: string = formatCoordinates(center.lat, center.lon),
): void {
  const text = template.text;
  const textColor = theme.ui?.text || "#111111";
  const titleFontFamily = fontFamily
    ? `"${fontFamily}", "Space Grotesk", sans-serif`
    : '"Space Grotesk", sans-serif';
  const bodyFontFamily = fontFamily
    ? `"${fontFamily}", "IBM Plex Mono", monospace`
    : '"IBM Plex Mono", monospace';

  const dimScale = Math.max(
    0.45,
    Math.min(width, height) / TEXT_DIMENSION_REFERENCE_PX,
  );

  ctx.save();

  if (showPosterText) {
    const cityLabel = formatCityLabel(city, text.letterSpacedCity);
    const cityFontSize =
      CITY_FONT_BASE_PX *
      dimScale *
      computeCityFontScale(city) *
      text.cityScale;
    const countryFontSize = COUNTRY_FONT_BASE_PX * dimScale * text.countryScale;
    const coordinateFontSize = COORDS_FONT_BASE_PX * dimScale * text.coordsScale;
    const cityY = height * text.cityY;
    const lineY = height * (text.dividerY ?? text.countryY);
    const countryY = height * text.countryY;
    const coordinatesY = height * text.coordsY;
    const anchorX = width * text.x;
    const maxTextWidth = width * text.width;

    if (text.panel) {
      ctx.fillStyle = withAlpha(theme.ui.bg, text.panel.alpha);
      ctx.fillRect(
        width * text.panel.x,
        height * text.panel.y,
        width * text.panel.width,
        height * text.panel.height,
      );
      ctx.strokeStyle = withAlpha(textColor, 0.22);
      ctx.lineWidth = Math.max(1, dimScale * 1.5);
      ctx.strokeRect(
        width * text.panel.x,
        height * text.panel.y,
        width * text.panel.width,
        height * text.panel.height,
      );
    }

    ctx.fillStyle = textColor;
    ctx.textAlign = text.align;
    ctx.textBaseline = "middle";
    // One line, never wider than the text box: shrink instead of squeezing.
    const titleWeight = posterTitleWeight(fontFamily);
    ctx.font = `${titleWeight} ${cityFontSize}px ${titleFontFamily}`;
    const titleWidth = ctx.measureText(cityLabel).width;
    const titleLimit = maxTextWidth * 0.98;
    let titleSize = cityFontSize;
    if (titleWidth > titleLimit) {
      titleSize = (cityFontSize * titleLimit) / titleWidth;
      ctx.font = `${titleWeight} ${titleSize}px ${titleFontFamily}`;
    }
    const glow = text.glow ?? 0;
    if (glow) {
      const blurs = TEXT_GLOW_BLURS.map((blur) => blur * titleSize * glow);
      drawGlow(ctx, textColor, blurs, (dx) => ctx.fillText(cityLabel, anchorX + dx, cityY));
    }
    ctx.fillText(cityLabel, anchorX, cityY);

    if (text.showDivider) {
      const dividerWidth = 3 * dimScale * (text.dividerScale ?? 1);
      ctx.save();
      ctx.strokeStyle = textColor;
      ctx.lineWidth = dividerWidth;
      if (text.dividerStyle === "dashed") {
        ctx.setLineDash([dividerWidth * 3, dividerWidth * 2]);
      } else if (text.dividerStyle === "dotted") {
        // Round caps turn near-zero dashes into dots.
        ctx.lineCap = "round";
        ctx.setLineDash([0.01, dividerWidth * 2.2]);
      }
      ctx.beginPath();
      ctx.moveTo(width * (text.dividerStart ?? 0.4), lineY);
      ctx.lineTo(width * (text.dividerEnd ?? 0.6), lineY);
      ctx.stroke();
      ctx.restore();
    }

    ctx.font = `300 ${countryFontSize}px ${titleFontFamily}`;
    ctx.fillText(country.toUpperCase(), anchorX, countryY, maxTextWidth);

    if (coordinateText) {
      ctx.globalAlpha = 0.75;
      ctx.font = `400 ${coordinateFontSize}px ${bodyFontFamily}`;
      ctx.fillText(coordinateText, anchorX, coordinatesY, maxTextWidth);
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}
