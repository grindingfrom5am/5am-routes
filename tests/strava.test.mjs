import test from "node:test";
import assert from "node:assert/strict";
import {auth,callback,activities,activity,disconnect} from "../server/strava.js";
function res(){return {headers:{},setHeader(k,v){this.headers[k]=v},getHeader(k){return this.headers[k]},end(b){this.body=b}}}
function req(url,cookie="",method="GET"){return {url,method,headers:{cookie,origin:"http://localhost:7200"}}}
const cookie=(r,name)=>r.headers["Set-Cookie"].find(s=>s.startsWith(name+"=")).split(";")[0];
test("OAuth state, private encrypted session, last 10 and route conversion, disconnect",async()=>{
  Object.assign(process.env,{STRAVA_CLIENT_ID:"123",STRAVA_CLIENT_SECRET:"mock-secret",STRAVA_SESSION_SECRET:"x".repeat(32),NEXT_PUBLIC_APP_URL:"http://localhost:7200"});
  const original=globalThis.fetch;
  const sample={id:12,name:"Morning run",start_date_local:"2026-12-17T07:00:00Z",distance:10000,moving_time:3600,total_elevation_gain:90};
  globalThis.fetch=async(url,opts)=>{
    if(url.includes("/oauth/token")){assert.equal(opts.body.get("code"),"test-code");return Response.json({access_token:"test-access",refresh_token:"test-refresh",expires_at:Date.now()/1000+3600})}
    assert.equal(opts.headers.Authorization,"Bearer test-access");
    if(url.endsWith("/oauth/deauthorize"))return Response.json({});
    if(url.includes("/streams"))return Response.json({latlng:{data:[[59,10],[59.1,10.1]]}});
    if(url.includes("athlete/activities"))return Response.json(Array.from({length:12},()=>sample));
    return Response.json(sample);
  };
  try{
    let r=res();await auth(req("/api/strava/auth"),r);assert.equal(r.statusCode,302);const url=new URL(r.headers.Location);assert.equal(url.searchParams.get("scope"),"activity:read_all");
    const stateCookie=cookie(r,"gf5_state"),state=url.searchParams.get("state");
    r=res();await callback(req("/api/strava/callback?state=invalid&code=test-code&scope=activity:read_all",stateCookie),r);assert.match(r.headers.Location,/denied/);
    r=res();await callback(req("/api/strava/callback?state="+state+"&code=test-code&scope=activity:read_all",stateCookie),r);assert.match(r.headers.Location,/connected/);
    const session=cookie(r,"gf5_strava");assert.ok(!session.includes("test-access"));assert.match(r.headers["Set-Cookie"].join(";"),/HttpOnly/);
    r=res();await activities(req("/api/strava/activities"),r);assert.equal(r.statusCode,401);
    r=res();await activities(req("/api/strava/activities",session),r);assert.equal(JSON.parse(r.body).activities.length,10);assert.equal(r.headers["Cache-Control"],"no-store");
    r=res();await activity(req("/api/strava/activity?id=12",session),r);assert.deepEqual(JSON.parse(r.body).points,[[10,59],[10.1,59.1]]);
    r=res();await disconnect(req("/api/strava/disconnect",session,"POST"),r);assert.equal(r.statusCode,200);assert.match(r.headers["Set-Cookie"].join(";"),/Max-Age=0/);
  }finally{globalThis.fetch=original;}
});
