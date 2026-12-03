"use strict";

const Aufmass = (() => {
  const shapes = Object.freeze({
    rectangle:{name:"Rechteck", dimensions:[["a","Länge"],["b","Breite / Höhe"]]},
    triangle:{name:"Dreieck", dimensions:[["a","Grundseite"],["h","Senkrechte Höhe"]]},
    trapezoid:{name:"Trapez", dimensions:[["a","Parallele Seite 1"],["b","Parallele Seite 2"],["h","Senkrechter Abstand"]]},
    direct:{name:"Bekannte Fläche", dimensions:[["a","Fläche"]]}
  });
  const isObject = x => x !== null && typeof x === "object" && !Array.isArray(x);
  const own = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);

  function parseDecimal(value){
    const text = String(value).trim();
    if(!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) return NaN;
    const number = Number(text.replace(",","."));
    return Number.isFinite(number) ? number : NaN;
  }

  function lineArea(line){
    if(!isObject(line) || !own(shapes,line.shape) || !isObject(line.size)) return NaN;
    const values = shapes[line.shape].dimensions.map(([key]) => line.size[key]);
    if(!values.every(n => Number.isFinite(n) && n > 0)) return NaN;
    const {a,b,h} = line.size;
    let result;
    switch(line.shape){
      case "rectangle": result = a * b; break;
      case "triangle": result = a * (h / 2); break;
      case "trapezoid": result = (a / 2 + b / 2) * h; break;
      case "direct": result = a; break;
    }
    return Number.isFinite(result) && result > 0 ? result : NaN;
  }

  function calculate(lines,waste){
    let gross = 0;
    let deductions = 0;
    let areas = 0;
    for(const [index,line] of lines.entries()){
      const area = lineArea(line);
      if(!Number.isFinite(area) || !["add","deduct"].includes(line.kind)){
        return {error:"dimensions",index};
      }
      if(line.kind === "add"){gross += area; areas++;}
      else deductions += area;
    }
    if(!areas) return {error:"missing"};
    if(!Number.isFinite(gross) || !Number.isFinite(deductions)) return {error:"overflow"};
    const roundingNoise = 8 * Number.EPSILON * Math.max(gross,deductions);
    if(deductions - gross > roundingNoise) return {error:"deductions"};
    if(!Number.isFinite(waste) || waste < 0 || waste > 100) return {error:"waste"};
    const net = Math.max(0,gross - deductions);
    const material = net * (1 + waste / 100);
    if(!Number.isFinite(material)) return {error:"overflow"};
    return {gross,deductions,net,material};
  }

  function isStored(value){
    if(!isObject(value) || (value.notes != null && typeof value.notes !== "string")) return false;
    if(value.version === undefined){
      return ["length","width","deduct","area"].every(key => Number.isFinite(value[key]));
    }
    if(value.version !== 2 || !Array.isArray(value.lines) ||
       value.lines.some(x => !isObject(x) || typeof x.label !== "string")) return false;
    return !calculate(value.lines,value.waste).error;
  }

  function forEditor(value){
    if(!value) return {lines:[blank("add")],waste:0,notes:""};
    if(value.version === 2) return value;
    const lines = [{...blank("add"),size:{a:value.length,b:value.width}}];
    if(value.deduct !== 0){
      lines.push({kind:"deduct",shape:"direct",label:"Bisheriger Gesamtabzug",size:{a:value.deduct}});
    }
    return {lines,waste:0,notes:value.notes ?? ""};
  }

  function blank(kind){
    return {kind,shape:"rectangle",label:"",size:{}};
  }

  return {shapes,parseDecimal,lineArea,calculate,isStored,forEditor,blank};
})();

if(typeof module === "object" && module.exports) module.exports = Aufmass;
