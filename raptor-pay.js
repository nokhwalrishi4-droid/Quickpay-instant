(function(){
var s=document.currentScript,seller=s.getAttribute('data-seller'),base=new URL('./',s.src).href,done={};
window.RaptorPay={open:function(o){o=o||{};
var u=base+'?wp='+encodeURIComponent(seller)+(o.amount?'&amt='+encodeURIComponent(o.amount):'')+'&item='+encodeURIComponent(o.item||'Payment')+'&oid='+encodeURIComponent(o.orderId||'ORD-'+Date.now());
var w=window.open(u,'raptorpay','width=420,height=680');if(!w){location.href=u;return}
function on(e){if(e.source!==w||e.origin!==new URL(base).origin||!e.data||e.data.source!=='raptorpay')return;removeEventListener('message',on);if(o.onSuccess)o.onSuccess(e.data)}
addEventListener('message',on);
var t=setInterval(function(){if(w.closed){clearInterval(t);removeEventListener('message',on);if(o.onClose)o.onClose()}},800)}};
})();
