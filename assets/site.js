(() => {
  const header = document.querySelector('.compact-nav');
  const masthead = document.querySelector('.masthead');
  if (masthead && 'IntersectionObserver' in window) {
    header.inert=true;
    new IntersectionObserver(([entry]) => {header.classList.toggle('visible', !entry.isIntersecting);header.inert=entry.isIntersecting;}, {threshold: 0}).observe(masthead);
  } else header?.classList.add('visible');
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#mobile-menu');
  function closeMenu(returnFocus=false) { menu.hidden=true; toggle.setAttribute('aria-expanded','false'); toggle.textContent='Menu'; if(returnFocus) toggle.focus(); }
  toggle?.addEventListener('click',()=>{ const open=toggle.getAttribute('aria-expanded')==='true'; menu.hidden=open; toggle.setAttribute('aria-expanded',String(!open)); toggle.textContent=open?'Menu':'Close'; });
  menu?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>closeMenu()));
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && !menu.hidden)closeMenu(true);});
  const mobileQuery=window.matchMedia('(max-width:850px)'); mobileQuery.addEventListener('change',()=>{if(!mobileQuery.matches)closeMenu();});
  if ('IntersectionObserver' in window) {
    const links = [...document.querySelectorAll('.compact-nav nav a')];
    const activeObserver=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){links.forEach(a=>{if(a.hash==='#'+e.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}});},{rootMargin:'-15% 0px -65% 0px'});
    ['pricing','automation','results','about'].forEach(id=>{const el=document.getElementById(id);if(el)activeObserver.observe(el);});
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.body.classList.add('motion-ready');
      const reveals=document.querySelectorAll('.reveal');
      const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('pending');observer.unobserve(e.target);}}),{threshold:.08});
      reveals.forEach(el=>{if(el.getBoundingClientRect().top>window.innerHeight)el.classList.add('pending');observer.observe(el);});
    }
  }
  // Shared scrolling for every page; touch and reduced-motion remain native.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scrollFrame = 0;
  let restoreScrollStyle = null;
  function stopSectionScroll() {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    if (restoreScrollStyle) { restoreScrollStyle(); restoreScrollStyle = null; }
  }
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(type =>
    window.addEventListener(type, stopSectionScroll, { passive: true }));
  reducedMotion.addEventListener('change', stopSectionScroll);
  window.addEventListener('popstate', stopSectionScroll);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self') || reducedMotion.matches || link.classList.contains('skip-link')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) return;
    let target;
    try { target = document.getElementById(decodeURIComponent(url.hash.slice(1))); } catch { return; }
    if (!target) return;
    event.preventDefault();
    stopSectionScroll();
    stopWheelScroll();
    const start = window.scrollY;
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const end = Math.max(0, Math.min(start + target.getBoundingClientRect().top - offset, document.documentElement.scrollHeight - window.innerHeight));
    const distance = end - start;
    const duration = Math.min(1600, Math.max(800, Math.abs(distance) * 0.4));
    const previous = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    restoreScrollStyle = () => { document.documentElement.style.scrollBehavior = previous; };
    if (location.hash !== url.hash) history.pushState(null, '', url.hash);
    const began = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - began) / duration);
      const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
      window.scrollTo(0, start + distance * eased);
      if (progress < 1) { scrollFrame = requestAnimationFrame(frame); return; }
      stopSectionScroll();
      const hadTabindex = target.hasAttribute('tabindex');
      if (!hadTabindex) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      if (!hadTabindex) target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
    }
    scrollFrame = requestAnimationFrame(frame);
  });
  let wheelFrame = 0;
  let wheelTarget = window.scrollY;
  let wheelPreviousTime = 0;
  let wheelStyle = null;
  function stopWheelScroll() {
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
    wheelTarget = window.scrollY;
    if (wheelStyle !== null) {
      document.documentElement.style.scrollBehavior = wheelStyle;
      wheelStyle = null;
    }
  }
  function wheelStep(now) {
    const elapsed = Math.min(64, now - wheelPreviousTime);
    wheelPreviousTime = now;
    wheelTarget = Math.max(0, Math.min(wheelTarget, document.documentElement.scrollHeight - innerHeight));
    const remaining = wheelTarget - window.scrollY;
    if (Math.abs(remaining) < 1) {
      window.scrollTo(0, wheelTarget);
      stopWheelScroll();
      return;
    }
    const step = remaining * (1 - Math.exp(-elapsed / 110));
    window.scrollTo(0, window.scrollY + Math.sign(step) * Math.min(Math.abs(remaining), Math.max(1, Math.abs(step))));
    wheelFrame = requestAnimationFrame(wheelStep);
  }
  window.addEventListener('wheel', event => {
    if (event.defaultPrevented || !event.cancelable || reducedMotion.matches || event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
    // Preserve controls and independently scrolling areas, including the mobile menu.
    for (let node = event.target instanceof Element ? event.target : null; node && node !== document.body; node = node.parentElement) {
      if (node.matches('input, textarea, select, [contenteditable="true"], [role="dialog"]')) { stopWheelScroll(); return; }
      const style = getComputedStyle(node);
      if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight) { stopWheelScroll(); return; }
    }
    const delta = event.deltaY * (event.deltaMode === 1 ? 20 : event.deltaMode === 2 ? innerHeight : 1);
    if (!wheelFrame || Math.sign(delta) !== Math.sign(wheelTarget - window.scrollY)) wheelTarget = window.scrollY;
    const next = Math.max(0, Math.min(wheelTarget + delta, document.documentElement.scrollHeight - innerHeight));
    if (next === window.scrollY && !wheelFrame) return;
    event.preventDefault();
    wheelTarget = next;
    if (!wheelFrame) {
      wheelStyle = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      wheelPreviousTime = performance.now();
      wheelFrame = requestAnimationFrame(wheelStep);
    }
  }, { passive: false });
  ['touchstart', 'pointerdown', 'keydown', 'popstate', 'resize'].forEach(type => window.addEventListener(type, stopWheelScroll, { passive: true }));
  reducedMotion.addEventListener('change', stopWheelScroll);
  document.addEventListener('visibilitychange', stopWheelScroll);
  const form=document.getElementById('inquiry-form');
  if(!form)return;
  const inquirySelect=document.getElementById('inquiry-type');
  if(new URLSearchParams(window.location.search).get('inquiry')==='margin-snapshot') inquirySelect.value='Free Margin Snapshot';
  const submit=document.getElementById('submit-inquiry');
  const status=document.getElementById('form-status');
  const mode=document.getElementById('form-mode');
  const fallback=document.querySelector('.email-fallback');
  const draft=document.getElementById('email-draft');
  const endpoint=window.SELVA_CONFIG?.formEndpoint || '';
  const live=/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(endpoint);
  let inquiryText='';
  if(live){submit.querySelector('span').textContent='Send inquiry';mode.textContent='Your enquiry will be reviewed personally, with a suggested next step.';}
  document.getElementById('copy-inquiry').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(inquiryText);status.textContent='Enquiry copied. Paste it into an email to chloe.sanchez@selva-partners.com.';}catch{status.textContent='Copy was unavailable. Select and copy the details from your form, then email them to chloe.sanchez@selva-partners.com.';}});
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(!form.reportValidity())return;
    if(form.elements._gotcha.value){status.textContent='Please leave the hidden field empty and try again.';return;}
    const data=new FormData(form);
    inquiryText=`Name: ${data.get('name')}\nEmail: ${data.get('email')}\nCompany: ${data.get('company')}\nInquiry: ${data.get('inquiry_type')}\n\n${data.get('message')}`;
    const link=`mailto:chloe.sanchez@selva-partners.com?subject=${encodeURIComponent('Selva Partners — '+data.get('inquiry_type'))}&body=${encodeURIComponent(inquiryText)}`;
    draft.href=link;
    if(!live){fallback.hidden=false;status.textContent='Your enquiry is ready. Open the email draft below, or copy the text into your email app. Nothing has been sent yet.';if(link.length>1800){draft.hidden=true;status.textContent='Your enquiry is ready. Use “Copy enquiry text” below and paste it into your email app. Nothing has been sent yet.';}else draft.hidden=false;return;}
    submit.disabled=true;submit.querySelector('span').textContent='Sending…';status.textContent='Sending your inquiry…';fallback.hidden=true;
    try{
      const response=await fetch(endpoint,{method:'POST',body:data,headers:{Accept:'application/json'},signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw new Error('Unable to send');
      status.textContent='Thank you. Your enquiry has been received for review.';
      form.reset();
    }catch{status.textContent='We couldn’t confirm delivery. Your details are still here. Try again, or use the email option below.';fallback.hidden=false;}
    finally{submit.disabled=false;submit.querySelector('span').textContent='Send inquiry';}
  });
})();
