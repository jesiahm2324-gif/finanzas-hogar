"use strict";
const VERSION="1.1",K="finanzas-v1",RET="Retiro del fondo";
const CATS=[["Fijos","Arriendo",150],["Fijos","Agua",20],["Fijos","Luz",25],["Fijos","Internet",25],["Fijos","Plan celular",15],
["Principales","Alimentación",180],["Principales","Transporte",70],["Principales","Salud",20],["Otros","Diversión y salidas",30],["Ahorro","Fondo de emergencia",65]];
const base=()=>({tc:36.6243,mon:"C$",
 cuentas:[["b1","Banco córdobas","C$"],["b2","Banco dólares","US$"],["e1","Efectivo córdobas","C$"],["e2","Efectivo dólares","US$"]].map(([id,n,m])=>({id,n,m,ini:0})),
 cats:CATS.map(([g,n])=>({g,n,p:0})),mov:[],negocio:{meta:0},checks:{}});
let S;try{S=Object.assign(base(),JSON.parse(localStorage.getItem(K)||"{}"))}catch(e){S=base()}
let tab="inicio",tipo="gasto",mes=hoy().slice(0,7);
const $=id=>document.getElementById(id);
function hoy(){const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
function guardar(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){alert("No se pudo guardar. Exporta un respaldo.")}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const conv=(v,de,a,tc=S.tc)=>de===a?v:de==="US$"?v*tc:v/tc;
const fmt=(v,m=S.mon)=>(v<-0.004?"-":"")+m+" "+Math.abs(v).toLocaleString("es-NI",{minimumFractionDigits:2,maximumFractionDigits:2});
const cta=id=>S.cuentas.find(c=>c.id===id);
function saldo(c){return S.mov.reduce((s,t)=>{if(t.cta===c.id)s+=t.tipo==="ingreso"?t.monto:-t.monto;if(t.tipo==="cambio"&&t.dest===c.id)s+=t.recibido;return s},c.ini)}
// Total de un movimiento en la moneda elegida, con el tipo de cambio del día en que se registró
const val=t=>conv(t.monto,cta(t.cta).m,S.mon,t.tc);
const delMes=(m=mes)=>S.mov.filter(t=>t.fecha.startsWith(m));
const suma=a=>a.reduce((s,t)=>s+val(t),0);
const esAhorro=n=>S.cats.some(c=>c.n===n&&c.g==="Ahorro");
function datos(){const m=delMes(),ret=suma(m.filter(t=>t.cat===RET)),ing=suma(m.filter(t=>t.tipo==="ingreso"))-ret,g=m.filter(t=>t.tipo==="gasto");
 const aho=suma(g.filter(t=>esAhorro(t.cat))),gas=suma(g)-aho;return{m,ing,gas,aho:aho-ret,libre:ing-gas-aho+ret}}
// Meta del fondo de emergencia: 3 meses de gastos fijos y principales presupuestados
const metaFondo=()=>3*S.cats.filter(c=>c.g==="Fijos"||c.g==="Principales").reduce((s,c)=>s+c.p,0); // en US$
const fondo=()=>S.mov.filter(t=>t.cat==="Fondo de emergencia"||t.cat===RET).reduce((s,t)=>s+(t.cat===RET?-1:1)*conv(t.monto,cta(t.cta).m,"US$",t.tc),0);
const barra=(v,max,limite)=>`<div class="bar"><i class="${limite&&v>max?"over":""}" style="width:${max>0?Math.min(100,v/max*100):0}%"></i></div>`;
const opts=(a,sel)=>a.map(([v,n])=>`<option value="${esc(v)}" ${v===sel?"selected":""}>${esc(n)}</option>`).join("");
const ctas=sel=>opts(S.cuentas.map(c=>[c.id,c.n]),sel);
const selMes=()=>`<input type="month" value="${mes}" onchange="mes=this.value||mes;render()" aria-label="Mes">`;

const V={
inicio(){const d=datos(),tot=S.cuentas.reduce((s,c)=>s+conv(saldo(c),c.m,S.mon),0);
 const amb=a=>suma(d.m.filter(t=>t.tipo==="gasto"&&t.amb===a&&!esAhorro(t.cat)));
 return `<section><small>Dinero disponible en tus cuentas</small><div class="big">${fmt(tot)}</div><small>Tipo de cambio: C$ ${S.tc} por US$. El fondo de emergencia apartado ya está descontado.</small>
 ${S.cuentas.map(c=>`<div class="row"><span>${esc(c.n)}</span><b>${fmt(saldo(c),c.m)}</b></div>`).join("")}</section>
 <section><h2>Resumen del mes</h2>${selMes()}
 <div class="row"><span>Ingresos</span><b class="ok">${fmt(d.ing)}</b></div>
 <div class="row"><span>Gastos</span><b class="r">${fmt(d.gas)}</b></div>
 <div class="row"><span>— del hogar</span><span>${fmt(amb("Hogar"))}</span></div>
 <div class="row"><span>— personales</span><span>${fmt(amb("Personal"))}</span></div>
 <div class="row"><span>Apartado para ahorro</span><b>${fmt(d.aho)}</b></div>
 <div class="row"><span>Sin asignar</span><b class="${d.libre<0?"r":"ok"}">${fmt(d.libre)}</b></div></section>`},
nuevo(){const c=tipo==="cambio";
 return `<section><h2>Registrar movimiento</h2><label>Tipo</label><select onchange="tipo=this.value;render()">${opts([["gasto","Gasto o ahorro"],["ingreso","Ingreso"],["cambio","Transferencia / cambio de moneda"]],tipo)}</select>
 <form onsubmit="agregar(event)"><label>${c?"Desde la cuenta":"Cuenta"}</label><select name="cta">${ctas()}</select>
 <label>Monto (en la moneda de la cuenta)</label><input name="monto" type="number" step="0.01" min="0.01" inputmode="decimal" required>
 ${c?`<label>Hacia la cuenta</label><select name="dest">${ctas("b2")}</select><label>Monto recibido (según tu banco)</label><input name="recibido" type="number" step="0.01" min="0.01" inputmode="decimal" required>`:
 `<label>Categoría</label><select name="cat">${tipo==="ingreso"?opts(["Salario","Negocio","Remesa","Otros ingresos",RET].map(x=>[x,x])):opts(S.cats.map(x=>[x.n,x.g+" · "+x.n]))}</select>
 <label>Pertenece a</label><select name="amb">${opts([["Hogar","Hogar"],["Personal","Personal"]])}</select>`}
 <label>Fecha</label><input name="fecha" type="date" value="${hoy()}" required><label>Nota (opcional)</label><input name="nota" maxlength="80"><button>Guardar</button></form></section>
 <section><h2>Movimientos</h2>${selMes()}${delMes().sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(t=>`<div class="row"><span>${esc(t.tipo==="cambio"?"Cambio a "+cta(t.dest).n:t.cat)}<br><small>${t.fecha} · ${esc(cta(t.cta).n)}${t.nota?" · "+esc(t.nota):""}</small></span><span class="${t.tipo==="ingreso"?"ok":""}">${fmt(t.monto,cta(t.cta).m)}<button class="x" aria-label="Borrar" onclick="borrar('${esc(t.id)}')">✕</button></span></div>`).join("")||'<p class="m">Sin movimientos este mes.</p>'}</section>`},
plan(){const m=delMes().filter(t=>t.tipo==="gasto");let h=`<section><h2>Presupuesto mensual</h2>${selMes()}<small>Escribe los montos en US$. Las barras comparan lo real con lo planeado.</small><button class="s" onclick="ejemplo()">Cargar ejemplo de US$ 600</button></section>`;
 for(const g of [...new Set(S.cats.map(c=>c.g))]){h+=`<section><h2>${esc(g)}</h2>`;S.cats.forEach((c,i)=>{if(c.g!==g)return;const real=suma(m.filter(t=>t.cat===c.n)),p=conv(c.p,"US$",S.mon);
  h+=`<div class="row"><span>${esc(c.n)}</span><input style="width:100px" type="number" min="0" step="0.01" value="${c.p}" aria-label="Plan en US$ ${esc(c.n)}" onchange="S.cats[${i}].p=Math.max(0,+this.value||0);guardar();render()"></div>${barra(real,p,g!=="Ahorro")}<small>${fmt(real)} de ${fmt(p)}</small>`});h+="</section>"}
 const tp=S.cats.reduce((s,c)=>s+c.p,0);
 return h+`<section><div class="row"><b>Total planeado</b><b>${fmt(tp,"US$")}</b></div><form onsubmit="categoria(event)"><label>Nueva categoría</label><input name="n" required maxlength="40"><select name="g">${opts(["Fijos","Principales","Otros","Ahorro"].map(x=>[x,x]))}</select><button class="s">Agregar</button></form></section>`},
aprender(){const mf=metaFondo(),f=fondo(),neg=S.negocio.meta;
 const et=!S.mov.some(t=>t.tipo==="ingreso")?0:(mf===0||f<mf)?1:2;
 const E=[["Producir","Genera ingresos con tu trabajo, negocio o habilidad.","Registra tu salario y otros ingresos."],["Ahorrar","Guarda una parte de tus ingresos.","Aparta primero, el día que cobras. Meta: 3 meses de gastos esenciales."],["Invertir","Pon tu dinero en algo que genere más ingresos.","Antes de invertir: fondo completo y sin deudas caras. Desconfía de ganancias garantizadas."],["Multiplicar","Haz que tu dinero crezca con el tiempo.","Reinvierte parte de las ganancias y lleva las cuentas del negocio aparte."],["Mantener","Cuida lo logrado y evita deudas innecesarias.","Revisa tu presupuesto cada mes."]];
 const P=["Definir qué venderemos y a quién","Preguntar a 10 posibles clientes","Calcular costo y precio de cada producto","Acordar tareas y reparto de ganancias en familia","Averiguar permisos, matrícula e impuestos","Hacer una prueba pequeña durante un mes"];
 return `<section><h2>Etapas del dinero</h2><small>Etapa sugerida según tus registros, marcada en negrita.</small>${E.map((e,i)=>`<div class="row etapa ${i===et?"on":""}"><span style="text-align:left">${i+1}. ${e[0]}<br><small>${e[1]} ${e[2]}</small></span></div>`).join("")}</section>
 <section><h2>Fondo de emergencia</h2>${barra(f,mf)}<small>${mf?fmt(f,"US$")+" de "+fmt(mf,"US$"):"Llena tu presupuesto en Plan para calcular la meta."}</small></section>
 <section><h2>Negocio familiar</h2><label>Capital que necesitan (US$)</label><input type="number" min="0" value="${neg||""}" onchange="S.negocio.meta=+this.value||0;guardar();render()">
 ${neg&&datos().aho>0?`<p>Si todo el ahorro de este mes fuera para el negocio, juntarías el capital en <b>${Math.ceil(neg/conv(datos().aho,S.mon,"US$"))} meses</b>. Separa antes tu fondo de emergencia.</p>`:""}
 ${P.map((p,i)=>`<div class="row"><span>${p}</span><input type="checkbox" style="width:22px" ${S.checks[i]?"checked":""} onchange="S.checks[${i}]=this.checked;guardar()"></div>`).join("")}</section>
 <section><h2>¿Cuánto debo vender?</h2><form onsubmit="equilibrio(event)"><label>Costos fijos al mes</label><input name="f" type="number" min="0" step="0.01" required><label>Precio de venta por unidad</label><input name="p" type="number" min="0.01" step="0.01" required><label>Costo de cada unidad</label><input name="c" type="number" min="0" step="0.01" required><button>Calcular</button></form><p id="eq"></p></section>`},
ajustes(){const sec=(t,h)=>`<details><summary>${t}</summary>${h}</details>`;return `<h2>☰ Configuración y ajustes</h2>
 ${sec("💱 Tipo de cambio",`<input type="number" step="0.0001" min="1" value="${S.tc}" onchange="if(+this.value>0){S.tc=+this.value;guardar();render()}"><small>Oficial BCN: 36.6243. Tu banco puede aplicar otro.</small>`)}
 ${sec("🏦 Cuentas y saldo inicial",S.cuentas.map((c,i)=>`<label>Nombre (${c.m})</label><input value="${esc(c.n)}" onchange="S.cuentas[${i}].n=this.value;guardar()"><label>Saldo inicial</label><input type="number" step="0.01" value="${c.ini}" onchange="S.cuentas[${i}].ini=+this.value||0;guardar()">`).join(""))}
 ${sec("💾 Respaldo",`<small>Tus datos solo están en este teléfono. Exporta un respaldo cada semana.</small><button onclick="exportar()">Exportar respaldo</button><label>Restaurar respaldo</label><input type="file" accept=".json" onchange="importar(this.files[0])">`)}
 ${sec("✉️ Invitar a alguien",`<small>Envía el enlace de la app. Cada persona lleva sus propias cuentas y no ve las tuyas.</small><button onclick="invitar()">Enviar invitación</button>`)}
 ${sec("🔄 Versión y actualización",`<p>Versión instalada: <b>${VERSION}</b></p><button onclick="buscar()">Buscar actualización</button><p id="act" class="m"></p>`)}`}
};
function agregar(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
 const t={...f,tipo,id:Date.now().toString(36),monto:+f.monto,tc:S.tc};
 if(tipo==="cambio"){if(t.cta===t.dest)return alert("Elige dos cuentas distintas.");t.recibido=+f.recibido}
 S.mov.push(t);mes=t.fecha.slice(0,7);guardar();render()}
function borrar(id){if(confirm("¿Borrar este movimiento?")){S.mov=S.mov.filter(t=>t.id!==id);guardar();render()}}
function ejemplo(){if(S.cats.some(c=>c.p)&&!confirm("¿Reemplazar los montos actuales?"))return;for(const [,n,p] of CATS){const c=S.cats.find(x=>x.n===n);if(c)c.p=p}guardar();render()}
function categoria(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),n=f.n.trim();if(!n||S.cats.some(c=>c.n===n))return;S.cats.push({g:f.g,n,p:0});guardar();render()}
function equilibrio(e){e.preventDefault();const {f,p,c}=Object.fromEntries(new FormData(e.target));$("eq").textContent=+p>+c?`Necesitas vender ${Math.ceil(f/(p-c))} unidades al mes para no perder. Cada unidad extra deja ${(p-c).toFixed(2)} de ganancia.`:"El precio debe ser mayor que el costo."}
function exportar(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:"application/json"}));a.download="respaldo-finanzas-"+hoy()+".json";a.click()}
async function importar(file){try{const d=JSON.parse(await file.text());if(!Array.isArray(d.mov)||!Array.isArray(d.cuentas)||!Array.isArray(d.cats))throw 0;
 if(confirm("Esto reemplaza tus datos actuales. ¿Continuar?")){S=Object.assign(base(),d);guardar();render();alert("Respaldo restaurado.")}}catch(e){alert("Ese archivo no es un respaldo válido.")}}
