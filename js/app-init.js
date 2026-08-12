// ─── DASHBOARD INTEGRATION (لوحة الإحصائيات المستقلة) ───
function getSeasonKey(){
  const f = document.getElementById('c_season_from')?.value?.trim();
  const t = document.getElementById('c_season_to')?.value?.trim();
  if(!f && !t) return null;
  return `${f||'؟'}-${t||'؟'}`;
}
function saveSeasonSnapshot(){
  const key = getSeasonKey();
  if(!key){ showToast('⚠️ يرجى تعبئة الموسم التنشيطي في صفحة الغلاف أولاً'); return; }
  let history = {};
  try{ history = JSON.parse(_ss.getItem('moudawana_history')||'{}'); }catch(e){}
  history[key] = { data: gatherFullData(), savedAt: new Date().toISOString() };
  try{
    _ss.setItem('moudawana_history', JSON.stringify(history));
    showToast(`🗂 تم حفظ نسخة الموسم "${key}" للمقارنة في اللوحة`);
  }catch(e){
    showToast('⚠️ تعذر الحفظ — الذاكرة ممتلئة');
  }
}
window.addEventListener('message', e=>{
  if(e.data && e.data.type === 'REQUEST_MOUDAWANA_DATA'){
    const payload = gatherFullData();
    if(e.source) e.source.postMessage({type:'MOUDAWANA_DATA', payload}, '*');
  }
  if(e.data && e.data.type === 'REQUEST_MOUDAWANA_HISTORY'){
    let history = {};
    try{ history = JSON.parse(_ss.getItem('moudawana_history')||'{}'); }catch(err){}
    if(e.source) e.source.postMessage({type:'MOUDAWANA_HISTORY', payload:history}, '*');
  }
});

// ─── SYNC DIR NAME ───
function updateSigDir(){
  const d=document.getElementById('h_dir_nom');
  const s=document.getElementById('sig_dir');
  if(d&&s) s.textContent=d.value;
}

// ─── TOAST ───
function showToast(msg){
  const t=document.getElementById('toast');
  t.textContent=msg; t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),3000);
}

// ─── AUTO SYNC ───
document.addEventListener('input', e=>{
  if(e.target.id==='c_inst') {
    const el=document.getElementById('i_name');
    if(el&&!el.value) el.value=e.target.value;
  }
  if(e.target.id==='c_comm') {
    const el=document.getElementById('i_comm');
    if(el&&!el.value) el.value=e.target.value;
  }
  if(e.target.id==='h_dir_nom') updateSigDir();
});

function recalcAll(){
  document.querySelectorAll('.sum-cell').forEach(sc=>{
    const tr=sc.closest('tr');
    let s=0; tr.querySelectorAll('input[type=number]').forEach(c=>s+=parseFloat(c.value)||0);
    sc.textContent=s;
  });
  calcBudget();
}
window.onload=()=>{
  setupPaperTools();
  setupPageNav();
  wrapWideTables();
  buildSearchIndex();
  setupPrintFooters();
  loadData();
  applyStoredLock();
  recalcAll();
  updateProgress();
  updatePrintFooters();
  refreshStats();
  setSaveStatus(_ss.getItem('moudawana2026') ? 'saved' : 'idle');
};
