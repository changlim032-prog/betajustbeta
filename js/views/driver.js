import {data,el,fmt,sgn,dash,tabs,header,barList,divList,team_short} from "../core.js";
import {go} from "../app.js";
const SEASONS=[2018,2019,2020,2021,2022,2023,2024,2025,2026];
export default async function(q){
  const rows=await data("drivers_perf");
  const season=+q.get("season")||2026,mode=q.get("m")==="pace"?"pace":"mate";
  const list=rows.filter(r=>r.season===season);
  const withMate=list.filter(r=>r.mate_gap!=null).sort((a,b)=>a.mate_gap-b.mate_gap);
  const best=withMate[0];
  const root=el("div",{});
  root.append(header("드라이버 비교",`${season}년 ${list.length}명 · 같은 차를 타는 팀 동료와 비교해야 운전 실력이 보입니다`,
    best?`${best.driver}가 팀 동료(${best.mates})보다 예선 랩타임이 평균 ${fmt(Math.abs(best.mate_gap),2)}% 빨랐습니다. 이 시즌에서 가장 큰 차이입니다.`:""));
  root.append(el("div",{class:"scope"},tabs(SEASONS.map(y=>[y,y+"년"]),season,y=>go("driver",{season:y,m:mode}),"시즌"),
    tabs([["mate","팀 동료 대비"],["pace","예선 격차"]],mode,m=>go("driver",{season,m}),"비교 방식")));
  const grid=el("div",{class:"grid"}),left=el("div",{class:"col"}),right=el("div",{class:"col"});grid.append(left,right);root.append(grid);
  const card=el("section",{class:"card"});
  if(mode==="mate"){
    card.append(el("div",{class:"cardhead"},el("div",{},el("h2",{},"팀 동료와 랩타임 차이"),el("p",{class:"cap"},"왼쪽으로 길수록 동료보다 빠릅니다. 단위는 %이고 같은 시즌의 예선 평균입니다."))));
    card.append(divList(withMate.map(r=>({n:r.driver,c:r.colour,v:r.mate_gap,tip:`<b>${r.driver}</b> · ${team_short(r.team)}<br>동료 ${r.mates} 대비 ${sgn(r.mate_gap,3)}%<br>${r.mate_n}번 비교 중 ${r.mate_ahead}번 앞섬`})),{fmtv:v=>sgn(v,2),unit:"%"}));
  }else{
    const s=[...list].filter(r=>r.gap_pct!=null).sort((a,b)=>a.gap_pct-b.gap_pct);
    card.append(el("div",{class:"cardhead"},el("div",{},el("h2",{},"가장 빠른 차와의 예선 격차"),el("p",{class:"cap"},"그 시즌에서 가장 빠른 예선 랩과 얼마나 차이 나는가(%). 차 성능이 섞인 값입니다."))));
    card.append(barList(s.map(r=>({n:r.driver,c:r.colour,v:r.gap_pct,tip:`<b>${r.driver}</b> · ${team_short(r.team)}<br>${fmt(r.gap_pct,2)}%`})),{fmtv:v=>fmt(v,2),unit:"%"}));
  }
  left.append(card);
  right.append(el("h3",{class:"railh"},"기록표"));
  const t=el("table",{},el("thead",{},el("tr",{},el("th",{},"드라이버"),el("th",{class:"r"},"동료 대비"),el("th",{class:"r"},"앞선 횟수"),el("th",{class:"r"},"우승"))));
  const b=el("tbody");
  [...list].sort((a,b)=>(a.mate_gap??9)-(b.mate_gap??9)).forEach(r=>b.append(el("tr",{},
    el("td",{},el("span",{class:"sw",style:`background:${r.colour}`}),r.driver,el("span",{class:"lbl"}," "+team_short(r.team))),
    el("td",{class:"r"},r.mate_gap==null?dash():sgn(r.mate_gap,2)+"%"),el("td",{class:"r"},r.mate_n?`${r.mate_ahead}/${r.mate_n}`:dash()),el("td",{class:"r"},r.wins))));
  t.append(b);
  right.append(el("section",{class:"card",style:"padding:12px 12px 4px"},el("div",{class:"scroll"},t)));
  right.append(el("p",{class:"note"},"‘앞선 횟수’는 팀 동료와 비교한 서킷 수 중 내가 더 빨랐던 횟수입니다. 시즌 중에 팀을 옮기면 한 사람이 두 줄로 나올 수 있습니다."));
  return root;
}
