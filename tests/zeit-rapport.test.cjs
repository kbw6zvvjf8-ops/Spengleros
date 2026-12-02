const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../zeit-rapport.js");
const t = (id,orderId,minutes) => ({id,orderId,minutes});
const a = t(1,7,90), b = t(2,7,60), c = t(3,8,90);
const invoice = {id:21,number:1001,reportId:10,orderId:7,timeMinutes:90,timeRate:72};
const report = {id:10,orderId:7,status:"billed",timeIds:[1],timeMinutes:90};

test("Select only unbilled time entries for the selected site", () => {
  const used = R.billedByTime([report],[invoice]);
  assert.equal(used.get(1),invoice);
  assert.deepEqual(R.available([a,b,c],7,used),[b]);
  assert.deepEqual(R.selection([1,2,2,3],[a,b,c],7,used),{rows:[b],minutes:60,missing:3});
});

test("Backup protects billed snapshot and allows stale drafts to be reviewed", () => {
  assert.equal(R.validLinks([report],[invoice],[a,b]),true);
  assert.equal(R.validLinks([report],[invoice,{...invoice,id:22}],[a,b]),false);
  assert.equal(R.validLinks([report,{...report,id:11}],[invoice,{...invoice,id:22,reportId:11}],[a,b]),false);
  assert.equal(R.validLinks([report],[invoice],[{...a,minutes:89}]),false);
  assert.equal(R.validLinks([report],[invoice],[{...a,orderId:8}]),false);
  assert.equal(R.validLinks([report,{id:11,orderId:7,status:"draft",timeIds:[4],timeMinutes:42}],[invoice],[a,b]),true);
});

test("CSV has UTF-8 BOM, semicolon separation and neutralized user text", () => {
  const csv = R.csv([["2026-12-02","=1+1",'Baustelle "A"',90,"Offen",null,"Notiz; Inhalt"]]);
  assert.equal(csv.charCodeAt(0),0xFEFF);
  assert.ok(csv.includes('"\'=1+1";"Baustelle ""A""";"90";"Offen";"";"Notiz; Inhalt"'));
});
