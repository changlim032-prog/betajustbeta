export const NS="http://www.w3.org/2000/svg";
const cache={};
export async function data(name){
  if(!cache[name]){cache[name]=fetch(`data/${name}.json`).then(r=>{if(!r.ok)throw new Error(name+" "+r.status);return r.json()}).then(j=>j.rows)}
  return cache[name];
}
export function el(tag,attrs={},...kids){
  const svg=["svg","g","path","circle","line","rect","text","polyline","polygon","title"].includes(tag)&&(attrs&&attrs.__svg||tag==="svg");
  const e=(attrs&&attrs.__svg)||tag==="svg"?document.createElementNS(NS,tag):document.createElement(tag);
  for(const[k,v]of Object.entries(attrs||{})){
    if(k==="__svg"||v==null||v===false)continue;
    if(k==="class")e.setAttribute("class",v);
    else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);
    else if(k==="html")e.innerHTML=v;
    else e.setAttribute(k,v===true?"":v);
  }
  for(const k of kids.flat()){if(k==null||k===false)continue;e.append(k.nodeType?k:document.createTextNode(k))}
  return e;
}
export const s=(tag,attrs={},...kids)=>el(tag,{...attrs,__svg:1},...kids);
export const $=(q,r=document)=>r.querySelector(q);
export const fmt=(v,d=0)=>v==null||Number.isNaN(v)?"–":Number(v).toLocaleString("ko-KR",{minimumFractionDigits:d,maximumFractionDigits:d});
export const sgn=(v,d=1)=>v==null?"–":(v>0?"+":v<0?"−":"")+Math.abs(v).toLocaleString("ko-KR",{minimumFractionDigits:d,maximumFractionDigits:d});
export const lap=t=>{if(t==null)return"–";const m=Math.floor(t/60),r=t-m*60;return`${m}:${r.toFixed(3).padStart(6,"0")}`};
export const dash=()=>el("span",{class:"dash"},"–");
export const noNull=v=>v==null?dash():v;
export function dateKo(d){if(!d)return"";const[y,m,dd]=d.split("-");return`${y}년 ${+m}월 ${+dd}일`}

/* tooltip: any element with data-tip. 마우스는 올리면, 터치는 눌러서 고정(바깥을 누르면 닫힘) */
const tip=()=>document.getElementById("tip");
function showTip(e){
  const t=e.target.closest&&e.target.closest("[data-tip]");const b=tip();
  if(!t){b.style.display="none";return}
  b.innerHTML=t.getAttribute("data-tip");b.style.display="block";
  const w=b.offsetWidth,h=b.offsetHeight;let x=e.clientX+14,y=e.clientY+14;
  if(x+w>innerWidth-8)x=e.clientX-w-14;if(y+h>innerHeight-8)y=e.clientY-h-14;
  b.style.left=Math.max(8,x)+"px";b.style.top=Math.max(8,y)+"px";
}
document.addEventListener("pointermove",e=>{if(e.pointerType==="mouse")showTip(e)});
document.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse")showTip(e)});
document.addEventListener("pointerleave",e=>{if(!e.pointerType||e.pointerType==="mouse")tip().style.display="none"},true);
addEventListener("hashchange",()=>tip().style.display="none");
document.addEventListener("keydown",e=>{if(e.key==="Escape")tip().style.display="none"});

