const {chromium,devices} = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
  const base = process.argv[2] || "http://127.0.0.1:8765/";
  const origin = "https://spengler-test.supabase.co";
  const config = {url:origin,key:"sb_publishable_fakeValue"};
  const user = "e76066a0-67a7-45bc-9d95-68651cbcdf21";
  let remote = null;
  let compareConflict = false;
  let invalidSnapshot = false;
  let uploads = 0;
  let authCalls = 0;
  const cors = {"access-control-allow-origin":"*","access-control-allow-headers":"apikey,authorization,content-type,accept","access-control-allow-methods":"GET,POST,OPTIONS"};

  async function make(configured,auth="otp"){
    const c = await browser.newContext({...devices["iPhone 13"],acceptDownloads:true});
    if(configured) await c.addInitScript(settings=>{window.SPENGLER_SYNC_CONFIG=settings;},{...config,auth});
    await c.route(origin+"/**",async route=>{
      const req=route.request(), u=new URL(req.url());
      const reply = (json,status=200)=>route.fulfill({status,headers:cors,json});
      if(req.method()==="OPTIONS") return route.fulfill({status:204,headers:cors});
      if(u.pathname==="/auth/v1/otp"){
        authCalls++;
        assert.equal(req.postDataJSON().create_user,false);
        return reply({});
      }
      if(u.pathname==="/auth/v1/token"){
        assert.equal(u.searchParams.get("grant_type"),"password");
        assert.deepEqual(req.postDataJSON(),{email:"person@example.invalid",password:"browser-test-only"});
        return reply({access_token:"test-only",user:{id:user}});
      }
      if(u.pathname==="/auth/v1/verify"){
        assert.equal(req.postDataJSON().token,"410210");
        return reply({access_token:"test-only",user:{id:user}});
      }
      assert.equal(req.headers().authorization,"Bearer test-only");
      if(u.pathname==="/rest/v1/spengler_snapshots"){
        const pull = u.searchParams.get("select").includes("snapshot");
        if(!remote) return reply([]);
        return reply([pull ? {...remote,snapshot:invalidSnapshot ? {} : remote.snapshot}
          : {revision:remote.revision,updated_at:remote.updated_at}]);
      }
      if(u.pathname==="/rest/v1/rpc/spengler_save_snapshot"){
        const body = req.postDataJSON();
        if(compareConflict) return reply({conflict:true});
        if(body.p_expected!==(remote?.revision??0)) return reply({conflict:true});
        uploads++;
        remote={revision:uploads,snapshot:JSON.parse(JSON.stringify(body.p_snapshot)),updated_at:new Date().toISOString()};
        return reply({conflict:false,revision:remote.revision});
      }
      return reply({},404);
    });
    const page=await c.newPage();
    page.setDefaultTimeout(7500);
    page.on("dialog",d=>d.accept());
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(base);
    return {c,page,errors};
  }
  const on = (p,id)=>p.locator("#"+id);
  const local = p=>p.evaluate(()=>JSON.parse(localStorage.getItem("spenglerosData")));
  async function screen(p){
    await p.locator("nav button").first().click();
    await p.locator('#home button[onclick*="invoices"]').click();
    if(!await on(p,"settingsArea").isVisible()) await p.locator('button[onclick*="settingsArea"]').click();
  }
  async function createCustomer(p,name){
    await p.locator("nav button").nth(1).click();
    if(!await on(p,"customerNewArea").isVisible()) await p.locator('button[onclick*="customerNewArea"]').click();
    await on(p,"customerName").fill(name);
    await p.locator('button[onclick="addCustomer()"]').click();
  }
  const status=async(p,re)=>{
    await p.waitForFunction(source=>new RegExp(source).test(document.querySelector("#syncStatus").textContent),re.source);
  };
  async function signIn(p){
    await on(p,"syncEmail").fill("person@example.invalid");
    await on(p,"syncSend").click();
    await status(p,/erhältst du einen Code/);
    await on(p,"syncCode").fill("410210");
    await p.locator("#syncLogin button[type=submit]").click();
    await status(p,/Angemeldet/);
  }

  const disabled=await make(false);
  await screen(disabled.page);
  assert.equal(await on(disabled.page,"syncDisabled").isVisible(),true);
  assert.equal(await on(disabled.page,"syncLogin").isVisible(),false);
  assert.equal(authCalls,0);
  assert.deepEqual(disabled.errors,[]);
  await disabled.c.close();

  const a=await make(true), pa=a.page;
  await createCustomer(pa,"Nur Handy");
  await screen(pa);
  await signIn(pa);
  await on(pa,"syncPush").click();
  await status(pa,/Gespeichert in Cloud-Version 1/);
  assert.equal(remote.snapshot.customers[0].name,"Nur Handy");
  await on(pa,"syncPush").click();
  await status(pa,/keine neuen/);
  assert.equal(uploads,1);

  const b=await make(true,"password"), pb=b.page;
  await createCustomer(pb,"Alter Rechnerstand");
  await screen(pb);
  await on(pb,"syncEmail").fill("person@example.invalid");
  assert.equal(await on(pb,"syncOtpFields").isVisible(),false);
  await on(pb,"syncPassword").fill("browser-test-only");
  await pb.locator("#syncLogin button[type=submit]").click();
  await status(pb,/Angemeldet/);
  assert.equal(await on(pb,"syncPassword").inputValue(),"");
  await on(pb,"syncPush").click();
  await status(pb,/Upload gesperrt/);
  await on(pb,"syncPull").click();
  await status(pb,/Bitte erst/);
  assert.equal((await local(pb)).customers[0].name,"Alter Rechnerstand");
  const download=pb.waitForEvent("download");
  await on(pb,"syncBackup").click();
  const file=await download;
  assert.equal(file.suggestedFilename(),"spengleros-vor-cloud-abgleich.json");
  assert.equal(JSON.parse(fs.readFileSync(await file.path(),"utf8")).customers[0].name,"Alter Rechnerstand");
  invalidSnapshot=true;
  await on(pb,"syncPull").click();
  await status(pb,/Cloud-Daten sind ungültig/);
  assert.equal((await local(pb)).customers[0].name,"Alter Rechnerstand");
  invalidSnapshot=false;
  await on(pb,"syncPull").click();
  await status(pb,/Cloud-Version 1 ist auf diesem Gerät geladen/);
  assert.equal((await local(pb)).customers[0].name,"Nur Handy");
  await createCustomer(pb,"Neu am Rechner");
  await screen(pb);
  compareConflict=true;
  await on(pb,"syncPush").click();
  await status(pb,/inzwischen geändert/);
  assert.equal(uploads,1);
  compareConflict=false;
  await on(pb,"syncPush").click();
  await status(pb,/Gespeichert in Cloud-Version 2/);

  await createCustomer(pa,"Neu am Handy");
  await screen(pa);
  await on(pa,"syncPush").click();
  await status(pa,/Upload gesperrt/);
  assert.deepEqual(remote.snapshot.customers.map(c=>c.name),["Nur Handy","Neu am Rechner"]);
  assert.deepEqual((await local(pa)).customers.map(c=>c.name),["Nur Handy","Neu am Handy"]);
  await on(pa,"syncLogout").click();
  await status(pa,/Abgemeldet/);
  assert.equal(await on(pa,"syncPush").isVisible(),false);
  assert.equal((await local(pa)).customers[1].name,"Neu am Handy");
  assert.deepEqual(a.errors,[]);
  assert.deepEqual(b.errors,[]);
  await browser.close();
  console.log("PASS: disabled by default, fake email OTP, manual push/pull from two devices, encrypted transport shape, local backup gate, stale writes and malformed snapshots blocked.");
})().catch(err=>{console.error(err);process.exit(1);});
