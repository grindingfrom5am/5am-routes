import { useEffect, useState } from "react";
import type { Track } from "../domain/track";
import type { Theme } from "../domain/catalog";
import { renderRoute } from "../infrastructure/renderRoute";
import { localMap } from "../infrastructure/localMap";

export function RouteMap({ track, theme }: { track: Track; theme: Theme }) {
  const [result, setResult] = useState<{ track: Track; theme: Theme; url: string; reason?: string }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    let url = "";
    function display(blob: Blob) {
      if (!active) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      setResult({ track, theme, url });
    }
    // Paint bundled streets immediately. A live render can upgrade them,
    // but a tile, worker or WebGL error must never erase a working map.
    const local = localMap(track, theme)?.then(blob => {
      if (!url) display(blob);
    }).catch(error => console.warn("Local map failed", error));
    renderRoute(track, theme).then(display).catch(async error => {
      console.warn("MapLibre render failed", error);
      await local;
      if (url) return;
      const reason = error instanceof Error ? error.message.slice(0, 120) : "Map source failed";
      if (active) setResult({ track, theme, url: "", reason });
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
      <span role="alert">Could not draw this route. {result.reason}
        <button type="button" onClick={() => {
          setResult(undefined);
          setAttempt(n => n + 1);
        }}>Retry map</button>
      </span>}
  </span>;
}
