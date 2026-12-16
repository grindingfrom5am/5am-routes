import { RouteMap } from "./RouteMap";
import type { Track } from "../domain/track";
import { samples, themes, type Theme, type Details } from "../domain/catalog";

export type Design = { race: number; track?: Track; details: Details; theme: Theme };

export function Poster({ design, framed = false }: { design: Design; framed?: boolean }) {
  const { race, theme, details } = design;
  const [paper, ink] = themes[theme];
  const track = design.track ?? samples[race].track;
  const stats = [details.distance, details.time, details.elevation];
  return (
    <span className={framed ? "print framed" : "print"}>
      <span className="print-inner" style={{ backgroundColor: paper, color: ink }}>
      <RouteMap track={track} theme={theme} />
      <svg viewBox="0 0 420 560" role="img" aria-label={Object.values(details).join(", ")}
        style={{ color: ink }} fill="currentColor">
        <text x="26" y="466" className="print-title" fontSize={Math.min(38, 540 / Math.max(details.title.length, 1))}>{details.title.toUpperCase()}</text>
        <text x="27" y="487" fontSize="10" letterSpacing="1.2">{details.location.toUpperCase()}</text>
        <path d="M26 502H394" stroke="currentColor" strokeWidth=".8" />
        {stats.map((value, i) => <g key={i} transform={`translate(${[26, 161, 304][i]} 0)`}>
          <text y="519" fontSize="8" letterSpacing="1">{["DISTANCE","FINISH TIME","ELEVATION"][i]}</text>
          <text y="539" fontWeight="600" fontSize={Math.min(15, 145 / Math.max(1, value.length))}>{value.toUpperCase()}</text>
        </g>)}
      </svg>
      </span>
    </span>
  );
}
