import {data,el,fmt,dash,header,kpis,sortable} from "../core.js";
import {go} from "../app.js";
const ST={"유지":["p-neu"],"복귀":["p-pos"],"제외":["p-neg"]};
export default async function(q){
  const [cal,circuits]=await Promise.all([data("calendar27"),data("circuits")]);
  const last={};circuits.filter(r=>r.pole).forEach(r=>{if(!last[r.circuit]||r.season>last[r.circuit].season)last[r.circuit]=r});
  const nRet=cal.filter(r=>r.status==="복귀").length,nOut=cal.filter(r=>r.status==="제외").length,nSpr=cal.filter(r=>r.sprint).length;
  const live=cal.filter(r=>r.status!=="제외");
  const root=el("div",{});
  root.append(header("2027 시즌 캘린더",`${live.length}라운드 · 2026년과 비교`,`2026년에 빠졌다가 돌아오는 서킷이 ${nRet}곳, 이번에 빠지는 곳이 ${nOut}곳이고 스프린트 레이스는 ${nSpr}번 열립니다.`));
  root.append(el("div",{style:"height:24px"}));
  root.append(kpis([{l:"라운드 수",v:live.length,u:"전",c:"제외 서킷은 뺀 값"},{l:"돌아오는 서킷",v:nRet,u:"곳",c:"2026년에는 열리지 않음"},{l:"빠지는 서킷",v:nOut,u:"곳",c:"2026년에는 있었음"},{l:"스프린트",v:nSpr,u:"번",c:"토요일 짧은 레이스"}]));
  const grid=el("div",{class:"grid",style:"margin-top:16px"}),left=el("div",{class:"col"}),right=el("div",{class:"col"});grid.append(left,right);root.append(grid);
  const t=el("table",{},el("thead",{},el("tr",{},["라운드","날짜","그랑프리","상태","스프린트","마지막 폴 기록"].map((h,i)=>el("th",{class:i===0||i===5?"r":""},h)))));
  const b=el("tbody");
  cal.forEach(r=>{const l=last[r.circuit],st=ST[r.status]||["p-neu"];
    const open=l?()=>go("circuit",{season:l.season,c:r.circuit}):null;
    b.append(el("tr",{class:open?"link":"",tabindex:open?0:null,title:open?"이 서킷의 최근 기록 화면으로 이동":null,onclick:open,onkeydown:open?e=>{if(e.key==="Enter")open()}:null},el("td",{class:"r"},r.status==="제외"?dash():r.round),el("td",{},r.date||dash()),
      el("td",{},r.gp,el("span",{class:"lbl"}," "+r.circuit)),el("td",{},el("span",{class:"pill "+st[0]},r.status)),el("td",{},r.sprint?"스프린트":dash()),
      el("td",{class:"r"},l?`${l.pole_txt} (${l.season})`:dash())))});
  t.append(b);sortable(t);
  left.append(el("section",{class:"card",style:"padding:12px 12px 4px"},el("div",{style:"overflow-x:auto"},t)));
  left.append(el("p",{class:"note"},"‘마지막 폴 기록’은 이 서킷에서 가장 최근에 기록된 예선 1위 랩타임입니다. 행을 누르면 그 서킷의 지도 화면으로 이동하고, 머리글을 누르면 정렬됩니다. 시즌마다 규정과 서킷 상태가 달라 단순 비교는 어렵습니다."));
  right.append(el("h3",{class:"railh"},"2026년과 달라진 점"));
  const notes=cal.filter(r=>r.status!=="유지"||r.note);
  const card=el("section",{class:"card"},el("div",{class:"bars",style:"gap:14px"},notes.map(r=>el("div",{},
    el("div",{style:"display:flex;gap:8px;align-items:center"},el("b",{style:"font-weight:600"},r.gp),el("span",{class:"pill "+(ST[r.status]||["p-neu"])[0]},r.status)),
    el("div",{class:"lbl",style:"margin-top:2px"},[r.date,r.note].filter(Boolean).join(" · "))))));
  right.append(card);
  return root;
}
