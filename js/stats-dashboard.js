// ═══════════════ EMBEDDED STATS DASHBOARD ═══════════════
const DOMAIN_NAMES = {
  '1':'العلوم والتكنولوجيا والرقمنة','2':'الإبداع الفني والثقافي','3':'الرياضة والترفيه والسياحة',
  '4':'الدعم النفسي والوقاية الصحية','5':'الأنشطة الجوارية والتطوع','6':'تعزيز القدرات والتكوين'
};
function dsNum(v){ return parseFloat(v)||0; }
function dsT(data,id){ return (data.__tables__ && data.__tables__[id]) || []; }
function dsR(data,name){ return (data.__radios__ && data.__radios__[name]) || null; }
function dsEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function computeStats(data){
  const expRows = dsT(data,'tbl-exp');
  const recRows = dsT(data,'tbl-rec');
  const totalExp = expRows.reduce((s,r)=>s+dsNum(r[2]),0);
  const totalRec = recRows.reduce((s,r)=>s+dsNum(r[2]),0);
  const balance = totalRec - totalExp;

  const expByCat = {};
  expRows.forEach(r=>{
    const cat = (r[0]||'').trim() || 'غير محدد';
    expByCat[cat] = (expByCat[cat]||0) + dsNum(r[2]);
  });

  const pedRows = dsT(data,'tbl-ped').filter(r=>r[0] && r[0].trim());
  const admRows = dsT(data,'tbl-adm').filter(r=>r[0] && r[0].trim());
  const contractRows = dsT(data,'tbl-contract').filter(r=>r[0] && r[0].trim());
  const assocFrameRows = dsT(data,'tbl-assoc-frame').filter(r=>r[0] && r[0].trim());
  const totalHR = pedRows.length + admRows.length + contractRows.length + assocFrameRows.length;

  const bilanRows = dsT(data,'tbl-bilan-perm');
  let genderM=0, genderF=0;
  bilanRows.forEach(r=>{ genderM += dsNum(r[2]); genderF += dsNum(r[3]); });
  const clubsM = dsNum(data.clubs_m), clubsF = dsNum(data.clubs_f);

  const assocConvRows = dsT(data,'tbl-assoc-conv');
  let assocM=0, assocF=0;
  assocConvRows.forEach(r=>{ assocM += dsNum(r[10]); assocF += dsNum(r[11]); });

  genderM += clubsM + assocM;
  genderF += clubsF + assocF;
  const participants = genderM + genderF;

  const framingRatio = participants>0 ? (totalHR/participants*100) : 0;

  const actsRows = dsT(data,'tblActs').filter(r=>r[0] && r[0].trim());
  const tempProgRows = dsT(data,'tbl-temp-prog').filter(r=>r[0] && r[0].trim());
  const totalActivities = actsRows.length + tempProgRows.length;

  const byDomain = {};
  actsRows.forEach(r=>{
    const code = (r[0]||'').trim();
    const m = code.match(/^0?(\d)/);
    const label = (m && DOMAIN_NAMES[m[1]]) ? DOMAIN_NAMES[m[1]] : 'غير مصنّف';
    byDomain[label] = (byDomain[label]||0) + 1;
  });

  const assocConvCount = assocConvRows.filter(r=>r[0]&&r[0].trim()).length;
  const assocLibreCount = dsT(data,'tbl-assoc-libre').filter(r=>r[0]&&r[0].trim()).length;

  let eqYes=0, eqTotal=0;
  ['eq1','eq2','eq3','eq4','eq5','eq6'].forEach(k=>{
    const v = dsR(data,k);
    if(v){ eqTotal++; if(v==='نعم') eqYes++; }
  });
  const eqPct = eqTotal>0 ? Math.round(eqYes/eqTotal*100) : null;

  const committeeExists = dsR(data,'ljn_exist')==='موجودة';
  const committeeActive = dsR(data,'ljn_eff')==='فعالة';
  const cellExists = dsR(data,'cel')==='نعم';

  const budgetCoverage = totalExp>0 ? Math.min(100, Math.round(totalRec/totalExp*100)) : (totalRec>0?100:0);

  return {
    totalExp, totalRec, balance, expByCat, totalHR, participants, framingRatio,
    totalActivities, byDomain, assocConvCount, assocLibreCount, eqPct, eqYes, eqTotal,
    committeeExists, committeeActive, cellExists, budgetCoverage,
    pedRows, admRows, contractRows, assocFrameRows, genderM, genderF
  };
}

