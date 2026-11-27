(function () {
  var root = document.getElementById('fig1-interactive');
  var svg = document.getElementById('fig1-svg');
  var cellsGroup = document.getElementById('f1-cells');
  var conf1CellsGroup = document.getElementById('f1-conf-cells');
  var conf2CellsGroup = document.getElementById('f1-conf2-cells');
  var weightGridGroup = document.getElementById('f1-weight-grid');
  if (!root || !svg || !cellsGroup || !conf1CellsGroup || !conf2CellsGroup || !weightGridGroup) return;

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var N_CELLS = 20;
  var LINE_X_START = 94;
  var TIP_X_MIN = 132;
  var TIP_X_MAX = 726;
  var LINE_Y = 78;
  var BOX_TOP_Y = 168;
  var BOX_CENTER_X = 410;
  var MAG_BASE_X = 310; // x-coordinate of 30% checkpoint
  var HIGHLIGHT_WINDOW = 0.085;
  var HIGHLIGHT_KNOWLEDGE_FLIPS = false; // set true to emphasize recently flipped knowledge cells

  // Timeline choreography in milliseconds:
  //   0..3800:      Part 1: Headline 1 + black expanding timeline 0% -> 100% + Knowledge (4x faster)
  //   3800..5400:   Hold at 100%
  //   5400..6400:   Keep timeline track & label; fade out Knowledge card, connector, and 100% dot/fill
  //   6400..10000:  Headline 2 + 30% pink timeline dot (~3.6s pause to read)
  //   10000..13400: Part 2: Knowledge snapshot appears (3.4s before magnifier)
  //   13400..15200: Magnifying glass pops onto 30% dot showing model weights
  //   15200..17000: Confidence section appears below Knowledge
  //   17000..20000: Purple "aligned" arrow appears between Knowledge and Confidence
  //   20000..22000: Part 3: Switch to Headline 3; hide Confidence array, aligned arrow, magnifier & "30%" label
  //   22000..24200: Show big centered "Hypothesis 1: No" / "Hypothesis 2: Yes" above timeline
  //   24200..26000: Drop ": No" / ": Yes" and glide H1/H2 beside each "Confidence —" as 2 empty gray Confidence arrays appear
  //   26400..28000: Color split timeline + "Train on earlier checkpoints" / "Evaluate on future checkpoints"
  //   28000..29000: Pull up magnifying glass at 30%
  //   29000..30600: Magnifying glass populates both Confidence arrays
  //   30600..32100: Expand Hypothesis 1 part 1 (up to semicolon)
  //   32100..34100: Expand Hypothesis 1 part 2 (rest of line)
  //   34100..35600: Expand Hypothesis 2 part 1 (up to semicolon)
  //   35600..37600: Expand Hypothesis 2 part 2 (rest of line)
  //   37600..39400: Show both purple "aligned" arrows
  //   39400..49800: Slow 10.4s sweep 30% -> 100%: sliding magnifier updates weights, H1 freezes (misaligned), H2 adapts (aligned)
  //   49800..51600: Final hold at 100%
  var T_PART1_START = 0;
  var T_PART1_END = 3800;
  var T_CLEAR_START = 5400;
  var T_PART2_TEXT = 6400;
  var T_PART2_BOARD = 10000;
  var T_PART2_MAG = 13400;
  var T_PART2_CONF = 15200;
  var T_PART2_ALIGN = 17000;
  var T_PART3_TEXT = 20000;
  var T_PART3_HYP_INTRO = 22000;
  var T_PART3_MOVE_START = 24200;
  var T_PART3_MOVE_END = 26000;
  var T_PART3_SPLIT = 26400;
  var T_PART3_MAG = 28000;
  var T_PART3_POPULATE = 29000;
  var T_PART3_EXPAND_H1_A = 30600;
  var T_PART3_EXPAND_H1_B = 32100;
  var T_PART3_EXPAND_H2_A = 34100;
  var T_PART3_EXPAND_H2_B = 35600;
  var T_PART3_ALIGNED = 37600;
  var T_HYP_MOVE_START = 39400;
  var T_HYP_MOVE_END = 49800;
  var TOTAL_MS = 51600;

  var INITIAL_KNOWN = [2, 7, 12, 17];

  var EVENTS = [
    { t: 0.06, idx: 4,  val: 1 },
    { t: 0.12, idx: 9,  val: 1 },
    { t: 0.18, idx: 0,  val: 1 },
    { t: 0.24, idx: 15, val: 1 },
    { t: 0.33, idx: 7,  val: 0 }, // forgotten
    { t: 0.38, idx: 11, val: 1 },
    { t: 0.44, idx: 18, val: 1 },
    { t: 0.49, idx: 6,  val: 1 },
    { t: 0.54, idx: 13, val: 1 },
    { t: 0.60, idx: 4,  val: 0 }, // forgotten
    { t: 0.65, idx: 1,  val: 1 },
    { t: 0.70, idx: 16, val: 1 },
    { t: 0.76, idx: 7,  val: 1 }, // re-learned
    { t: 0.81, idx: 12, val: 0 }, // forgotten
    { t: 0.86, idx: 8,  val: 1 },
    { t: 0.91, idx: 19, val: 1 },
    { t: 0.95, idx: 5,  val: 1 },
    { t: 0.98, idx: 14, val: 1 },
  ];

  // Calibrated 2-decimal confidence values at 30% (used in Part 2 and frozen for Hypothesis 1)
  var CONF_AT_30 = [
    0.82, 0.21, 0.91, 0.14, 0.74,
    0.33, 0.27, 0.62, 0.19, 0.79,
    0.09, 0.54, 0.88, 0.24, 0.16,
    0.76, 0.41, 0.94, 0.31, 0.12,
  ];

  // Adapted confidence values under Hypothesis 2 when a fact's knowledge flips after 30%
  var CONF_ADAPT_KNOWN = [
    0.82, 0.81, 0.91, 0.78, 0.74,
    0.80, 0.78, 0.77, 0.83, 0.79,
    0.76, 0.84, 0.88, 0.75, 0.80,
    0.76, 0.86, 0.94, 0.79, 0.82,
  ];
  var CONF_ADAPT_UNKNOWN = [
    0.22, 0.21, 0.19, 0.14, 0.26,
    0.33, 0.27, 0.23, 0.19, 0.25,
    0.09, 0.38, 0.21, 0.24, 0.16,
    0.29, 0.41, 0.18, 0.31, 0.12,
  ];

  var CELL_W = 31;
  var CELL_H = 40;
  var CELLS_START_X = 100;
  var KNOW_Y = 214;
  var CONF1_Y = 308;
  var CONF2_Y = 402;
  var CONF_H = 40;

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

  function buildConfRow(parentGroup, yPos) {
    var arr = [];
    for (var i = 0; i < N_CELLS; i++) {
      var x = CELLS_START_X + i * CELL_W;
      var crect = document.createElementNS(SVG_NS, 'rect');
      crect.setAttribute('x', String(x));
      crect.setAttribute('y', String(yPos));
      crect.setAttribute('width', String(CELL_W));
      crect.setAttribute('height', String(CONF_H));
      crect.setAttribute('rx', '3');
      crect.setAttribute('stroke-width', '1.1');
      crect.setAttribute('class', 'f1-cell-rect');

      var ctext = document.createElementNS(SVG_NS, 'text');
      ctext.setAttribute('x', String(x + CELL_W / 2));
      ctext.setAttribute('y', String(yPos + CONF_H / 2 + 0.5));
      ctext.setAttribute('text-anchor', 'middle');
      ctext.setAttribute('dominant-baseline', 'central');
      ctext.setAttribute('font-size', '12');
      ctext.setAttribute('class', 'f1-conf-text');

      parentGroup.appendChild(crect);
      parentGroup.appendChild(ctext);
      arr.push({ rect: crect, text: ctext });
    }
    return arr;
  }

  // Build Knowledge cells & both Confidence rows
  var cellEls = [];
  for (var i = 0; i < N_CELLS; i++) {
    var x = CELLS_START_X + i * CELL_W;

    var rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', String(KNOW_Y));
    rect.setAttribute('width', String(CELL_W));
    rect.setAttribute('height', String(CELL_H));
    rect.setAttribute('rx', '3');
    rect.setAttribute('class', 'f1-cell-rect');

    var text = document.createElementNS(SVG_NS, 'text');
    text.setAttribute('x', String(x + CELL_W / 2));
    text.setAttribute('y', String(KNOW_Y + CELL_H / 2 + 1));
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'central');
    text.setAttribute('font-size', '18');
    text.setAttribute('class', 'f1-cell-mark');

    cellsGroup.appendChild(rect);
    cellsGroup.appendChild(text);
    cellEls.push({ rect: rect, text: text });
  }
  var conf1Els = buildConfRow(conf1CellsGroup, CONF1_Y);
  var conf2Els = buildConfRow(conf2CellsGroup, CONF2_Y);

  // Weight-matrix heatmap inside the magnifying glass (7x7 grid centered at 260, 64)
  var WEIGHT_PALETTE = [
    '#1d4ed8', '#3b82f6', '#60a5fa', '#93c5fd',
    '#dbeafe', '#fef3c7', '#fbbf24', '#f97316',
  ];
  var GRID_N = 7;
  var W_CELL = 8.5;
  var W_GAP = 1.2;
  var W_TOTAL = GRID_N * W_CELL + (GRID_N - 1) * W_GAP;
  var W_X0 = MAG_BASE_X - W_TOTAL / 2;
  var W_Y0 = LINE_Y - W_TOTAL / 2;
  var weightRects = [];
  for (var r = 0; r < GRID_N; r++) {
    for (var col = 0; col < GRID_N; col++) {
      var idx = r * GRID_N + col;
      var wr = document.createElementNS(SVG_NS, 'rect');
      wr.setAttribute('x', (W_X0 + col * (W_CELL + W_GAP)).toFixed(1));
      wr.setAttribute('y', (W_Y0 + r * (W_CELL + W_GAP)).toFixed(1));
      wr.setAttribute('width', String(W_CELL));
      wr.setAttribute('height', String(W_CELL));
      wr.setAttribute('rx', '1.4');
      wr.setAttribute('opacity', '0.9');
      weightGridGroup.appendChild(wr);
      weightRects.push({
        el: wr,
        phase: (idx * 1.37 + r * 0.83) % (Math.PI * 2),
        freq: 1.6 + ((idx * 7) % 5) * 0.65,
      });
    }
  }

  function updateWeightGrid(trainProgress) {
    for (var w = 0; w < weightRects.length; w++) {
      var item = weightRects[w];
      var val = 0.5 + 0.5 * Math.sin(item.phase + trainProgress * item.freq * Math.PI * 2);
      var pIdx = Math.min(WEIGHT_PALETTE.length - 1, Math.floor(val * WEIGHT_PALETTE.length));
      item.el.setAttribute('fill', WEIGHT_PALETTE[pIdx]);
    }
  }
  updateWeightGrid(0.30);

  var headline1 = document.getElementById('fig1-headline-1');
  var headline2 = document.getElementById('fig1-headline-2');
  var headline3 = document.getElementById('fig1-headline-3');
  var boardEl = document.getElementById('f1-board');
  var progressLine = document.getElementById('f1-progress-line');
  var splitTimelineEl = document.getElementById('f1-split-timeline');
  var conf1P3LabelEl = document.getElementById('f1-conf1-p3-label');
  var flyH1El = document.getElementById('f1-fly-h1');
  var flyH1PrefixEl = document.getElementById('f1-fly-h1-prefix');
  var flyH1ShortEl = document.getElementById('f1-fly-h1-short');
  var flyH1Part1El = document.getElementById('f1-fly-h1-part1');
  var flyH1Part2El = document.getElementById('f1-fly-h1-part2');
  var flyH2El = document.getElementById('f1-fly-h2');
  var flyH2PrefixEl = document.getElementById('f1-fly-h2-prefix');
  var flyH2ShortEl = document.getElementById('f1-fly-h2-short');
  var flyH2Part1El = document.getElementById('f1-fly-h2-part1');
  var flyH2Part2El = document.getElementById('f1-fly-h2-part2');
  var connectorGroup = document.getElementById('f1-connector-group');
  var connector = document.getElementById('f1-connector');
  var connectorDot = document.getElementById('f1-connector-dot');
  var playheadGroup = document.getElementById('f1-playhead');
  var tipDot = document.getElementById('f1-tip-dot');
  var tipHalo = document.getElementById('f1-tip-halo');
  var tipLabel = document.getElementById('f1-tip-label');
  var scoreText = document.getElementById('f1-score-text');
  var magnifierPosEl = document.getElementById('f1-magnifier-pos');
  var magnifierEl = document.getElementById('f1-magnifier');
  var lensRimEl = document.getElementById('f1-lens-rim');
  var lensBgEl = document.getElementById('f1-lens-bg');
  var lensInnerEl = document.getElementById('f1-lens-inner');
  var magLabelEl = document.getElementById('f1-mag-label');
  var cardGroup = document.getElementById('f1-card-group');
  var cardBg = document.getElementById('f1-card-bg');
  var knowLegendEl = document.getElementById('f1-know-legend');
  var confSection = document.getElementById('f1-conf-section');
  var conf1HeaderP2 = document.getElementById('f1-conf1-header-p2');
  var conf1HeaderP3 = document.getElementById('f1-conf1-header-p3');
  var conf2Section = document.getElementById('f1-conf2-section');
  var alignedEl = document.getElementById('f1-aligned-indicator');
  var alignedLine = document.getElementById('f1-aligned-line');
  var alignedPill = document.getElementById('f1-aligned-pill');
  var alignedText = document.getElementById('f1-aligned-text');
  var h2AlignedEl = document.getElementById('f1-h2-aligned-indicator');

  var playBtn = document.getElementById('fig1-play');
  var replayBtn = document.getElementById('fig1-replay');
  var jumpPart1Btn = document.getElementById('fig1-jump-part1');
  var jumpPart2Btn = document.getElementById('fig1-jump-part2');
  var jumpPart3Btn = document.getElementById('fig1-jump-part3');
  var scrubber = document.getElementById('fig1-scrubber');
  var statusEl = document.getElementById('fig1-status');

  var elapsedMs = 0;
  var playing = false;
  var rafId = null;
  var lastFrameTime = null;
  var hasAutoPlayed = false;
  var activeHeadlineIdx = 0;
  var lastAlignedState = null; // null = hidden, true = aligned, false = misaligned

  function triggerHeadlinePop(el) {
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function stateAt(t) {
    var known = new Array(N_CELLS).fill(0);
    var lastFlip = new Array(N_CELLS).fill(null);
    for (var j = 0; j < INITIAL_KNOWN.length; j++) {
      known[INITIAL_KNOWN[j]] = 1;
    }
    for (var k = 0; k < EVENTS.length; k++) {
      var ev = EVENTS[k];
      if (ev.t <= t) {
        known[ev.idx] = ev.val;
        lastFlip[ev.idx] = ev;
      }
    }
    return { known: known, lastFlip: lastFlip };
  }

  var STATE_30 = stateAt(0.30).known;

  function renderConfRow(els, mode, knownState) {
    for (var i = 0; i < N_CELLS; i++) {
      var cell = els[i];
      if (mode === 'empty') {
        cell.rect.setAttribute('fill', '#f1f5f9');
        cell.rect.setAttribute('stroke', '#cbd5e1');
        cell.text.textContent = '';
        continue;
      }
      var c = CONF_AT_30[i];
      if (mode === 'adapt' && knownState[i] !== STATE_30[i]) {
        c = knownState[i] === 1 ? CONF_ADAPT_KNOWN[i] : CONF_ADAPT_UNKNOWN[i];
      }
      var colors = confColors(c);
      cell.rect.setAttribute('fill', colors.fill);
      cell.rect.setAttribute('stroke', colors.stroke);
      cell.text.setAttribute('fill', colors.text);
      cell.text.textContent = c.toFixed(1);
    }
  }

  function setAlignedBadge(visible, isAligned) {
    if (!alignedEl) return;
    alignedEl.setAttribute('opacity', visible ? '1' : '0');
    alignedEl.classList.toggle('visible', visible);
    if (!visible) {
      alignedEl.classList.remove('pop-misaligned');
      lastAlignedState = null;
      return;
    }
    if (isAligned) {
      alignedEl.classList.remove('pop-misaligned');
      alignedLine.setAttribute('stroke', '#7c3aed');
      alignedLine.setAttribute('marker-start', 'url(#f1-align-arrow)');
      alignedLine.setAttribute('marker-end', 'url(#f1-align-arrow)');
      alignedPill.setAttribute('x', '14');
      alignedPill.setAttribute('width', '64');
      alignedPill.setAttribute('fill', '#f5f3ff');
      alignedPill.setAttribute('stroke', '#7c3aed');
      alignedText.setAttribute('x', '46');
      alignedText.setAttribute('fill', '#6d28d9');
      alignedText.textContent = 'aligned';
      lastAlignedState = true;
    } else {
      alignedLine.setAttribute('stroke', '#c2410c');
      alignedLine.setAttribute('marker-start', 'url(#f1-misalign-arrow)');
      alignedLine.setAttribute('marker-end', 'url(#f1-misalign-arrow)');
      alignedPill.setAttribute('x', '4');
      alignedPill.setAttribute('width', '84');
      alignedPill.setAttribute('fill', '#fff7ed');
      alignedPill.setAttribute('stroke', '#c2410c');
      alignedText.setAttribute('x', '46');
      alignedText.setAttribute('fill', '#9a3412');
      alignedText.textContent = 'misaligned';
      if (lastAlignedState !== false) {
        alignedEl.classList.remove('pop-misaligned');
        void alignedEl.getBoundingClientRect();
        alignedEl.classList.add('pop-misaligned');
      }
      lastAlignedState = false;
    }
  }

  function setH2AlignedVisible(visible) {
    if (!h2AlignedEl) return;
    h2AlignedEl.setAttribute('opacity', visible ? '1' : '0');
    h2AlignedEl.classList.toggle('visible', visible);
  }

  var flyMetrics = null;
  function getFlyMetrics() {
    if (flyMetrics) return flyMetrics;
    var confPrefixW = 104;
    var h1PrefixW = 80;
    var h2PrefixW = 80;
    var h1ShortW = 25;
    var h2ShortW = 28;
    var h1Part1W = 140;
    var h2Part1W = 144;
    try {
      if (svg.getBoundingClientRect().width > 0) {
        var cw = conf1P3LabelEl && conf1P3LabelEl.getComputedTextLength ? conf1P3LabelEl.getComputedTextLength() : 0;
        var p1w = flyH1PrefixEl && flyH1PrefixEl.getComputedTextLength ? flyH1PrefixEl.getComputedTextLength() : 0;
        var p2w = flyH2PrefixEl && flyH2PrefixEl.getComputedTextLength ? flyH2PrefixEl.getComputedTextLength() : 0;
        var s1w = flyH1ShortEl && flyH1ShortEl.getComputedTextLength ? flyH1ShortEl.getComputedTextLength() : 0;
        var s2w = flyH2ShortEl && flyH2ShortEl.getComputedTextLength ? flyH2ShortEl.getComputedTextLength() : 0;
        var a1w = flyH1Part1El && flyH1Part1El.getComputedTextLength ? flyH1Part1El.getComputedTextLength() : 0;
        var a2w = flyH2Part1El && flyH2Part1El.getComputedTextLength ? flyH2Part1El.getComputedTextLength() : 0;
        if (cw > 20 && p1w > 20 && p2w > 20 && s1w > 5 && s2w > 5 && a1w > 40 && a2w > 40) {
          confPrefixW = cw;
          h1PrefixW = p1w;
          h2PrefixW = p2w;
          h1ShortW = s1w;
          h2ShortW = s2w;
          h1Part1W = a1w;
          h2Part1W = a2w;
          flyMetrics = {
            destX: 100 + confPrefixW + 4.5,
            h1GapX: h1PrefixW,
            h2GapX: h2PrefixW,
            h1Part2X: h1PrefixW + h1Part1W + 4,
            h2Part2X: h2PrefixW + h2Part1W + 4,
            h1ShortTotalW: h1PrefixW + h1ShortW,
            h2ShortTotalW: h2PrefixW + h2ShortW,
          };
          return flyMetrics;
        }
      }
    } catch (e) {}
    return {
      destX: 100 + confPrefixW + 4.5,
      h1GapX: h1PrefixW,
      h2GapX: h2PrefixW,
      h1Part2X: h1PrefixW + h1Part1W + 4,
      h2Part2X: h2PrefixW + h2Part1W + 4,
      h1ShortTotalW: h1PrefixW + h1ShortW,
      h2ShortTotalW: h2PrefixW + h2ShortW,
    };
  }

  function easeInOutCubic(u) {
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }

  function setFlyingHypotheses(visible, moveProgress, showShort, showH1A, showH1B, showH2A, showH2B) {
    if (!flyH1El || !flyH2El) return;
    flyH1El.setAttribute('opacity', visible ? '1' : '0');
    flyH2El.setAttribute('opacity', visible ? '1' : '0');
    if (!visible) return;

    var m = getFlyMetrics();
    if (flyH1ShortEl) flyH1ShortEl.setAttribute('x', m.h1GapX.toFixed(1));
    if (flyH1Part1El) flyH1Part1El.setAttribute('x', m.h1GapX.toFixed(1));
    if (flyH1Part2El) flyH1Part2El.setAttribute('x', m.h1Part2X.toFixed(1));
    if (flyH2ShortEl) flyH2ShortEl.setAttribute('x', m.h2GapX.toFixed(1));
    if (flyH2Part1El) flyH2Part1El.setAttribute('x', m.h2GapX.toFixed(1));
    if (flyH2Part2El) flyH2Part2El.setAttribute('x', m.h2Part2X.toFixed(1));

    var clamped = Math.max(0, Math.min(1, moveProgress));
    var e = easeInOutCubic(clamped);
    var startScale = 1.48;
    var curScale = startScale + (1 - startScale) * e;

    var startX1 = BOX_CENTER_X - (m.h1ShortTotalW * startScale) / 2;
    var startX2 = BOX_CENTER_X - (m.h2ShortTotalW * startScale) / 2;
    var curX1 = startX1 + (m.destX - startX1) * e;
    var curY1 = 12 + (294 - 12) * e;
    var curX2 = startX2 + (m.destX - startX2) * e;
    var curY2 = 38 + (388 - 38) * e;

    flyH1El.setAttribute('transform', 'translate(' + curX1.toFixed(1) + ', ' + curY1.toFixed(1) + ') scale(' + curScale.toFixed(3) + ')');
    flyH2El.setAttribute('transform', 'translate(' + curX2.toFixed(1) + ', ' + curY2.toFixed(1) + ') scale(' + curScale.toFixed(3) + ')');

    if (flyH1ShortEl) flyH1ShortEl.setAttribute('opacity', showShort ? '1' : '0');
    if (flyH1Part1El) flyH1Part1El.setAttribute('opacity', showH1A ? '1' : '0');
    if (flyH1Part2El) flyH1Part2El.setAttribute('opacity', showH1B ? '1' : '0');
    if (flyH2ShortEl) flyH2ShortEl.setAttribute('opacity', showShort ? '1' : '0');
    if (flyH2Part1El) flyH2Part1El.setAttribute('opacity', showH2A ? '1' : '0');
    if (flyH2Part2El) flyH2Part2El.setAttribute('opacity', showH2B ? '1' : '0');
  }

  function setMagnifier(visible, trainProgress, accentMode, showLabel) {
    var clamped = Math.max(0, Math.min(1, trainProgress));
    var tipX = TIP_X_MIN + (TIP_X_MAX - TIP_X_MIN) * clamped;
    var dx = tipX - MAG_BASE_X;
    if (magnifierPosEl) {
      magnifierPosEl.setAttribute('transform', 'translate(' + dx.toFixed(1) + ', 0)');
    }
    if (magnifierEl) {
      magnifierEl.setAttribute('opacity', visible ? '1' : '0');
      magnifierEl.classList.toggle('visible', visible);
    }
    if (magLabelEl) {
      magLabelEl.setAttribute('opacity', showLabel ? '1' : '0');
    }
    if (visible) {
      var isTrain = accentMode === 'train';
      if (lensRimEl) {
        lensRimEl.setAttribute('stroke', isTrain ? '#d81b60' : '#1e88e5');
        lensRimEl.setAttribute('fill', isTrain ? '#fff5f8' : '#f0f9ff');
      }
      if (lensBgEl) {
        lensBgEl.setAttribute('fill', isTrain ? '#fdf2f8' : '#eff6ff');
      }
      if (lensInnerEl) {
        lensInnerEl.setAttribute('stroke', isTrain ? '#f48fb1' : '#93c5fd');
      }
      updateWeightGrid(clamped);
    }
  }

  function renderTimelineAndKnowledge(trainProgress, showHighlights, anchorFromLens, accentMode, showTipLabel) {
    var clamped = Math.max(0, Math.min(1, trainProgress));
    var tipX = TIP_X_MIN + (TIP_X_MAX - TIP_X_MIN) * clamped;
    var pct = Math.round(clamped * 100);
    var accent = accentMode === 'train' ? '#d81b60' : (accentMode === 'eval' ? '#1e88e5' : '#1f2937');
    var lineGrad = accentMode === 'train'
      ? 'url(#f1-line-grad-train)'
      : (accentMode === 'eval' ? 'url(#f1-line-grad)' : 'url(#f1-line-grad-black)');

    if (progressLine) {
      progressLine.setAttribute('x1', String(LINE_X_START));
      progressLine.setAttribute('x2', tipX.toFixed(1));
      progressLine.setAttribute('stroke', lineGrad);
    }
    if (tipDot) {
      tipDot.setAttribute('cx', tipX.toFixed(1));
      tipDot.setAttribute('fill', accent);
    }
    if (tipHalo) {
      tipHalo.setAttribute('cx', tipX.toFixed(1));
      tipHalo.setAttribute('fill', accent);
    }
    if (tipLabel) {
      tipLabel.setAttribute('x', tipX.toFixed(1));
      tipLabel.setAttribute('y', anchorFromLens ? '28' : '54');
      tipLabel.setAttribute('fill', accent);
      tipLabel.setAttribute('opacity', showTipLabel ? '1' : '0');
      tipLabel.textContent = pct + '%';
    }

    if (connector) {
      var startY = anchorFromLens ? (LINE_Y + 37) : (LINE_Y + 6);
      var d = 'M ' + tipX.toFixed(1) + ' ' + startY +
        ' C ' + tipX.toFixed(1) + ' ' + (startY + 40) +
        ', ' + BOX_CENTER_X + ' ' + (BOX_TOP_Y - 40) +
        ', ' + BOX_CENTER_X + ' ' + BOX_TOP_Y;
      connector.setAttribute('d', d);
      connector.setAttribute('stroke', accent);
    }
    if (connectorDot) {
      connectorDot.setAttribute('fill', accent);
    }

    var st = stateAt(clamped);
    var correctCount = 0;
    for (var i = 0; i < N_CELLS; i++) {
      var isCorrect = st.known[i] === 1;
      if (isCorrect) correctCount++;

      var cell = cellEls[i];
      var ev = st.lastFlip[i];
      var isRecent = HIGHLIGHT_KNOWLEDGE_FLIPS && showHighlights && ev !== null &&
        (clamped - ev.t) >= 0 && (clamped - ev.t) <= HIGHLIGHT_WINDOW;

      if (isCorrect) {
        cell.rect.setAttribute('fill', isRecent ? '#bbf7d0' : '#dcfce7');
        cell.rect.setAttribute('stroke', isRecent ? '#15803d' : '#86efac');
        cell.rect.setAttribute('stroke-width', isRecent ? '2.2' : '1.2');
      } else {
        cell.rect.setAttribute('fill', isRecent ? '#fecaca' : '#fee2e2');
        cell.rect.setAttribute('stroke', isRecent ? '#b91c1c' : '#fca5a5');
        cell.rect.setAttribute('stroke-width', isRecent ? '2.2' : '1.2');
      }

      cell.text.textContent = isCorrect ? '✓' : '✗';
      cell.text.setAttribute('fill', isCorrect ? '#2e7d32' : '#c62828');
    }

    if (scoreText) {
      scoreText.textContent = correctCount + ' / ' + N_CELLS + ' correct';
    }
    return st.known;
  }

  function formatSec(ms) {
    var s = Math.floor(ms / 1000);
    return '0:' + (s < 10 ? '0' : '') + s;
  }

  function renderAtMs(ms, forcePop) {
    elapsedMs = Math.max(0, Math.min(TOTAL_MS, ms));

    var nextHeadlineIdx = elapsedMs >= T_PART3_TEXT ? 3 : (elapsedMs >= T_PART2_TEXT ? 2 : 1);
    var headlines = [headline1, headline2, headline3];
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

    if (elapsedMs < T_CLEAR_START) {
      // Part 1: black expanding timeline 0% -> 100% + evolving Knowledge
      var p1 = Math.min(1, (elapsedMs - T_PART1_START) / (T_PART1_END - T_PART1_START));
      boardEl.setAttribute('opacity', '1');
      if (progressLine) progressLine.setAttribute('opacity', '1');
      if (splitTimelineEl) splitTimelineEl.setAttribute('opacity', '0');
      if (connectorGroup) connectorGroup.setAttribute('opacity', '1');
      if (playheadGroup) playheadGroup.setAttribute('opacity', '1');
      if (cardGroup) cardGroup.setAttribute('opacity', '1');
      if (knowLegendEl) knowLegendEl.setAttribute('opacity', '1');
      setFlyingHypotheses(false, 0);
      setMagnifier(false, 0.30, 'train', false);
      confSection.setAttribute('opacity', '0');
      if (conf1HeaderP2) conf1HeaderP2.setAttribute('opacity', '1');
      if (conf1HeaderP3) conf1HeaderP3.setAttribute('opacity', '0');
      if (conf2Section) conf2Section.setAttribute('opacity', '0');
      setAlignedBadge(false, true);
      setH2AlignedVisible(false);
      cardBg.setAttribute('height', '106');
      renderTimelineAndKnowledge(p1, true, false, 'black', true);
    } else if (elapsedMs < T_PART2_TEXT) {
      // Transition between Part 1 and Part 2: keep timeline track & "Training progress",
      // hide Knowledge card, connector, and 100% dot/fill before 30% dot appears
      boardEl.setAttribute('opacity', '1');
      if (progressLine) progressLine.setAttribute('opacity', '0');
      if (splitTimelineEl) splitTimelineEl.setAttribute('opacity', '0');
      if (connectorGroup) connectorGroup.setAttribute('opacity', '0');
      if (playheadGroup) playheadGroup.setAttribute('opacity', '0');
      if (cardGroup) cardGroup.setAttribute('opacity', '0');
      if (knowLegendEl) knowLegendEl.setAttribute('opacity', '1');
      setFlyingHypotheses(false, 0);
      setMagnifier(false, 0.30, 'train', false);
      confSection.setAttribute('opacity', '0');
      if (conf1HeaderP2) conf1HeaderP2.setAttribute('opacity', '1');
      if (conf1HeaderP3) conf1HeaderP3.setAttribute('opacity', '0');
      if (conf2Section) conf2Section.setAttribute('opacity', '0');
      setAlignedBadge(false, true);
      setH2AlignedVisible(false);
      cardBg.setAttribute('height', '106');
    } else if (elapsedMs < T_PART2_BOARD) {
      // Headline 2 + pink timeline at 30% dot (no Knowledge array yet)
      boardEl.setAttribute('opacity', '1');
      if (progressLine) progressLine.setAttribute('opacity', '1');
      if (splitTimelineEl) splitTimelineEl.setAttribute('opacity', '0');
      if (connectorGroup) connectorGroup.setAttribute('opacity', '0');
      if (playheadGroup) playheadGroup.setAttribute('opacity', '1');
      if (cardGroup) cardGroup.setAttribute('opacity', '0');
      if (knowLegendEl) knowLegendEl.setAttribute('opacity', '1');
      setFlyingHypotheses(false, 0);
      setMagnifier(false, 0.30, 'train', false);
      confSection.setAttribute('opacity', '0');
      if (conf1HeaderP2) conf1HeaderP2.setAttribute('opacity', '1');
      if (conf1HeaderP3) conf1HeaderP3.setAttribute('opacity', '0');
      if (conf2Section) conf2Section.setAttribute('opacity', '0');
      setAlignedBadge(false, true);
      setH2AlignedVisible(false);
      cardBg.setAttribute('height', '106');
      renderTimelineAndKnowledge(0.30, false, false, 'train', true);
    } else if (elapsedMs < T_PART3_TEXT) {
      // Part 2: 30% checkpoint (pink), Knowledge snapshot, magnifying glass, Confidence, purple "aligned"
      var showMag = elapsedMs >= T_PART2_MAG;
      var showConf = elapsedMs >= T_PART2_CONF;
      var showAlign = elapsedMs >= T_PART2_ALIGN;
      boardEl.setAttribute('opacity', '1');
      if (progressLine) progressLine.setAttribute('opacity', '1');
      if (splitTimelineEl) splitTimelineEl.setAttribute('opacity', '0');
      if (connectorGroup) connectorGroup.setAttribute('opacity', '1');
      if (playheadGroup) playheadGroup.setAttribute('opacity', '1');
      if (cardGroup) cardGroup.setAttribute('opacity', '1');
      if (knowLegendEl) knowLegendEl.setAttribute('opacity', '1');
      setFlyingHypotheses(false, 0);
      setMagnifier(showMag, 0.30, 'train', true);
      confSection.setAttribute('opacity', showConf ? '1' : '0');
      if (conf1HeaderP2) conf1HeaderP2.setAttribute('opacity', '1');
      if (conf1HeaderP3) conf1HeaderP3.setAttribute('opacity', '0');
      if (conf2Section) conf2Section.setAttribute('opacity', '0');
      setAlignedBadge(showAlign, true);
      setH2AlignedVisible(false);
      cardBg.setAttribute('height', showConf ? '200' : '106');
      var k2 = renderTimelineAndKnowledge(0.30, false, showMag, 'train', true);
      renderConfRow(conf1Els, 'frozen', k2);
      renderConfRow(conf2Els, 'frozen', k2);
    } else {
      // Part 3:
      // 1) Headline 3 (remove Confidence)
      // 2) Big centered "Hypothesis 1: No" / "Hypothesis 2: Yes"
      // 3) Drop ": No"/": Yes", glide H1/H2 beside each "Confidence —" as 2 empty gray Confidence arrays appear
      // 4) Split pink/blue timeline + "Train..." / "Evaluate..." labels
      // 5) Pull up magnifying glass -> populates both Confidence arrays
      // 6) Expand Hypothesis 1 text -> expand Hypothesis 2 text -> show both aligned arrows
      // 7) Sweep 30% -> 100%
      var showHypTexts = elapsedMs >= T_PART3_HYP_INTRO;
      var shrinkU = Math.max(0, Math.min(1, (elapsedMs - T_PART3_TEXT) / 700));
      var moveU = Math.max(0, Math.min(1, (elapsedMs - T_PART3_MOVE_START) / (T_PART3_MOVE_END - T_PART3_MOVE_START)));
      var showTwoCopies = elapsedMs >= T_PART3_MOVE_START;
      var showSplit = elapsedMs >= T_PART3_SPLIT;
      var showPart3Mag = elapsedMs >= T_PART3_MAG;
      var populateConf = elapsedMs >= T_PART3_POPULATE;
      var showH1A = elapsedMs >= T_PART3_EXPAND_H1_A;
      var showH1B = elapsedMs >= T_PART3_EXPAND_H1_B;
      var showH2A = elapsedMs >= T_PART3_EXPAND_H2_A;
      var showH2B = elapsedMs >= T_PART3_EXPAND_H2_B;
      var showAlignedArrows = elapsedMs >= T_PART3_ALIGNED;
      var u = Math.max(0, Math.min(1, (elapsedMs - T_HYP_MOVE_START) / (T_HYP_MOVE_END - T_HYP_MOVE_START)));
      var evalProgress = 0.30 + (1.00 - 0.30) * u;
      var accentMode3 = evalProgress <= 0.35 ? 'train' : 'eval';

      boardEl.setAttribute('opacity', '1');
      if (progressLine) progressLine.setAttribute('opacity', showSplit ? '0' : '1');
      if (splitTimelineEl) splitTimelineEl.setAttribute('opacity', showSplit ? '1' : '0');
      if (connectorGroup) connectorGroup.setAttribute('opacity', '1');
      if (playheadGroup) playheadGroup.setAttribute('opacity', '1');
      if (cardGroup) cardGroup.setAttribute('opacity', '1');
      if (knowLegendEl) knowLegendEl.setAttribute('opacity', showTwoCopies ? '0' : '1');
      setFlyingHypotheses(showHypTexts, moveU, !showTwoCopies, showH1A, showH1B, showH2A, showH2B);
      setMagnifier(showPart3Mag, evalProgress, accentMode3, false);
      confSection.setAttribute('opacity', showTwoCopies ? '1' : '0');
      if (conf1HeaderP2) conf1HeaderP2.setAttribute('opacity', showTwoCopies ? '0' : (elapsedMs < T_PART3_TEXT + 900 ? '1' : '0'));
      if (conf1HeaderP3) conf1HeaderP3.setAttribute('opacity', showTwoCopies ? '1' : '0');
      if (conf2Section) conf2Section.setAttribute('opacity', showTwoCopies ? '1' : '0');

      var cardH = showTwoCopies
        ? (106 + (294 - 106) * easeInOutCubic(moveU))
        : (200 - (200 - 106) * easeInOutCubic(shrinkU));
      cardBg.setAttribute('height', cardH.toFixed(1));

      var isMoving = elapsedMs >= T_HYP_MOVE_START;
      var k3 = renderTimelineAndKnowledge(evalProgress, isMoving, showPart3Mag, accentMode3, false);
      if (populateConf) {
        renderConfRow(conf1Els, 'frozen', k3);
        renderConfRow(conf2Els, 'adapt', k3);
      } else if (elapsedMs >= T_PART3_HYP_INTRO) {
        renderConfRow(conf1Els, 'empty', k3);
        renderConfRow(conf2Els, 'empty', k3);
      } else {
        renderConfRow(conf1Els, 'frozen', k3);
        renderConfRow(conf2Els, 'frozen', k3);
      }

      var h1StillAligned = evalProgress < 0.40;
      setAlignedBadge(showAlignedArrows, h1StillAligned);
      setH2AlignedVisible(showAlignedArrows);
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

  if (jumpPart1Btn) {
    jumpPart1Btn.addEventListener('click', function () {
      startPlay(T_PART1_START);
    });
  }

  if (jumpPart2Btn) {
    jumpPart2Btn.addEventListener('click', function () {
      stopAnim();
      renderAtMs(T_PART2_ALIGN + 300, true);
    });
  }

  if (jumpPart3Btn) {
    jumpPart3Btn.addEventListener('click', function () {
      startPlay(T_PART3_TEXT);
    });
  }

  if (scrubber) {
    scrubber.addEventListener('input', function () {
      stopAnim();
      renderAtMs((parseFloat(scrubber.value) / 1000) * TOTAL_MS);
    });
  }

  // View toggle between Interactive Prototype and Static Full Paper Figure
  var fig1Tabs = document.querySelectorAll('.fig1-view-tab');
  var interactivePane = document.getElementById('fig1-interactive-pane');
  var staticPane = document.getElementById('fig1-static-pane');
  fig1Tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var mode = tab.getAttribute('data-fig1-view');
      fig1Tabs.forEach(function (t) {
        var isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      if (interactivePane) interactivePane.hidden = mode !== 'interactive';
      if (staticPane) staticPane.hidden = mode !== 'static';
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
