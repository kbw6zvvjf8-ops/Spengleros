"use strict";

const SpenglerCloud = (() => {
  const maxBytes = 4 * 1024 * 1024;
  const encoder = new TextEncoder();
  const validRevision = n => Number.isSafeInteger(n) && n > 0 && n < 2147483647;

  function config(input){
    if(typeof input?.url !== "string" || typeof input.key !== "string") return null;
    const url = input.url.trim().replace(/\/$/,"");
    const key = input.key.trim();
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
       !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return null;
    const auth = input.auth ?? "password";
    return ["password","otp"].includes(auth) ? {url,key,auth} : null;
  }

  function decision(baseline,cloudRevision,localHash){
    if(cloudRevision === null) return baseline ? "lost" : "first";
    if(!baseline || baseline.revision !== cloudRevision) return "pull";
    return baseline.hash === localHash ? "unchanged" : "push";
  }

  async function digest(text){
    const bytes = await globalThis.crypto.subtle.digest("SHA-256",encoder.encode(text));
    return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2,"0")).join("");
  }

  function client(raw,transport = globalThis.fetch){
    const settings = config(raw);
    if(!settings) return null;
    let session = null;
    async function request(path,{body,auth=false} = {}){
      if(auth && !session) throw new Error("session");
      const headers = {apikey:settings.key,Accept:"application/json"};
      if(auth) headers.Authorization = "Bearer " + session.token;
      if(body !== undefined) headers["Content-Type"] = "application/json";
      const controller = new AbortController();
      const timeout = setTimeout(()=>controller.abort(),15000);
      try{
        const result = await transport(settings.url+path,{method:body === undefined ? "GET" : "POST",
          headers,body:body === undefined ? undefined : JSON.stringify(body),cache:"no-store",
          credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:controller.signal});
        if(!result.ok){
          if(auth && result.status === 401){ session=null;throw new Error("session"); }
          throw new Error(result.status === 429 ? "limit" : "request");
        }
        if(result.status === 204) return null;
        return await result.json();
      }finally{clearTimeout(timeout);}
    }

    function setSession(result){
      if(!result || typeof result.access_token !== "string" ||
         !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(result.user?.id ?? "")) throw new Error("session");
      session = {token:result.access_token,id:result.user.id};
    }
    return {
      get user(){return session?.id ?? null;},
      get project(){return settings.url;},
      get auth(){return settings.auth;},
      clear(){session=null;},
      async send(email){await request("/auth/v1/otp",{body:{email,create_user:false}});},
      async verify(email,token){
        setSession(await request("/auth/v1/verify",{body:{email,token,type:"email"}}));
      },
      async signIn(email,password){
        setSession(await request("/auth/v1/token?grant_type=password",{body:{email,password}}));
      },
      async meta(){
        const rows = await request("/rest/v1/spengler_snapshots?select=revision,updated_at&limit=1",{auth:true});
        if(!Array.isArray(rows) || (rows.length && !validRevision(rows[0].revision))) throw new Error("response");
        return rows[0] ?? null;
      },
      async pull(){
        const rows = await request("/rest/v1/spengler_snapshots?select=revision,snapshot,updated_at&limit=1",{auth:true});
        if(!Array.isArray(rows) || (rows.length && !validRevision(rows[0].revision))) throw new Error("response");
        return rows[0] ?? null;
      },
      async push(revision,snapshot){
        if(revision !== 0 && !validRevision(revision)) throw new Error("response");
        const body = {p_expected:revision,p_snapshot:snapshot};
        if(encoder.encode(JSON.stringify(body)).length > maxBytes) throw new Error("size");
        const result = await request("/rest/v1/rpc/spengler_save_snapshot",{auth:true,body});
        if(result?.conflict === true) return null;
        if(result?.conflict !== false || result.revision !== revision+1 || !validRevision(result.revision)) throw new Error("response");
        return result.revision;
      }
    };
  }
  return {config,decision,client,digest,validRevision};
})();

if(typeof module === "object" && module.exports) module.exports = SpenglerCloud;
