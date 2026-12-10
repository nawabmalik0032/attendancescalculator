/* Attendance Calculator — Core Static HTML UI Interactions (Vanilla JS, Zero Dependencies) */
(function () {
  'use strict';

  // 1. Desktop Calculators Dropdown
  var dropdowns = document.querySelectorAll('[data-dropdown]');
  dropdowns.forEach(function (dd) {
    var toggle = dd.querySelector('[data-dropdown-toggle]');
    if (!toggle) return;
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = dd.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  document.addEventListener('click', function () {
    dropdowns.forEach(function (dd) {
      dd.classList.remove('is-open');
      var toggle = dd.querySelector('[data-dropdown-toggle]');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      dropdowns.forEach(function (dd) {
        dd.classList.remove('is-open');
        var toggle = dd.querySelector('[data-dropdown-toggle]');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      });
    }
  });

  // 2. Mobile Navigation Drawer
  var mobileBtn = document.querySelector('[data-mobile-toggle]');
  var mobileDrawer = document.querySelector('[data-mobile-drawer]');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', function () {
      var isHidden = mobileDrawer.hasAttribute('hidden');
      if (isHidden) {
        mobileDrawer.removeAttribute('hidden');
        mobileBtn.setAttribute('aria-expanded', 'true');
      } else {
        mobileDrawer.setAttribute('hidden', '');
        mobileBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 3. Video Transcript Toggle
  var transcriptBtn = document.querySelector('[data-transcript-toggle]');
  var transcriptPanel = document.querySelector('[data-transcript-panel]');
  if (transcriptBtn && transcriptPanel) {
    transcriptBtn.addEventListener('click', function () {
      var isHidden = transcriptPanel.hasAttribute('hidden');
      if (isHidden) {
        transcriptPanel.removeAttribute('hidden');
        transcriptBtn.textContent = 'Hide Written Transcript';
        transcriptBtn.setAttribute('aria-expanded', 'true');
      } else {
        transcriptPanel.setAttribute('hidden', '');
        transcriptBtn.textContent = 'Read Written Transcript';
        transcriptBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 4. Static Blog Category Filter + Search (on /blog/index.html)
  var filterBtns = document.querySelectorAll('[data-blog-filter]');
  var searchInput = document.querySelector('[data-blog-search]');
  var postCards = document.querySelectorAll('[data-post-card]');
  var emptyNotice = document.querySelector('[data-blog-empty]');

  if (postCards.length > 0) {
    var activeCategory = 'All';

    function applyBlogFilters() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
      var visibleCount = 0;

      postCards.forEach(function (card) {
        var cat = card.getAttribute('data-category') || '';
        var haystack = (card.getAttribute('data-search') || '').toLowerCase();
        var catOk = activeCategory === 'All' || cat === activeCategory;
        var qOk = !query || haystack.indexOf(query) !== -1;
        var show = catOk && qOk;
        card.hidden = !show;
        if (show) visibleCount++;
      });

      if (emptyNotice) {
        emptyNotice.hidden = visibleCount > 0;
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeCategory = btn.getAttribute('data-blog-filter') || 'All';
        filterBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        applyBlogFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', applyBlogFilters);
    }
  }

  // 5. Static Contact Form Validation (zero backend required)
  var contactForm = document.querySelector('[data-contact-form]');
  if (contactForm) {
    var errBox = contactForm.querySelector('[data-contact-error]');
    var okBox = contactForm.querySelector('[data-contact-success]');

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (contactForm.querySelector('#contact-name').value || '').trim();
      var email = (contactForm.querySelector('#contact-email').value || '').trim();
      var subject = (contactForm.querySelector('#contact-subject').value || '').trim();
      var msg = (contactForm.querySelector('#contact-message').value || '').trim();

      var error = '';
      if (name.length < 2) error = 'Please enter your name (at least 2 characters).';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) error = 'Please enter a valid email address.';
      else if (subject.length < 3) error = 'Please enter a short subject line.';
      else if (msg.length < 15) error = 'Please enter a message of at least 15 characters.';

      if (error) {
        errBox.textContent = error;
        errBox.hidden = false;
        okBox.hidden = true;
        return;
      }

      errBox.hidden = true;
      okBox.hidden = false;
      var mailtoHref =
        'mailto:contact@attendancescalculator.in?subject=' +
        encodeURIComponent('[Attendance Calculator] ' + subject) +
        '&body=' +
        encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\n\n' + msg);
      var mailLink = okBox.querySelector('[data-mailto-link]');
      if (mailLink) mailLink.setAttribute('href', mailtoHref);
      contactForm.reset();
    });
  }

  // 6. Polite Privacy & Cookie Consent Notice (8s delay so calculator is unobstructed)
  var consentBar = document.querySelector('[data-consent-bar]');
  var consentKey = 'attendcalc_in_consent_v1';
  if (consentBar) {
    var hasChoice = false;
    try {
      hasChoice = Boolean(window.localStorage.getItem(consentKey));
    } catch (_) {
      hasChoice = false;
    }
    if (!hasChoice) {
      window.setTimeout(function () {
        consentBar.removeAttribute('hidden');
      }, 8000);
    }
    consentBar.querySelectorAll('[data-consent-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var choice = btn.getAttribute('data-consent-choice') || 'essential';
        try {
          window.localStorage.setItem(consentKey, choice);
        } catch (_) {}
        consentBar.setAttribute('hidden', '');
      });
    });
  }
})();
