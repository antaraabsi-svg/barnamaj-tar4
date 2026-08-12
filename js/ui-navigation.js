// ─── NAVIGATION ───
function toggleSidebar(force){
  const sb = document.querySelector('.sidebar');
  const bd = document.getElementById('sidebarBackdrop');
  const btn = document.getElementById('sidebarToggle');
  const open = force===undefined ? !sb.classList.contains('open') : force;
  sb.classList.toggle('open', open);
  bd.classList.toggle('show', open);
  if(btn) btn.textContent = open ? '✕' : '☰';
}

function goPage(id, btn){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if(btn) btn.classList.add('active');
  window.scrollTo(0,0);
  if(id==='p-stats') refreshStats();
  if(window.innerWidth <= 900) toggleSidebar(false);
  updateTabTitle(id, btn);
}
function updateTabTitle(id, btn){
  let label = btn ? btn.textContent.trim().replace(/^\d+/,'').trim() : '';
  if(!label){
    const found = [...document.querySelectorAll('.nav-btn')].find(b=>b.getAttribute('onclick') && b.getAttribute('onclick').includes(`'${id}'`));
    if(found) label = found.textContent.trim().replace(/^\d+/,'').trim();
  }
  document.title = label ? `${label} — رفيقك الرقمي` : 'رفيقك الرقمي لإنجاز المشروع التربوي';
}

// ─── TABLE HELPERS ───
function delRow(btn){
  const tr = btn.closest('tr');
  const tbody = tr.parentElement;
  const hasData = [...tr.querySelectorAll('input,select,textarea')].some(el=>{
    if(el.tagName==='SELECT') return el.selectedIndex > 0;
    if(el.type==='checkbox'||el.type==='radio') return el.checked;
    return (el.value||'').trim().length>0;
  });
  if(hasData && !confirm('هذا الصف يحتوي على بيانات مُدخلة. هل تريد حذفه فعلاً؟')) return;
  tr.remove();
  renumberRows(tbody);
  markDirty();
}
function renumberRows(tbody){
  if(!tbody) return;
  let n=1;
  [...tbody.rows].forEach(row=>{
    const firstTd = row.cells[0];
    if(firstTd && !firstTd.querySelector('input,select,textarea,button')){
      firstTd.textContent = n;
    }
    n++;
  });
}
function duplicateRow(btn){
  const tr = btn.closest('tr');
  const tbody = tr.parentElement;
  const clone = tr.cloneNode(true);
  // cloneNode ينسخ سمات HTML الأصلية فقط، لذا ننسخ القيم الفعلية المُدخلة يدوياً
  const origFields = tr.querySelectorAll('input,select,textarea');
  const cloneFields = clone.querySelectorAll('input,select,textarea');
  origFields.forEach((el,i)=>{
    const c = cloneFields[i];
    if(!c) return;
    if(el.type==='checkbox' || el.type==='radio'){ c.checked = el.checked; }
    else { c.value = el.value; }
  });
  tr.after(clone);
  renumberRows(tbody);
  markDirty();
  showToast('✅ تم تكرار الصف — عدّل ما يلزم في النسخة الجديدة');
}

function addRow(tblId, colCount){
  const tbody = document.getElementById(tblId).querySelector('tbody');
  const n = tbody.rows.length+1;
  const tr = document.createElement('tr');
  let h = `<td>${n}</td>`;
  for(let i=1;i<colCount;i++) h += '<td><input type="text"></td>';
  h += '<td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>';
  tr.innerHTML = h;
  tbody.appendChild(tr);
}

