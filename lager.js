"use strict";

const Lager = (() => {
  const scale = 1000;
  // Practical upper bound, using integer thousandths for exact stock arithmetic.
  const limit = 999999999999;
  const empty = () => ({items:[],movements:[]});
  const validId = n => Number.isSafeInteger(n) && n > 0;
  const text = (value,max) => typeof value === "string" && value.length <= max;
  const record = value => Boolean(value && typeof value === "object" && !Array.isArray(value));
  const quantity = value => Number.isSafeInteger(value) && value >= 0 && value <= limit;
  const codeKey = value => value.trim().toLocaleLowerCase("de");
  const articleKey = item => JSON.stringify([codeKey(item.name),codeKey(item.unit)]);

  function parse(value){
    const raw = String(value).trim();
    if(!/^(?:\d+(?:[.,]\d{1,3})?|[.,]\d{1,3})$/.test(raw)) return NaN;
    const [whole,fraction=""] = raw.replace(",",".").split(".");
    const result = Number(whole) * scale + Number(fraction.padEnd(3,"0"));
    return quantity(result) ? result : NaN;
  }

  const formatter = new Intl.NumberFormat("de-DE",{maximumFractionDigits:3});
  const format = value => formatter.format(value / scale);
  const inputValue = value => String(value / scale).replace(".",",");
  const openBalances = items => new Map(items.map(item => [item.id,0]));

  function apply(balance,direction,amount){
    if(!quantity(balance) || !quantity(amount) || amount === 0 || !["in","out"].includes(direction)) return NaN;
    const next = balance + (direction === "in" ? amount : -amount);
    return quantity(next) ? next : NaN;
  }

  function balances(stock){
    const totals = openBalances(stock.items);
    for(const entry of stock.movements){
      const next = apply(totals.get(entry.itemId),entry.direction,entry.amount);
      if(!Number.isFinite(next)) return null;
      totals.set(entry.itemId,next);
    }
    return totals;
  }

  function status(balance,minimum){
    if(balance === 0) return "Ausverkauft";
    if(balance <= minimum) return "Nachbestellen";
    return "Ausreichend";
  }

  function valid(stock){
    if(!record(stock) || !Array.isArray(stock.items) || !Array.isArray(stock.movements)) return false;
    const articles = new Set(), keys = new Set(), codes = new Set();
    for(const item of stock.items){
      if(!record(item) || !validId(item.id) || articles.has(item.id) ||
         !text(item.name,100) || !item.name.trim() || !text(item.unit,20) || !item.unit.trim() ||
         !text(item.code,40) || !quantity(item.minimum) || keys.has(articleKey(item))) return false;
      const code = codeKey(item.code);
      if(code && codes.has(code)) return false;
      if(code) codes.add(code);
      keys.add(articleKey(item));
      articles.add(item.id);
    }
    const ids = new Set();
    for(const m of stock.movements){
      if(!record(m) || !validId(m.id) || ids.has(m.id) || !articles.has(m.itemId) ||
         !text(m.note,180) || !text(m.date,40) || !Number.isFinite(Date.parse(m.date)) ||
         (m.orderId !== null && !validId(m.orderId)) || !text(m.orderTitle,300)) return false;
      ids.add(m.id);
    }
    return balances(stock) !== null;
  }

  return {empty,parse,format,inputValue,apply,balances,status,valid,codeKey,articleKey};
})();

if(typeof module === "object" && module.exports) module.exports = Lager;
