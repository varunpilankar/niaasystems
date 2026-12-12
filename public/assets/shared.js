(function(){
var CONFIG={email:'hello@niaasystems.com',endpoint:''}; // set endpoint to a Formspree/Getform URL to POST forms instead of opening the mail client
var d=document,h=d.documentElement,rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
h.classList.remove('no-js');h.classList.add('js');
var hd=d.querySelector('.hd'),b=d.querySelector('.burger'),m=d.querySelector('.mnav');
function onScroll(){if(hd)hd.classList.toggle('solid',scrollY>24)}
addEventListener('scroll',onScroll,{passive:true});onScroll();
var inertEls=d.querySelectorAll('main,footer,.skip');
if(m){m.setAttribute('inert','');m.setAttribute('aria-hidden','true')}
function setMenu(o){if(!m)return;inertEls.forEach(function(e){o?e.setAttribute('inert',''):e.removeAttribute('inert')});if(o){m.removeAttribute('inert');m.removeAttribute('aria-hidden')}else{m.setAttribute('inert','');m.setAttribute('aria-hidden','true')}m.classList.toggle('open',o);hd.classList.toggle('open',o);d.body.classList.toggle('lock',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Close menu':'Open menu');if(o){var f=m.querySelector('a');f&&f.focus()}else b.focus()}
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
d.querySelectorAll('form[data-form]').forEach(function(f){
var msg=f.querySelector('.msg');
function say(t,e){msg.textContent=t;msg.className='msg show'+(e?' err':'')}
f.addEventListener('submit',function(e){e.preventDefault();
if(f.querySelector('.hp input').value)return;
var bad=[];f.querySelectorAll('[required]').forEach(function(i){var ok=i.type==='checkbox'?i.checked:(i.value.trim()&&(i.type!=='email'||/^\S+@\S+\.\S+$/.test(i.value)));i.setAttribute('aria-invalid',!ok);if(!ok)bad.push(i)});
if(bad.length){say('Please complete the required fields.',1);bad[0].focus();return}
var fd=new FormData(f),subj=(f.getAttribute('data-subject')||'Website inquiry'),t=fd.get('inquiry_type')||fd.get('partner_type');if(t)subj+=' — '+t;
var ok=f.getAttribute('data-ok')||'Thank you. Your message has been received.';
if(CONFIG.endpoint){fetch(CONFIG.endpoint,{method:'POST',body:fd,headers:{Accept:'application/json'}}).then(function(x){if(!x.ok)throw 0;f.reset();say(ok)}).catch(function(){say('Submission failed. Please email '+CONFIG.email+'.',1)});return}
var body='';fd.forEach(function(v,k){if(k!=='hp'&&v)body+=k.replace(/_/g,' ')+': '+v+'\n'});
location.href='mailto:'+CONFIG.email+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body);
say('Your email app should open with this message prepared. If it does not, write to '+CONFIG.email+'.')});
f.addEventListener('input',function(e){e.target.removeAttribute('aria-invalid')})});
})();
