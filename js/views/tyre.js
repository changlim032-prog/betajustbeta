import {data,el,fmt,sgn,dash,tabs,select,kpis,header,barList,lineChart,COMP} from "../core.js";
import {go} from "../app.js";
const SEASONS=[2018,2019,2020,2021,2022,2023,2024,2025,2026];
export default async function(q){
  const [age,circuits,tyres,uc]=await Promise.all([data("tyre_age"),data("circuits"),data("tyres"),data("undercuts")]);
  const season=+q.get("season")||2025;
  const avail=[...new Set(age.filter(r=>r.season===season).map(r=>r.circuit))];
  const list=circuits.filter(r=>r.season===season&&avail.includes(r.circuit)).sort((a,b)=>a.date<b.date?-1:1);
  const cur=list.find(r=>r.circuit===q.get("c"))||list[0];
  const root=el("div",{});
  if(!cur){root.append(header("타이어와 전략",`${season}년`,""),el("p",{class:"empty"},"이 시즌의 타이어 기록이 없습니다."));return root}
  const rows=age.filter(r=>r.season===season&&r.circuit===cur.circuit&&r.n>=5);
  const sets=Object.keys(COMP).map(k=>({k,pts:rows.filter(r=>r.compound===k).sort((a,b)=>a.age-b.age).map(r=>[r.age,r.delta])})).filter(x=>x.pts.length>=4);
  const st=tyres.filter(r=>r.season===season&&r.circuit===cur.circuit);
  const ucs=uc.filter(r=>r.season===season&&r.circuit===cur.circuit);
  const nU=ucs.filter(r=>r.kind==="undercut").length,nO=ucs.length-nU;
  root.append(header("타이어와 전략",`${cur.name_ko} · ${season}년`,
    ucs.length?`이 레이스에서 피트 전략으로 순위가 바뀐 경우는 언더컷 ${nU}번, 오버컷 ${nO}번이었습니다.`:"이 레이스에서는 피트 전략으로 순위가 바뀐 기록이 없습니다."));
  root.append(el("div",{class:"scope"},tabs(SEASONS.map(y=>[y,y+"년"]),season,y=>go("tyre",{season:y}),"시즌"),
    select(list.map(r=>[r.circuit,r.name_ko]),cur.circuit,c=>go("tyre",{season,c}),"서킷 선택")));
  root.append(kpis(Object.entries(COMP).map(([k,[n,c]])=>{const s=st.find(r=>r.compound===k);
    return {l:`${n} 한 세트 평균`,v:s?fmt(s.stint_laps):dash(),u:"랩",c:s?`${s.stints}번의 스틴트 중앙값`:"사용 기록 없음"}}).concat([
    {l:"언더컷 · 오버컷",v:`${nU} · ${nO}`,c:"이 레이스에서 순위가 바뀐 횟수"}])));
  const grid=el("div",{class:"grid",style:"margin-top:16px"}),left=el("div",{class:"col"}),right=el("div",{class:"col"});grid.append(left,right);root.append(grid);
  const card=el("section",{class:"card"},el("div",{class:"cardhead"},el("div",{},el("h2",{},"타이어가 낡으면 랩타임이 어떻게 변할까"),
    el("p",{class:"cap"},"가로는 타이어를 쓴 랩 수, 세로는 그 레이스 평균 랩타임보다 몇 초 느린가(0이 평균)입니다. 표본이 5개 미만인 점은 뺐습니다."))));
  card.append(sets.length?lineChart(sets.map(x=>({name:COMP[x.k][0],color:COMP[x.k][1],pts:x.pts})),{W:700,H:320,xlab:"타이어 나이(랩)",yfmt:v=>sgn(v,1)+"초",xfmt:v=>fmt(v),zero:true,label:"타이어 나이별 랩타임 변화"}):el("p",{class:"empty"},"그릴 만큼의 데이터가 없습니다."));
  card.append(el("p",{class:"note"},"연료가 줄어 차가 가벼워지는 효과와 타이어가 닳는 효과가 같이 들어 있습니다. 앞쪽의 큰 값은 안전 차량 구간이나 출발 직후의 느린 랩일 수 있습니다."));
  left.append(card);
  /* season-wide undercut vs overcut */
  const bySeason=SEASONS.map(y=>({y,u:uc.filter(r=>r.season===y&&r.kind==="undercut").length,o:uc.filter(r=>r.season===y&&r.kind==="overcut").length}));
  const mx=Math.max(...bySeason.map(r=>r.u+r.o),1);
  right.append(el("h3",{class:"railh"},"시즌별 언더컷과 오버컷"));
  const sc=el("section",{class:"card"});
  sc.append(el("div",{class:"bars"},bySeason.map(r=>el("div",{class:"barrow","data-tip":`<b>${r.y}</b><br>언더컷 ${r.u}번 · 오버컷 ${r.o}번`},
    el("div",{class:"n"},r.y+"년"),
    el("div",{class:"t",style:"display:flex;gap:2px;background:none"},el("div",{class:"f",style:`width:${r.u/mx*100}%;background:#f2f2f3`}),el("div",{class:"f",style:`width:${r.o/mx*100}%;background:#4a8ad6`})),
    el("div",{class:"x"},r.u+r.o)))));
  sc.append(el("div",{class:"legend",style:"margin-top:10px"},el("span",{},el("i",{class:"sw",style:"background:#f2f2f3"}),"언더컷: 먼저 피트에 들어가 앞으로"),el("span",{},el("i",{class:"sw",style:"background:#4a8ad6"}),"오버컷: 더 오래 달린 뒤 앞으로")));
  right.append(sc);
  right.append(el("h3",{class:"railh",style:"margin-top:8px"},"이 레이스의 전략 변화"));
  const t=el("table",{},el("thead",{},el("tr",{},el("th",{class:"r"},"랩"),el("th",{},"방식"),el("th",{},"앞지른 쪽"),el("th",{class:"r"},"전 간격"))));
  const b=el("tbody");ucs.sort((a,b)=>a.lap-b.lap).forEach(r=>b.append(el("tr",{},el("td",{class:"r"},r.lap),el("td",{},el("span",{class:"pill p-neu"},r.kind==="undercut"?"언더컷":"오버컷")),el("td",{},`${r.by} → ${r.on}`),el("td",{class:"r"},fmt(r.gap_before,1)+"초"))));
  t.append(b);
  right.append(el("section",{class:"card",style:"padding:12px 12px 4px"},ucs.length?el("div",{class:"scroll",style:"max-height:300px"},t):el("p",{class:"empty"},"기록 없음")));
  return root;
}
