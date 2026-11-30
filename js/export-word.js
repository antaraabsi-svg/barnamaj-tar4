
// ─── EXPORT WORD (.docx) ───
async function exportDocx(){
  if(!validateBeforeAction('تصدير ملف Word')) return;
  if(typeof JSZip === 'undefined'){
    showToast('⚠️ تعذر تحميل مكتبة Word — تأكد من الاتصال بالإنترنت');
    return;
  }
  showToast('⏳ جاري إنشاء ملف Word...');
  const bodyParts = [];
  const escXml = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  const TEXT_W = 10200; // عرض النص المتاح بوحدة DXA (A4 بهوامش 15 مم تقريباً)
  const BORDER = 'w:val="single" w:sz="4" w:space="0" w:color="000000"';
  const FONT = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>';

  function runXml(text, o){
    const {bold=false, size=20, color=null, underline=null} = o;
    const rPr = `<w:rPr>${FONT}${bold?'<w:b/><w:bCs/>':''}${color?`<w:color w:val="${color}"/>`:''}${underline?`<w:u w:val="${underline}"/>`:''}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/><w:rtl/></w:rPr>`;
    return `<w:r>${rPr}<w:t xml:space="preserve">${escXml(text)}</w:t></w:r>`;
  }
  function para(text, opts={}){
    const {align='right', after=60, before=0, keepNext=false, borderBottom=null} = opts;
    // فقرة RTL: jc=left في bidi تعني "البداية" أي اليمين؛ نستخدم center للتوسيط فقط
    const jc = align==='center' ? '<w:jc w:val="center"/>' : '';
    return `<w:p><w:pPr>${keepNext?'<w:keepNext/>':''}<w:bidi/>${borderBottom?`<w:pBdr><w:bottom w:val="single" w:sz="${borderBottom}" w:space="4" w:color="000000"/></w:pBdr>`:''}<w:spacing w:before="${before}" w:after="${after}"/>${jc}</w:pPr>${text?runXml(text,opts):''}</w:p>`;
  }
  function heading(text, level){
    const sizes = {1:30, 2:24, 3:21};
    const colors = {1:'1A3A5C', 2:'2C5282', 3:'C05621'};
    return para(text, {bold:true, size:sizes[level]||22, color: colors[level], keepNext:true, after:80});
  }
  function fmtDate(v){ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||''); return m? `${m[3]}/${m[2]}/${m[1]}` : (v||''); }

  // استخراج نص خلية كأسطر: يعالج الحقول المتعددة، مربعات الاختيار، القوائم، textarea
  function cellLines(node){
    const lines = [''];
    const push = t => { lines[lines.length-1] += t; };
    const brk = () => { if(lines[lines.length-1] !== '') lines.push(''); };
    const BLOCK = new Set(['DIV','P','BR','LI','TR']);
    function walk(n){
      if(n.nodeType===3){ const t=n.textContent.replace(/\s+/g,' '); if(t.trim()) push((lines[lines.length-1] && !/\s$/.test(lines[lines.length-1])?' ':'')+t.trim()); return; }
      if(n.nodeType!==1) return;
      const tag = n.tagName;
      if(tag==='BUTTON' || n.classList.contains('no-print') || n.classList.contains('pv-cell-hide')) return;
      if(tag==='BR'){ brk(); return; }
      if(tag==='INPUT'){
        const t = (n.type||'').toLowerCase();
        if(t==='checkbox'||t==='radio'){ push((n.checked?'☑ ':'☐ ')); return; }
        const v = t==='date' ? fmtDate(n.value) : n.value;
        if(v) push((lines[lines.length-1]?' ':'')+v);
        return;
      }
      if(tag==='SELECT'){ const o=n.options[n.selectedIndex]; if(o && o.text) push((lines[lines.length-1]?' ':'')+o.text); return; }
      if(tag==='TEXTAREA'){ const parts=(n.value||'').split(/\r?\n/); parts.forEach((l,i)=>{ if(i>0) lines.push(''); push(l); }); return; }
      if(tag==='LABEL'){
        const inp=n.querySelector('input[type=checkbox],input[type=radio]');
        if(inp){ const txt=n.textContent.replace(/\s+/g,' ').trim(); if(lines[lines.length-1]) push('   '); push((inp.checked?'☑ ':'☐ ')+txt); return; }
      }
      const isBlock = BLOCK.has(tag) && !n.classList.contains('chk-group');
      if(isBlock) brk();
      [...n.childNodes].forEach(walk);
      if(isBlock) brk();
    }
    [...node.childNodes].forEach(walk);
    return lines.map(l=>l.trim()).filter((l,i,a)=>l!=='' || a.length===1);
  }

  function cellIsButtonOnly(td){
    return !!td.querySelector('.btn-del,.btn-dup') && !td.querySelector('input:not([type=hidden]),select,textarea');
  }

  function tableXml(table){
    if(table.classList.contains('excl')) return '';
    const trs = [...table.querySelectorAll(':scope > thead > tr, :scope > tbody > tr, :scope > tfoot > tr, :scope > tr')].filter(tr=>!tr.classList.contains('pv-empty-row'));
    if(!trs.length) return '';
    const occ = []; // شبكة الإشغال لدعم rowspan
    const entries = [];
    trs.forEach((tr, r)=>{
      occ[r] = occ[r] || [];
      let c = 0;
      [...tr.children].forEach(td=>{
        if(td.tagName!=='TD' && td.tagName!=='TH') return;
        while(occ[r][c]) c++;
        const cs = Math.max(1, parseInt(td.getAttribute('colspan')||'1',10));
        const rs = Math.max(1, parseInt(td.getAttribute('rowspan')||'1',10));
        for(let i=0;i<rs;i++){ occ[r+i] = occ[r+i]||[]; for(let j=0;j<cs;j++) occ[r+i][c+j]=true; }
        entries.push({td, r, c, cs, rs, isHeader: td.tagName==='TH'});
        c += cs;
      });
    });
    let nCols = 0; entries.forEach(e=>{ nCols = Math.max(nCols, e.c+e.cs); });
    if(!nCols) return '';
    // أعمدة الأزرار (حذف/تكرار) تُحذف
    const hidden = new Set();
    entries.forEach(e=>{ if(!e.isHeader && e.cs===1 && cellIsButtonOnly(e.td)) hidden.add(e.c); });
    hidden.forEach(col=>{ if(entries.some(e=>!e.isHeader && e.c===col && e.cs===1 && !cellIsButtonOnly(e.td) && (e.td.textContent.trim() || e.td.querySelector('input,select,textarea')))) hidden.delete(col); });
    const colMap = []; let vis = 0;
    for(let i=0;i<nCols;i++){ colMap[i] = hidden.has(i) ? -1 : vis++; }
    const visEntries = entries.filter(e=>!(hidden.has(e.c) && e.cs===1));
    if(!vis) return '';
    visEntries.forEach(e=>{
      let first=-1, cnt=0;
      for(let i=e.c;i<e.c+e.cs;i++){ if(colMap[i]>=0){ if(first<0) first=colMap[i]; cnt++; } }
      e.vc = first; e.vs = cnt;
    });
    // محتوى الخلايا وأوزان الأعمدة
    const weights = Array(vis).fill(6);
    visEntries.forEach(e=>{
      e.lines = e.isHeader ? [e.td.textContent.replace(/\s+/g,' ').trim()] : cellLines(e.td);
      if(e.vs===1){
        const longest = Math.max(0, ...e.lines.map(l=>l.length));
        const w = e.isHeader ? Math.min(longest, 14) : Math.min(longest, 40);
        weights[e.vc] = Math.max(weights[e.vc], w);
      }
    });
    const hasHeaderNum = col => visEntries.some(e=>e.vc===col && e.vs===1 && e.isHeader && e.td.textContent.trim()==='#');
    weights.forEach((w,i)=>{ if(hasHeaderNum(i)) weights[i]=3; });
    weights.forEach((w,i)=>{ weights[i] = Math.max(weights[i], 4); });
    const sumW = weights.reduce((a,b)=>a+b,0);
    let widths = weights.map(w=>Math.max(500, Math.floor(TEXT_W*w/sumW)));
    const tot = widths.reduce((a,b)=>a+b,0);
    widths[widths.length-1] += (TEXT_W - tot);
    const tblGrid = `<w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
    // ألوان الرأس حسب فئة الجدول
    const cls = table.className || '';
    const hdr = /tbl-blue/.test(cls) ? {fill:'2C5282',color:'FFFFFF'} : /tbl-orange/.test(cls) ? {fill:'DD6B20',color:'FFFFFF'} : /tbl-green/.test(cls) ? {fill:'38A169',color:'FFFFFF'} : {fill:'E8E6E0',color:'000000'};
    const fontSize = vis>=9 ? 14 : vis>=7 ? 15 : 17;
    // بناء الصفوف
    const rowsXml = trs.map((tr, r)=>{
      const rowEntries = visEntries.filter(e=>e.r===r);
      // خلايا مدموجة رأسياً (متابعة)
      const cont = visEntries.filter(e=>e.rs>1 && r>e.r && r<e.r+e.rs);
      const all = [...rowEntries.map(e=>({e, cont:false})), ...cont.map(e=>({e, cont:true}))].sort((a,b)=>a.e.vc-b.e.vc);
      if(!all.length) return '';
      const isHeadRow = rowEntries.length && rowEntries.every(e=>e.isHeader);
      const tcs = all.map(({e, cont})=>{
        let w = 0; for(let i=e.vc;i<e.vc+e.vs;i++) w += widths[i];
        const isLabel = !e.isHeader && e.td.classList.contains('label');
        let tcPr = `<w:tcW w:w="${w}" w:type="dxa"/>`;
        if(e.vs>1) tcPr += `<w:gridSpan w:val="${e.vs}"/>`;
        if(e.rs>1) tcPr += cont ? '<w:vMerge/>' : '<w:vMerge w:val="restart"/>';
        tcPr += `<w:tcBorders><w:top ${BORDER}/><w:left ${BORDER}/><w:bottom ${BORDER}/><w:right ${BORDER}/></w:tcBorders>`;
        if(e.isHeader) tcPr += `<w:shd w:val="clear" w:color="auto" w:fill="${hdr.fill}"/>`;
        else if(isLabel) tcPr += '<w:shd w:val="clear" w:color="auto" w:fill="F5F4F0"/>';
        tcPr += '<w:vAlign w:val="center"/>';
        let content;
        if(cont) content = para('',{size:fontSize});
        else {
          const lines = e.lines.length ? e.lines : [''];
          const align = (isLabel || (lines.some(l=>l.length>60))) ? 'right' : 'center';
          content = lines.map(l=>para(l,{bold:e.isHeader||isLabel, size:e.isHeader?fontSize:fontSize, color:e.isHeader?hdr.color:null, align:e.isHeader?'center':align, after:20})).join('');
        }
        return `<w:tc><w:tcPr>${tcPr}</w:tcPr>${content}</w:tc>`;
      }).join('');
      return `<w:tr><w:trPr><w:cantSplit/>${isHeadRow?'<w:tblHeader/>':''}</w:trPr>${tcs}</w:tr>`;
    }).join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="${TEXT_W}" w:type="dxa"/><w:jc w:val="left"/><w:bidiVisual/><w:tblBorders><w:top ${BORDER}/><w:left ${BORDER}/><w:bottom ${BORDER}/><w:right ${BORDER}/><w:insideH ${BORDER}/><w:insideV ${BORDER}/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr>${tblGrid}${rowsXml}</w:tbl>`;
  }

  // فقرة من عدة مقاطع (نص عادي + قيم مسطّرة بنقاط)
  function runsPara(parts, opts={}){
    const {align='right', after=60, before=0} = opts;
    const jc = align==='center' ? '<w:jc w:val="center"/>' : '';
    const runs = parts.map(pt=>runXml(pt.text, Object.assign({}, opts, pt))).join('');
    return `<w:p><w:pPr><w:bidi/><w:spacing w:before="${before}" w:after="${after}"/>${jc}</w:pPr>${runs}</w:p>`;
  }
  const NOB = 'w:val="nil"';
  // خلية بلا حدود أو بحدود مخصصة
  function layoutCell(w, inner, o={}){
    const b = o.border ? `<w:tcBorders><w:top ${o.border}/><w:left ${o.border}/><w:bottom ${o.border}/><w:right ${o.border}/></w:tcBorders>` : `<w:tcBorders><w:top ${NOB}/><w:left ${NOB}/><w:bottom ${NOB}/><w:right ${NOB}/></w:tcBorders>`;
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${b}<w:vAlign w:val="${o.vAlign||'top'}"/></w:tcPr>${inner||para('')}</w:tc>`;
  }
  function layoutTable(widths, cells, o={}){
    const total = widths.reduce((a,b)=>a+b,0);
    const jc = o.center ? 'center' : 'left';
    const grid = `<w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
    const trPr = `<w:trPr><w:cantSplit/>${o.height?`<w:trHeight w:val="${o.height}" w:hRule="atLeast"/>`:''}</w:trPr>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:jc w:val="${jc}"/><w:bidiVisual/><w:tblBorders><w:top ${NOB}/><w:left ${NOB}/><w:bottom ${NOB}/><w:right ${NOB}/><w:insideH ${NOB}/><w:insideV ${NOB}/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr>${grid}<w:tr>${trPr}${cells.join('')}</w:tr></w:tbl>`;
  }
  const DOTTED = ' ';
  function dottedVal(v, minLen){ const t=(v||'').trim(); return t ? '  '+t+'  ' : DOTTED.repeat(minLen||24); }

  function pushTables(el){
    const tables = el.tagName==='TABLE' ? [el] : [...el.querySelectorAll('table')];
    tables.forEach(t=>{ const x=tableXml(t); if(x){ bodyParts.push(x); bodyParts.push(para('',{size:8,after:40})); } });
  }
  function chkGroupXml(div){
    const lines = cellLines(div);
    return lines.map(l=>para(l,{size:18})).join('');
  }

  if(window.applyExclMarks) window.applyExclMarks();
  const pages = [...document.querySelectorAll('.page')].filter(p=>!p.classList.contains('excl-page') && p.id!=='p-stats');   // الإحصائيات تُصدَّر في ملف مستقل (export-stats.js)
  if(!pages.length){ showToast('⚠️ كل الصفحات مستبعدة — لا يوجد ما يُصدَّر'); return; }
  if(window.markEmptyRowsForOutput) window.markEmptyRowsForOutput();
  pages.forEach((page, idx)=>{
    const paper = page.querySelector('.paper');
    if(!paper) return;
    if(idx>0) bodyParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    [...paper.children].forEach(el=>{
      if(el.classList.contains('no-print') || el.classList.contains('excl')) return;
      if(el.classList.contains('sec-h1')) bodyParts.push(heading(el.textContent.trim(),1));
      else if(el.classList.contains('sec-h2')) bodyParts.push(heading(el.textContent.trim(),2));
      else if(el.classList.contains('sec-h3')) bodyParts.push(heading(el.textContent.trim(),3));
      else if(el.tagName==='TABLE' || el.classList.contains('table-scroll')) pushTables(el);
      else if(el.tagName==='BUTTON' || el.classList.contains('print-footer') || el.classList.contains('page-nav') || [...el.classList].some(c=>c.startsWith('ds-'))) return;
      else if(el.classList.contains('budget-total') || el.tagName==='P'){
        const t = cellLines(el).join(' ');
        if(t) bodyParts.push(para(t,{bold:true,size:20}));
      }
      else if(el.classList.contains('chk-group')){ const t=chkGroupXml(el); if(t) bodyParts.push(t); }
      else if(el.classList.contains('off-header-simple')){
        const l1 = el.querySelector('.rep-line1')?.textContent.trim() || '';
        const l2 = el.querySelector('.rep-line2')?.textContent.trim() || '';
        if(l1 || l2){
          bodyParts.push(para(l1,{bold:true,size:30,align:'center',after:40}));
          bodyParts.push(para(l2,{bold:true,size:28,align:'center',after:160,borderBottom:18}));
        } else bodyParts.push(para(el.textContent.replace(/\s+/g,' ').trim(),{size:16,align:'center'}));
      }
      else if(el.classList.contains('cover-dept-row')){
        const rightLabel = el.querySelector('.cover-dept-right div')?.textContent.trim() || '';
        const rightVal = el.querySelector('.cover-dept-right input,.cover-dept-right textarea')?.value || '';
        const leftLabel = el.querySelector('.cover-dept-left')?.textContent.trim() || '';
        const wR = 5100, wL = 5100;
        const rightInner = para(rightLabel,{bold:true,size:26,after:60}) + runsPara([{text:dottedVal(rightVal,22),underline:'dotted',size:24}],{align:'center',after:40});
        const leftInner = para(leftLabel,{bold:true,size:26,align:'center'});
        // الخلية الأولى = أقصى اليمين (جدول RTL)
        bodyParts.push(layoutTable([wR,wL],[layoutCell(wR,rightInner), layoutCell(wL,leftInner)]));
      }
      else if(el.classList.contains('cover-seal')){
        const h1 = el.querySelector('h1')?.textContent.trim() || '';
        const h2 = el.querySelector('h2')?.textContent.trim() || '';
        const wS = 6000;
        const inner = para(h1,{bold:true,size:64,align:'center',before:360,after:120}) + para(h2,{bold:true,size:30,align:'center',after:360});
        bodyParts.push(para('',{size:20,before:600,after:200}));
        bodyParts.push(layoutTable([wS],[layoutCell(wS,inner,{border:'w:val="single" w:sz="18" w:space="0" w:color="DD6B20"',vAlign:'center'})],{center:true}));
        bodyParts.push(para('',{size:20,after:200}));
      }
      else if(el.classList.contains('cover-meta')){
        [...el.children].forEach(row=>{
          const inp = row.querySelector('input,textarea');
          const label = [...row.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').replace(/\s+/g,' ').trim();
          bodyParts.push(runsPara([{text:label+' '},{text:dottedVal(inp?inp.value:'',34),underline:'dotted'}],{size:32,after:160,before:120}));
        });
      }
      else if(el.classList.contains('cover-season')){
        const inputs = [...el.querySelectorAll('input,textarea')].map(i=>i.value);
        const parts = [{text:'الموسم التنشيطي: ',bold:true}];
        inputs.forEach((v,i)=>{ if(i>0) parts.push({text:'  —  ',bold:true}); parts.push({text:dottedVal(v,6),bold:true,underline:'dotted'}); });
        bodyParts.push(runsPara(parts,{size:40,align:'center',before:500,after:100,bold:true}));
      }
      else if(el.classList.contains('sig-row')){
        const boxes = [...el.children];
        const n = boxes.length;
        const gap = 300;
        const wBox = Math.floor((TEXT_W - gap*(n-1))/n);
        const widths = [], cells = [];
        boxes.forEach((box,i)=>{
          if(i>0){ widths.push(gap); cells.push(layoutCell(gap,'')); }
          widths.push(wBox);
          const title = box.querySelector('strong')?.textContent.replace(/\s+/g,' ').trim() || '';
          const sub = box.querySelector('span')?.textContent.replace(/\s+/g,' ').trim() || '';
          const inner = para(title,{bold:true,size:22,align:'center',before:100,after:900}) + para(sub,{size:20,align:'center',after:80});
          cells.push(layoutCell(wBox,inner,{border:BORDER}));
        });
        bodyParts.push(para('',{size:16,after:200}));
        // الصندوق الأول من اليمين → الأخير أقصى اليسار (كما في النموذج)
        bodyParts.push(layoutTable(widths,cells,{height:2400}));
        bodyParts.push(para('',{size:8,after:40}));
      }
      else if(el.classList.contains('field-row')){
        const parts = [];
        [...el.children].forEach(ch=>{
          if(ch.tagName==='LABEL') parts.push({text:ch.textContent.replace(/\s+/g,' ').trim()+' ',bold:true});
          else if(ch.tagName==='INPUT'||ch.tagName==='SELECT'||ch.tagName==='TEXTAREA'){
            const v = ch.tagName==='SELECT' ? (ch.options[ch.selectedIndex]?.text||'') : (ch.type==='date' ? fmtDate(ch.value) : ch.value);
            parts.push({text:dottedVal(v,18),underline:'dotted'}); parts.push({text:'      '});
          }
        });
        if(parts.length) bodyParts.push(runsPara(parts,{size:22,after:100,before:60}));
      }
      else if(el.tagName==='TEXTAREA'){
        bodyParts.push(para(el.value||''));
      }
      else if(el.querySelector && el.querySelector('table')) pushTables(el);
      else if(el.querySelector && el.querySelector('textarea')){
        cellLines(el).forEach(l=>bodyParts.push(para(l)));
      }
    });
  });

  if(window.unmarkEmptyRowsForOutput) window.unmarkEmptyRowsForOutput();
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${bodyParts.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="500" w:footer="500" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;

  try{
    const zip = new JSZip();
    zip.file('[Content_Types].xml', contentTypes);
    zip.folder('_rels').file('.rels', rels);
    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="fr-FR" w:bidi="ar-DZ"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:bidi/></w:pPr></w:style></w:styles>`;
    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
    const wf = zip.folder('word');
    wf.file('document.xml', documentXml);
    wf.file('styles.xml', stylesXml);
    wf.folder('_rels').file('document.xml.rels', docRels);
    const blob = await zip.generateAsync({type:'blob', mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
    const name = document.getElementById('i_name')?.value || 'مدونة';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href=url; a.download='مدونة_'+name+'_2025-2026.docx';
    a.style.display='none';
    document.body.appendChild(a); // ضروري لبعض متصفحات الهاتف واللوحات
    a.click();
    setTimeout(()=>{ a.remove(); URL.revokeObjectURL(url); }, 4000); // التأخير يمنع فشل التحميل على الجوال
    showToast('📄 تم تصدير ملف Word بنجاح');
  }catch(err){
    console.error(err);
    showToast('⚠️ حدث خطأ أثناء إنشاء ملف Word');
  }
}

