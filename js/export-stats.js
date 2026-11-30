// ─── تقرير الإحصائيات والتقارير: طباعة PDF أو تصدير Word، منفصلاً عن مخطط العمل ───

// طباعة لوحة الإحصائيات وحدها (يختار المستخدم «حفظ بتنسيق PDF» من نافذة الطباعة)
function printStats(){
  if(typeof refreshStats==='function') refreshStats();
  if(typeof updatePrintFooters==='function') updatePrintFooters();
  document.querySelectorAll('.page').forEach(function(p){ if(p.id!=='p-stats') p.setAttribute('data-hide-print','1'); });
  document.body.classList.add('printing-stats');
  if(typeof preparePrintValues==='function') preparePrintValues();
  window.print();
}

// تصدير لوحة الإحصائيات إلى ملف Word مستقل (بالمخططات كصور)
async function exportStatsDocx(){
  if(typeof JSZip==='undefined'){ showToast('⚠️ تعذر تحميل مكتبة Word — أعد تحميل الصفحة (Ctrl+F5)'); return; }
  showToast('⏳ جاري إنشاء تقرير الإحصائيات (Word)...');
  if(typeof refreshStats==='function') refreshStats();

  const esc = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const FONT = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>';
  const TEXT_W = 10200;
  const clean = s => String(s==null?'':s).replace(/\s+/g,' ').trim();
  const stripEmoji = s => clean(s).replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\s]+/u,'');

  function run(text,o){
    o=o||{};
    const rPr = `<w:rPr>${FONT}${o.bold?'<w:b/><w:bCs/>':''}${o.color?`<w:color w:val="${o.color}"/>`:''}<w:sz w:val="${o.size||20}"/><w:szCs w:val="${o.size||20}"/><w:rtl/></w:rPr>`;
    return `<w:r>${rPr}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
  }
  function para(text,o){
    o=o||{};
    const shd = o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : '';
    const bdr = o.border ? `<w:pBdr><w:top w:val="single" w:sz="4" w:space="2" w:color="${o.border}"/><w:left w:val="single" w:sz="4" w:space="4" w:color="${o.border}"/><w:bottom w:val="single" w:sz="4" w:space="2" w:color="${o.border}"/><w:right w:val="single" w:sz="4" w:space="4" w:color="${o.border}"/></w:pBdr>` : '';
    const bb = o.borderBottom ? `<w:pBdr><w:bottom w:val="single" w:sz="${o.borderBottom}" w:space="4" w:color="${o.bbColor||'000000'}"/></w:pBdr>` : '';
    return `<w:p><w:pPr>${o.keepNext?'<w:keepNext/>':''}<w:bidi/>${bdr||bb}${shd}<w:spacing w:before="${o.before||0}" w:after="${o.after==null?80:o.after}"/>${o.center?'<w:jc w:val="center"/>':''}</w:pPr>${run(text,o)}</w:p>`;
  }
  function cell(w,text,o){
    o=o||{};
    const fill = o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : '';
    const span = o.span>1 ? `<w:gridSpan w:val="${o.span}"/>` : '';
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span}<w:tcBorders><w:top w:val="single" w:sz="4" w:color="9AA5B1"/><w:left w:val="single" w:sz="4" w:color="9AA5B1"/><w:bottom w:val="single" w:sz="4" w:color="9AA5B1"/><w:right w:val="single" w:sz="4" w:color="9AA5B1"/></w:tcBorders>${fill}<w:tcMar><w:top w:w="40" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tcMar><w:vAlign w:val="center"/></w:tcPr>${para(text,{bold:o.bold,color:o.color,size:o.size||19,after:0,center:o.center})}</w:tc>`;
  }
  function table(widths,rows){   // rows: [{cells:[{t,fill,bold,color,center,span}], header:true}]
    const total = widths.reduce((a,b)=>a+b,0);
    const grid = `<w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
    const trs = rows.map(r=>{
      let ci=0;
      const tcs = r.cells.map(c=>{ const span=c.span||1; let w=0; for(let k=0;k<span;k++) w+=widths[ci+k]||0; ci+=span; return cell(w,c.t,c); }).join('');
      return `<w:tr><w:trPr><w:cantSplit/>${r.header?'<w:tblHeader/>':''}</w:trPr>${tcs}</w:tr>`;
    }).join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:jc w:val="left"/><w:bidiVisual/><w:tblLayout w:type="fixed"/></w:tblPr>${grid}${trs}</w:tbl>`;
  }

  // ── تحويل مخطط SVG إلى صورة PNG لإدراجه في Word ──
  const images = [];   // {name, bytes}
  async function svgToPng(svg){
    const vb = (svg.getAttribute('viewBox')||'0 0 400 300').split(/[\s,]+/).map(Number);
    const w = vb[2]||400, h = vb[3]||300;
    const c = svg.cloneNode(true);
    c.setAttribute('xmlns','http://www.w3.org/2000/svg'); c.setAttribute('width',w); c.setAttribute('height',h);
    c.removeAttribute('style');
    const xml = new XMLSerializer().serializeToString(c);
    const url = URL.createObjectURL(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}));
    try{
      const img = await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=url; });
      const sc = 2.5, cv = document.createElement('canvas'); cv.width=Math.round(w*sc); cv.height=Math.round(h*sc);
      const g = cv.getContext('2d'); g.fillStyle='#ffffff'; g.fillRect(0,0,cv.width,cv.height); g.drawImage(img,0,0,cv.width,cv.height);
      const blob = await new Promise(r=>cv.toBlob(r,'image/png'));
      return {bytes: new Uint8Array(await blob.arrayBuffer()), w:w, h:h};
    } finally { URL.revokeObjectURL(url); }
  }
  async function imagePara(svg, maxInches){
    let png; try{ png = await svgToPng(svg); }catch(e){ return ''; }
    const n = images.length+1; images.push({name:`chart${n}.png`, bytes:png.bytes});
    const wide = png.w>300;
    const wIn = Math.min(maxInches||(wide?6.2:3.0), 6.6);
    const cx = Math.round(wIn*914400), cy = Math.round(cx*png.h/png.w);
    return `<w:p><w:pPr><w:bidi/><w:jc w:val="center"/><w:spacing w:before="40" w:after="80"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="مخطط ${n}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="chart${n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImg${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  }

  const parts = [];
  const val = id => (document.getElementById(id)?.value||'').trim();
  const inst = val('i_name') || val('c_inst') || 'مؤسسة الشباب';
  const comm = val('i_comm') || val('c_comm');
  const season = (val('c_season_from') && val('c_season_to')) ? `${val('c_season_from')}-${val('c_season_to')}` : (val('c_season_from')||'');
  const dateStr = new Date().toLocaleDateString('fr-DZ');

  // العنوان
  parts.push(para('الجمهورية الجزائرية الديمقراطية الشعبية — وزارة الشباب',{bold:true,size:22,center:true,after:20}));
  parts.push(para('تقرير الإحصائيات والتقارير',{bold:true,size:40,color:'1A3A5C',center:true,before:120,after:60}));
  parts.push(para('البرنامج التربوي لمؤسسة الشباب'+(season?` — الموسم التنشيطي ${season}`:''),{bold:true,size:24,color:'C05621',center:true,after:40}));
  parts.push(para(`المؤسسة: ${inst}${comm?' — بلدية: '+comm:''} — تاريخ الإصدار: ${dateStr}`,{size:20,center:true,after:160,borderBottom:12,bbColor:'1A3A5C'}));

  // التنبيهات
  const AL = {danger:['FFF5F5','C53030','FEB2B2'], warn:['FFFAF0','C05621','FBD38D'], info:['EBF8FF','2B6CB0','90CDF4'], ok:['F0FFF4','276749','9AE6B4']};
  const alerts = [...document.querySelectorAll('#dsAlerts .ds-alert')];
  if(alerts.length){
    parts.push(para('التنبيهات',{bold:true,size:26,color:'1A3A5C',keepNext:true,before:80,after:80}));
    alerts.forEach(a=>{
      const k = ['danger','warn','info','ok'].find(x=>a.classList.contains(x)) || 'info';
      parts.push(para(stripEmoji(a.textContent),{bold:true,size:20,fill:AL[k][0],color:AL[k][1],border:AL[k][2],after:80}));
    });
  }

  // المؤشرات الرئيسية (بطاقتان في كل سطر)
  const kpis = [...document.querySelectorAll('#dsKpiGrid .ds-kpi-card')].map(k=>({
    label: clean(k.querySelector('.ds-kpi-label')?.textContent), value: clean(k.querySelector('.ds-kpi-value')?.textContent),
    neg: !!k.querySelector('.ds-kpi-value.neg'), pos: !!k.querySelector('.ds-kpi-value.pos') }));
  if(kpis.length){
    parts.push(para('المؤشرات الرئيسية',{bold:true,size:26,color:'1A3A5C',keepNext:true,before:160,after:80}));
    const W=[2900,2200,2900,2200], rows=[];
    for(let i=0;i<kpis.length;i+=2){
      const a=kpis[i], b=kpis[i+1];
      const cl = k => k&&k.neg ? 'C53030' : (k&&k.pos ? '276749' : '1A3A5C');
      rows.push({cells:[
        {t:a.label,fill:'EEF3F9',bold:true}, {t:a.value,bold:true,size:24,color:cl(a),center:true},
        {t:b?b.label:'',fill:'EEF3F9',bold:true}, {t:b?b.value:'',bold:true,size:24,color:cl(b),center:true}]});
    }
    parts.push(table(W,rows)); parts.push(para('',{size:8,after:60}));
  }

  // المخططات
  const cards = [...document.querySelectorAll('#dsChartGrid .ds-chart-card')];
  if(cards.length){
    parts.push(para('المخططات البيانية',{bold:true,size:26,color:'1A3A5C',keepNext:true,before:160,after:80}));
    for(const card of cards){
      const h3 = card.querySelector('h3')?.cloneNode(true); if(h3) h3.querySelectorAll('.ds-chart-badge').forEach(x=>x.remove());
      parts.push(para(stripEmoji(h3?h3.textContent:''),{bold:true,size:22,color:'C05621',keepNext:true,before:100,after:40}));
      const svg = card.querySelector('svg');
      if(svg){ const x = await imagePara(svg); if(x) parts.push(x); }
      else parts.push(para(clean(card.querySelector('.ds-chart-empty')?.textContent)||'لا توجد بيانات كافية لعرض هذا الرسم',{size:19,color:'718096'}));
      const leg = [...card.querySelectorAll('.ds-legend-item')].map(x=>clean(x.textContent));
      if(leg.length) parts.push(para(leg.join('   ●   '),{size:17,color:'4A5568',center:true,after:100}));
    }
  }

  // مقارنة المواسم (إن كانت ظاهرة)
  const cmp = document.getElementById('dsComparisonCard');
  if(cmp && getComputedStyle(cmp).display!=='none' && cmp.querySelector('svg')){
    const t = stripEmoji(cmp.querySelector('h3')?.textContent||'مقارنة المواسم');
    parts.push(para(t,{bold:true,size:26,color:'1A3A5C',keepNext:true,before:160,after:80}));
    const x = await imagePara(cmp.querySelector('svg'),6.4); if(x) parts.push(x);
    const leg = [...cmp.querySelectorAll('.ds-legend-item')].map(x=>clean(x.textContent));
    if(leg.length) parts.push(para(leg.join('   ●   '),{size:17,color:'4A5568',center:true}));
  }

  // الجدول الملخص الشامل
  const st = document.getElementById('dsSummaryTable');
  if(st){
    parts.push(para('الجدول الملخص الشامل',{bold:true,size:26,color:'1A3A5C',keepNext:true,before:200,after:80}));
    const head = [...st.querySelectorAll('thead th')].map(th=>clean(th.textContent));
    const W=[1900,4900,2000,1400]; const rows=[];
    if(head.length) rows.push({header:true,cells:head.map(h=>({t:h,fill:'1A3A5C',color:'FFFFFF',bold:true,center:true}))});
    [...st.querySelectorAll('tbody tr')].forEach(tr=>{
      const tds=[...tr.children].map(td=>clean(td.textContent));
      rows.push({cells:[{t:tds[0],fill:'EEF3F9',bold:true},{t:tds[1]},{t:tds[2],bold:true,center:true},{t:tds[3]||'',center:true}]});
    });
    parts.push(table(W,rows));
  }
  parts.push(para('تقرير مُولَّد آلياً من بيانات البرنامج «رفيقك الرقمي».',{size:16,color:'718096',center:true,before:200}));

  // ── تجميع الملف ──
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document ${NS}><w:body>${parts.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="500" w:footer="500" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="fr-FR" w:bidi="ar-DZ"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:bidi/></w:pPr></w:style></w:styles>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${images.map((im,i)=>`<Relationship Id="rIdImg${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${im.name}"/>`).join('')}</Relationships>`;
  try{
    const zip = new JSZip();
    zip.file('[Content_Types].xml', contentTypes);
    zip.folder('_rels').file('.rels', rels);
    const wf = zip.folder('word');
    wf.file('document.xml', documentXml); wf.file('styles.xml', stylesXml);
    wf.folder('_rels').file('document.xml.rels', docRels);
    const media = wf.folder('media'); images.forEach(im=>media.file(im.name, im.bytes));
    const blob = await zip.generateAsync({type:'blob', mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'تقرير_الإحصائيات_'+inst+(season?'_'+season:'')+'.docx'; a.style.display='none';
    document.body.appendChild(a); a.click();
    setTimeout(()=>{ a.remove(); URL.revokeObjectURL(url); }, 4000);
    showToast('📄 تم تصدير تقرير الإحصائيات (Word) بنجاح');
  }catch(err){
    console.error(err); showToast('⚠️ حدث خطأ أثناء إنشاء ملف Word');
  }
}
