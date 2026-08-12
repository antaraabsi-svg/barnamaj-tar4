
// ─── FIELD SEARCH ───
let SEARCH_INDEX = [];
function buildSearchIndex(){
  SEARCH_INDEX = [];
  document.querySelectorAll('.page').forEach(page=>{
    const pageTitle = page.querySelector('.sec-h1')?.textContent.trim() || page.id;
    page.querySelectorAll('input[id],select[id],textarea[id]').forEach(el=>{
      let label = '';
      const td = el.closest('td');
      if(td){
        const row = td.parentElement;
        const labelTd = row && row.querySelector('td.label');
        if(labelTd) label = labelTd.textContent.trim();
      }
      if(!label && el.placeholder) label = el.placeholder;
      if(!label){
        let sib = (el.closest('table') || el.closest('.chk-group') || el)?.previousElementSibling;
        let hops = 0;
        while(sib && hops<6 && !(sib.classList && (sib.classList.contains('sec-h2')||sib.classList.contains('sec-h3')))){
          sib = sib.previousElementSibling; hops++;
        }
        if(sib) label = sib.textContent.trim();
      }
      if(!label) label = el.id;
      SEARCH_INDEX.push({pageId: page.id, pageTitle, fieldId: el.id, label});
    });
  });
}
function doFieldSearch(q){
  const box = document.getElementById('searchResults');
  q = q.trim();
  if(q.length < 2){ box.innerHTML=''; box.classList.remove('show'); return; }
  const results = SEARCH_INDEX.filter(item=>item.label.includes(q)).slice(0,8);
  if(!results.length){
    box.innerHTML = '<div class="sr-empty">لا توجد نتائج مطابقة</div>';
    box.classList.add('show');
    return;
  }
  box.innerHTML = results.map((r,i)=>{
    const label = r.label.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const title = r.pageTitle.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    return `<button type="button" class="sr-item" onclick="jumpToSearchResult(${i})"><b>${label}</b><small>${title}</small></button>`;
  }).join('');
  box.classList.add('show');
  box.dataset.results = JSON.stringify(results);
}
function jumpToSearchResult(i){
  const box = document.getElementById('searchResults');
  const results = JSON.parse(box.dataset.results || '[]');
  const r = results[i];
  if(!r) return;
  jumpToField(r.pageId, r.fieldId);
}
function jumpToField(pageId, fieldId){
  const navBtn = [...document.querySelectorAll('.nav-btn')].find(b=>b.getAttribute('onclick') && b.getAttribute('onclick').includes(`'${pageId}'`));
  goPage(pageId, navBtn);
  setTimeout(()=>{
    const el = document.getElementById(fieldId);
    if(el){
      el.scrollIntoView({behavior:'smooth', block:'center'});
      el.focus();
      el.classList.add('field-highlight');
      setTimeout(()=>el.classList.remove('field-highlight'), 2000);
    }
  }, 150);
  document.getElementById('fieldSearch').value='';
  document.getElementById('searchResults').classList.remove('show');
}
document.addEventListener('click', e=>{
  if(!e.target.closest('.sb-search')) document.getElementById('searchResults').classList.remove('show');
});

