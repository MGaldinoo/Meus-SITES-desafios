// cada foto tem o nome do id do prato em js/config.js
const FOTOS = Object.fromEntries([...CARDAPIO.flatMap(c => c.itens.map(i => i.id)), 'h-strogonoff', 'h-peixe'].map(id => [id, `fotos/${id}.webp`]));
{
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rs=v=>'R$ '+v.toFixed(2).replace('.',',');
const KEY='bella-marmita-2', FIELDS=['nome','cel','end','num','ref','troco'];
const TODOS=CARDAPIO.flatMap(c=>c.itens),P=id=>TODOS.find(p=>p.id===id);
const mar=p=>p.tipo==='monta'||p.tipo==='pronta',abreTela=p=>!!p.tipo;
let S={cart:[],form:{},pay:'',d:null,ped:null,chave:''};
const nova=id=>({id,q:1,talher:'',feijao:'',acomp:[],acompTxt:'',obs:'',ed:-1});
const unit=l=>P(l.id).preco+(l.talher==='sim'?TALHER:0);
const sub=()=>S.cart.reduce((a,l)=>a+unit(l)*l.q,0),total=()=>sub()+LOJA.taxaEntrega,qtd=()=>S.cart.reduce((a,l)=>a+l.q,0);
function acomps(l){const p=P(l.id);if(p.tipo==='pronta')return p.vem;if(p.tipo==='feijao')return[l.feijao];if(p.tipo!=='monta')return[];
  return['Arroz','Feijão: '+l.feijao.replace(/^feijão\s+/i,''),...l.acomp,...l.acompTxt.split(/,|;|\n/).map(s=>s.trim()).filter(Boolean)]}
function save(){try{localStorage.setItem(KEY,JSON.stringify({...S,d:null}))}catch(e){}}

/* ---------- cardápio ---------- */
$('capa').style.backgroundImage=`url(${FOTOS['h-strogonoff']})`;if(FOTOS.semStrog)delete FOTOS['h-strogonoff'];
if(SRV&&!LOJA.aberta){$('fechada').hidden=false;$('fechada').textContent='Fechado agora'+(LOJA.horario?`. ${LOJA.horario}`:'')}
$('onde').textContent=LOJA.local;$('minimo').textContent=LOJA.minimo?`Pedido mínimo ${rs(LOJA.minimo)}`:'';
const CATS=[{nome:'Mais vendidos',itens:TODOS.filter(p=>p.top).sort((a,b)=>a.top-b.top)},...CARDAPIO].filter(c=>c.itens.length);
const linha=p=>`<article class="row"><div>${p.top?`<span class="top">${p.top}º mais vendido</span>`:''}<h3>${esc(p.nome)}</h3>${p.desc?`<p>${esc(p.desc)}</p>`:''}<b>${abreTela(p)?'<small>a partir de</small> ':''}${rs(p.preco)}</b></div><div class="pic"><img src="${FOTOS[p.id]}" alt="" loading="lazy"></div><button class="abre" type="button" data-ver="${p.id}" aria-label="Ver ${esc(p.nome)}"></button><button class="mais" type="button" data-mais="${p.id}" aria-label="Adicionar ${esc(p.nome)}">+</button></article>`;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function lista(){const q=norm($('q').value.trim());
  const L=(q?[{nome:'Resultado da busca',itens:TODOS.filter(p=>norm(p.nome+' '+(p.desc||'')).includes(q))}]:CATS);
  $('lista').innerHTML=L.map((c,i)=>`<section class="cat" id="c${i}"><h2>${esc(c.nome)}</h2><div class="rows">${c.itens.map(linha).join('')||'<p style="padding:20px 0">Nenhum item com esse nome.</p>'}</div></section>`).join('');conta()}
const bot=CATS.map((c,i)=>`<button type="button" data-c="${i}">${esc(c.nome)}</button>`).join('');$('tabs').innerHTML=bot;$('menu').innerHTML=bot;
function conta(){document.querySelectorAll('.mais').forEach(b=>{const n=S.cart.filter(l=>l.id===b.dataset.mais).reduce((a,l)=>a+l.q,0);b.textContent=n||'+'})}
const abre=(b,p,v)=>{$(p).hidden=!v;$(b).setAttribute('aria-expanded',v)};
$('lupa').onclick=()=>{const v=$('busca').hidden;abre('lupa','busca',v);abre('ham','menu',false);if(v)$('q').focus();else if($('q').value){$('q').value='';lista()}};
$('ham').onclick=()=>{abre('ham','menu',$('menu').hidden);abre('lupa','busca',false)};
$('q').oninput=lista;
const nav=document.querySelector('.nav');
nav.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;abre('ham','menu',false);if($('q').value){$('q').value='';abre('lupa','busca',false);lista()}
  scrollTo({top:$('c'+b.dataset.c).getBoundingClientRect().top+scrollY-64,behavior:'smooth'})});