/* UI pieces */
export function tabs(items,current,onPick,label){
  const w=el("div",{class:"tabs",role:"tablist","aria-label":label});
  for(const[v,t]of items){
    w.append(el("button",{class:"tab",role:"tab","aria-selected":String(v==current),onclick:()=>onPick(v)},t));
  }
  w.addEventListener("keydown",e=>{
    if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft")return;
    const b=[...w.querySelectorAll(".tab")],i=b.indexOf(document.activeElement);if(i<0)return;
    b[(i+(e.key==="ArrowRight"?1:b.length-1))%b.length].focus();e.preventDefault();
  });
  return w;
}
export function select(items,current,onPick,label){
  const e=el("select",{class:"sel","aria-label":label,onchange:ev=>onPick(ev.target.value)});
  for(const[v,t]of items){const o=el("option",{value:v},t);if(v==current)o.selected=true;e.append(o)}
  return e;
}
export function kpis(list){
  return el("div",{class:"kpis"},list.map(k=>el("div",{class:"kpi"},
    el("div",{class:"l"},k.l),el("div",{class:"v"},k.v,k.u&&el("small",{},k.u)),el("div",{class:"c"},k.c||""))));
}
export function header(title,sub,finding){
  return el("div",{},el("div",{class:"titlerow"},el("div",{},el("h1",{},title),el("p",{class:"sub"},sub))),finding&&el("p",{class:"finding"},finding));
}
/* horizontal bar list, team-coloured */
export function barList(rows,{max,fmtv=v=>fmt(v,2),unit=""}={}){
  const m=max??Math.max(...rows.map(r=>Math.abs(r.v)||0),1e-9);
  return el("div",{class:"bars"},rows.map(r=>el("div",{class:"barrow","data-tip":r.tip||null},
    el("div",{class:"n"},el("span",{class:"sw",style:`background:${r.c}`}),r.n),
    el("div",{class:"t"},el("div",{class:"f",style:`width:${Math.max(0,r.v==null?0:Math.abs(r.v)/m*100)}%;background:${r.c}`})),
    el("div",{class:"x"},r.v==null?dash():fmtv(r.v)+unit))));
}
export function team_short(t){return t.replace(" F1 Team","").replace("Red Bull Racing","Red Bull").replace("Kick Sauber","Sauber")}

/* diverging bar list: 0 in the middle, signed values */
export function divList(rows,{max,fmtv=v=>sgn(v,2),unit=""}={}){
  const m=max??Math.max(...rows.map(r=>Math.abs(r.v)||0),1e-9);
  return el("div",{class:"bars"},rows.map(r=>{
    const w=r.v==null?0:Math.abs(r.v)/m*50, left=r.v!=null&&r.v<0;
    return el("div",{class:"barrow","data-tip":r.tip||null},
      el("div",{class:"n"},el("span",{class:"sw",style:`background:${r.c}`}),r.n),
      el("div",{class:"t",style:"border-radius:0;position:relative"},
        el("div",{style:"position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:#55555a"}),
        r.v!=null&&el("div",{class:"f",style:`position:absolute;top:0;height:100%;${left?`right:50%;border-radius:4px 0 0 4px`:`left:50%`};width:${w}%;background:${r.c}`})),
      el("div",{class:"x"},r.v==null?dash():(r.lab||fmtv(r.v)+unit)));
  }));
}
export const COMP={SOFT:["소프트","#e5566f"],MEDIUM:["미디엄","#d9a441"],HARD:["하드","#e9e9ec"]};

