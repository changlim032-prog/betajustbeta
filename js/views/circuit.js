import {data,el,s,fmt,sgn,lap,dateKo,dash,tabs,select,kpis,header,barList,sortable} from "../core.js";
import {go} from "../app.js";

const SEASONS=[2018,2019,2020,2021,2022,2023,2024,2025,2026];
const CL={저속:"저속",중속:"중속",고속:"고속"};
const COMP=[["soft","소프트","var(--soft-c)"],["medium","미디엄","var(--med-c)"],["hard","하드","var(--hard-c)"]];

export default async function(q){
  const [circuits,outlines,corners,overtakes,wheels]=await Promise.all([data("circuits"),data("outlines"),data("corners"),data("overtake_points"),data("wheels")]);
  const season=+q.get("season")||2026;
  const list=circuits.filter(r=>r.season===season).sort((a,b)=>a.date<b.date?-1:1);
  const cur=list.find(r=>r.circuit===q.get("c"))||list[0];
  const layer=q.get("layer")||"overtake";
  const sel=+q.get("t")||0;
  const out=outlines.find(o=>o.season===season&&o.circuit===cur.circuit);
  const cs=corners.filter(r=>r.season===season&&r.circuit===cur.circuit).sort((a,b)=>a.corner-b.corner);
  const ovs=overtakes.filter(r=>r.season===season&&r.circuit===cur.circuit);
  const wh=wheels.find(r=>r.season===season&&r.circuit===cur.circuit);
  const nav=(o)=>go("circuit",{season,c:cur.circuit,layer,...o});

  const hot=cs.length?cs.reduce((a,b)=>b.overtakes>a.overtakes?b:a):null;
  const finding=cur.overtakes!=null?`코스 위 추월 ${fmt(cur.overtakes)}회.`+(hot&&hot.overtakes>0?` 가장 많이 일어난 곳은 ${hot.corner}번 코너(${hot.overtakes}회)입니다.`:"")+(cur.wet_race?" 이 레이스는 비가 왔습니다.":""):"이 서킷은 레이스 추월 기록이 없습니다.";

  const root=el("div",{});
  root.append(header(cur.name_ko,`${dateKo(cur.date)} · 한 바퀴 ${fmt(cur.lap_km,3)}km · 코너 ${cur.corners??"–"}개`+(cur.pole_txt?` · 예선 1위 ${cur.pole_driver} (${cur.pole_team}) ${cur.pole_txt}`:""),finding));
  root.append(el("div",{class:"scope"},
    tabs(SEASONS.map(y=>[y,y+"년"]),season,y=>go("circuit",{season:y}),"시즌"),
    select(list.map(r=>[r.circuit,`${r.name_ko}`]),cur.circuit,c=>nav({c}),"서킷 선택")));

  root.append(kpis([
    {l:"예선 폴 타임",v:cur.pole_txt||dash(),c:(cur.prev_pole?`전년 대비 ${sgn(cur.pole-cur.prev_pole,3)}초`:"전년 기록 없음")+(cur.pred_txt&&cur.pred_err!=null?` · 모델 예상 ${cur.pred_txt}(실제가 ${sgn(cur.pred_err,3)}초)`:"")},
    {l:"최고 속도",v:fmt(cur.top_speed),u:"km/h",c:"예선 중 팀별 최고값 중 최대"},
    {l:"풀 스로틀",v:cur.full_throttle!=null?fmt(cur.full_throttle,1):dash(),u:"%",c:"한 바퀴 중 가속 페달 100% 구간"},
    {l:"최대 제동 G",v:cur.max_brake_g!=null?fmt(cur.max_brake_g,1):dash(),u:"G",c:"팀별 평균 제동 중 최고"},
    {l:"최대 횡 G",v:cur.peak_g!=null?fmt(cur.peak_g,1):dash(),u:"G",c:cur.peak_g_corner?`${cur.peak_g_corner}번 코너 · ${fmt(cur.peak_g_speed)}km/h`:"코너 기록 없음"}
  ]));

  const grid=el("div",{class:"grid",style:"margin-top:16px"});
  const left=el("div",{class:"col"}),right=el("div",{class:"col"});
  grid.append(left,right);root.append(grid);

  /* map card */
  const mapCard=el("section",{class:"card"});
  mapCard.append(el("div",{class:"cardhead"},
    el("div",{},el("h2",{},"서킷 지도"),el("p",{class:"cap"},layer==="overtake"?"흰 점은 레이스 중 추월이 일어난 위치, 원이 클수록 그 코너의 추월이 많습니다.":"원 색이 밝을수록 그 코너의 최저 속도가 높습니다.")),
    tabs([["overtake","추월"],["speed","코너 속도"]],layer,l=>nav({layer:l}),"지도 보기")));
  mapCard.append(out?trackMap(out,cs,ovs,layer,sel,t=>nav({t:t===sel?0:t})):el("p",{class:"empty"},"이 서킷의 지도 데이터가 없습니다."));
  const tl=[cur.n_low,cur.n_mid,cur.n_high];
  if(cur.n_low!=null)mapCard.append(el("p",{class:"note"},`저속 코너 ${tl[0]}개 · 중속 ${tl[1]}개 · 고속 ${tl[2]}개 · 레이스 ${cur.race_laps??"–"}랩`+(cur.winner?` · 우승 ${cur.winner} (${cur.winner_team})`:"")));
  left.append(mapCard);

  /* pole progression across seasons for this circuit */
  const hist=circuits.filter(r=>r.circuit===cur.circuit&&r.pole&&!r.mixed_quali).sort((a,b)=>a.season-b.season);
  if(hist.length>1)left.append(poleHistory(hist,season));

  /* right rail */
  right.append(el("h3",{class:"railh"},"코너별 기록"));
  right.append(cornerTable(cs,sel,t=>nav({t:t===sel?0:t})));
  right.append(el("h3",{class:"railh",style:"margin-top:8px"},"타이어 열화"));
  right.append(tyreCard(cur));
  right.append(el("h3",{class:"railh",style:"margin-top:8px"},"휠별 부하"));
  right.append(wheelCard(wh));
  return root;
}

