(function(){
var s=document.currentScript,seller=s.getAttribute('data-seller'),app=s.getAttribute('data-app')||document.title,base=new URL('./',s.src).href,KEY='raptor_link_'+seller;
function api(b){return fetch(base+'api/wl',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json()})}
function popup(q,done,closed){
 q.app=app;q.origin=location.origin;
 var w=window.open(base+'?'+new URLSearchParams(q),'raptorpay','width=420,height=680');
 if(!w){alert('Please allow popups');return}
 function on(e){if(e.source!==w||e.origin!==new URL(base).origin||!e.data||e.data.source!=='raptorpay')return;removeEventListener('message',on);clearInterval(t);done(e.data);w.close();window.focus();if(closed)closed()}
 addEventListener('message',on);
 var t=setInterval(function(){if(w.closed){clearInterval(t);removeEventListener('message',on);if(closed)closed()}},800)}
window.RaptorPay={
 connect:function(done){popup({wc:seller},function(d){localStorage.setItem(KEY,d.token);if(done)done()})},
 balance:function(){var t=localStorage.getItem(KEY);return t?api({action:'balance',token:t}).then(function(r){if(r.ok)return r.balance;if(r.error==='Not linked')localStorage.removeItem(KEY);return null}):Promise.resolve(null)},
 unlink:function(){var t=localStorage.getItem(KEY);localStorage.removeItem(KEY);return t?api({action:'disconnect',token:t}):Promise.resolve()},
 open:function(o){popup({wp:seller,amt:o.amount,item:o.item||'Payment',oid:o.orderId||'ORD-'+Date.now()},function(d){if(o.onSuccess)o.onSuccess(d)},o.onClose)}
};
})();
