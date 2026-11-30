// ─── AUTO-FILL: DEMO TEMPLATE (مساعد الملء التلقائي) ───
function fillPrefilledTablesDemo(scope){
  scope = scope || document;
  const setVals = (sel, idx, vals) => {
    scope.querySelectorAll(sel).forEach((tr,i)=>{
      const inputs = tr.querySelectorAll('input,select,textarea');
      if(inputs[idx]!=null && vals[i]!=null) inputs[idx].value = vals[i];
    });
  };
  scope.querySelectorAll('#tbl-exp .c-val').forEach((el,i)=>{
    const vals=[15000,8000,12000,20000,6000,25000,40000,18000,15000,10000,30000,12000,15000,8000,10000,12000];
    if(vals[i]!=null) el.value = vals[i];
  });
  scope.querySelectorAll('#tbl-rec .r-val').forEach((el,i)=>{
    const vals=[50000,20000,15000,10000,30000,15000,8000];
    if(vals[i]!=null) el.value = vals[i];
  });
  if(scope.querySelector('#tbl-exp, #tbl-rec') || scope.id==='tbl-exp') calcBudget();
  setVals('#tblEval tbody tr', 1, ['150 منخرط','85%','6 تظاهرات','90%','3 شراكات','200 زائر','95%','80% من المنخرطين','ملموس لدى الأغلبية','مرتفع','تغطية جيدة عبر الصفحة الرسمية']);
  setVals('#tbl-relations tbody tr', 1, ['اجتماعات دورية وتبادل مراسلات','زيارات تفقدية ومتابعة ميدانية','تنسيق حول البرمجة المشتركة للأنشطة','مراسلات إدارية ومتابعة الميزانية']);
  setVals('#tbl-relations tbody tr', 2, ['شهرياً','فصلياً','عند الحاجة','فصلياً']);
  setVals('#tbl-ljn tbody tr', 0, ['حليموش احمد','ياسين حمداني','فريد بوشامة','نور الهدى بن ناصر','إلياس مرزوقي','آدم بلحاج','ياسمين قدور','زياد محمد','كمال عيساوي']);
  setVals('#tbl-ljn tbody tr', 2, ['مقرر رقم 12/2025','مقرر رقم 12/2025','مقرر رقم 12/2025','مقرر رقم 12/2025','مقرر رقم 12/2025','مقرر رقم 12/2025','مقرر رقم 12/2025','مقرر رقم 12/2025','مقرر رقم 12/2025']);
  setVals('#tbl-fetes tbody tr', 2, ['معرض ومسابقات ثقافية','نشاط تحسيسي وتخييم رمزي','احتفال رياضي وثقافي']);
  setVals('#tbl-fetes tbody tr', 3, ['جميع الفئات','الشباب والعائلات','جميع الفئات']);
  setVals('#tbl-seccoord tbody tr', 1, ['اتفاقية تنسيق أمني دوري','دورية تفتيش وتنسيق مشترك','تنسيق لتغطية الأنشطة الكبرى']);
}

function fillDemoTemplate(){
  if(!confirm('🎯 سيتم تعبئة الوثيقة كاملة (15 صفحة) بنموذج تجريبي كامل يمكنك تعديله لاحقاً بمعطياتك الفعلية.\n\nهل تريد المتابعة؟')) return;
  if(document.body.classList.contains('locked')){ showToast('⚠️ الوثيقة مقفلة — ألغِ القفل أولاً'); return; }
  applyDataObject(DEMO_DATA);
  fillPrefilledTablesDemo();
  fillDemoActivities();
  updateSigDir();
  recalcAll();
  updateProgress();
  markDirty();
  showToast('✅ تم تعبئة نموذج تجريبي كامل — راجع البيانات وعدّلها حسب مؤسستك الفعلية');
}

