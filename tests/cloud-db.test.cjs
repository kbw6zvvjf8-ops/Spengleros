const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
let PGlite;
try{({PGlite}=require("@electric-sql/pglite"));}catch{/* optional dev dependency */}
const alice = "e76066a0-67a7-45bc-9d95-68651cbcdf21";
const bob = "c50b8e3f-c9d1-4264-8ab1-59f9d1cf9dcb";
const data = tag => JSON.stringify({customers:[tag],orders:[],reports:[],invoices:[],settings:{}});

test("Postgres isolates accounts and only accepts a matching revision", {skip:!PGlite}, async()=>{
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${alice}'),('${bob}');
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
    $$;
    grant usage on schema auth to authenticated;
    grant execute on function auth.uid() to authenticated;
  `);
  await db.exec(fs.readFileSync(path.join(__dirname,"../supabase/spengler-sync.sql"),"utf8"));
  const request = async (id,role="authenticated")=>{
    await db.exec("reset role; set role "+role);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
  };
  const save = async (n,payload)=>(await db.query("select public.spengler_save_snapshot($1,$2::jsonb) as result",[n,payload])).rows[0].result;
  const rows = async ()=>(await db.query("select revision,snapshot from public.spengler_snapshots")).rows;
  await request(alice);
  assert.deepEqual(await save(0,data("A")),{conflict:false,revision:1});
  assert.deepEqual(await save(0,data("Do not replace")),{conflict:true});
  assert.equal((await rows())[0].snapshot.customers[0],"A");
  await request(bob);
  assert.deepEqual(await rows(),[]);
  assert.deepEqual(await save(1,data("No cross account update")),{conflict:true});
  assert.deepEqual(await save(0,data("B")),{conflict:false,revision:1});
  assert.equal((await rows())[0].snapshot.customers[0],"B");
  await request(alice);
  assert.deepEqual(await save(1,data("A2")),{conflict:false,revision:2});
  assert.deepEqual(await save(1,data("stale")),{conflict:true});
  await assert.rejects(db.exec("update public.spengler_snapshots set revision=512"),/permission denied/);
  assert.equal((await rows())[0].snapshot.customers[0],"A2");
  await assert.rejects(save(2,'{"bad":1}'),/invalid snapshot/);
  await request("","anon");
  await assert.rejects(rows(),/permission denied/);
  await assert.rejects(save(0,data("Anonymous")),/permission denied/);
  await db.close();
});
