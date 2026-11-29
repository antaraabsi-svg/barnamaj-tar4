// ─── حقول نصية تتكيف مع المحتوى (حاسوب / هاتف / لوحي) ───
// تُحوَّل حقول <input type=text> داخل الجداول والنماذج إلى <textarea rows=1> تتمدد تلقائياً
// فيلتف النص الطويل ويظهر كاملاً للقراءة والتصحيح. المعرّفات والخصائص والترتيب تبقى كما هي،
// لذلك لا يتأثر الحفظ والاستيراد والتصدير والبحث. Enter لا يضيف سطراً (يبقى سلوك الحقل المفرد).
(function(){
  const TEXT_TYPES = ['', 'text', 'email', 'tel', 'url', 'search'];
  const SCOPE = 'td input, .field-row input, .cover-meta input, .cover-dept-right input';

  function eligible(inp){
    if(!inp || inp.tagName!=='INPUT') return false;
    if(!TEXT_TYPES.includes((inp.getAttribute('type')||'').toLowerCase())) return false;
    if(inp.hasAttribute('list') || inp.classList.contains('sum-input')) return false;
    if(!inp.closest('.paper') || inp.closest('.no-print,.ds-wide,.ai-panel,.sidebar,.moud-selector')) return false;
    return inp.matches(SCOPE);
  }

  function fit(ta){
    if(!ta.isConnected || ta.offsetParent===null) return; // مخفي: يُضبط عند ظهوره عبر ResizeObserver
    ta.style.height = 'auto';
    const extra = ta.offsetHeight - ta.clientHeight; // سماكة الحدود
    ta.style.height = (ta.scrollHeight + extra) + 'px';
  }

  const ro = ('ResizeObserver' in window) ? new ResizeObserver(entries=>{
    entries.forEach(en=>{ const ta=en.target; if(ta._lastW !== en.contentRect.width){ ta._lastW = en.contentRect.width; fit(ta); } });
  }) : null;

  function convert(inp){
    if(!eligible(inp)) return;
    const ta = document.createElement('textarea');
    [...inp.attributes].forEach(a=>{
      if(['type','value','list','size','pattern','inputmode','min','max','step'].includes(a.name)) return;
      ta.setAttribute(a.name, a.value);
    });
    ta.rows = 1;
    ta.spellcheck = false;
    ta.classList.add('ta-auto');
    ta.value = inp.value;
    inp.replaceWith(ta);
    fit(ta);
    if(ro) ro.observe(ta);
  }

  function scan(root){
    (root.querySelectorAll ? [...root.querySelectorAll('input')] : []).forEach(convert);
    if(root.tagName==='INPUT') convert(root);
  }

  // منع Enter (سطر واحد منطقياً) وتنظيف أي أسطر ملصوقة
  document.addEventListener('keydown', e=>{
    if(e.key==='Enter' && e.target.classList && e.target.classList.contains('ta-auto')) e.preventDefault();
  });
  document.addEventListener('input', e=>{
    const t = e.target;
    if(t && t.classList && t.classList.contains('ta-auto')){
      if(/[\r\n]/.test(t.value)){ const p=t.selectionStart; t.value = t.value.replace(/\s*[\r\n]+\s*/g,' '); try{ t.setSelectionRange(p,p); }catch(_){} }
      fit(t);
    }
  });
  // إعادة الضبط عند تغيير اتجاه الشاشة/حجمها وعند إظهار الصفحات
  window.addEventListener('resize', ()=>document.querySelectorAll('textarea.ta-auto').forEach(fit));
  window.addEventListener('orientationchange', ()=>setTimeout(()=>document.querySelectorAll('textarea.ta-auto').forEach(fit),200));

  // الصفوف المضافة لاحقاً (إضافة/تكرار/استعادة بيانات)
  const mo = new MutationObserver(muts=>{
    muts.forEach(m=>m.addedNodes.forEach(n=>{ if(n.nodeType===1 && !(n.classList && n.classList.contains('ta-auto'))) scan(n); }));
    document.querySelectorAll('textarea.ta-auto').forEach(t=>{ if(!t._lastW) fit(t); });
  });
  mo.observe(document.body, {childList:true, subtree:true});

  scan(document);
  // تعديل القيم برمجياً (استعادة/تعبئة تلقائية) لا يطلق input: نعيد الضبط دورياً عند الحاجة
  function refit(){ document.querySelectorAll('textarea.ta-auto').forEach(t=>{ if(t.offsetParent!==null && Math.abs(t.scrollHeight - t.clientHeight) > 1) fit(t); }); }
  document.addEventListener('click', ()=>setTimeout(refit,60));
  window.addEventListener('load', ()=>setTimeout(refit,200));
  window.refitAutoFields = refit;
})();