// ─── SMART ASSISTANT (مساعد ذكي لملء الحقول) ───
// مكتبة اقتراحات جاهزة مبنية على الصياغات الرسمية للبرنامج التربوي لمؤسسات الشباب
const AI_LIBRARY = {
  obj_vision: [
    "مؤسسة شبابية رائدة تُشكّل فضاءً جاذباً للشباب، تُعزّز انخراطهم الإيجابي في الحياة العامة وتُواكب طموحاتهم.",
    "أن تكون المؤسسة نموذجاً في التأطير التربوي والترفيهي، ومرجعاً محلياً لتنمية قدرات الشباب ومواهبهم."
  ],
  obj_mission: [
    "تنشيط الشباب وتنمية قدراتهم من خلال برامج تربوية وترفيهية متنوعة تخدم مختلف الفئات العمرية.",
    "توفير بيئة تعليمية ترفيهية آمنة تسهم في تنمية الشباب وتعزيز روح المواطنة والمبادرة لديهم."
  ],
  obj_gen: [
    "تعزيز الدور التربوي لمؤسسات الشباب من خلال أنشطة متنوعة تكرّس القيم، تنمّي المهارات، وتُعزز روح المبادرة والانتماء الوطني لدى الشباب.",
    "تنمية الشباب من مختلف الفئات العمرية من خلال توفير بيئة تعليمية ترفيهية تسهم في تحقيق طموحاتهم وصقل مواهبهم."
  ],
  aliyat: [
    "برامج أسبوعية وشهرية تربوية؛ شراكة مع المجتمع المدني والمؤسسات التربوية؛ تكوين المؤطرين والمنشطين في الدورات المحلية والوطنية؛ تنظيم مسابقات وأيام مفتوحة ومنتديات شبابية."
  ],
  resultats: [
    "شباب مسؤول، منخرط وفاعل في محيطه.",
    "مؤسسات شبابية ذات جاذبية تربوية أكبر.",
    "تقوية الرابط بين الشباب ومؤسسات الدولة."
  ],
  talent_desc: [
    "تعتمد المؤسسة على كشافة المواهب عبر زيارات ميدانية للمدارس والأحياء، وتنظيم مسابقات تحدي دورية، بالتعاون مع أساتذة المؤسسات التعليمية."
  ],
  difficulties: [
    "نقص في التجهيزات البيداغوجية الخاصة بالأنشطة العلمية والتكنولوجية.",
    "ضعف الإمكانيات البشرية المؤهلة في بعض الاختصاصات.",
    "غياب أو قدم بعض البنايات والمرافق الأساسية."
  ],
  recomm: [
    "دعم المؤسسة بالتجهيزات البيداغوجية الحديثة اللازمة للأنشطة الرقمية والعلمية.",
    "تعزيز الشراكة مع الحركة الجمعوية لتأطير أكبر عدد من الأنشطة.",
    "تكوين مستمر للمؤطرين والمنشطين في التقنيات الحديثة للتنشيط التربوي."
  ],
  sec_plan_text: [
    "في حال نشوب حريق أو خطر داهم، يتم إخلاء المبنى عبر أقرب مخرج طوارئ نحو نقطة التجمع المحددة، مع التزام الجميع بالهدوء وعدم استخدام المصعد إن وجد، وتفقد الحضور من طرف المسؤول الأمني."
  ],
  ref_qanoun: [
    "القرار رقم 72 المتضمن مدونة نشاطات مؤسسات الشباب"
  ]
};
// اقتراحات مخصصة لخلايا الجداول حسب معرف الجدول
const AI_TABLE_LIBRARY = {
  'tbl-long-obj': [
    "ترسيخ القيم الوطنية والأخلاقية والسلوكية الإيجابية لدى الشباب.",
    "تمكين الشباب من المهارات الحياتية والتواصلية.",
    "إشراك الشباب في الحياة الجمعوية والثقافية والاجتماعية.",
    "اكتشاف وصقل المواهب الإبداعية لدى الشباب.",
    "تفعيل المشاركة الفعلية للشباب في تسيير وتنشيط المؤسسة."
  ],
  'tbl-short-obj': [
    "تنظيم دورة تكوينية للمنشطين خلال الثلاثي الأول.",
    "الرفع من نسبة الانخراط في الأنشطة الدائمة بنسبة 20%.",
    "تنظيم تظاهرة ثقافية أو رياضية واحدة على الأقل كل شهر."
  ]
};
const AI_FIELD_LABELS = {
  obj_vision:'الرؤية', obj_mission:'الرسالة', obj_gen:'الهدف العام', aliyat:'آليات التنفيذ',
  resultats:'النتائج المنتظرة', talent_desc:'آليات اكتشاف المواهب', difficulties:'الصعوبات والعراقيل',
  recomm:'الاقتراحات والتوصيات', sec_plan_text:'خطة الإخلاء', ref_qanoun:'المرجعية القانونية',
  'tbl-long-obj':'الأهداف الخاصة طويلة المدى', 'tbl-short-obj':'الأهداف الخاصة قصيرة المدى'
};

let aiLastFocused = null;
let aiChipTexts = [];

document.addEventListener('focusin', e=>{
  const t = e.target;
  if(t.tagName==='INPUT' || t.tagName==='TEXTAREA' || t.tagName==='SELECT'){
    aiLastFocused = t;
    if(document.getElementById('aiPanel').classList.contains('open')) renderAssistant();
  }
});

function toggleAssistant(force){
  const panel = document.getElementById('aiPanel');
  const open = force===undefined ? !panel.classList.contains('open') : force;
  panel.classList.toggle('open', open);
  if(open) renderAssistant();
}

function aiKeyFor(el){
  if(!el) return null;
  if(el.id && AI_LIBRARY[el.id]) return {type:'field', key:el.id};
  const table = el.closest && el.closest('table');
  if(table && table.id && AI_TABLE_LIBRARY[table.id]) return {type:'table', key:table.id};
  return null;
}

function aiChipBtn(txt){
  const idx = aiChipTexts.length;
  aiChipTexts.push(txt);
  const esc = txt.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return `<button type="button" class="ai-chip" onclick="aiInsert(${idx})">${esc}</button>`;
}

function renderAssistant(){
  const body = document.getElementById('aiBody');
  aiChipTexts = [];
  const match = aiKeyFor(aiLastFocused);
  if(match){
    const list = match.type==='field' ? AI_LIBRARY[match.key] : AI_TABLE_LIBRARY[match.key];
    const label = AI_FIELD_LABELS[match.key] || match.key;
    body.innerHTML = `<div class="ai-target">📍 الحقل الحالي: ${label}</div>` +
      list.map(txt=>aiChipBtn(txt)).join('');
    return;
  }
  // لا يوجد حقل نشط مطابق: اعرض تصفّحاً عاماً لكل الاقتراحات المتاحة
  let html = `<div class="ai-empty">اضغط داخل حقل نصي (الرؤية، الرسالة، الأهداف، الصعوبات...) ثم عد لهذه القائمة، أو تصفّح كل الاقتراحات أدناه.</div>`;
  Object.keys(AI_LIBRARY).forEach(key=>{
    html += `<div class="ai-cat">${AI_FIELD_LABELS[key]||key}</div>`;
    html += AI_LIBRARY[key].map(txt=>aiChipBtn(txt)).join('');
  });
  body.innerHTML = html;
}

function aiInsert(idx){
  const text = aiChipTexts[idx];
  const el = aiLastFocused;
  if(!el || !document.body.contains(el)){
    showToast('⚠️ اضغط داخل الحقل الذي تريد تعبئته أولاً');
    return;
  }
  if(el.tagName==='TEXTAREA'){
    el.value = el.value && el.value.trim() ? (el.value.trim() + '\n' + text) : text;
  } else {
    el.value = text;
  }
  el.dispatchEvent(new Event('input', {bubbles:true}));
  el.focus();
  showToast('✅ تم إدراج الاقتراح');
}

// ─── SMART ASSISTANT (end) ───

