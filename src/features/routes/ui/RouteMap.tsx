import { useEffect, useState } from "react";
import type { Track } from "../domain/track";
import type { Theme } from "../domain/catalog";
import { renderRoute } from "../infrastructure/renderRoute";

export function RouteMap({ track, theme }: { track: Track; theme: Theme }) {
  const [result, setResult] = useState<{ track: Track; theme: Theme; url: string }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    let url = "";
    renderRoute(track, theme).then(blob => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      setResult({ track, theme, url });
    }).catch(() => {
      if (active) setResult({ track, theme, url: "" });
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [track, theme, attempt]);

  const ready = result?.track === track && result?.theme === theme;
  return <span className="route-map">
    {!ready ? <span role="status">Loading street map…</span> :
      result.url ? <img src={result.url} alt="" /> :
      <span role="alert">Street map unavailable. Check your connection and WebGL.
        <button type="button" onClick={() => {
          setResult(undefined);
          setAttempt(n => n + 1);
        }}>Retry map</button>
      </span>}
  </span>;
}
