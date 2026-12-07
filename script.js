/* ============================================================
   MERKEZİ AYARLAR — değiştirmen gereken tek yer burası
============================================================ */
const SITE_CONFIG = {
  // Uygulama adı kesinleşince sadece bu satırı değiştir.
  // (Sayfadaki tüm [data-app-name] alanları, <title> ve OG başlıkları güncellenir.)
  appName: 'Neler Oluyor Hayatta',

  // Mağaza bağlantıları. Boş bırakırsan butonlar "Yakında" olarak pasif kalır.
  // Uygulama yayımlandığında gerçek URL'leri buraya yaz.
  stores: {
    appStore: '',
    googlePlay: ''
  },

  // Supabase proje ayarları: Project Settings > API bölümünden alınır.
  // Yalnızca publishable/anon key kullan. service_role key'i asla tarayıcıya koyma.
  supabase: {
    url: 'SUPABASE_PROJECT_URL',
    anonKey: 'SUPABASE_PUBLISHABLE_OR_ANON_KEY'
  },

  // Sosyal medya hesapları.
  social: {
    instagram: '',
    x: '',
    linkedin: ''
  },

  // Footer bağlantıları. Sayfalar hazır olunca doldur.
  links: {
    about: '',
    contact: '',
    privacy: '',
    terms: ''
  }
};

