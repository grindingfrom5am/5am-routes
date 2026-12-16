import { auth, callback, activities, activity, disconnect } from "../../server/strava.js";
const handlers={auth,callback,activities,activity,disconnect};
export default async function handler(request) {
  const url=new URL(request.url);
  const action=url.pathname.split("/").pop();
  if(!Object.hasOwn(handlers,action)) return new Response("Not found",{status:404});
  const headers=new Headers();
  let body=null;
  const res={
    statusCode:200,
    getHeader(name){return name.toLowerCase()==="set-cookie"?headers.getSetCookie():headers.get(name);},
    setHeader(name,value){headers.delete(name);for(const v of Array.isArray(value)?value:[value])headers.append(name,String(v));},
    end(value){body=value??null;}
  };
  try {
    await handlers[action]({method:request.method,url:url.pathname+url.search,headers:Object.fromEntries(request.headers)},res);
    return new Response(body,{status:res.statusCode,headers});
  } catch {
    return new Response(JSON.stringify({error:"Unable to complete Strava request"}),{status:500,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
  }
}
export const config={path:["/api/strava/auth","/api/strava/callback","/api/strava/activities","/api/strava/activity","/api/strava/disconnect"]};
