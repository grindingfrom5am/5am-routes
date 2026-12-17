import test from "node:test";
import assert from "node:assert/strict";
import {checkout} from "../server/checkout.js";
test("Stripe checkout uses trusted SKU pricing and validates completed receipt",async()=>{
 const old=globalThis.fetch;
 const order="01234567-89ab-4cde-8fab-0123456789ab";
 Object.assign(process.env,{STRIPE_SECRET_KEY:"sk_test_mock",NEXT_PUBLIC_APP_URL:"http://localhost:7200"});
 delete process.env.STRIPE_SHIPPING_COUNTRIES;delete process.env.STRIPE_SHIPPING_RATE_ID;
 const status=await checkout(new Request("http://localhost:7200/api/checkout/status"));
 assert.deepEqual(await status.json(),{enabled:true,mode:"test",physical:false});
 let paid=false;
 globalThis.fetch=async(url,opts)=>{
  assert.equal(opts.headers.Authorization,"Bearer sk_test_mock");
  if(opts.method==="POST"){
   assert.equal(opts.body.get("line_items[0][price_data][unit_amount]"),"1900");
   assert.equal(opts.body.get("client_reference_id"),order);
   assert.equal(opts.body.get("metadata[app]"),"5am.routes");
   assert.equal(opts.body.get("allowed_payment_method_types[0]"),"card");
   assert.equal(opts.body.has("payment_method_types[0]"),false);
   assert.equal(opts.headers["Stripe-Version"],"2026-09-30.endive");
   return Response.json({url:"https://checkout.stripe.com/c/pay/cs_test_mock1234"});
  }
  return Response.json({client_reference_id:order,metadata:{app:"5am.routes",format:"0"},mode:"payment",currency:"usd",amount_subtotal:1900,livemode:false,payment_status:paid?"paid":"unpaid",status:"complete"});
 };
 const post=(format,origin="http://localhost:7200")=>checkout(new Request("http://localhost:7200/api/checkout/session",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify({format,order,price:1})}));
 try{
  assert.equal((await post(0,"https://example.org")).status,403);
  assert.equal((await post(1)).status,409);
  assert.equal((await post(3)).status,400);
  assert.equal((await post(0)).status,200);
  const url="http://localhost:7200/api/checkout/session?session_id=cs_test_mock1234&order="+order;
  assert.equal((await checkout(new Request(url))).status,409);
  paid=true;
  assert.deepEqual(await (await checkout(new Request(url))).json(),{paid:true,order,format:0,mode:"test"});
  assert.equal((await checkout(new Request(url.replace(order,"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa")))).status,403);
 }finally{globalThis.fetch=old;}
});
