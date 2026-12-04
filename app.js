(function () {
  const header = document.querySelector('.site-header');
  const menuToggle = document.getElementById('menuToggle');
  const siteNav = document.getElementById('siteNav');
  const progress = document.getElementById('scrollProgress');
  const floatDownload = document.getElementById('floatDownload');

  function setMenu(open) {
    if (!menuToggle || !siteNav) return;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    siteNav.classList.toggle('is-open', open);
  }

  if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', function () {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });

    siteNav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) setMenu(false);
    });
  }

  const navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a[href^="#"]'));
  const navTargets = navLinks
    .map(function (link) {
      return { link: link, section: document.querySelector(link.getAttribute('href')) };
    })
    .filter(function (item) {
      return Boolean(item.section);
    });

  function easeInOut(t) {
    if (t < 0.5) return 4 * t * t * t;
    return 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  let glideFrame = null;

  function glideTo(target) {
    const start = window.scrollY;
    const end = target.getBoundingClientRect().top + start - 92;
    const distance = end - start;
    const duration = Math.min(1150, Math.max(480, Math.abs(distance) * 0.55));
    const startedAt = performance.now();

    if (glideFrame) cancelAnimationFrame(glideFrame);

    document.body.classList.add('is-gliding');

    function step(now) {
      const t = Math.min(1, (now - startedAt) / duration);
      window.scrollTo(0, start + distance * easeInOut(t));

      if (t < 1) {
        glideFrame = requestAnimationFrame(step);
      } else {
        glideFrame = null;
        document.body.classList.remove('is-gliding');
      }
    }

    glideFrame = requestAnimationFrame(step);
  }

  document.addEventListener('click', function (event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;

    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;

    const target = document.querySelector(hash);
    if (!target) return;

    event.preventDefault();
    glideTo(target);

    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', hash);
    }
  });

  function updateOnScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;

    if (header) header.classList.toggle('is-stuck', scrollTop > 12);

    if (floatDownload) {
      floatDownload.classList.toggle('is-visible', scrollTop > 520);
    }

    if (progress) {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = height > 0 ? Math.min(scrollTop / height, 1) : 0;
      progress.style.width = (ratio * 100).toFixed(2) + '%';
    }

    let current = null;
    navTargets.forEach(function (item) {
      if (item.section.getBoundingClientRect().top <= 140) current = item;
    });

    navTargets.forEach(function (item) {
      item.link.classList.toggle('is-active', item === current);
    });
  }

  updateOnScroll();
  window.addEventListener('scroll', updateOnScroll, { passive: true });
  window.addEventListener('resize', updateOnScroll);

  const faqItems = Array.prototype.slice.call(document.querySelectorAll('.faq'));

  faqItems.forEach(function (faq) {
    const body = faq.querySelector('.faq-body');
    const summary = faq.querySelector('summary');
    if (!body || !summary) return;

    let timer = null;

    summary.addEventListener('click', function (event) {
      event.preventDefault();

      if (timer) clearTimeout(timer);

      if (faq.open) {
        body.style.maxHeight = body.scrollHeight + 'px';
        body.style.opacity = '1';

        requestAnimationFrame(function () {
          body.style.maxHeight = '0px';
          body.style.opacity = '0';
        });

        timer = setTimeout(function () {
          faq.open = false;
        }, 420);
        return;
      }

      faq.open = true;
      body.style.maxHeight = '0px';
      body.style.opacity = '0';

      requestAnimationFrame(function () {
        body.style.maxHeight = body.scrollHeight + 'px';
        body.style.opacity = '1';
      });

      timer = setTimeout(function () {
        body.style.maxHeight = 'none';
      }, 430);
    });
  });

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  const revealItems = Array.prototype.slice.call(document.querySelectorAll('.section-head, .card, .step, .strip-item, .security-panel, .faq, .download-card, .milestone, .compare-wrap, .empty-slot'));

  const groups = new Map();
  revealItems.forEach(function (item) {
    const parent = item.parentElement;
    if (!groups.has(parent)) groups.set(parent, []);
    groups.get(parent).push(item);
  });

  groups.forEach(function (items) {
    items.forEach(function (item, index) {
      const delay = Math.min(index, 6) * 70;
      item.style.transitionDelay = delay + 'ms';
    });
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    revealItems.forEach(function (item) {
      item.classList.add('reveal');
      observer.observe(item);
    });
  }
})();

