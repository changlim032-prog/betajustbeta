import {data,el,s,fmt,sgn,dash,tabs,header,team_short} from "../core.js";
import {go} from "../app.js";
export default async function(q){
  const [regs,years,teams,oldteams]=await Promise.all([data("h_regs"),data("h_years"),data("h_teams"),data("h_oldteams")]);
  const sel=regs.find(r=>r.year===+q.get("r"))||regs[regs.length-1];
  const colour={};[...oldteams,...teams].forEach(t=>{colour[t.season+"|"+t.team]=t.colour;if(!colour[t.lineage])colour[t.lineage]=t.colour});
  const BIG={Ferrari:"#e5566f",McLaren:"#ff8000",Mercedes:"#27d6b4","Red Bull":"#4a8ad6"};
  const bigOf=y=>{const n=y.champion_team||"";return Object.keys(BIG).find(k=>n.includes(k))};
  const cc=y=>BIG[bigOf(y)]||"#5b5d63";
  const slower=sel.pole_pct>0;
  const root=el("div",{});
  root.append(header("규정이 바뀌면 무슨 일이 생길까",`1998~2026년 · 규정 변경 ${regs.length}번`,
    `${sel.year}년 ${sel.name}: 같은 서킷끼리 비교하면 폴 타임이 ${fmt(Math.abs(sel.pole_pct),2)}%(${fmt(Math.abs(sel.pole_s),2)}초) ${slower?"느려졌":"빨라졌"}습니다.`));
  root.append(el("div",{class:"scope"},tabs(regs.map(r=>[r.year,r.year+"년"]),sel.year,y=>go("history",{r:y}),"규정 변경 연도")));
  const grid=el("div",{class:"grid"}),left=el("div",{class:"col"}),right=el("div",{class:"col"});grid.append(left,right);root.append(grid);

  /* chart 1: pole change per regulation */
  const W=720,H=250,p={l:236,r:70,t:10,b:22};
  const mx=Math.max(...regs.map(r=>Math.abs(r.pole_pct)));
  const svg=s("svg",{class:"chart",viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":"규정 변경 때 폴 타임 변화"});
  const rh=(H-p.t-p.b)/regs.length,cx=p.l+(W-p.l-p.r)/2,half=(W-p.l-p.r)/2;
  svg.append(s("line",{x1:cx,x2:cx,y1:p.t,y2:H-p.b,stroke:"#55555a"}));
  regs.forEach((r,i)=>{
    const y=p.t+i*rh,on=r.year===sel.year,w=Math.abs(r.pole_pct)/(mx*1.35)*half,x=r.pole_pct>=0?cx:cx-w;
    const g=s("g",{class:"hit","data-tip":`<b>${r.year}</b> ${r.name}<br>폴 타임 ${sgn(r.pole_pct,2)}% (${sgn(r.pole_s,2)}초)<br><span style="color:var(--muted)">비교한 서킷 ${r.n}곳</span>`,onclick:()=>go("history",{r:r.year})});
    g.append(s("rect",{x:0,y:y+2,width:W,height:rh-4,fill:"transparent"}));
    g.append(s("text",{x:p.l-12,y:y+rh/2+4,"text-anchor":"end",style:`fill:${on?"#fff":"#8a8c92"};font-weight:${on?600:400}`},`${r.year} ${r.name.length>16?r.name.slice(0,16)+"…":r.name}`));
    g.append(s("rect",{x,y:y+8,width:Math.max(w,2),height:rh-16,fill:on?"#f2f2f3":"#6a6c72"}));
    g.append(s("text",{x:r.pole_pct>=0?cx+w+8:cx-w-8,y:y+rh/2+4,"text-anchor":r.pole_pct>=0?"start":"end",class:"v"},sgn(r.pole_pct,2)+"%"));
    svg.append(g);
  });
  svg.append(s("text",{x:cx-8,y:H-4,"text-anchor":"end"},"← 빨라짐"),s("text",{x:cx+8,y:H-4,"text-anchor":"start"},"느려짐 →"));
  left.append(el("section",{class:"card"},el("div",{class:"cardhead"},el("div",{},el("h2",{},"규정이 바뀐 해의 폴 타임 변화"),el("p",{class:"cap"},"규정이 바뀐 해와 그 직전 해를 같은 서킷끼리 비교한 값입니다. 막대를 누르면 오른쪽에 그 규정이 나옵니다."))),svg));

  /* chart 2: champions */
  const W2=720,H2=210,q2={l:36,r:8,t:12,b:34};
  const bw=(W2-q2.l-q2.r)/years.length;
  const sv2=s("svg",{class:"chart",viewBox:`0 0 ${W2} ${H2}`,role:"img","aria-label":"시즌별 챔피언의 우승 비율"});
  for(const v of [0,.25,.5,.75,1]){const y=q2.t+(1-v)*(H2-q2.t-q2.b);sv2.append(s("line",{class:"grid",x1:q2.l,x2:W2-q2.r,y1:y,y2:y}),s("text",{x:q2.l-6,y:y+4,"text-anchor":"end"},Math.round(v*100)+"%"))}
  years.forEach((y,i)=>{
    const f=y.champion_wins/y.races,h=f*(H2-q2.t-q2.b),x=q2.l+i*bw;
    sv2.append(s("rect",{x:x+1,y:H2-q2.b-h,width:Math.max(bw-3,2),height:h,fill:cc(y),"data-tip":`<b>${y.season}</b> ${y.champion}<br>${team_short(y.champion_team)} · ${y.champion_wins}승 / ${y.races}전`}));
    if(sel.year===y.season||y.season%4===2)sv2.append(s("text",{x:x+bw/2,y:H2-q2.b+16,"text-anchor":"middle",style:sel.year===y.season?"fill:#fff":null},y.season));
    if(sel.year===y.season)sv2.append(s("line",{x1:x+bw/2,x2:x+bw/2,y1:q2.t,y2:H2-q2.b+2,stroke:"#4a8ad6","stroke-width":1}));
  });
  left.append(el("section",{class:"card"},el("div",{class:"cardhead"},el("div",{},el("h2",{},"시즌 챔피언이 이긴 비율"),el("p",{class:"cap"},"그 해 전체 레이스 중 챔피언이 우승한 비율입니다. 파란 세로선이 선택한 규정 변경 연도입니다."))),sv2,el("div",{class:"legend",style:"margin-top:10px"},...Object.entries(BIG).map(([k,c])=>el("span",{},el("i",{class:"sw",style:`background:${c}`}),k)),el("span",{},el("i",{class:"sw",style:"background:#5b5d63"}),"그 밖의 팀"))));

  /* right rail: selected regulation */
  right.append(el("h3",{class:"railh"},`${sel.year}년 규정`));
  const items=[sel.item1,sel.item2,sel.item3,sel.item4,sel.item5].filter(Boolean);
  const c=el("section",{class:"card"},el("h2",{style:"margin-bottom:6px"},sel.name),el("p",{style:"color:var(--soft)"},sel.summary),
    el("ul",{style:"margin:12px 0 0 18px;display:flex;flex-direction:column;gap:6px"},items.map(i=>el("li",{},i))));
  right.append(c);
  const t=el("table",{class:"wrap"},el("tbody",{},
    ...[["최소 차 무게",`${sel.weight_before} → ${sel.weight_after}kg`],["폴 타임 변화",`${sgn(sel.pole_pct,2)}% (${sgn(sel.pole_s,2)}초)`],["최고 랩 변화",`${sgn(sel.fl_pct,2)}% (${sgn(sel.fl_s,2)}초)`],
      ["팀 챔피언",`${sel.cons_before} → ${sel.cons_after}`],["드라이버 챔피언",`${sel.champ_before} → ${sel.champ_after}`],["레이스당 추월(순위 상승 합)",`${fmt(sel.gains_before,1)} → ${fmt(sel.gains_after,1)}`],["차 한 대의 피트 횟수",`${fmt(sel.stops_before,2)} → ${fmt(sel.stops_after,2)}`]]
      .map(([a,b])=>el("tr",{},el("td",{style:"color:var(--muted)"},a),el("td",{class:"r"},b)))));
  right.append(el("section",{class:"card",style:"padding:12px 12px 4px"},t));
  if(sel.note)right.append(el("p",{class:"note"},sel.note));
  return root;
}
