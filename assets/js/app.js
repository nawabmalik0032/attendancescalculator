/* Attendance Calculator — Interactive Vanilla JS Controllers (All Pages) */
(function () {
  'use strict';
  var E = window.AttendEngine;

  // 1. Mobile Navigation Drawer
  var menuBtn = document.getElementById('mobile-menu-btn');
  var mobileNav = document.getElementById('nav-mobile');
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () {
      var open = mobileNav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // 2. HOME CALCULATOR CONTROLLER
  var calcRoot = document.getElementById('home-calculator');
  if (calcRoot && E) {
    var params = new URLSearchParams(window.location.search);
    var initTarget = Number(params.get('target'));
    var totalEl = document.getElementById('total-classes');
    var attEl = document.getElementById('attended-classes');
    var targetEl = document.getElementById('target-percent');
    var dlEl = document.getElementById('duty-leave');
    var remEl = document.getElementById('remaining-classes');
    var weekEl = document.getElementById('classes-week');
    var wiAttendEl = document.getElementById('what-if-attend');
    var wiSkipEl = document.getElementById('what-if-skip');
    var wiAttendVal = document.getElementById('what-if-attend-val');
    var wiSkipVal = document.getElementById('what-if-skip-val');
    var wiSummary = document.getElementById('what-if-summary');
    var tabStd = document.getElementById('tab-standard');
    var tabConv = document.getElementById('tab-converter');
    var panelStd = document.getElementById('panel-standard');
    var panelConv = document.getElementById('panel-converter');
    var convTotalEl = document.getElementById('conv-total');
    var convPctEl = document.getElementById('conv-pct');
    var convOut = document.getElementById('conv-output');
    var errorBox = document.getElementById('calc-error');
    var stageBox = document.getElementById('calc-stage');
    var kpiGrid = document.getElementById('calc-kpi-grid');

    if (initTarget >= 1 && initTarget < 100 && targetEl) {
      targetEl.value = String(initTarget);
    }

    function setTab(mode) {
      if (!tabStd || !tabConv || !panelStd || !panelConv) return;
      var isConv = mode === 'converter';
      tabStd.classList.toggle('active', !isConv);
      tabConv.classList.toggle('active', isConv);
      tabStd.setAttribute('aria-selected', !isConv ? 'true' : 'false');
      tabConv.setAttribute('aria-selected', isConv ? 'true' : 'false');
      panelStd.classList.toggle('hidden', isConv);
      panelConv.classList.toggle('hidden', !isConv);
    }

    if (params.get('mode') === 'converter') setTab('converter');
    if (tabStd) tabStd.addEventListener('click', function () { setTab('standard'); });
    if (tabConv) tabConv.addEventListener('click', function () { setTab('converter'); });

    function updatePresetButtons(val) {
      var btns = document.querySelectorAll('[data-target-preset]');
      btns.forEach(function (b) {
        b.classList.toggle('active', Number(b.getAttribute('data-target-preset')) === Number(val));
      });
    }

    function drawGauge(pct, target, status) {
      var r = 78;
      var circ = 2 * Math.PI * r;
      var clamped = Math.max(0, Math.min(100, pct));
      var offset = circ - (clamped / 100) * circ;
      var color = status === 'eligible' ? '#0f766e' : (status === 'caution' ? '#b45309' : '#be123c');
      var angleRad = (((Math.max(0, Math.min(100, target)) / 100) * 360) - 90) * (Math.PI / 180);
      var tx1 = 100 + Math.cos(angleRad) * (r - 10);
      var ty1 = 100 + Math.sin(angleRad) * (r - 10);
      var tx2 = 100 + Math.cos(angleRad) * (r + 10);
      var ty2 = 100 + Math.sin(angleRad) * (r + 10);

      var arc = document.getElementById('gauge-arc');
      var marker = document.getElementById('gauge-marker');
      var valEl = document.getElementById('gauge-percent-text');
      var subEl = document.getElementById('gauge-target-text');
      if (arc) {
        arc.setAttribute('stroke', color);
        arc.setAttribute('stroke-dasharray', circ.toFixed(2));
        arc.setAttribute('stroke-dashoffset', offset.toFixed(2));
      }
      if (marker) {
        marker.setAttribute('x1', tx1.toFixed(1));
        marker.setAttribute('y1', ty1.toFixed(1));
        marker.setAttribute('x2', tx2.toFixed(1));
        marker.setAttribute('y2', ty2.toFixed(1));
      }
      if (valEl) valEl.textContent = pct.toFixed(1) + '%';
      if (subEl) subEl.textContent = 'Target ' + target + '%';
    }

    function drawChart(total, effAtt, target) {
      var chart = document.getElementById('projection-chart-svg');
      var legendOk = document.getElementById('chart-end-ok');
      var legendBad = document.getElementById('chart-end-bad');
      if (!chart) return;

      var W = 560, H = 190, pL = 42, pR = 14, pT = 14, pB = 28;
      var iW = W - pL - pR, iH = H - pT - pB;
      var horizon = 20;
      function x(s) { return pL + (s / horizon) * iW; }
      function y(p) { return pT + ((100 - Math.max(0, Math.min(100, p))) / 100) * iH; }

      var okPts = [], badPts = [];
      for (var i = 0; i <= horizon; i++) {
        var pOk = ((effAtt + i) / (total + i)) * 100;
        var pBad = (effAtt / (total + i)) * 100;
        okPts.push((i === 0 ? 'M ' : 'L ') + x(i).toFixed(1) + ' ' + y(pOk).toFixed(1));
        badPts.push((i === 0 ? 'M ' : 'L ') + x(i).toFixed(1) + ' ' + y(pBad).toFixed(1));
      }

      var endOk = E.round2(((effAtt + horizon) / (total + horizon)) * 100);
      var endBad = E.round2((effAtt / (total + horizon)) * 100);
      if (legendOk) legendOk.textContent = 'Attend all → ' + endOk.toFixed(1) + '%';
      if (legendBad) legendBad.textContent = 'Skip all → ' + endBad.toFixed(1) + '%';

      var okPath = chart.querySelector('#chart-line-ok');
      var badPath = chart.querySelector('#chart-line-bad');
      var tgtLine = chart.querySelector('#chart-line-target');
      if (okPath) okPath.setAttribute('d', okPts.join(' '));
      if (badPath) badPath.setAttribute('d', badPts.join(' '));
      if (tgtLine) {
        tgtLine.setAttribute('y1', y(target).toFixed(1));
        tgtLine.setAttribute('y2', y(target).toFixed(1));
      }
    }

    var latestResult = null;
    var latestNote = '';

    function renderHome() {
      var res = E.calculateAttendance({
        total: totalEl.value,
        attended: attEl.value,
        target: targetEl.value,
        dutyLeave: dlEl.value,
        remaining: remEl.value,
        perWeek: weekEl.value
      });
      latestResult = res;
      updatePresetButtons(targetEl.value);

      if (!res.valid) {
        if (errorBox) {
          errorBox.classList.remove('hidden');
          errorBox.querySelector('p').textContent = res.error;
        }
        if (stageBox) stageBox.classList.add('hidden');
        if (kpiGrid) kpiGrid.classList.add('hidden');
        return;
      }

      if (errorBox) errorBox.classList.add('hidden');
      if (stageBox) stageBox.classList.remove('hidden');
      if (kpiGrid) kpiGrid.classList.remove('hidden');

      drawGauge(res.effectivePct, res.target, res.status);
      drawChart(res.total, res.effectiveAttended, res.target);

      var cls = res.status === 'eligible' ? 'status-ok' : (res.status === 'caution' ? 'status-warn' : 'status-bad');
      var badgeEl = document.getElementById('status-label-line');
      if (badgeEl) {
        var diff = res.effectivePct >= res.target
          ? '+' + (res.effectivePct - res.target).toFixed(2) + '% above cutoff'
          : (res.target - res.effectivePct).toFixed(2) + '% below cutoff';
        badgeEl.className = 'text-sm font-semibold ' + cls;
        badgeEl.innerHTML = E.escapeHtml(res.statusLabel) + ' <span style="color:#cbd5e1;font-weight:400">·</span> <span style="color:#475569;font-weight:400" class="tabular">' + diff + '</span>';
      }

      var note;
      if (res.effectivePct >= res.target) {
        note = res.safeToSkip > 0
          ? 'You can safely miss up to ' + res.safeToSkip + ' upcoming ' + (res.safeToSkip === 1 ? 'class' : 'classes') + ' and remain at or above ' + res.target + '%.'
          : 'Right on the ' + res.target + '% line. Attending your next class creates a safety buffer.';
      } else {
        note = 'Attend the next ' + res.classesNeeded + ' consecutive ' + (res.classesNeeded === 1 ? 'class' : 'classes') + ' without skipping to reach ' + res.target + '%.';
      }
      latestNote = note;
      var hlEl = document.getElementById('status-headline');
      if (hlEl) hlEl.textContent = note;

      var thresholdHint = document.getElementById('threshold-hint');
      if (thresholdHint) thresholdHint.textContent = 'Dark tick mark on the gauge marks your ' + res.target + '% institutional threshold.';

      // What-if sliders
      var fA = Math.max(0, Math.floor(Number(wiAttendEl ? wiAttendEl.value : 0)));
      var fS = Math.max(0, Math.floor(Number(wiSkipEl ? wiSkipEl.value : 0)));
      if (wiAttendVal) wiAttendVal.textContent = '+' + fA;
      if (wiSkipVal) wiSkipVal.textContent = String(fS);
      if (wiSummary) {
        var newT = res.total + fA + fS;
        var newA = res.effectiveAttended + fA;
        var newP = E.round2((newA / newT) * 100);
        var ok = newP >= res.target;
        wiSummary.innerHTML = '<span>Simulated outcome after ' + (fA + fS) + ' upcoming classes:</span>' +
          '<strong class="mono ' + (ok ? 'status-ok' : 'status-bad') + '">' + newA + '/' + newT + ' = ' + newP.toFixed(2) + '% (' + (ok ? 'Eligible' : 'Shortage') + ')</strong>';
      }

      // 4-Scenario Strip
      var scWrap = document.getElementById('scenario-strip');
      if (scWrap) {
        var cases = [
          { lbl: 'Attend next 5', a: 5, s: 0 },
          { lbl: 'Attend 3, skip 2', a: 3, s: 2 },
          { lbl: 'Skip next 2', a: 0, s: 2 },
          { lbl: 'Skip next 5', a: 0, s: 5 }
        ];
        scWrap.innerHTML = cases.map(function (c) {
          var np = E.round2(((res.effectiveAttended + c.a) / (res.total + c.a + c.s)) * 100);
          var okC = np >= res.target;
          return '<div class="scenario-cell">' +
            '<div class="scenario-cell-lbl">' + c.lbl + '</div>' +
            '<div class="scenario-cell-val ' + (okC ? 'status-ok' : 'status-bad') + '">' + np.toFixed(1) + '%</div>' +
          '</div>';
        }).join('');
      }

      // KPI Strip
      var kMissed = document.getElementById('kpi-missed');
      var kMissedNote = document.getElementById('kpi-missed-note');
      var kActionLbl = document.getElementById('kpi-action-label');
      var kAction = document.getElementById('kpi-action');
      var kActionNote = document.getElementById('kpi-action-note');
      var kMax = document.getElementById('kpi-max');
      var kMaxNote = document.getElementById('kpi-max-note');
      var kWks = document.getElementById('kpi-weeks');
      var kWksNote = document.getElementById('kpi-weeks-note');

      if (kMissed) kMissed.textContent = String(res.missed);
      if (kMissedNote) kMissedNote.textContent = res.effectiveAttended + ' of ' + res.total + ' effective';
      if (kActionLbl) kActionLbl.textContent = res.effectivePct >= res.target ? 'Safe Skips Left' : 'Classes Needed';
      if (kAction) {
        kAction.textContent = String(res.effectivePct >= res.target ? res.safeToSkip : res.classesNeeded);
        kAction.className = 'kpi-value ' + (res.effectivePct >= res.target ? 'status-ok' : 'status-bad');
      }
      if (kActionNote) kActionNote.textContent = 'Balance ratio ' + res.ratio;
      if (kMax) kMax.textContent = res.maxPossible !== null ? res.maxPossible.toFixed(1) + '%' : '—';
      if (kMaxNote) {
        kMaxNote.textContent = res.feasible === null
          ? 'Add remaining classes'
          : (res.feasible ? 'Target feasible (' + res.neededInRem + ' needed)' : 'Below target even if all attended');
      }
      if (kWks) kWks.textContent = res.classesNeeded === 0 ? '0 wks' : (res.recoveryWeeks !== null ? res.recoveryWeeks + (res.recoveryWeeks === 1 ? ' wk' : ' wks') : '—');
      if (kWksNote) kWksNote.textContent = 'At ' + (weekEl.value || '0') + ' classes per week';
    }

    function renderConverter() {
      if (!convTotalEl || !convPctEl || !convOut) return;
      var tot = Math.floor(Number(convTotalEl.value));
      var pct = Number(convPctEl.value);
      if (!Number.isFinite(tot) || tot <= 0 || !Number.isFinite(pct) || pct <= 0 || pct > 100) {
        convOut.innerHTML = '<p class="status-bad text-sm font-semibold">Enter a positive class total and target between 1% and 100%.</p>';
        return;
      }
      var minA = Math.ceil((pct / 100) * tot - 1e-9);
      var maxM = Math.max(0, tot - minA);
      var actual = ((minA / tot) * 100).toFixed(2);
      convOut.innerHTML =
        '<div class="grid-3" style="border-top:1px solid #e2e8f0;padding-top:20px;margin-top:20px">' +
        '<div><p class="kpi-label">Minimum Must Attend</p><p class="kpi-value status-ok">' + minA + '</p></div>' +
        '<div><p class="kpi-label">Max Total Absences</p><p class="kpi-value">' + maxM + '</p></div>' +
        '<div><p class="kpi-label">Exact Resulting %</p><p class="kpi-value">' + actual + '%</p></div>' +
        '</div>';
    }

    [totalEl, attEl, targetEl, dlEl, remEl, weekEl, wiAttendEl, wiSkipEl].forEach(function (el) {
      if (el) el.addEventListener('input', renderHome);
    });
    if (convTotalEl) convTotalEl.addEventListener('input', renderConverter);
    if (convPctEl) convPctEl.addEventListener('input', renderConverter);

    document.querySelectorAll('[data-target-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        targetEl.value = btn.getAttribute('data-target-preset');
        setTab('standard');
        renderHome();
      });
    });

    document.querySelectorAll('[data-load-row]').forEach(function (row) {
      row.addEventListener('click', function () {
        totalEl.value = row.getAttribute('data-total');
        attEl.value = row.getAttribute('data-attended');
        targetEl.value = '75';
        setTab('standard');
        renderHome();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    var resetBtn = document.getElementById('btn-reset-calc');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        totalEl.value = '60';
        attEl.value = '48';
        targetEl.value = '75';
        dlEl.value = '0';
        remEl.value = '24';
        weekEl.value = '6';
        if (wiAttendEl) wiAttendEl.value = '4';
        if (wiSkipEl) wiSkipEl.value = '2';
        renderHome();
      });
    }

    var copyBtn = document.getElementById('btn-copy-summary');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (!latestResult || !latestResult.valid) return;
        var text = 'Attendance Summary (' + latestResult.effectivePct.toFixed(2) + '%): ' +
          latestResult.effectiveAttended + '/' + latestResult.total + ' effective | Target: ' +
          latestResult.target + '% | ' + latestNote;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            copyBtn.textContent = 'Copied!';
            setTimeout(function () { copyBtn.textContent = 'Copy Summary'; }, 2000);
          });
        }
      });
    }

    var csvBtn = document.getElementById('btn-export-home-csv');
    if (csvBtn) {
      csvBtn.addEventListener('click', function () {
        if (!latestResult || !latestResult.valid) return;
        var rows = [
          ['Metric', 'Value'],
          ['Total Classes Held', latestResult.total],
          ['Classes Attended', latestResult.attended],
          ['Approved Duty Leave', latestResult.dutyLeave],
          ['Effective %', latestResult.effectivePct.toFixed(2) + '%'],
          ['Required Target', latestResult.target + '%'],
          ['Safe Upcoming Skips', latestResult.safeToSkip],
          ['Consecutive Classes Needed', latestResult.classesNeeded],
          ['Balance Ratio', latestResult.ratio],
          ['Max Possible Final %', latestResult.maxPossible !== null ? latestResult.maxPossible.toFixed(2) + '%' : 'N/A']
        ];
        var csv = rows.map(function (r) { return r.map(E.escapeCsv).join(','); }).join('\n');
        E.downloadFile('attendance-summary.csv', csv);
      });
    }

    var saveBtn = document.getElementById('btn-save-tracker');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        if (!latestResult || !latestResult.valid) return;
        try {
          var key = 'attendcalc_subjects_v1';
          var raw = localStorage.getItem(key);
          var list = raw ? JSON.parse(raw) : [];
          if (!Array.isArray(list)) list = [];
          list.unshift({
            id: 'saved-' + Date.now(),
            name: 'Saved Course (' + latestResult.target + '%)',
            type: 'Theory',
            total: latestResult.total,
            attended: latestResult.attended,
            dutyLeave: latestResult.dutyLeave,
            target: latestResult.target,
            weight: 1
          });
          localStorage.setItem(key, JSON.stringify(list));
          saveBtn.textContent = 'Saved to Tracker!';
          setTimeout(function () { saveBtn.textContent = 'Save to Tracker'; }, 2400);
        } catch (err) {
          saveBtn.textContent = 'Storage Blocked';
        }
      });
    }

    var printBtn = document.getElementById('btn-print-page');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

    renderHome();
    renderConverter();
  }

  // 3. SUBJECT-WISE TRACKER CONTROLLER
  var trackerRoot = document.getElementById('subject-tracker-app');
  if (trackerRoot && E) {
    var STORE_KEY = 'attendcalc_subjects_v1';
    var SAMPLE = [
      { id: 's1', name: 'Engineering Mathematics III', type: 'Theory', total: 42, attended: 34, dutyLeave: 0, target: 75, weight: 1 },
      { id: 's2', name: 'Data Structures & Algorithms', type: 'Theory', total: 38, attended: 26, dutyLeave: 1, target: 75, weight: 1 },
      { id: 's3', name: 'DSA Programming Lab', type: 'Lab', total: 16, attended: 14, dutyLeave: 0, target: 80, weight: 2 },
      { id: 's4', name: 'Database Management Systems', type: 'Theory', total: 36, attended: 31, dutyLeave: 0, target: 75, weight: 1 },
      { id: 's5', name: 'Digital Electronics Lab', type: 'Lab', total: 14, attended: 9, dutyLeave: 0, target: 75, weight: 2 }
    ];
    var subjects;
    try {
      var stored = localStorage.getItem(STORE_KEY);
      subjects = stored ? JSON.parse(stored) : SAMPLE.slice();
      if (!Array.isArray(subjects) || subjects.length === 0) subjects = SAMPLE.slice();
    } catch (e) {
      subjects = SAMPLE.slice();
    }
    var undoStack = null;
    var activeFilter = 'all';

    function save() {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(subjects)); } catch (e) {}
    }

    function flash(msg, isBad) {
      var el = document.getElementById('tracker-feedback');
      if (!el) return;
      el.textContent = msg;
      el.className = 'text-sm font-semibold mb-4 ' + (isBad ? 'status-bad' : 'status-ok');
      setTimeout(function () { if (el.textContent === msg) el.textContent = ''; }, 3000);
    }

    function renderTracker() {
      var rawT = 0, rawE = 0, wT = 0, wE = 0, riskCount = 0;
      subjects.forEach(function (s) {
        var r = E.calculateAttendance({ total: s.total, attended: s.attended, dutyLeave: s.dutyLeave, target: s.target });
        rawT += s.total;
        rawE += r.effectiveAttended;
        wT += s.total * s.weight;
        wE += r.effectiveAttended * s.weight;
        if (r.valid && r.effectivePct < s.target) riskCount++;
      });

      var kAgg = document.getElementById('trk-agg');
      var kAggNote = document.getElementById('trk-agg-note');
      var kWt = document.getElementById('trk-wt');
      var kCount = document.getElementById('trk-count');
      var kRisk = document.getElementById('trk-risk');
      var kRiskNote = document.getElementById('trk-risk-note');
      var undoBtn = document.getElementById('trk-undo');

      if (kAgg) kAgg.textContent = (rawT ? (rawE / rawT) * 100 : 0).toFixed(2) + '%';
      if (kAggNote) kAggNote.textContent = rawE + ' / ' + rawT + ' sessions';
      if (kWt) kWt.textContent = (wT ? (wE / wT) * 100 : 0).toFixed(2) + '%';
      if (kCount) kCount.textContent = String(subjects.length);
      if (kRisk) {
        kRisk.textContent = String(riskCount);
        kRisk.className = 'kpi-value ' + (riskCount > 0 ? 'status-bad' : 'status-ok');
      }
      if (kRiskNote) kRiskNote.textContent = riskCount > 0 ? 'Needs attention' : 'All courses on track';
      if (undoBtn) undoBtn.classList.toggle('hidden', !undoStack);

      document.querySelectorAll('[data-trk-filter]').forEach(function (b) {
        var f = b.getAttribute('data-trk-filter');
        b.classList.toggle('active', f === activeFilter);
        if (f === 'all') b.textContent = 'All (' + subjects.length + ')';
        if (f === 'risk') b.textContent = 'Below Target (' + riskCount + ')';
        if (f === 'safe') b.textContent = 'Eligible (' + (subjects.length - riskCount) + ')';
      });

      var listEl = document.getElementById('tracker-list');
      if (!listEl) return;
      var shown = subjects.filter(function (s) {
        var r = E.calculateAttendance({ total: s.total, attended: s.attended, dutyLeave: s.dutyLeave, target: s.target });
        if (activeFilter === 'risk') return r.effectivePct < s.target;
        if (activeFilter === 'safe') return r.effectivePct >= s.target;
        return true;
      });

      if (shown.length === 0) {
        listEl.innerHTML = '<div class="card" style="text-align:center"><p class="text-muted">No courses match this filter.</p></div>';
        return;
      }

      listEl.innerHTML = shown.map(function (s) {
        var r = E.calculateAttendance({ total: s.total, attended: s.attended, dutyLeave: s.dutyLeave, target: s.target });
        var col = r.status === 'eligible' ? '#0f766e' : (r.status === 'caution' ? '#b45309' : '#be123c');
        var cls = r.status === 'eligible' ? 'status-ok' : (r.status === 'caution' ? 'status-warn' : 'status-bad');
        var actionTxt = r.effectivePct >= s.target ? 'Safe to skip ' + r.safeToSkip : 'Attend ' + r.classesNeeded + ' consecutive';
        return '<div class="subject-card">' +
          '<div style="flex:1;min-width:0">' +
            '<div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:8px">' +
              '<h2 style="font-size:1.08rem">' + E.escapeHtml(s.name) + '</h2>' +
              '<span class="text-xs text-subtle">' + E.escapeHtml(s.type) + ' · ' + s.weight + 'x weight · Target ' + s.target + '%</span>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:12px;margin-top:12px">' +
              '<div class="progress-track" style="flex:1"><div class="progress-fill" style="width:' + Math.min(100, r.effectivePct) + '%;background:' + col + '"></div></div>' +
              '<span class="mono font-semibold ' + cls + '" style="font-size:0.95rem">' + r.effectivePct.toFixed(1) + '%</span>' +
            '</div>' +
            '<p class="text-xs text-muted mt-2 tabular">' + r.effectiveAttended + '/' + s.total + ' effective (' + s.attended + ' present' + (s.dutyLeave > 0 ? ' + ' + s.dutyLeave + ' DL' : '') + ') · <strong class="' + cls + '">' + r.statusLabel + ' — ' + actionTxt + '</strong></p>' +
          '</div>' +
          '<div class="subject-actions no-print">' +
            '<button type="button" class="btn btn-ok btn-sm" data-mark="present" data-id="' + E.escapeHtml(s.id) + '">+ Present</button>' +
            '<button type="button" class="btn btn-bad btn-sm" data-mark="absent" data-id="' + E.escapeHtml(s.id) + '">+ Absent</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-mark="dl" data-id="' + E.escapeHtml(s.id) + '"' + (s.attended + s.dutyLeave >= s.total ? ' disabled' : '') + '>+1 DL</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-mark="del" data-id="' + E.escapeHtml(s.id) + '" aria-label="Delete course">Delete</button>' +
          '</div>' +
        '</div>';
      }).join('');

      listEl.querySelectorAll('[data-mark]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-id');
          var action = btn.getAttribute('data-mark');
          undoStack = JSON.parse(JSON.stringify(subjects));
          if (action === 'del') {
            subjects = subjects.filter(function (x) { return x.id !== id; });
          } else {
            subjects = subjects.map(function (x) {
              if (x.id !== id) return x;
              if (action === 'present') return Object.assign({}, x, { total: x.total + 1, attended: x.attended + 1 });
              if (action === 'absent') return Object.assign({}, x, { total: x.total + 1 });
              if (action === 'dl') return Object.assign({}, x, { dutyLeave: Math.min(x.total - x.attended, x.dutyLeave + 1) });
              return x;
            });
          }
          save();
          renderTracker();
        });
      });
    }

    document.querySelectorAll('[data-trk-filter]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeFilter = b.getAttribute('data-trk-filter');
        renderTracker();
      });
    });

    var form = document.getElementById('add-subject-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var nm = (document.getElementById('sub-name').value || '').trim();
        if (!nm) { flash('Enter a course name first.', true); return; }
        var tp = document.getElementById('sub-type').value;
        var tt = Math.max(1, Math.floor(Number(document.getElementById('sub-total').value) || 1));
        var aa = Math.max(0, Math.min(tt, Math.floor(Number(document.getElementById('sub-att').value) || 0)));
        var tg = Math.max(1, Math.min(99, Number(document.getElementById('sub-tgt').value) || 75));
        var wt = Math.max(1, Math.min(4, Math.floor(Number(document.getElementById('sub-wt').value) || 1)));
        undoStack = JSON.parse(JSON.stringify(subjects));
        subjects.push({ id: 'sub-' + Date.now(), name: nm, type: tp, total: tt, attended: aa, dutyLeave: 0, target: tg, weight: wt });
        document.getElementById('sub-name').value = '';
        save();
        renderTracker();
        flash('Added "' + nm + '".');
      });
    }

    var undoBtn = document.getElementById('trk-undo');
    if (undoBtn) {
      undoBtn.addEventListener('click', function () {
        if (!undoStack) return;
        subjects = undoStack;
        undoStack = null;
        save();
        renderTracker();
      });
    }

    var sampleBtn = document.getElementById('trk-load-sample');
    if (sampleBtn) {
      sampleBtn.addEventListener('click', function () {
        undoStack = JSON.parse(JSON.stringify(subjects));
        subjects = JSON.parse(JSON.stringify(SAMPLE));
        save();
        renderTracker();
        flash('Loaded sample B.Tech semester.');
      });
    }

    var csvBtn = document.getElementById('trk-csv');
    if (csvBtn) {
      csvBtn.addEventListener('click', function () {
        var hdr = ['Subject', 'Type', 'Weight', 'Total', 'Attended', 'Duty Leave', 'Effective %', 'Target %', 'Status', 'Safe Skips', 'Classes Needed'];
        var rows = subjects.map(function (s) {
          var r = E.calculateAttendance({ total: s.total, attended: s.attended, dutyLeave: s.dutyLeave, target: s.target });
          return [s.name, s.type, s.weight, s.total, s.attended, s.dutyLeave, r.effectivePct.toFixed(2) + '%', s.target + '%', r.statusLabel, r.safeToSkip, r.classesNeeded];
        });
        var csv = [hdr].concat(rows).map(function (r) { return r.map(E.escapeCsv).join(','); }).join('\n');
        E.downloadFile('subject-wise-attendance.csv', csv);
      });
    }

    var jsonBtn = document.getElementById('trk-json');
    if (jsonBtn) {
      jsonBtn.addEventListener('click', function () {
        E.downloadFile('attendance-tracker-backup.json', JSON.stringify(subjects, null, 2), 'application/json');
      });
    }

    var restoreInput = document.getElementById('trk-restore-file');
    var restoreBtn = document.getElementById('trk-restore-btn');
    if (restoreBtn && restoreInput) {
      restoreBtn.addEventListener('click', function () { restoreInput.click(); });
      restoreInput.addEventListener('change', function () {
        var file = restoreInput.files && restoreInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result));
            if (!Array.isArray(parsed)) throw new Error('Bad JSON');
            undoStack = JSON.parse(JSON.stringify(subjects));
            subjects = parsed.map(function (x, idx) {
              return {
                id: String(x.id || 'imp-' + idx),
                name: String(x.name || 'Course ' + (idx + 1)),
                type: (x.type === 'Lab' || x.type === 'Tutorial') ? x.type : 'Theory',
                total: Math.max(1, Math.floor(Number(x.total) || 1)),
                attended: Math.max(0, Math.floor(Number(x.attended) || 0)),
                dutyLeave: Math.max(0, Math.floor(Number(x.dutyLeave) || 0)),
                target: Math.max(1, Math.min(99, Number(x.target) || 75)),
                weight: Math.max(1, Math.min(4, Math.floor(Number(x.weight) || 1)))
              };
            });
            save();
            renderTracker();
            flash('Restored ' + subjects.length + ' courses.');
          } catch (err) {
            flash('Invalid JSON backup file.', true);
          }
          restoreInput.value = '';
        };
        reader.readAsText(file);
      });
    }

    var pBtn = document.getElementById('trk-print');
    if (pBtn) pBtn.addEventListener('click', function () { window.print(); });

    renderTracker();
  }

  // 4. SEMESTER CALENDAR PLANNER CONTROLLER
  var plannerRoot = document.getElementById('planner-app');
  if (plannerRoot && E) {
    var sInput = document.getElementById('pl-start');
    var eInput = document.getElementById('pl-end');
    var today = new Date();
    var endDef = new Date();
    endDef.setDate(today.getDate() + 49);
    if (sInput && !sInput.value) sInput.value = today.toISOString().slice(0, 10);
    if (eInput && !eInput.value) eInput.value = endDef.toISOString().slice(0, 10);

    var lastWeekly = [];

    function renderPlanner() {
      var baseT = Math.max(1, Math.floor(Number(document.getElementById('pl-held').value) || 0));
      var baseA = Math.max(0, Math.min(baseT, Math.floor(Number(document.getElementById('pl-att').value) || 0)));
      var tgt = Math.max(1, Math.min(99, Number(document.getElementById('pl-tgt').value) || 75));
      var hol = Math.max(0, Math.floor(Number(document.getElementById('pl-hol').value) || 0));
      var leaves = Math.max(0, Math.floor(Number(document.getElementById('pl-leave').value) || 0));
      var st = new Date(sInput.value + 'T00:00:00');
      var en = new Date(eInput.value + 'T00:00:00');
      var outErr = document.getElementById('pl-error');
      var outBody = document.getElementById('pl-results');

      if (isNaN(st.getTime()) || isNaN(en.getTime()) || en < st) {
        if (outErr) { outErr.textContent = 'Attendance freeze date must be on or after the start date.'; outErr.classList.remove('hidden'); }
        if (outBody) outBody.classList.add('hidden');
        return;
      }
      if (outErr) outErr.classList.add('hidden');
      if (outBody) outBody.classList.remove('hidden');

      var sched = [];
      for (var d = 0; d < 7; d++) {
        sched.push(Math.max(0, Math.min(10, Math.floor(Number(document.getElementById('day-' + d).value) || 0))));
      }

      var days = [];
      var cur = new Date(st);
      var guard = 0;
      while (cur <= en && guard < 366) {
        var c = sched[cur.getDay()];
        if (c > 0) days.push({ date: new Date(cur), classes: c });
        cur.setDate(cur.getDate() + 1);
        guard++;
      }

      var effDays = days.slice(0, Math.max(0, days.length - hol));
      var remClasses = effDays.reduce(function (a, b) { return a + b.classes; }, 0);
      var cumT = baseT, cumA = baseA;
      var recDate = (baseA / baseT) * 100 >= tgt ? st : null;
      var weekly = [];
      var wBucket = 0, wStart = st, wCls = 0;

      effDays.forEach(function (td, idx) {
        cumT += td.classes;
        var isLeave = idx < leaves;
        if (!isLeave) cumA += td.classes;
        if (!recDate && (cumA / cumT) * 100 >= tgt) recDate = td.date;
        var w = Math.floor(idx / 6);
        if (w !== wBucket && wCls > 0) {
          weekly.push({
            week: wBucket + 1,
            label: wStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
            classes: wCls,
            cumT: cumT - td.classes,
            cumA: isLeave ? cumA : cumA - td.classes,
            pct: E.round2(((isLeave ? cumA : cumA - td.classes) / Math.max(1, cumT - td.classes)) * 100)
          });
          wBucket = w;
          wStart = td.date;
          wCls = 0;
        }
        wCls += td.classes;
      });
      if (wCls > 0) {
        weekly.push({
          week: wBucket + 1,
          label: wStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          classes: wCls,
          cumT: cumT,
          cumA: cumA,
          pct: E.round2((cumA / Math.max(1, cumT)) * 100)
        });
      }
      lastWeekly = weekly;

      var finalPct = E.round2((cumA / Math.max(1, cumT)) * 100);
      var maxPos = E.round2(((baseA + remClasses) / (baseT + remClasses)) * 100);
      var ok = finalPct >= tgt;

      var kFinal = document.getElementById('pl-final-pct');
      var kFinalN = document.getElementById('pl-final-note');
      var kRem = document.getElementById('pl-rem');
      var kRemN = document.getElementById('pl-rem-note');
      var kDate = document.getElementById('pl-date');
      var kMaxN = document.getElementById('pl-max-note');
      var tbody = document.getElementById('pl-table-body');

      if (kFinal) {
        kFinal.textContent = finalPct.toFixed(2) + '%';
        kFinal.className = 'kpi-value ' + (ok ? 'status-ok' : 'status-bad');
      }
      if (kFinalN) kFinalN.textContent = ok ? 'Meets ' + tgt + '% target' : 'Short of ' + tgt + '%';
      if (kRem) kRem.textContent = String(remClasses);
      if (kRemN) kRemN.textContent = 'Over ' + effDays.length + ' teaching days';
      if (kDate) kDate.textContent = recDate ? recDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not reached';
      if (kMaxN) kMaxN.textContent = 'Max possible: ' + maxPos.toFixed(1) + '%';

      if (tbody) {
        tbody.innerHTML = weekly.map(function (w) {
          var rowOk = w.pct >= tgt;
          return '<tr>' +
            '<td class="font-semibold">Week ' + w.week + '</td>' +
            '<td class="text-xs text-subtle">' + E.escapeHtml(w.label) + '</td>' +
            '<td class="mono font-semibold ' + (rowOk ? 'status-ok' : 'status-bad') + '">' + w.pct.toFixed(2) + '%</td>' +
            '<td style="min-width:160px"><div class="progress-track"><div class="progress-fill" style="width:' + Math.min(100, w.pct) + '%;background:' + (rowOk ? '#0f766e' : '#be123c') + '"></div><div class="progress-marker" style="left:' + tgt + '%"></div></div></td>' +
          '</tr>';
        }).join('');
      }
    }

    plannerRoot.querySelectorAll('input').forEach(function (inp) {
      inp.addEventListener('input', renderPlanner);
    });

    var pCsv = document.getElementById('pl-export-csv');
    if (pCsv) {
      pCsv.addEventListener('click', function () {
        var rows = [['Week', 'Starting', 'Classes', 'Cumulative Held', 'Cumulative Attended', 'Projected %']];
        lastWeekly.forEach(function (w) {
          rows.push(['Week ' + w.week, w.label, w.classes, w.cumT, w.cumA, w.pct.toFixed(2) + '%']);
        });
        E.downloadFile('semester-attendance-plan.csv', rows.map(function (r) { return r.map(E.escapeCsv).join(','); }).join('\n'));
      });
    }

    renderPlanner();
  }

  // 5. UNIVERSITY RULES FILTER
  var rulesRoot = document.getElementById('rules-app');
  if (rulesRoot) {
    var rSearch = document.getElementById('rules-search');
    var rCat = 'All';
    function filterRules() {
      var q = (rSearch ? rSearch.value : '').trim().toLowerCase();
      document.querySelectorAll('[data-rule-cat]').forEach(function (el) {
        var cat = el.getAttribute('data-rule-cat');
        var hay = (el.getAttribute('data-rule-text') || '').toLowerCase();
        var show = (rCat === 'All' || cat === rCat) && (!q || hay.indexOf(q) !== -1);
        el.classList.toggle('hidden', !show);
      });
    }
    if (rSearch) rSearch.addEventListener('input', filterRules);
    document.querySelectorAll('[data-rules-cat-btn]').forEach(function (b) {
      b.addEventListener('click', function () {
        rCat = b.getAttribute('data-rules-cat-btn');
        document.querySelectorAll('[data-rules-cat-btn]').forEach(function (x) {
          x.classList.toggle('active', x === b);
        });
        filterRules();
      });
    });
  }

  // 6. GUIDES INDEX FILTER
  var guidesRoot = document.getElementById('guides-app');
  if (guidesRoot) {
    document.querySelectorAll('[data-guide-cat-btn]').forEach(function (b) {
      b.addEventListener('click', function () {
        var cat = b.getAttribute('data-guide-cat-btn');
        document.querySelectorAll('[data-guide-cat-btn]').forEach(function (x) {
          x.classList.toggle('active', x === b);
        });
        document.querySelectorAll('[data-guide-card]').forEach(function (card) {
          card.classList.toggle('hidden', cat !== 'All' && card.getAttribute('data-guide-cat') !== cat);
        });
      });
    });
  }

  // 7. CONTACT FORM
  var cForm = document.getElementById('contact-form');
  if (cForm) {
    cForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var nm = (document.getElementById('c-name').value || '').trim();
      var em = (document.getElementById('c-email').value || '').trim();
      var tp = document.getElementById('c-topic').value;
      var msg = (document.getElementById('c-msg').value || '').trim();
      var err = document.getElementById('c-error');
      var done = document.getElementById('c-done');
      var mailBtn = document.getElementById('c-mailto');
      var copyBtn = document.getElementById('c-copy');

      if (!nm || !em || !msg) {
        err.textContent = 'Please fill in your name, email address, and message.';
        err.classList.remove('hidden');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        err.textContent = 'Please enter a valid email address.';
        err.classList.remove('hidden');
        return;
      }
      err.classList.add('hidden');
      cForm.classList.add('hidden');
      done.classList.remove('hidden');
      if (mailBtn) {
        mailBtn.href = 'mailto:contact@attendancescalculator.in?subject=' +
          encodeURIComponent('[' + tp + '] from ' + nm) +
          '&body=' + encodeURIComponent('Name: ' + nm + '\nEmail: ' + em + '\nTopic: ' + tp + '\n\n' + msg);
      }
      if (copyBtn) {
        copyBtn.onclick = function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText('To: contact@attendancescalculator.in\nSubject: [' + tp + '] ' + nm + '\n\n' + msg).then(function () {
              copyBtn.textContent = 'Copied!';
              setTimeout(function () { copyBtn.textContent = 'Copy Message'; }, 2000);
            });
          }
        };
      }
    });
    var editBtn = document.getElementById('c-edit');
    if (editBtn) {
      editBtn.addEventListener('click', function () {
        document.getElementById('c-done').classList.add('hidden');
        cForm.classList.remove('hidden');
      });
    }
  }

  // 8. INSTANT COLLEGE LEAVE / CONDONATION LETTER GENERATOR
  var letterRoot = document.getElementById('letter-generator');
  if (letterRoot) {
    var lType = document.getElementById('lg-type');
    var lName = document.getElementById('lg-name');
    var lRoll = document.getElementById('lg-roll');
    var lCourse = document.getElementById('lg-course');
    var lCollege = document.getElementById('lg-college');
    var lTo = document.getElementById('lg-to');
    var lDates = document.getElementById('lg-dates');
    var lPct = document.getElementById('lg-pct');
    var lReason = document.getElementById('lg-reason');
    var lOut = document.getElementById('lg-output');
    var lCopy = document.getElementById('lg-copy');
    var lDownload = document.getElementById('lg-download');

    function renderLetter() {
      if (!lOut) return;
      var todayStr = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
      var nm = (lName.value || '[Your Full Name]').trim();
      var rl = (lRoll.value || '[Roll / Enrollment Number]').trim();
      var cr = (lCourse.value || '[Course & Semester]').trim();
      var clg = (lCollege.value || '[College / University Name]').trim();
      var to = (lTo.value || 'The Head of Department').trim();
      var dts = (lDates.value || '[Start Date to End Date]').trim();
      var pct = (lPct.value || '69%').trim();
      var rsn = (lReason.value || 'viral fever and doctor-advised bed rest').trim();
      var kind = lType.value;

      var subjectLine = kind === 'medical'
        ? 'Application for Medical Leave & Attendance Consideration'
        : (kind === 'duty'
          ? 'Application for Duty Leave (Official Academic / Sports Representation)'
          : 'Request for Attendance Shortage Condonation Before Semester Examinations');

      var bodyText = kind === 'medical'
        ? 'I am writing to formally inform you that I was unable to attend classes from ' + dts + ' due to ' + rsn + '. Because of this unavoidable absence, my recorded attendance currently stands at approximately ' + pct + '.\n\nI have attached my registered medical practitioner certificate and supporting prescriptions for your kind verification. I assure you that I am covering all missed lecture notes and laboratory records promptly.'
        : (kind === 'duty'
          ? 'I respectfully submit that I was representing our institution during ' + dts + ' for ' + rsn + '. I request that Duty Leave credit be granted for the officially scheduled lectures and laboratory sessions missed during these dates.\n\nThe official event invitation, faculty coordinator endorsement, and participation proof are enclosed with this application.'
          : 'I humbly request your kind consideration for condonation of my attendance shortage for the current semester. My attendance presently stands at ' + pct + ', which fell short due to ' + rsn + ' (' + dts + ').\n\nAll supporting documents and medical/official proofs are attached below. I commit to maintaining full attendance in all remaining lectures and remedial sessions and request permission to appear for the upcoming semester examinations.');

      lOut.textContent =
        'To,\n' + to + ',\n' + clg + '\n\n' +
        'Date: ' + todayStr + '\n\n' +
        'Subject: ' + subjectLine + '\n\n' +
        'Respected Sir/Madam,\n\n' +
        'I, ' + nm + ', bearing Roll/Enrollment Number ' + rl + ', a student of ' + cr + ', submit this request with due respect.\n\n' +
        bodyText + '\n\n' +
        'Kindly consider my application favourably and update the attendance register accordingly.\n\n' +
        'Thanking you.\n\n' +
        'Yours sincerely,\n' +
        nm + '\n' +
        'Roll No.: ' + rl + '\n' +
        cr + '\n' +
        'Enclosures: Supporting certificate(s) / proof';
    }

    [lType, lName, lRoll, lCourse, lCollege, lTo, lDates, lPct, lReason].forEach(function (el) {
      if (el) {
        el.addEventListener('input', renderLetter);
        el.addEventListener('change', renderLetter);
      }
    });
    if (lCopy) {
      lCopy.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText && lOut) {
          navigator.clipboard.writeText(lOut.textContent).then(function () {
            lCopy.textContent = 'Letter Copied!';
            setTimeout(function () { lCopy.textContent = 'Copy Letter'; }, 2200);
          });
        }
      });
    }
    if (lDownload && window.AttendEngine) {
      lDownload.addEventListener('click', function () {
        window.AttendEngine.downloadFile('attendance-application-letter.txt', lOut.textContent, 'text/plain;charset=utf-8;');
      });
    }
    var lPrint = document.getElementById('lg-print');
    if (lPrint) {
      lPrint.addEventListener('click', function () { window.print(); });
    }
    renderLetter();
  }
})();