(function () {
  const stage = document.getElementById('stage');
  const actor = document.getElementById('actor');
  const heroSteps = document.getElementById('heroSteps');
  const replay = document.getElementById('replay');

  if (!stage || !actor) return;

  const clouds = [1, 2, 3].map(function (n) {
    return document.querySelector('.cloud-' + n);
  });

  const stepItems = Array.prototype.slice.call(document.querySelectorAll('#heroSteps .step-item'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOTAL = 5900;

  let running = [];
  let played = false;

  function track(element, frames, options) {
    const animation = element.animate(frames, Object.assign({ fill: 'both' }, options));
    running.push(animation);
    return animation;
  }

  function cancelRunning() {
    running.forEach(function (animation) {
      animation.cancel();
    });
    running = [];
  }

  function play() {
    cancelRunning();

    const stageRect = stage.getBoundingClientRect();
    const size = actor.getBoundingClientRect().width || 72;

    const centerOf = function (element) {
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left - stageRect.left + rect.width / 2,
        y: rect.top - stageRect.top + rect.height / 2
      };
    };

    const place = function (cx, cy) {
      return { x: cx - size / 2, y: cy - size / 2 };
    };

    const pose = function (point, rotate, scaleX, scaleY) {
      return 'translate(' + point.x.toFixed(1) + 'px,' + point.y.toFixed(1) + 'px) rotate(' + rotate + 'deg) scale(' + scaleX + ',' + scaleY + ')';
    };

    const c1 = centerOf(clouds[0]);
    const c2 = centerOf(clouds[1]);
    const c3 = centerOf(clouds[2]);

    const land = place(stageRect.width * 0.12, stageRect.height - 150 - size + 12);

    const start = place(stageRect.width * 0.5, stageRect.height * 0.3);
    const p1 = place(c1.x, c1.y - 8);
    const p2 = place(c2.x, c2.y - 8);
    const p3 = place(c3.x, c3.y - 8);
    const left = place(stageRect.width * 0.26, stageRect.height * 0.3);

    const midBetween = function (a, b, lift) {
      return place((a.x + b.x) / 2 + size / 2, Math.min(a.y, b.y) - lift);
    };

    if (reduceMotion) {
      actor.style.opacity = '1';
      actor.style.transform = pose(land, 0, 1, 1);
      clouds.forEach(function (cloud) { cloud.style.opacity = '0.5'; });
      if (heroSteps) heroSteps.style.opacity = '1';
      if (replay) replay.style.opacity = '1';
      return;
    }

    const frames = [];

    const push = function (time, point, rotate, scaleX, scaleY, opacity) {
      frames.push({
        time: time,
        x: point.x,
        y: point.y,
        rotate: rotate,
        sx: scaleX,
        sy: scaleY,
        op: opacity
      });
    };

    push(250, start, -28, 0.92, 0.92, 0);
    push(420, start, -20, 1, 1, 1);
    push(1150, p1, 0, 1, 1);
    push(1180, p1, 0, 1.22, 0.78);
    push(1300, p1, 0, 0.94, 1.08);
    push(1410, p1, 0, 1, 1);
    push(1560, midBetween(p1, p2, 60), -16, 1.04, 1.04);
    push(2030, p2, 0, 1, 1);
    push(2060, p2, 0, 1.22, 0.78);
    push(2180, p2, 0, 0.94, 1.08);
    push(2290, p2, 0, 1, 1);
    push(2440, midBetween(p2, p3, 60), -16, 1.04, 1.04);
    push(2910, p3, 0, 1, 1);
    push(2940, p3, 0, 1.22, 0.78);
    push(3060, p3, 0, 0.94, 1.08);
    push(3170, p3, 0, 1, 1);
    push(3330, midBetween(p3, left, 40), 14, 1.04, 1.04);
    push(3930, left, 0, 1, 1);
    push(3990, { x: left.x + 9, y: left.y + 14 }, -17, 1, 1);
    push(4080, { x: left.x - 7, y: left.y + 6 }, 12, 1, 1);
    push(4180, { x: left.x + 2, y: left.y + 10 }, -6, 1, 1);
    push(4350, left, 0, 1, 1);
    push(4600, midBetween(left, land, 40), 360, 1.08, 1.08);
    push(5450, land, 720, 1, 1);
    push(5500, land, 720, 1.3, 0.7);
    push(5580, { x: land.x, y: land.y - 18 }, 716, 0.94, 1.1);
    push(5660, land, 714, 1.12, 0.9);
    push(5760, { x: land.x + 2, y: land.y - 3 }, 718, 0.97, 1.04);
    push(5900, land, 720, 1, 1);

    const keyframes = frames.map(function (key) {
      return {
        transform: 'translate(' + key.x.toFixed(1) + 'px,' + Math.max(8, key.y).toFixed(1) + 'px) rotate(' + key.rotate + 'deg) scale(' + key.sx + ',' + key.sy + ')',
        offset: Math.min(1, key.time / TOTAL),
        opacity: key.op === undefined ? 1 : key.op
      };
    });

    track(actor, keyframes, { duration: TOTAL, easing: 'linear' });

    const windows = [
      { start: 800, end: 1450 },
      { start: 1560, end: 2100 },
      { start: 2340, end: 3000 }
    ];

    clouds.forEach(function (cloud, index) {
      const window = windows[index];
      track(cloud, [
        { opacity: 0 },
        { opacity: 1, offset: 0.22 },
        { opacity: 1, offset: 0.72 },
        { opacity: 0.55 }
      ], { duration: window.end - window.start, delay: window.start, easing: 'ease-in-out' });
    });

    if (heroSteps) {
      heroSteps.style.opacity = '0';
      heroSteps.style.transform = 'translateX(46px)';

      track(heroSteps, [
        { opacity: 0, transform: 'translateX(46px)' },
        { opacity: 1, transform: 'translateX(0)' }
      ], { duration: 620, delay: TOTAL + 120, easing: 'cubic-bezier(.22,1,.36,1)' });

      stepItems.forEach(function (item, index) {
        track(item, [
          { opacity: 0, transform: 'translateX(26px)' },
          { opacity: 1, transform: 'translateX(0)' }
        ], { duration: 560, delay: TOTAL + 240 + index * 150, easing: 'cubic-bezier(.22,1,.36,1)' });
      });
    }

    if (replay) {
      track(replay, [
        { opacity: 0 },
        { opacity: 1 }
      ], { duration: 500, delay: TOTAL + 120, easing: 'ease-out' });
    }
  }

  if (replay) {
    replay.addEventListener('click', function () {
      play();
    });
  }

  function start() {
    if (played) return;
    played = true;
    play();
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        start();
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });

    observer.observe(stage);
  }

  setTimeout(start, 400);
})();