// ── SVG chart helpers ──
const DS_PALETTE = ['#2c5282','#c05621','#276749','#805ad5','#c53030','#0987a0','#b7791f','#4a5568'];
function dsFmt(n){ return Math.round(n).toLocaleString('fr-DZ'); }

function barChart(items){
  items = items.filter(it=>it.value>0);
  if(!items.length) return '<div class="ds-chart-empty">لا توجد بيانات كافية لعرض هذا الرسم</div>';
  const max = Math.max(...items.map(i=>i.value));
  const W=320,barH=26,gap=12,leftPad=118,rightPad=48;
  const H = items.length*(barH+gap)+10;
  let svg = `<svg viewBox="0 0 ${W+leftPad+rightPad} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;direction:ltr;font-family:Tajawal,sans-serif">`;
  items.forEach((it,i)=>{
    const y = i*(barH+gap)+5;
    const w = max>0 ? (it.value/max)*W : 0;
    const barW = Math.max(w,2);
    const color = it.color || DS_PALETTE[i%DS_PALETTE.length];
    // الخلفية والعمود الملوّن يُرسمان أولاً حتى لا يغطيا النص لاحقاً
    svg += `<rect x="${rightPad}" y="${y}" width="${W}" height="${barH}" rx="5" fill="#eef1f5"/>`;
    svg += `<rect x="${rightPad}" y="${y}" width="${barW}" height="${barH}" rx="5" fill="${color}"/>`;
    // اسم العنصر يُرسم فوق كل شيء ليبقى ظاهراً دائماً
    svg += `<text x="${W+leftPad+rightPad-4}" y="${y+barH/2+4}" text-anchor="end" font-size="11.5" fill="#1a202c" font-weight="700">${dsEsc(it.label)}</text>`;
    // القيمة: داخل العمود إن كان عريضاً كفاية (نص أبيض)، وإلا خارجه بلون داكن كي لا تختفي
    if(barW > 34){
      svg += `<text x="${rightPad+8}" y="${y+barH/2+4}" font-size="12" font-weight="700" fill="#fff">${dsEsc(dsFmt(it.value))}</text>`;
    } else {
      svg += `<text x="${rightPad+barW+6}" y="${y+barH/2+4}" font-size="12" font-weight="700" fill="#1a202c">${dsEsc(dsFmt(it.value))}</text>`;
    }
  });
  svg += `</svg>`;
  // مفتاح ألوان ثابت أسفل الرسم يربط كل لون باسمه وقيمته، احتياطاً حتى لو تراكب أي نص داخل الرسم
  let legend = '<div class="ds-legend">' + items.map((it,i)=>{
    const color = it.color || DS_PALETTE[i%DS_PALETTE.length];
    return `<span class="ds-legend-item"><span class="ds-legend-dot" style="background:${color}"></span>${dsEsc(it.label)}: ${dsFmt(it.value)}</span>`;
  }).join('') + '</div>';
  return svg + legend;
}

function donutChart(items, opts){
  opts = opts || {};
  items = items.filter(it=>it.value>0);
  const total = items.reduce((s,i)=>s+i.value,0);
  if(!total) return '<div class="ds-chart-empty">لا توجد بيانات كافية لعرض هذا الرسم</div>';
  const cx=110, cy=110, rOuter=90, rInner=54;
  let angle=-90, paths='';
  items.forEach((it,i)=>{
    const frac = it.value/total;
    const sweep = frac*360;
    const color = it.color || DS_PALETTE[i%DS_PALETTE.length];
    const large = sweep>180?1:0;
    const a1 = angle*Math.PI/180, a2=(angle+sweep)*Math.PI/180;
    const x1=cx+rOuter*Math.cos(a1), y1=cy+rOuter*Math.sin(a1);
    const x2=cx+rOuter*Math.cos(a2), y2=cy+rOuter*Math.sin(a2);
    const xi1=cx+rInner*Math.cos(a2), yi1=cy+rInner*Math.sin(a2);
    const xi2=cx+rInner*Math.cos(a1), yi2=cy+rInner*Math.sin(a1);
    paths += `<path d="M${x1},${y1} A${rOuter},${rOuter} 0 ${large} 1 ${x2},${y2} L${xi1},${yi1} A${rInner},${rInner} 0 ${large} 0 ${xi2},${yi2} Z" fill="${color}"/>`;
    angle += sweep;
  });
  const centerLabel = opts.centerLabel || (total.toLocaleString('fr-DZ'));
  const centerSub = opts.centerSub || 'المجموع';
  let svg = `<svg viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:220px;height:auto;display:block;margin:0 auto;direction:ltr;font-family:Tajawal,sans-serif">`;
  svg += paths;
  svg += `<text x="110" y="106" text-anchor="middle" font-size="17" font-weight="900" fill="#0f2540">${dsEsc(centerLabel)}</text>`;
  svg += `<text x="110" y="124" text-anchor="middle" font-size="10.5" fill="#6b7280">${dsEsc(centerSub)}</text>`;
  svg += `</svg>`;
  let legend = '<div class="ds-legend">' + items.map((it,i)=>{
    const color = it.color || DS_PALETTE[i%DS_PALETTE.length];
    return `<span class="ds-legend-item"><span class="ds-legend-dot" style="background:${color}"></span>${dsEsc(it.label)} (${it.value.toLocaleString('fr-DZ')})</span>`;
  }).join('') + '</div>';
  return svg + legend;
}

