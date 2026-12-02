const test = require("node:test");
const assert = require("node:assert/strict");
const Lager = require("../lager.js");

const artikel = {id:1,name:"Zinkrinne 333",unit:"m",code:"ZR-333",minimum:5000};
const bewegung = (id,direction,amount) => ({
  id,itemId:1,direction,amount,date:"2026-12-02T18:00:00.000Z",
  orderId:2,orderTitle:"Baustelle A",note:""
});

test("Mengen: Komma und Punkt exakt als Tausendstel", () => {
  for(const [input,amount] of [["12,500",12500],["1.025",1025],[",1",100],["0",0]]){
    assert.equal(Lager.parse(input),amount);
  }
  for(const input of ["","-2","12,0001","2 m","1.000,00","1e3"]){
    assert.equal(Number.isNaN(Lager.parse(input)),true);
  }
  assert.equal(Lager.apply(Lager.parse("0,3"),"out",Lager.parse("0,1")),Lager.parse("0,2"));
  assert.equal(Lager.format(7250),"7,25");
});

test("Bestandsgrenzen und Warngrenze", () => {
  assert.equal(Lager.apply(12500,"out",7500),5000);
  assert.equal(Lager.status(5000,5000),"Nachbestellen");
  assert.equal(Lager.status(7250,5000),"Ausreichend");
  assert.equal(Lager.status(0,0),"Ausverkauft");
  assert.equal(Number.isNaN(Lager.apply(5000,"out",5001)),true);
  assert.equal(Number.isNaN(Lager.apply(5000,"in",0)),true);
});

test("gültiger Verlauf: Lieferung, Verbrauch und Rückgabe", () => {
  const stock = {items:[artikel],movements:[bewegung(3,"in",12500),bewegung(4,"out",7500),bewegung(5,"in",2250)]};
  assert.equal(Lager.valid(stock),true);
  assert.equal(Lager.balances(stock).get(1),7250);
  assert.equal(Lager.valid(Lager.empty()),true);
});

test("Import weist Duplikate, verwaiste Buchungen oder negativen Zwischenbestand ab", () => {
  assert.equal(Lager.valid({items:[artikel,{...artikel,id:2,code:"zweite"}],movements:[]}),false);
  assert.equal(Lager.valid({items:[artikel,{...artikel,id:2,name:"Blech",code:"zr-333"}],movements:[]}),false);
  assert.equal(Lager.valid({items:[artikel],movements:[{...bewegung(3,"in",10),itemId:99}]}),false);
  assert.equal(Lager.valid({items:[artikel],movements:[bewegung(3,"out",100),bewegung(4,"in",1000)]}),false);
});
