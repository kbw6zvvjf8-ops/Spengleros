"use strict";

const cloud = SpenglerCloud.client(window.SPENGLER_SYNC_CONFIG);
let cloudBusy = false;
let syncedEmail = "";
let exportedRaw;
const syncPrefix = "spengler-sync-v1:";
const cloudError = {
  session:"Die Anmeldung ist abgelaufen. Bitte erneut anmelden.",
  size:"Die Daten sind für diesen Cloud-Abgleich zu groß (maximal 4 MiB pro Übertragung). Bitte zuerst lokal sichern.",
  limit:"Bitte warte einen Moment und versuche es erneut.",
  request:"Die Cloud konnte die Anfrage nicht ausführen. Lokale Daten wurden nicht ersetzt.",
  response:"Unerwartete Antwort der Cloud. Lokale Daten wurden nicht ersetzt."
};

function cloudLabel(text){ syncStatus.textContent = text; }

function cloudRender(){
  syncLogin.hidden = Boolean(cloud?.user);
  syncActions.hidden = !cloud?.user;
  syncIdentity.textContent = syncedEmail;
  for(const field of syncEnabled.querySelectorAll("button,input")) field.disabled = cloudBusy;
  syncCode.disabled = cloudBusy || cloud.auth !== "otp";
  syncPassword.disabled = cloudBusy || cloud.auth !== "password";
}

function cloudKey(){
  return cloud?.user ? syncPrefix+cloud.project+":"+cloud.user : null;
}

function cloudBaseline(){
  const raw = localStorage.getItem(cloudKey());
  if(!raw) return null;
  try{
    const b = JSON.parse(raw);
    return SpenglerCloud.validRevision(b?.revision) && /^[a-f0-9]{64}$/.test(b?.hash) ? b : null;
  }catch{return null;}
}

function clearCloudBaselines(){
  // After manually importing or deleting local data, never treat it as a continuation of an earlier cloud revision.
  try{
    for(let i=localStorage.length-1;i>=0;i--){
      const name = localStorage.key(i);
      if(name?.startsWith(syncPrefix)) localStorage.removeItem(name);
    }
  }catch{/* The cloud actions independently check local storage. */}
  exportedRaw = undefined;
}

function localCloudState(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(raw !== rawAtLoad) throw new Error("tab");
  return {raw,text:JSON.stringify(data),locked:storageLocked};
}

function stillLocal(before){
  return rawAtLoad === before.raw && localStorage.getItem(STORAGE_KEY) === before.raw &&
    JSON.stringify(data) === before.text;
}

function cloudRun(fn){
  if(cloudBusy) return;
  cloudBusy = true;
  cloudRender();
  return Promise.resolve().then(fn).catch(error => cloudLabel(
    error.message === "tab" ? "Ein anderer Tab hat den lokalen Stand geändert. Bitte neu laden."
      : cloudError[error.message] || "Der Abgleich ist fehlgeschlagen. Prüfe den lokalen und den Cloud-Stand, bevor du es erneut versuchst."
  )).finally(()=>{cloudBusy=false;cloudRender();});
}

function cloudCheck(){
  return cloudRun(async()=>{
    const local = localCloudState();
    const meta = await cloud.meta();
    const state = SpenglerCloud.decision(cloudBaseline(),meta?.revision ?? null,await SpenglerCloud.digest(local.text));
    const message = {
      first:"Noch keine Cloud-Kopie vorhanden. Ein erster Upload ist möglich.",
      pull:"Cloud und Gerät sind nicht auf derselben Version. Laden oder zuerst lokal sichern; der Upload überschreibt diesen Stand nicht.",
      unchanged:"Dieses Gerät und die Cloud sind auf dem gleichen Stand.",
      push:"Dieses Gerät hat lokale Änderungen. Ein Upload ist möglich.",
      lost:"Die zuvor bekannte Cloud-Kopie fehlt. Es wird nichts überschrieben. Bitte überprüfe das Konto."
    }[state];
    cloudLabel((meta ? `Cloud-Version ${meta.revision}. ` : "")+message);
  });
}

function exportSyncDevice(){
  try{
    const local = localCloudState();
    const url = URL.createObjectURL(new Blob([local.raw ?? local.text],{type:"application/json"}));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "spengleros-vor-cloud-abgleich.json";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    exportedRaw = local.raw;
    cloudLabel("Sicherungsdatei wurde zum Download angeboten. Prüfe, dass sie gespeichert ist, bevor du Daten ersetzt.");
  }catch{cloudLabel("Lokaler Stand wurde in einem anderen Tab geändert oder ist nicht lesbar.");}
}

