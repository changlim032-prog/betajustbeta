import {data,el,fmt,sgn,lap,dash,tabs,select,kpis,header,lineChart,team_short} from "../core.js";
import {go} from "../app.js";
export default async function(q){
  const [cars,res,tracks]=await Promise.all([data("sim_cars"),data("sim_results"),data("sim_tracks")]);
  const track=tracks.find(t=>t.circuit===q.get("c"))||tracks[0];
  const kind=q.get("k")==="legend"?"legend":"team";
  const inKind=cars.filter(c=>c.kind===kind);
  const car=cars.find(c=>c.key===q.get("car"))||(kind==='team'?inKind.find(c=>c.year===2026&&c.team===track.pole_team):inKind[inKind.length-1])||inKind[inKind.length-1];
  const atTrack=res.filter(r=>r.circuit===track.circuit).sort((a,b)=>a.time-b.time);
  const mine=atTrack.find(r=>r.car===car.key);
  const rank=atTrack.indexOf(mine)+1;
  const root=el("div",{});
  root.append(header("랩타임 시뮬레이터",`${car.name} 가 ${track.name_ko}를 달리면`,
    mine?`계산상 ${mine.time_txt}로, ${atTrack.length}대 중 ${rank}위입니다.`+(mine.real_txt?` 실제 기록 ${mine.real_txt}과의 차이는 ${sgn(mine.time-mine.real,2)}초입니다.`:"")+` 이 숫자는 모델이 계산한 값이며 실제 기록이 아닙니다.`:"이 조합의 계산 결과가 없습니다."));
  const carSel=select(cars.filter(c=>c.kind===kind).map(c=>[c.key,c.name]),car.key,k=>go("sim",{c:track.circuit,k:kind,car:k}),"차 선택");
  root.append(el("div",{class:"scope"},tabs([["team","팀별 시즌 차(2018~2026)"],["legend","역대 명차"]],kind,k=>go("sim",{c:track.circuit,k}),"차 종류"),carSel,
    select(tracks.map(t=>[t.circuit,t.name_ko]),track.circuit,c=>go("sim",{c,k:kind,car:car.key}),"서킷 선택")));
  root.append(kpis([
    {l:"계산된 랩타임",v:mine?mine.time_txt:dash(),c:mine?`${atTrack.length}대 중 ${rank}위`:""},
    {l:"2026 폴 타임",v:track.pole_txt,c:`${track.pole_driver} · ${team_short(track.pole_team)}`},
    {l:"폴 대비",v:mine?sgn(mine.time-track.pole,2):dash(),u:"초",c:"계산값 − 2026 폴"},
    {l:"최고 속도",v:mine?fmt(mine.vmax):dash(),u:"km/h",c:"한 바퀴 중"},
    {l:"최저 속도",v:mine?fmt(mine.vmin):dash(),u:"km/h",c:"가장 느린 코너"}]));
  const grid=el("div",{class:"grid",style:"margin-top:16px"}),left=el("div",{class:"col"}),right=el("div",{class:"col"});grid.append(left,right);root.append(grid);
  const card=el("section",{class:"card"},el("div",{class:"cardhead"},el("div",{},el("h2",{},"한 바퀴 속도"),el("p",{class:"cap"},"가로는 출발선에서 달린 거리, 세로는 속도입니다. 파란 선은 이 차의 계산값, 점선은 2026년 폴 랩의 실측 속도입니다."))));
  if(mine){
    const v=JSON.parse(mine.v),vr=JSON.parse(track.v_real),L=track.length_km;
    const pts=a=>a.map((y,i)=>[i/(a.length-1)*L,y]);
    card.append(lineChart([{name:"계산",color:"#4a8ad6",pts:pts(v)},{name:"실측(2026)",color:"#8a8c92",dash:"5 4",pts:pts(vr)}],{W:720,H:320,xlab:"거리(km)",xfmt:x=>fmt(x,1),yfmt:y=>fmt(y)+"",ylab:"km/h",label:"한 바퀴 속도",ymin:0,ymax:Math.ceil(Math.max(...v,...vr)/50)*50,yticks:Math.ceil(Math.max(...v,...vr)/50)}));
  }else card.append(el("p",{class:"empty"},"계산 결과가 없습니다."));
  left.append(card);
  right.append(el("h3",{class:"railh"},"차의 제원"));
  const spec=[["무게",`${fmt(car.mass)}kg`],["엔진 출력",`${fmt(car.power_kw)}kW (${fmt(car.power_hp)}마력)`],["다운포스 계수 CL·A",fmt(car.cla,2)],["공기저항 계수 CD·A",fmt(car.cda,2)],["타이어 접지 계수",fmt(car.mu,2)],["양항비",fmt(car.ld,1)],["250km/h에서 누르는 힘",`${fmt(car.downforce_kg_250)}kg`],["250km/h 코너링",`${fmt(car.corner_g_250,2)}G`]];
  right.append(el("section",{class:"card",style:"padding:12px 12px 4px"},el("table",{},el("tbody",{},spec.map(([a,b])=>el("tr",{},el("td",{style:"color:var(--muted)"},a),el("td",{class:"r"},b)))))));
  right.append(el("p",{class:"note"},car.note+(car.cal_err!=null?` · 보정 오차 평균 ${fmt(car.cal_err,2)}초`:"")));
  right.append(el("h3",{class:"railh",style:"margin-top:8px"},"이 서킷에서의 순위"));
  const t=el("table",{},el("thead",{},el("tr",{},el("th",{},"차"),el("th",{class:"r"},"랩타임"),el("th",{class:"r"},"폴 대비"))));
  const b=el("tbody");
  atTrack.forEach(r=>{const c=cars.find(x=>x.key===r.car);b.append(el("tr",{"data-i":1,class:r.car===car.key?"sel-row":"",onclick:()=>go("sim",{c:track.circuit,k:c.kind,car:c.key})},
    el("td",{},el("span",{class:"sw",style:`background:${c.colour}`}),c.name),el("td",{class:"r"},r.time_txt),el("td",{class:"r"},sgn(r.time-track.pole,2))))});
  t.append(b);
  right.append(el("section",{class:"card",style:"padding:12px 12px 4px"},el("div",{class:"scroll",style:"max-height:400px"},t)));
  return root;
}
