const test = require("node:test");
const assert = require("node:assert/strict");
const A = require("../aufmass.js");
const line = (kind,shape,size,label="") => ({kind,shape,size,label});
const rect = (kind,a,b) => line(kind,"rectangle",{a,b});

test("Gaube: Trapez, Dreieck, Fensterausschnitt und Verschnitt", () => {
  const sheet = [
    line("add","trapezoid",{a:3.5,b:1.5,h:1.5}),
    line("add","triangle",{a:2,h:1.5}),
    rect("deduct",1.25,0.6)
  ];
  const result = A.calculate(sheet,10);
  assert.deepEqual({gross:result.gross,deductions:result.deductions,net:result.net},{gross:5.25,deductions:.75,net:4.5});
  assert.ok(Math.abs(result.material-4.95)<1e-12);
  assert.equal(A.isStored({version:2,lines:sheet,waste:10}),true);
});

test("deutsche und Punkt-Eingabe, aber keine negativen oder gemischten Formate", () => {
  for(const [text,number] of [[" 2,50 ",2.5],["2.50",2.5],[",5",.5],["0",0]]){
    assert.equal(A.parseDecimal(text),number);
  }
  for(const text of ["","-2","1.234,5","1e3","Infinity","2 m"]){
    assert.ok(Number.isNaN(A.parseDecimal(text)));
  }
});

test("unvollständige Positionen, Abzüge und falscher Verschnitt werden abgefangen", () => {
  assert.deepEqual(A.calculate([rect("add",0,2)],0),{error:"dimensions",index:0});
  assert.deepEqual(A.calculate([line("add","constructor",{a:2})],0),{error:"dimensions",index:0});
  assert.deepEqual(A.calculate([rect("deduct",2,2)],0),{error:"missing"});
  assert.deepEqual(A.calculate([rect("add",2,2),rect("deduct",3,2)],0),{error:"deductions"});
  assert.deepEqual(A.calculate([rect("add",2,2)],101),{error:"waste"});
  assert.deepEqual(A.calculate([rect("add",2,2),rect("deduct",2,2)],0),{
    gross:4,deductions:4,net:0,material:0
  });
  assert.equal(A.isStored({version:2,lines:[rect("add",1,1)],waste:-1}),false);
});

test("altes Aufmaß wird ohne Änderung am Original geöffnet", () => {
  const old = {length:2.5,width:4,deduct:1.25,area:8.75,notes:"Alt"};
  const sheet = A.forEditor(old);
  assert.equal(A.isStored(old),true);
  assert.equal(sheet.notes,"Alt");
  assert.equal(sheet.lines[1].shape,"direct");
  assert.equal(A.calculate(sheet.lines,sheet.waste).net,8.75);
  assert.equal(old.version,undefined);
});