function bbox(a){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[x,y]of a){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return{x0,x1,y0,y1}}

function trackMap(out,cs,ovs,layer,sel,pick){
  const xs=JSON.parse(out.x),ys=JSON.parse(out.y);
  const mk=deg=>{const th=deg*Math.PI/180,co=Math.cos(th),si=Math.sin(th);return(x,y)=>{const Y0=-y;return[x*co-Y0*si,x*si+Y0*co]}};
  // 공식 지도 방향(rotation도)으로 돌리되, 세로로 너무 길면 90도 더 눕혀 화면 폭을 잘 씁니다
  let deg=out.rotation||0;
  const pre=bbox(xs.map((x,i)=>mk(deg)(x,ys[i])));
  if((pre.y1-pre.y0)>(pre.x1-pre.x0)*1.15)deg+=90;
  const rot=mk(deg);
  const pts=xs.map((x,i)=>rot(x,ys[i]));
  const cpos=JSON.parse(out.corners).map(c=>[c[0],...rot(c[1],c[2])]);
  const ovr=ovs.map(o=>({...o,...(([x,y])=>({x,y}))(rot(o.x,o.y))}));
  const all=[...pts,...ovr.map(o=>[o.x,o.y]),...cpos.map(c=>[c[1],c[2]])];
  const bb=bbox(all),span=Math.max(bb.x1-bb.x0,bb.y1-bb.y0),pad=span*.06;
  const w=bb.x1-bb.x0+pad*2,h=bb.y1-bb.y0+pad*2;
  const k=Math.max(w/860,h/520);               // 화면 1픽셀이 지도 좌표 몇 칸인지
  const X=x=>x-bb.x0+pad,Y=y=>y-bb.y0+pad;
  const svg=s("svg",{class:"chart",viewBox:`0 0 ${w} ${h}`,role:"img","aria-label":"서킷 지도",style:"max-height:540px"});
  const d="M"+pts.map(([x,y])=>`${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join("L")+"Z";
  svg.append(s("path",{d,fill:"none",stroke:"#2c2c31","stroke-width":16*k,"stroke-linejoin":"round","stroke-linecap":"round"}));
  svg.append(s("path",{d,fill:"none",stroke:"#8a8c92","stroke-width":2*k}));
  const cmap={};cs.forEach(c=>cmap[c.corner]=c);
  const maxO=Math.max(1,...cs.map(c=>c.overtakes||0));
  const vs=cs.map(c=>c.vmin).filter(v=>v!=null),vmin=Math.min(...vs),vmax=Math.max(...vs);
  if(layer==="overtake"){
    for(const o of ovr)svg.append(s("circle",{cx:X(o.x),cy:Y(o.y),r:4*k,fill:"#fff","fill-opacity":.42,"data-tip":`${o.lap}랩 · ${o.by} → ${o.on}<br><span style="color:var(--muted)">${o.corner?o.corner+"번 코너 부근":"코너 밖"}</span>`}));
  }
  for(const[n,x,y]of cpos){
    const c=cmap[n],on=n===sel;
    const r=(layer==="overtake"?9+(c?(c.overtakes||0)/maxO*15:0):11)*k;
    const norm=c&&c.vmin!=null&&vmax>vmin?(c.vmin-vmin)/(vmax-vmin):.5;
    const fill=layer==="overtake"?"#0e0e10":(c&&c.vmin!=null?shade(c.vmin,vmin,vmax):"#0e0e10");
    const tipTxt=c?`<b>${n}번 코너</b> · ${c.cls}<br>최저 속도 ${fmt(c.vmin)}km/h · 횡 ${fmt(c.glat,1)}G<br>추월 ${c.overtakes??0}회`:`<b>${n}번 코너</b>`;
    const g=s("g",{class:"hit","data-tip":tipTxt,onclick:()=>pick(n),tabindex:0,role:"button","aria-label":`${n}번 코너`,onkeydown:e=>{if(e.key==="Enter")pick(n)}});
    g.append(s("circle",{cx:X(x),cy:Y(y),r,fill,stroke:on?"#4a8ad6":"#fff","stroke-width":(on?3:1.5)*k,"fill-opacity":layer==="overtake"?.92:1}));
    const light=layer==="speed"&&norm>.5;
    g.append(s("text",{x:X(x),y:Y(y)+4.2*k,"text-anchor":"middle",style:`font-size:${12*k}px;font-weight:600;fill:${light?"#0e0e10":"#fff"}`},n));
    svg.append(g);
  }
  if(layer==="speed"){
    const g=s("g",{transform:`translate(${pad},${h-pad*.55})`});
    const fs=12*k;
    g.append(s("text",{x:0,y:0,style:`font-size:${fs}px`},`느림 ${fmt(vmin)}km/h`));
    for(let i=0;i<8;i++)g.append(s("rect",{x:(120+i*16)*k,y:-10*k,width:16*k,height:10*k,fill:shade(vmin+(vmax-vmin)*i/7,vmin,vmax)}));
    g.append(s("text",{x:260*k,y:0,style:`font-size:${fs}px`},`빠름 ${fmt(vmax)}km/h`));
    svg.append(g);
  }
  return svg;
}
function shade(v,lo,hi){const t=hi>lo?(v-lo)/(hi-lo):.5;return `hsl(212 ${28+t*42}% ${20+t*60}%)`}

function cornerTable(cs,sel,pick){
  if(!cs.length)return el("section",{class:"card"},el("p",{class:"empty"},"코너 데이터가 없습니다."));
  const t=el("table",{},el("thead",{},el("tr",{},el("th",{},"코너"),el("th",{},"유형"),el("th",{class:"r"},"최저 km/h"),el("th",{class:"r"},"횡 G"),el("th",{class:"r"},"추월"))));
  const b=el("tbody");
  cs.forEach(c=>b.append(el("tr",{"data-i":c.corner,class:c.corner===sel?"sel-row":"",tabindex:0,onclick:()=>pick(c.corner),onkeydown:e=>{if(e.key==="Enter")pick(c.corner)}},
    el("td",{},c.corner),el("td",{},el("span",{class:"pill p-neu"},c.cls)),el("td",{class:"r"},fmt(c.vmin)),el("td",{class:"r"},c.glat!=null?fmt(c.glat,1):dash()),el("td",{class:"r"},c.overtakes??dash()))));
  t.append(b);sortable(t);
  return el("section",{class:"card",style:"padding:12px 12px 4px"},el("div",{class:"scroll",style:"max-height:430px"},t));
}
function tyreCard(c){
  const rows=COMP.map(([k,n,col])=>({n,c:col,v:c["deg_"+k]}));
  const has=rows.some(r=>r.v!=null);
  const card=el("section",{class:"card"});
  if(!has){card.append(el("p",{class:"empty"},"이 레이스의 타이어 열화 기록이 없습니다."));return card}
  const max=Math.max(...rows.map(r=>Math.abs(r.v)||0),.05);
  card.append(el("div",{class:"bars"},rows.map(r=>el("div",{class:"barrow","data-tip":r.v==null?null:`${r.n}: 한 랩마다 ${sgn(r.v,3)}초`},
    el("div",{class:"n"},el("span",{class:"sw",style:`background:${r.c}`}),r.n),
    el("div",{class:"t"},r.v!=null&&el("div",{class:"f",style:`width:${Math.abs(r.v)/max*100}%;background:${r.c}`})),
    el("div",{class:"x"},r.v==null?dash():sgn(r.v,3))))));
  card.append(el("p",{class:"note"},"한 랩 돌 때마다 랩타임이 바뀌는 양(초). 연료가 줄어 차가 가벼워지는 효과도 섞여 있어서 음수는 ‘점점 빨라짐’을 뜻합니다."));
  return card;
}
function wheelCard(w){
  const card=el("section",{class:"card"});
  if(!w){card.append(el("p",{class:"empty"},"휠 부하 추정값이 없습니다."));return card}
  const rows=[["fl","앞 왼쪽"],["fr","앞 오른쪽"],["rl","뒤 왼쪽"],["rr","뒤 오른쪽"]].map(([k,n])=>({n,c:k===w.top.toLowerCase()?"#f2f2f3":"#6a6c72",v:w[k],tip:`${n} ${fmt(w[k],1)}%`}));
  card.append(barList(rows,{max:40,fmtv:v=>fmt(v,1),unit:"%"}));
  card.append(el("p",{class:"note"},`한 바퀴 동안 각 바퀴가 한 일의 비율(모델 추정값, 측정 아님). 가장 많이 쓰이는 바퀴는 ${({FL:"앞 왼쪽",FR:"앞 오른쪽",RL:"뒤 왼쪽",RR:"뒤 오른쪽"})[w.top]}입니다.`));
  return card;
}
function poleHistory(rows,season){
  const W=640,H=190,p={l:56,r:16,t:14,b:28};
  const ys=rows.map(r=>r.pole),y0=Math.min(...ys),y1=Math.max(...ys),dy=Math.max(y1-y0,1);
  const X=y=>p.l+(y-2018)/(2026-2018)*(W-p.l-p.r),Y=v=>p.t+(1-(v-(y0-dy*.12))/(dy*1.24))*(H-p.t-p.b);
  const svg=s("svg",{class:"chart",viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":"해마다 폴 타임"});
  for(let i=0;i<4;i++){const v=y0-dy*.12+dy*1.24*i/3;svg.append(s("line",{class:"grid",x1:p.l,x2:W-p.r,y1:Y(v),y2:Y(v)}),s("text",{x:p.l-8,y:Y(v)+4,"text-anchor":"end"},lap(v).slice(0,6)))}
  svg.append(s("line",{class:"axis",x1:p.l,x2:W-p.r,y1:H-p.b,y2:H-p.b}));
  for(let y=2018;y<=2026;y+=2)svg.append(s("text",{x:X(y),y:H-8,"text-anchor":"middle"},y));
  svg.append(s("polyline",{points:rows.map(r=>`${X(r.season)},${Y(r.pole)}`).join(" "),fill:"none",stroke:"#f2f2f3","stroke-width":2}));
  rows.forEach(r=>{if(r.pred_pole&&!r.forecast)svg.append(s("circle",{cx:X(r.season),cy:Y(r.pred_pole),r:5,fill:"none",stroke:"#d9a441","stroke-width":1.5,"data-tip":`<b>${r.season}</b> 모델 예상 ${r.pred_txt}<br><span style="color:var(--muted)">실제는 ${sgn(r.pred_err,3)}초 (추정, 측정 아님)</span>`}))});
  rows.forEach(r=>svg.append(s("circle",{cx:X(r.season),cy:Y(r.pole),r:r.season===season?6:4,fill:r.season===season?"#4a8ad6":"#f2f2f3",stroke:"#131217","stroke-width":2,"data-tip":`<b>${r.season}</b> ${r.pole_txt}<br>${r.pole_driver} · ${r.pole_team}`+(r.wet_race?"":"")})));
  return el("section",{class:"card"},el("div",{class:"cardhead"},el("div",{},el("h2",{},"같은 서킷의 해마다 폴 타임"),el("p",{class:"cap"},"혼합 조건(비 등)으로 섞인 예선은 뺐습니다. 파란 점이 지금 보는 시즌이고, 노란 빈 원은 작년 기록으로 미리 계산한 모델 예상입니다."),el("span",{class:"badge"},"예상은 추정"))),svg,el("p",{class:"note"},"예상 폴 = 작년 폴 × 같은 시즌 다른 서킷들의 올해/작년 비율 중앙값. 자세한 방법은 ‘계산 방법’ 화면에 있습니다."));
}
