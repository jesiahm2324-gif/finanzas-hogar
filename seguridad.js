"use strict";
// Clave pública: solo comprueba activaciones. La clave privada del administrador no está en este código.
const PUB={kty:"EC",crv:"P-256",x:"iL0w-0u22IqBvP3UZCMg-8EoQzhUSDTrxMgcJ2xBy0Y",y:"0Hmaa4KXgpznAb38e7HICibdOYLgfB-1U8FxdNy4f9w"};
const ALG={name:"ECDSA",namedCurve:"P-256"},FIRMA={name:"ECDSA",hash:"SHA-256"};
const lee=k=>{try{return localStorage.getItem(k)||""}catch(e){return""}};
const pon=(k,v)=>localStorage.setItem(k,v);
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=/g,"");
const bin=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const txt=s=>new TextEncoder().encode(s);
function equipo(){let id=lee("finanzas-id");if(!id){const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";id=[...crypto.getRandomValues(new Uint8Array(10))].map(n=>A[n%32]).join("");pon("finanzas-id",id)}return id}
async function valida(clave,id){try{const k=await crypto.subtle.importKey("jwk",PUB,ALG,false,["verify"]);return await crypto.subtle.verify(FIRMA,k,bin(clave.trim()),txt(id))}catch(e){return false}}
async function firmar(d,id){const k=await crypto.subtle.importKey("jwk",{...PUB,d:d.trim()},ALG,false,["sign"]);return b64(await crypto.subtle.sign(FIRMA,k,txt(id)))}
const huella=async(pin,sal)=>b64(await crypto.subtle.digest("SHA-256",txt(sal+":"+pin)));

function puerta(html){let g=$("gate");if(!g){g=document.createElement("div");g.id="gate";document.body.appendChild(g)}g.innerHTML="<section>"+html+"</section>";document.body.classList.add("bloqueado")}
function abrir(){$("gate")?.remove();document.body.classList.remove("bloqueado")}
function pantallaActivar(){puerta(`<h2>Activa la aplicación</h2><p>Envía este código al administrador:</p><div class="big">${equipo()}</div><button class="s" onclick="copiar(equipo())">Copiar código</button>
 <label>Clave de activación recibida</label><textarea id="clave" rows="3"></textarea><button onclick="activar()">Activar</button>
 <details><summary>Soy el administrador</summary><label>Clave de administrador</label><input id="adm" type="password" autocomplete="off"><button onclick="serAdmin()">Entrar como administrador</button></details>`)}
async function copiar(t){try{await navigator.clipboard.writeText(t);alert("Copiado.")}catch(e){prompt("Copia este texto:",t)}}
async function activar(){const c=$("clave").value.trim();if(!await valida(c,equipo()))return alert("Esa clave no corresponde a este teléfono.");pon("finanzas-activacion",c);entrar()}
async function serAdmin(){const d=$("adm").value.trim();try{const c=await firmar(d,equipo());if(!await valida(c,equipo()))throw 0;pon("finanzas-admin",d);pon("finanzas-activacion",c);entrar()}catch(e){alert("Clave de administrador incorrecta.")}}
async function generar(){const id=$("cod").value.toUpperCase().replace(/[^A-Z0-9]/g,"");if(id.length!==10)return alert("El código tiene 10 caracteres.");
 const c=await firmar(lee("finanzas-admin"),id);$("res").innerHTML=`<label>Clave para ${id}</label><textarea rows="3" readonly>${c}</textarea><button onclick="copiar('${c}')">Copiar clave</button>`}

function pantallaPin(){puerta(`<h2>🔒 Ingresa tu contraseña</h2><input id="pin" class="secreto" type="text" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"><button onclick="probarPin()">Entrar</button><button class="s" onclick="olvide()">Olvidé mi contraseña</button>`)}
async function probarPin(){const [sal,h]=lee("finanzas-pin").split(".");if(await huella($("pin").value,sal)===h)return abrir();$("pin").value="";alert("Contraseña incorrecta.")}
function olvide(){if(prompt("Se BORRARÁN tus movimientos y ajustes de este teléfono. Solo podrás recuperarlos con un respaldo. Escribe BORRAR para continuar.")!=="BORRAR")return;localStorage.removeItem(K);localStorage.removeItem("finanzas-pin");location.reload()}
async function guardarPin(){const p=$("npin").value;if(p.length<4)return alert("Usa al menos 4 letras o números.");if(p!==$("npin2").value)return alert("Las contraseñas no coinciden.");
 const sal=b64(crypto.getRandomValues(new Uint8Array(9)));pon("finanzas-pin",sal+"."+await huella(p,sal));alert("Contraseña activada.");render()}
function quitarPin(){if(confirm("¿Quitar la contraseña?")){localStorage.removeItem("finanzas-pin");render()}}

function seccionSeguridad(sec){const hay=lee("finanzas-pin");
 let h=sec("🔒 Contraseña de entrada",hay?`<p>La contraseña está activada.</p><button class="s" onclick="quitarPin()">Quitar contraseña</button>`:
  `<label>Contraseña o PIN nuevo (4 a 20 caracteres)</label><input id="npin" class="secreto" type="text" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"><label>Repítela</label><input id="npin2" class="secreto" type="text" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"><button onclick="guardarPin()">Activar contraseña</button>`);
 if(lee("finanzas-admin"))h+=sec("👤 Administrador: activar teléfonos",`<label>Código del otro teléfono</label><input id="cod" maxlength="14" autocapitalize="characters"><button onclick="generar()">Generar clave</button><div id="res"></div>`);
 return h}
async function entrar(){if(!await valida(lee("finanzas-activacion"),equipo()))return pantallaActivar();render();lee("finanzas-pin")?pantallaPin():abrir()}
let oculto=0;document.addEventListener("visibilitychange",()=>{if(document.hidden)oculto=Date.now();else if(oculto&&Date.now()-oculto>60000&&lee("finanzas-pin")&&!document.body.classList.contains("bloqueado"))pantallaPin()});
document.body.classList.add("bloqueado");entrar();
