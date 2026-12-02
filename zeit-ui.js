"use strict";

const timeElement = id => document.getElementById(id);
let teamEditingPerson = null;
let teamEditingEntry = null;
const dateFormat = new Intl.DateTimeFormat("de-DE",{timeZone:"UTC",day:"2-digit",month:"2-digit",year:"numeric"});
const timeDate = date => dateFormat.format(new Date(date+"T00:00:00Z"));

function timeOptions(select,rows,empty){
  const before = select.value;
  select.replaceChildren(new Option(empty,""),...rows.map(([id,label]) => new Option(label,String(id))));
  if(rows.some(([id]) => String(id) === before)) select.value = before;
}

function timePerson(id){
  return data.staff.employees.find(p => p.id === id);
}

function renderTeam(){
  const staff = data.staff;
  const people = staff.employees.slice().sort((a,b) => a.name.localeCompare(b.name,"de"));
  const names = people.map(p => [p.id,`${p.name} · ${p.role}`]);
  timeOptions(teamFilter,names,"Alle Mitarbeiter");
  timeOptions(teamPerson,names,"Bitte wählen");
  timeOptions(teamOrder,data.orders.slice().reverse().map(order => [order.id,order.title]),"Bitte wählen");
  teamSaveEntry.disabled = !people.length || !data.orders.length;
  teamPeople.innerHTML = people.length ? people.map(person => `
    <div class="item"><strong>${esc(person.name)}</strong>
      <p>${person.role}${person.target === null ? "" : " · Wochen-Soll: "+Zeit.format(person.target)}</p>
      <button type="button" class="btn ghost" onclick="editTimePerson(${person.id})">Bearbeiten</button>
    </div>`).join("") : '<p class="note">Noch keine Mitarbeiter angelegt.</p>';
  renderTeamWeek();
}

function teamEntriesForWeek(week){
  const employeeId = Number(teamFilter.value);
  return data.staff.entries.filter(entry => entry.date >= week.start && entry.date <= week.end &&
    (!employeeId || entry.employeeId === employeeId));
}