let ativa=-1;
function espia(){if($('v-cardapio').hidden||$('q').value)return;let k=0;CATS.forEach((c,i)=>{const e=$('c'+i);if(e&&e.getBoundingClientRect().top<120)k=i});
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4&&scrollY>50)k=CATS.length-1;
  if(k===ativa)return;ativa=k;[...$('tabs').children].forEach((b,i)=>b.setAttribute('aria-current',i===k));const b=$('tabs').children[k];$('tabs').scrollTo({left:b.offsetLeft-$('tabs').offsetLeft-40,behavior:'smooth'})}
addEventListener('scroll',espia,{passive:true});
$('lista').onclick=e=>{const v=e.target.closest('[data-ver]'),m=e.target.closest('[data-mais]'),id=v?v.dataset.ver:m&&m.dataset.mais;if(!id)return;
  if(v||abreTela(P(id))){S.d=nova(id);go('produto')}
  else{const l=S.cart.find(l=>l.id===id&&!l.obs);if(l)l.q++;else S.cart.push(nova(id));cart()}};

/* ---------- tela do produto ---------- */
const grupo=(id,t,s,ob,c)=>`<fieldset class="grupo" id="g-${id}"><legend><span class="gh"><span><b>${t}</b><small>${s}</small></span>${ob?'<span class="ob">Obrigatório</span>':''}</span></legend>${c}<p class="err" id="er-${id}" role="alert"></p></fieldset>`;
const op=(tp,n,v,t,x)=>`<label class="chip"><input type="${tp}" name="${n}" value="${esc(v)}"><span>${t}${x?`<small>+ ${x}</small>`:''}</span></label>`;
function produto(){const d=S.d,p=P(d.id);let h=`<div class="foto"><img src="${FOTOS[{'m-strogonoff':'h-strogonoff','m-peixe':'h-peixe'}[p.id]]||FOTOS[p.id]}" alt="${esc(p.nome)}"${mar(p)?'':' style="object-fit:contain"'}><button class="volta" type="button" id="volta" aria-label="Voltar"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button></div><div class="info"><h1>${esc(p.nome)}</h1>${p.desc?`<p>${esc(p.desc)}</p>`:''}<b>${rs(p.preco)}</b></div>`;
  if(mar(p))h+=grupo('talher','Deseja talher?','Selecione 1',1,op('radio','talher','nao','Não, obrigado!')+op('radio','talher','sim','Sim, obrigado!',rs(TALHER)));
  if(p.tipo==='monta'||p.tipo==='feijao')h+=grupo('feijao','Escolha seu feijão',FEIJOES.length?'Selecione 1':'Escreva qual você prefere',1,FEIJOES.length?FEIJOES.map(f=>op('radio','feijao',f,esc(f))).join(''):'<input type="text" name="feijao" id="i-feijao" maxlength="40" aria-label="Qual feijão">');
  if(p.tipo==='monta')h+=grupo('acomp','Escolha os acompanhamentos',`Até ${MAX_ACOMP}`+(ACOMPANHAMENTOS.length?'':', separados por vírgula'),0,ACOMPANHAMENTOS.length?ACOMPANHAMENTOS.map(f=>op('checkbox','acomp',f,esc(f))).join(''):'<input type="text" name="acompTxt" id="i-acomp" maxlength="100" aria-label="Quais acompanhamentos">');
  h+=`<div class="grupo"><label class="f" for="obs">Observação<textarea id="obs" name="obs" maxlength="200" placeholder="Quer tirar algo? Tem alergia? Escreva aqui."></textarea></label></div><div class="pe"><div><span class="qt"><button type="button" id="q-" aria-label="Diminuir">−</button><b id="qn"></b><button type="button" id="q+" aria-label="Aumentar">+</button></span><button class="main" type="submit" id="add"></button></div></div>`;
  $('fp').innerHTML=h;const f=$('fp').elements;
  for(const e of f){if(e.type==='radio')e.checked=d[e.name]===e.value;else if(e.type==='checkbox')e.checked=d.acomp.includes(e.value);else if(e.name)e.value=d[e.name]}
  $('volta').onclick=()=>{S.d=null;go(d.ed>=0?'entrega':'cardapio')};
  $('q-').onclick=()=>{d.q=Math.max(1,d.q-1);pUi()};$('q+').onclick=()=>{d.q=Math.min(50,d.q+1);pUi()};pUi()}
