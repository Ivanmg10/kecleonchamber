import { JUEGOS, JUEGO_POR_DEFECTO } from "@/lib/juegos"

/** Antes de pintar: tema guardado, edición (de la ruta, si no de la cookie, si no la de por defecto) y theme-color al día. */
export const SCRIPT_INICIO = `(function(){var r=document.documentElement;
try{var t=localStorage.getItem("kc:tema");if(t==="light"||t==="dark")r.dataset.theme=t}catch(e){}
var J=${JSON.stringify(JUEGOS.map((j) => j.clave))},k=location.pathname.split("/")[1];
if(J.indexOf(k)<0){var c=document.cookie.match(/(?:^|; )kc-juego=([^;]*)/);k=c&&J.indexOf(c[1])>=0?c[1]:${JSON.stringify(JUEGO_POR_DEFECTO)}}
r.dataset.ed=k;
var canvas=document.createElement("canvas");
canvas.width=canvas.height=1;
var ctx=canvas.getContext("2d");
function hex(n){return ("0"+n.toString(16)).slice(-2)}
function p(){
  var m=document.querySelector('meta[name="theme-color"]'),g=getComputedStyle(r).getPropertyValue("--ground").trim();
  if(!m||!g)return;
  if(ctx){
    ctx.fillStyle=g;
    ctx.fillRect(0,0,1,1);
    var rgb=ctx.getImageData(0,0,1,1).data;
    g="#"+hex(rgb[0])+hex(rgb[1])+hex(rgb[2]);
  }
  m.setAttribute("content",g);
}
new MutationObserver(p).observe(r,{attributes:true,attributeFilter:["data-theme","data-ed"]});
r.addEventListener("transitionend",function(e){if(e.propertyName==="--ground")p()});
document.addEventListener("DOMContentLoaded",p);addEventListener("load",p);
if(document.readyState!=="loading")p()})()`
