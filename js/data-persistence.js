// ─── SAVE / LOAD ───
function saveData(silent){
  const data = gatherFullData();
  try{
    _ss.setItem('moudawana2026', JSON.stringify(data));
    setSaveStatus('saved');
  }catch(e){
    setSaveStatus('error');
    if(!silent) showToast('⚠️ تعذر الحفظ — قد تكون الذاكرة ممتلئة');
    return;
  }
  if(!silent) showToast('✅ تم حفظ البيانات بنجاح');
}

// ─── AUTOSAVE + PROGRESS + STATUS ───
let aiAutosaveTimer = null;
function markDirty(){
  setSaveStatus('pending');
  updateProgress();
  clearTimeout(aiAutosaveTimer);
  aiAutosaveTimer = setTimeout(()=>{ saveData(true); aiAutosaveTimer=null; }, 1200);
}
function setSaveStatus(state){
  const el = document.getElementById('saveStatus');
  if(!el) return;
  el.classList.remove('saved','pending');
  if(state==='saved'){ el.textContent='✓ محفوظ تلقائياً'; el.classList.add('saved'); }
  else if(state==='pending'){ el.textContent='⏳ جارٍ الحفظ...'; el.classList.add('pending'); }
  else if(state==='error'){ el.textContent='⚠️ خطأ في الحفظ'; }
  else { el.textContent='—'; }
}
function computeProgress(){
  const fields = [...document.querySelectorAll('.paper input, .paper select, .paper textarea')];
  if(!fields.length) return 0;
  let filled=0;
  fields.forEach(el=>{
    if(el.type==='checkbox'||el.type==='radio'){ if(el.checked) filled++; }
    else if((el.value||'').trim()) filled++;
  });
  return Math.round(filled/fields.length*100);
}
function updateProgress(){
  const pct = computeProgress();
  const fill = document.getElementById('progressFill');
  const txt = document.getElementById('progressText');
  if(fill) fill.style.width = pct+'%';
  if(txt) txt.textContent = pct+'%';
  updatePageProgress();
}
document.addEventListener('input', e=>{
  if(e.target.matches && e.target.matches('input,select,textarea')) markDirty();
});
document.addEventListener('change', e=>{
  if(e.target.matches && e.target.matches('input[type=checkbox],input[type=radio],select')) markDirty();
});
const _progressObserver = new MutationObserver(()=>{ updateProgress(); });
_progressObserver.observe(document.querySelector('.main'), {childList:true, subtree:true});
window.addEventListener('beforeunload', e=>{
  if(aiAutosaveTimer){ e.preventDefault(); e.returnValue=''; }
});
document.addEventListener('keydown', e=>{
  if((e.ctrlKey||e.metaKey) && e.key==='s'){ e.preventDefault(); saveData(); return; }
  if(e.altKey && (e.key==='ArrowLeft' || e.key==='ArrowRight')){
    const typing = ['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName);
    if(typing) return;
    e.preventDefault();
    const activePage = document.querySelector('.page.active');
    const navBtn = activePage && activePage.querySelector(e.key==='ArrowRight' ? '.pn-btn.pn-next' : '.pn-btn.pn-prev');
    if(navBtn) navBtn.click();
  }
});

// ─── RESET ALL DATA ───
function resetAll(){
  if(!confirm('⚠️ سيتم حذف جميع البيانات المُدخلة نهائياً من هذا المتصفح. هل أنت متأكد؟')) return;
  if(!confirm('تأكيد أخير: لا يمكن التراجع عن هذا الإجراء بعد تنفيذه. هل تريد المتابعة؟')) return;
  try{ _ss.removeItem('moudawana2026'); _ss.removeItem('moudawana2026_locked'); }catch(e){}   // الاستبعادات محفوظة داخل moudawana2026
  location.reload();
}

// ─── VALIDATION ───
const CRITICAL_FIELDS = [
  {ids:['i_name','c_inst'], label:'اسم المؤسسة'},
  {ids:['h_dir_nom'], label:'اسم المدير'},
  {ids:['c_season_from'], label:'بداية الموسم التنشيطي'},
  {ids:['c_season_to'], label:'نهاية الموسم التنشيطي'},
];
function getCriticalMissing(){
  const missing = [];
  CRITICAL_FIELDS.forEach(f=>{
    const filled = f.ids.some(id=>{
      const el = document.getElementById(id);
      return el && el.value && el.value.trim();
    });
    if(!filled) missing.push(f.label);
  });
  return missing;
}
function highlightMissingFields(){
  document.querySelectorAll('.field-error').forEach(el=>el.classList.remove('field-error'));
  CRITICAL_FIELDS.forEach(f=>{
    f.ids.forEach(id=>{
      const el = document.getElementById(id);
      if(el && !(el.value && el.value.trim())) el.classList.add('field-error');
    });
  });
}
function validateBeforeAction(actionLabel){
  const missing = getCriticalMissing();
  highlightMissingFields();
  if(missing.length){
    return confirm(`⚠️ حقول أساسية غير معبأة: ${missing.join('، ')}.\n\nهل تريد المتابعة مع ${actionLabel} رغم ذلك؟`);
  }
  return true;
}
function checkDateOrder(beforeId, afterId, beforeLabel, afterLabel){
  const b = document.getElementById(beforeId), a = document.getElementById(afterId);
  if(!b || !a || !b.value || !a.value) return;
  if(new Date(b.value) > new Date(a.value)){
    b.classList.add('field-warning'); a.classList.add('field-warning');
    showToast(`⚠️ تنبيه: "${afterLabel}" أقدم من "${beforeLabel}"`);
  } else {
    b.classList.remove('field-warning'); a.classList.remove('field-warning');
  }
}
function checkCapacity(inputEl, capacityId, label){
  const cap = num_(document.getElementById(capacityId)?.value);
  const val = num_(inputEl.value);
  if(cap>0 && val>cap){
    inputEl.classList.add('field-warning');
    inputEl.title = `⚠️ يتجاوز ${label} المتاحة (${cap})`;
  } else {
    inputEl.classList.remove('field-warning');
    inputEl.title = '';
  }
}
function num_(v){ return parseFloat(v)||0; }
document.addEventListener('change', e=>{
  if(['i_d_reg','i_d_inaug','i_d_serv'].includes(e.target.id)){
    checkDateOrder('i_d_reg','i_d_inaug','تاريخ التسجيل','تاريخ التدشين');
    checkDateOrder('i_d_inaug','i_d_serv','تاريخ التدشين','تاريخ دخول حيز الخدمة');
    checkDateOrder('i_d_reg','i_d_serv','تاريخ التسجيل','تاريخ دخول حيز الخدمة');
  }
});
document.addEventListener('input', e=>{
  const tr = e.target.closest && e.target.closest('#tbl-trips tr');
  if(tr && e.target.type==='number'){
    checkCapacity(e.target, 'i_lits', 'عدد الأسرة');
  }
});

// ─── PRINT HEADER/FOOTER ───
function setupPrintFooters(){
  const pages = [...document.querySelectorAll('.page')];
  const total = pages.filter(p=>p.id!=='p-stats').length;   // لوحة الإحصائيات تقرير مستقل ولا تُحسب ضمن صفحات المخطط
  pages.forEach((page, idx)=>{
    const paper = page.querySelector('.paper');
    if(!paper || paper.querySelector('.print-footer')) return;
    const footer = document.createElement('div');
    footer.className = 'print-footer';
    footer.innerHTML = page.id==='p-stats'
      ? `<span class="pf-inst"></span> — تقرير الإحصائيات والتقارير — <span class="pf-date"></span>`
      : `<span class="pf-inst"></span> — صفحة ${idx+1} من ${total} — <span class="pf-date"></span>`;
    paper.appendChild(footer);
  });
}
function updatePrintFooters(){
  const inst = (document.getElementById('i_name')?.value || document.getElementById('c_inst')?.value || 'مؤسسة الشباب').trim();
  const dateStr = new Date().toLocaleDateString('fr-DZ');
  document.querySelectorAll('.pf-inst').forEach(el=>el.textContent = inst || 'مؤسسة الشباب');
  document.querySelectorAll('.pf-date').forEach(el=>el.textContent = dateStr);
}

// ─── PER-PAGE PROGRESS ───
function updatePageProgress(){
  document.querySelectorAll('.page').forEach(page=>{
    const fields = [...page.querySelectorAll('input,select,textarea')];
    const btn = document.querySelector(`.nav-btn[onclick*="'${page.id}'"]`);
    if(!btn) return;
    const nb = btn.querySelector('.nb');
    if(!nb) return;
    nb.classList.remove('nb-partial','nb-full');
    if(!fields.length) return;
    let filled = 0;
    fields.forEach(el=>{
      if(el.type==='checkbox'||el.type==='radio'){ if(el.checked) filled++; }
      else if((el.value||'').trim()) filled++;
    });
    const pct = filled/fields.length;
    if(pct>=0.9) nb.classList.add('nb-full');
    else if(pct>0) nb.classList.add('nb-partial');
  });
}

// ─── LOCK MODE ───
function toggleLock(){
  const locked = document.body.classList.contains('locked');
  if(!locked){
    if(!confirm('🔒 سيتم قفل جميع الحقول لمنع أي تعديل بعد التوقيع النهائي. يمكن إلغاء القفل لاحقاً عند الحاجة. متابعة؟')) return;
    document.body.classList.add('locked');
    document.querySelectorAll('input,select,textarea').forEach(el=>{ el.disabled = true; });
    try{ _ss.setItem('moudawana2026_locked','1'); }catch(e){}
    showToast('🔒 تم قفل الوثيقة للقراءة فقط');
  } else {
    if(!confirm('🔓 سيتم إلغاء القفل والسماح بالتعديل مجدداً. هل أنت متأكد؟')) return;
    document.body.classList.remove('locked');
    document.querySelectorAll('input,select,textarea').forEach(el=>{ el.disabled = false; });
    try{ _ss.removeItem('moudawana2026_locked'); }catch(e){}
    showToast('🔓 تم إلغاء القفل');
  }
  updateLockButton();
}
function updateLockButton(){
  const btn = document.getElementById('lockBtn');
  if(!btn) return;
  btn.textContent = document.body.classList.contains('locked') ? '🔓 إلغاء القفل' : '🔒 قفل الوثيقة (بعد التوقيع)';
}
function applyStoredLock(){
  let isLocked = false;
  try{ isLocked = _ss.getItem('moudawana2026_locked')==='1'; }catch(e){}
  if(isLocked){
    document.body.classList.add('locked');
    document.querySelectorAll('input,select,textarea').forEach(el=>{ el.disabled = true; });
  }
  updateLockButton();
}

// ─── PRINT CURRENT PAGE ONLY ───
function printCurrentPage(pageId){
  if(pageId==='p-stats'){ printStats(); return; }   // لوحة الإحصائيات تُطبع كتقرير مستقل
  const pg0=document.getElementById(pageId);
  if(pg0 && pg0.classList.contains('excl-page')){ showToast('⚠️ هذه الصفحة مستبعدة من الطباعة — أعد تضمينها أولاً'); return; }
  if(!validateBeforeAction('طباعة هذه الصفحة')) return;
  updatePrintFooters();
  document.querySelectorAll('.page').forEach(p=>{
    if(p.id!==pageId) p.setAttribute('data-hide-print','1');
  });
  preparePrintValues();
  window.print();
}
function triggerPrint(){
  if(document.querySelectorAll('.page:not(.excl-page):not(#p-stats)').length===0){ showToast('⚠️ كل الصفحات مستبعدة — لا يوجد ما يُطبع'); return; }
  if(!validateBeforeAction('الطباعة الكاملة')) return;
  updatePrintFooters();
  preparePrintValues();
  window.print();
}
// ─── PRINT: تحويل حقول الإدخال إلى نصوص تلتف وتتمدد (حل قصّ النصوص الطويلة في PDF) ───
function preparePrintValues(){
  cleanupPrintValues();
  // إخفاء عمود أزرار الحذف/التكرار الفارغ من الطباعة
  document.querySelectorAll('.paper table').forEach(tb=>{
    const btnCells = [...tb.querySelectorAll('td')].filter(td=>td.querySelector('.btn-del,.btn-dup') && !td.querySelector('input:not([type=hidden]),select,textarea'));
    if(!btnCells.length) return;
    const idx = new Set(btnCells.map(td=>td.cellIndex));
    tb.querySelectorAll('tr').forEach(tr=>{
      if(tr.children.length!==tb.querySelector('tr').children.length && !tr.querySelector('th')) return;
      [...tr.children].forEach((c,i)=>{ if(idx.has(i) && (c.tagName==='TH' ? !c.textContent.trim() : true) && !(c.hasAttribute('colspan'))) c.classList.add('pv-cell-hide'); });
    });
  });
  document.querySelectorAll('.paper input, .paper select, .paper textarea').forEach(el=>{
    const t = (el.type||'').toLowerCase();
    if(['checkbox','radio','button','submit','reset','hidden','file','range','color'].includes(t)) return;
    let txt = '';
    if(el.tagName==='SELECT'){
      txt = el.selectedIndex>=0 && el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : '';
    } else if(t==='date' && el.value){
      const [y,m,d] = el.value.split('-'); txt = (d&&m&&y) ? `${d}/${m}/${y}` : el.value;
    } else txt = el.value || '';
    const cs = getComputedStyle(el);
    const span = document.createElement('span');
    span.className = 'print-val';
    span.textContent = txt;
    const inCell = !!el.closest('td,th');
    span.style.fontSize = cs.fontSize;
    span.style.fontWeight = cs.fontWeight;
    span.style.textAlign = cs.textAlign;
    if(inCell){
      span.style.display = 'block';
      span.style.width = '100%';
      if(txt==='') span.style.minHeight = '1.3em';
    } else {
      span.style.display = 'inline-block';
      span.style.minWidth = Math.min(el.offsetWidth||60, 600) + 'px';
      span.style.maxWidth = '100%';
      span.style.borderBottom = cs.borderBottomStyle!=='none' ? `${cs.borderBottomWidth} ${cs.borderBottomStyle} #000` : '';
      span.style.padding = '2px 6px';
      if(txt==='') span.style.minHeight = '1.3em';
    }
    el.classList.add('pv-src');
    el.after(span);
  });
}
function cleanupPrintValues(){
  document.querySelectorAll('.print-val').forEach(s=>s.remove());
  document.querySelectorAll('.pv-src').forEach(e=>e.classList.remove('pv-src'));
  document.querySelectorAll('.pv-cell-hide').forEach(e=>e.classList.remove('pv-cell-hide'));
}
function afterPrintCleanup(){
  cleanupPrintValues();
  document.querySelectorAll('[data-hide-print]').forEach(p=>p.removeAttribute('data-hide-print'));
  document.body.classList.remove('printing-stats');
}
window.addEventListener('beforeprint', ()=>{ updatePrintFooters(); preparePrintValues(); });
window.addEventListener('afterprint', afterPrintCleanup);
// احتياطي للهواتف/اللوحات (iOS Safari وبعض متصفحات الأندرويد لا تُطلق beforeprint/afterprint دائماً)
try{
  const mqp = window.matchMedia('print');
  const onMq = e=>{ if(e.matches){ updatePrintFooters(); preparePrintValues(); } else afterPrintCleanup(); };
  if(mqp.addEventListener) mqp.addEventListener('change', onMq); else if(mqp.addListener) mqp.addListener(onMq);
}catch(_){}
function setupPageNav(){
  const pages = [...document.querySelectorAll('.page')];
  const total = pages.length;
  pages.forEach((page, idx)=>{
    const paper = page.querySelector('.paper');
    if(!paper || paper.querySelector('.page-nav')) return;
    const prevPage = pages[idx-1];
    const nextPage = pages[idx+1];
    const nav = document.createElement('div');
    nav.className = 'page-nav no-print';
    const prevHtml = prevPage
      ? `<button type="button" class="pn-btn pn-prev" data-target="${prevPage.id}">◀ الصفحة السابقة</button>`
      : `<span class="pn-spacer"></span>`;
    const nextHtml = nextPage
      ? `<button type="button" class="pn-btn pn-next" data-target="${nextPage.id}">الصفحة التالية ▶</button>`
      : `<span class="pn-spacer"></span>`;
    nav.innerHTML = `${prevHtml}<span class="pn-indicator">صفحة ${idx+1} من ${total}</span>${nextHtml}`;
    paper.appendChild(nav);
  });
  document.querySelectorAll('.page-nav .pn-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const targetId = btn.getAttribute('data-target');
      const navBtn = [...document.querySelectorAll('.nav-btn')].find(b=>b.getAttribute('onclick') && b.getAttribute('onclick').includes(`'${targetId}'`));
      goPage(targetId, navBtn);
    });
  });
}
function wrapWideTables(){
  document.querySelectorAll('.paper table').forEach(table=>{
    if(table.querySelector('thead') && !(table.parentElement.classList && table.parentElement.classList.contains('table-scroll'))){
      const wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    }
  });
}
function setupPaperTools(){
  document.querySelectorAll('.page').forEach(page=>{
    if(page.querySelector('.paper-tools')) return;
    const tools = document.createElement('div');
    tools.className = 'paper-tools no-print';
    const btn = document.createElement('button');
    btn.className = 'sb-btn print';
    btn.style.cssText = 'width:auto;padding:.4rem 1rem;font-size:12px;border-radius:6px';
    btn.textContent = '🖨 طباعة هذه الصفحة فقط';
    btn.onclick = ()=>printCurrentPage(page.id);
    tools.appendChild(btn);
    if(window.exclMakePageBtn) tools.appendChild(window.exclMakePageBtn(page));
    page.insertBefore(tools, page.firstChild);
  });
}
function loadData(){
  const raw=_ss.getItem('moudawana2026');
  if(!raw) return;
  try{
    const data=JSON.parse(raw);
    applyDataObject(data);
  }catch(e){}
}
function applyDataObject(data){
  Object.entries(data).forEach(([id,val])=>{
    if(id==='__radios__'||id==='__checks__'||id==='__tables__'||id==='__excl__') return;
    const el=document.getElementById(id);
    if(el) el.value=val;
  });
  if(data.__radios__){
    Object.entries(data.__radios__).forEach(([name,val])=>{
      const el=document.querySelector(`input[type=radio][name="${name}"][value="${CSS.escape(val)}"]`);
      if(el) el.checked=true;
    });
  }
  if(data.__checks__){
    Object.entries(data.__checks__).forEach(([name,vals])=>{
      vals.forEach(v=>{
        const el=document.querySelector(`input[type=checkbox][name="${name}"][value="${CSS.escape(String(v))}"]`);
        if(el) el.checked=true;
      });
    });
  }
  if(data.__tables__) restoreTables(data.__tables__);
  if(window.applyExclState) window.applyExclState(data.__excl__);
  updateSigDir();
}

// ─── RESTORE DYNAMIC TABLE ROWS ───
function restoreTables(tables){
  Object.entries(tables).forEach(([tblId, rows])=>{
    const table = document.getElementById(tblId);
    if(!table || !rows || !rows.length) return;
    const tbody = table.querySelector('tbody');
    if(!tbody || !tbody.rows.length) return;
    while(tbody.rows.length < rows.length){
      tbody.appendChild(tbody.rows[0].cloneNode(true));
    }
    while(tbody.rows.length > rows.length){
      tbody.deleteRow(tbody.rows.length-1);
    }
    [...tbody.rows].forEach((tr,ri)=>{
      const inputs = tr.querySelectorAll('input,select,textarea');
      const vals = rows[ri]||[];
      inputs.forEach((inp,ci)=>{
        if(ci>=vals.length) return;
        if(inp.type==='checkbox'||inp.type==='radio') inp.checked = !!vals[ci];
        else inp.value = vals[ci];
      });
      const firstTd = tr.cells[0];
      if(firstTd && !firstTd.querySelector('input,select,textarea')) firstTd.textContent = ri+1;
    });
  });
}