function pUi(){const d=S.d;$('qn').textContent=d.q;$('q-').disabled=d.q<2;$('add').textContent=(d.ed>=0?'Salvar ':'Adicionar ')+rs(unit(d)*d.q);
  document.querySelectorAll('[name=acomp]').forEach(e=>e.disabled=!e.checked&&d.acomp.length>=MAX_ACOMP)}
$('fp').addEventListener('input',e=>{const t=e.target,d=S.d;if(!d||!t.name)return;
  if(t.type==='checkbox')d.acomp=t.checked?[...d.acomp,t.value]:d.acomp.filter(v=>v!==t.value);else d[t.name]=t.value;
  const g=t.closest('fieldset');if(g)g.querySelector('.err').textContent='';pUi()});
$('fp').addEventListener('submit',e=>{e.preventDefault();const d=S.d,p=P(d.id);
  const er=(g,t)=>{$('er-'+g).textContent=t;$('g-'+g).scrollIntoView({block:'center'});const i=$('g-'+g).querySelector('input');i.focus({preventScroll:true})};
  if(mar(p)&&!d.talher)return er('talher','Escolha se quer talher.');
  if($('g-feijao')&&!d.feijao.trim())return er('feijao','Diga qual feijão você quer.');
  if(p.tipo==='monta'&&d.acompTxt.split(/,|;|\n/).filter(s=>s.trim()).length>MAX_ACOMP)return er('acomp',`São até ${MAX_ACOMP} acompanhamentos.`);
  const {ed,...l}=d,j=x=>JSON.stringify({...x,q:0,ed:0});
  if(ed>=0&&S.cart[ed])S.cart[ed]={...l,ed:-1};else{const ig=S.cart.find(x=>j(x)===j(l));if(ig)ig.q+=l.q;else S.cart.push({...l,ed:-1})}
  S.d=null;cart();go(ed>=0?'entrega':'cardapio')});

