"use strict";

const stockControls = id => document.getElementById(id);
let stockEditId = null;
let stockHistoryLimit = 25;

function stockStatus(item,balance){
  return Lager.status(balance,item.minimum);
}

function stockReorderCount(){
  const balances = Lager.balances(data.stock);
  return data.stock.items.filter(item => stockStatus(item,balances.get(item.id)) !== "Ausreichend").length;
}

function stockArticle(id){
  return data.stock.items.find(item => item.id === id);
}

function fillStockOptions(select,options,placeholder){
  const previous = select.value;
  select.replaceChildren(new Option(placeholder,""),...options.map(([id,label]) => new Option(label,String(id))));
  if(options.some(([id]) => String(id) === previous)) select.value = previous;
}

function renderStockArticles(balances){
  const query = Lager.codeKey(stockSearch.value);
  const items = data.stock.items.filter(item => {
    const balance = balances.get(item.id);
    return Lager.codeKey([item.name,item.code,item.unit].join(" ")).includes(query) &&
      (!stockLowOnly.checked || stockStatus(item,balance) !== "Ausreichend");
  }).sort((a,b) => a.name.localeCompare(b.name,"de"));
  stockItems.innerHTML = items.length ? items.map(item => {
    const balance = balances.get(item.id);
    const status = stockStatus(item,balance);
    return `
      <div class="item stock-item">
        <div class="stock-item-heading">
          <strong>${esc(item.name)}</strong>
          <span class="badge ${status === "Ausreichend" ? "ok" : "warn"}">${status}</span>
        </div>
        <p><strong>${Lager.format(balance)} ${esc(item.unit)}</strong> auf Lager · Minimum ${Lager.format(item.minimum)} ${esc(item.unit)}</p>
        ${item.code ? `<p class="note">Art.-Nr. ${esc(item.code)}</p>` : ""}
        <div class="btnrow">
          <button type="button" class="btn secondary" onclick="selectStockItem(${item.id})">Buchen</button>
          <button type="button" class="btn ghost" onclick="editStockArticle(${item.id})">Bearbeiten</button>
        </div>
      </div>`;
  }).join("") : '<p class="note">Keine passenden Lagerartikel.</p>';
}

function renderStockHistory(){
  const filter = Number(stockHistoryFilter.value);
  const entries = data.stock.movements.filter(m => !filter || m.itemId === filter).slice().reverse();
  stockHistory.innerHTML = entries.length ? entries.slice(0,stockHistoryLimit).map(m => {
    const item = stockArticle(m.itemId);
    return `<div class="item">
      <strong>${m.direction === "in" ? "Eingang +" : "Ausgang −"}${Lager.format(m.amount)} ${esc(item.unit)} · ${esc(item.name)}</strong>
      <p>${new Date(m.date).toLocaleString("de-DE",{dateStyle:"short",timeStyle:"short"})}${m.orderTitle ? " · " + esc(m.orderTitle) : ""}</p>
      ${m.note ? `<p class="note">${esc(m.note)}</p>` : ""}
    </div>`;
  }).join("") : '<p class="note">Noch keine Buchungen für diese Auswahl.</p>';
  stockMore.hidden = entries.length <= stockHistoryLimit;
}

function renderStockAvailable(balances = Lager.balances(data.stock)){
  const item = stockArticle(Number(stockMovementItem.value));
  stockAvailable.textContent = item
    ? `Verfügbar: ${Lager.format(balances.get(item.id))} ${item.unit}`
    : "Wähle einen Lagerartikel.";
  stockBook.disabled = !item;
}

function renderStock(){
  const stock = data.stock;
  const balances = Lager.balances(stock);
  stockSummary.textContent =
    `Lagerartikel: ${stock.items.length} · Nachbestellbedarf: ${stockReorderCount()}`;
  renderStockArticles(balances);
  const options = stock.items.slice().sort((a,b) => a.name.localeCompare(b.name,"de"))
    .map(item => [item.id,`${item.name} (${item.unit})`]);
  fillStockOptions(stockMovementItem,options,"Bitte wählen");
  fillStockOptions(stockHistoryFilter,options,"Alle Artikel");
  fillStockOptions(stockOrder,data.orders.slice().reverse().map(order => [order.id,order.title]),"Keine Zuordnung");
  renderStockAvailable(balances);
  renderStockHistory();
}

function resetStockArticle(){
  stockEditId = null;
  stockArticleForm.reset();
  stockArticleTitle.textContent = "Artikel anlegen";
  stockUnit.disabled = false;
  stockOpeningField.hidden = false;
  stockCancelEdit.hidden = true;
}

function editStockArticle(id){
  const item = stockArticle(id);
  if(!item) return;
  stockEditId = id;
  stockArticleTitle.textContent = "Artikel bearbeiten";
  stockName.value = item.name;
  stockCode.value = item.code;
  stockUnit.value = item.unit;
  stockUnit.disabled = data.stock.movements.some(m => m.itemId === id);
  stockMinimum.value = Lager.inputValue(item.minimum);
  stockOpeningField.hidden = true;
  stockCancelEdit.hidden = false;
  stockControls("stockArticleCard").scrollIntoView({block:"start"});
  stockName.focus();
}

function stockQuantity(field,blankValue = NaN){
  return field.value.trim() ? Lager.parse(field.value) : blankValue;
}

