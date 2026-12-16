import { createCipheriv, createDecipheriv, randomBytes, createHash, timingSafeEqual } from "node:crypto";

const origin = () => {
  const value = process.env.NEXT_PUBLIC_APP_URL || process.env.VITE_APP_URL;
  if (!value) throw new Error("Missing app URL");
  const url = new URL(value);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost","127.0.0.1"].includes(url.hostname))) throw new Error("HTTPS required");
  return url.origin;
};
export const configured = () => {
  try { origin(); return Boolean(process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET && (process.env.STRAVA_SESSION_SECRET || "").length >= 32); } catch { return false; }
};
const key = () => createHash("sha256").update(process.env.STRAVA_SESSION_SECRET).digest();
function encrypt(data) {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(data)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}
function decrypt(value) {
  try {
    const b = Buffer.from(value, "base64url"), cipher = createDecipheriv("aes-256-gcm", key(), b.subarray(0,12));
    cipher.setAuthTag(b.subarray(12,28));
    return JSON.parse(Buffer.concat([cipher.update(b.subarray(28)), cipher.final()]).toString());
  } catch { return null; }
}
const cookies = req => Object.fromEntries((req.headers.cookie || "").split(";").map(s => s.trim().split(/=(.*)/s).slice(0,2)));
function cookie(res, name, value, age) {
  const secure = origin().startsWith("https:") ? "; Secure" : "";
  const previous = res.getHeader("Set-Cookie") || [];
  res.setHeader("Set-Cookie", [...(Array.isArray(previous) ? previous : [previous]), name+"="+value+"; Path=/api/strava; HttpOnly; SameSite=Lax; Max-Age="+age+secure]);
}
const redirect = (res, url) => { res.statusCode=302; res.setHeader("Location",url); res.end(); };
function json(res, status, data) { res.statusCode=status; res.setHeader("Content-Type","application/json; charset=utf-8"); res.end(JSON.stringify(data)); }
function prepare(req,res,method="GET") {
  res.setHeader("Cache-Control","no-store"); res.setHeader("Referrer-Policy","no-referrer");
  if(req.method!==method){res.setHeader("Allow",method);json(res,405,{error:"Method not allowed"});return false;}
  return true;
}
async function token(params) {
  const response = await fetch("https://www.strava.com/api/v3/oauth/token", {method:"POST",body:new URLSearchParams({client_id:process.env.STRAVA_CLIENT_ID,client_secret:process.env.STRAVA_CLIENT_SECRET,...params}),signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw new Error("Strava authentication failed");
  const {access_token,refresh_token,expires_at}=await response.json();
  if(!access_token||!refresh_token||!expires_at) throw new Error("Invalid Strava token");
  return {access_token,refresh_token,expires_at};
}
function save(res,data) { cookie(res,"gf5_strava",encrypt(data),60*60*24*30); }
async function session(req,res) {
  if(!configured()) return null;
  let data=decrypt(cookies(req).gf5_strava);
  if(!data||!data.access_token||!data.refresh_token) return null;
  if(data.expires_at < Date.now()/1000+60) {
    try { data=await token({grant_type:"refresh_token",refresh_token:data.refresh_token}); save(res,data); }
    catch { cookie(res,"gf5_strava","",0);return null; }
  }
  return data;
}
async function api(data,path) {
  const response=await fetch("https://www.strava.com/api/v3/"+path,{headers:{Authorization:"Bearer "+data.access_token},signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw new Error("Activity unavailable");
  return await response.json();
}
function summary(a) {
  return {id:String(a.id),name:a.name,date:a.start_date_local||a.start_date,distance:a.distance,movingTime:a.moving_time,elevation:a.total_elevation_gain};
}
export async function auth(req,res) {
  if(!prepare(req,res))return;
  if(!configured())return redirect(res,"/?strava=unconfigured#create");
  const state=randomBytes(32).toString("base64url");
  cookie(res,"gf5_state",state,600);
  const params=new URLSearchParams({client_id:process.env.STRAVA_CLIENT_ID,response_type:"code",redirect_uri:origin()+"/api/strava/callback",scope:"activity:read_all",approval_prompt:"auto",state});
  redirect(res,"https://www.strava.com/oauth/authorize?"+params);
}
export async function callback(req,res) {
  if(!prepare(req,res))return;
  if(!configured())return redirect(res,"/?strava=unconfigured#create");
  const q=new URL(req.url,origin()).searchParams, state=q.get("state")||"", expected=cookies(req).gf5_state||"";
  cookie(res,"gf5_state","",0);
  if(!expected||Buffer.byteLength(state)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(state),Buffer.from(expected))||!q.get("code")||!q.get("scope")?.split(/[, ]+/).includes("activity:read_all"))return redirect(res,"/?strava=denied#create");
  try {save(res,await token({grant_type:"authorization_code",code:q.get("code")}));redirect(res,"/?strava=connected#create");}
  catch {redirect(res,"/?strava=failed#create");}
}
export async function activities(req,res) {
  if(!prepare(req,res))return;
  if(!configured())return json(res,503,{error:"Strava integration not configured"});
  const data=await session(req,res);
  if(!data)return json(res,401,{error:"Not connected"});
  try {
    const list=await api(data,"athlete/activities?per_page=10&page=1");
    json(res,200,{activities:list.slice(0,10).map(summary)});
  }catch{json(res,502,{error:"Unable to load Strava activities"});}
}
export async function activity(req,res) {
  if(!prepare(req,res))return;
  const id=new URL(req.url,"http://localhost").searchParams.get("id")||"";
  if(!/^\d{1,20}$/.test(id))return json(res,400,{error:"Invalid activity"});
  const data=await session(req,res);
  if(!data)return json(res,401,{error:"Not connected"});
  try {
    const a=await api(data,"activities/"+id);

    const streams=await api(data,"activities/"+id+"/streams?keys=latlng&key_by_type=true");
    const points=streams.latlng?.data;
    if(!Array.isArray(points)||points.length<2)return json(res,422,{error:"This activity has no GPS route"});
    json(res,200,{...summary(a),points:points.map(([lat,lon])=>[lon,lat])});
  }catch{json(res,502,{error:"Unable to load this GPS route"});}
}
export async function disconnect(req,res) {
  if(!prepare(req,res,"POST"))return;
  if(!configured())return json(res,503,{error:"Strava integration not configured"});
  if(req.headers.origin!==origin())return json(res,403,{error:"Invalid origin"});
  const data=await session(req,res);
  if(data) {
    try { const response=await fetch("https://www.strava.com/oauth/deauthorize",{method:"POST",headers:{Authorization:"Bearer "+data.access_token},signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error(); }
    catch {return json(res,502,{error:"Unable to revoke access. Try again or revoke in Strava settings."});}
  }
  cookie(res,"gf5_strava","",0);json(res,200,{ok:true});
}
