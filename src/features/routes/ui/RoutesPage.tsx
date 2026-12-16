import { readGpx } from "../infrastructure/readGpx";
import { useEffect, useRef, useState } from "react";
import { featuredRace, season, fields, formats, samples, sampleDetails, themes, type Theme, type Details } from "../domain/catalog";
import { Poster, type Design } from "./Poster";
import "@/styles/routes.css";

const initial: Design = { race: featuredRace, details: sampleDetails(featuredRace), theme: "Obsidian Dark" };
const source = "https://github.com/grindingfrom5am/5am-routes/tree/step-1/fork-cleanup";
type Panel = "cart" | "strava" | "preview";
type Item = { design: Design; format: number };

function Arrow() {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d="M3 10h14m-6-6 6 6-6 6" />
  </svg>;
}

function Connect({ onClick, tab = false }: { onClick: () => void; tab?: boolean }) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (!tab) return;
    const observer = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    observer.observe(document.querySelector(".hero")!);
    return () => observer.disconnect();
  }, [tab]);
  return <button type="button" className={tab ? (away ? "connect tab away" : "connect tab") : "connect"} onClick={onClick}>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M9 1 2 15h4l3-6 3 6h4Z"/><path opacity=".75" d="m11 14 5 10 5-10h-3l-2 4-2-4Z"/>
    </svg>
    CONNECT STRAVA
  </button>;
}

