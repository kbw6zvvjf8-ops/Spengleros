const test = require("node:test");
const assert = require("node:assert/strict");
const Zeit = require("../zeit.js");
const max = {id:1,name:"Muster",role:"Monteur",target:2310};
const e = (id,minutes,date="2026-12-02") => ({
  id,employeeId:1,orderId:3,orderTitle:"Baustelle",date,minutes,note:""
});

test("Week spans use calendar days and cross month or year correctly", () => {
  assert.deepEqual(Zeit.week("2026-12-02"),{start:"2026-11-30",end:"2026-12-06"});
  assert.deepEqual(Zeit.week("2027-01-01"),{start:"2026-12-28",end:"2027-01-03"});
  assert.equal(Zeit.validDate("2026-02-29"),false);
  assert.equal(Zeit.validDate("2028-02-29"),true);
});

test("Exact minutes and target display", () => {
  assert.equal(Zeit.format(465),"7 Std. 45 Min.");
  assert.equal(Zeit.format(2310),"38 Std. 30 Min.");
  assert.equal(Zeit.format(-45),"−45 Min.");
  assert.equal(Zeit.totalDay([e(1,465),e(2,75),e(3,10,"2026-12-03")],1,"2026-12-02",2),465);
  assert.equal(Zeit.validTarget(null),true);
});

test("Backup rejects unknown employees, duplicate entries and impossible day totals", () => {
  assert.equal(Zeit.valid(Zeit.empty()),true);
  assert.equal(Zeit.valid({employees:[max],entries:[e(1,465),e(2,75)]}),true);
  assert.equal(Zeit.valid({employees:[max],entries:[e(1,900),e(2,541)]}),false);
  assert.equal(Zeit.valid({employees:[max],entries:[e(1,1),e(1,1)]}),false);
  assert.equal(Zeit.valid({employees:[],entries:[e(1,60)]}),false);
});
