(function () {
  var root = document.getElementById('fig2-interactive');
  var svg = document.getElementById('fig2-svg');
  if (!root || !svg) return;

  var SVG_NS = 'http://www.w3.org/2000/svg';

  // Exact 5-question example matching Figure 1 (right) and the normalization playground
  var N = 5;
  var KNOW_C3 = [0, 1, 1, 0, 1];
  var KNOW_C4 = [0, 1, 0, 1, 1];
  var MASK    = [0, 0, 1, 1, 0]; // 1 = knowledge changed (C3 != C4)
  var CONF_C3 = [0.2, 0.6, 0.8, 0.4, 0.8];
  var CONF_C4 = [0.2, 0.7, 0.7, 0.8, 0.8];
  var COND_C3 = [null, null, 0.63, 0.14, null];
  var COND_C4 = [null, null, 0.37, 0.86, null];

  // Geometry
  var CELL_W = 52;
  var CELL_H = 38;
  var ROW_W = N * CELL_W; // 260
  var LEFT_X0 = 68;
  var RIGHT_X0 = 492;
  var MINI_LEFT_X0 = 216;
  var MINI_RIGHT_X0 = 640;
  var MINI_Y = 174;
  var MINI_W = 16;
  var MINI_H = 16;
  var MINI_TOTAL_W = N * MINI_W; // 80

  var TOP_C3_Y = 38;
  var TOP_C4_Y = 102;
  var EQ_BADGE_Y = 89;
  var MID_C3_Y = 216;
  var MID_C4_Y = 264;
  var BOT_C3_Y = 358;
  var BOT_C4_Y = 406;

  // Timeline choreography (ms)
  //   0..1400:       Act 1a: Show Knowledge (C3 & C4)
  //   1400..3800:    Act 1b: Highlight overlapping (unchanged) knowledge columns
  //   3800..4800:    Act 2a: Headline 2 ("Contrast mask: ...") + XOR symbol & left mini mask
  //   4800..8300:    Act 2b: Scan cols 0..4 showing = or != and filling left mini mask
  //   8300..9900:    Act 2c: Superimpose C3 full knowledge + mask -> C3 contrast knowledge
  //   9900..11500:   Act 2d: Superimpose C4 full knowledge + mask -> C4 contrast knowledge
  //   11500..12600:  Act 2e: Reveal Confidence (C3 & C4) on right
  //   12600..14100:  Act 2f: Copy left contrast mask across to right contrast mask
  //   14100..15700:  Act 2g: Superimpose C3 full confidence + right mask -> C3 contrast confidence
  //   15700..17300:  Act 2h: Superimpose C4 full confidence + right mask -> C4 contrast confidence
  //   17300..19300:  Act 3a: Headline 3 + highlight (0.8, 0.7) bias + show bottom shell
  //   19300..20700:  Act 3b: Carry vertical bundle (0.8, 0.7) down to bottom col 2
  //   20700..21500:  Act 3c: Show "normalize" pill
  //   21500..22900:  Act 3d: Pop-out (0.8, 0.7) -> (0.63, 0.37)
  //   22900..24300:  Act 3e: Carry vertical bundle (0.4, 0.8) down to bottom col 3
  //   24300..25100:  Act 3f: Show "normalize" pill
  //   25100..26500:  Act 3g: Pop-out (0.4, 0.8) -> (0.14, 0.86)
  //   26500..27500:  Act 4a: Headline 4 ("Contrast sets require sensitivity to changing knowledge")
  //   27500..31000:  Act 4b: Dashed gray arrows + takeaway box & final hold
  var T_OVERLAP_START  = 1400;
  var T_ACT2_START     = 3800;
  var T_XOR_SCAN_START = 4800;
  var T_XOR_SCAN_END   = 8300;
  var T_KC3_START      = 8400;
  var T_KC3_END        = 9900;
  var T_KC4_START      = 10000;
  var T_KC4_END        = 11500;
  var T_CONF_REVEAL    = 11700;
  var T_MASK_COPY_START = 12600;
  var T_MASK_COPY_END   = 14100;
  var T_CC3_START      = 14200;
  var T_CC3_END        = 15700;
  var T_CC4_START      = 15800;
  var T_CC4_END        = 17300;
  var T_ACT3_START     = 17600;
  var T_BIAS_RING      = 18000;
  var T_B1_CARRY_START = 19400;
  var T_B1_CARRY_END   = 20800;
  var T_B1_NORM_WORD   = 20800;
  var T_B1_POP_START   = 21600;
  var T_B1_POP_END     = 22900;
  var T_B2_CARRY_START = 23000;
  var T_B2_CARRY_END   = 24400;
  var T_B2_NORM_WORD   = 24400;
  var T_B2_POP_START   = 25200;
  var T_B2_POP_END     = 26500;
  var T_ACT4_START     = 26800;
  var T_ALIGN_SHOW     = 27600;
  var TOTAL_MS         = 31200;

  function clamp01(u) {
    return Math.max(0, Math.min(1, u));
  }

  function easeInOutCubic(u) {
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }

  function lerp(a, b, u) {
    return Math.round(a + (b - a) * u);
  }

  function confColors(c) {
    var d = Math.min(1, Math.abs(c - 0.5) / 0.5);
    var r, g, b, sr, sg, sb;
    if (c >= 0.5) {
      r = lerp(244, 118, d);
      g = lerp(251, 226, d);
      b = lerp(246, 156, d);
      sr = lerp(209, 74, d);
      sg = lerp(242, 194, d);
      sb = lerp(219, 118, d);
    } else {
      r = lerp(253, 245, d);
      g = lerp(246, 158, d);
      b = lerp(246, 158, d);
      sr = lerp(247, 224, d);
      sg = lerp(216, 122, d);
      sb = lerp(216, 122, d);
    }
    return {
      fill: 'rgb(' + r + ',' + g + ',' + b + ')',
      stroke: 'rgb(' + sr + ',' + sg + ',' + sb + ')',
      text: c >= 0.5 ? '#14532d' : '#7f1d1d',
    };
  }

  function makeEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, String(attrs[k]));
      }
    }
    return el;
  }

  function buildKnowRow(parent, x0, y, vals, masked) {
    var out = [];
    for (var i = 0; i < N; i++) {
      var x = x0 + i * CELL_W;
      var isKept = !masked || MASK[i] === 1;
      var isCorrect = vals[i] === 1;
      var rect = makeEl('rect', {
        x: x,
        y: y,
        width: CELL_W,
        height: CELL_H,
        rx: 3,
        fill: !isKept ? '#cbd5e1' : (isCorrect ? '#dcfce7' : '#fee2e2'),
        stroke: !isKept ? '#94a3b8' : (isCorrect ? '#86efac' : '#fca5a5'),
        'stroke-width': '1.3',
        class: 'f1-cell-rect',
      });
      var text = makeEl('text', {
        x: x + CELL_W / 2,
        y: y + CELL_H / 2 + 1,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        'font-size': '19',
        fill: isCorrect ? '#2e7d32' : '#c62828',
        class: 'f1-cell-mark',
      });
      text.textContent = isKept ? (isCorrect ? '✓' : '✗') : '';
      parent.appendChild(rect);
      parent.appendChild(text);
      out.push({ rect: rect, text: text });
    }
    return out;
  }

  function buildConfRow(parent, x0, y, vals, masked, decimals) {
    var out = [];
    for (var i = 0; i < N; i++) {
      var x = x0 + i * CELL_W;
      var isKept = !masked || (MASK[i] === 1 && vals[i] !== null);
      var colors = isKept ? confColors(vals[i]) : { fill: '#cbd5e1', stroke: '#94a3b8', text: '#64748b' };
      var g = makeEl('g', {});
      var rect = makeEl('rect', {
        x: x,
        y: y,
        width: CELL_W,
        height: CELL_H,
        rx: 3,
        fill: colors.fill,
        stroke: colors.stroke,
        'stroke-width': '1.3',
      });
      var text = makeEl('text', {
        x: x + CELL_W / 2,
        y: y + CELL_H / 2 + 0.5,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        'font-size': decimals === 2 ? '13.5' : '14',
        fill: colors.text,
        class: 'f1-conf-text',
      });
      text.textContent = isKept ? vals[i].toFixed(decimals) : '';
      g.appendChild(rect);
      g.appendChild(text);
      parent.appendChild(g);
      out.push({ group: g, rect: rect, text: text, cx: x + CELL_W / 2, cy: y + CELL_H / 2 });
    }
    return out;
  }

  function buildMiniMask(parent, x0, y) {
    var out = [];
    for (var i = 0; i < N; i++) {
      var r = makeEl('rect', {
        x: x0 + i * MINI_W,
        y: y,
        width: MINI_W,
        height: MINI_H,
        rx: 2,
        fill: '#f8fafc',
        stroke: '#94a3b8',
        'stroke-width': '1.1',
        class: 'f1-cell-rect',
      });
      parent.appendChild(r);
      out.push(r);
    }
    return out;
  }

  // Build per-column = / != badges between C3 and C4 in Knowledge
  var eqBadgesGroup = document.getElementById('f2-eq-badges');
  var eqBadges = [];
  for (var i = 0; i < N; i++) {
    var cx = LEFT_X0 + i * CELL_W + CELL_W / 2;
    var differs = MASK[i] === 1;
    var g = makeEl('g', { class: 'f1-fast-fade', opacity: '0' });
    var pill = makeEl('rect', {
      x: cx - 13,
      y: EQ_BADGE_Y - 10,
      width: 26,
      height: 20,
      rx: 10,
      fill: differs ? '#eff6ff' : '#f1f5f9',
      stroke: differs ? '#1e88e5' : '#94a3b8',
      'stroke-width': '1.3',
    });
    var sym = makeEl('text', {
      x: cx,
      y: EQ_BADGE_Y + 0.5,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      'font-size': '15.5',
      'font-weight': '700',
      fill: differs ? '#1e88e5' : '#64748b',
    });
    sym.textContent = differs ? '≠' : '=';
    g.appendChild(pill);
    g.appendChild(sym);
    eqBadgesGroup.appendChild(g);
    eqBadges.push({ group: g, pill: pill });
  }

  // Populate permanent cell groups
  var topKnowC3 = buildKnowRow(document.getElementById('f2-top-know-c3'), LEFT_X0, TOP_C3_Y, KNOW_C3, false);
  var topKnowC4 = buildKnowRow(document.getElementById('f2-top-know-c4'), LEFT_X0, TOP_C4_Y, KNOW_C4, false);
  buildConfRow(document.getElementById('f2-top-conf-c3'), RIGHT_X0, TOP_C3_Y, CONF_C3, false, 1);
  buildConfRow(document.getElementById('f2-top-conf-c4'), RIGHT_X0, TOP_C4_Y, CONF_C4, false, 1);

  var midKnowC3Group = document.getElementById('f2-mid-know-c3');
  var midKnowC4Group = document.getElementById('f2-mid-know-c4');
  var midConfC3Group = document.getElementById('f2-mid-conf-c3');
  var midConfC4Group = document.getElementById('f2-mid-conf-c4');
  buildKnowRow(midKnowC3Group, LEFT_X0, MID_C3_Y, KNOW_C3, true);
  buildKnowRow(midKnowC4Group, LEFT_X0, MID_C4_Y, KNOW_C4, true);
  buildConfRow(midConfC3Group, RIGHT_X0, MID_C3_Y, CONF_C3, true, 1);
  buildConfRow(midConfC4Group, RIGHT_X0, MID_C4_Y, CONF_C4, true, 1);

  var botConfC3 = buildConfRow(document.getElementById('f2-bot-conf-c3'), RIGHT_X0, BOT_C3_Y, COND_C3, true, 2);
  var botConfC4 = buildConfRow(document.getElementById('f2-bot-conf-c4'), RIGHT_X0, BOT_C4_Y, COND_C4, true, 2);

  var miniMaskLeft = buildMiniMask(document.getElementById('f2-mini-mask-left'), MINI_LEFT_X0, MINI_Y);
  var miniMaskRight = buildMiniMask(document.getElementById('f2-mini-mask-right'), MINI_RIGHT_X0, MINI_Y);

  // Build reusable flying row overlay (local coords x=0..260, y=0..38)
  var flyRowEl = document.getElementById('f2-fly-row');
  var flyRowCells = [];
  for (var fi = 0; fi < N; fi++) {
    var fr = makeEl('rect', {
      x: fi * CELL_W,
      y: 0,
      width: CELL_W,
      height: CELL_H,
      rx: 3,
      'stroke-width': '1.5',
    });
    var ft = makeEl('text', {
      x: fi * CELL_W + CELL_W / 2,
      y: CELL_H / 2 + 0.5,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      'font-weight': '700',
    });
    flyRowEl.appendChild(fr);
    flyRowEl.appendChild(ft);
    flyRowCells.push({ rect: fr, text: ft });
  }

  // Build reusable flying contrast mask overlay (local coords x=0..260, y=0..38)
  // Masked-out cols (0,1,4) are solid gray blocks; kept cols (2,3) are transparent blue-outlined windows!
  var flyMaskEl = document.getElementById('f2-fly-mask');
  for (var mi = 0; mi < N; mi++) {
    var keptM = MASK[mi] === 1;
    flyMaskEl.appendChild(makeEl('rect', {
      x: mi * CELL_W,
      y: 0,
      width: CELL_W,
      height: CELL_H,
      rx: 3,
      fill: keptM ? 'rgba(255,255,255,0)' : '#cbd5e1',
      stroke: keptM ? '#1e88e5' : '#64748b',
      'stroke-width': keptM ? '2.2' : '1.5',
    }));
  }

  // Build flying mini mask clone (for copying left contrast mask -> right contrast mask)
  var flyMiniMaskEl = document.getElementById('f2-fly-mini-mask');
  for (var cm = 0; cm < N; cm++) {
    var keptCM = MASK[cm] === 1;
    flyMiniMaskEl.appendChild(makeEl('rect', {
      x: cm * MINI_W,
      y: 0,
      width: MINI_W,
      height: MINI_H,
      rx: 2,
      fill: keptCM ? '#ffffff' : '#94a3b8',
      stroke: keptCM ? '#1e88e5' : '#64748b',
      'stroke-width': '1.3',
    }));
  }

  // Build reusable flying vertical bundle of 2 confidence values (local coords: top y=0..38, bot y=48..86)
  var flyBundleEl = document.getElementById('f2-fly-bundle');
  flyBundleEl.appendChild(makeEl('rect', {
    x: -3,
    y: -3,
    width: CELL_W + 6,
    height: 92,
    rx: 6,
    fill: 'rgba(255,255,255,0.85)',
    stroke: '#1e88e5',
    'stroke-width': '2.2',
  }));
  var bundleTopRect = makeEl('rect', { x: 0, y: 0, width: CELL_W, height: CELL_H, rx: 3, 'stroke-width': '1.3' });
  var bundleTopText = makeEl('text', {
    x: CELL_W / 2, y: CELL_H / 2 + 0.5,
    'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': '14', class: 'f1-conf-text',
  });
  var bundleBotRect = makeEl('rect', { x: 0, y: 48, width: CELL_W, height: CELL_H, rx: 3, 'stroke-width': '1.3' });
  var bundleBotText = makeEl('text', {
    x: CELL_W / 2, y: 48 + CELL_H / 2 + 0.5,
    'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': '14', class: 'f1-conf-text',
  });
  flyBundleEl.appendChild(bundleTopRect);
  flyBundleEl.appendChild(bundleTopText);
  flyBundleEl.appendChild(bundleBotRect);
  flyBundleEl.appendChild(bundleBotText);

  var scanColLeft = document.getElementById('f2-scan-col-left');
  var topConfGroupEl = document.getElementById('f2-top-conf-group');
  var overlapTagEl = document.getElementById('f2-overlap-tag');
  var xorGroupEl = document.getElementById('f2-xor-group');
  var maskArrowLeftEl = document.getElementById('f2-mask-arrow-left');
  var maskArrowRightEl = document.getElementById('f2-mask-arrow-right');
  var midKnowSectionEl = document.getElementById('f2-mid-know-section');
  var midConfSectionEl = document.getElementById('f2-mid-conf-section');
  var biasRingEl = document.getElementById('f2-bias-ring');
  var condArrowEl = document.getElementById('f2-cond-arrow');
  var normBadgeEl = document.getElementById('f2-norm-badge');
  var normLineEl = document.getElementById('f2-norm-line');
  var bundleFrameEl = document.getElementById('f2-bundle-frame');
  var botSectionEl = document.getElementById('f2-bot-section');
  var alignSectionEl = document.getElementById('f2-align-section');

  var headlines = [
    document.getElementById('fig2-headline-1'),
    document.getElementById('fig2-headline-2'),
    document.getElementById('fig2-headline-3'),
    document.getElementById('fig2-headline-4'),
  ];

  var playBtn = document.getElementById('fig2-play');
  var replayBtn = document.getElementById('fig2-replay');
  var scrubber = document.getElementById('fig2-scrubber');
  var statusEl = document.getElementById('fig2-status');

  var elapsedMs = 0;
  var playing = false;
  var rafId = null;
  var lastFrameTime = null;
  var hasAutoPlayed = false;
  var activeHeadlineIdx = 0;

  function triggerHeadlinePop(el) {
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function setTopOverlapHighlight(active) {
    for (var i = 0; i < N; i++) {
      var isSame = MASK[i] === 0;
      var knowStrokeC3 = isSame && active ? '#64748b' : (KNOW_C3[i] ? '#86efac' : '#fca5a5');
      var knowStrokeC4 = isSame && active ? '#64748b' : (KNOW_C4[i] ? '#86efac' : '#fca5a5');
      var sw = isSame && active ? '2.2' : '1.3';
      topKnowC3[i].rect.setAttribute('stroke', knowStrokeC3);
      topKnowC3[i].rect.setAttribute('stroke-width', sw);
      topKnowC4[i].rect.setAttribute('stroke', knowStrokeC4);
      topKnowC4[i].rect.setAttribute('stroke-width', sw);
    }
  }

  function updateMiniMasks(revealedCount) {
    for (var i = 0; i < N; i++) {
      var fill = '#f8fafc';
      var stroke = '#cbd5e1';
      if (i < revealedCount) {
        if (MASK[i] === 1) {
          fill = '#ffffff';
          stroke = '#1e88e5';
        } else {
          fill = '#94a3b8';
          stroke = '#64748b';
        }
      }
      miniMaskLeft[i].setAttribute('fill', fill);
      miniMaskLeft[i].setAttribute('stroke', stroke);
      miniMaskRight[i].setAttribute('fill', fill);
      miniMaskRight[i].setAttribute('stroke', stroke);
    }
  }

  function populateFlyRow(kind, vals) {
    for (var i = 0; i < N; i++) {
      var c = flyRowCells[i];
      if (kind === 'know') {
        var ok = vals[i] === 1;
        c.rect.setAttribute('fill', ok ? '#dcfce7' : '#fee2e2');
        c.rect.setAttribute('stroke', ok ? '#86efac' : '#fca5a5');
        c.text.setAttribute('font-size', '19');
        c.text.setAttribute('fill', ok ? '#2e7d32' : '#c62828');
        c.text.textContent = ok ? '✓' : '✗';
      } else {
        var col = confColors(vals[i]);
        c.rect.setAttribute('fill', col.fill);
        c.rect.setAttribute('stroke', col.stroke);
        c.text.setAttribute('font-size', '14');
        c.text.setAttribute('fill', col.text);
        c.text.textContent = vals[i].toFixed(1);
      }
    }
  }

  function showSuperimpose(kind, vals, startX, startY, endX, endY, maskStartX, u) {
    populateFlyRow(kind, vals);
    var e = easeInOutCubic(clamp01(u));
    var rx = startX + (endX - startX) * e;
    var ry = startY + (endY - startY) * e;
    flyRowEl.setAttribute('transform', 'translate(' + rx.toFixed(1) + ', ' + ry.toFixed(1) + ')');
    flyRowEl.setAttribute('opacity', '1');

    var sx0 = MINI_TOTAL_W / ROW_W;
    var sy0 = MINI_H / CELL_H;
    var mx = maskStartX + (endX - maskStartX) * e;
    var my = MINI_Y + (endY - MINI_Y) * e;
    var sx = sx0 + (1 - sx0) * e;
    var sy = sy0 + (1 - sy0) * e;
    flyMaskEl.setAttribute('transform', 'translate(' + mx.toFixed(1) + ', ' + my.toFixed(1) + ') scale(' + sx.toFixed(3) + ', ' + sy.toFixed(3) + ')');
    flyMaskEl.setAttribute('opacity', '0.96');
  }

  function setBotCellState(cellObj, mode, val, decimals, popScale) {
    if (mode === 'placeholder') {
      cellObj.rect.setAttribute('fill', '#f1f5f9');
      cellObj.rect.setAttribute('stroke', '#cbd5e1');
      cellObj.text.textContent = '';
      cellObj.group.removeAttribute('transform');
      return;
    }
    var col = confColors(val);
    cellObj.rect.setAttribute('fill', col.fill);
    cellObj.rect.setAttribute('stroke', col.stroke);
    cellObj.text.setAttribute('fill', col.text);
    cellObj.text.setAttribute('font-size', decimals === 2 ? '13.5' : '14');
    cellObj.text.textContent = val.toFixed(decimals);
    if (popScale && Math.abs(popScale - 1) > 0.002) {
      cellObj.group.setAttribute(
        'transform',
        'translate(' + cellObj.cx.toFixed(1) + ', ' + cellObj.cy.toFixed(1) + ') scale(' + popScale.toFixed(3) + ') translate(' + (-cellObj.cx).toFixed(1) + ', ' + (-cellObj.cy).toFixed(1) + ')'
      );
    } else {
      cellObj.group.removeAttribute('transform');
    }
  }

  function setFlyBundle(visible, colIdx, vTop, vBot, carryU) {
    if (!visible) {
      flyBundleEl.setAttribute('opacity', '0');
      return;
    }
    var x = RIGHT_X0 + colIdx * CELL_W;
    var e = easeInOutCubic(clamp01(carryU));
    var y = MID_C3_Y + (BOT_C3_Y - MID_C3_Y) * e;
    var cTop = confColors(vTop);
    var cBot = confColors(vBot);
    bundleTopRect.setAttribute('fill', cTop.fill);
    bundleTopRect.setAttribute('stroke', cTop.stroke);
    bundleTopText.setAttribute('fill', cTop.text);
    bundleTopText.textContent = vTop.toFixed(1);
    bundleBotRect.setAttribute('fill', cBot.fill);
    bundleBotRect.setAttribute('stroke', cBot.stroke);
    bundleBotText.setAttribute('fill', cBot.text);
    bundleBotText.textContent = vBot.toFixed(1);
    flyBundleEl.setAttribute('transform', 'translate(' + x.toFixed(1) + ', ' + y.toFixed(1) + ')');
    flyBundleEl.setAttribute('opacity', '1');
  }

  function formatSec(ms) {
    var s = Math.floor(ms / 1000);
    return '0:' + (s < 10 ? '0' : '') + s;
  }

  function renderAtMs(ms, forcePop) {
    elapsedMs = Math.max(0, Math.min(TOTAL_MS, ms));

    var nextHeadlineIdx = 1;
    if (elapsedMs >= T_ACT4_START) nextHeadlineIdx = 4;
    else if (elapsedMs >= T_ACT3_START) nextHeadlineIdx = 3;
    else if (elapsedMs >= T_ACT2_START) nextHeadlineIdx = 2;

    for (var h = 0; h < headlines.length; h++) {
      var el = headlines[h];
      if (!el) continue;
      var isActive = (h + 1) === nextHeadlineIdx;
      el.classList.toggle('active', isActive);
      if (!isActive) el.classList.remove('pop');
    }
    if (forcePop || nextHeadlineIdx !== activeHeadlineIdx) {
      activeHeadlineIdx = nextHeadlineIdx;
      triggerHeadlinePop(headlines[nextHeadlineIdx - 1]);
    }

    // Act 1: overlap emphasis on Knowledge
    var showOverlap = elapsedMs >= T_OVERLAP_START && elapsedMs < T_ACT2_START;
    setTopOverlapHighlight(showOverlap);
    if (overlapTagEl) overlapTagEl.setAttribute('opacity', showOverlap ? '1' : '0');

    // Act 2: XOR + contrast mask scan on Knowledge only
    var showXor = elapsedMs >= T_ACT2_START;
    if (xorGroupEl) xorGroupEl.setAttribute('opacity', showXor ? '1' : '0');

    var scanIdx = -1;
    var revealedMasks = 0;
    if (elapsedMs >= T_XOR_SCAN_END) {
      revealedMasks = N;
    } else if (elapsedMs >= T_XOR_SCAN_START) {
      var uScan = (elapsedMs - T_XOR_SCAN_START) / (T_XOR_SCAN_END - T_XOR_SCAN_START);
      scanIdx = Math.min(N - 1, Math.floor(uScan * N));
      revealedMasks = scanIdx + 1;
    }
    updateMiniMasks(revealedMasks);

    // Show = / != badges during scan & knowledge contrast set build
    var keepEqVisible = elapsedMs >= T_XOR_SCAN_START && elapsedMs < T_CONF_REVEAL;
    for (var b = 0; b < N; b++) {
      var vis = keepEqVisible && b < revealedMasks;
      eqBadges[b].group.setAttribute('opacity', vis ? '1' : '0');
      eqBadges[b].pill.setAttribute('stroke-width', (b === scanIdx) ? '2.2' : '1.3');
    }

    if (scanColLeft) {
      if (scanIdx >= 0) {
        var keptNow = MASK[scanIdx] === 1;
        scanColLeft.setAttribute('x', String(LEFT_X0 + scanIdx * CELL_W - 2));
        scanColLeft.setAttribute('stroke', keptNow ? '#1e88e5' : '#94a3b8');
        scanColLeft.setAttribute('opacity', '1');
      } else {
        scanColLeft.setAttribute('opacity', '0');
      }
    }

    // Middle-left Knowledge shell + row reveals via superimposition
    var showMidKnowShell = elapsedMs >= T_KC3_START;
    if (maskArrowLeftEl) maskArrowLeftEl.setAttribute('opacity', showMidKnowShell ? '1' : '0');
    if (midKnowSectionEl) midKnowSectionEl.setAttribute('opacity', showMidKnowShell ? '1' : '0');
    if (midKnowC3Group) midKnowC3Group.setAttribute('opacity', elapsedMs >= T_KC3_END ? '1' : '0');
    if (midKnowC4Group) midKnowC4Group.setAttribute('opacity', elapsedMs >= T_KC4_END ? '1' : '0');

    // Confidence top reveal + mini mask copy across + middle-right Confidence superimposition
    var showTopConf = elapsedMs >= T_CONF_REVEAL;
    if (topConfGroupEl) topConfGroupEl.setAttribute('opacity', showTopConf ? '1' : '0');

    var isCopyingMask = elapsedMs >= T_MASK_COPY_START && elapsedMs < T_MASK_COPY_END;
    if (isCopyingMask) {
      var mcU = (elapsedMs - T_MASK_COPY_START) / (T_MASK_COPY_END - T_MASK_COPY_START);
      var mcE = easeInOutCubic(clamp01(mcU));
      var cmX = MINI_LEFT_X0 + (MINI_RIGHT_X0 - MINI_LEFT_X0) * mcE;
      var cmY = MINI_Y - 26 * Math.sin(mcE * Math.PI);
      flyMiniMaskEl.setAttribute('transform', 'translate(' + cmX.toFixed(1) + ', ' + cmY.toFixed(1) + ')');
      flyMiniMaskEl.setAttribute('opacity', '1');
    } else {
      flyMiniMaskEl.setAttribute('opacity', '0');
    }

    var maskCopied = elapsedMs >= T_MASK_COPY_END;
    if (maskArrowRightEl) maskArrowRightEl.setAttribute('opacity', maskCopied ? '1' : '0');

    var showMidConfShell = elapsedMs >= T_CC3_START;
    if (midConfSectionEl) midConfSectionEl.setAttribute('opacity', showMidConfShell ? '1' : '0');
    if (midConfC3Group) midConfC3Group.setAttribute('opacity', elapsedMs >= T_CC3_END ? '1' : '0');
    if (midConfC4Group) midConfC4Group.setAttribute('opacity', elapsedMs >= T_CC4_END ? '1' : '0');

    // Active flying superimposition animation (at most one active at any time)
    if (elapsedMs >= T_KC3_START && elapsedMs < T_KC3_END) {
      showSuperimpose('know', KNOW_C3, LEFT_X0, TOP_C3_Y, LEFT_X0, MID_C3_Y, MINI_LEFT_X0, (elapsedMs - T_KC3_START) / (T_KC3_END - T_KC3_START));
    } else if (elapsedMs >= T_KC4_START && elapsedMs < T_KC4_END) {
      showSuperimpose('know', KNOW_C4, LEFT_X0, TOP_C4_Y, LEFT_X0, MID_C4_Y, MINI_LEFT_X0, (elapsedMs - T_KC4_START) / (T_KC4_END - T_KC4_START));
    } else if (elapsedMs >= T_CC3_START && elapsedMs < T_CC3_END) {
      showSuperimpose('conf', CONF_C3, RIGHT_X0, TOP_C3_Y, RIGHT_X0, MID_C3_Y, MINI_RIGHT_X0, (elapsedMs - T_CC3_START) / (T_CC3_END - T_CC3_START));
    } else if (elapsedMs >= T_CC4_START && elapsedMs < T_CC4_END) {
      showSuperimpose('conf', CONF_C4, RIGHT_X0, TOP_C4_Y, RIGHT_X0, MID_C4_Y, MINI_RIGHT_X0, (elapsedMs - T_CC4_START) / (T_CC4_END - T_CC4_START));
    } else {
      flyRowEl.setAttribute('opacity', '0');
      flyMaskEl.setAttribute('opacity', '0');
    }

    // Act 3: Selection-bias callout -> vertical bundle carry -> "normalize" -> pop-out
    var showBiasRing = elapsedMs >= T_BIAS_RING && elapsedMs < T_B1_CARRY_START;
    if (biasRingEl) biasRingEl.setAttribute('opacity', showBiasRing ? '1' : '0');

    var showBotShell = elapsedMs >= T_ACT3_START;
    if (condArrowEl) condArrowEl.setAttribute('opacity', showBotShell ? '1' : '0');
    if (botSectionEl) botSectionEl.setAttribute('opacity', showBotShell ? '1' : '0');

    var inB1Norm = elapsedMs >= T_B1_NORM_WORD && elapsedMs < T_B1_POP_END;
    var inB2Norm = elapsedMs >= T_B2_NORM_WORD && elapsedMs < T_B2_POP_END;
    if (normBadgeEl) normBadgeEl.setAttribute('opacity', (inB1Norm || inB2Norm) ? '1' : '0');
    if (normLineEl) {
      if (inB1Norm) {
        normLineEl.setAttribute('x1', '652');
        normLineEl.setAttribute('y1', '343');
        normLineEl.setAttribute('x2', '640');
        normLineEl.setAttribute('y2', '355');
      } else if (inB2Norm) {
        normLineEl.setAttribute('x1', '674');
        normLineEl.setAttribute('y1', '343');
        normLineEl.setAttribute('x2', '674');
        normLineEl.setAttribute('y2', '355');
      }
    }

    // Persistent blue box around active bottom bundle until slightly after pop-out finishes
    if (bundleFrameEl) {
      if (elapsedMs >= T_B1_CARRY_END && elapsedMs < T_B1_POP_END) {
        bundleFrameEl.setAttribute('x', String(RIGHT_X0 + 2 * CELL_W - 3));
        bundleFrameEl.setAttribute('y', String(BOT_C3_Y - 3));
        bundleFrameEl.setAttribute('opacity', '1');
      } else if (elapsedMs >= T_B2_CARRY_END && elapsedMs < T_B2_POP_END) {
        bundleFrameEl.setAttribute('x', String(RIGHT_X0 + 3 * CELL_W - 3));
        bundleFrameEl.setAttribute('y', String(BOT_C3_Y - 3));
        bundleFrameEl.setAttribute('opacity', '1');
      } else {
        bundleFrameEl.setAttribute('opacity', '0');
      }
    }

    // Bundle 1 (col 2: 0.8, 0.7 -> 0.63, 0.37) & Bundle 2 (col 3: 0.4, 0.8 -> 0.14, 0.86)
    if (elapsedMs >= T_B1_CARRY_START && elapsedMs < T_B1_CARRY_END) {
      setFlyBundle(true, 2, CONF_C3[2], CONF_C4[2], (elapsedMs - T_B1_CARRY_START) / (T_B1_CARRY_END - T_B1_CARRY_START));
    } else if (elapsedMs >= T_B2_CARRY_START && elapsedMs < T_B2_CARRY_END) {
      setFlyBundle(true, 3, CONF_C3[3], CONF_C4[3], (elapsedMs - T_B2_CARRY_START) / (T_B2_CARRY_END - T_B2_CARRY_START));
    } else {
      setFlyBundle(false, 2, 0, 0, 0);
    }

    // Bottom Col 2 cells
    if (elapsedMs < T_B1_CARRY_END) {
      setBotCellState(botConfC3[2], 'placeholder', 0, 1, 1);
      setBotCellState(botConfC4[2], 'placeholder', 0, 1, 1);
    } else if (elapsedMs < T_B1_POP_START) {
      setBotCellState(botConfC3[2], 'value', CONF_C3[2], 1, 1);
      setBotCellState(botConfC4[2], 'value', CONF_C4[2], 1, 1);
    } else {
      var p1u = clamp01((elapsedMs - T_B1_POP_START) / 650);
      var p1s = 1 + 0.24 * Math.sin(p1u * Math.PI) * (1 - p1u * 0.3);
      setBotCellState(botConfC3[2], 'value', COND_C3[2], 2, p1s);
      setBotCellState(botConfC4[2], 'value', COND_C4[2], 2, p1s);
    }

    // Bottom Col 3 cells
    if (elapsedMs < T_B2_CARRY_END) {
      setBotCellState(botConfC3[3], 'placeholder', 0, 1, 1);
      setBotCellState(botConfC4[3], 'placeholder', 0, 1, 1);
    } else if (elapsedMs < T_B2_POP_START) {
      setBotCellState(botConfC3[3], 'value', CONF_C3[3], 1, 1);
      setBotCellState(botConfC4[3], 'value', CONF_C4[3], 1, 1);
    } else {
      var p2u = clamp01((elapsedMs - T_B2_POP_START) / 650);
      var p2s = 1 + 0.24 * Math.sin(p2u * Math.PI) * (1 - p2u * 0.3);
      setBotCellState(botConfC3[3], 'value', COND_C3[3], 2, p2s);
      setBotCellState(botConfC4[3], 'value', COND_C4[3], 2, p2s);
    }

    // Act 4: dashed gray arrows + takeaway box
    var showAlign = elapsedMs >= T_ALIGN_SHOW;
    if (alignSectionEl) {
      alignSectionEl.setAttribute('opacity', showAlign ? '1' : '0');
    }

    if (scrubber) {
      scrubber.value = String(Math.round((elapsedMs / TOTAL_MS) * 1000));
    }
    if (statusEl) {
      statusEl.textContent = formatSec(elapsedMs);
    }
  }

  function updatePlayButton() {
    if (!playBtn) return;
    playBtn.textContent = playing ? 'Pause' : (elapsedMs >= TOTAL_MS ? 'Replay' : 'Play');
  }

  function stopAnim() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastFrameTime = null;
    playing = false;
    updatePlayButton();
  }

  function tick(timestamp) {
    if (!playing) return;
    if (lastFrameTime === null) lastFrameTime = timestamp;
    var dt = timestamp - lastFrameTime;
    lastFrameTime = timestamp;
    var next = elapsedMs + dt;
    if (next >= TOTAL_MS) {
      renderAtMs(TOTAL_MS);
      stopAnim();
      return;
    }
    renderAtMs(next);
    rafId = window.requestAnimationFrame(tick);
  }

  function startPlay(startMs) {
    if (typeof startMs === 'number') {
      renderAtMs(startMs, true);
    } else if (elapsedMs >= TOTAL_MS) {
      renderAtMs(0, true);
    }
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    playing = true;
    lastFrameTime = null;
    updatePlayButton();
    rafId = window.requestAnimationFrame(tick);
  }

  if (playBtn) {
    playBtn.addEventListener('click', function () {
      if (playing) {
        stopAnim();
      } else {
        startPlay(elapsedMs >= TOTAL_MS ? 0 : undefined);
      }
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      startPlay(0);
    });
  }

  if (scrubber) {
    scrubber.addEventListener('input', function () {
      stopAnim();
      renderAtMs((parseFloat(scrubber.value) / 1000) * TOTAL_MS);
    });
  }

  // Tab toggle between Interactive Prototype and Static Full Paper Figure
  var fig2Tabs = document.querySelectorAll('.fig2-view-tab');
  var fig2InteractivePane = document.getElementById('fig2-interactive-pane');
  var fig2StaticPane = document.getElementById('fig2-static-pane');
  fig2Tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var mode = tab.getAttribute('data-fig2-view');
      fig2Tabs.forEach(function (t) {
        var isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      if (fig2InteractivePane) fig2InteractivePane.hidden = mode !== 'interactive';
      if (fig2StaticPane) fig2StaticPane.hidden = mode !== 'static';
      if (mode === 'static') {
        stopAnim();
      }
    });
  });

  // Initial render + auto-play when scrolled into view
  renderAtMs(0, true);
  var prefersReduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    renderAtMs(TOTAL_MS);
    updatePlayButton();
  } else if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !hasAutoPlayed) {
          hasAutoPlayed = true;
          startPlay(0);
          observer.disconnect();
        }
      });
    }, { threshold: 0.35 });
    observer.observe(root);
  } else {
    hasAutoPlayed = true;
    startPlay(0);
  }
})();