function pushToCloud(){
  return cloudRun(async()=>{
    const local = localCloudState();
    if(local.locked){cloudLabel("Die lokalen Daten sind beschädigt. Bitte zuerst als Datei sichern.");return;}
    if(local.raw === null){cloudLabel("Auf diesem Gerät sind noch keine Daten gespeichert.");return;}
    if(reportDirty){cloudLabel("Speichere oder verwirf zuerst den offenen Rapportentwurf.");return;}
    const snapshot = validateBackup(JSON.parse(local.text));
    const hash = await SpenglerCloud.digest(local.text);
    const meta = await cloud.meta();
    const state = SpenglerCloud.decision(cloudBaseline(),meta?.revision ?? null,hash);
    if(state !== "first" && state !== "push"){
      cloudLabel(state === "unchanged" ? "Es gibt keine neuen gespeicherten Änderungen."
        : "Upload gesperrt: Die Cloud-Kopie ist neuer, fehlt oder wurde auf diesem Gerät nicht geladen. Lokale Daten sichern und den Cloud-Stand prüfen.");
      return;
    }
    if(!confirm("Gespeicherte Betriebsdaten einschließlich Kunden-, Team- und Fotodaten in dieses Cloud-Konto übertragen?")) return;
    if(!stillLocal(local)) throw new Error("tab");
    const revision = await cloud.push(meta?.revision ?? 0,snapshot);
    if(revision === null){cloudLabel("Die Cloud wurde inzwischen geändert. Kein Upload erfolgt. Bitte beide Stände prüfen.");return;}
    localStorage.setItem(cloudKey(),JSON.stringify({revision,hash}));
    cloudLabel(`Gespeichert in Cloud-Version ${revision}. Änderungen nach dem Start sind noch nicht übertragen.`);
  });
}

function pullFromCloud(){
  return cloudRun(async()=>{
    const local = localCloudState();
    const payload = await cloud.pull();
    if(!payload){cloudLabel("Für dieses Konto gibt es noch keinen Cloud-Stand.");return;}
    let snapshot;
    try{snapshot = validateBackup(payload.snapshot);}
    catch{cloudLabel("Die Cloud-Daten sind ungültig oder stammen aus einer nicht kompatiblen Version. Nichts wurde ersetzt.");return;}
    const same = JSON.stringify(snapshot) === local.text && !local.locked;
    const hash = await SpenglerCloud.digest(JSON.stringify(snapshot));
    if(!stillLocal(local)) throw new Error("tab");
    if(!same){
      if(local.raw !== null && exportedRaw !== local.raw){
        cloudLabel("Bitte erst „Dieses Gerät als Datei sichern“ wählen. Danach kannst du die Cloud-Kopie laden.");
        return;
      }
      if(!confirm(`Cloud-Version ${payload.revision} auf dieses Gerät laden? Der bisherige lokale Stand und ungespeicherte Eingaben werden ersetzt.`)) return;
      if(!stillLocal(local)) throw new Error("tab");
      if(!saveData(snapshot,true)) return;
      resetReplacementEditors();
    }
    localStorage.setItem(cloudKey(),JSON.stringify({revision:payload.revision,hash}));
    exportedRaw = undefined;
    cloudLabel(`Cloud-Version ${payload.revision} ist auf diesem Gerät geladen.`);
  });
}

function initCloud(){
  if(!cloud) return;
  syncDisabled.hidden = true;
  syncEnabled.hidden = false;
  syncPasswordFields.hidden = cloud.auth !== "password";
  syncOtpFields.hidden = cloud.auth !== "otp";
  syncPassword.required = cloud.auth === "password";
  syncCode.required = cloud.auth === "otp";
  cloudRender();
  cloudLabel("Melde dich für einen manuellen Abgleich an.");
  syncSend.addEventListener("click",()=>{
    if(!syncEmail.checkValidity()){syncEmail.reportValidity();return;}
    cloudRun(async()=>{ await cloud.send(syncEmail.value.trim());cloudLabel("Wenn das Konto freigeschaltet ist, erhältst du einen Code per E-Mail.");});
  });
  syncLogin.addEventListener("submit",event=>{
    event.preventDefault();
    const code = syncCode.value.trim();
    if(cloud.auth === "otp" && !/^\d{6,8}$/.test(code)){
      cloudLabel("Bitte den Zahlencode aus der E-Mail eingeben.");return;
    }
    const password = syncPassword.value;
    syncPassword.value = "";
    cloudRun(async()=>{
      if(cloud.auth === "password") await cloud.signIn(syncEmail.value.trim(),password);
      else await cloud.verify(syncEmail.value.trim(),code);
      syncedEmail = syncEmail.value.trim();
      syncCode.value = "";
      exportedRaw = undefined;
      cloudLabel("Angemeldet. Prüfe zuerst den Cloud-Stand.");
    });
  });
  syncLogout.addEventListener("click",()=>{
    cloud.clear();
    syncedEmail="";
    syncEmail.value = "";
    syncCode.value = "";
    syncPassword.value = "";
    exportedRaw=undefined;
    cloudRender();
    cloudLabel("Abgemeldet. Daten auf diesem Gerät bleiben erhalten.");
  });
  syncCheck.addEventListener("click",cloudCheck);
  syncPush.addEventListener("click",pushToCloud);
  syncPull.addEventListener("click",pullFromCloud);
  syncBackup.addEventListener("click",exportSyncDevice);
}
