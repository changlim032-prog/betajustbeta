import {el,$} from "./core.js";
const ICON={
 circuit:'<path d="M4 17c0-5 2-7 6-7s3-4 7-4 3 4 3 7-3 5-6 5H8c-2 0-4 0-4-1z"/>',
 team:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 driver:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
 tyre:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v5M12 15v5M4 12h5M15 12h5"/>',
 history:'<path d="M12 7v5l3 2"/><path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/>',
 sim:'<path d="M3 17l5-6 4 3 5-8 4 5"/><path d="M3 20h18"/>',
 calendar:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
 method:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>'
};
export const ROUTES=[
 ["circuit","서킷","./views/circuit.js"],["team","팀","./views/team.js"],["driver","드라이버","./views/driver.js"],
 ["tyre","타이어·전략","./views/tyre.js"],["history","규정과 역사","./views/history.js"],["sim","랩타임 시뮬레이터","./views/sim.js"],["calendar","2027 캘린더","./views/calendar.js"],["method","계산 방법","./views/method.js"]
];
const nav=$("#nav");
ROUTES.forEach(([id,t],i)=>{
  nav.append(el("a",{class:"nav",href:"#/"+id,"data-id":id,"aria-label":t},
    el("span",{html:`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg>`}),el("span",{class:"tipl"},t)));
  if(i===2||i===5||i===6)nav.append(el("div",{class:"rule"}));
});
export function go(id,params){
  const q=new URLSearchParams(params||{}).toString();
  location.hash="#/"+id+(q?"?"+q:"");
}
let token=0,first=true;
const skeleton=()=>el("div",{class:"skel","aria-hidden":"true"},el("i",{style:"width:42%;height:26px"}),el("i",{style:"width:64%"}),el("i",{style:"height:96px;margin-top:20px"}),el("i",{style:"height:260px"}));
async function render(){
  const [path,qs]=(location.hash.slice(2)||"circuit").split("?");
  const r=ROUTES.find(x=>x[0]===path)||ROUTES[0];
  document.querySelectorAll(".nav").forEach(a=>a.toggleAttribute("aria-current",a.dataset.id===r[0])||0);
  document.querySelectorAll(".nav").forEach(a=>{if(a.dataset.id===r[0])a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  const view=$("#view");const my=++token;
  view.setAttribute("aria-busy","true");
  const wait=setTimeout(()=>{if(my===token)view.replaceChildren(skeleton())},180);
  try{
    const mod=await import(r[2]);
    const node=await mod.default(new URLSearchParams(qs||""));
    if(my!==token)return;
    view.replaceChildren(node);document.title=`${r[1]} · 에이펙스`;
    if(!first)view.focus({preventScroll:true});
  }catch(e){
    if(my!==token){clearTimeout(wait);return}
    console.error(e);
    view.replaceChildren(el("div",{class:"empty",role:"alert"},el("p",{},"화면을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요."),
      el("p",{class:"lbl",style:"margin:6px 0 14px"},String(e.message)),el("button",{class:"btn",onclick:()=>render()},"다시 시도")));
  }
  clearTimeout(wait);first=false;
  view.removeAttribute("aria-busy");
}
addEventListener("hashchange",()=>{render();scrollTo(0,0)});
render();
