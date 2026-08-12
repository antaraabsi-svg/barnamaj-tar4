// ─── IMPORT JSON ───
function importJSON(evt){
  const file = evt.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = e=>{
    try{
      const parsed = JSON.parse(e.target.result);
      let data = parsed;
      if(parsed.__backup__){
        data = parsed.current;
        if(parsed.history){
          try{ _ss.setItem('moudawana_history', JSON.stringify(parsed.history)); }catch(err){}
        }
      }
      applyDataObject(data);
      _ss.setItem('moudawana2026', JSON.stringify(data));
      recalcAll();
      updateProgress();
      setSaveStatus('saved');
      showToast(parsed.__backup__ ? '🗄 تم استيراد نسخة احتياطية شاملة (تشمل سجل المواسم)' : '📥 تم استيراد البيانات بنجاح');
    }catch(err){
      showToast('⚠️ خطأ: الملف غير صالح');
    }
  };
  reader.readAsText(file, 'utf-8');
  evt.target.value = '';
}

// ─── EXPORT JSON ───
// ─── COMPREHENSIVE BACKUP ───
function exportFullBackup(){
  let history = {};
  try{ history = JSON.parse(_ss.getItem('moudawana_history')||'{}'); }catch(e){}
  const backup = {
    __backup__: true, version: 1, exportedAt: new Date().toISOString(),
    current: gatherFullData(), history
  };
  const name = document.getElementById('i_name')?.value || 'مدونة';
  const blob = new Blob([JSON.stringify(backup,null,2)], {type:'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href=url; a.download = 'نسخة_احتياطية_شاملة_'+name+'.json';
  a.click(); URL.revokeObjectURL(url);
  showToast('🗄 تم تصدير نسخة احتياطية شاملة (البيانات الحالية + سجل المواسم)');
}

function exportJSON(){
  const data = gatherFullData();
  const name=document.getElementById('i_name')?.value||'مدونة';
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download='مدونة_'+name+'_2025-2026.json';
  a.click(); URL.revokeObjectURL(url);
  showToast('📤 تم تصدير البيانات');
}

