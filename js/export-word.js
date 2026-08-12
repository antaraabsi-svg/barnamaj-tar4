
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

  function para(text, opts={}){
    const {bold=false, size=20, color=null, align='right'} = opts;
    if(!text) text='';
    const rPr = `<w:rPr>${bold?'<w:b/>':''}<w:rtl/><w:rFonts w:hint="cs"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>${color?`<w:color w:val="${color}"/>`:''}</w:rPr>`;
    // ملاحظة مهمة: دمج <w:bidi/> مع <w:jc w:val="right"/> يسبب انعكاس المحاذاة بصرياً (يظهر النص يساراً بدل يميناً)
    // في محركات عرض شائعة. الحل: فقرات bidi تُحاذى يميناً افتراضياً دون تحديد jc؛ نستخدم jc فقط للتوسيط (آمن ومؤكَّد).
    const jc = align==='center' ? '<w:jc w:val="center"/>' : '';
    return `<w:p><w:pPr><w:bidi/>${jc}</w:pPr><w:r>${rPr}<w:t xml:space="preserve">${escXml(text)}</w:t></w:r></w:p>`;
  }
  function heading(text, level){
    const sizes = {1:32, 2:26, 3:22};
    const colors = {1:'1a3a5c', 2:'2c5282', 3:'c05621'};
    return para(text, {bold:true, size:sizes[level]||22, color: colors[level]});
  }
  function cellValue(td){
    const inp = td.querySelector('input,select,textarea');
    if(inp){
      if(inp.type==='checkbox'||inp.type==='radio') return inp.checked ? '✓' : '—';
      return inp.value || '';
    }
    if(td.querySelector('button')) return '';
    return td.textContent.trim();
  }
  function tableXml(table){
    const rows = [...table.querySelectorAll('tr')];
    if(!rows.length) return '';
    let maxCols = 0;
    const rowCells = rows.map(tr=>{
      const cells = [...tr.children].filter(td=>!(td.children.length && td.querySelector('button.btn-del') && !td.querySelector('input,select,textarea')));
      maxCols = Math.max(maxCols, cells.length);
      return cells;
    });
    if(!maxCols) return '';
    const colPct = Math.floor(5000/maxCols); // توزيع متساوٍ للعرض على الأعمدة (5000 = 100%)
    const colWidthDxa = Math.floor(9350/maxCols); // عرض تقريبي بوحدة DXA لعنصر tblGrid
    const tblGrid = `<w:tblGrid>${Array(maxCols).fill(0).map(()=>`<w:gridCol w:w="${colWidthDxa}"/>`).join('')}</w:tblGrid>`;
    const trXml = rowCells.map(cells=>{
      if(!cells.length) return '';
      const tcs = cells.map(td=>{
        const isHeader = td.tagName==='TH';
        const val = isHeader ? td.textContent.trim() : cellValue(td);
        return `<w:tc><w:tcPr><w:tcW w:w="${colPct}" w:type="pct"/>${isHeader?'<w:shd w:val="clear" w:fill="D9E2F3"/>':''}</w:tcPr>${para(val,{bold:isHeader,size:16,align:'center'})}</w:tc>`;
      }).join('');
      return `<w:tr>${tcs}</w:tr>`;
    }).join('');
    return `<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="999999"/><w:left w:val="single" w:sz="4" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:color="999999"/><w:right w:val="single" w:sz="4" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:color="999999"/><w:insideV w:val="single" w:sz="4" w:color="999999"/></w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>${tblGrid}${trXml}</w:tbl>`;
  }
  function chkGroupXml(div){
    const labels = [...div.querySelectorAll('label')];
    const parts = labels.map(l=>{
      const inp = l.querySelector('input');
      const txt = l.textContent.trim();
      return (inp && inp.checked) ? `☑ ${txt}` : `☐ ${txt}`;
    });
    const extraInputs = [...div.querySelectorAll(':scope > input')].map(i=>i.value).filter(Boolean);
    const all = parts.concat(extraInputs);
    if(!all.length) return '';
    return para(all.join('    '), {size:18});
  }

  const pages = [...document.querySelectorAll('.page')];
  pages.forEach((page, idx)=>{
    const paper = page.querySelector('.paper');
    if(!paper) return;
    if(idx>0) bodyParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    [...paper.children].forEach(el=>{
      if(el.classList.contains('no-print')) return;
      if(el.classList.contains('sec-h1')) bodyParts.push(heading(el.textContent.trim(),1));
      else if(el.classList.contains('sec-h2')) bodyParts.push(heading(el.textContent.trim(),2));
      else if(el.classList.contains('sec-h3')) bodyParts.push(heading(el.textContent.trim(),3));
      else if(el.tagName==='TABLE'){ const t=tableXml(el); if(t){ bodyParts.push(t); bodyParts.push(para('',{size:8})); } }
      else if(el.classList.contains('table-scroll')){
        const innerTable = el.querySelector('table');
        if(innerTable){ const t=tableXml(innerTable); if(t){ bodyParts.push(t); bodyParts.push(para('',{size:8})); } }
      }
      else if(el.classList.contains('chk-group')){ const t=chkGroupXml(el); if(t) bodyParts.push(t); }
      else if(el.classList.contains('off-header-simple')){
        bodyParts.push(para(el.textContent.replace(/\s+/g,' ').trim(),{size:16}));
      }
      else if(el.classList.contains('cover-dept-row')){
        const rightInput = el.querySelector('.cover-dept-right input');
        const rightLabel = el.querySelector('.cover-dept-right div')?.textContent.trim() || '';
        const leftLabel = el.querySelector('.cover-dept-left')?.textContent.trim() || '';
        bodyParts.push(para(`${rightLabel} ${rightInput?rightInput.value:''}`.trim(), {size:18, align:'center'}));
        if(leftLabel) bodyParts.push(para(leftLabel, {size:18, align:'center'}));
      }
      else if(el.classList.contains('cover-seal')){
        bodyParts.push(heading(el.textContent.replace(/\s+/g,' ').trim(),1));
      }
      else if(el.classList.contains('cover-meta')){
        [...el.children].forEach(row=>{
          const inp = row.querySelector('input');
          const label = row.textContent.replace(inp?inp.value:'','').trim();
          bodyParts.push(para(`${label} ${inp?inp.value:''}`));
        });
      }
      else if(el.classList.contains('cover-season')){
        const inputs = [...el.querySelectorAll('input')].map(i=>i.value||'.....');
        const label = 'الموسم التنشيطي: ' + (inputs.length? inputs.join(' — ') : el.textContent.trim());
        bodyParts.push(heading(label,2));
      }
      else if(el.classList.contains('sig-row')){
        [...el.children].forEach(box=>{
          bodyParts.push(para(box.textContent.replace(/\s+/g,' ').trim()));
        });
      }
      else if(el.classList.contains('field-row')){
        const label = el.querySelector('label')?.textContent.trim()||'';
        const vals = [...el.querySelectorAll('input,select')].map(i=>i.value).filter(Boolean).join(' ');
        bodyParts.push(para(`${label} ${vals}`));
      }
      else if(el.tagName==='TEXTAREA'){
        bodyParts.push(para(el.value||''));
      }
      else {
        const ta = el.querySelector && el.querySelector('textarea');
        if(ta) bodyParts.push(para(ta.value||''));
      }
    });
  });

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${bodyParts.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;

  try{
    const zip = new JSZip();
    zip.file('[Content_Types].xml', contentTypes);
    zip.folder('_rels').file('.rels', rels);
    zip.folder('word').file('document.xml', documentXml);
    const blob = await zip.generateAsync({type:'blob', mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
    const name = document.getElementById('i_name')?.value || 'مدونة';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href=url; a.download='مدونة_'+name+'_2025-2026.docx';
    a.click(); URL.revokeObjectURL(url);
    showToast('📄 تم تصدير ملف Word بنجاح');
  }catch(err){
    console.error(err);
    showToast('⚠️ حدث خطأ أثناء إنشاء ملف Word');
  }
}

