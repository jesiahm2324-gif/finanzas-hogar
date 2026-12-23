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
function idNuevo(){let d=lee("finanzas-id2");if(!/^[A-Z0-9]{8}$/.test(d)){const A="ABCDEFGHJKMNPQRSTUVWXYZ23456789";d=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>A[x%A.length]).join("");pon("finanzas-id2",d)}return d}
const guion=d=>d.slice(0,4)+"-"+d.slice(4);
const fecha=e=>e.split("-").reverse().join("/");
// Código de activación: datos (nombre, teléfono, vencimiento) + firma del administrador
async function licencia(c){try{const [p,f]=c.replace(/\s+/g,"").split(".");const k=await crypto.subtle.importKey("jwk",PUB,ALG,false,["verify"]);
 if(!await crypto.subtle.verify(FIRMA,k,bin(f),txt(p)))return{st:"mal"};const d=JSON.parse(new TextDecoder().decode(bin(p)));
 if(d.d!==idNuevo())return{st:"otro"};return{st:d.e&&d.e<hoy()?"vencido":"ok",...d}}catch(e){return{st:"mal"}}}
let LIC={};
function pantallaActivar(renovar){const id=idNuevo();puerta(`<img src="icon-192.png" alt="" width="88" style="border-radius:20px"><h2>Finanzas del Hogar</h2>
 <p>${renovar?"Pega el código nuevo para renovar tu acceso.":LIC.st==="vencido"?"Tu acceso venció el <b>"+fecha(LIC.e)+"</b>. Pide la renovación enviando tu ID.":"Para usar la app necesitas un código de activación. Envía tu ID a quien te dio la app y pega aquí el código que te devuelva."}</p>
 <small>ID de este teléfono</small><div class="big">${guion(id)}</div><button class="s" onclick="copiar('${guion(id)}')">Copiar ID</button><button onclick="pedirCodigo()">Pedir código por WhatsApp</button>
 <label>Código de activación</label><textarea id="clave" rows="4" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Pega aquí el código"></textarea><button onclick="activar()">Activar</button>${renovar?'<button class="s" onclick="abrir()">Cancelar</button>':""}`)}
function pedirCodigo(){location.href="https://wa.me/?text="+encodeURIComponent("Hola, solicito el código de activación de Finanzas del Hogar. Mi ID es: "+guion(idNuevo()))}
async function copiar(t){try{await navigator.clipboard.writeText(t);alert("Copiado.")}catch(e){prompt("Copia este texto:",t)}}
async function activar(){const c=$("clave").value.replace(/\s+/g,""),r=await licencia(c);
 if(r.st!=="ok")return alert(r.st==="otro"?"Ese código es de otro teléfono.":r.st==="vencido"?"Ese código ya venció.":"Código no válido. Cópialo completo.");
 pon("finanzas-licencia",c);alert("✅ Acceso activado para "+r.n+(r.e?". Vence el "+fecha(r.e):". Sin vencimiento"));entrar()}

