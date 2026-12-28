(function(){
var d=document,h=d.documentElement,rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
h.classList.remove('no-js');h.classList.add('js');
var hd=d.querySelector('.hd'),b=d.querySelector('.burger'),m=d.querySelector('.mnav');
function onScroll(){if(hd)hd.classList.toggle('solid',scrollY>24)}
addEventListener('scroll',onScroll,{passive:true});onScroll();
var inertEls=d.querySelectorAll('main,footer,.skip');
function setMenu(o){if(!m)return;inertEls.forEach(function(e){o?e.setAttribute('inert',''):e.removeAttribute('inert')});m.classList.toggle('open',o);hd.classList.toggle('open',o);d.body.classList.toggle('lock',o);b.setAttribute('aria-expanded',o);b.textContent=o?'Close':'Menu';if(o){var f=m.querySelector('a');f&&f.focus()}else b.focus()}
if(b)b.addEventListener('click',function(){setMenu(!m.classList.contains('open'))});
d.addEventListener('keydown',function(e){if(!m||!m.classList.contains('open'))return;if(e.key==='Escape')setMenu(false);if(e.key==='Tab'){var f=[b].concat([].slice.call(m.querySelectorAll('a'))),i=f.indexOf(d.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();b.focus()}}});
if(m)m.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});
addEventListener('resize',function(){if(innerWidth>=1100&&m&&m.classList.contains('open'))setMenu(false)});
/* reveal */
var r=d.querySelectorAll('.rv');
if('IntersectionObserver' in window&&!rm){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('v');var t=e.target;setTimeout(function(){t.classList.add('rd')},900);io.unobserve(e.target)}})},{threshold:.1});r.forEach(function(x,i){x.style.setProperty('--dl',(i%3)*.08+'s');io.observe(x)})}else r.forEach(function(x){x.classList.add('v')});
/* slow parallax, desktop only */
var par=d.querySelectorAll('.par');
if(par.length&&!rm){var t=false;addEventListener('scroll',function(){if(t||innerWidth<1100)return;t=true;requestAnimationFrame(function(){par.forEach(function(p){p.style.transform='translateY('+(scrollY*.06)+'px)'});t=false})},{passive:true})}
/* quick-inquiry cards preselect the form's inquiry type */
d.querySelectorAll('a[data-type]').forEach(function(a){a.addEventListener('click',function(){var s=d.getElementById('inquiry_type');if(s)s.value=a.getAttribute('data-type')})});
/* forms */
var ts;
function loadTurnstile(){if(ts)return;ts=d.createElement('script');ts.src='https://challenges.cloudflare.com/turnstile/v0/api.js';ts.async=true;ts.onerror=function(){ts.remove();ts=null};d.head.appendChild(ts)}
d.querySelectorAll('form[data-form]').forEach(function(f){
var msg=f.querySelector('.msg');
function say(t,e){msg.textContent=t;msg.className='msg show'+(e?' err':'')}
f.addEventListener('focusin',loadTurnstile);f.addEventListener('pointerdown',loadTurnstile);
f.addEventListener('submit',function(e){e.preventDefault();
if(f.querySelector('.hp input').value)return;
var bad=[];f.querySelectorAll('[required]').forEach(function(i){var ok=i.type==='checkbox'?i.checked:(i.value.trim()&&(i.type!=='email'||/^\S+@\S+\.\S+$/.test(i.value)));i.setAttribute('aria-invalid',!ok);if(!ok)bad.push(i)});
if(bad.length){say('Please complete the required fields.',1);bad[0].focus();return}
var fd=new FormData(f),token=fd.get('cf-turnstile-response');
if(!token){loadTurnstile();say('Please complete the security check, then submit again.',1);return}
var source=f.getAttribute('data-source'),ok=f.getAttribute('data-ok')||'Thank you. Your message has been received.';
var data={email:fd.get('email').trim(),agreed:f.querySelector('input[type=checkbox]').checked,hp:fd.get('hp'),token:token};
if(source){data.source=source;data.page_url=location.pathname;data.name=fd.get('name');data.company=fd.get('company');data.type=fd.get('inquiry_type')||fd.get('partner_type');data.message=fd.get('message')}
var btn=f.querySelector('button[type=submit]');btn.disabled=true;say(source?'Sending message...':'Subscribing...');
fetch(source?'/api/contact':'/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
.then(function(r){return r.json().then(function(x){if(!r.ok){say(x.error||'Submission failed. Please try again.',1);return}f.reset();say(x.alreadySubscribed?'You are already subscribed.':ok)})})
.catch(function(){say('Network error. Please try again.',1)})
.finally(function(){btn.disabled=false;if(window.turnstile)window.turnstile.reset(f.querySelector('.cf-turnstile'))})});
f.addEventListener('input',function(e){e.target.removeAttribute('aria-invalid')})});
})();