/* ---------- sacola e entrega ---------- */
$('pays').innerHTML=PAGAMENTOS.map(p=>`<label class="chip"><input type="radio" name="pay" id="p-${p.id}" value="${p.id}"><span>${p.nome}<small>${p.sub}</small></span></label>`).join('');
function cart(){
  $('cart').innerHTML=S.cart.length?S.cart.map((l,i)=>{const p=P(l.id),a=acomps(l).concat(mar(p)?[l.talher==='sim'?'Com talher':'Sem talher']:[]);
    return`<div class="item"><img src="${FOTOS[l.id]}" alt=""><div><h3>${esc(p.nome)}</h3>${a.length?`<p>${esc(a.join(', '))}</p>`:''}${l.obs.trim()?`<p><b>Obs.:</b> ${esc(l.obs)}</p>`:''}<div class="ib"><span class="qt"><button type="button" data-a="-" data-i="${i}" aria-label="Tirar um">−</button><b>${l.q}</b><button type="button" data-a="+" data-i="${i}" aria-label="Mais um">+</button></span><b>${rs(unit(l)*l.q)}</b></div><button class="plain" type="button" data-a="ed" data-i="${i}">Editar</button><button class="plain" type="button" data-a="rm" data-i="${i}">Remover</button></div></div>`}).join('')+(LOJA.taxaEntrega?`<div class="tx"><span>Entrega</span><b>${rs(LOJA.taxaEntrega)}</b></div>`:'')+`<div class="tot"><span>Total</span><span>${rs(total())}</span></div>`:'<p style="margin-top:12px">A sacola está vazia. Escolha algo no cardápio.</p>';
  barra();conta();save()}
function barra(){const n=qtd();$('barra').hidden=!n||$('v-cardapio').hidden;$('bq').textContent=n+(n>1?' itens':' item');$('bt').textContent=rs(sub())}
$('ver').onclick=()=>go('entrega');
$('cart').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,a=b.dataset.a,l=S.cart[i];
  if(a==='+')l.q++;if(a==='rm'||(a==='-'&&--l.q<1))S.cart.splice(i,1);if(a==='ed'){S.d={...l,acomp:[...l.acomp],ed:i};return go('produto')}$('e2').textContent='';cart()};
$('mais').onclick=()=>go('cardapio');
const fone=v=>{let d=v.replace(/\D/g,'');if(d.length>11&&d.startsWith('55'))d=d.slice(2);d=d.slice(0,11);if(d.length<3)return d;const k=d.length>10?7:6;return `(${d.slice(0,2)}) ${d.slice(2,k)}${d.length>6?'-'+d.slice(k):''}`};
$('fe').addEventListener('input',e=>{const t=e.target;t.classList.remove('bad');
  if(t.name==='pay'){S.pay=t.value;payUi()}
  else{if(t.id==='cel'&&t.selectionStart===t.value.length)t.value=fone(t.value);S.form[t.id]=t.value}
  $('e2').textContent='';save()});
function payUi(){$('ltroco').hidden=S.pay!=='dinheiro';if(S.pay&&$('p-'+S.pay))$('p-'+S.pay).checked=true}
const num=v=>{v=String(v||'').replace(/[^\d.,]/g,'');if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');return parseFloat(v)||0};

function falha(){
  const F=S.form,need={nome:'seu nome',cel:'o celular com DDD',end:'o endereço',num:'o número da casa'};
  if(!S.cart.length)return['','A sacola está vazia. Escolha algo no cardápio.'];
  if(sub()<LOJA.minimo)return['',`O pedido mínimo é ${rs(LOJA.minimo)}. Faltam ${rs(LOJA.minimo-sub())}.`];
  for(const k in need){const v=(F[k]||'').trim();if(!v||(k==='cel'&&v.replace(/\D/g,'').length<10))return[k,`Preencha ${need[k]}.`]}
  if(!S.pay)return['','Escolha a forma de pagamento.'];
  if(S.pay==='dinheiro'&&(F.troco||'').trim()&&num(F.troco)<total())return['troco',`O troco precisa ser para um valor a partir de ${rs(total())}.`];
}
$('fe').addEventListener('submit',e=>{e.preventDefault();const f=falha();
  if(f){$('e2').textContent=f[1];if(f[0]){$(f[0]).classList.add('bad');$(f[0]).focus()}return}
  if(SRV)envia2();else{go('pronto');if(HOSP&&!(S.pay==='pix'&&LOJA.pixChave))linkNota().then(n=>{location.href=waUrl(n)})}});


/* ---------- notinha: as mesmas linhas vão para a tela, o PDF e o WhatsApp ---------- */
const COLS=LOJA.papel===58?28:37;
const limpo=s=>String(s).normalize('NFC').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\s+/g,' ').replace(/[^\x20-\x7e\xa0-\xff]/g,'').trim();
function quebra(t){const out=[];let l='';
  for(let w of limpo(t).split(' ')){while(w.length>COLS){if(l){out.push(l);l=''}out.push(w.slice(0,COLS));w=w.slice(COLS)}
    if((l+' '+w).trim().length>COLS){out.push(l);l=w}else l=(l+' '+w).trim()}
  out.push(l);return out}