function render(){$("mon").textContent="Ver en "+(S.mon==="C$"?"US$":"C$");$("v").innerHTML=V[tab]();
 $("nav").innerHTML=[["inicio","🏠","Inicio"],["nuevo","➕","Registrar"],["plan","📊","Plan"],["aprender","🎓","Aprender"]].map(([k,i,n])=>`<button class="${k===tab?"on":""}" onclick="tab='${k}';render();scrollTo(0,0)"><span>${i}</span>${n}</button>`).join("")}
$("mon").onclick=()=>{S.mon=S.mon==="C$"?"US$":"C$";guardar();render()};
render();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
$("menu").onclick=()=>{tab=tab==="ajustes"?"inicio":"ajustes";render();scrollTo(0,0)};
async function invitar(){const url=location.origin+location.pathname,text="Te invito a usar Finanzas del Hogar para ordenar tu dinero en córdobas y dólares.";
 try{if(navigator.share)await navigator.share({title:"Finanzas del Hogar",text,url});else{await navigator.clipboard.writeText(text+" "+url);alert("Invitación copiada.")}}catch(e){if(e.name!=="AbortError")prompt("Copia este enlace:",url)}}
async function buscar(){const p=$("act");p.textContent="Buscando…";
 try{const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw 0;const {version}=await r.json();
  if(version===VERSION){p.textContent="✅ Tienes la versión más reciente.";return}
  p.innerHTML=`Hay una versión nueva: ${esc(version)}<button onclick="actualizar()">Actualizar ahora</button>`}
 catch(e){p.textContent="No se pudo comprobar. Revisa tu internet."}}
async function actualizar(){if(window.caches)for(const k of await caches.keys())if(k.startsWith("finanzas-"))await caches.delete(k);location.reload()}