function gaugeChart(pct, label){
  pct = Math.max(0, Math.min(100, pct));
  const cx=110, cy=110, r=85;
  const a1=-180, a2 = -180 + (pct/100)*180;
  const rad = d=>d*Math.PI/180;
  const x1=cx+r*Math.cos(rad(a1)), y1=cy+r*Math.sin(rad(a1));
  const x2=cx+r*Math.cos(rad(a2)), y2=cy+r*Math.sin(rad(a2));
  const large = (a2-a1)>180?1:0;
  const color = pct<40?'#c53030':(pct<70?'#dd6b20':'#38a169');
  let svg = `<svg viewBox="0 0 220 130" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:260px;height:auto;display:block;margin:0 auto;direction:ltr;font-family:Tajawal,sans-serif">`;
  svg += `<path d="M${cx-r},${cy} A${r},${r} 0 1 1 ${cx+r},${cy}" fill="none" stroke="#eef1f5" stroke-width="18" stroke-linecap="round"/>`;
  svg += `<path d="M${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2}" fill="none" stroke="${color}" stroke-width="18" stroke-linecap="round"/>`;
  svg += `<text x="110" y="95" text-anchor="middle" font-size="26" font-weight="900" fill="#0f2540">${pct}%</text>`;
  svg += `<text x="110" y="118" text-anchor="middle" font-size="11" fill="#6b7280">${dsEsc(label)}</text>`;
  svg += `</svg>`;
  return svg;
}

function groupedBarChart(metrics, labelA, labelB, colorA, colorB){
  const max = Math.max(...metrics.flatMap(m=>[m.a,m.b]), 1);
  const W=300, barH=16, gap=6, groupGap=20, leftPad=130, rightPad=55;
  let y=10;
  const totalH = metrics.length*(2*barH+gap+groupGap)+10;
  let svg = `<svg viewBox="0 0 ${W+leftPad+rightPad} ${totalH}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;direction:ltr;font-family:Tajawal,sans-serif">`;
  metrics.forEach(m=>{
    const wA = Math.max((m.a/max)*W,2), wB = Math.max((m.b/max)*W,2);
    // الأعمدة تُرسم أولاً حتى لا تغطي النصوص لاحقاً
    svg += `<rect x="${rightPad}" y="${y}" width="${wA}" height="${barH}" rx="4" fill="${colorA}"/>`;
    svg += `<rect x="${rightPad}" y="${y+barH+3}" width="${wB}" height="${barH}" rx="4" fill="${colorB}"/>`;
    // اسم المؤشر
    svg += `<text x="${W+leftPad+rightPad-4}" y="${y+barH+3}" text-anchor="end" font-size="11.5" fill="#1a202c" font-weight="700">${dsEsc(m.label)}</text>`;
    // القيمتان: داخل العمود إن كان عريضاً كفاية، وإلا خارجه بلون داكن
    if(wA>26){
      svg += `<text x="${rightPad+6}" y="${y+barH-4}" font-size="10" font-weight="700" fill="#fff">${dsEsc(dsFmt(m.a))}</text>`;
    } else {
      svg += `<text x="${rightPad+wA+5}" y="${y+barH-4}" font-size="10" font-weight="700" fill="#1a202c">${dsEsc(dsFmt(m.a))}</text>`;
    }
    if(wB>26){
      svg += `<text x="${rightPad+6}" y="${y+2*barH-1}" font-size="10" font-weight="700" fill="#fff">${dsEsc(dsFmt(m.b))}</text>`;
    } else {
      svg += `<text x="${rightPad+wB+5}" y="${y+2*barH-1}" font-size="10" font-weight="700" fill="#1a202c">${dsEsc(dsFmt(m.b))}</text>`;
    }
    y += 2*barH+gap+groupGap;
  });
  svg += `</svg>`;
  const legend = `<div class="ds-legend"><span class="ds-legend-item"><span class="ds-legend-dot" style="background:${colorA}"></span>${dsEsc(labelA)}</span><span class="ds-legend-item"><span class="ds-legend-dot" style="background:${colorB}"></span>${dsEsc(labelB)}</span></div>`;
  return svg+legend;
}

