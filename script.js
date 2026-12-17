// Позначаємо, що JS працює (щоб без JS нічого не ховалось)
document.documentElement.classList.add('js');

// Перезапуск анімації-класу (щоб спрацьовувала при кожному натисканні)
const replay = (el, cls) => {
  el.classList.remove(cls);
  void el.getBoundingClientRect();
  el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
};

document.addEventListener('DOMContentLoaded', () => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== МЕНЮ НА ТЕЛЕФОНІ: закривається після вибору пункту, тапу поза ним або Esc ===== */
  const menu = document.getElementById('menu');
  if (menu) {
    document.querySelectorAll('.nav a').forEach(a =>
      a.addEventListener('click', () => { menu.checked = false; })
    );
    document.addEventListener('click', e => {
      if (menu.checked && !e.target.closest('.header')) menu.checked = false;
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') menu.checked = false;
    });
  }

  /* ===== ПОЯВА ПРИ СКРОЛІ ===== */
  // різні типи анімації для різних елементів
  const groups = {
    wipe: '.sec-head .title, .about-top .title, .our-tea, .shop > .title, .checkout-top .title, .your-tea',
    up:   '.sec-head .label, .about-top .label, .about-text, .about .link, .ing-body > .label, ' +
          '.shop > .label, .checkout-top .label, .ing-table caption, .order, .footer > *',
    zoom: '.card-tall, .price-card, .product',
    fade: '.vertical',
    row:  '.ing-table tbody tr'
  };

  const els = [];
  Object.entries(groups).forEach(([anim, sel]) => {
    document.querySelectorAll(sel).forEach(el => {
      if (el.classList.contains('reveal')) return;
      el.classList.add('reveal');
      el.dataset.anim = anim;
      els.push(el);
    });
  });

  if (reduceMotion || !('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('in-view'));
  } else {
    const io = new IntersectionObserver(entries => {
      // каскад лише серед тих, що з'явились одночасно (на телефоні не буде довгих пауз)
      const visible = entries
        .filter(e => e.isIntersecting)
        .map(e => e.target)
        .sort((a, b) => {
          const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
          return (Math.round(ra.top) - Math.round(rb.top)) || (ra.left - rb.left);
        });

      visible.forEach((el, i) => {
        el.style.setProperty('--d', Math.min(i * 0.1, 0.6) + 's');
        el.classList.add('in-view');
        io.unobserve(el);
      });
    }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });

    els.forEach(el => io.observe(el));
  }


  /* ===== INGREDIENTS на телефоні: гортання карток + крапки ===== */
  const track = document.querySelector('.price-cards');
  if (track) {
    const cards = [...track.querySelectorAll('.price-card')];
    const dots = document.createElement('div');
    dots.className = 'price-dots';
    cards.forEach((c, i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.setAttribute('aria-label', 'Картка ' + (i + 1));
      d.addEventListener('click', () => center(c, true));
      dots.appendChild(d);
    });
    track.after(dots);

    const center = (card, smooth) => {
      track.scrollTo({ left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
    };
    const update = () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0, dist = Infinity;
      cards.forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (d < dist) { dist = d; best = i; }
      });
      [...dots.children].forEach((d, i) => d.classList.toggle('active', i === best));
    };
    const start = () => {
      const featured = track.querySelector('.featured') || cards[0];
      if (track.scrollWidth > track.clientWidth + 2) center(featured, false);
      update();
    };
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    // на телефоні resize спрацьовує і при ховані адресного рядка — реагуємо лише на зміну ширини
    let lastW = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; start(); } });
    window.addEventListener('load', start);
    start();
  }

  /* ===== МАГАЗИН: анімація "+" і кошика ===== */
  const cart = document.querySelector('.icons svg[aria-label="Кошик"]');
  document.querySelectorAll('.plus').forEach(btn =>
    btn.addEventListener('click', () => {
      replay(btn, 'added');
      if (cart) replay(cart, 'bump');
    })
  );

  /* ===== ФОРМА ЗАМОВЛЕННЯ ===== */
  const form = document.getElementById('orderForm');
  if (!form) return;

  const name = form.querySelector('[name="name"]');
  const email = form.querySelector('[name="email"]');
  const address = form.querySelector('[name="address"]');
  const status = document.getElementById('formStatus');
  const btn = form.querySelector('button[type="submit"]');

  const showStatus = (type, text) => {
    status.className = 'form-status';
    status.textContent = text;
    if (type) {
      status.classList.add(type);
      replay(status, 'show');
    }
  };

  const setState = (input, msg) => {
    const err = input.parentElement.querySelector('.error');
    if (err) err.textContent = msg || '';
    input.classList.toggle('invalid', !!msg);
    input.classList.toggle('valid', !msg && input.value.trim() !== '');
  };

  const checkName = () => {
    const msg = name.value.trim().length < 2 ? 'Вкажіть імʼя (мінімум 2 символи)' : '';
    setState(name, msg);
    return !msg;
  };
  const checkEmail = () => {
    const msg = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim()) ? '' : 'Введіть коректний email';
    setState(email, msg);
    return !msg;
  };
  const checkAddress = () => {
    const msg = address.value.trim().length < 8 ? 'Вкажіть адресу повністю (місто, вулиця, будинок)' : '';
    setState(address, msg);
    return !msg;
  };

  name.addEventListener('input', checkName);
  email.addEventListener('input', checkEmail);
  address.addEventListener('input', checkAddress);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showStatus('', '');

    if (![checkName(), checkEmail(), checkAddress()].every(Boolean)) {
      form.querySelectorAll('.o-field.invalid').forEach(f => replay(f.parentElement, 'shake'));
      showStatus('fail', 'Перевірте, будь ласка, поля форми');
      return;
    }

    btn.disabled = true;
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) throw new Error();
      showStatus('ok', 'Дякуємо! Замовлення прийнято ✓');
      form.reset();
      form.querySelectorAll('.valid,.invalid').forEach(el => el.classList.remove('valid', 'invalid'));
    } catch {
      showStatus('fail', 'Не вдалося надіслати. Спробуйте ще раз.');
    } finally {
      btn.disabled = false;
    }
  });
});