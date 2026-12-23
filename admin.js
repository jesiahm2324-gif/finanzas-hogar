"use strict";
const PUB={kty:"EC",crv:"P-256",x:"iL0w-0u22IqBvP3UZCMg-8EoQzhUSDTrxMgcJ2xBy0Y",y:"0Hmaa4KXgpznAb38e7HICibdOYLgfB-1U8FxdNy4f9w"};
const $=i=>document.getElementById(i),lee=k=>{try{return localStorage.getItem(k)||""}catch(e){return""}};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=/g,"");
const bin=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const txt=s=>new TextEncoder().encode(s),azar=n=>crypto.getRandomValues(new Uint8Array(n));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ymd=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
const fecha=e=>e?e.split("-").reverse().join("/"):"sin vencimiento";
let CLAVE=null,reg=[];try{reg=JSON.parse(lee("finanzas-registro")||"[]")}catch(e){}
const importar=d=>crypto.subtle.importKey("jwk",{...PUB,d},{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
const firmar=async t=>b64(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},CLAVE,txt(t)));
async function llave(pass,sal){const k=await crypto.subtle.importKey("raw",txt(pass),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",salt:sal,iterations:600000,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
// La primera vez se pide la clave de administrador; queda cifrada con tu contraseña, solo en este teléfono
function inicio(){const hay=lee("finanzas-adm");$("m").innerHTML=`<section>${hay?`<label>Contraseña de administrador</label><input id="pw" type="password" autocomplete="off"><button onclick="entrar()">Entrar</button>`:
 `<h2>Primera vez</h2><label>Clave de administrador (la del archivo .txt)</label><input id="kd" type="password" autocomplete="off" value="${esc(lee("finanzas-admin"))}"><label>Crea tu contraseña (mínimo 12 caracteres)</label><input id="p1" type="password" autocomplete="new-password"><label>Repítela</label><input id="p2" type="password" autocomplete="new-password"><button onclick="crear()">Guardar y entrar</button>`}</section>`}
async function crear(){const d=$("kd").value.trim(),p=$("p1").value;if(p.length<12)return alert("Usa al menos 12 caracteres.");if(p!==$("p2").value)return alert("Las contraseñas no coinciden.");
 try{CLAVE=await importar(d);const prueba="prueba",f=await firmar(prueba),v=await crypto.subtle.importKey("jwk",PUB,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);if(!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},v,bin(f),txt(prueba)))throw 0}catch(e){return alert("Clave de administrador incorrecta.")}
 const sal=azar(16),iv=azar(12),ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},await llave(p,sal),txt(d));
 localStorage.setItem("finanzas-adm",[sal,iv,ct].map(b64).join("."));localStorage.removeItem("finanzas-admin");panel()}
async function entrar(){try{const [sal,iv,ct]=lee("finanzas-adm").split(".").map(bin);CLAVE=await importar(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},await llave($("pw").value,sal),ct)));panel()}catch(e){alert("Contraseña incorrecta.")}}
function panel(){$("m").innerHTML=`<section><h2>Nuevo código o renovación</h2><label>Nombre de la persona</label><input id="n" maxlength="40"><label>ID del teléfono (lo envía la persona)</label><input id="d" placeholder="XXXX-XXXX" autocapitalize="characters" autocomplete="off">
 <label>Tiempo de acceso</label><select id="t"><option value="1">1 mes</option><option value="3">3 meses</option><option value="6">6 meses</option><option value="12" selected>1 año</option><option value="24">2 años</option><option value="0">Sin vencimiento</option></select><button onclick="generar()">Generar código</button><div id="out"></div></section>
 <section><h2>Personas registradas</h2><div id="lst"></div></section>`;lista()}
async function generar(){const n=$("n").value.trim(),d=$("d").value.toUpperCase().replace(/[^A-Z0-9]/g,""),m=+$("t").value;
 if(!n)return alert("Escribe el nombre.");if(d.length!==8)return alert("El ID tiene 8 letras o números.");
 let e="";if(m){const x=new Date(),k=x.getDate();x.setMonth(x.getMonth()+m);if(x.getDate()!==k)x.setDate(0);e=ymd(x)}
 const p=b64(txt(JSON.stringify({n,d,e}))),r={n,d,e,code:p+"."+await firmar(p)};reg=reg.filter(x=>x.d!==d).concat(r);localStorage.setItem("finanzas-registro",JSON.stringify(reg));mostrar(d);lista()}
function mostrar(d){const r=reg.find(x=>x.d===d);$("out").innerHTML=`<p>✅ Código para <b>${esc(r.n)}</b> (${fecha(r.e)})</p><textarea rows="4" readonly>${r.code}</textarea><button onclick="enviar('${r.d}')">Enviar por WhatsApp</button><button class="s" onclick="copiarCodigo('${r.d}')">Copiar código</button>`;$("out").scrollIntoView({block:"nearest"})}
function enviar(d){const r=reg.find(x=>x.d===d);location.href="https://wa.me/?text="+encodeURIComponent("Hola "+r.n+". Este es tu código de Finanzas del Hogar ("+fecha(r.e)+"). Cópialo completo, abre la app, pégalo y toca Activar:\n\n"+r.code)}
async function copiarCodigo(d){const c=reg.find(x=>x.d===d).code;try{await navigator.clipboard.writeText(c);alert("Copiado.")}catch(e){prompt("Copia el código:",c)}}
function lista(){$("lst").innerHTML=reg.map(r=>`<div class="row"><span>${esc(r.n)}<br><small>${esc(r.d.slice(0,4)+"-"+r.d.slice(4))} · ${fecha(r.e)}</small></span><span><button class="s" onclick="mostrar('${esc(r.d)}')">Ver código</button></span></div>`).join("")||'<p class="m">Todavía no hay nadie.</p>'}
inicio();
