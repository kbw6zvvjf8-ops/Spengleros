"use strict";

const ZeitRapport = (() => {
  function billedByTime(reports,invoices){
    const byReport = new Map(invoices.map(invoice => [invoice.reportId,invoice]));
    const out = new Map();
    for(const row of reports){
      const invoice = byReport.get(row.id);
      if(!invoice) continue;
      for(const id of row.timeIds ?? []) out.set(id,invoice);
    }
    return out;
  }

  function available(entries,orderId,used){
    return entries.filter(entry => entry.orderId === orderId && !used.has(entry.id));
  }

  function selection(ids,entries,orderId,used){
    const byId = new Map(available(entries,orderId,used).map(entry => [entry.id,entry]));
    const rows = [...new Set(ids)].map(id => byId.get(id)).filter(Boolean);
    return {rows,minutes:rows.reduce((n,row) => n+row.minutes,0),missing:ids.length-rows.length};
  }

  function validLinks(reports,invoices,entries){
    const byTime = new Map(entries.map(row => [row.id,row]));
    const invoicesByReport = new Map();
    for(const invoice of invoices){
      const rows = invoicesByReport.get(invoice.reportId) ?? [];
      rows.push(invoice);
      invoicesByReport.set(invoice.reportId,rows);
    }
    const billed = new Set();
    for(const report of reports){
      const ids = report.timeIds;
      if(ids === undefined) continue;
      if(!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
         ids.some(id => !Number.isSafeInteger(id) || id <= 0) ||
         !Number.isSafeInteger(report.timeMinutes) || report.timeMinutes <= 0) return false;
      const invoiced = invoicesByReport.get(report.id) ?? [];
      const invoice = invoiced[0];
      if(!invoice && report.status === "draft") continue; // Drafts can refer to a time entry since moved or corrected.
      if(invoiced.length !== 1 || report.status !== "billed" || invoice.orderId !== report.orderId ||
         invoice.timeMinutes !== report.timeMinutes || !Number.isFinite(invoice.timeRate) || invoice.timeRate <= 0) return false;
      let total = 0;
      for(const id of ids){
        const row = byTime.get(id);
        if(!row || row.orderId !== report.orderId || billed.has(id)) return false;
        billed.add(id);
        total += row.minutes;
      }
      if(total !== report.timeMinutes) return false;
    }
    return true;
  }

  function csv(rows){
    function field(value){
      let safe = String(value ?? "");
      if(typeof value !== "number" && (/^[\s]*[=+@-]/.test(safe) || /^[\t\r\n]/.test(safe))){
        safe = "'" + safe;
      }
      return '"' + safe.replace(/"/g,'""') + '"';
    }
    const header = ["Datum","Mitarbeiter","Baustelle","Minuten","Status","Rechnungsnummer","Notiz"];
    return "\uFEFF" + [header,...rows].map(row => row.map(field).join(";")).join("\r\n") + "\r\n";
  }

  return {billedByTime,available,selection,validLinks,csv};
})();

if(typeof module === "object" && module.exports) module.exports = ZeitRapport;
