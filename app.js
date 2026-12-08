(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * Mobile navigation drawer setup.
   */
  function initMobileNav() {
    const toggleBtn = document.querySelector('.menu-toggle');
    const drawer = document.getElementById('mobile-drawer');
    if (!toggleBtn || !drawer) return;

    const setOpen = (isOpen) => {
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      drawer.setAttribute('aria-hidden', String(!isOpen));
      drawer.classList.toggle('is-open', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    };

    toggleBtn.addEventListener('click', () => {
      const open = toggleBtn.getAttribute('aria-expanded') === 'true';
      setOpen(!open);
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        setOpen(false);
        toggleBtn.focus();
      }
    });
  }

  /**
   * Scroll-triggered section reveals & heritage counter animation.
   * Also sweeps any element at or above the current viewport so anchor jumps
   * and fast scrolls never leave content stuck invisible.
   */
  function initScrollReveals() {
    const reveals = Array.from(document.querySelectorAll('.reveal'));
    const revealEl = (el) => {
      if (el.classList.contains('is-visible')) return;
      el.classList.add('is-visible');
      const counter = el.querySelector('[data-count-target]');
      if (counter) animateCounter(counter);
    };

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      reveals.forEach(revealEl);
      return;
    }

    const sweepVisible = () => {
      const limit = window.innerHeight + 140;
      reveals.forEach((el) => {
        if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top <= limit) {
          revealEl(el);
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          revealEl(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.01, rootMargin: '80px 0px 80px 0px' }
    );

    reveals.forEach((el) => observer.observe(el));
    sweepVisible();
    window.addEventListener('scroll', sweepVisible, { passive: true });
    window.addEventListener('hashchange', () => setTimeout(sweepVisible, 60));
  }

  function animateCounter(el) {
    const target = Number(el.dataset.countTarget);
    const suffix = el.dataset.countSuffix || '';
    if (!target || prefersReducedMotion) return;

    const duration = 900;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /**
   * Active nav highlight based on visible anchor sections.
   */
  function initActiveNav() {
    const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-link'));
    const sections = ['top', 'about-us', 'services', 'green-roofs', 'contact']
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (!('IntersectionObserver' in window) || !sections.length) return;

    const setActive = (id) => {
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
      });
    };

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
    );

    sections.forEach((sec) => obs.observe(sec));
  }

  /**
   * Shared single-item or multi-item accordion initializer.
   */
  function initAccordion(itemSelector, triggerSelector, symbolSelector) {
    const items = Array.from(document.querySelectorAll(itemSelector));
    if (!items.length) return;

    items.forEach((item) => {
      const btn = item.querySelector(triggerSelector);
      if (!btn) return;

      btn.addEventListener('click', () => {
        const wasOpen = item.classList.contains('is-open');
        items.forEach((other) => {
          other.classList.remove('is-open');
          const otherBtn = other.querySelector(triggerSelector);
          if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          if (symbolSelector) {
            const sym = other.querySelector(symbolSelector);
            if (sym) sym.textContent = '+';
          }
        });

        if (!wasOpen) {
          item.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
          if (symbolSelector) {
            const sym = item.querySelector(symbolSelector);
            if (sym) sym.textContent = '−';
          }
        }
      });
    });
  }

  /**
   * Project gallery category filter & accessible lightbox preview.
   */
  function initGallery() {
    const filters = Array.from(document.querySelectorAll('.filter-pill'));
    const tiles = Array.from(document.querySelectorAll('.gallery-tile'));
    const lightbox = document.getElementById('lightbox');
    const lbImg = document.getElementById('lightbox-img');
    const lbCap = document.getElementById('lightbox-caption');
    const lbClose = document.getElementById('lightbox-close');
    let lastTrigger = null;

    filters.forEach((pill) => {
      pill.addEventListener('click', () => {
        const cat = pill.dataset.filter;
        filters.forEach((p) => {
          const active = p === pill;
          p.classList.toggle('is-active', active);
          p.setAttribute('aria-selected', String(active));
        });

        tiles.forEach((tile) => {
          tile.hidden = cat !== 'all' && tile.dataset.cat !== cat;
        });
      });
    });

    if (!lightbox || !lbImg || !lbCap || !lbClose) return;

    const closeLightbox = () => {
      lightbox.hidden = true;
      document.body.style.overflow = '';
      if (lastTrigger) lastTrigger.focus();
    };

    tiles.forEach((tile) => {
      tile.addEventListener('click', () => {
        lastTrigger = tile;
        lbImg.src = tile.dataset.img || '';
        lbImg.alt = tile.querySelector('img')?.alt || '';
        lbCap.textContent = tile.dataset.caption || '';
        lightbox.hidden = false;
        document.body.style.overflow = 'hidden';
        lbClose.focus();
      });
    });

    lbClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
    });
  }

  /**
   * Single preserved quotation form with specialist enquiry prefill & validation.
   */
  function initQuoteForm() {
    const form = document.getElementById('quote-form');
    if (!form) return;

    const email = document.getElementById('quote-email');
    const err = document.getElementById('quote-email-error');
    const status = document.getElementById('quote-status');
    const messageEl = document.getElementById('quote-message');

    // Prefill message cleanly when clicking specialist Green Roofs / Solar CTAs
    document.querySelectorAll('[data-prefill-subject]').forEach((link) => {
      link.addEventListener('click', () => {
        const topic = link.dataset.prefillSubject || '';
        if (messageEl && topic && !messageEl.value.includes(topic)) {
          messageEl.value = `Enquiry regarding: ${topic}\n`;
        }
      });
    });

    const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const firstName = document.getElementById('quote-first-name').value.trim();

      err.textContent = '';
      status.hidden = true;

      if (!isValidEmail(email.value)) {
        err.textContent = 'Please enter a valid email address.';
        email.focus();
        return;
      }

      status.innerHTML = `<strong>Thanks for submitting${firstName ? `, ${escapeHtml(firstName)}` : ''}!</strong> Your quote enquiry has been prepared for British Roofing Leeds. For urgent 24/7 response, call <a href="tel:07393917349" style="text-decoration:underline;font-weight:700;">07393917349</a> or <a href="tel:01134036780" style="text-decoration:underline;font-weight:700;">0113 403 6780</a>.`;
      status.hidden = false;
      form.reset();
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMobileNav();
    initScrollReveals();
    initActiveNav();
    initAccordion('.project-row', '.project-trigger');
    initAccordion('.faq-item', '.faq-btn', '.faq-plus');
    initGallery();
    initQuoteForm();
  });
})();