function fillCurrentPageDemo(){
  const activePage = document.querySelector('.page.active');
  if(!activePage) return;
  if(document.body.classList.contains('locked')){ showToast('⚠️ الوثيقة مقفلة — ألغِ القفل أولاً'); return; }
  const pageFields = [...activePage.querySelectorAll('input[id],select[id],textarea[id]')];
  const hasData = pageFields.some(el=>(el.value||'').trim());
  if(hasData && !confirm('توجد بيانات مُدخلة في هذه الصفحة، سيتم استبدالها ببيانات النموذج التجريبي. متابعة؟')) return;
  const partial = {};
  pageFields.forEach(el=>{ if(DEMO_DATA[el.id]!=null) partial[el.id] = DEMO_DATA[el.id]; });
  // أزرار راديو وخانات اختيار داخل هذه الصفحة فقط
  const radiosInPage = new Set([...activePage.querySelectorAll('input[type=radio][name]')].map(el=>el.name));
  const checksInPage = new Set([...activePage.querySelectorAll('input[type=checkbox][name]')].map(el=>el.name));
  partial.__radios__ = {}; partial.__checks__ = {};
  Object.entries(DEMO_DATA.__radios__||{}).forEach(([n,v])=>{ if(radiosInPage.has(n)) partial.__radios__[n]=v; });
  Object.entries(DEMO_DATA.__checks__||{}).forEach(([n,v])=>{ if(checksInPage.has(n)) partial.__checks__[n]=v; });
  // جداول ديناميكية داخل هذه الصفحة فقط
  partial.__tables__ = {};
  activePage.querySelectorAll('table[id]').forEach(tbl=>{
    if(DEMO_DATA.__tables__ && DEMO_DATA.__tables__[tbl.id]) partial.__tables__[tbl.id] = DEMO_DATA.__tables__[tbl.id];
  });
  applyDataObject(partial);
  fillPrefilledTablesDemo(activePage);
  fillDemoActivities(activePage);
  recalcAll();
  updateProgress();
  markDirty();
  showToast('✅ تم تعبئة هذه الصفحة بنموذج تجريبي — عدّلها حسب الحاجة');
}

function fillDemoActivities(scope){
  scope = scope || document;
  const tbl = scope.querySelector('#tblActs') || (scope.id==='tblActs' ? scope : null);
  if(!tbl) return;
  const tbody = tbl.querySelector('tbody');
  if(!tbody || tbody.rows.length>0) return; // لا نكرر الإضافة إن كانت هناك أنشطة مُدرجة مسبقاً
  const sample = [
    {c:'01-01', n:'نادي الروبوتيك والذكاء الاصطناعي', g:'تنمية التفكير التحليلي والبرمجة وهندسة النماذج', a:'10-40 سنة', cond:'انخراط سنوي مفتوح لجميع المستويات', t:'كل ثلاثاء وخميس 15:00-17:00', fee:'500'},
    {c:'02-01', n:'نادي الموسيقى والغناء', g:'تنمية الذوق الفني والحفاظ على التراث الموسيقي', a:'جميع الفئات', cond:'اختبار قبول بسيط', t:'كل أحد وأربعاء 16:00-18:00', fee:'500'},
    {c:'03-01', n:'نادي الرياضات الإلكترونية (E-Sport)', g:'التنسيق الحركي والتخطيط الاستراتيجي', a:'15-35 سنة', cond:'انخراط سنوي', t:'كل سبت 14:00-17:00', fee:'300'},
  ];
  sample.forEach(a=>{
    const tr = document.createElement('tr');
    tr.innerHTML=`<td><input type="text" value="${a.c}" readonly style="font-weight:700;color:#2c5282;background:transparent;border:none;text-align:center"></td><td><input type="text" value="${a.n}" readonly style="font-weight:700;background:transparent;border:none"></td><td><input type="text" value="${a.g}" readonly style="font-size:11px;background:transparent;border:none"></td><td><input type="text" value="${a.a}" readonly style="background:transparent;border:none;text-align:center"></td><td><input type="text" value="${a.cond}"></td><td><input type="text" value="${a.t}"></td><td><input type="number" min="0" value="${a.fee}"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
    tbody.appendChild(tr);
  });
}

function gatherFullData(){
  const data={};
  document.querySelectorAll('input[id],select[id],textarea[id]').forEach(el=>{
    if(el.id) data[el.id]=el.value;
  });
  const radioGroups={};
  document.querySelectorAll('input[type=radio][name]:checked').forEach(el=>{ radioGroups[el.name]=el.value; });
  data.__radios__=radioGroups;
  const chkGroups={};
  document.querySelectorAll('input[type=checkbox][name]:checked').forEach(el=>{
    if(!chkGroups[el.name]) chkGroups[el.name]=[];
    chkGroups[el.name].push(el.value||true);
  });
  data.__checks__=chkGroups;
  const tables={};
  document.querySelectorAll('table[id] tbody').forEach(tb=>{
    const tblId=tb.closest('table').id;
    tables[tblId]=[...tb.rows].map(r=>[...r.querySelectorAll('input,select,textarea')].map(i=>i.type==='checkbox'||i.type==='radio'?i.checked:i.value));
  });
  data.__tables__=tables;
  if(window.getExclState) data.__excl__=window.getExclState();
  return data;
}

