/* Roster PDF reader (monthly calendar grid, times in UTC). Runs on the phone with pdf.js; nothing is uploaded. */
(function(root){
const TZ={DXB:4,AUH:4,SHJ:4,MCT:4,RKT:4,DWC:4,DOH:3,BAH:3,KWI:3,DMM:3,RUH:3,JED:3,MED:3,SIN:8,KUL:8,BKK:7,DMK:7,DAC:6,KTM:5.75,CMB:5.5};
const MON={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11,January:0,February:1,March:2,April:3,June:5,July:6,August:7,September:8,October:9,November:10,December:11};
const WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const D=86400000;
function parse(items,base){base=base||'BOM';const off=s=>TZ[s]??5.5,home=off(base);
 const it=items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str.trim(),x:i.x,y:i.y,w:i.w||0}));
 let year,month;for(const i of it){const m=i.s.match(/^([A-Z][a-z]+)\s+(\d{4})$/);if(m&&MON[m[1]]!=null){month=MON[m[1]];year=+m[2];break}}
 if(year==null)throw new Error('No month heading found');
 const heads=WD.map(w=>it.find(i=>i.s===w||i.s.startsWith(w+' ')));if(heads.some(h=>!h)){/* headers on one line */}
 // date numbers: small integers or "29 Nov." style; rows are the y values where 7 such items sit
 const nums=it.filter(i=>/^(\d{1,2})(\s+[A-Z][a-z]{2}\.?)?$/.test(i.s)||/^[A-Z][a-z]{2}\.\s*\d{1,2}$/.test(i.s));
 const byY={};nums.forEach(n=>{const k=Math.round(n.y);(byY[k]=byY[k]||[]).push(n)});
 const rowsY=Object.keys(byY).map(Number).filter(k=>byY[k].length>=5).sort((a,b)=>b-a);// pdf y: top rows have larger y
 if(!rowsY.length)throw new Error('No calendar grid found');
 const cols=byY[rowsY[0]].slice().sort((a,b)=>a.x-b.x).map(n=>n.x);// left edge of each column
 const colOf=x=>{let c=0;for(let k=0;k<cols.length;k++)if(x>=cols[k]-6)c=k;return c};
 // first day of month: the item "1" in the first row whose number is 1, else derive
 let start=null;rowsY.forEach((ry,r)=>byY[ry].forEach(n=>{const d=+(n.s.match(/\d+/)[0]);if(d===1&&start==null&&!/[A-Z]/.test(n.s)){start={r,c:colOf(n.x)}}}));
 if(!start)throw new Error('Could not find the 1st of the month');
 const dateOf=(r,c)=>Date.UTC(year,month,1)+((r-start.r)*7+(c-start.c))*D;
 // group content items into cells
 const cells={};it.forEach(i=>{if(nums.includes(i))return;let r=-1;for(let k=0;k<rowsY.length;k++)if(i.y<rowsY[k]-2)r=k;if(r<0)return;const c=colOf(i.x);(cells[r+','+c]=cells[r+','+c]||[]).push(i)});
 const keys=Object.keys(cells).sort((a,b)=>{const[ra,ca]=a.split(',').map(Number),[rb,cb]=b.split(',').map(Number);return ra-rb||ca-cb});
 const duties=[];let cur=null;
 for(const k of keys){const [r,c]=k.split(',').map(Number),day=dateOf(r,c);
  const its=cells[k].sort((a,b)=>b.y-a.y||a.x-b.x),lines=[];its.forEach(i=>{const l=lines[lines.length-1];if(l&&Math.abs(l.y-i.y)<3)l.s+=' '+i.s;else lines.push({y:i.y,s:i.s})});
  for(const {s} of lines){const t=s.replace(/\s+/g,' ');
   let m=t.match(/Report\s*(\d{2}):(\d{2})/);if(m){cur={rep:day+(+m[1]*60+ +m[2])*60000,legs:[],kind:''};continue}
   m=t.match(/^(IX\s?\d+|DH|X?SBY)\s*([A-Z]{3})\s*(\d{2}:\d{2})?\s*~\s*(\d{2}:\d{2})?\s*([A-Z]{3})/);
   if(m&&cur){if(m[3]||!cur.legs.length||cur.legs[cur.legs.length-1].f!==m[1].replace(/\s/g,''))cur.legs.push({f:m[1].replace(/\s/g,''),a:m[2],b:m[5]});if(/SBY/.test(m[1]))cur.kind='SBY';continue}
   m=t.match(/Release\s*(\d{2}):(\d{2})\s*([A-Z]{3})?/);
   if(m&&cur){cur.rel=day+(+m[1]*60+ +m[2])*60000;if(cur.rel<=cur.rep)cur.rel+=D;cur.end=m[3]||(cur.legs.length?cur.legs[cur.legs.length-1].b:base);duties.push(cur);cur=null}}}
 duties.sort((a,b)=>a.rep-b.rep);
 return duties.map((d,i)=>{const nx=duties[i+1],away=d.end!==base;
  const route=d.kind==='SBY'?'Standby '+(d.legs[0]?d.legs[0].a:base):[d.legs[0]?d.legs[0].a:'',...d.legs.map(l=>(l.f==='DH'?'(DH) ':'')+l.b)].join(' ').trim();
  return {rep:d.rep,rel:d.rel,tz:off(d.end)-home,lay:away&&nx?Math.round((nx.rep-d.rel)/D):0,lbl:route,src:'roster'}})}
async function read(buf,base){const lib=root.pdfjsLib;const doc=await lib.getDocument({data:buf}).promise;let items=[];
 for(let p=1;p<=doc.numPages;p++){const pg=await doc.getPage(p),tc=await pg.getTextContent();items=items.concat(tc.items.map(i=>({str:i.str,x:i.transform[4],y:i.transform[5]-(p-1)*10000,w:i.width})))}
 return parse(items,base)}
root.Roster={parse,read};
if(typeof module!=='undefined')module.exports={parse};
})(typeof window!=='undefined'?window:globalThis);
