import { useId } from "react";
import { samples, themes, type Theme, type Details } from "../domain/catalog";

export type Design = { race: number; details: Details; theme: Theme };

export function Poster({ design, framed = false }: { design: Design; framed?: boolean }) {
  const { race, theme, details } = design;
  const [paper, ink] = themes[theme];
  const id = useId().replace(/:/g, "");
  const route = samples[race].path;
  const points = route.match(/\d+/g)!;
  const stats = [details.distance, details.time, details.elevation];
  return (
    <span className={framed ? "print framed" : "print"}>
      <svg viewBox="0 0 420 560" role="img" aria-label={Object.values(details).join(", ")}
        style={{ background: paper, color: ink }} fill="currentColor">
        <defs>
          <pattern id={id} width="32" height="54" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
            <path d="M0 0H32V54H0Z M0 9H32 M0 18H32 M0 27H32 M0 36H32 M0 45H32 M16 0V54"
              stroke="currentColor" strokeWidth=".65" fill="none" />
          </pattern>
        </defs>
        <g transform="translate(0 26)">
          {race === 0 && <g opacity=".21" fill={`url(#${id})`}>
            <path d="M294 0H266L155 172 154 202 206 175 280 59Z M319 0H394V104L358 107 343 81 286 60Z M277 94L296 72 326 118 394 107V400H175L144 362 192 303 196 269 221 221 251 183 259 142 281 123Z M26 307L81 322 131 369 99 400H26Z M26 0H248L132 196 134 237 83 275 26 256Z" />
          </g>}
          <path d={route} fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={points[0]} cy={points[1]} r="4.2" fill={paper} stroke={ink} strokeWidth="2"/>
          <circle cx={points[points.length - 2]} cy={points[points.length - 1]} r="5"/>
        </g>
        <text x="26" y="466" className="print-title" fontSize={Math.min(38, 540 / Math.max(details.title.length, 1))}>{details.title.toUpperCase()}</text>
        <text x="27" y="487" fontSize="10" letterSpacing="1.2">{details.location.toUpperCase()}</text>
        <path d="M26 502H394" stroke="currentColor" strokeWidth=".8" />
        {stats.map((value, i) => <g key={i} transform={`translate(${[26, 161, 304][i]} 0)`}>
          <text y="519" fontSize="8" letterSpacing="1">{["DISTANCE","FINISH TIME","ELEVATION"][i]}</text>
          <text y="539" fontWeight="600" fontSize={Math.min(15, 145 / Math.max(1, value.length))}>{value.toUpperCase()}</text>
        </g>)}
      </svg>
    </span>
  );
}
