'use strict';
const $=id=>document.getElementById(id);
const inr=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
const num=new Intl.NumberFormat('en-IN',{maximumFractionDigits:0});
let unit='years',view='yearly';
const presets={home:{amount:5000000,rate:8.5,years:20,fee:0.5},car:{amount:800000,rate:9.5,years:7,fee:1},personal:{amount:500000,rate:12,years:5,fee:2},education:{amount:1500000,rate:10.5,years:10,fee:1}};
function words(v){if(v>=10000000)return '≈ ₹'+(v/10000000).toFixed(2)+' Crore';if(v>=100000)return '≈ ₹'+(v/100000).toFixed(2)+' Lakh';if(v>=1000)return '≈ ₹'+(v/1000).toFixed(1)+' Thousand';return '';}
function clamp(v,min,max){return Math.min(max,Math.max(min,isFinite(v)?v:min));}
function schedule(P,r,n,annualPrepay){
  let bal=P,rows=[],totalInterest=0;
  const emi=r>0?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):(n>0?P/n:0);
  for(let m=1;m<=n&&bal>0.005;m++){
    const interest=bal*r;
    let principal=Math.min(bal,emi-interest);
    if(m===n)principal=bal;
    bal-=principal;totalInterest+=interest;
    let extra=0;
    if(annualPrepay>0&&m%12===0&&bal>0){extra=Math.min(bal,annualPrepay);bal-=extra;principal+=extra;}
    rows.push({m,emi:principal+interest,principal,interest,bal:Math.max(0,bal)});
  }
  return {emi,rows,totalInterest,months:rows.length};
}
function payoffDate(months){const d=new Date();d.setMonth(d.getMonth()+months);return d.toLocaleDateString('en-IN',{month:'long',year:'numeric'});}
function render(){
  const amount=clamp(parseFloat($('amount').value)||0,0,50000000);
  const down=clamp(parseFloat($('down').value)||0,0,amount);
  const P=Math.max(0,amount-down);
  const annual=clamp(parseFloat($('rate').value)||0,0,24);
  const r=annual/1200;
  let n=unit==='years'?Math.round((parseFloat($('tenure').value)||1)*12):Math.round(parseFloat($('tenure').value)||12);
  n=clamp(n,1,360);
  const feePct=clamp(parseFloat($('fee').value)||0,0,5);
  const base=schedule(P,r,n,0);
  const total=P+base.totalInterest;
  $('amount-words').textContent=words(amount);
  $('emi').textContent=inr.format(base.emi);
  $('emi-sticky').textContent=inr.format(base.emi);
  $('payoff').textContent=P>0?'Payoff by '+payoffDate(base.months)+' • '+base.months+' monthly payments':'';
  $('principal').textContent=inr.format(P);
  $('principal2').textContent=inr.format(P);
  $('interest').textContent=inr.format(base.totalInterest);
  $('total').textContent=inr.format(total);
  $('fee-amount').textContent=inr.format(P*feePct/100);
  $('tenure-out').textContent=(n/12).toFixed(n%12?1:0)+' years ('+n+' mo)';
  const C=2*Math.PI*48,pShare=total>0?P/total:1;
  const dp=$('donut-principal'),di=$('donut-interest');
  dp.style.strokeDasharray=(C*pShare)+' '+C;dp.style.strokeDashoffset='0';
  di.style.strokeDasharray=(C*(1-pShare))+' '+C;di.style.strokeDashoffset=(-C*pShare);
  const prepay=clamp(parseFloat($('prepay').value)||0,0,100000000);
  const withPre=schedule(P,r,n,prepay);
  $('prepay-saved').textContent=inr.format(Math.max(0,base.totalInterest-withPre.totalInterest));
  const saved=base.months-withPre.months;
  $('prepay-tenure').textContent=saved>0?Math.floor(saved/12)+' yrs '+(saved%12)+' mo':'—';
  $('prepay-payoff').textContent=payoffDate(withPre.months);
  const body=$('schedule-body');body.innerHTML='';
  const startYear=new Date().getFullYear();
  if(view==='yearly'){
    for(let y=0;y*12<base.rows.length;y++){
      const chunk=base.rows.slice(y*12,y*12+12);
      const sum=k=>chunk.reduce((a,row)=>a+row[k],0);
      body.insertAdjacentHTML('beforeend','<tr><td>Year '+(y+1)+' ('+(startYear+y+1)+')</td><td>'+num.format(sum('emi'))+'</td><td>'+num.format(sum('principal'))+'</td><td>'+num.format(sum('interest'))+'</td><td>'+num.format(chunk[chunk.length-1].bal)+'</td></tr>');
    }
  }else{
    base.rows.forEach(row=>{body.insertAdjacentHTML('beforeend','<tr><td>Month '+row.m+'</td><td>'+num.format(row.emi)+'</td><td>'+num.format(row.principal)+'</td><td>'+num.format(row.interest)+'</td><td>'+num.format(row.bal)+'</td></tr>');});
  }
}
function sync(input,range){$(input).addEventListener('input',()=>{$(range).value=$(input).value;render();});$(range).addEventListener('input',()=>{$(input).value=$(range).value;render();});}
sync('amount','amount-range');sync('rate','rate-range');sync('tenure','tenure-range');
['down','fee','prepay'].forEach(id=>$(id).addEventListener('input',render));
document.querySelectorAll('.tab').forEach(tab=>tab.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(t=>{t.classList.remove('active');t.setAttribute('aria-selected','false');});
  tab.classList.add('active');tab.setAttribute('aria-selected','true');
  const p=presets[tab.dataset.preset];unit='years';setUnit();
  $('amount').value=p.amount;$('amount-range').value=Math.min(p.amount,20000000);
  $('rate').value=p.rate;$('rate-range').value=p.rate;
  $('tenure').value=p.years;$('tenure-range').value=p.years;
  $('fee').value=p.fee;$('down').value=0;render();
}));
function setUnit(){
  $('unit-years').classList.toggle('active',unit==='years');
  $('unit-months').classList.toggle('active',unit==='months');
  const t=$('tenure'),tr=$('tenure-range');
  if(unit==='years'){t.min=1;t.max=30;tr.min=1;tr.max=30;}else{t.min=12;t.max=360;tr.min=12;tr.max=360;}
}
$('unit-years').addEventListener('click',()=>{if(unit!=='years'){unit='years';$('tenure').value=Math.max(1,Math.round($('tenure').value/12));$('tenure-range').value=$('tenure').value;setUnit();render();}});
$('unit-months').addEventListener('click',()=>{if(unit!=='months'){unit='months';$('tenure').value=Math.round($('tenure').value*12);setUnit();$('tenure-range').value=$('tenure').value;render();}});
$('view-yearly').addEventListener('click',()=>{view='yearly';$('view-yearly').classList.add('active');$('view-monthly').classList.remove('active');render();});
$('view-monthly').addEventListener('click',()=>{view='monthly';$('view-monthly').classList.add('active');$('view-yearly').classList.remove('active');render();});
$('reset').addEventListener('click',()=>document.querySelector('[data-preset=home]').click());
render();
// Maximize Adsterra ads in spacing: stack clean units per slot, add slots between sections, collapse unfilled (no overlap / empty space, mobile-safe).
const adEnhance = () => {
  const slots = Array.from(document.querySelectorAll('aside[aria-label="Advertisement"], .ad, [class*="ad-slot"], [id*="ad-slot"]'));
  const live = slots.filter((s) => s.querySelector('iframe'));
  if (!live.length) return;
  live.forEach((slot) => {
    slot.style.cssText += ';display:flex;flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:center;gap:12px;width:100%;max-width:100%;overflow:hidden;margin:18px auto;padding:0;box-sizing:border-box;min-height:0;';
    const first = slot.querySelector('iframe');
    const target = (Number(first.getAttribute('width')) || 728) >= 600 ? 3 : 2;
    while (slot.querySelectorAll('iframe').length < target) { const c = first.cloneNode(true); c.removeAttribute('id'); slot.appendChild(c); }
    slot.querySelectorAll('iframe').forEach((f) => { const w = Number(f.getAttribute('width')) || 728; const h = Number(f.getAttribute('height')) || 90; f.style.cssText += `;display:block;width:min(${w}px,100%);max-width:100%;height:auto;aspect-ratio:${w}/${h};border:0;margin:0 auto;flex:none;`; });
  });
  if (!document.querySelector('[data-ad-extra]')) {
    const main = document.querySelector('main');
    const secs = main ? Array.from(main.querySelectorAll(':scope > section, :scope > article')) : [];
    let added = 0;
    secs.forEach((sec, i) => { if (added >= 4 || i % 2 !== 1) return; const clone = live[0].cloneNode(true); clone.dataset.adExtra = '1'; clone.removeAttribute('id'); clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); sec.after(clone); added++; });
  }
};
const adCollapse = () => { document.querySelectorAll('aside[aria-label="Advertisement"], .ad, [class*="ad-slot"], [id*="ad-slot"]').forEach((slot) => { let any = false; slot.querySelectorAll('iframe').forEach((f) => { let filled = false; try { const d = f.contentDocument; filled = !!(d && d.body && Array.from(d.body.querySelectorAll('*')).some((el) => { const r = el.getBoundingClientRect(); return r.width > 50 && r.height > 20; })); } catch { filled = true; } if (filled) any = true; else f.style.display = 'none'; }); slot.style.display = any ? 'flex' : 'none'; if (!any) { slot.style.margin = '0 auto'; slot.style.height = '0'; slot.style.minHeight = '0'; } }); };
setTimeout(adEnhance, 1200); setInterval(adEnhance, 5000); setTimeout(adCollapse, 9000); setTimeout(adCollapse, 16000);