function pagto(){const p=PAGAMENTOS.find(p=>p.id===S.pay);let t=p.nome+(p.id==='pix'?'':' na entrega')+' - '+rs(total());
  if(p.id==='dinheiro'&&num(S.form.troco)>total())t+=` (troco para ${rs(num(S.form.troco))})`;return t}

/* a notinha viaja dentro do próprio link (depois do #), sem servidor: a loja toca e abre o PDF */
let NOTA=null;const HOSP=/^https?:$/.test(location.protocol)&&!window.claude;
const flui=async(b,T)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
async function linkNota(){const cru=new TextEncoder().encode(linhas().map(l=>(l.b?'*':' ')+l.t).join('\n'));let k='0',b=cru;try{b=await flui(cru,CompressionStream);k='1'}catch(e){}
  return location.origin+location.pathname+'#nota='+k+btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function leNota(h){let b=Uint8Array.from(atob(h.slice(1).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));if(b.length>9000)throw 0;if(h[0]==='1')b=await flui(b,DecompressionStream);
  if(b.length>40000)throw 0;return new TextDecoder().decode(b).split('\n').map(l=>l[0]==='*'?{t:l.slice(1),b:1}:{t:l.slice(1)})}
async function mostraNota(h){for(const k of['cardapio','produto','entrega','pronto'])$('v-'+k).hidden=true;$('barra').hidden=true;$('v-nota').hidden=false;document.body.classList.add('nota');
  try{NOTA=await leNota(h);const i=NOTA.findIndex(l=>l.t==='NOME DO CLIENTE');$('nt').textContent='Pedido de '+(NOTA[i+1]?.t||'cliente');$('npaper').innerHTML=NOTA.map(l=>l.b?`<b>${esc(l.t)}</b>`:esc(l.t)).join('\n')}
  catch(e){NOTA=null;$('nt').textContent='Não consegui abrir esta notinha';$('nmsg').textContent='O link chegou incompleto. O pedido está escrito na mensagem do WhatsApp.';$('npdf').hidden=$('nimp').hidden=true}}
$('npdf').onclick=()=>{const u=URL.createObjectURL(fazPdf()),a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(u),6e5)};
$('nimp').onclick=()=>window.print();
const waUrl=n=>`https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent('Olá! Quero fazer este pedido:\n\n'+texto()+(n?'\n\nNotinha em PDF para imprimir:\n'+n:''))}`;
function linhas(){
  if(NOTA)return NOTA;
  if(S.ped)return S.ped.linhas;
  const L=[],F=S.form,campo=(k,v)=>{L.push({t:k,b:1});quebra(v||'-').forEach(t=>L.push({t}))},risco=()=>L.push({t:'-'.repeat(COLS)}),li=x=>quebra('- '+x).forEach(t=>L.push({t}));
  const n=limpo(LOJA.nome).toUpperCase();L.push({t:' '.repeat(Math.max(0,(COLS-n.length)>>1))+n,b:1});risco();
  campo('NOME DO CLIENTE',F.nome);campo('CELULAR',F.cel);campo('ENDEREÇO',F.end);campo('NÚMERO DA CASA',F.num);campo('PONTO DE REFERÊNCIA',F.ref);campo('FORMA DE PAGAMENTO',pagto());
  for(const l of S.cart.filter(l=>mar(P(l.id)))){risco();campo('MARMITA',`${l.q}x ${P(l.id).nome}`);L.push({t:'ACOMPANHA',b:1});
    acomps(l).concat(l.talher==='sim'?'Com talher':'Sem talher').forEach(li);campo('OBSERVAÇÃO',l.obs.trim()||'Nenhuma')}
  const o=S.cart.filter(l=>!mar(P(l.id)));if(o.length){risco();L.push({t:'OUTROS ITENS',b:1});o.forEach(l=>{quebra(`${l.q}x ${P(l.id).nome}${l.feijao?' ('+l.feijao+')':''}`).forEach(t=>L.push({t}));if(l.obs.trim())quebra('  Obs.: '+l.obs).forEach(t=>L.push({t}))})}
  risco();return L}