(function () {
  'use strict';

  // Animasyon sınıfı yalnızca script çalışırsa eklenir; script yüklenmezse içerik görünür kalır
  document.documentElement.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     Uygulama adı, yıl, mağaza / sosyal / footer bağlantıları
  ---------------------------------------------------------- */
  function applyConfig() {
    var name = SITE_CONFIG.appName;

    document.querySelectorAll('[data-app-name]').forEach(function (el) { el.textContent = name; });
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

    document.querySelectorAll('.logo').forEach(function (el) { el.setAttribute('aria-label', name + ' ana sayfa'); });

    var title = name + ' – Şehrindeki etkinlikleri keşfet';
    document.title = title;
    [
      'meta[property="og:title"]',
      'meta[name="twitter:title"]'
    ].forEach(function (sel) {
      var m = document.querySelector(sel);
      if (m) m.setAttribute('content', title);
    });
    var site = document.querySelector('meta[property="og:site_name"]');
    if (site) site.setAttribute('content', name);

    // Mağaza butonları
    document.querySelectorAll('[data-store]').forEach(function (a) {
      var url = SITE_CONFIG.stores[a.dataset.store];
      var state = a.querySelector('[data-store-state]');
      if (url) {
        a.href = url;
        a.removeAttribute('aria-disabled');
        a.removeAttribute('tabindex');
        a.target = '_blank';
        a.rel = 'noopener';
        if (state) state.textContent = 'İndir';
      } else {
        a.addEventListener('click', function (e) { e.preventDefault(); });
      }
    });

    // Sosyal medya
    var labels = { instagram: 'Instagram', x: 'X', linkedin: 'LinkedIn' };
    document.querySelectorAll('[data-social]').forEach(function (a) {
      var key = a.dataset.social;
      var url = SITE_CONFIG.social[key];
      if (url) {
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', labels[key]);
      } else {
        a.setAttribute('aria-disabled', 'true');
        a.addEventListener('click', function (e) { e.preventDefault(); });
      }
    });

    // Footer bağlantıları
    document.querySelectorAll('[data-link]').forEach(function (a) {
      var url = SITE_CONFIG.links[a.dataset.link];
      if (url) a.href = url;
      else a.addEventListener('click', function (e) { e.preventDefault(); });
    });
  }

  /* ----------------------------------------------------------
     Navbar: kaydırınca sabit arka plan + mobil menü
  ---------------------------------------------------------- */
  function initNavbar() {
    var navbar = document.getElementById('navbar');
    var burger = document.getElementById('hamburger');
    var links = document.getElementById('navLinks');
    if (!navbar) return;

    function onScroll() { navbar.classList.toggle('is-scrolled', window.scrollY > 12); }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (!burger || !links) return;

    function setMenu(open) {
      links.classList.toggle('is-open', open);
      burger.classList.toggle('is-open', open);
      navbar.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    }

    burger.addEventListener('click', function () { setMenu(!links.classList.contains('is-open')); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('is-open')) { setMenu(false); burger.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 820) setMenu(false); });
  }

  /* ----------------------------------------------------------
     Scroll reveal
  ---------------------------------------------------------- */
  function initReveal() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    items.forEach(function (el) { io.observe(el); });
  }

  /* ----------------------------------------------------------
     Hero: kaydırılabilir etkinlik kartı yığını
     - Kendiliğinden döner (görünürken, hareket azaltma kapalıyken)
     - Sürükleyerek veya butonlarla da kullanılabilir
  ---------------------------------------------------------- */
  function initStack() {
    var stack = document.querySelector('[data-stack]');
    if (!stack) return;

    var order = Array.prototype.slice.call(stack.querySelectorAll('.card'));
    var savedEl = document.querySelector('[data-saved]');
    var toast = document.querySelector('[data-toast]');
    var saved = 0;
    var busy = false;
    var dragging = false;
    var visible = true;
    var lastUserAction = 0;
    var toastTimer = null;
    var autoStep = 0;
    var autoPattern = [1, 1, -1, 1]; // 1 = beğen, -1 = geç
    var THRESHOLD = 70;

    function layout() {
      order.forEach(function (card, i) {
        card.dataset.pos = Math.min(i, 3);
        card.style.transform = '';
        card.style.opacity = '';
        card.style.removeProperty('--like-o');
        card.style.removeProperty('--nope-o');
      });
    }

    function stamps(card, dx) {
      var like = Math.max(0, Math.min(1, dx / THRESHOLD));
      var nope = Math.max(0, Math.min(1, -dx / THRESHOLD));
      card.style.setProperty('--like-o', like);
      card.style.setProperty('--nope-o', nope);
    }

    function showToast() {
      if (!toast) return;
      toast.classList.add('is-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('is-show'); }, 1600);
    }

    function fling(dir) {
      if (busy) return;
      busy = true;
      var card = order[0];
      card.classList.remove('is-dragging');
      card.style.transition = 'transform .5s cubic-bezier(.3,.7,.3,1), opacity .5s';
      card.style.transform = 'translateX(' + dir * 150 + '%) rotate(' + dir * 16 + 'deg)';
      card.style.opacity = '0';
      stamps(card, dir * THRESHOLD);

      if (dir > 0) {
        saved += 1;
        if (savedEl) savedEl.textContent = saved;
        showToast();
      }

      setTimeout(function () {
        // En üstteki kartı sona al; geçişsiz sıfırla, sonra geçişi geri aç
        card.style.transition = 'none';
        order.push(order.shift());
        layout();
        void card.offsetWidth; // reflow
        card.style.transition = '';
        busy = false;
      }, 520);
    }

    /* Sürükleme */
    var startX = 0;
    stack.addEventListener('pointerdown', function (e) {
      var card = order[0];
      if (busy || !card.contains(e.target)) return;
      dragging = true;
      lastUserAction = Date.now();
      startX = e.clientX;
      card.classList.add('is-dragging');
      card.setPointerCapture(e.pointerId);
    });

    stack.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var card = order[0];
      var dx = e.clientX - startX;
      card.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 18 + 'deg)';
      stamps(card, dx);
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      lastUserAction = Date.now();
      var card = order[0];
      var dx = e.clientX - startX;
      card.classList.remove('is-dragging');
      if (Math.abs(dx) > THRESHOLD) {
        fling(dx > 0 ? 1 : -1);
      } else {
        card.style.transform = '';
        stamps(card, 0);
      }
    }
    stack.addEventListener('pointerup', endDrag);
    stack.addEventListener('pointercancel', endDrag);

    /* Butonlar (dekoratif ama fareyle denenebilir) */
    document.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        lastUserAction = Date.now();
        fling(btn.dataset.act === 'like' ? 1 : -1);
      });
    });

    /* Otomatik oynatma */
    function auto() {
      if (reduceMotion || document.hidden || !visible || busy || dragging) return;
      if (Date.now() - lastUserAction < 6000) return;
      var dir = autoPattern[autoStep++ % autoPattern.length];
      var card = order[0];
      // Önce küçük bir "niyet" hareketi, sonra kaydır
      card.style.transition = 'transform .35s cubic-bezier(.2,.7,.2,1)';
      card.style.transform = 'translateX(' + dir * 36 + 'px) rotate(' + dir * 3 + 'deg)';
      stamps(card, dir * THRESHOLD * 0.9);
      setTimeout(function () {
        card.style.transition = '';
        fling(dir);
      }, 380);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }, { threshold: 0.3 })
        .observe(stack);
    }

    layout();
    if (!reduceMotion) setInterval(auto, 3400);
  }

  /* ----------------------------------------------------------
     Ön kayıt formu — Supabase Edge Function
  ---------------------------------------------------------- */
  function initEarlyAccessForm() {
    var form = document.getElementById('earlyAccessForm');
    if (!form) return;

    var emailInput = document.getElementById('signupEmail');
    var cityInput = document.getElementById('signupCity');
    var consentInput = document.getElementById('marketingConsent');
    var submitButton = document.getElementById('signupSubmit');
    var status = document.getElementById('signupStatus');

    function setStatus(message, state) {
      status.textContent = message;
      status.dataset.state = state || '';
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      setStatus('', '');

      if (!form.reportValidity()) return;
      if (!consentInput.checked) {
        setStatus('Devam etmek için e-posta duyurusu iznini vermelisin.', 'error');
        consentInput.focus();
        return;
      }

      var config = SITE_CONFIG.supabase || {};
      var supabaseUrl = (config.url || '').trim().replace(/\\/$/, '');
      var anonKey = (config.anonKey || '').trim();

      if (!/^https:\\/\\/[a-z0-9-]+\\.supabase\\.co$/i.test(supabaseUrl) ||
          !anonKey || anonKey === 'SUPABASE_PUBLISHABLE_OR_ANON_KEY') {
        setStatus('Ön kayıt sistemi henüz yapılandırılmadı. Lütfen daha sonra tekrar dene.', 'error');
        return;
      }

      submitButton.disabled = true;
      submitButton.setAttribute('aria-busy', 'true');
      var originalText = submitButton.innerHTML;
      submitButton.textContent = 'Kaydın gönderiliyor…';

      try {
        var response = await fetch(supabaseUrl + '/functions/v1/subscribe-to-launch', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': anonKey,
            'Authorization': 'Bearer ' + anonKey
          },
          body: JSON.stringify({
            email: emailInput.value.trim(),
            city: cityInput.value,
            marketing_consent: true
          })
        });

        var result = {};
        try { result = await response.json(); } catch (_) {}

        if (response.ok && result.success !== false) {
          form.reset();
          setStatus('Ön kaydın başarıyla oluşturuldu. Yayına hazır olduğumuzda haber vereceğiz!', 'success');
        } else if (response.status === 409) {
          setStatus('Bu e-posta adresiyle daha önce ön kayıt oluşturulmuş.', 'success');
        } else {
          setStatus(result.message || 'Kayıt sırasında bir hata oluştu. Lütfen tekrar dene.', 'error');
        }
      } catch (error) {
        setStatus('Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.', 'error');
      } finally {
        submitButton.disabled = false;
        submitButton.removeAttribute('aria-busy');
        submitButton.innerHTML = originalText;
      }
    });
  }

  /* ----------------------------------------------------------
     Başlat
  ---------------------------------------------------------- */
  applyConfig();
  initEarlyAccessForm();
  initNavbar();
  initReveal();
  initStack();
})();
