import { readGpx } from "../infrastructure/readGpx";
import { makeTrack } from "../domain/track";
import { useEffect, useRef, useState } from "react";
import { featuredRace, season, fields, formats, samples, sampleDetails, themes, type Theme, type Details } from "../domain/catalog";
import { Poster, type Design } from "./Poster";
import { createPrint } from "../infrastructure/printExport";
import "@/styles/routes.css";

const initial: Design = { race: featuredRace, details: sampleDetails(featuredRace), theme: "Obsidian Dark" };
const source = "https://github.com/grindingfrom5am/5am-routes/tree/step-1/fork-cleanup";
type Panel = "cart" | "strava" | "preview";
type Item = { design: Design; format: number };
type Activity = { id: string; name: string; date: string; distance: number; movingTime: number; elevation: number };
const timeText = (seconds: number) => [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60].map(n => String(Math.floor(n)).padStart(2, "0")).join(":");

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
  const [activities, setActivities] = useState<Activity[]>([]);
  const [stravaState, setStravaState] = useState<"loading" | "connected" | "disconnected" | "unavailable">("loading");
  const [stravaNotice, setStravaNotice] = useState("");
  const [sourceName, setSourceName] = useState("My GPX route");
  const [checkout, setCheckout] = useState<{ enabled: boolean; mode?: string; physical?: boolean }>({ enabled: false });
  const [checkoutNote, setCheckoutNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState<{ item: Item; order: string; mode: string } | null>(null);
  const selected = formats[format];
  useEffect(() => {
    fetch("/api/checkout/status", { cache: "no-store" }).then(r => r.json()).then(setCheckout).catch(() => {});
    const url = new URL(window.location.href);
    const session = url.searchParams.get("checkout") || sessionStorage.getItem("gf5_order_receipt");
    if (!session) return;
    url.searchParams.delete("checkout");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    setPanel("cart");
    dialog.current?.showModal();
    if (session === "cancelled") {
      const draft = JSON.parse(sessionStorage.getItem("gf5_pending_order") || "null");
      if (draft?.item) setCart([draft.item]);
      sessionStorage.removeItem("gf5_order_receipt");
      setCheckoutNote("Payment cancelled. Your design is saved in this tab.");
      return;
    }
    void (async () => {
      setBusy(true);
      try {
        const draft = JSON.parse(sessionStorage.getItem("gf5_pending_order") || "null");
        if (!draft?.item || !draft.order) throw new Error("Order design not available in this tab. Contact support with your receipt.");
        const response = await fetch("/api/checkout/session?session_id=" + encodeURIComponent(session) + "&order=" + encodeURIComponent(draft.order), { cache: "no-store" });
        const receipt = await response.json();
        if (!response.ok || !receipt.paid || receipt.format !== draft.item.format) throw new Error(receipt.error || "Payment could not be verified.");
        setPaid({ item: draft.item, order: draft.order, mode: receipt.mode });
        sessionStorage.setItem("gf5_order_receipt", session);
        setCheckoutNote(receipt.mode === "test" ? "Test payment verified. No real funds were charged." : "Payment verified. Your print file is ready to generate.");
      } catch (error) { setCheckoutNote(error instanceof Error ? error.message : "Unable to verify payment."); }
      finally { setBusy(false); }
    })();
  }, []);
  async function pay() {
    if (cart.length !== 1 || !checkout.enabled || busy) return;
    const item = cart[0];
    if (item.format !== 0 && !checkout.physical) { setCheckoutNote("Physical shipping is not configured yet. Please choose Digital PDF."); return; }
    setBusy(true); setCheckoutNote("");
    try {
      const order = crypto.randomUUID();
      sessionStorage.removeItem("gf5_order_receipt");
      setPaid(null);
      sessionStorage.setItem("gf5_pending_order", JSON.stringify({order,item}));
      const response = await fetch("/api/checkout/session", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({format:item.format,order})});
      const result = await response.json();
      if(!response.ok)throw new Error(result.error || "Checkout unavailable");
      const url = new URL(result.url);
      if (url.origin !== "https://checkout.stripe.com") throw new Error("Invalid checkout link");
      window.location.assign(url.href);
    }catch(error){setCheckoutNote(error instanceof Error ? error.message : "Checkout unavailable");setBusy(false);}
  }
  async function downloadPrint() {
    if(!paid || busy)return;
    setBusy(true);setCheckoutNote("Rendering 18 × 24 inches at 300 DPI…");
    try{
      const blob=await createPrint(paid.item.design,paid.item.format);
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");link.href=url;
      link.download="5am-routes-"+paid.order+"."+(paid.item.format===0?"pdf":"png");
      document.body.appendChild(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      setCheckoutNote(paid.item.format===0?"Downloaded. Thank you for your order.":"Print file downloaded. Email it with your order receipt to support@grindingfrom5am.com for manual fulfillment.");
    }catch(error){setCheckoutNote(error instanceof Error?error.message:"Export failed. Please retry.");}
    finally{setBusy(false);}
  }
  async function importTrack(file: File) {
    setReading(true);
    setNotice("");
    try {
      const track = await readGpx(file);
      setSourceName("My GPX route");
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
  async function loadActivities() {
    setStravaState("loading");
    setStravaNotice("");
    try {
      const response = await fetch("/api/strava/activities", { cache: "no-store" });
      if (response.status === 401) { setStravaState("disconnected"); return; }
      if (!response.ok) { setStravaState("unavailable"); return; }
      const data = await response.json();
      setActivities(data.activities);
      setStravaState("connected");
    } catch { setStravaState("unavailable"); }
  }
  const connect = () => { open("strava"); void loadActivities(); };
  useEffect(() => {
    const url = new URL(window.location.href);
    const status = url.searchParams.get("strava");
    if (!status) return;
    url.searchParams.delete("strava");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    setPanel("strava");
    dialog.current?.showModal();
    void loadActivities().then(() => {
      if (status !== "connected") setStravaNotice("Strava authorization was not completed.");
    });
  }, []);
  async function selectActivity(id: string) {
    setReading(true);
    setStravaNotice("");
    try {
      const response = await fetch("/api/strava/activity?id=" + encodeURIComponent(id), { cache: "no-store" });
      const a = await response.json();
      if (!response.ok) throw new Error(a.error || "Unable to load activity");
      const track = makeTrack([a.points]);
      setSourceName("My Strava activity");
      setDesign(previous => ({ theme: previous.theme, race: -1, track, details: {
        title: a.name.slice(0, 28), location: a.date.slice(0,10), distance: (a.distance / 1000).toFixed(2) + " km",
        time: timeText(a.movingTime), elevation: Math.round(a.elevation) + " m",
      }}));
      dialog.current?.close();
      document.getElementById("create")?.scrollIntoView({ block: "start" });
      setNotice("Strava activity loaded. Time is moving time.");
    } catch (error) { setStravaNotice(error instanceof Error ? error.message : "Unable to load activity."); }
    finally { setReading(false); }
  }
  async function disconnect() {
    try {
      const response = await fetch("/api/strava/disconnect", { method: "POST" });
      if (!response.ok) throw new Error();
      setActivities([]);
      setStravaState("disconnected");
      setDesign(previous => ({ ...initial, theme: previous.theme }));
      setCart([]);
      sessionStorage.removeItem("gf5_pending_order");
      sessionStorage.removeItem("gf5_order_receipt");
      setPaid(null);
      setNotice("");
    } catch { setStravaNotice("Could not disconnect. Try again or revoke access in Strava settings."); }
  }
  async function selectRace(race: number) {
    setReading(true);
    setNotice("");
    setDesign(previous => ({ theme: previous.theme, race, details: sampleDetails(race) }));
    try {
      const response = await fetch("/gpx/" + samples[race].id + ".gpx");
      if (!response.ok) throw new Error();
      const track = await readGpx(new File([await response.blob()], "race.gpx"));
      setDesign(previous => previous.race === race ? { ...previous, track } : previous);
    } catch { /* Bundled course remains available when offline. */ }
    finally { setReading(false); }
  }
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
                    void selectRace(race);
                  }}>
                  {design.race === -1 && <option value={-1} disabled>{sourceName}</option>}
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
              <p className="note" role="status">{notice || (design.race === -1 ? "Route loaded. Add your finish details below." : <>{samples[design.race].date} {season} · {samples[design.race].city} Marathon. {samples[design.race].id === "tokyo" ? "2025 course reference. " : ""}Sample stats. Your GPX stays on this device.</>)}</p>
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
            <p className="note">{checkout.enabled ? checkout.mode === "test" ? "Checkout is in test mode. No real charges." : "Secure checkout by Stripe." : "Preview only. Checkout is not yet configured."}</p>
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
            {paid && <><p>{paid.mode === "test" ? "Test order" : "Paid order"}: {paid.item.design.details.title}</p><button className="buy" disabled={busy} onClick={() => void downloadPrint()}>{busy?"RENDERING…":"DOWNLOAD PRINT FILE"} <Arrow /></button></>}
            {checkoutNote && <p role="status">{checkoutNote}</p>}
            {!cart.length ? <p>Your cart is empty.</p> : <>
              {cart.map(({ design: item, format: index }, i) =>
                <div className="cart-row" key={i}>
                  <Poster design={item} framed={index === 2} />
                  <div><strong>{item.details.title || "Untitled"}</strong>
                    <p>{formats[index].name} · ${formats[index].price}</p></div>
                  <button onClick={() => setCart(cart.filter((_, n) => n !== i))}>Remove</button>
                </div>)}
              <strong>Subtotal ${cart.reduce((sum, item) => sum + formats[item.format].price, 0)}</strong>
              {checkout.enabled ? <>
                {cart.length !== 1 && <p>Check out one customized poster at a time.</p>}
                {cart.length === 1 && cart[0].format !== 0 && !checkout.physical && <p>Physical fulfillment is not configured yet.</p>}
                <button className="buy" disabled={busy || cart.length !== 1 || (cart[0]?.format !== 0 && !checkout.physical)} onClick={() => void pay()}>{checkout.mode === "test" ? "TEST CHECKOUT" : "CHECKOUT"} <Arrow /></button>
              </> : <p>Preview only. Checkout is unavailable.</p>}
            </>}
            <a className="build" href="#create" onClick={() => dialog.current?.close()}>BACK TO BUILDER <Arrow /></a>
          </> : <>
            {stravaState === "loading" && <p role="status">Checking Strava connection…</p>}
            {stravaState === "unavailable" && <p>Strava is not configured on this deployment. Pick a race or upload a GPX file.</p>}
            {stravaState === "disconnected" && <><p>Connect to import your last 10 activities, including private activities you authorize. Your activity is used to design your poster.</p><a className="build" href="/api/strava/auth">AUTHORIZE STRAVA <Arrow /></a></>}
            {stravaState === "connected" && <>
              <p>Choose one of your last 10 activities.</p>
              {activities.length === 0 && <p>No activities found. Record a GPS activity or upload a GPX.</p>}
              <div className="sources" style={{ display: "grid", gap: 8 }}>
                {activities.map(a => <button className="upload" key={a.id} disabled={reading} onClick={() => void selectActivity(a.id)}>{a.name} · {a.date.slice(0,10)} · {(a.distance/1000).toFixed(2)} km</button>)}
              </div>
              <button className="upload" disabled={reading} onClick={() => void disconnect()}>DISCONNECT STRAVA</button>
            </>}
            {stravaNotice && <p role="status">{stravaNotice}</p>}
            <button className="build" onClick={goToRaces}>PICK A RACE <Arrow /></button>
          </>}
      </dialog>
    </>
  );
}