function fazPdf(){
  const W=LOJA.papel,L=linhas(),pt=W===58?8:9,lh=pt*.3528*1.25,mx=(W-COLS*pt*.6*.3528)/2,H=Math.max(W+1,L.length*lh+14);
  const d=new window.jspdf.jsPDF({unit:'mm',format:[W,H],orientation:'portrait'});
  d.setFontSize(pt);L.forEach((l,i)=>{d.setFont('courier',l.b?'bold':'normal');d.text(l.t,mx,8+i*lh)});
  return d.output('blob')}
const arquivo=()=>'Pedido '+(limpo(S.form.nome||'').replace(/[^\p{L}\d ]/gu,'').trim()||'Bella Marmita')+'.pdf';
const texto=()=>linhas().map(l=>l.b?`*${l.t.trim()}*`:l.t).join('\n');

/* ---------- Pix copia e cola (padrão BR Code) ---------- */
function pix(v){
  const f=(i,s)=>i+String(s.length).padStart(2,'0')+s,ap=(s,n)=>s.normalize('NFD').replace(/[^\x20-\x7e]/g,'').slice(0,n);
  const p=f('00','01')+f('26',f('00','br.gov.bcb.pix')+f('01',LOJA.pixChave))+f('52','0000')+f('53','986')+f('54',v.toFixed(2))+f('58','BR')+f('59',ap(LOJA.pixNome,25))+f('60',ap(LOJA.pixCidade,15))+f('62',f('05','***'))+'6304';
  let c=0xffff;for(const ch of p){c^=ch.charCodeAt(0)<<8;for(let i=0;i<8;i++)c=(c&0x8000?c<<1^0x1021:c<<1)&0xffff}
  return p+c.toString(16).toUpperCase().padStart(4,'0')}

