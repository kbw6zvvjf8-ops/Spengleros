"use strict";

const Zeit = (() => {
  const roles = Object.freeze(["Obermonteur","Monteur","Helfer","Azubi","Sonstige"]);
  const empty = () => ({employees:[],entries:[]});
  const validId = n => Number.isSafeInteger(n) && n > 0;
  const validMinutes = n => Number.isInteger(n) && n > 0 && n <= 1440;
  const validTarget = n => n === null || (Number.isInteger(n) && n >= 0 && n <= 10080);
  const rec = x => Boolean(x && typeof x === "object" && !Array.isArray(x));

  function validDate(s){
    if(typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s) || s < "2000-01-01" || s > "2099-12-31") return false;
    const d = new Date(s+"T00:00:00Z");
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === s;
  }

  function today(now = new Date()){
    return [now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
  }

  function week(day){
    if(!validDate(day)) return null;
    const monday = new Date(day+"T00:00:00Z");
    monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
    const sunday = new Date(monday);
    sunday.setUTCDate(sunday.getUTCDate()+6);
    return {start:monday.toISOString().slice(0,10),end:sunday.toISOString().slice(0,10)};
  }

  function totalDay(entries,employeeId,date,except = null){
    return entries.reduce((sum,e) => sum + (e.id !== except && e.employeeId === employeeId && e.date === date ? e.minutes : 0),0);
  }

  function format(minutes){
    const value = Math.abs(minutes);
    const hours = Math.floor(value/60);
    const rest = value%60;
    const sign = minutes < 0 ? "−" : "";
    return hours ? sign+hours+" Std."+ (rest ? " "+rest+" Min." : "") : sign+rest+" Min.";
  }

  function valid(staff){
    if(!rec(staff) || !Array.isArray(staff.employees) || !Array.isArray(staff.entries)) return false;
    const people = new Set(), ids = new Set(), totals = new Map();
    for(const p of staff.employees){
      if(!rec(p) || !validId(p.id) || people.has(p.id) || typeof p.name !== "string" ||
         !p.name.trim() || p.name.length > 80 || !roles.includes(p.role) || !validTarget(p.target)) return false;
      people.add(p.id);
    }
    for(const e of staff.entries){
      if(!rec(e) || !validId(e.id) || ids.has(e.id) || !people.has(e.employeeId) ||
         !validId(e.orderId) || typeof e.orderTitle !== "string" || e.orderTitle.length > 300 ||
         !validDate(e.date) || !validMinutes(e.minutes) || typeof e.note !== "string" || e.note.length > 180) return false;
      const key = e.employeeId+"|"+e.date;
      const total = (totals.get(key) ?? 0)+e.minutes;
      if(total > 1440) return false;
      totals.set(key,total);
      ids.add(e.id);
    }
    return true;
  }

  return {roles,empty,validDate,validMinutes,validTarget,today,week,totalDay,format,valid};
})();

if(typeof module === "object" && module.exports) module.exports = Zeit;