// Face ID / huella mediante WebAuthn. El rostro lo comprueba el teléfono; la app nunca lo ve.
const azar=()=>crypto.getRandomValues(new Uint8Array(32));
const verificado=a=>(new Uint8Array(a)[32]&4)!==0;
async function activarRostro(){if(!window.PublicKeyCredential)return alert("Este teléfono o navegador no permite usar Face ID aquí.");
 try{const c=await navigator.credentials.create({publicKey:{challenge:azar(),rp:{name:"Finanzas del Hogar"},user:{id:azar(),name:"Finanzas del Hogar",displayName:"Finanzas del Hogar"},pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required"},timeout:60000}});
  pon("finanzas-rostro",b64(c.rawId));localStorage.removeItem("finanzas-pin");alert("Listo. La app pedirá Face ID o huella para entrar.");render()}
 catch(e){alert("No se activó. Comprueba que Face ID y el código del teléfono estén configurados.")}}
async function pedirRostro(){try{const c=await navigator.credentials.get({publicKey:{challenge:azar(),allowCredentials:[{type:"public-key",id:bin(lee("finanzas-rostro"))}],userVerification:"required",timeout:60000}});
  if(!verificado(c.response.authenticatorData))throw 0;return true}catch(e){return false}}
async function entrarRostro(){if(await pedirRostro())abrir();else alert("No se pudo verificar. Inténtalo de nuevo.")}
async function quitarRostro(){if(await pedirRostro()){localStorage.removeItem("finanzas-rostro");render()}}
const bloqueable=()=>lee("finanzas-rostro")||lee("finanzas-pin");

function pantallaPin(){if(lee("finanzas-rostro"))return puerta(`<h2>🔒 Finanzas del Hogar</h2><button onclick="entrarRostro()">Entrar con Face ID o huella</button><button class="s" onclick="olvide()">No puedo entrar</button>`);
 puerta(`<h2>🔒 Ingresa tu contraseña</h2><input id="pin" class="secreto" type="text" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"><button onclick="probarPin()">Entrar</button><button class="s" onclick="olvide()">Olvidé mi contraseña</button>`)}
async function probarPin(){const [sal,h]=lee("finanzas-pin").split(".");if(await huella($("pin").value,sal)===h)return abrir();$("pin").value="";alert("Contraseña incorrecta.")}
function olvide(){if(prompt("Se BORRARÁN tus movimientos y ajustes de este teléfono. Solo podrás recuperarlos con un respaldo. Escribe BORRAR para continuar.")!=="BORRAR")return;localStorage.removeItem(K);localStorage.removeItem("finanzas-pin");localStorage.removeItem("finanzas-rostro");location.reload()}
async function guardarPin(){const p=$("npin").value;if(p.length<4)return alert("Usa al menos 4 letras o números.");if(p!==$("npin2").value)return alert("Las contraseñas no coinciden.");
 const sal=b64(crypto.getRandomValues(new Uint8Array(9)));pon("finanzas-pin",sal+"."+await huella(p,sal));alert("Contraseña activada.");render()}
function quitarPin(){if(confirm("¿Quitar la contraseña?")){localStorage.removeItem("finanzas-pin");render()}}

function seccionSeguridad(sec){const hay=lee("finanzas-pin"),cara=lee("finanzas-rostro");
 let h=sec("🙂 Face ID o huella",cara?`<p>Activado: solo se entra verificando en este teléfono.</p><button class="s" onclick="quitarRostro()">Desactivar</button>`:`<small>Sustituye a la contraseña. Si falla el rostro, el teléfono puede pedir su código.</small><button onclick="activarRostro()">Activar Face ID o huella</button>`);
 if(!cara)h+=sec("🔒 Contraseña de entrada",hay?`<p>La contraseña está activada.</p><button class="s" onclick="quitarPin()">Quitar contraseña</button>`:
  `<label>Contraseña o PIN nuevo (4 a 20 caracteres)</label><input id="npin" class="secreto" type="text" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"><label>Repítela</label><input id="npin2" class="secreto" type="text" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"><button onclick="guardarPin()">Activar contraseña</button>`);
 h+=sec("🔑 Mi acceso",LIC.st==="ok"?`<p>${esc(LIC.n)} · ${LIC.e?"vence el "+fecha(LIC.e):"sin vencimiento"}</p><small>ID: ${guion(idNuevo())}</small><button class="s" onclick="pantallaActivar(true)">Ingresar código de renovación</button>`:`<p>Activado, sin vencimiento.</p>`);
 return h}
async function entrar(){const c=lee("finanzas-licencia");LIC=c?await licencia(c):{};if(LIC.st!=="ok"&&!await valida(lee("finanzas-activacion"),equipo()))return pantallaActivar();render();bloqueable()?pantallaPin():abrir()}
let oculto=0;document.addEventListener("visibilitychange",()=>{if(document.hidden)oculto=Date.now();else if(oculto&&Date.now()-oculto>60000&&bloqueable()&&!document.body.classList.contains("bloqueado"))pantallaPin()});
document.body.classList.add("bloqueado");entrar();
