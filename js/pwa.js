// ─── PWA: تسجيل ملف العمل + زر التثبيت + إشعار التحديث ───
(function(){
  var deferredPrompt = null;
  var btn = document.getElementById('installBtn');
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  function toast(m){ if(typeof showToast === 'function') showToast(m); }

  if (btn && standalone) btn.style.display = 'none';

  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault(); deferredPrompt = e;
    if (btn && !standalone) btn.style.display = '';
  });
  window.addEventListener('appinstalled', function(){
    deferredPrompt = null; if (btn) btn.style.display = 'none';
    toast('✅ تم تثبيت التطبيق بنجاح');
  });
  if (btn && isIOS && !standalone) btn.style.display = '';

  window.installApp = function(){
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function(){ deferredPrompt = null; if (btn) btn.style.display = 'none'; });
    } else if (isIOS) {
      alert('لتثبيت التطبيق على الآيفون/الآيباد:\n1) افتح الصفحة في متصفح Safari.\n2) اضغط زر المشاركة (المربع والسهم).\n3) اختر «إضافة إلى الشاشة الرئيسية».');
    } else {
      toast('ℹ️ التثبيت متاح من قائمة المتصفح (⋮) ← «تثبيت التطبيق»');
    }
  };

  window.addEventListener('offline', function(){ toast('📴 لا يوجد اتصال — البرنامج يعمل ومحفوظاتك سليمة'); });
  window.addEventListener('online',  function(){ toast('🌐 عاد الاتصال بالإنترنت'); });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('sw.js').then(function(reg){
        reg.addEventListener('updatefound', function(){
          var nw = reg.installing; if (!nw) return;
          nw.addEventListener('statechange', function(){
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              toast('🔄 تتوفر نسخة أحدث من البرنامج — أعد تحميل الصفحة لتفعيلها');
            }
          });
        });
      }).catch(function(){});
    });
  }
})();