function saveStockArticle(event){
  event.preventDefault();
  const previous = stockArticle(stockEditId);
  if(stockEditId !== null && !previous){
    alert("Der Artikel ist nicht mehr vorhanden.");
    resetStockArticle();
    return;
  }
  const item = {
    id:previous?.id ?? nextRecordId(data.stock.items),
    name:stockName.value.trim(),
    code:stockCode.value.trim(),
    unit:stockUnit.disabled ? previous.unit : stockUnit.value.trim(),
    minimum:stockQuantity(stockMinimum,0)
  };
  const opening = previous ? 0 : stockQuantity(stockOpening,0);
  if(!item.name || !item.unit || !Number.isFinite(item.minimum) || !Number.isFinite(opening)){
    alert("Bitte Name, Einheit und Mengen mit bis zu drei Nachkommastellen eingeben.");
    return;
  }
  if(data.stock.items.some(other => other.id !== item.id &&
     (Lager.articleKey(other) === Lager.articleKey(item) ||
       (item.code && Lager.codeKey(other.code) === Lager.codeKey(item.code))))){
    alert("Diese Artikelnummer oder Kombination aus Name und Einheit gibt es bereits.");
    return;
  }
  const items = previous ? data.stock.items.map(old => old.id === item.id ? item : old) : [...data.stock.items,item];
  const movements = opening ? [...data.stock.movements,stockMovement(item.id,"in",opening,null,"Anfangsbestand")] : data.stock.movements;
  if(!saveData({...data,stock:{items,movements}})) return;
  resetStockArticle();
  selectStockItem(item.id);
  alert(previous ? "Artikel aktualisiert." : "Lagerartikel gespeichert.");
}

function stockMovement(itemId,direction,amount,order,note){
  return {id:nextRecordId(data.stock.movements),itemId,direction,amount,
    orderId:order?.id ?? null,orderTitle:(order?.title ?? "").slice(0,300),note,date:new Date().toISOString()};
}

function selectStockItem(id){
  if(!stockArticle(id)) return;
  stockMovementItem.value = String(id);
  renderStockAvailable();
  stockControls("stockBookingCard").scrollIntoView({block:"start"});
}

function openStockForOrder(id){
  const order = data.orders.find(entry => entry.id === id);
  if(!order) return;
  openScreen("stock","Lager","Bestand und Bewegungen");
  stockOrder.value = String(id);
  stockDirection.value = "out";
  stockControls("stockBookingCard").scrollIntoView({block:"start"});
}

function saveStockMovement(event){
  event.preventDefault();
  const item = stockArticle(Number(stockMovementItem.value));
  const order = data.orders.find(entry => String(entry.id) === stockOrder.value);
  const amount = stockQuantity(stockAmount);
  const direction = stockDirection.value;
  if(!item || !(amount > 0) || (stockOrder.value && !order)){
    alert("Bitte einen Artikel und eine positive Menge mit bis zu drei Nachkommastellen wählen.");
    return;
  }
  const balance = Lager.balances(data.stock).get(item.id);
  const next = Lager.apply(balance,direction,amount);
  if(!Number.isFinite(next)){
    alert(direction === "out" ? `Nicht genug auf Lager: ${Lager.format(balance)} ${item.unit} verfügbar.` : "Der zulässige Höchstbestand wird überschritten.");
    return;
  }
  const movement = stockMovement(item.id,direction,amount,order,stockNote.value.trim());
  const candidate = {...data,stock:{...data.stock,movements:[...data.stock.movements,movement]}};
  if(!saveData(candidate)) return;
  stockAmount.value = "";
  stockNote.value = "";
  alert(`Gebucht. Neuer Bestand: ${Lager.format(next)} ${item.unit}.`);
}

function orderStockSummary(id){
  const movements = data.stock.movements.filter(entry => entry.orderId === id);
  if(!movements.length) return "Noch keine Buchungen";
  return `${movements.length} ${movements.length === 1 ? "Buchung" : "Buchungen"}`;
}

function orderStockHistory(id){
  const list = data.stock.movements.filter(entry => entry.orderId === id).slice(-5).reverse();
  if(!list.length) return "";
  return `<h2 class="section-title">Letzte Lagerbuchungen</h2>${list.map(entry => {
    const item = stockArticle(entry.itemId);
    return `<div class="item">
      <strong>${entry.direction === "in" ? "+" : "−"}${Lager.format(entry.amount)} ${esc(item.unit)} · ${esc(item.name)}</strong>
      <p>${new Date(entry.date).toLocaleDateString("de-DE")}${entry.note ? " · " + esc(entry.note) : ""}</p>
    </div>`;
  }).join("")}`;
}

function initStock(){
  stockArticleForm.addEventListener("submit",saveStockArticle);
  stockMovementForm.addEventListener("submit",saveStockMovement);
  stockCancelEdit.addEventListener("click",resetStockArticle);
  stockSearch.addEventListener("input",() => renderStockArticles(Lager.balances(data.stock)));
  stockLowOnly.addEventListener("change",() => renderStockArticles(Lager.balances(data.stock)));
  stockMovementItem.addEventListener("change",() => renderStockAvailable());
  stockHistoryFilter.addEventListener("change",() => {stockHistoryLimit = 25;renderStockHistory();});
  stockMore.addEventListener("click",() => {stockHistoryLimit += 25;renderStockHistory();});
}

function openWarehouse(){
  openScreen("stock","Lager","Bestand und Bewegungen");
  stockOrder.value = "";
  scrollTo(0,0);
}

function resetStockInputs(){
  resetStockArticle();
  stockMovementForm.reset();
  stockSearch.value = "";
  stockLowOnly.checked = false;
  stockHistoryFilter.value = "";
  stockHistoryLimit = 25;
  renderStock();
}
