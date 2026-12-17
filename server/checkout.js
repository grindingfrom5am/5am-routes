const products=[{name:"Digital PDF",cents:1900},{name:"Unframed 18x24 Poster",cents:4900},{name:"Framed 18x24 Poster",cents:9900}];
const origin=()=>{
  const url=new URL(process.env.NEXT_PUBLIC_APP_URL||process.env.VITE_APP_URL||"");
  if(url.protocol!=="https:" && !(url.protocol==="http:"&&["localhost","127.0.0.1"].includes(url.hostname)))throw Error("Invalid origin");
  return url.origin;
};
function enabled(){
  try{origin();const key=process.env.STRIPE_SECRET_KEY||"";return key.startsWith("sk_test_")?"test":key.startsWith("sk_live_")&&process.env.STRIPE_LIVE_ENABLED==="true"?"live":null;}catch{return null;}
}
function json(status,body){return Response.json(body,{status,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});}
async function stripe(path,body){
  const response=await fetch("https://api.stripe.com/v1/"+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+process.env.STRIPE_SECRET_KEY,"Stripe-Version":"2026-09-30.endive",...(body?{"Content-Type":"application/x-www-form-urlencoded"}:{})},body,signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error("Stripe request failed");
  return response.json();
}
const reference=(s)=>typeof s==="string"&&/^[a-f0-9-]{36}$/.test(s);
export async function checkout(request){
  const mode=enabled(),url=new URL(request.url);
  const countries=(process.env.STRIPE_SHIPPING_COUNTRIES||"").split(",").map(c=>c.trim()).filter(c=>/^[A-Z]{2}$/.test(c));
  const physical=Boolean(countries.length&&process.env.STRIPE_SHIPPING_RATE_ID);
  if(request.method==="GET"&&url.pathname.endsWith("/status"))return json(200,{enabled:!!mode,mode,physical});
  if(!mode)return json(503,{error:"Checkout is not configured"});
  if(request.method==="POST"){
    if(request.headers.get("origin")!==origin())return json(403,{error:"Invalid origin"});
    try{
      const {format,order}=await request.json();
      if(!Number.isInteger(format)||!products[format]||!reference(order))return json(400,{error:"Invalid order"});
      if(format!==0&&!physical)return json(409,{error:"Physical delivery is not configured. Digital PDF is available."});
      const product=products[format];
      const body=new URLSearchParams({mode:"payment",client_reference_id:order,success_url:origin()+"/?checkout={CHECKOUT_SESSION_ID}#create",cancel_url:origin()+"/?checkout=cancelled#create","line_items[0][quantity]":"1","line_items[0][price_data][currency]":"usd","line_items[0][price_data][unit_amount]":String(product.cents),"line_items[0][price_data][product_data][name]":product.name,"metadata[app]":"5am.routes","metadata[format]":String(format),"allowed_payment_method_types[0]":"card"});
      if(format!==0){
        countries.forEach((c,i)=>body.set("shipping_address_collection[allowed_countries]["+i+"]",c));
        body.set("shipping_options[0][shipping_rate]",process.env.STRIPE_SHIPPING_RATE_ID);
      }
      const session=await stripe("checkout/sessions",body);
      if(!session.url||new URL(session.url).hostname!=="checkout.stripe.com")throw Error();
      return json(200,{url:session.url});
    }catch{return json(502,{error:"Could not start checkout. Try again."});}
  }
  if(request.method==="GET"){
    const id=url.searchParams.get("session_id")||"",order=url.searchParams.get("order");
    if(!/^cs_(test|live)_[A-Za-z0-9_]{8,200}$/.test(id)||!reference(order))return json(400,{error:"Invalid receipt"});
    try{
      const session=await stripe("checkout/sessions/"+encodeURIComponent(id));
      const format=Number(session.metadata?.format);
      if(session.client_reference_id!==order||session.metadata?.app!=="5am.routes"||!products[format]||session.mode!=="payment"||session.currency!=="usd"||session.amount_subtotal!==products[format].cents||session.livemode!==(mode==="live"))return json(403,{error:"Receipt does not match order"});
      if(session.payment_status!=="paid"||session.status!=="complete")return json(409,{error:"Payment not confirmed"});
      return json(200,{paid:true,order,format,mode});
    }catch{return json(502,{error:"Could not verify payment"});}
  }
  return json(405,{error:"Method not allowed"});
}
