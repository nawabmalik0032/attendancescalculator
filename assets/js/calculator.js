/* Attendance Calculator — Complete Vanilla JS Attendance Calculator Suite (All 9 Calculators) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AttendCalcEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function isWholePositive(n) {
    return Number.isInteger(n) && n > 0;
  }

  function isWholeNonNegative(n) {
    return Number.isInteger(n) && n >= 0;
  }

  function validateCore(total, attended, target) {
    if (!isWholePositive(total)) {
      return 'Total classes held must be a positive whole number greater than zero.';
    }
    if (!isWholeNonNegative(attended)) {
      return 'Classes attended must be a whole number (0 or greater).';
    }
    if (attended > total) {
      return 'Classes attended cannot exceed total classes held.';
    }
    if (typeof target !== 'number' || !Number.isFinite(target) || target < 1 || target > 100) {
      return 'Required attendance percentage must be between 1% and 100%.';
    }
    return null;
  }

  function calculateCoreAttendance(total, attended, target) {
    var err = validateCore(total, attended, target);
    if (err) return { ok: false, error: err };

    var missed = total - attended;
    var rawPct = (attended / total) * 100;
    var currentPct = round2(rawPct);
    var meetsTarget = rawPct + 1e-9 >= target;

    var classesNeeded = 0;
    var maxCanMiss = 0;
    var impossible = false;

    if (!meetsTarget) {
      if (target >= 100) {
        impossible = true;
      } else {
        classesNeeded = Math.max(0, Math.ceil((target * total - 100 * attended) / (100 - target) - 1e-12));
      }
    } else {
      maxCanMiss = Math.max(0, Math.floor((100 * attended - target * total) / target + 1e-12));
    }

    var status = meetsTarget ? (maxCanMiss >= 3 ? 'safe' : 'on-target') : 'shortage';
    var statusLabel = status === 'safe'
      ? 'Safe Standing'
      : (status === 'on-target' ? 'On Target (Tight Margin)' : 'Below Required Target');

    var summary;
    if (impossible) {
      summary = 'Because you have already missed ' + missed + ' class(es), reaching an exact 100% cumulative ratio is mathematically impossible.';
    } else if (!meetsTarget) {
      summary = 'You need to attend ' + classesNeeded + ' consecutive class' + (classesNeeded === 1 ? '' : 'es') + ' without missing any to reach ' + target + '% (' + (attended + classesNeeded) + '/' + (total + classesNeeded) + ').';
    } else if (maxCanMiss > 0) {
      summary = 'You meet your ' + target + '% goal and can safely miss up to ' + maxCanMiss + ' upcoming class' + (maxCanMiss === 1 ? '' : 'es') + ' while staying at or above ' + target + '%.';
    } else {
      summary = 'You currently meet ' + target + '%, but you have 0 safe absences available—missing the next class will drop you below ' + target + '%.';
    }

    return {
      ok: true,
      total: total,
      attended: attended,
      missed: missed,
      target: target,
      currentPct: currentPct,
      meetsTarget: meetsTarget,
      classesNeeded: classesNeeded,
      maxCanMiss: maxCanMiss,
      impossible: impossible,
      status: status,
      statusLabel: statusLabel,
      summary: summary
    };
  }

  function calculateShortage(total, attended, remaining, target) {
    var core = calculateCoreAttendance(total, attended, target);
    if (!core.ok) return core;
    if (!isWholeNonNegative(remaining)) {
      return { ok: false, error: 'Remaining scheduled classes must be a whole number (0 or greater).' };
    }
    var endTotal = total + remaining;
    var maxFinalPct = round2(((attended + remaining) / endTotal) * 100);
    var requiredEndAttended = Math.ceil((target / 100) * endTotal - 1e-12);
    var neededOutOfRemaining = Math.max(0, requiredEndAttended - attended);
    var recoverable = neededOutOfRemaining <= remaining;
    var extraShortfall = recoverable ? 0 : neededOutOfRemaining - remaining;
    var safeSkipsFromRemaining = recoverable ? remaining - neededOutOfRemaining : 0;

    return {
      ok: true,
      core: core,
      endTotal: endTotal,
      maxFinalPct: maxFinalPct,
      requiredEndAttended: requiredEndAttended,
      neededOutOfRemaining: neededOutOfRemaining,
      recoverable: recoverable,
      extraShortfall: extraShortfall,
      safeSkipsFromRemaining: safeSkipsFromRemaining
    };
  }

  function calculateFutureAttendance(total, attended, futureTotal, futureAttend, target) {
    var core = calculateCoreAttendance(total, attended, target);
    if (!core.ok) return core;
    if (!isWholeNonNegative(futureTotal) || !isWholeNonNegative(futureAttend)) {
      return { ok: false, error: 'Upcoming class counts must be whole numbers (0 or greater).' };
    }
    if (futureAttend > futureTotal) {
      return { ok: false, error: 'Planned attended classes cannot exceed upcoming scheduled classes.' };
    }
    var projectedTotal = total + futureTotal;
    var projectedAttended = attended + futureAttend;
    var projectedPct = round2((projectedAttended / projectedTotal) * 100);
    var deltaPct = round2(projectedPct - core.currentPct);
    return {
      ok: true,
      core: core,
      projectedTotal: projectedTotal,
      projectedAttended: projectedAttended,
      projectedMissed: projectedTotal - projectedAttended,
      projectedPct: projectedPct,
      deltaPct: deltaPct,
      meetsTarget: projectedPct + 1e-9 >= target
    };
  }

  function calculateSubjectWise(rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return { ok: false, error: 'Add at least one subject to calculate.' };
    }
    var results = [];
    var sumTotal = 0;
    var sumAttended = 0;
    var atRiskCount = 0;

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var res = calculateCoreAttendance(r.total, r.attended, r.target);
      if (!res.ok) {
        return { ok: false, error: (r.name || ('Subject ' + (i + 1))) + ': ' + res.error };
      }
      sumTotal += r.total;
      sumAttended += r.attended;
      if (!res.meetsTarget) atRiskCount++;
      results.push({ name: r.name || ('Subject ' + (i + 1)), result: res });
    }

    return {
      ok: true,
      rows: results,
      overallTotal: sumTotal,
      overallAttended: sumAttended,
      overallPct: round2((sumAttended / sumTotal) * 100),
      atRiskCount: atRiskCount
    };
  }

  function calculateConverter(total, percentage) {
    if (!isWholePositive(total)) {
      return { ok: false, error: 'Total classes must be a positive whole number.' };
    }
    if (typeof percentage !== 'number' || !Number.isFinite(percentage) || percentage < 1 || percentage > 100) {
      return { ok: false, error: 'Target percentage must be between 1% and 100%.' };
    }
    var minRequired = Math.ceil((percentage / 100) * total - 1e-12);
    var maxAllowedMisses = total - minRequired;
    var actualPctAtMin = round2((minRequired / total) * 100);
    return {
      ok: true,
      total: total,
      percentage: percentage,
      minRequired: minRequired,
      maxAllowedMisses: maxAllowedMisses,
      actualPctAtMin: actualPctAtMin
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderCoreOutput(el, res, isSimpleMain) {
    var strokeColor = res.status === 'safe' ? '#6061B6' : (res.status === 'on-target' ? '#00105B' : '#B91C1C');
    var radius = 60;
    var circumference = 2 * Math.PI * radius;
    var clamped = Math.max(0, Math.min(100, res.currentPct));
    var offset = circumference * (1 - clamped / 100);
    var gap = round2(res.currentPct - res.target);

    if (isSimpleMain) {
      var statusHeadline = res.status === 'safe'
        ? 'Safe Attendance Standing'
        : (res.status === 'on-target' ? 'Right on Target' : 'Below Required Attendance');
      var actionLabel = (!res.meetsTarget && !res.impossible) ? 'Classes Needed:' : 'Safe to Miss:';
      var actionValue = res.impossible
        ? 'N/A'
        : ((!res.meetsTarget) ? (res.classesNeeded + ' classes') : (res.maxCanMiss + ' classes'));

      el.innerHTML =
        '<div class="ring-hero">' +
          '<div class="gauge-wrap">' +
            '<svg viewBox="0 0 144 144" class="gauge-svg" role="img" aria-label="Attendance ' + res.currentPct.toFixed(2) + ' percent">' +
              '<circle cx="72" cy="72" r="' + radius + '" fill="none" stroke="#EFE9F8" stroke-width="12"></circle>' +
              '<circle cx="72" cy="72" r="' + radius + '" fill="none" stroke="' + strokeColor + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + circumference.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"></circle>' +
            '</svg>' +
            '<div class="gauge-center"><div class="gauge-pct">' + res.currentPct.toFixed(2) + '%</div></div>' +
          '</div>' +
          '<p class="ring-status-title">' + escapeHtml(statusHeadline) + '</p>' +
          '<p class="ring-status-sub">' + escapeHtml(res.summary) + '</p>' +
        '</div>' +
        '<div class="simple-summary-box">' +
          '<div class="summary-top-line">Classes missed so far: <strong>' + res.missed + '</strong></div>' +
          '<div class="summary-row"><span>Current Attendance:</span><strong>' + res.attended + '/' + res.total + ' (' + res.currentPct.toFixed(2) + '%)</strong></div>' +
          '<div class="summary-row"><span>' + actionLabel + '</span><strong class="accent-val">' + actionValue + '</strong></div>' +
          '<div class="summary-row"><span>Required Target:</span><strong>' + res.target + '% (' + (gap >= 0 ? '+' : '') + gap.toFixed(2) + ' pts)</strong></div>' +
        '</div>';
      return;
    }

    var badgeClass = res.status === 'safe' ? 'status-safe' : (res.status === 'on-target' ? 'status-warn' : 'status-danger');
    el.innerHTML =
      '<div class="ring-hero" style="margin-bottom:16px">' +
        '<div class="gauge-wrap">' +
          '<svg viewBox="0 0 144 144" class="gauge-svg" role="img" aria-label="Attendance ' + res.currentPct.toFixed(2) + ' percent">' +
            '<circle cx="72" cy="72" r="' + radius + '" fill="none" stroke="#EFE9F8" stroke-width="12"></circle>' +
            '<circle cx="72" cy="72" r="' + radius + '" fill="none" stroke="' + strokeColor + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + circumference.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"></circle>' +
          '</svg>' +
          '<div class="gauge-center"><div class="gauge-pct">' + res.currentPct.toFixed(2) + '%</div></div>' +
        '</div>' +
        '<div style="margin-top:12px"><span class="status-badge ' + badgeClass + '">' + escapeHtml(res.statusLabel) + '</span></div>' +
      '</div>' +
      '<div class="metrics-grid">' +
        '<div class="metric-tile"><span class="metric-label">Missed</span><span class="metric-value">' + res.missed + '</span></div>' +
        '<div class="metric-tile"><span class="metric-label">Target</span><span class="metric-value">' + res.target + '%</span></div>' +
        '<div class="metric-tile"><span class="metric-label">Must Attend</span><span class="metric-value">' + (res.impossible ? 'N/A' : res.classesNeeded) + '</span></div>' +
        '<div class="metric-tile"><span class="metric-label">Safe to Miss</span><span class="metric-value">' + res.maxCanMiss + '</span></div>' +
      '</div>' +
      '<p class="result-summary-text">' + escapeHtml(res.summary) + '</p>';
  }

  function parseIntStrict(val) {
    if (String(val).trim() === '') return NaN;
    var n = Number(val);
    return Number.isInteger(n) ? n : NaN;
  }

  // Mount Homepage Main Calculator
  function initMainCalculator() {
    var root = document.querySelector('[data-main-calculator]');
    if (!root) return;
    var form = root.querySelector('[data-main-form]');
    var totalEl = root.querySelector('#main-total');
    var attendedEl = root.querySelector('#main-attended');
    var targetEl = root.querySelector('#main-target');
    var errEl = root.querySelector('[data-main-error]');
    var outEl = root.querySelector('[data-main-output]');
    var quickBtns = root.querySelectorAll('[data-quick-target]');
    var resetBtn = root.querySelector('[data-main-reset]');
    var stepBtns = root.querySelectorAll('[data-step-target]');

    function syncQuickButtons(val) {
      quickBtns.forEach(function (btn) {
        btn.classList.toggle('is-active', Number(btn.getAttribute('data-quick-target')) === Number(val));
      });
    }

    function renderWaiting() {
      var targetVal = Number(targetEl.value) || 75;
      outEl.innerHTML =
        '<div class="ring-hero">' +
          '<div class="gauge-wrap">' +
            '<svg viewBox="0 0 144 144" class="gauge-svg" role="img" aria-label="Attendance 0 percent">' +
              '<circle cx="72" cy="72" r="60" fill="none" stroke="#EFE9F8" stroke-width="12"></circle>' +
            '</svg>' +
            '<div class="gauge-center"><div class="gauge-pct">0%</div></div>' +
          '</div>' +
          '<p class="ring-status-title">Enter your class counts</p>' +
          '<p class="ring-status-sub">Fill in Total Classes and Classes Attended to check your percentage instantly.</p>' +
        '</div>' +
        '<div class="simple-summary-box">' +
          '<div class="summary-top-line">Classes missed so far: <strong>-</strong></div>' +
          '<div class="summary-row"><span>Current Attendance:</span><strong>-/- (0.00%)</strong></div>' +
          '<div class="summary-row"><span>Safe to Miss:</span><strong class="accent-val">-</strong></div>' +
          '<div class="summary-row"><span>Required Target:</span><strong>' + targetVal + '%</strong></div>' +
        '</div>';
    }

    function run() {
      if (String(totalEl.value).trim() === '' || String(attendedEl.value).trim() === '') {
        errEl.setAttribute('hidden', '');
        renderWaiting();
        return;
      }
      var res = calculateCoreAttendance(
        parseIntStrict(totalEl.value),
        parseIntStrict(attendedEl.value),
        Number(targetEl.value)
      );
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.removeAttribute('hidden');
        return;
      }
      errEl.setAttribute('hidden', '');
      renderCoreOutput(outEl, res, true);
    }

    quickBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-quick-target');
        targetEl.value = val;
        syncQuickButtons(val);
        run();
      });
    });

    stepBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var field = btn.getAttribute('data-step-target');
        var delta = Number(btn.getAttribute('data-step-delta') || 0);
        if (field === 'target') {
          var curP = Math.round((Number(targetEl.value) || 75) + delta);
          curP = Math.max(1, Math.min(100, curP));
          targetEl.value = String(curP);
          syncQuickButtons(curP);
          run();
          return;
        }
        var curT = Math.max(1, parseIntStrict(totalEl.value) || 1);
        var curA = Math.max(0, parseIntStrict(attendedEl.value) || 0);
        if (field === 'total') {
          curT = Math.max(1, curT + delta);
          if (curA > curT) curA = curT;
          totalEl.value = String(curT);
          attendedEl.value = String(curA);
        } else {
          curA = Math.max(0, Math.min(curT, curA + delta));
          attendedEl.value = String(curA);
        }
        run();
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      run();
    });

    [totalEl, attendedEl, targetEl].forEach(function (input) {
      input.addEventListener('input', function () {
        syncQuickButtons(targetEl.value);
        run();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        totalEl.value = '';
        attendedEl.value = '';
        targetEl.value = '75';
        syncQuickButtons(75);
        errEl.setAttribute('hidden', '');
        renderWaiting();
      });
    }

    run();
  }

  // Mount Specialized Calculators on the 8 Dedicated Tool Pages
  function initSpecializedTool() {
    var shell = document.querySelector('[data-tool-calculator]');
    if (!shell) return;
    var slug = shell.getAttribute('data-tool-calculator');
    var mount = shell.querySelector('[data-tool-mount]');
    var resetBtn = shell.querySelector('[data-action="reset"]');
    var printBtn = shell.querySelector('[data-action="print"]');

    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }

    if (slug === '75-percent-attendance-calculator' || slug === '80-percent-attendance-calculator' || slug === 'attendance-bunk-calculator' || slug === 'classes-needed-calculator') {
      var fixedTarget = slug === '75-percent-attendance-calculator' ? 75 : (slug === '80-percent-attendance-calculator' ? 80 : null);
      var defTotal = 60;
      var defAttended = slug === 'classes-needed-calculator' ? 40 : 48;
      var defTarget = fixedTarget || 75;

      mount.innerHTML =
        '<div class="calc-grid">' +
          '<form class="calc-form" novalidate>' +
            '<div class="field-group"><label for="t-total">Total Classes Held</label><input id="t-total" type="number" min="1" step="1" value="' + defTotal + '"></div>' +
            '<div class="field-group"><label for="t-att">Classes Attended</label><input id="t-att" type="number" min="0" step="1" value="' + defAttended + '"></div>' +
            (fixedTarget === null
              ? '<div class="field-group"><label for="t-target">Required Target (%)</label><input id="t-target" type="number" min="1" max="100" step="0.5" value="' + defTarget + '"></div>'
              : '<p class="muted-text">Target threshold locked at <strong>' + fixedTarget + '%</strong> for this dedicated calculator.</p>') +
            '<div class="error-box" data-err hidden role="alert"></div>' +
            '<button type="submit" class="btn btn-primary btn-block">Calculate Now</button>' +
          '</form>' +
          '<div class="calc-output" data-out aria-live="polite"></div>' +
        '</div>';

      var f = mount.querySelector('form');
      var tEl = mount.querySelector('#t-total');
      var aEl = mount.querySelector('#t-att');
      var pEl = mount.querySelector('#t-target');
      var eEl = mount.querySelector('[data-err]');
      var oEl = mount.querySelector('[data-out]');

      var runCore = function () {
        var targetVal = fixedTarget !== null ? fixedTarget : Number(pEl.value);
        var res = calculateCoreAttendance(parseIntStrict(tEl.value), parseIntStrict(aEl.value), targetVal);
        if (!res.ok) {
          eEl.textContent = res.error;
          eEl.removeAttribute('hidden');
          return;
        }
        eEl.setAttribute('hidden', '');
        renderCoreOutput(oEl, res);
      };

      f.addEventListener('submit', function (ev) { ev.preventDefault(); runCore(); });
      [tEl, aEl, pEl].filter(Boolean).forEach(function (inp) { inp.addEventListener('input', runCore); });
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          tEl.value = String(defTotal);
          aEl.value = String(defAttended);
          if (pEl) pEl.value = String(defTarget);
          runCore();
        });
      }
      runCore();
    } else if (slug === 'attendance-shortage-calculator') {
      mount.innerHTML =
        '<div class="calc-grid">' +
          '<form class="calc-form" novalidate>' +
            '<div class="field-group"><label for="s-total">Total Classes Held So Far</label><input id="s-total" type="number" min="1" step="1" value="50"></div>' +
            '<div class="field-group"><label for="s-att">Classes Attended So Far</label><input id="s-att" type="number" min="0" step="1" value="32"></div>' +
            '<div class="field-group"><label for="s-rem">Remaining Scheduled Classes in Semester</label><input id="s-rem" type="number" min="0" step="1" value="20"></div>' +
            '<div class="field-group"><label for="s-target">Required Attendance Target (%)</label><input id="s-target" type="number" min="1" max="100" step="0.5" value="75"></div>' +
            '<div class="error-box" data-err hidden role="alert"></div>' +
            '<button type="submit" class="btn btn-primary btn-block">Check Recovery Feasibility</button>' +
          '</form>' +
          '<div class="calc-output" data-out aria-live="polite"></div>' +
        '</div>';

      var sf = mount.querySelector('form');
      var st = mount.querySelector('#s-total');
      var sa = mount.querySelector('#s-att');
      var sr = mount.querySelector('#s-rem');
      var sp = mount.querySelector('#s-target');
      var se = mount.querySelector('[data-err]');
      var so = mount.querySelector('[data-out]');

      var runShort = function () {
        var r = calculateShortage(parseIntStrict(st.value), parseIntStrict(sa.value), parseIntStrict(sr.value), Number(sp.value));
        if (!r.ok) {
          se.textContent = r.error;
          se.removeAttribute('hidden');
          return;
        }
        se.setAttribute('hidden', '');
        so.innerHTML =
          '<div class="result-headline">' +
            '<div><span class="metric-label">Current Standing</span><div class="big-metric">' + r.core.currentPct.toFixed(2) + '%</div></div>' +
            '<span class="status-badge ' + (r.recoverable ? 'status-safe' : 'status-danger') + '">' + (r.recoverable ? 'Recoverable This Term' : 'Shortfall Exceeds Remaining') + '</span>' +
          '</div>' +
          '<div class="metrics-grid">' +
            '<div class="metric-tile"><span class="metric-label">End-of-Term Total Classes</span><span class="metric-value">' + r.endTotal + '</span></div>' +
            '<div class="metric-tile"><span class="metric-label">Max Achievable Percentage</span><span class="metric-value">' + r.maxFinalPct.toFixed(2) + '%</span></div>' +
            '<div class="metric-tile"><span class="metric-label">Must Attend of Remaining</span><span class="metric-value">' + r.neededOutOfRemaining + ' / ' + parseIntStrict(sr.value) + '</span></div>' +
            '<div class="metric-tile"><span class="metric-label">' + (r.recoverable ? 'Remaining Safe Absences' : 'Unrecoverable Class Deficit') + '</span><span class="metric-value">' + (r.recoverable ? r.safeSkipsFromRemaining : r.extraShortfall) + '</span></div>' +
          '</div>' +
          '<p class="result-summary-text">' +
            (r.recoverable
              ? 'You can still finish at or above ' + r.core.target + '% by attending at least ' + r.neededOutOfRemaining + ' of your remaining ' + parseIntStrict(sr.value) + ' classes.'
              : 'Even attending every remaining class brings your maximum possible attendance to ' + r.maxFinalPct.toFixed(2) + '%. Speak with your academic advisor about condonation rules.') +
          '</p>';
      };

      sf.addEventListener('submit', function (ev) { ev.preventDefault(); runShort(); });
      [st, sa, sr, sp].forEach(function (inp) { inp.addEventListener('input', runShort); });
      if (resetBtn) {
        resetBtn.addEventListener('click', function () { st.value = '50'; sa.value = '32'; sr.value = '20'; sp.value = '75'; runShort(); });
      }
      runShort();
    } else if (slug === 'future-attendance-calculator') {
      mount.innerHTML =
        '<div class="calc-grid">' +
          '<form class="calc-form" novalidate>' +
            '<div class="field-group"><label for="f-total">Total Classes Held So Far</label><input id="f-total" type="number" min="1" step="1" value="50"></div>' +
            '<div class="field-group"><label for="f-att">Classes Attended So Far</label><input id="f-att" type="number" min="0" step="1" value="38"></div>' +
            '<div class="field-group"><label for="f-ftot">Upcoming Scheduled Classes</label><input id="f-ftot" type="number" min="0" step="1" value="15"></div>' +
            '<div class="field-group"><label for="f-fatt">Upcoming Classes You Plan to Attend</label><input id="f-fatt" type="number" min="0" step="1" value="12"></div>' +
            '<div class="field-group"><label for="f-target">Target Attendance (%)</label><input id="f-target" type="number" min="1" max="100" step="0.5" value="75"></div>' +
            '<div class="error-box" data-err hidden role="alert"></div>' +
            '<button type="submit" class="btn btn-primary btn-block">Forecast Future Attendance</button>' +
          '</form>' +
          '<div class="calc-output" data-out aria-live="polite"></div>' +
        '</div>';

      var ff = mount.querySelector('form');
      var ft = mount.querySelector('#f-total');
      var fa = mount.querySelector('#f-att');
      var fft = mount.querySelector('#f-ftot');
      var ffa = mount.querySelector('#f-fatt');
      var fp = mount.querySelector('#f-target');
      var fe = mount.querySelector('[data-err]');
      var fo = mount.querySelector('[data-out]');

      var runFuture = function () {
        var r = calculateFutureAttendance(parseIntStrict(ft.value), parseIntStrict(fa.value), parseIntStrict(fft.value), parseIntStrict(ffa.value), Number(fp.value));
        if (!r.ok) {
          fe.textContent = r.error;
          fe.removeAttribute('hidden');
          return;
        }
        fe.setAttribute('hidden', '');
        fo.innerHTML =
          '<div class="result-headline">' +
            '<div><span class="metric-label">Projected Attendance</span><div class="big-metric">' + r.projectedPct.toFixed(2) + '%</div></div>' +
            '<span class="status-badge ' + (r.meetsTarget ? 'status-safe' : 'status-danger') + '">' + (r.meetsTarget ? 'Meets Target' : 'Falls Below Target') + '</span>' +
          '</div>' +
          '<div class="metrics-grid">' +
            '<div class="metric-tile"><span class="metric-label">Current Percentage</span><span class="metric-value">' + r.core.currentPct.toFixed(2) + '%</span></div>' +
            '<div class="metric-tile"><span class="metric-label">Net Change</span><span class="metric-value">' + (r.deltaPct >= 0 ? '+' : '') + r.deltaPct.toFixed(2) + '%</span></div>' +
            '<div class="metric-tile"><span class="metric-label">Projected Ratio</span><span class="metric-value">' + r.projectedAttended + ' / ' + r.projectedTotal + '</span></div>' +
            '<div class="metric-tile"><span class="metric-label">Projected Total Missed</span><span class="metric-value">' + r.projectedMissed + '</span></div>' +
          '</div>' +
          '<p class="result-summary-text">Under this plan, your attendance moves from ' + r.core.currentPct.toFixed(2) + '% to ' + r.projectedPct.toFixed(2) + '% (' + r.projectedAttended + ' attended out of ' + r.projectedTotal + ' total sessions).</p>';
      };

      ff.addEventListener('submit', function (ev) { ev.preventDefault(); runFuture(); });
      [ft, fa, fft, ffa, fp].forEach(function (inp) { inp.addEventListener('input', runFuture); });
      if (resetBtn) {
        resetBtn.addEventListener('click', function () { ft.value = '50'; fa.value = '38'; fft.value = '15'; ffa.value = '12'; fp.value = '75'; runFuture(); });
      }
      runFuture();
    } else if (slug === 'attendance-percentage-converter') {
      mount.innerHTML =
        '<div class="calc-grid">' +
          '<form class="calc-form" novalidate>' +
            '<div class="field-group"><label for="c-total">Total Scheduled Classes in Course</label><input id="c-total" type="number" min="1" step="1" value="60"></div>' +
            '<div class="field-group"><label for="c-pct">Target Attendance Percentage (%)</label><input id="c-pct" type="number" min="1" max="100" step="0.5" value="75"></div>' +
            '<div class="error-box" data-err hidden role="alert"></div>' +
            '<button type="submit" class="btn btn-primary btn-block">Convert Percentage to Classes</button>' +
          '</form>' +
          '<div class="calc-output" data-out aria-live="polite"></div>' +
        '</div>';

      var cf = mount.querySelector('form');
      var ct = mount.querySelector('#c-total');
      var cp = mount.querySelector('#c-pct');
      var ce = mount.querySelector('[data-err]');
      var co = mount.querySelector('[data-out]');

      var runConv = function () {
        var r = calculateConverter(parseIntStrict(ct.value), Number(cp.value));
        if (!r.ok) {
          ce.textContent = r.error;
          ce.removeAttribute('hidden');
          return;
        }
        ce.setAttribute('hidden', '');
        co.innerHTML =
          '<div class="result-headline">' +
            '<div><span class="metric-label">Minimum Classes Required</span><div class="big-metric">' + r.minRequired + ' / ' + r.total + '</div></div>' +
            '<span class="status-badge status-safe">Exact ' + r.actualPctAtMin.toFixed(2) + '%</span>' +
          '</div>' +
          '<div class="metrics-grid">' +
            '<div class="metric-tile"><span class="metric-label">Required Classes</span><span class="metric-value">' + r.minRequired + '</span></div>' +
            '<div class="metric-tile"><span class="metric-label">Maximum Allowed Absences</span><span class="metric-value">' + r.maxAllowedMisses + '</span></div>' +
          '</div>' +
          '<p class="result-summary-text">In a ' + r.total + '-class course, reaching ' + r.percentage + '% requires attending at least ' + r.minRequired + ' sessions, leaving an absence budget of ' + r.maxAllowedMisses + ' sessions.</p>';
      };

      cf.addEventListener('submit', function (ev) { ev.preventDefault(); runConv(); });
      [ct, cp].forEach(function (inp) { inp.addEventListener('input', runConv); });
      if (resetBtn) {
        resetBtn.addEventListener('click', function () { ct.value = '60'; cp.value = '75'; runConv(); });
      }
      runConv();
    } else if (slug === 'subject-wise-attendance-calculator') {
      var defaultRows = [
        { name: 'Calculus II', total: 40, attended: 34, target: 75 },
        { name: 'Data Structures', total: 36, attended: 26, target: 75 },
        { name: 'Physics Lab', total: 14, attended: 12, target: 80 }
      ];
      var rowsState = defaultRows.map(function (r) { return Object.assign({}, r); });

      function renderSubjectUI() {
        var rowsHtml = rowsState.map(function (r, idx) {
          return (
            '<div class="subject-row" data-row="' + idx + '">' +
              '<div class="field-group"><label>Subject Name</label><input type="text" data-f="name" value="' + escapeHtml(r.name) + '"></div>' +
              '<div class="field-group"><label>Held</label><input type="number" min="1" step="1" data-f="total" value="' + r.total + '"></div>' +
              '<div class="field-group"><label>Attended</label><input type="number" min="0" step="1" data-f="attended" value="' + r.attended + '"></div>' +
              '<div class="field-group"><label>Target %</label><input type="number" min="1" max="100" step="1" data-f="target" value="' + r.target + '"></div>' +
              '<div class="field-group"><button type="button" class="btn btn-outline btn-sm" data-remove="' + idx + '"' + (rowsState.length <= 1 ? ' disabled' : '') + '>Remove</button></div>' +
            '</div>'
          );
        }).join('');

        mount.innerHTML =
          '<div class="subject-editor">' +
            rowsHtml +
            '<div class="inline-links-row" style="margin-bottom:16px">' +
              '<button type="button" class="btn btn-outline btn-sm" data-add-row>+ Add Subject</button>' +
            '</div>' +
            '<div class="error-box" data-err hidden role="alert"></div>' +
            '<div class="calc-output" data-out aria-live="polite"></div>' +
          '</div>';

        mount.querySelectorAll('[data-row]').forEach(function (rowEl) {
          var idx = Number(rowEl.getAttribute('data-row'));
          rowEl.querySelectorAll('input').forEach(function (inp) {
            inp.addEventListener('input', function () {
              var key = inp.getAttribute('data-f');
              rowsState[idx][key] = key === 'name' ? inp.value : parseIntStrict(inp.value);
              computeSubjects();
            });
          });
        });

        mount.querySelectorAll('[data-remove]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var idx = Number(btn.getAttribute('data-remove'));
            if (rowsState.length > 1) {
              rowsState.splice(idx, 1);
              renderSubjectUI();
            }
          });
        });

        var addBtn = mount.querySelector('[data-add-row]');
        if (addBtn) {
          addBtn.addEventListener('click', function () {
            rowsState.push({ name: 'Subject ' + (rowsState.length + 1), total: 30, attended: 24, target: 75 });
            renderSubjectUI();
          });
        }

        computeSubjects();
      }

      function computeSubjects() {
        var eEl = mount.querySelector('[data-err]');
        var oEl = mount.querySelector('[data-out]');
        var res = calculateSubjectWise(rowsState);
        if (!res.ok) {
          eEl.textContent = res.error;
          eEl.removeAttribute('hidden');
          return;
        }
        eEl.setAttribute('hidden', '');
        var tableRows = res.rows.map(function (item) {
          var d = item.result;
          var actionText = d.meetsTarget ? ('Can miss ' + d.maxCanMiss) : ('Need ' + d.classesNeeded + ' straight');
          return '<tr><td>' + escapeHtml(item.name) + '</td><td>' + d.attended + '/' + d.total + '</td><td>' + d.currentPct.toFixed(2) + '%</td><td>' + d.target + '%</td><td>' + actionText + '</td></tr>';
        }).join('');

        oEl.innerHTML =
          '<div class="result-headline">' +
            '<div><span class="metric-label">Overall Combined Attendance</span><div class="big-metric">' + res.overallPct.toFixed(2) + '%</div></div>' +
            '<span class="status-badge ' + (res.atRiskCount === 0 ? 'status-safe' : 'status-danger') + '">' + (res.atRiskCount === 0 ? 'All Subjects On Track' : res.atRiskCount + ' Subject(s) Below Target') + '</span>' +
          '</div>' +
          '<div class="table-scroll"><table class="data-table"><thead><tr><th>Subject</th><th>Ratio</th><th>Current %</th><th>Target</th><th>Action</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>';
      }

      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          rowsState = defaultRows.map(function (r) { return Object.assign({}, r); });
          renderSubjectUI();
        });
      }
      renderSubjectUI();
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      initMainCalculator();
      initSpecializedTool();
    });
  }

  return {
    calculateCoreAttendance: calculateCoreAttendance,
    calculateShortage: calculateShortage,
    calculateFutureAttendance: calculateFutureAttendance,
    calculateSubjectWise: calculateSubjectWise,
    calculateConverter: calculateConverter
  };
});
