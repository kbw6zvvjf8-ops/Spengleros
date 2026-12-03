"use strict";

let draftTimeIds = new Set();

function billedTimeIndex(){
  return ZeitRapport.billedByTime(data.reports,data.invoices);
}

function chosenReportTimes(orderId){
  return ZeitRapport.selection([...draftTimeIds],data.staff.entries,orderId,billedTimeIndex());
}

function renderReportTimes(){
  const orderId = Number(reportOrder.value);
  const known = billedTimeIndex();
  const candidates = ZeitRapport.available(data.staff.entries,orderId,known)
    .slice().sort((a,b) => a.date.localeCompare(b.date)||a.id-b.id);
  const chosen = ZeitRapport.selection([...draftTimeIds],data.staff.entries,orderId,known);
  reportTimeRows.innerHTML = candidates.length ? candidates.map(entry => `
    <label class="check time-choose">
      <input type="checkbox" data-time-id="${entry.id}" ${draftTimeIds.has(entry.id) ? "checked" : ""}>
      <span><strong>${timeDate(entry.date)} · ${Zeit.format(entry.minutes)}</strong>
      <small>${esc(timePerson(entry.employeeId)?.name)}${entry.note ? " · "+esc(entry.note) : ""}</small></span>
    </label>`).join("") : `<p class="note">${orderId ? "Keine offenen Zeiteinträge für diese Baustelle." : "Wähle zuerst eine Baustelle."}</p>`;
  reportTimeTotal.textContent = chosen.missing
    ? `${chosen.missing} ausgewählte Einträge sind nicht mehr verfügbar. Auswahl leeren und neu wählen.`
    : chosen.rows.length ? `${chosen.rows.length} ausgewählt · ${Zeit.format(chosen.minutes)}. Die manuelle Zeitangabe wird dafür nicht verwendet.`
      : "Ohne Auswahl gilt die manuelle Zeitangabe.";
  reportTimeAll.disabled = !candidates.length;
  reportTimeClear.disabled = !draftTimeIds.size;
  workers.disabled = hours.disabled = Boolean(draftTimeIds.size);
}

function initReportTimes(){
  reportOrder.addEventListener("change",() => {
    draftTimeIds.clear();
    renderReportTimes();
  });
  reportTimeRows.addEventListener("change",event => {
    const input = event.target;
    if(!input.matches("input[data-time-id]")) return;
    const id = Number(input.dataset.timeId);
    if(input.checked) draftTimeIds.add(id);
    else draftTimeIds.delete(id);
    paintReportStatus();
    renderReportTimes();
    reportTimeRows.querySelector(`input[data-time-id="${id}"]`)?.focus({preventScroll:true});
  });
  reportTimeAll.addEventListener("click",() => {
    draftTimeIds = new Set(ZeitRapport.available(data.staff.entries,Number(reportOrder.value),billedTimeIndex()).map(row=>row.id));
    paintReportStatus();
    renderReportTimes();
  });
  reportTimeClear.addEventListener("click",() => {
    draftTimeIds.clear();
    paintReportStatus();
    renderReportTimes();
  });
}