// ── Season history (comparison) ──
function dsGetHistory(){
  try{ return JSON.parse(_ss.getItem('moudawana_history')||'{}'); }catch(e){ return {}; }
}
function dsLabelFor(k){ return k==='__current__' ? 'الموسم الحالي (مباشر)' : k; }
function dsGetSeasonData(key, liveData){
  if(key==='__current__') return liveData;
  const hist = dsGetHistory();
  return hist[key] ? hist[key].data : null;
}
function populateStatsSeasonSelectors(liveData){
  const history = dsGetHistory();
  const keys = Object.keys(history);
  const secA = document.getElementById('dsSeasonA'), secB = document.getElementById('dsSeasonB');
  const card = document.getElementById('dsComparisonCard');
  if(!secA || !secB || !card) return;
  const values = ['__current__'].concat(keys);
  if(values.length < 2){ card.style.display='none'; return; }
  const options = values.map(v=>`<option value="${dsEsc(v)}">${dsEsc(dsLabelFor(v))}</option>`);
  secA.innerHTML = options.join('');
  secB.innerHTML = options.join('');
  secA.value = '__current__';
  secB.value = keys[keys.length-1];
  card.style.display = 'block';
}
function renderStatsComparison(){
  const ka = document.getElementById('dsSeasonA').value;
  const kb = document.getElementById('dsSeasonB').value;
  const liveData = gatherFullData();
  const da = dsGetSeasonData(ka, liveData), db = dsGetSeasonData(kb, liveData);
  const box = document.getElementById('dsComparisonChart');
  if(!da || !db){ box.innerHTML = '<div class="ds-chart-empty">يرجى اختيار موسمين صالحين للمقارنة</div>'; return; }
  const sa = computeStats(da), sb = computeStats(db);
  const metrics = [
    {label:'إجمالي النفقات (دج)', a:sa.totalExp, b:sb.totalExp},
    {label:'إجمالي الإيرادات (دج)', a:sa.totalRec, b:sb.totalRec},
    {label:'عدد المنخرطين', a:sa.participants, b:sb.participants},
    {label:'عدد الأنشطة المبرمجة', a:sa.totalActivities, b:sb.totalActivities},
    {label:'إجمالي الموارد البشرية', a:sa.totalHR, b:sb.totalHR},
  ];
  box.innerHTML = groupedBarChart(metrics, dsLabelFor(ka), dsLabelFor(kb), '#2c5282', '#c05621');
}

// ── Reading guide toggle ──
function toggleStatsGuide(){
  const panel = document.getElementById('dsGuidePanel');
  const btn = document.getElementById('dsGuideToggleBtn');
  if(!panel) return;
  const show = panel.style.display === 'none';
  panel.style.display = show ? 'block' : 'none';
  if(btn) btn.textContent = show ? '📘 إخفاء دليل القراءة' : '📘 دليل قراءة البيانات والمخططات';
  if(show) panel.scrollIntoView({behavior:'smooth', block:'nearest'});
}

// ── Chart type legend (used as small badges on each chart card) ──
const CHART_TYPE_INFO = {
  bar:     {icon:'📊', label:'أعمدة',  desc:'مخطط أعمدة: الشريط الأطول = القيمة الأكبر. الرقم داخل الشريط هو القيمة الفعلية.'},
  donut:   {icon:'🍩', label:'دائري',  desc:'مخطط دائري: كل قطاع = نسبة عنصر من المجموع الظاهر في المركز. طابق الألوان مع القائمة أسفل الرسم.'},
  gauge:   {icon:'⏱️', label:'مقياس',  desc:'مخطط مقياس: نسبة مئوية من 0% إلى 100%. أحمر = ضعيف (<40%)، برتقالي = متوسط (40-70%)، أخضر = جيد (>70%).'},
  grouped: {icon:'📶', label:'مقارنة', desc:'مخطط مقارنة مزدوج: شريطان متجاوران بلونين مختلفين لكل مؤشر، لمقارنة موسمين.'}
};
function dsChartBadge(type){
  const info = CHART_TYPE_INFO[type];
  if(!info) return '';
  return `<span class="ds-chart-badge" title="${dsEsc(info.desc)}">${info.icon} ${info.label}</span>`;
}

