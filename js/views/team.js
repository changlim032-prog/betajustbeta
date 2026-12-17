import {data,el,fmt,sgn,dash,tabs,kpis,header,barList,divList,team_short} from "../core.js";
import {go} from "../app.js";
const SEASONS=[2018,2019,2020,2021,2022,2023,2024,2025,2026];
const M={
  gap_pct:{n:"예선 격차",d:"가장 빠른 팀과 예선 최고 랩타임이 얼마나 차이 나는가(%). 0이면 가장 빠른 팀입니다.",kind:"bar",u:"%",dec:2},
  st_top10:{n:"직선 속도(상위 10)",d:"예선에서 기록한 직선 끝 속도(스피드 트랩) 중 팀별 상위 10개의 평균입니다. 슬립스트림(앞차를 따라가 공기저항이 줄어드는 효과)이 낀 기록의 영향을 줄이려고 가장 높은 기록들만 평균했습니다. 막대는 전체 팀 평균과의 차이이고, 오른쪽 숫자가 실제 속도입니다.",kind:"div",u:"km/h",dec:1},
  high:{n:"고속 코너",d:"고속 코너 통과 속도가 중앙값보다 얼마나 빠른가(km/h). 다운포스(차를 땅에 누르는 힘)가 큰 차가 유리합니다.",kind:"div",u:"km/h",dec:1},
  low:{n:"저속 코너",d:"저속 코너 통과 속도가 중앙값보다 얼마나 빠른가(km/h). 타이어 접지와 가속이 좋은 차가 유리합니다.",kind:"div",u:"km/h",dec:1},
  pu_kw:{n:"가속(엔진)",d:"200~290km/h 구간 풀 스로틀 가속이 중앙값보다 얼마나 좋은가를 힘(kW)으로 환산한 추정값입니다.",kind:"div",u:"kW",dec:1},
  brake_g:{n:"제동 G",d:"한 바퀴 중 가장 강한 제동의 평균(G).",kind:"bar",u:"G",dec:2},
  traction_g:{n:"가속 G",d:"코너를 나올 때 낼 수 있는 가속(트랙션)의 평균(G).",kind:"bar",u:"G",dec:2}
};
export default async function(q){
  const [rows,tev]=await Promise.all([data("teams"),data("team_events")]);
  const season=+q.get("season")||2026, m=M[q.get("m")]?q.get("m"):"gap_pct";
  const list=rows.filter(r=>r.season===season).sort((a,b)=>(a.overall_rank||99)-(b.overall_rank||99));
  const meta=M[m];
  if(m==="st_top10"){
    const avg={};
    for(const r of list){
      const v=tev.filter(e=>e.season===season&&e.team===r.team&&e.st!=null).map(e=>e.st).sort((a,b)=>b-a).slice(0,10);
      r.top10n=v.length;r.top10=v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
    }
    const vals=list.map(r=>r.top10).filter(v=>v!=null),mean=vals.reduce((a,b)=>a+b,0)/(vals.length||1);
    list.forEach(r=>{r.st_top10=r.top10==null?null:r.top10-mean;r.top10lab=r.top10==null?null:fmt(r.top10,1)+" km/h"});
    meta.mean=mean;
  }
  const sorted=[...list].sort((a,b)=>meta.kind==="bar"&&m==="gap_pct"?(a[m]??99)-(b[m]??99):(b[m]??-99)-(a[m]??-99));
  const first=list[0],second=list[1];
  const root=el("div",{});
  root.append(header("팀 성능 비교",`${season}년 ${list.length}개 팀 · 예선 랩 기록에서 뽑은 차 성능`,
    first&&second?`${season}년 예선 기준 가장 빠른 팀은 ${team_short(first.team)}이고, 2위 ${team_short(second.team)}와 ${fmt(second.gap_pct,2)}% 차이였습니다. 우승 ${first.wins}회 · 폴 ${first.poles}회.`:""));
  root.append(el("div",{class:"scope"},tabs(SEASONS.map(y=>[y,y+"년"]),season,y=>go("team",{season:y,m}),"시즌")));
  root.append(el("div",{class:"scope",style:"margin-top:-8px"},tabs(Object.entries(M).map(([k,v])=>[k,v.n]),m,k=>go("team",{season,m:k}),"비교 항목")));
  const grid=el("div",{class:"grid"}),left=el("div",{class:"col"}),right=el("div",{class:"col"});grid.append(left,right);root.append(grid);
  const rowsB=sorted.map(r=>({n:team_short(r.team),c:r.colour,v:r[m],lab:m==="st_top10"?r.top10lab:null,tip:m==="st_top10"?`<b>${team_short(r.team)}</b><br>상위 ${r.top10n}개 평균 ${r.top10lab||"–"}<br><span style="color:var(--muted)">전체 팀 평균 ${fmt(meta.mean,1)}km/h 대비 ${sgn(r[m],1)}</span>`:`<b>${team_short(r.team)}</b><br>${meta.n} ${r[m]==null?"–":sgn(r[m],meta.dec)+meta.u}<br><span style="color:var(--muted)">${r.events}개 서킷 평균</span>`}));
  const card=el("section",{class:"card"},el("div",{class:"cardhead"},el("div",{},el("h2",{},meta.n),el("p",{class:"cap"},meta.d))));
  card.append(meta.kind==="div"?divList(rowsB,{fmtv:v=>sgn(v,meta.dec),unit:" "+meta.u}):barList(rowsB,{fmtv:v=>fmt(v,meta.dec),unit:" "+meta.u}));
  left.append(card);
  right.append(el("h3",{class:"railh"},"순위표"));
  const t=el("table",{},el("thead",{},el("tr",{},el("th",{},"팀"),el("th",{class:"r"},"종합"),el("th",{class:"r"},"엔진"),el("th",{class:"r"},"공력"),el("th",{class:"r"},"기계"),el("th",{class:"r"},"우승"))));
  const b=el("tbody");
  list.forEach(r=>b.append(el("tr",{},el("td",{},el("span",{class:"sw",style:`background:${r.colour}`}),team_short(r.team)),
    el("td",{class:"r"},r.overall_rank??dash()),el("td",{class:"r"},r.pu_rank??dash()),el("td",{class:"r"},r.aero_rank??dash()),el("td",{class:"r"},r.mech_rank??dash()),el("td",{class:"r"},r.wins))));
  t.append(b);
  right.append(el("section",{class:"card",style:"padding:12px 12px 4px"},t));
  right.append(el("p",{class:"note"},"종합은 예선 격차, 엔진은 직선 가속, 공력은 고속 코너 속도, 기계는 저속 코너 속도 순위입니다. 한 시즌의 서킷 평균이라 서킷마다 다를 수 있습니다."));
  return root;
}