let dl=null,envia=false;
const temPdf=()=>!!window.jspdf;
try{envia=!window.claude&&temPdf()&&!!navigator.canShare&&navigator.canShare({files:[new File([new Blob(['a'])],'a.pdf',{type:'application/pdf'})]})}catch(e){}
function botoes(){
  const baixa=temPdf()&&(dl||!window.claude);
  $('share').hidden=!envia;$('pdf').hidden=!baixa;$('share').classList.remove('main');$('pdf').classList.remove('main');$('wa').classList.add('main');
  $('how').textContent=HOSP?'O WhatsApp abre com o pedido completo e a notinha em PDF. É só tocar em enviar.':'O WhatsApp abre com o pedido completo. É só tocar em enviar.';
}
function pronto(){
  $('msg').textContent='';$('paper').innerHTML=linhas().map(l=>l.b?`<b>${esc(l.t)}</b>`:esc(l.t)).join('\n');
  $('wa').href=waUrl('');if(HOSP&&!S.ped)linkNota().then(n=>{if(!S.ped)$('wa').href=waUrl(n)});
  const tt=S.ped?S.ped.total:total(),isPix=(S.ped?S.ped.pagamento:S.pay)==='pix',ok=isPix&&(S.ped?S.ped.pix:LOJA.pixChave);$('pix').hidden=!isPix;$('qr').hidden=$('copypix').hidden=$('pixcode').hidden=!ok;
  if(ok){const c=S.ped?S.ped.pix:pix(tt);$('pixcode').textContent=c;$('pixtxt').textContent='Depois de pagar, envie o comprovante na mesma conversa.';
    $('qr').hidden=!window.qrcode;if(window.qrcode){const q=qrcode(0,'M');q.addData(c);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:4,scalable:true})}}
  else $('pixtxt').textContent=`Valor: ${rs(tt)}. A loja envia a chave Pix pelo WhatsApp.`;
  botoes();
  if(S.ped){$('hc').textContent=LOJA.whatsapp?(SRV.robo?'Receba os avisos no WhatsApp':'Fale com a loja'):'Sua notinha';$('how').textContent=LOJA.whatsapp&&SRV.robo?'Toque no botão e envie a mensagem que já vai escrita. O robô avisa cada etapa por lá.':'O pedido já está com a loja. Esta tela mostra cada etapa.';$('wa').hidden=!LOJA.whatsapp;$('wa').textContent='Acompanhar pelo WhatsApp';$('wa').classList.add('main');$('share').hidden=true;$('pdf').classList.remove('main');$('copy').hidden=$('editar').hidden=true;$('wa').href=`https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent('Quero acompanhar o pedido '+S.ped.n+'-'+S.ped.codigo)}`;etapa();segue()}
}
$('share').onclick=async()=>{try{await navigator.share({files:[new File([fazPdf()],arquivo(),{type:'application/pdf'})]})}
  catch(e){if(e.name!=='AbortError'){envia=false;botoes();$('msg').textContent='Este navegador não deixou anexar direto. Use os botões abaixo.'}}};
$('pdf').onclick=async()=>{const b=fazPdf();
  try{if(dl)await dl.save({filename:arquivo(),data:b});else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=arquivo();a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}$('msg').textContent='PDF pronto. Agora abra o WhatsApp e anexe o arquivo.'}
  catch(e){$('msg').textContent='O PDF não foi salvo. Tente de novo ou envie o pedido escrito.'}};
const copia=async(t,ok)=>{try{await navigator.clipboard.writeText(t);$('msg').textContent=ok}catch(e){$('msg').textContent='Não deu para copiar. Selecione o texto e copie.'}};
$('copy').onclick=()=>copia(texto(),'Pedido copiado.');
$('copypix').onclick=async()=>{await copia($('pixcode').textContent,'');$('copypix').textContent=$('msg').textContent?'Selecione o código acima':'Código copiado'};

$('meu').onclick=()=>go('pronto');
/* ---------- com servidor: o pedido vai direto para o painel ---------- */
const novaChave=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
async function envia2(){const b=$('fe').querySelector('[type=submit]');b.disabled=true;b.textContent='Enviando...';$('e2').textContent='';S.chave=S.chave||novaChave();save();
  try{const r=await fetch('/api/pedido',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chave:S.chave,cliente:S.form,itens:S.cart,pagamento:S.pay,troco:S.pay==='dinheiro'?num(S.form.troco):0,total:total()})}),j=await r.json();
    if(!r.ok){S.chave='';throw Error(j.erro)}
    S.ped={...j,status:'novo',pago:false};S.chave='';S.cart=[];S.form.troco='';$('troco').value='';cart();go('pronto')}
  catch(e){$('e2').textContent=e instanceof TypeError||e instanceof SyntaxError?'Sem conexão. Toque em finalizar de novo: o pedido não vai duplicar.':e.message}
  b.disabled=false;b.textContent='Finalizar pedido';save()}
