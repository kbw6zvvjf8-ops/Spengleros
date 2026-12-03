const test = require("node:test");
const assert = require("node:assert/strict");
const Cloud = require("../cloud-sync.js");

const url = "https://spengler-test.supabase.co";
const key = "sb_publishable_fakeValue";
const user = "e76066a0-67a7-45bc-9d95-68651cbcdf21";

test("Only a Supabase HTTPS host and a publishable key are accepted", () => {
  assert.deepEqual(Cloud.config({url:url+"/",key}),{url,key,auth:"password"});
  assert.equal(Cloud.config({url:"http://spengler-test.supabase.co",key}),null);
  assert.equal(Cloud.config({url:url+".example.org",key}),null);
  assert.equal(Cloud.config({url:url+"/path",key}),null);
  assert.equal(Cloud.config({url,key:"sb_secret_this_is_not_public"}),null);
  assert.equal(Cloud.config({url:"",key:""}),null);
  assert.equal(Cloud.config({url,key,auth:"otp"}).auth,"otp");
  assert.equal(Cloud.config({url,key,auth:"other"}),null);
});

test("An unknown or obsolete baseline never overwrites an existing copy", () => {
  const b = {revision:2,hash:"same"};
  assert.equal(Cloud.decision(null,null,"whatever"),"first");
  assert.equal(Cloud.decision(null,1,"whatever"),"pull");
  assert.equal(Cloud.decision(b,3,"other"),"pull");
  assert.equal(Cloud.decision(b,null,"other"),"lost");
  assert.equal(Cloud.decision(b,2,"same"),"unchanged");
  assert.equal(Cloud.decision(b,2,"other"),"push");
});

test("Authentication, compare-and-set conflict and malformed response", async () => {
  const calls = [];
  let result = null;
  const client = Cloud.client({url,key},async (path,options)=>{
    calls.push({path,options});
    return new Response(JSON.stringify(result),{status:200});
  });
  await assert.rejects(client.meta(),/session/);
  result = {};
  await client.send("test@example.invalid");
  assert.equal(JSON.parse(calls.at(-1).options.body).create_user,false);
  result = {access_token:"test-only",user:{id:user}};
  await client.verify("test@example.invalid","123456");
  assert.equal(client.user,user);
  await client.signIn("test@example.invalid","test-only-password");
  assert.ok(calls.at(-1).path.endsWith("/auth/v1/token?grant_type=password"));
  result = [{revision:6}];
  assert.equal((await client.meta()).revision,6);
  assert.equal(calls.at(-1).options.headers.Authorization,"Bearer test-only");
  result = {conflict:true};
  assert.equal(await client.push(6,{sample:true}),null);
  assert.deepEqual(JSON.parse(calls.at(-1).options.body),{p_expected:6,p_snapshot:{sample:true}});
  result = {conflict:false,revision:7};
  assert.equal(await client.push(6,{sample:true}),7);
  result = {conflict:false,revision:9};
  await assert.rejects(client.push(6,{sample:true}),/response/);
  await assert.rejects(client.push(6,{image:"a".repeat(4*1024*1024)}),/size/);
  client.clear();
  await assert.rejects(client.pull(),/session/);
});