function exportTeamWeek(){
  const week = Zeit.week(teamWeek.value);
  if(!week) return;
  const billed = billedTimeIndex();
  const rows = teamEntriesForWeek(week).slice().sort((a,b) => a.date.localeCompare(b.date)||a.id-b.id).map(entry => {
    const invoice = billed.get(entry.id);
    return [entry.date,timePerson(entry.employeeId)?.name,
      data.orders.find(order => order.id === entry.orderId)?.title ?? entry.orderTitle,
      entry.minutes,invoice ? "Abgerechnet" : "Offen",invoice?.number,entry.note];
  });
  if(!rows.length) return;
  const url = URL.createObjectURL(new Blob([ZeitRapport.csv(rows)],{type:"text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = `spengleros-zeiten-${week.start}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

function renderTeamWeek(){
  const week = Zeit.week(teamWeek.value);
  const selected = Number(teamFilter.value);
  if(!week){
    teamExportWeek.disabled = true;
    teamWeekLabel.textContent = "Bitte ein gültiges Datum wählen.";
    teamSummary.replaceChildren();
    teamEntries.replaceChildren();
    return;
  }
  teamWeekLabel.textContent = `${timeDate(week.start)} bis ${timeDate(week.end)} · Montag bis Sonntag`;
  const staff = data.staff;
  const weekEntries = teamEntriesForWeek(week);
  teamExportWeek.disabled = !weekEntries.length;
  const totals = new Map();
  for(const entry of weekEntries) totals.set(entry.employeeId,(totals.get(entry.employeeId) ?? 0)+entry.minutes);
  const people = staff.employees.filter(person => !selected || selected === person.id);
  teamSummary.innerHTML = people.map(person => {
    const total = totals.get(person.id) ?? 0;
    const delta = person.target === null ? null : total-person.target;
    return `<div class="item team-week-row"><strong>${esc(person.name)} · ${Zeit.format(total)} erfasst</strong>
      ${delta === null ? "" : `<p>Aktuelles Soll: ${Zeit.format(person.target)} · Differenz: ${delta > 0 ? "+" : ""}${Zeit.format(delta)}</p>`}</div>`;
  }).join("");
  const billed = billedTimeIndex();
  teamEntries.innerHTML = weekEntries.length ? weekEntries.slice().sort((a,b) => b.date.localeCompare(a.date)||b.id-a.id).map(entry => {
    const person = timePerson(entry.employeeId);
    return `<div class="item">
      <strong>${timeDate(entry.date)} · ${esc(person.name)} · ${Zeit.format(entry.minutes)}</strong>
      <p>${esc(data.orders.find(order => order.id === entry.orderId)?.title ?? entry.orderTitle)}</p>
      ${entry.note ? `<p class="note">${esc(entry.note)}</p>` : ""}
      ${billed.has(entry.id) ? `<span class="badge ok">Abgerechnet · Rechnung ${billed.get(entry.id).number}</span>` : `
      <div class="btnrow">
        <button class="btn secondary" type="button" onclick="editTimeEntry(${entry.id})">Korrigieren</button>
        <button class="btn ghost" type="button" onclick="removeTimeEntry(${entry.id})">Löschen</button>
      </div>`}
    </div>`;
  }).join("") : '<p class="note">Keine Zeiteinträge für diese Auswahl.</p>';
}

function resetTimePerson(){
  teamEditingPerson = null;
  teamPersonForm.reset();
  teamRole.value = "Monteur";
  teamPersonTitle.textContent = "Mitarbeiter anlegen";
  teamCancelPerson.hidden = true;
}

function editTimePerson(id){
  const person = timePerson(id);
  if(!person) return;
  teamEditingPerson = id;
  teamPersonTitle.textContent = "Mitarbeiter bearbeiten";
  teamName.value = person.name;
  teamRole.value = person.role;
  teamTarget.value = person.target === null ? "" : (person.target/60).toFixed(3).replace(/0+$/,"").replace(/\.$/,"").replace(".",",");
  teamCancelPerson.hidden = false;
  teamPersonCard.scrollIntoView({block:"start"});
  teamName.focus();
}

function saveTimePerson(event){
  event.preventDefault();
  const previous = timePerson(teamEditingPerson);
  if(teamEditingPerson !== null && !previous) return resetTimePerson();
  const raw = teamTarget.value.trim();
  const parsed = raw ? Lager.parse(raw) : null;
  const person = {id:previous?.id ?? nextRecordId(data.staff.employees),name:teamName.value.trim(),
    role:teamRole.value,target:parsed === null ? null : Math.round(parsed*60/1000)};
  if(!person.name || !Zeit.roles.includes(person.role) || !Zeit.validTarget(person.target) || (parsed !== null && parsed > 168000)){
    alert("Bitte Name und Rolle wählen. Das Wochen-Soll muss zwischen 0 und 168 Stunden liegen.");
    return;
  }
  const employees = previous ? data.staff.employees.map(p => p.id === person.id ? person : p) : [...data.staff.employees,person];
  if(!saveData({...data,staff:{...data.staff,employees}})) return;
  resetTimePerson();
  teamPerson.value = String(person.id);
  alert("Mitarbeiter gespeichert.");
}

function resetTimeEntry(){
  teamEditingEntry = null;
  teamEntryTitle.textContent = "Arbeitszeit erfassen";
  teamEntryForm.reset();
  teamDate.value = Zeit.today();
  teamCancelEntry.hidden = true;
}

function editTimeEntry(id){
  const entry = data.staff.entries.find(e => e.id === id);
  if(!entry || billedTimeIndex().has(id)) return;
  if(!data.orders.some(order => order.id === entry.orderId)){
    alert("Die verknüpfte Baustelle ist nicht mehr vorhanden.");
    return;
  }
  teamEditingEntry = id;
  teamEntryTitle.textContent = "Arbeitszeit korrigieren";
  teamPerson.value = String(entry.employeeId);
  teamOrder.value = String(entry.orderId);
  teamDate.value = entry.date;
  teamHours.value = Math.floor(entry.minutes/60);
  teamMinutes.value = entry.minutes%60;
  teamNote.value = entry.note;
  teamCancelEntry.hidden = false;
  teamEntryCard.scrollIntoView({block:"start"});
  teamHours.focus();
}

function saveTimeEntry(event){
  event.preventDefault();
  const previous = data.staff.entries.find(e => e.id === teamEditingEntry);
  if(teamEditingEntry !== null && (!previous || billedTimeIndex().has(teamEditingEntry))){
    alert("Dieser Zeiteintrag kann nicht mehr geändert werden.");
    return resetTimeEntry();
  }
  const employee = timePerson(Number(teamPerson.value));
  const order = data.orders.find(item => String(item.id) === teamOrder.value);
  const date = teamDate.value;
  const hours = readNumber(teamHours,0,0), minutes = readNumber(teamMinutes,0,0);
  const duration = hours*60+minutes;
  if(!employee || !order || !Zeit.validDate(date) || !Number.isInteger(hours) ||
     !Number.isInteger(minutes) || minutes > 59 || !Zeit.validMinutes(duration)){
    alert("Bitte Mitarbeiter, Baustelle, gültiges Datum und eine positive Nettozeit auswählen.");
    return;
  }
  if(Zeit.totalDay(data.staff.entries,employee.id,date,previous?.id) + duration > 1440){
    alert("Für diesen Mitarbeiter wären es mehr als 24 Stunden an einem Tag. Bitte Einträge prüfen.");
    return;
  }
  const entry = {id:previous?.id ?? nextRecordId(data.staff.entries),employeeId:employee.id,orderId:order.id,
    orderTitle:order.title.slice(0,300),date,minutes:duration,note:teamNote.value.trim()};
  const entries = previous ? data.staff.entries.map(old => old.id === entry.id ? entry : old) : [...data.staff.entries,entry];
  if(!saveData({...data,staff:{...data.staff,entries}})) return;
  resetTimeEntry();
  teamPerson.value = String(employee.id);
  teamOrder.value = String(order.id);
  teamDate.value = date;
  teamWeek.value = date;
  if(teamFilter.value && teamFilter.value !== String(employee.id)) teamFilter.value = String(employee.id);
  renderTeamWeek();
  alert("Arbeitszeit gespeichert.");
}

function removeTimeEntry(id){
  if(!data.staff.entries.some(e => e.id === id) || billedTimeIndex().has(id) ||
     !confirm("Diesen Zeiteintrag endgültig löschen?")) return;
  if(!saveData({...data,staff:{...data.staff,entries:data.staff.entries.filter(e => e.id !== id)}})) return;
  if(teamEditingEntry === id) resetTimeEntry();
}

function openTeamScreen(){
  openScreen("team","Team & Zeiten","Mitarbeiter und Baustellenstunden");
  scrollTo(0,0);
}

function openTeamForOrder(id){
  if(!data.orders.some(order => order.id === id)) return;
  openScreen("team","Team & Zeiten","Mitarbeiter und Baustellenstunden");
  resetTimeEntry();
  teamOrder.value = String(id);
  teamEntryCard.scrollIntoView({block:"start"});
}

function orderTimeEntries(orderId){
  return data.staff.entries.filter(entry => entry.orderId === orderId);
}

function orderTimeSummary(orderId){
  const list = orderTimeEntries(orderId);
  return list.length ? Zeit.format(list.reduce((sum,e) => sum+e.minutes,0)) : "Noch keine Zeiten";
}

function orderTimeHistory(orderId){
  const list = orderTimeEntries(orderId).sort((a,b) => b.date.localeCompare(a.date)||b.id-a.id).slice(0,5);
  if(!list.length) return "";
  return `<h2 class="section-title">Letzte Arbeitszeiten</h2>${list.map(entry => `
    <div class="item"><strong>${esc(timePerson(entry.employeeId)?.name)} · ${Zeit.format(entry.minutes)}</strong>
    <p>${timeDate(entry.date)}${entry.note ? " · "+esc(entry.note) : ""}</p></div>`).join("")}`;
}

function resetTeamInputs(){
  resetTimePerson();
  resetTimeEntry();
  teamWeek.value = Zeit.today();
  teamFilter.value = "";
  renderTeam();
}

function initTeam(){
  for(const role of Zeit.roles) teamRole.add(new Option(role,role));
  teamRole.value = "Monteur";
  teamWeek.value = teamDate.value = Zeit.today();
  teamPersonForm.addEventListener("submit",saveTimePerson);
  teamEntryForm.addEventListener("submit",saveTimeEntry);
  teamCancelPerson.addEventListener("click",resetTimePerson);
  teamCancelEntry.addEventListener("click",resetTimeEntry);
  teamWeek.addEventListener("change",renderTeamWeek);
  teamFilter.addEventListener("change",renderTeamWeek);
  teamExportWeek.addEventListener("click",exportTeamWeek);
}