export default function RoutesPage() {
  const [design, setDesign] = useState(initial);
  const [format, setFormat] = useState(2);
  const [cart, setCart] = useState<Item[]>([]);
  const [panel, setPanel] = useState<Panel>("cart");
  const dialog = useRef<HTMLDialogElement>(null);
  const raceSelect = useRef<HTMLSelectElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [reading, setReading] = useState(false);
  const selected = formats[format];
  async function importTrack(file: File) {
    setReading(true);
    setNotice("");
    try {
      const track = await readGpx(file);
      setDesign(previous => ({
        theme: previous.theme, race: -1, track,
        details: {
          title: file.name.replace(/\.gpx$/i, "").slice(0, 28), location: "",
          distance: track.distance.toFixed(2) + " km", time: "", elevation: "",
        },
      }));
    } catch {
      setNotice("Choose a valid GPX track or route up to 15 MB.");
    } finally {
      setReading(false);
    }
  }
  const open = (value: Panel) => {
    setPanel(value);
    dialog.current?.showModal();
  };
  const connect = () => open("strava");
  const goToRaces = () => {
    dialog.current?.close();
    raceSelect.current?.focus({ preventScroll: true });
    raceSelect.current?.scrollIntoView({ block: "center" });
  };
  return (
    <>
      <header id="top">
        <a className="wordmark" href="#top">( 5AM.ROUTES )</a>
        <nav aria-label="Main">
          <a href="#create">CREATE</a>
          <button onClick={goToRaces}>RACES</button>
        </nav>
        <button className="bag" onClick={() => open("cart")} aria-label={`Cart, ${cart.length} items`}>
          <svg aria-hidden="true" width="21" height="23" viewBox="0 0 22 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M3.5 7.5h15l1 14h-17z M7.5 10V6a3.5 3.5 0 0 1 7 0v4"/>
          </svg>{cart.length}
        </button>
      </header>
      <Connect onClick={connect} tab />
      <main>
        <section className="hero" aria-labelledby="headline">
          <img src="/assets/race.png" width="1774" height="887" alt="Runners racing through the city in early morning sunlight" />
          <h1 id="headline">FRAME THE MILES.</h1>
          <a href="#create" className="build">BUILD YOURS <Arrow /></a>
        </section>
        <section className="stage" aria-labelledby="spec">
          <h2 id="spec">NOT A MEDAL<br/>IN A DRAWER.<br/>YOUR EXACT<br className="narrow"/> GPS ROUTE.</h2>
          <figure>
            <Poster design={initial} framed />
            <figcaption>NYC MARATHON {season} &nbsp; / &nbsp; 18 × 24 IN</figcaption>
          </figure>
        </section>
        <section id="create" aria-label="Create your poster">
          <div className="preview">
            <div className="enlarge">
              <Poster design={design} framed={format === 2} />
              <button className="zoom-map" aria-label="Enlarge poster preview" onClick={() => open("preview")} />
            </div>
            <div className="themes" role="group" aria-label="Poster theme">
              {(Object.keys(themes) as Theme[]).map(theme =>
                <button key={theme} aria-pressed={theme === design.theme} onClick={() => setDesign({ ...design, theme })}>
                  <i style={{ backgroundColor: themes[theme][0] }} />{theme}
                </button>)}
            </div>
          </div>
          <div className="controls">
            <h2>BUILD YOURS</h2>
            <fieldset>
              <legend><small>01</small> YOUR ROUTE</legend>
              <Connect onClick={connect} />
              <div className="sources">
                <select aria-label="Pick a race" ref={raceSelect} value={design.race} disabled={reading}
                  onChange={event => {
                    const race = Number(event.target.value);
                    setNotice("");
                    setDesign({ theme: design.theme, race, details: sampleDetails(race) });
                  }}>
                  {design.track && <option value={-1} disabled>My GPX route</option>}
                  <optgroup label={season + " Abbott World Marathon Majors"}>
                    {samples.map((sample, i) => <option value={i} key={sample.id}>{sample.city} Marathon {season}</option>)}
                  </optgroup>
                </select>
                <input ref={input} hidden type="file" accept=".gpx,application/gpx+xml" onChange={event => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void importTrack(file);
                }} />
                <button className="upload" disabled={reading} onClick={() => input.current?.click()}>
                  {reading ? "READING…" : "UPLOAD .GPX"}
                </button>
              </div>
              <p className="note" role="status">{notice || (design.track ? "GPX loaded locally. Add your finish details below." : <>{samples[design.race].date} {season} · {samples[design.race].city} Marathon. {samples[design.race].id === "tokyo" ? "2025 course reference. " : ""}Sample stats. Your GPX stays on this device.</>)}</p>
            </fieldset>
            <fieldset>
              <legend><small>02</small> POSTER DETAILS</legend>
              <div className="inputs">
                {(Object.keys(fields) as (keyof Details)[]).map(key =>
                  <label key={key}>{fields[key]}
                    <input value={design.details[key]} maxLength={key === "title" ? 28 : key === "location" ? 40 : 12}
                      onChange={e => setDesign({ ...design, details: { ...design.details, [key]: e.target.value } })} />
                  </label>)}
              </div>
              <button className="mobile-preview" onClick={() => open("preview")}>VIEW POSTER <Arrow /></button>
            </fieldset>
            <fieldset>
              <legend><small>03</small> FORMAT</legend>
              <div className="formats">
                {formats.map((item, i) =>
                  <button key={item.name} aria-pressed={format === i} onClick={() => setFormat(i)}>
                    <strong>{item.name}</strong><span>{item.detail}</span><b>${item.price}</b>
                  </button>)}
              </div>
            </fieldset>
            <button className="buy" onClick={() => {
              setCart([...cart, { design, format }]);
              open("cart");
            }}>BUY {selected.name.toUpperCase()} — ${selected.price} <Arrow /></button>
            <p className="note">Preview only. Checkout is unavailable.</p>
          </div>
        </section>
      </main>
      <footer>
        <a href="#top" className="wordmark">5am.routes</a>
        <a href="https://www.instagram.com/5am.routes/">@5am.routes</a>
        <a href={source}>AGPL-3.0 source</a>
        <a href="https://openfreemap.org/">OpenFreeMap</a>
        <a href="https://openmaptiles.org/">OpenMapTiles</a>
        <a href="https://www.openstreetmap.org/copyright">Map data © OpenStreetMap contributors (ODbL)</a>
      </footer>
      <dialog ref={dialog} aria-labelledby="panel-title">
        <div className="dialog-head">
          <h2 id="panel-title">{{ cart: "YOUR CART", preview: "YOUR POSTER", strava: "CONNECT STRAVA" }[panel]}</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
        </div>
        {panel === "preview" ? <Poster design={design} framed={format === 2}/> :
          panel === "cart" ? <>
            {!cart.length ? <p>Your cart is empty.</p> : <>
              {cart.map(({ design: item, format: index }, i) =>
                <div className="cart-row" key={i}>
                  <Poster design={item} framed={index === 2} />
                  <div><strong>{item.details.title || "Untitled"}</strong>
                    <p>{formats[index].name} · ${formats[index].price}</p></div>
                  <button onClick={() => setCart(cart.filter((_, n) => n !== i))}>Remove</button>
                </div>)}
              <strong>Subtotal ${cart.reduce((sum, item) => sum + formats[item.format].price, 0)}</strong>
              <p>Preview only. Checkout is unavailable.</p>
            </>}
            <a className="build" href="#create" onClick={() => dialog.current?.close()}>BACK TO BUILDER <Arrow /></a>
          </> : <>
            <p>Strava connection is coming soon. Try a sample race to design your poster.</p>
            <button className="build" onClick={goToRaces}>PICK A RACE <Arrow /></button>
          </>}
      </dialog>
    </>
  );
}
