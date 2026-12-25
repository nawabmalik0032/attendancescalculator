/* Attendance Calculator — Core Pure JS Math Engine */
(function (root) {
  'use strict';

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function ratioLabel(target) {
    if (Math.abs(target - 75) < 0.01) return '3 : 1';
    if (Math.abs(target - 80) < 0.01) return '4 : 1';
    if (Math.abs(target - 66.67) < 0.5 || Math.abs(target - 67) < 0.1) return '2 : 1';
    if (Math.abs(target - 85) < 0.01) return '17 : 3';
    if (Math.abs(target - 90) < 0.01) return '9 : 1';
    if (Math.abs(target - 50) < 0.01) return '1 : 1';
    function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
    var num = Math.round(target);
    var den = Math.max(1, 100 - num);
    var d = gcd(num, den);
    return (num / d) + ' : ' + (den / d);
  }

  function calculateAttendance(opts) {
    var total = Math.floor(Number(opts.total));
    var attended = Math.floor(Number(opts.attended));
    var dutyLeave = Math.max(0, Math.floor(Number(opts.dutyLeave) || 0));
    var target = Number(opts.target);
    var remaining = Number(opts.remaining) > 0 ? Math.floor(Number(opts.remaining)) : null;
    var perWeek = Number(opts.perWeek) > 0 ? Math.floor(Number(opts.perWeek)) : null;

    if (!Number.isFinite(total) || total <= 0) {
      return { valid: false, error: 'Total classes held must be a positive whole number greater than 0.' };
    }
    if (!Number.isFinite(attended) || attended < 0) {
      return { valid: false, error: 'Classes attended must be 0 or a positive whole number.' };
    }
    if (attended > total) {
      return { valid: false, error: 'Classes attended cannot exceed total classes held.' };
    }
    if (!Number.isFinite(target) || target < 1 || target >= 100) {
      return { valid: false, error: 'Required percentage must be between 1% and 99.9%.' };
    }

    var safeDl = Math.min(dutyLeave, total - attended);
    var effectiveAttended = attended + safeDl;
    var missed = total - effectiveAttended;
    var currentPct = round2((attended / total) * 100);
    var effectivePct = round2((effectiveAttended / total) * 100);
    var t = target / 100;

    var safeToSkip = 0;
    var classesNeeded = 0;
    if (effectivePct >= target) {
      safeToSkip = Math.max(0, Math.floor(effectiveAttended / t - total + 1e-9));
    } else {
      classesNeeded = Math.max(1, Math.ceil((t * total - effectiveAttended) / (1 - t) - 1e-9));
    }

    var status = 'eligible';
    var statusLabel = 'Eligible';
    if (effectivePct < target) {
      status = 'shortage';
      statusLabel = 'Below Target';
    } else if (effectivePct < target + 3) {
      status = 'caution';
      statusLabel = 'Thin Buffer';
    }

    var recoveryWeeks = classesNeeded === 0 ? 0 : (perWeek ? Math.ceil(classesNeeded / perWeek) : null);
    var maxPossible = null;
    var feasible = null;
    var neededInRem = null;
    if (remaining !== null) {
      var finalTotal = total + remaining;
      maxPossible = round2(((effectiveAttended + remaining) / finalTotal) * 100);
      var minTotalAtt = Math.ceil(t * finalTotal - 1e-9);
      neededInRem = Math.max(0, minTotalAtt - effectiveAttended);
      feasible = neededInRem <= remaining;
    }

    return {
      valid: true,
      total: total,
      attended: attended,
      dutyLeave: safeDl,
      effectiveAttended: effectiveAttended,
      missed: missed,
      target: target,
      currentPct: currentPct,
      effectivePct: effectivePct,
      safeToSkip: safeToSkip,
      classesNeeded: classesNeeded,
      status: status,
      statusLabel: statusLabel,
      recoveryWeeks: recoveryWeeks,
      maxPossible: maxPossible,
      feasible: feasible,
      neededInRem: neededInRem,
      ratio: ratioLabel(target)
    };
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function escapeCsv(val) {
    return '"' + String(val).replace(/"/g, '""') + '"';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  root.AttendEngine = {
    round2: round2,
    calculateAttendance: calculateAttendance,
    downloadFile: downloadFile,
    escapeCsv: escapeCsv,
    escapeHtml: escapeHtml
  };
})(window);
