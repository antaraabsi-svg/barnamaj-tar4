// ─── التحكم في ما يُطبع ويُصدَّر: استبعاد صفحة أو قسم، وإخفاء الأسطر الفارغة ───
// الاستبعاد لا يحذف أي بيانات: يبقى المحتوى على الشاشة (باهتاً) ويُحفظ مع بقية البيانات،
// لكنه لا يظهر في الطباعة / PDF ولا في ملف Word، ويمكن إعادة تضمينه في أي وقت.
(function(){
  var state = {p:[], s:[], e:false};   // p: معرّفات الصفحات، s: مفاتيح الأقسام، e: إخفاء الأسطر الفارغة

  function pages(){ return [].slice.call(document.querySelectorAll('.page')); }
  function isHead(el){ return el.classList && (el.classList.contains('sec-h1')||el.classList.contains('sec-h2')||el.classList.contains('sec-h3')); }
  function level(h){ return h.classList.contains('sec-h1')?1 : h.classList.contains('sec-h2')?2 : 3; }
  function groupOf(paper, h){
    var kids=[].slice.call(paper.children), i=kids.indexOf(h), L=level(h), g=[h];
    for(var j=i+1;j<kids.length;j++){
      var e=kids[j];
      if(e.classList.contains('page-nav')||e.classList.contains('print-footer')) break;
      if(isHead(e) && level(e)<=L) break;
      g.push(e);
    }
    return g;
  }
  function keyOf(page, paper, h){
    var heads=[].slice.call(paper.children).filter(isHead);
    return page.id+'|'+heads.indexOf(h);
  }
  function toast(m){ if(typeof showToast==='function') showToast(m); }
  function dirty(){ if(typeof markDirty==='function') markDirty(); }

  // ── تطبيق العلامات على الـDOM حسب الحالة (تُعاد في كل مرة لضمان التطابق مع البنية الحالية) ──
  function applyMarks(){
    document.querySelectorAll('.excl,.excl-head').forEach(function(e){ e.classList.remove('excl','excl-head'); });
    pages().forEach(function(page){
      page.classList.toggle('excl-page', state.p.indexOf(page.id)>-1);
      var paper=page.querySelector('.paper'); if(!paper) return;
      [].slice.call(paper.children).filter(isHead).forEach(function(h){
        if(state.s.indexOf(keyOf(page,paper,h))>-1){
          groupOf(paper,h).forEach(function(e){ e.classList.add('excl'); });
          h.classList.add('excl-head');
        }
      });
    });
    refreshUI();
  }

  function refreshUI(){
    document.querySelectorAll('.nav-btn').forEach(function(b){
      var m=/'(p-[a-z]+)'/.exec(b.getAttribute('onclick')||'');
      if(m) b.classList.toggle('excl-nav', state.p.indexOf(m[1])>-1);
    });
    document.querySelectorAll('.excl-page-btn').forEach(function(b){
      var off = state.p.indexOf(b.getAttribute('data-page'))>-1;
      b.textContent = off ? '↩ إعادة تضمين هذه الصفحة' : '🚫 استبعاد هذه الصفحة من الطباعة والتصدير';
      b.classList.toggle('is-off', off);
    });
    var n = state.p.length + state.s.length;
    var rb=document.getElementById('exclSummaryBtn');
    if(rb) rb.textContent = '♻️ إعادة تضمين كل شيء ('+n+' مستبعد)';
    var eb=document.getElementById('emptyRowsBtn');
    if(eb){ eb.textContent = '🧹 إخفاء الأسطر الفارغة: '+(state.e?'مفعّل':'معطّل'); eb.classList.toggle('is-on', state.e); }
  }

  function toggleIn(arr, v){ var i=arr.indexOf(v); if(i>-1){arr.splice(i,1);return false;} arr.push(v); return true; }

  // ── أزرار الأقسام (داخل عناوين الأقسام، دون أن تُضاف نصاً إلى العنوان) ──
  function injectSectionButtons(){
    pages().forEach(function(page){
      var paper=page.querySelector('.paper'); if(!paper) return;
      [].slice.call(paper.children).filter(isHead).forEach(function(h){
        if(level(h)===1 || h.querySelector('.excl-btn')) return;   // العنوان الرئيسي للصفحة يُستبعد بزر الصفحة
        var b=document.createElement('span');
        b.className='excl-btn no-print'; b.setAttribute('role','button'); b.setAttribute('tabindex','0');
        b.title='استبعاد هذا القسم (بما فيه جداوله) من الطباعة وتصدير Word، دون حذف بياناته';
        function act(ev){
          ev.stopPropagation(); ev.preventDefault();
          var off=toggleIn(state.s, keyOf(page,paper,h));
          applyMarks(); dirty();
          toast(off ? '🚫 استُبعد القسم من الطباعة والتصدير' : '✅ أُعيد تضمين القسم');
        }
        b.addEventListener('click',act);
        b.addEventListener('keydown',function(ev){ if(ev.key==='Enter'||ev.key===' ') act(ev); });
        h.appendChild(b);
      });
    });
  }

  // ── زر استبعاد الصفحة (يُستدعى من setupPaperTools) ──
  window.exclMakePageBtn = function(page){
    if(page.id==='p-stats') return document.createComment('stats');   // لوحة الإحصائيات تقرير مستقل: لا استبعاد لها
    var b=document.createElement('button');
    b.className='sb-btn excl-page-btn'; b.setAttribute('data-page',page.id);
    b.style.cssText='width:auto;padding:.4rem 1rem;font-size:12px;border-radius:6px;margin-right:8px';
    b.onclick=function(){
      var off=toggleIn(state.p, page.id);
      applyMarks(); dirty();
      toast(off ? '🚫 استُبعدت الصفحة من الطباعة والتصدير' : '✅ أُعيد تضمين الصفحة');
    };
    setTimeout(refreshUI,0);
    return b;
  };

  // ── الأسطر الفارغة في الجداول الديناميكية ──
  function rowIsEmpty(tr){
    if(tr.closest('thead') || tr.querySelector('th') || !tr.querySelector('.btn-del')) return false;
    var cells=[].slice.call(tr.children).filter(function(c){return c.tagName==='TD';}), hasField=false;
    for(var k=0;k<cells.length;k++){
      var td=cells[k];
      if(td.hasAttribute('rowspan')) return false;
      var fs=[].slice.call(td.querySelectorAll('input,textarea')).filter(function(f){return ['hidden','button'].indexOf(f.type)<0 && !f.readOnly;});
      if(fs.some(function(f){return (f.type==='checkbox'||f.type==='radio') && f.checked;})) return false;
      var tf=fs.filter(function(f){return f.type!=='checkbox'&&f.type!=='radio';});
      if(tf.length){ hasField=true; if(tf.some(function(f){return (f.value||'').trim()!=='';})) return false; }
      var c=td.cloneNode(true);
      [].slice.call(c.querySelectorAll('button,.btn-del,.btn-dup,select,input,textarea')).forEach(function(x){x.remove();});
      var txt=c.textContent.replace(/\s+/g,'').trim();
      if(txt && !/^[0-9٠-٩]+$/.test(txt)) return false;      // خلية فيها نص ثابت (مثل مسمّى الصفة) = سطر ذو معنى
    }
    return hasField;
  }
  window.markEmptyRowsForOutput = function(){
    window.unmarkEmptyRowsForOutput();
    if(!state.e) return;
    document.querySelectorAll('.paper table tbody tr').forEach(function(tr){ if(rowIsEmpty(tr)) tr.classList.add('pv-empty-row'); });
  };
  window.unmarkEmptyRowsForOutput = function(){
    document.querySelectorAll('.pv-empty-row').forEach(function(e){ e.classList.remove('pv-empty-row'); });
  };
  window.toggleEmptyRows = function(){
    state.e=!state.e; refreshUI(); dirty();
    toast(state.e ? '🧹 ستُخفى الأسطر الفارغة عند الطباعة والتصدير' : 'ستظهر الأسطر الفارغة عند الطباعة والتصدير');
  };
  window.resetExclusions = function(){
    if(!state.p.length && !state.s.length){ toast('لا يوجد شيء مستبعد'); return; }
    if(!confirm('إعادة تضمين كل الصفحات والأقسام المستبعدة في الطباعة وتصدير Word؟')) return;
    state.p=[]; state.s=[]; applyMarks(); dirty(); toast('✅ أُعيد تضمين كل شيء');
  };

  // ── ربط بالطباعة: تُحدَّث العلامات وتُعلَّم الأسطر الفارغة قبل كل طباعة، وتُزال بعدها ──
  var _prep=window.preparePrintValues, _clean=window.cleanupPrintValues;
  if(typeof _prep==='function') window.preparePrintValues=function(){ applyMarks(); _prep.apply(this,arguments); window.markEmptyRowsForOutput(); };
  if(typeof _clean==='function') window.cleanupPrintValues=function(){ _clean.apply(this,arguments); window.unmarkEmptyRowsForOutput(); };

  // ── الحالة مع البيانات المحفوظة (JSON / نسخ احتياطي / تخزين المتصفح) ──
  window.getExclState=function(){ return {p:state.p.slice(), s:state.s.slice(), e:!!state.e}; };
  window.applyExclState=function(o){
    o=o||{}; state.p=(o.p||[]).filter(function(id){return id!=='p-stats';}); state.s=(o.s||[]).slice(); state.e=!!o.e; applyMarks();
  };
  window.applyExclMarks=applyMarks;
  window.getExcludedPageIds=function(){ return state.p.slice(); };

  injectSectionButtons();
  applyMarks();
})();