// ── Main render ──
function refreshStats(){
  const data = gatherFullData();
  const s = computeStats(data);
  const instName = data.i_name || data.c_inst || 'مؤسسة الشباب';
  const season = (data.c_season_from||'')+' — '+(data.c_season_to||'');
  document.getElementById('dsInstLabel').textContent = `${instName} · الموسم التنشيطي ${season.trim()==='—'?'—':season} · محسوبة تلقائياً من بيانات الأقسام السابقة`;

  const alerts = [];
  if(s.balance < 0){
    alerts.push({type:'danger', text:`⚠️ عجز في الميزانية: النفقات تفوق الإيرادات بمقدار ${dsFmt(Math.abs(s.balance))} دج`});
  } else if(s.totalExp>0 || s.totalRec>0){
    alerts.push({type:'ok', text:`✅ الميزانية متوازنة أو بفائض قدره ${dsFmt(s.balance)} دج`});
  }
  if(s.eqTotal>0 && s.eqPct<40){
    alerts.push({type:'warn', text:`⚠️ نسبة كفاية التجهيزات البيداغوجية منخفضة (${s.eqPct}%) — يُنصح بمراجعة قسم التجهيزات`});
  }
  if(s.committeeExists && !s.committeeActive){
    alerts.push({type:'warn', text:'⚠️ اللجنة البيداغوجية موجودة لكنها غير مفعّلة حالياً'});
  }
  if(!s.cellExists){
    alerts.push({type:'info', text:'ℹ️ خلية الإصغاء ووقاية صحة الشباب غير مفعّلة — تحقّق من صفحة التنظيم البيداغوجي'});
  }
  document.getElementById('dsAlerts').innerHTML = alerts.map(a=>`<div class="ds-alert ${a.type}">${a.text}</div>`).join('');

  const kpis = [
    {icon:'💸',label:'إجمالي النفقات',value:dsFmt(s.totalExp)+' دج',cls:''},
    {icon:'💰',label:'إجمالي الإيرادات',value:dsFmt(s.totalRec)+' دج',cls:'c-green'},
    {icon:'⚖️',label:'الرصيد الصافي',value:dsFmt(s.balance)+' دج',cls: s.balance<0?'c-red':'c-green', valCls: s.balance<0?'neg':'pos'},
    {icon:'🗓️',label:'عدد الأنشطة المبرمجة',value:s.totalActivities,cls:'c-orange'},
    {icon:'👥',label:'إجمالي الموارد البشرية',value:s.totalHR,cls:''},
    {icon:'🧑‍🤝‍🧑',label:'عدد المنخرطين المتوقع',value:dsFmt(s.participants),cls:'c-green'},
    {icon:'🎯',label:'نسبة التأطير',value:s.framingRatio.toFixed(1)+'%',cls:'c-orange'},
    {icon:'🤝',label:'عدد الجمعيات الشريكة',value:s.assocConvCount+s.assocLibreCount,cls:''},
  ];
  document.getElementById('dsKpiGrid').innerHTML = kpis.map(k=>`
    <div class="ds-kpi-card ${k.cls}">
      <div class="ds-kpi-icon">${k.icon}</div>
      <div class="ds-kpi-label">${k.label}</div>
      <div class="ds-kpi-value ${k.valCls||''}">${k.value}</div>
    </div>`).join('');

  const charts = [];
  charts.push({title:'👥 توزيع الموارد البشرية', type:'bar', html: barChart([
    {label:'بيداغوجيون', value:s.pedRows.length, color:'#2c5282'},
    {label:'إداريون', value:s.admRows.length, color:'#c05621'},
    {label:'متعاقدون/متطوعون', value:s.contractRows.length, color:'#276749'},
    {label:'جمعويون', value:s.assocFrameRows.length, color:'#805ad5'},
  ])});
  charts.push({title:'⚖️ التوازن المالي (نفقات/إيرادات)', type:'donut', html: donutChart([
    {label:'النفقات', value:s.totalExp, color:'#c53030'},
    {label:'الإيرادات', value:s.totalRec, color:'#38a169'},
  ], {centerLabel: dsFmt(s.totalExp+s.totalRec), centerSub:'إجمالي الحركة (دج)'})});
  charts.push({title:'📊 توزيع النفقات حسب البند الرئيسي', type:'bar', html: barChart(
    Object.entries(s.expByCat).map(([label,value])=>({label,value}))
  )});
  charts.push({title:'🚻 توزيع المنخرطين حسب الجنس', type:'donut', html: donutChart([
    {label:'ذكور', value:s.genderM, color:'#2c5282'},
    {label:'إناث', value:s.genderF, color:'#c05621'},
  ], {centerLabel: dsFmt(s.genderM+s.genderF), centerSub:'المجموع'})});
  charts.push({title:'🧩 عدد الأنشطة المبرمجة حسب كل ميدان', type:'bar', html: barChart(
    Object.entries(s.byDomain).map(([label,value])=>({label,value}))
  )});
  charts.push({title:'🛠️ مؤشر كفاية التجهيزات البيداغوجية', type:'gauge', html: s.eqTotal>0 ?
    gaugeChart(s.eqPct, `${s.eqYes} من ${s.eqTotal} تجهيزات متوفرة`) :
    '<div class="ds-chart-empty">لم يتم تعبئة قسم التجهيزات بعد</div>'});
  charts.push({title:'🤝 الجمعيات: متعاقدة مقابل غير متعاقدة', type:'donut', html: donutChart([
    {label:'متعاقدة', value:s.assocConvCount, color:'#2c5282'},
    {label:'غير متعاقدة', value:s.assocLibreCount, color:'#c05621'},
  ], {centerLabel: (s.assocConvCount+s.assocLibreCount), centerSub:'إجمالي الجمعيات'})});
  charts.push({title:'📈 نسبة تغطية النفقات بالإيرادات', type:'gauge', html: gaugeChart(s.budgetCoverage, 'نسبة تغطية النفقات المقدّرة بالإيرادات المتوقعة')});

  document.getElementById('dsChartGrid').innerHTML = charts.map(c=>`
    <div class="ds-chart-card"><h3>${c.title}${dsChartBadge(c.type)}</h3>${c.html}</div>`).join('');

  const rows = [
    ['المالية','إجمالي النفقات التقديرية', dsFmt(s.totalExp)+' دج',''],
    ['المالية','إجمالي الإيرادات التقديرية', dsFmt(s.totalRec)+' دج',''],
    ['المالية','الرصيد الصافي', dsFmt(s.balance)+' دج', s.balance<0?'عجز':'فائض/متوازن'],
    ...Object.entries(s.expByCat).map(([cat,v])=>['المالية','نفقات: '+cat, dsFmt(v)+' دج','']),
    ['الموارد البشرية','الإطارات البيداغوجية والموظفون في حالة القيام بالخدمة', s.pedRows.length, ''],
    ['الموارد البشرية','الإطارات الإدارية', s.admRows.length, ''],
    ['الموارد البشرية','المتعاقدون/المتطوعون', s.contractRows.length, ''],
    ['الموارد البشرية','المؤطرون الجمعويون', s.assocFrameRows.length, ''],
    ['الموارد البشرية','إجمالي الموارد البشرية', s.totalHR, ''],
    ['المنخرطون','عدد المنخرطين — ذكور', dsFmt(s.genderM), ''],
    ['المنخرطون','عدد المنخرطين — إناث', dsFmt(s.genderF), ''],
    ['المنخرطون','إجمالي المنخرطين المتوقع', dsFmt(s.participants), ''],
    ['المنخرطون','نسبة التأطير', s.framingRatio.toFixed(1)+'%', ''],
    ['الأنشطة','إجمالي الأنشطة المبرمجة (دائمة + مؤقتة)', s.totalActivities, ''],
    ...Object.entries(s.byDomain).map(([d,v])=>['الأنشطة','أنشطة ميدان: '+d, v, '']),
    ['الجمعيات','الجمعيات المتعاقدة', s.assocConvCount, ''],
    ['الجمعيات','الجمعيات غير المتعاقدة', s.assocLibreCount, ''],
    ['التجهيزات','نسبة كفاية التجهيزات البيداغوجية', s.eqTotal>0 ? s.eqPct+'%' : 'غير محدد', s.eqTotal>0?`${s.eqYes}/${s.eqTotal}`:''],
    ['التنظيم البيداغوجي','حالة اللجنة البيداغوجية', s.committeeExists ? (s.committeeActive?'موجودة وفعّالة':'موجودة وغير مفعّلة') : 'غير موجودة', ''],
    ['التنظيم البيداغوجي','حالة خلية الإصغاء ووقاية الصحة', s.cellExists?'مفعّلة':'غير مفعّلة', ''],
  ];
  document.getElementById('dsSummaryTable').querySelector('tbody').innerHTML =
    rows.map(r=>`<tr><td class="label">${dsEsc(r[0])}</td><td class="label">${dsEsc(r[1])}</td><td><strong>${dsEsc(r[2])}</strong></td><td>${dsEsc(r[3])}</td></tr>`).join('');

  populateStatsSeasonSelectors(data);
}