/* line chart: series=[{name,color,dash,pts:[[x,y]]}] */
export function lineChart(series,{W=720,H=300,xlab="",ylab="",xfmt=v=>v,yfmt=v=>fmt(v,1),xticks=6,yticks=4,ymin,ymax,zero=false,label="그래프"}={}){
  const p={l:58,r:96,t:14,b:38};
  const xs=series.flatMap(s=>s.pts.map(q=>q[0])),ys=series.flatMap(s=>s.pts.map(q=>q[1]));
  const x0=Math.min(...xs),x1=Math.max(...xs);let y0=ymin??Math.min(...ys),y1=ymax??Math.max(...ys);
  if(zero){y0=Math.min(y0,0);y1=Math.max(y1,0)}const pad=(y1-y0||1)*.08;if(ymin==null)y0-=pad;if(ymax==null)y1+=pad;
  const X=v=>p.l+(v-x0)/((x1-x0)||1)*(W-p.l-p.r),Y=v=>p.t+(1-(v-y0)/((y1-y0)||1))*(H-p.t-p.b);
  const svg=s("svg",{class:"chart",viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":label});
  for(let i=0;i<=yticks;i++){const v=y0+(y1-y0)*i/yticks;svg.append(s("line",{class:"grid",x1:p.l,x2:W-p.r,y1:Y(v),y2:Y(v)}),s("text",{x:p.l-8,y:Y(v)+4,"text-anchor":"end"},yfmt(v)))}
  if(zero&&y0<0&&y1>0)svg.append(s("line",{class:"axis",x1:p.l,x2:W-p.r,y1:Y(0),y2:Y(0)}));
  else svg.append(s("line",{class:"axis",x1:p.l,x2:W-p.r,y1:H-p.b,y2:H-p.b}));
  for(let i=0;i<=xticks;i++){const v=x0+(x1-x0)*i/xticks;svg.append(s("text",{x:X(v),y:H-p.b+18,"text-anchor":"middle"},xfmt(v)))}
  if(xlab)svg.append(s("text",{x:(p.l+W-p.r)/2,y:H-4,"text-anchor":"middle"},xlab));
  if(ylab)svg.append(s("text",{x:p.l,y:10,"text-anchor":"start"},ylab));
  const ends=[];
  for(const se of series){
    svg.append(s("polyline",{points:se.pts.map(q=>`${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join(" "),fill:"none",stroke:se.color,"stroke-width":2,"stroke-dasharray":se.dash||null,"stroke-linejoin":"round"}));
    const last=se.pts[se.pts.length-1];if(last)ends.push({y:Y(last[1]),n:se.name,c:se.color,x:X(last[0])});
  }
  ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<15)ends[i].y=ends[i-1].y+15;
  for(const e of ends)svg.append(s("text",{x:e.x+8,y:e.y+4,style:"fill:var(--text)"},e.n));
  /* hover crosshair */
  const ch=s("line",{y1:p.t,y2:H-p.b,stroke:"#6a6c72","stroke-width":1,opacity:0});svg.append(ch);
  const hit=s("rect",{x:p.l,y:p.t,width:W-p.l-p.r,height:H-p.t-p.b,fill:"transparent"});svg.append(hit);
  const upd=ev=>{
    const r=svg.getBoundingClientRect(),vx=(ev.clientX-r.left)/r.width*W,xv=x0+(vx-p.l)/(W-p.l-p.r)*(x1-x0);
    ch.setAttribute("x1",vx);ch.setAttribute("x2",vx);ch.setAttribute("opacity",1);
    const lines=series.map(se=>{let b=null;for(const q of se.pts)if(!b||Math.abs(q[0]-xv)<Math.abs(b[0]-xv))b=q;return b&&Math.abs(b[0]-xv)<=(x1-x0)/10?`<span style="color:${se.color}">●</span> ${se.name} ${yfmt(b[1])}`:null}).filter(Boolean);
    const near=series[0].pts.reduce((a,q)=>!a||Math.abs(q[0]-xv)<Math.abs(a[0]-xv)?q:a,null);
    hit.setAttribute("data-tip",`<b>${xfmt(near[0])}</b>${xlab?" "+xlab.replace(/\(.*\)/,""):""}<br>${lines.join("<br>")}`);
  };
  hit.addEventListener("pointermove",upd);hit.addEventListener("pointerdown",upd);
  hit.addEventListener("pointerleave",()=>ch.setAttribute("opacity",0));
  return svg;
}

/* 표 머리글을 누르면 정렬. 숫자는 숫자로, 글자는 가나다순으로 비교합니다 */
export function sortable(table){
  const body=table.tBodies[0];if(!body)return table;
  const num=s=>{const v=parseFloat(s.replace(/[−–]/g,"-").replace(/[^0-9.\-]/g,""));return Number.isNaN(v)?null:v};
  [...table.tHead.rows[0].cells].forEach((th,ci)=>{
    th.setAttribute("tabindex","0");th.setAttribute("role","columnheader");th.style.cursor="pointer";
    const go=()=>{
      const dir=th.getAttribute("aria-sort")==="ascending"?-1:1;
      table.querySelectorAll("th").forEach(h=>h.removeAttribute("aria-sort"));
      th.setAttribute("aria-sort",dir===1?"ascending":"descending");
      const rows=[...body.rows].map(r=>({r,s:r.cells[ci].textContent.trim()}));
      rows.sort((a,b)=>{const x=num(a.s),y=num(b.s);
        if(x!=null&&y!=null)return(x-y)*dir;if(x!=null)return-1;if(y!=null)return 1;
        return a.s.localeCompare(b.s,"ko")*dir});
      rows.forEach(o=>body.append(o.r));
    };
    th.addEventListener("click",go);th.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go()}});
  });
  return table;
}