const ETAPA={novo:'Pedido enviado. Aguardando a loja confirmar.',preparo:'Confirmado. Seu pedido está em preparo.',saiu:'Saiu para entrega.',entregue:'Pedido entregue. Bom apetite!',cancelado:'A loja cancelou este pedido.'};
function etapa(){const p=S.ped;if(!p)return;$('ht').textContent='Pedido '+p.n;$('etapa').hidden=false;$('etapa').textContent=ETAPA[p.status];$('pix').hidden=p.pagamento!=='pix'||p.pago||p.status==='cancelado'}
async function segue(){if(!S.ped||$('v-pronto').hidden||document.hidden)return;try{const r=await fetch('/api/pedido/'+S.ped.token);if(r.ok){Object.assign(S.ped,await r.json());etapa();save()}}catch(e){}}
if(SRV)setInterval(segue,10000);
$('editar').onclick=()=>go('entrega');
$('novo').onclick=()=>{S.cart=[];S.ped=null;S.d=null;S.pay='';S.form.troco='';$('troco').value='';document.querySelectorAll('[name=pay]').forEach(e=>e.checked=false);payUi();cart();go('cardapio')};

/* ---------- telas ---------- */
let y0=0,atual='';
function go(v){if(location.hash==='#'+v)show();else location.hash=v}
function show(){if(location.hash.startsWith('#nota='))return void mostraNota(location.hash.slice(6));if(NOTA||document.body.classList.contains('nota')){NOTA=null;$('v-nota').hidden=true;document.body.classList.remove('nota')}let v=location.hash.slice(1);if(!['cardapio','produto','entrega','pronto'].includes(v))v='cardapio';if(v==='pronto'&&!S.ped&&falha())v='entrega';if(v==='produto'&&!S.d)v='cardapio';
  if(atual==='cardapio')y0=y;for(const k of['cardapio','produto','entrega','pronto'])$('v-'+k).hidden=k!==v;
  if(v==='produto')produto();if(v==='pronto')pronto();$('meu').hidden=!S.ped;if(S.ped)$('meu').textContent='Acompanhar o pedido '+S.ped.n;barra();if(v!==atual||v!=='cardapio')scrollTo(0,v==='cardapio'?y0:0);atual=v;espia()}
let y=0;addEventListener('scroll',()=>{if(atual==='cardapio'&&!$('v-cardapio').hidden)y=scrollY},{passive:true});
addEventListener('hashchange',show);
function start(o){
  if(!o||!Array.isArray(o.cart))try{o=JSON.parse(localStorage.getItem(KEY))}catch(e){o=null}
  const ok=l=>l&&P(l.id)&&l.q>0,ar=l=>{const n=nova(l.id);for(const k in n)if(typeof l[k]===typeof n[k]&&k!=='acomp')n[k]=l[k];if(Array.isArray(l.acomp))n.acomp=l.acomp.map(String);n.q=Math.floor(n.q);return n};
  if(o)S={cart:(o.cart||[]).filter(ok).map(ar),form:o.form||{},pay:PAGAMENTOS.some(p=>p.id===o.pay)?o.pay:'',d:ok(o.d)?ar(o.d):null,ped:SRV&&o.ped&&Array.isArray(o.ped.linhas)?o.ped:null,chave:String(o.chave||'')};
  FIELDS.forEach(k=>$(k).value=S.form[k]||'');payUi();lista();cart();show()}
$('fone').textContent=LOJA.whatsapp?'WhatsApp '+fone(LOJA.whatsapp):'Bella Marmita, '+LOJA.local;
const hot=window.claude?.hot;hot?.snapshot?.(()=>S);
if(hot?.ready)hot.ready(start);else start(hot?.data);
if(window.claude?.use)claude.use('downloads').then(d=>{dl=d;if(!$('v-pronto').hidden)botoes()}).catch(()=>{});
}