function exportStatsHtml(){
  const kpiHtml = document.getElementById('dsKpiGrid').innerHTML;
  const chartHtml = document.getElementById('dsChartGrid').innerHTML;
  const alertsHtml = document.getElementById('dsAlerts').innerHTML;
  const tableHtml = document.getElementById('dsSummaryTable').outerHTML;
  const instLabel = document.getElementById('dsInstLabel').textContent;
  const name = document.getElementById('i_name')?.value || 'تقرير';
  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">
<title>تقرير إحصائي — ${dsEsc(name)}</title>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;900&display=swap" rel="stylesheet">
<style>
body{font-family:'Tajawal',sans-serif;direction:rtl;background:#eef1f5;color:#1a202c;margin:0;padding:1.5rem}
h1{color:#0f2540;font-size:1.3rem;margin-bottom:.3rem}
p.sub{color:#6b7280;font-size:12.5px;margin-bottom:1.2rem}
.ds-alerts{display:flex;flex-direction:column;gap:8px;margin-bottom:1.2rem;max-width:1300px;margin-inline:auto}
.ds-alert{border-radius:10px;padding:.7rem 1rem;font-size:13px;font-weight:600}
.ds-alert.danger{background:#fff5f5;color:#c53030;border:1px solid #feb2b2}
.ds-alert.warn{background:#fffaf0;color:#c05621;border:1px solid #fbd38d}
.ds-alert.info{background:#ebf8ff;color:#2b6cb0;border:1px solid #90cdf4}
.ds-alert.ok{background:#f0fff4;color:#276749;border:1px solid #9ae6b4}
.ds-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:1.5rem;max-width:1300px;margin-inline:auto}
.ds-kpi-card{background:#fff;border-radius:12px;padding:.9rem 1rem;box-shadow:0 2px 10px rgba(0,0,0,0.07);border-right:4px solid #2c5282}
.ds-kpi-icon{font-size:19px}.ds-kpi-label{font-size:11px;color:#6b7280;font-weight:700;margin-top:5px}
.ds-kpi-value{font-size:1.35rem;font-weight:900;margin-top:2px;color:#2c5282}
.ds-chart-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px;margin-bottom:1.5rem;max-width:1300px;margin-inline:auto}
.ds-chart-card{background:#fff;border-radius:12px;padding:1rem 1.1rem;box-shadow:0 2px 10px rgba(0,0,0,0.07)}
.ds-chart-card h3{font-size:13px;font-weight:800;color:#2c5282;margin-bottom:.8rem}
.ds-legend{display:flex;flex-wrap:wrap;gap:9px;margin-top:.6rem;justify-content:center}
.ds-legend-item{display:flex;align-items:center;gap:5px;font-size:11px;color:#6b7280}
.ds-legend-dot{width:9px;height:9px;border-radius:3px;display:inline-block}
.ds-chart-badge{display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:#fff;background:#8797ab;border-radius:20px;padding:2px 9px;margin-inline-start:6px;cursor:help;vertical-align:middle}
.ds-guide-card{background:#fff;border-radius:12px;padding:1.1rem 1.2rem;box-shadow:0 2px 10px rgba(0,0,0,0.07);margin-bottom:1.3rem;border:1px solid #dfe3ea;max-width:1300px;margin-inline:auto}
.ds-guide-card>h3{font-size:14px;font-weight:900;color:#2c5282;margin-bottom:.9rem}
.ds-guide-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
.ds-guide-block{background:#f8f9fb;border-radius:10px;padding:.8rem .9rem}
.ds-guide-block-title{font-size:12.5px;font-weight:800;color:#0f2540;margin-bottom:.5rem}
.ds-guide-block p{font-size:11.5px;color:#4a5568;line-height:1.7;margin:0}
.ds-guide-block ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.ds-guide-block ul li{font-size:11.5px;color:#4a5568;line-height:1.5;display:flex;align-items:flex-start;gap:6px}
.ds-guide-swatch{display:inline-block;width:11px;height:11px;border-radius:3px;flex:none;margin-top:2px}
table{width:100%;border-collapse:collapse;font-size:12.5px;max-width:1300px;margin:0 auto;background:#fff}
th,td{border:1px solid #dfe3ea;padding:7px 10px;text-align:center}
th{background:#0f2540;color:#fff}
td.label{text-align:right;font-weight:600;background:#f8f9fb}
footer{text-align:center;color:#6b7280;font-size:11px;padding:1.5rem}
</style></head><body>
<h1>📊 تقرير إحصائي — لوحة الإحصائيات والتقارير</h1>
<p class="sub">${dsEsc(instLabel)} — تاريخ الاستخراج: ${new Date().toLocaleDateString('fr-DZ')}</p>
<div class="ds-guide-card">
  <h3>📘 مفاتيح قراءة البيانات والمخططات</h3>
  <div class="ds-guide-grid">
    <div class="ds-guide-block">
      <div class="ds-guide-block-title">🎨 ألوان بطاقات المؤشرات (KPI)</div>
      <ul>
        <li><span class="ds-guide-swatch" style="background:#2c5282"></span>شريط أزرق: مؤشر عام/محايد</li>
        <li><span class="ds-guide-swatch" style="background:#276749"></span>شريط أخضر: وضعية إيجابية (فائض، نمو)</li>
        <li><span class="ds-guide-swatch" style="background:#dd6b20"></span>شريط برتقالي: مؤشر يستدعي الانتباه</li>
        <li><span class="ds-guide-swatch" style="background:#e53e3e"></span>شريط أحمر: قيمة سلبية (عجز)</li>
      </ul>
    </div>
    <div class="ds-guide-block">
      <div class="ds-guide-block-title">🚦 ألوان شرائط التنبيه</div>
      <ul>
        <li><span class="ds-guide-swatch" style="background:#c53030"></span>أحمر: مشكلة تتطلب تدخلاً فورياً</li>
        <li><span class="ds-guide-swatch" style="background:#dd6b20"></span>برتقالي: نقطة تحتاج مراجعة</li>
        <li><span class="ds-guide-swatch" style="background:#2b6cb0"></span>أزرق: معلومة للاطّلاع فقط</li>
        <li><span class="ds-guide-swatch" style="background:#276749"></span>أخضر: وضعية سليمة</li>
      </ul>
    </div>
    <div class="ds-guide-block">
      <div class="ds-guide-block-title">📊 مخطط الأعمدة</div>
      <p>كل شريط يمثّل عنصرًا؛ الشريط الأطول = القيمة الأكبر. الرقم داخل الشريط هو القيمة الفعلية.</p>
    </div>
    <div class="ds-guide-block">
      <div class="ds-guide-block-title">🍩 المخطط الدائري (الكعكة)</div>
      <p>كل قطاع يمثّل نسبة عنصر من المجموع الكلي المعروض في المركز. القائمة أسفل الرسم تطابق ألوان القطاعات.</p>
    </div>
    <div class="ds-guide-block">
      <div class="ds-guide-block-title">⏱️ مخطط المقياس (Gauge)</div>
      <p>نسبة مئوية من 0% إلى 100%. أحمر أقل من 40%، برتقالي بين 40% و70%، أخضر أكثر من 70%.</p>
    </div>
    <div class="ds-guide-block">
      <div class="ds-guide-block-title">📶 مخطط المقارنة المزدوج</div>
      <p>لكل مؤشر شريطان متجاوران بلونين مختلفين لمقارنة موسمين بشكل مباشر.</p>
    </div>
  </div>
</div>
<div class="ds-alerts">${alertsHtml}</div>
<div class="ds-kpi-grid">${kpiHtml}</div>
<div class="ds-chart-grid">${chartHtml}</div>
<h2 style="max-width:1300px;margin:1rem auto .6rem;color:#0f2540;font-size:15px">📋 الجدول الملخص الشامل</h2>
${tableHtml}
<footer>مُصدَّر من رفيقك الرقمي لإنجاز المشروع التربوي — وزارة الشباب</footer>
</body></html>`;
  const blob = new Blob([html], {type:'text/html;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'تقرير_إحصائي_'+name+'.html';
  a.click();
  URL.revokeObjectURL(url);
  showToast('📤 تم تصدير تقرير HTML مستقل');
}