function addPedRow(){
  const tbody=document.getElementById('tbl-ped').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><select><option>ODEJ</option><option>DJS</option><option>البلدية</option></select></td><td><input type="text"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addAdmRow(){
  const tbody=document.getElementById('tbl-adm').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><select><option>ODEJ</option><option>DJS</option><option>البلدية</option></select></td><td><input type="text"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addContractRow(){
  const tbody=document.getElementById('tbl-contract').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><div class="chk-group" style="justify-content:center"><input type="checkbox" name="ct${n}"></div></td><td><div class="chk-group" style="justify-content:center"><input type="checkbox" name="cv${n}"></div></td><td><input type="text"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addLjnRow(){
  const tbody=document.getElementById('tbl-ljn').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addNeedsRow(){
  const tbody=document.getElementById('tbl-needs').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="number" min="0" style="width:60px"></td><td><input type="text"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addBilanRow(id){
  const tbody=document.getElementById(id).querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="number" min="0" style="width:55px"></td><td><input type="number" min="0" class="sum-input" oninput="sumRow(this)"></td><td><input type="number" min="0" class="sum-input" oninput="sumRow(this)"></td><td class="sum-cell">0</td><td><input type="text"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addTempBilanRow(){
  const tbody=document.getElementById('tbl-bilan-temp').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="date"></td><td><input type="number" min="0"></td><td><input type="text"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addCompRow(){
  const tbody=document.getElementById('tbl-bilan-comp').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><select><option>محلي</option><option>ولائي</option><option>جهوي</option><option>وطني</option></select></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addManualAct(){
  const tbody=document.getElementById('tblActs').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td><input type="text" style="width:80px"></td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="number" min="0" value="0"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addTempProg(){
  const tbody=document.getElementById('tbl-temp-prog').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="number" min="0" value="0"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addTripRow(){
  const tbody=document.getElementById('tbl-trips').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="number" min="0"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addFeteRow(){
  const tbody=document.getElementById('tbl-fetes').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addCompetRow(){
  const tbody=document.getElementById('tbl-compet').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><select><option>محلي</option><option>ولائي</option><option>جهوي</option><option>وطني</option></select></td><td><input type="text"></td><td><input type="number" min="0"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addOhbRow(){
  const tbody=document.getElementById('tbl-ohb').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="number" min="0" value="0"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addAssocConvRow(){
  const tbody=document.getElementById('tbl-assoc-conv').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td>
    <td><input type="text" placeholder="اسم الجمعية"></td>
    <td><input type="text" placeholder="الاسم واللقب"></td>
    <td><select><option>محلية</option><option>ولائية</option><option>ما بين الولايات</option><option>وطنية</option></select></td>
    <td><input type="text" placeholder="رقم الاعتماد" style="display:block;margin-bottom:4px"><input type="date" title="تاريخ الاعتماد/التجديد" style="display:block"></td>
    <td><input type="text" placeholder="الهيئة المانحة"></td>
    <td><input type="text" placeholder="رقم الاتفاقية" style="display:block;margin-bottom:4px"><input type="date" title="تاريخ الاتفاقية" style="display:block"></td>
    <td><input type="text" placeholder="النشاطات المتعاقد عليها"></td>
    <td><input type="text" placeholder="مؤهلات المنشط"></td>
    <td><div class="chk-group" style="justify-content:center;flex-wrap:nowrap;gap:4px">ذ<input type="number" min="0" class="sum-input" oninput="sumRow(this)" style="width:50px">إ<input type="number" min="0" class="sum-input" oninput="sumRow(this)" style="width:50px">=<span class="sum-cell" style="min-width:24px">0</span></div></td>
    <td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addAssocLibreRow(){
  const tbody=document.getElementById('tbl-assoc-libre').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><select><option>محلية</option><option>ولائية</option><option>وطنية</option></select></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addProjRow(){
  const tbody=document.getElementById('tbl-proj').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="date"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addExpRow(){
  const tbody=document.getElementById('tbl-exp').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="number" min="0" class="c-val" value="0" oninput="calcBudget()"></td><td><button class="btn-dup" onclick="duplicateRow(this);calcBudget()" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this);calcBudget()" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addRecRow(){
  const tbody=document.getElementById('tbl-rec').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="number" min="0" class="r-val" value="0" oninput="calcBudget()"></td><td><button class="btn-dup" onclick="duplicateRow(this);calcBudget()" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this);calcBudget()" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}
function addEvalRow(){
  const tbody=document.getElementById('tblEval').querySelector('tbody');
  const n=tbody.rows.length+1;
  const tr=document.createElement('tr');
  tr.innerHTML=`<td>${n}</td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><input type="text"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
}

// ─── ROW SUM ───
function sumRow(inp){
  const tr=inp.closest('tr');
  const cells=tr.querySelectorAll('input.sum-input[type=number]');
  let s=0; cells.forEach(c=>s+=parseFloat(c.value)||0);
  const sc=tr.querySelector('.sum-cell');
  if(sc) sc.textContent=s;
}

// ─── BUDGET CALC ───
function calcBudget(){
  let exp=0,rec=0;
  document.querySelectorAll('.c-val').forEach(i=>exp+=parseFloat(i.value)||0);
  document.querySelectorAll('.r-val').forEach(i=>rec+=parseFloat(i.value)||0);
  document.getElementById('totalExp').textContent=exp.toLocaleString('fr-DZ')+' دج';
  document.getElementById('totalRec').textContent=rec.toLocaleString('fr-DZ')+' دج';
}

// ─── MOUDAWANA ───
function updateNomDb(){
  const m=document.getElementById('mField').value;
  const s=document.getElementById('sAct');
  s.innerHTML='<option value="">-- اختر النشاط --</option>';
  if(m&&NOM_DB[m]) NOM_DB[m].forEach((a,i)=>s.innerHTML+=`<option value="${i}">${a.c} — ${a.n}</option>`);
}
function pushNomAct(){
  const m=document.getElementById('mField').value;
  const i=document.getElementById('sAct').value;
  if(!m||i==='') return;
  const a=NOM_DB[m][i];
  const tbody=document.getElementById('tblActs').querySelector('tbody');
  const tr=document.createElement('tr');
  tr.innerHTML=`<td><input type="text" value="${a.c}" data-domain="${m}" readonly style="font-weight:700;color:#2c5282;background:transparent;border:none;text-align:center"></td><td><input type="text" value="${a.n}" readonly style="font-weight:700;background:transparent;border:none"></td><td><input type="text" value="${a.g}" readonly style="font-size:11px;background:transparent;border:none"></td><td><input type="text" value="${a.a}" readonly style="background:transparent;border:none;text-align:center"></td><td><input type="text" placeholder="شروط الانخراط..."></td><td><input type="text" placeholder="التوقيت..."></td><td><input type="number" min="0" value="500"></td><td><button class="btn-dup" onclick="duplicateRow(this)" title="تكرار الصف" aria-label="تكرار الصف">⧉</button><button class="btn-del" onclick="delRow(this)" title="حذف الصف" aria-label="حذف الصف">✕</button></td>`;
  tbody.appendChild(tr);
  showToast('✅ تمت إضافة: '+a.n);
}

