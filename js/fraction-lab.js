window.FractionLab = (() => {
  const U = window.MathUtils;

  const OP_PRESETS = [
    { label: "5/2 + 1/6", values: [5, 2, "+", 1, 6] },
    { label: "8/5 + 3/8", values: [8, 5, "+", 3, 8] },
    { label: "5/3 + 3/5", values: [5, 3, "+", 3, 5] },
    { label: "10/8 + 1/4", values: [10, 8, "+", 1, 4] },
    { label: "4/3 + 7/6", values: [4, 3, "+", 7, 6] },
    { label: "7/4 − 2/3", values: [7, 4, "-", 2, 3] },
  ];

  const FACTOR_PRESETS = {
    lcm: [
      { label: "8, 12, 18 (Ejemplo guía)", nums: "8, 12, 18" },
      { label: "6, 8, 15", nums: "6, 8, 15" },
      { label: "24, 36, 45", nums: "24, 36, 45" },
      { label: "20, 30, 40", nums: "20, 30, 40" },
    ],
    mcd: [
      { label: "60, 80, 40 (Ejemplo guía)", nums: "60, 80, 40" },
      { label: "100, 20, 80", nums: "100, 20, 80" },
      { label: "140, 180, 50", nums: "140, 180, 50" },
      { label: "10, 15, 20", nums: "10, 15, 20" },
    ],
  };

  const state = {
    tab: "explore", // 'explore' | 'ops' | 'factors' | 'challenges'
    // Explorar y Mixtas (denominador hasta 12)
    expNum: 7,
    expDen: 4,
    expSubMult: 1,
    // Sumas y Restas
    advancedOps: false,
    opType: "+", // '+' | '-'
    n1: 1,
    d1: 2,
    n2: 1,
    d2: 3,
    equalized: false,
    summed: false,
    opStep: 1,
    opsFeedback: "",
    opsShake: false,
    opsAdjusted: false,
    // Taller m.c.m. / m.c.d.
    factorMode: "lcm", // 'lcm' | 'mcd'
    factorInput: "8, 12, 18",
    factorVisibleRows: 1,
    // Retos tipo guía
    challengeType: "compare", // 'compare' | 'equivalent' | 'sumMixed'
    challenge: null,
    selectedOption: null,
    challengeSolved: false,
    streak: 0,
    score: 0,
  };

  function renderFracHtml(num, den, color = "inherit") {
    return `<span class="frac-inline" style="color:${color}" aria-label="${num} sobre ${den}">
      <span class="frac-num">${num}</span>
      <span class="frac-den">${den}</span>
    </span>`;
  }

  function renderMixedHtml(mixed, color = "inherit") {
    const parts = [];
    if (mixed.whole !== 0 || mixed.isExactWhole) {
      parts.push(`<strong>${mixed.whole}</strong>`);
    }
    if (mixed.num !== 0) {
      const fraction = renderFracHtml(Math.abs(mixed.num), mixed.den, color);
      parts.push(mixed.whole === 0 && mixed.num < 0 ? `−${fraction}` : fraction);
    }
    return `<span style="color:${color}">${parts.join(" ") || "0"}</span>`;
  }

  function renderUnitSvg(
    filledParts,
    totalParts,
    visualStyle,
    fillColor,
    subDivisions = 1,
  ) {
    const safeTotal = Math.max(1, totalParts);
    const safeFilled = Math.max(0, Math.min(filledParts, safeTotal));

    if (visualStyle === "pizza") {
      const r = 56;
      const cx = 64;
      const cy = 64;
      const slices = [];

      for (let i = 0; i < safeTotal; i += 1) {
        const startAngle = (i * 2 * Math.PI) / safeTotal - Math.PI / 2;
        const endAngle = ((i + 1) * 2 * Math.PI) / safeTotal - Math.PI / 2;
        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);
        const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
        const isFilled = i < safeFilled;

        const d =
          safeTotal === 1
            ? `M ${cx - r}, ${cy} A ${r},${r} 0 1,0 ${cx + r},${cy} A ${r},${r} 0 1,0 ${cx - r},${cy} Z`
            : `M ${cx},${cy} L ${x1.toFixed(2)},${y1.toFixed(2)} A ${r},${r} 0 ${largeArc},1 ${x2.toFixed(2)},${y2.toFixed(2)} Z`;

        slices.push(
          `<path d="${d}" fill="${isFilled ? fillColor : "#ffffff"}" fill-opacity="${isFilled ? "0.85" : "1"}" stroke="#334155" stroke-width="1.5" />`,
        );
      }

      if (subDivisions > 1) {
        const totalSub = safeTotal * subDivisions;
        for (let s = 0; s < totalSub; s += 1) {
          const ang = (s * 2 * Math.PI) / totalSub - Math.PI / 2;
          const sx = cx + r * Math.cos(ang);
          const sy = cy + r * Math.sin(ang);
          slices.push(
            `<line x1="${cx}" y1="${cy}" x2="${sx.toFixed(2)}" y2="${sy.toFixed(2)}" stroke="#0f172a" stroke-width="1" stroke-dasharray="3 2" opacity="0.55" />`,
          );
        }
      }

      return `<svg class="svg-unit svg-unit--pizza" viewBox="0 0 128 128" role="img" aria-label="${safeFilled} de ${safeTotal}">${slices.join("")}</svg>`;
    }

    // Modo barras rectangulares
    const width = 220;
    const height = 46;
    const cellW = width / safeTotal;
    const cells = [];

    for (let i = 0; i < safeTotal; i += 1) {
      const x = i * cellW;
      const isFilled = i < safeFilled;
      cells.push(
        `<rect x="${x.toFixed(2)}" y="2" width="${cellW.toFixed(2)}" height="${height}" fill="${isFilled ? fillColor : "#ffffff"}" fill-opacity="${isFilled ? "0.85" : "1"}" stroke="#334155" stroke-width="1.5" />`,
      );
    }

    if (subDivisions > 1) {
      const totalSub = safeTotal * subDivisions;
      const subW = width / totalSub;
      for (let s = 1; s < totalSub; s += 1) {
        const sx = s * subW;
        cells.push(
          `<line x1="${sx.toFixed(2)}" y1="2" x2="${sx.toFixed(2)}" y2="${height + 2}" stroke="#0f172a" stroke-width="1" stroke-dasharray="3 2" opacity="0.55" />`,
        );
      }
    }

    return `<svg class="svg-unit" viewBox="0 0 ${width} ${height + 4}" role="img" aria-label="${safeFilled} de ${safeTotal}">${cells.join("")}</svg>`;
  }

  function renderMultiUnitsHtml(
    numerator,
    denominator,
    visualStyle,
    color,
    subDivisions = 1,
  ) {
    const unitsCount = Math.max(
      1,
      Math.ceil(Math.max(1, numerator) / Math.max(1, denominator)),
    );
    const items = [];
    let remaining = Math.max(0, numerator);

    for (let u = 0; u < unitsCount; u += 1) {
      const take = Math.min(remaining, denominator);
      remaining -= take;
      const isWhole = take === denominator;
      const total = denominator * subDivisions;
      const filled = take * subDivisions;
      items.push(`
        <div class="visual-unit">
          ${renderUnitSvg(take, denominator, visualStyle, color, subDivisions)}
          <span class="visual-unit__label ${isWhole ? "visual-unit__label--whole" : ""}">${isWhole ? "✓ 1 entero" : `${filled}/${total}`}</span>
        </div>
      `);
    }

    return `<div class="visual-stage">${items.join("")}</div>`;
  }

  function renderDecimalRulerHtml(value) {
    const maxScale = 2;
    const clamped = Math.max(0, Math.min(value, maxScale));
    const pct = (clamped / maxScale) * 100;
    const overflow = value > maxScale;

    return `
      <div class="ruler-wrap">
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);">
          <span>0</span>
          <span>1 (entero)</span>
          <span>2</span>
        </div>
        <div class="ruler-track">
          <div class="ruler-marker" style="left:${pct.toFixed(1)}%;"></div>
        </div>
        <div style="font-size:0.86rem;">
          <strong>Valor decimal:</strong> ${Number(value.toFixed(4))} en una escala de 0 a 2.
        </div>
        ${overflow ? `<p class="feedback-box feedback-info" style="margin-bottom:0;">🚀 Esta fracción supera el 2.0 en la regla; su valor exacto es mayor a dos enteros.</p>` : ""}
      </div>
    `;
  }

  // --- SECCIÓN 1: EXPLORAR, MIXTAS Y PUENTE DECIMAL ---
  function renderExploreLive(visualStyle) {
    const mixed = U.toMixed(state.expNum, state.expDen);
    const simp = U.simplifyFraction(state.expNum, state.expDen);
    const decText = U.toDecimalText(state.expNum, state.expDen);
    const decVal = state.expNum / state.expDen;
    const equivalence = state.expSubMult > 1
      ? {
          title: `Equivalencia (×${state.expSubMult})`,
          content: `<div style="font-size:1.15rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">${renderFracHtml(state.expNum, state.expDen, "var(--frac-a)")} <span>=</span> ${renderFracHtml(state.expNum * state.expSubMult, state.expDen * state.expSubMult, "var(--primary)")}</div><p class="muted" style="margin:7px 0 0;">Mismo valor, más cortes.</p>`,
        }
      : simp.divisor > 1
        ? {
            title: `Simplificada (÷${simp.divisor})`,
            content: `<div style="font-size:1.15rem;">${renderFracHtml(simp.num, simp.den, "var(--whole-color)")}</div><p class="muted" style="margin:7px 0 0;">Dividiendo arriba y abajo entre ${simp.divisor}.</p>`,
          }
        : {
            title: "Irreducible",
            content: `<span class="muted">No se puede simplificar más. Prueba los cortes ×2 o ×3 para ver fracciones equivalentes.</span>`,
          };
    const typeLabel =
      state.expNum < state.expDen
        ? "Fracción propia (< 1)"
        : state.expNum === state.expDen
          ? "Igual a la unidad (= 1)"
          : "Fracción impropia (> 1)";

    return `
      <div id="explore-live">
        <div style="display:flex;justify-content:center;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0 12px;">
          <span class="insight-label" style="margin:0;">${state.expNum} de ${state.expDen} partes</span>
          <span class="btn btn-sm btn-soft">${typeLabel}</span>
          <span class="btn btn-sm" style="background:#ecfdf5;border-color:#a7f3d0;color:#047857;">${Math.max(1, Math.ceil(state.expNum / state.expDen))} ${Math.max(1, Math.ceil(state.expNum / state.expDen)) === 1 ? "entero dibujado" : "enteros dibujados"}</span>
        </div>
        ${renderMultiUnitsHtml(state.expNum, state.expDen, visualStyle, "var(--frac-a)", state.expSubMult)}
        <div class="explore-insights">
          <div class="insight-card">
            <span class="insight-label">${equivalence.title}</span>
            ${equivalence.content}
          </div>
          <div class="insight-card">
            <span class="insight-label">Fracción mixta</span>
            <div style="font-size:1.15rem;">${renderMixedHtml(mixed, "var(--result-color)")}</div>
            <p class="muted" style="margin:7px 0 0;">${mixed.whole === 0 ? "Menor a 1 entero" : mixed.isExactWhole ? `${mixed.whole} ${mixed.whole === 1 ? "entero exacto" : "enteros exactos"}` : `${mixed.whole} ${mixed.whole === 1 ? "entero" : "enteros"} y ${mixed.num}/${mixed.den}`}</p>
          </div>
          <div class="insight-card">
            <span class="insight-label">Decimal (${state.expNum} ÷ ${state.expDen})</span>
            <div style="font-size:1.4rem;font-weight:800;color:var(--primary);">${decText}</div>
          </div>
        </div>
        ${renderDecimalRulerHtml(decVal)}
      </div>
    `;
  }

  function renderExploreSection(visualStyle) {
    return `
      <section class="card">
        <div class="card-header-row">
          <div>
            <h2 class="section-title">Explorar fracciones, mixtas y decimales</h2>
            <p class="muted" style="margin:2px 0 0;">Ajusta numerador y denominador para descubrir su representación visual.</p>
          </div>
          <div class="shape-switch" aria-label="Subdivisiones de la figura">
            <button type="button" class="btn btn-sm ${state.expSubMult === 1 ? "btn-primary" : ""}" data-act="submult" data-val="1">×1 Base</button>
            <button type="button" class="btn btn-sm ${state.expSubMult === 2 ? "btn-primary" : ""}" data-act="submult" data-val="2">×2 Cortes</button>
            <button type="button" class="btn btn-sm ${state.expSubMult === 3 ? "btn-primary" : ""}" data-act="submult" data-val="3">×3 Cortes</button>
          </div>
        </div>
        <div class="grid-2" style="margin-bottom:14px;">
          <label class="explore-range">
            <span class="range-heading"><span>Numerador <span class="muted">(partes)</span></span><output id="exp-num-val" class="range-value">${state.expNum}</output></span>
            <input type="range" min="1" max="24" value="${state.expNum}" data-input="explore" data-field="expNum" aria-label="Numerador">
          </label>
          <label class="explore-range explore-range--den">
            <span class="range-heading"><span>Denominador <span class="muted">(máx. 12)</span></span><output id="exp-den-val" class="range-value">${state.expDen}</output></span>
            <input type="range" min="2" max="12" value="${state.expDen}" data-input="explore" data-field="expDen" aria-label="Denominador">
          </label>
        </div>
        ${renderExploreLive(visualStyle)}
      </section>
    `;
  }

  // --- SECCIÓN 2: SUMAS Y RESTAS (BÁSICO + AVANZADO IMPROPIAS) ---
  function renderOpsSection(visualStyle) {
    const calc = U.operateFractions(
      state.n1,
      state.d1,
      state.opType,
      state.n2,
      state.d2,
    );
    const sameDen = state.d1 === state.d2;

    const showNum1 = state.equalized ? calc.a.eqNum : state.n1;
    const showDen1 = state.equalized ? calc.commonDen : state.d1;
    const showNum2 = state.equalized ? calc.b.eqNum : state.n2;
    const showDen2 = state.equalized ? calc.commonDen : state.d2;
    const stepClass = (step) =>
      state.opStep > step
        ? "operation-step is-complete"
        : state.opStep === step
          ? "operation-step is-active"
          : "operation-step";
    const fractionControl = (letter, numerator, denominator, color) => {
      const isA = letter === "A";
      const equalizedNum = isA ? calc.a.eqNum : calc.b.eqNum;
      const fractionLabel =
        state.equalized && denominator !== calc.commonDen
          ? `<span style="color:#94a3b8;text-decoration:line-through;">${numerator}/${denominator}</span> → ${renderFracHtml(equalizedNum, calc.commonDen, color)}`
          : renderFracHtml(numerator, denominator, color);

      return `
      <div class="operation-fraction operation-fraction--${letter.toLowerCase()}">
        <span class="operation-fraction__label" style="color:${color};">Fracción ${letter}</span>
        <div style="font-size:1.15rem;margin-bottom:12px;">${fractionLabel}</div>
        <div class="stepper-row-2">
          <div class="stepper-box">
            <span class="stepper-label">Numerador</span>
            <div class="stepper-controls">
              <button type="button" class="step-btn" data-act="op-${isA ? "n1" : "n2"}" data-delta="-1" aria-label="Disminuir numerador de fracción ${letter}">−</button>
              <span class="step-value">${numerator}</span>
              <button type="button" class="step-btn" data-act="op-${isA ? "n1" : "n2"}" data-delta="1" aria-label="Aumentar numerador de fracción ${letter}">+</button>
            </div>
          </div>
          <div class="stepper-box">
            <span class="stepper-label">Denominador</span>
            <div class="stepper-controls">
              <button type="button" class="step-btn" data-act="op-${isA ? "d1" : "d2"}" data-delta="-1" aria-label="Disminuir denominador de fracción ${letter}">−</button>
              <span class="step-value">${denominator}</span>
              <button type="button" class="step-btn" data-act="op-${isA ? "d1" : "d2"}" data-delta="1" aria-label="Aumentar denominador de fracción ${letter}">+</button>
            </div>
          </div>
        </div>
        ${renderMultiUnitsHtml(letter === "A" ? showNum1 : showNum2, letter === "A" ? showDen1 : showDen2, visualStyle, color)}
      </div>
      `;
    };

    return `
      <section class="card ${state.opsShake ? "shake" : ""}">
        <div class="card-header-row">
          <div>
            <h2 class="section-title">Suma y resta visual de fracciones</h2>
            <p class="muted" style="margin:2px 0 0;">Observa, iguala el tamaño de las partes y resuelve paso a paso.</p>
          </div>
          <div class="mode-switch">
            <button type="button" class="btn btn-sm ${!state.advancedOps ? "btn-primary" : ""}" data-act="op-mode" data-adv="0">Modo Básico</button>
            <button type="button" class="btn btn-sm ${state.advancedOps ? "btn-primary" : ""}" data-act="op-mode" data-adv="1">Modo Avanzado (Impropias)</button>
          </div>
        </div>

        ${state.advancedOps ? `
          <div class="feedback-box feedback-info" style="margin-top:0;">
            <strong>Ejemplos de guías escolares:</strong>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
              ${OP_PRESETS.map((preset, index) => `<button type="button" class="btn btn-sm" data-act="op-preset" data-preset="${index}">${preset.label}</button>`).join("")}
            </div>
          </div>
        ` : ""}

        <div class="operation-pair" style="margin-top:14px;">
          ${fractionControl("A", state.n1, state.d1, "var(--frac-a)")}
          <span class="operation-sign" aria-label="${state.opType === "+" ? "más" : "menos"}">${state.opType === "+" ? "+" : "−"}</span>
          ${fractionControl("B", state.n2, state.d2, "var(--frac-b)")}
        </div>

        ${state.opsFeedback ? `<div class="feedback-box ${state.opsShake ? "feedback-err" : "feedback-info"}">${state.opsFeedback}</div>` : ""}
        ${state.opsAdjusted ? `<div class="feedback-box feedback-info">💡 Ajustamos la fracción A para que sea mayor o igual que B y evitar resultados negativos.</div>` : ""}

        <div style="display:flex;justify-content:center;gap:8px;margin:14px 0;">
          <button type="button" class="btn ${state.opType === "+" ? "btn-primary" : ""}" data-act="op-sign" data-sign="+">Suma (+)</button>
          <button type="button" class="btn ${state.opType === "-" ? "btn-primary" : ""}" data-act="op-sign" data-sign="-">Resta (−)</button>
        </div>

        <div class="operation-stepper" aria-label="Progreso de la operación">
          <span class="${stepClass(1)}"><span class="operation-step__number">1</span>Observar</span>
          <span class="operation-step__line"></span>
          <span class="${stepClass(2)}"><span class="operation-step__number">2</span>m.c.m. (Igualar)</span>
          <span class="operation-step__line"></span>
          <span class="${stepClass(3)}"><span class="operation-step__number">3</span>Resolver</span>
        </div>

        <div class="feedback-box ${state.opStep === 3 ? "feedback-ok" : "feedback-info"}" style="text-align:center;">
          ${state.opStep === 1 && sameDen
            ? `✅ Ambas fracciones ya tienen denominador <strong>${state.d1}</strong>. Puedes resolver.`
            : state.opStep === 1
              ? `👀 Denominadores distintos (${state.d1} y ${state.d2}). Su m.c.m. es <strong>${calc.commonDen}</strong>.`
              : state.opStep === 2
                ? `✂️ Convertimos a denominador común <strong>${calc.commonDen}</strong>: ${calc.a.eqNum}/${calc.commonDen} y ${calc.b.eqNum}/${calc.commonDen}.`
                : `🎉 ${calc.a.eqNum}/${calc.commonDen} ${state.opType} ${calc.b.eqNum}/${calc.commonDen} = ${calc.rawNum}/${calc.commonDen}`}
        </div>

        <div class="factor-controls">
          ${state.opStep < 2 && !sameDen ? `<button type="button" class="btn btn-soft" data-act="op-equalize">✂️ Igualar denominadores (m.c.m.)</button>` : ""}
          ${state.opStep < 3 ? `<button type="button" class="btn btn-primary" data-act="op-compute">${state.opType === "+" ? "✨ Resolver suma" : "✨ Resolver resta"}</button>` : ""}
          ${state.opStep > 1 ? `<button type="button" class="btn" data-act="op-reset">↺ Reiniciar pasos</button>` : ""}
        </div>

        ${state.opStep === 3 ? `
          <div class="operation-result">
            <h3 class="section-title" style="text-align:center;margin-bottom:14px;">Resultado y desglose aritmético</h3>
            <div class="operation-breakdown">
              <div style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px;font-size:1.1rem;">
                ${renderFracHtml(state.n1, state.d1, "var(--frac-a)")} <span>${state.opType}</span>
                ${renderFracHtml(state.n2, state.d2, "var(--frac-b)")} <span>=</span>
                <span style="display:inline-flex;flex-direction:column;align-items:center;"><span>${calc.a.eqNum} ${state.opType} ${calc.b.eqNum}</span><span style="width:100%;height:2px;background:#334155;margin:4px 0;"></span><span>${calc.commonDen}</span></span>
                <span>=</span>${renderFracHtml(calc.rawNum, calc.commonDen, "var(--result-color)")}
                ${calc.simplified.num !== calc.rawNum || calc.simplified.den !== calc.commonDen ? `<span>=</span>${renderFracHtml(calc.simplified.num, calc.simplified.den, "var(--whole-color)")}` : ""}
                <span>=</span>${renderMixedHtml(calc.mixed, "var(--result-color)")}
              </div>
              <p class="muted" style="margin:10px 0 0;">Decimal: <strong>${calc.decimal}</strong></p>
            </div>
            ${renderMultiUnitsHtml(Math.abs(calc.simplified.num), calc.simplified.den, visualStyle, "var(--result-color)")}
          </div>
        ` : ""}
      </section>
    `;
  }

  // --- SECCIÓN 3: TALLER m.c.m. Y m.c.d. ---
  function renderFactorsSection() {
    const parsed = state.factorInput
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);

    const table = U.buildFactorTable(parsed, state.factorMode);
    const visibleRows = Math.min(state.factorVisibleRows, table.rows.length);
    const isFinished = table.valid && visibleRows >= table.rows.length;

    const purposeNote =
      state.factorMode === "lcm"
        ? "<strong>¿Para qué sirve el m.c.m. en fracciones?</strong> Te da el denominador común más pequeño para sumar o restar fracciones de distinto tamaño (por ejemplo, convertir sextos y cuartos a doceavos)."
        : "<strong>¿Para qué sirve el m.c.d. en fracciones?</strong> Te da el número más grande que divide al numerador y al denominador a la vez para simplificar una fracción de un solo paso (por ejemplo, 12/16 ÷ 4 = 3/4).";
    const presets = FACTOR_PRESETS[state.factorMode];

    return `
      <section class="card">
        <div class="card-header-row">
          <div>
            <h2 class="section-title">Taller paso a paso: m.c.m. y m.c.d.</h2>
            <p class="muted" style="margin:2px 0 0;">Avanza fila por fila o revela la descomposición completa.</p>
          </div>
          <div class="mode-switch">
            <button type="button" class="btn btn-sm ${state.factorMode === "lcm" ? "btn-primary" : ""}" data-act="factor-mode" data-mode="lcm">m.c.m.</button>
            <button type="button" class="btn btn-sm ${state.factorMode === "mcd" ? "btn-primary" : ""}" data-act="factor-mode" data-mode="mcd">m.c.d.</button>
          </div>
        </div>

        <div class="feedback-box feedback-info" style="margin-top:0;margin-bottom:12px;">
          ${purposeNote}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px;">
          <input
            type="text"
            id="factor-nums-input"
            value="${state.factorInput}"
            placeholder="Ej. 8, 12, 18"
            aria-label="Números separados por comas"
            style="flex:1 1 180px;padding:9px 12px;border-radius:10px;border:1px solid var(--border);font-size:0.95rem;"
          />
          <button type="button" class="btn btn-primary btn-sm" data-act="factor-reset">Actualizar tabla</button>
        </div>

        <div class="insight-card" style="margin-bottom:12px;">
          <span class="insight-label">Ejercicios de guía · ${state.factorMode === "lcm" ? "m.c.m." : "m.c.d."}</span>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${presets.map((preset) => `<button type="button" class="btn btn-sm" data-act="factor-preset" data-nums="${preset.nums}">${preset.label}</button>`).join("")}
          </div>
        </div>

        ${table.valid ? `
          <div class="grid-2">
            <div class="insight-card">
              <span class="insight-label">Descomposición vertical</span>
              <div class="factor-table-wrap">
                <table class="factor-table">
                  <thead><tr><th>Cantidades</th><th class="prime-col">Factor primo</th></tr></thead>
                  <tbody>
                    ${table.rows.slice(0, visibleRows).map((row, index) => `
                      <tr>
                        <td><strong>${row.before.join(" &nbsp; ")}</strong>${index === visibleRows - 1 ? ` <span aria-hidden="true">→</span> ${row.after.join(" &nbsp; ")}` : ""}</td>
                        <td class="prime-col">${row.factor}</td>
                      </tr>
                    `).join("")}
                    ${isFinished && table.rows.length ? `<tr><td><strong>${table.rows[table.rows.length - 1].after.join(" &nbsp; ")}</strong></td><td class="prime-col">—</td></tr>` : ""}
                  </tbody>
                </table>
              </div>
              <div class="factor-controls">
                <button type="button" class="btn btn-primary" data-act="factor-next" ${isFinished ? "disabled" : ""}>▶ Siguiente paso</button>
                <button type="button" class="btn" data-act="factor-all" ${isFinished ? "disabled" : ""}>⚡ Ver tabla completa</button>
                <button type="button" class="btn" data-act="factor-restart">↺ Reiniciar</button>
              </div>
            </div>
            <div class="insight-card">
              <span class="insight-label">Explicación paso a paso</span>
              <div style="display:grid;gap:8px;">
                ${table.rows.slice(0, visibleRows).map((row, index) => `<div class="feedback-box feedback-info" style="margin:0;"><strong>Paso ${index + 1} · ÷ ${row.factor}</strong><br>${row.note}</div>`).join("")}
                ${isFinished ? `<div class="feedback-box feedback-ok" style="margin:0;"><strong>Resultado (${state.factorMode === "lcm" ? "m.c.m." : "m.c.d."}): ${table.result}</strong><br>${table.explanation}</div>` : `<p class="muted" style="margin:0;">${visibleRows} de ${table.rows.length} pasos visibles.</p>`}
              </div>
            </div>
          </div>
        ` : `
          <div class="feedback-box feedback-err">
            Escribe al menos dos números enteros positivos separados por comas (por ejemplo: <code>6, 8, 15</code>).
          </div>
        `}
      </section>
    `;
  }

  // --- SECCIÓN 4: RETOS TIPO GUÍA ---
  function generateChallenge(kind = state.challengeType) {
    if (kind === "equivalent") {
      const bases = [
        [3, 5, [12, 15], [15, 25], [7, 10], 1],
        [6, 12, [1, 2], [5, 8], [13, 16], 0],
        [9, 10, [16, 18], [4, 5], [18, 20], 2],
        [12, 16, [8, 15], [2, 6], [3, 4], 2],
      ];
      const pick = bases[Math.floor(Math.random() * bases.length)];
      return {
        kind: "equivalent",
        prompt: "Selecciona la fracción equivalente:",
        target: { num: pick[0], den: pick[1] },
        options: [pick[2], pick[3], pick[4]].map(([n, d]) => ({
          id: `${n}/${d}`,
          label: renderFracHtml(n, d),
          text: `${n}/${d}`,
        })),
        correctId: `${pick[pick[5] + 2][0]}/${pick[pick[5] + 2][1]}`,
        explain: `Al simplificar o amplificar ${pick[0]}/${pick[1]} se obtiene ${pick[pick[5] + 2][0]}/${pick[pick[5] + 2][1]} con el mismo valor decimal (${U.toDecimalText(pick[0], pick[1])}).`,
      };
    }

    if (kind === "sumMixed") {
      const sums = [
        [5, 2, 1, 6, "2 2/3"],
        [8, 5, 3, 8, "1 39/40"],
        [4, 3, 7, 6, "2 1/2"],
        [6, 4, 15, 3, "6 1/2"],
      ];
      const item = sums[Math.floor(Math.random() * sums.length)];
      const calc = U.operateFractions(item[0], item[1], "+", item[2], item[3]);
      const correctStr =
        calc.mixed.num === 0
          ? `${calc.mixed.whole}`
          : `${calc.mixed.whole} ${calc.mixed.num}/${calc.mixed.den}`;

      const distractors = ["1 1/2", "3 1/6", "4 3/8"]
        .filter((d) => d !== correctStr)
        .slice(0, 2);
      const all = [correctStr, ...distractors].sort(() => Math.random() - 0.5);

      return {
        kind: "sumMixed",
        prompt: "Resuelve la suma y exprésala como número mixto:",
        a: { num: item[0], den: item[1] },
        b: { num: item[2], den: item[3] },
        options: all.map((str) => ({
          id: str,
          label: `<strong>${str}</strong>`,
          text: str,
        })),
        correctId: correctStr,
        explain: `Común denominador ${calc.commonDen}: ${calc.rawNum}/${calc.commonDen} = ${calc.simplified.num}/${calc.simplified.den}, que equivale a ${correctStr}.`,
      };
    }

    // Por defecto: comparación <, >, = con respaldo decimal
    const pairs = [
      [1, 2, 3, 2, "<"],
      [3, 6, 4, 8, "="],
      [4, 5, 2, 4, ">"],
      [1, 4, 2, 3, "<"],
      [6, 4, 3, 2, "="],
    ];
    const p = pairs[Math.floor(Math.random() * pairs.length)];
    return {
      kind: "compare",
      prompt: "Compara ambas fracciones y comprueba con decimales:",
      a: { num: p[0], den: p[1] },
      b: { num: p[2], den: p[3] },
      options: [
        { id: "<", label: "<strong>&lt;</strong>", text: "<" },
        { id: "=", label: "<strong>=</strong>", text: "=" },
        { id: ">", label: "<strong>&gt;</strong>", text: ">" },
      ],
      correctId: p[4],
      explain: `${p[0]}/${p[1]} = ${U.toDecimalText(p[0], p[1])} y ${p[2]}/${p[3]} = ${U.toDecimalText(p[2], p[3])}, por lo tanto ${U.toDecimalText(p[0], p[1])} ${p[4]} ${U.toDecimalText(p[2], p[3])}.`,
    };
  }

  function renderChallengesSection(visualStyle) {
    if (!state.challenge) {
      state.challenge = generateChallenge(state.challengeType);
    }
    const ch = state.challenge;
    const isCorrect = state.selectedOption === ch.correctId;

    return `
      <section class="card">
        <div class="card-header-row">
          <div>
            <h2 class="section-title">Retos tipo guía</h2>
            <p class="muted" style="margin:2px 0 0;">Racha actual: <strong>${state.streak}</strong></p>
          </div>
          <div class="challenge-score" aria-label="Estrellas ganadas">
            <span aria-hidden="true">⭐</span>
            <span><span class="insight-label" style="margin:0;">Estrellas ganadas</span><strong>${state.score}</strong></span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${state.challengeType === "compare" ? "btn-primary" : ""}" data-act="ch-type" data-type="compare">Comparar (&lt;, &gt;, =)</button>
            <button type="button" class="btn btn-sm ${state.challengeType === "equivalent" ? "btn-primary" : ""}" data-act="ch-type" data-type="equivalent">Equivalentes</button>
            <button type="button" class="btn btn-sm ${state.challengeType === "sumMixed" ? "btn-primary" : ""}" data-act="ch-type" data-type="sumMixed">Suma a Mixta</button>
            <button type="button" class="btn btn-sm btn-soft" data-act="ch-next">🎲 Otro ejercicio</button>
          </div>
        </div>

        <p style="font-size:1rem;font-weight:700;margin:8px 0 12px;">${ch.prompt}</p>

        ${ch.kind === "equivalent" ? `
          <div class="challenge-visual" style="grid-template-columns:1fr;">
            <div class="challenge-visual__item">
              <span class="insight-label">Fracción de referencia</span>
              ${renderFracHtml(ch.target.num, ch.target.den, "var(--primary)")}
              ${renderMultiUnitsHtml(ch.target.num, ch.target.den, visualStyle, "var(--frac-a)")}
            </div>
          </div>
        ` : ch.kind === "compare" ? `
          <div class="challenge-visual">
            <div class="challenge-visual__item">
              <span class="insight-label">Fracción A</span>
              ${renderFracHtml(ch.a.num, ch.a.den, "var(--frac-a)")}
              ${renderMultiUnitsHtml(ch.a.num, ch.a.den, visualStyle, "var(--frac-a)")}
              ${state.selectedOption !== null ? `<span class="muted">Decimal: ${U.toDecimalText(ch.a.num, ch.a.den)}</span>` : ""}
            </div>
            <div class="challenge-visual__item">
              <span class="insight-label">Fracción B</span>
              ${renderFracHtml(ch.b.num, ch.b.den, "var(--frac-b)")}
              ${renderMultiUnitsHtml(ch.b.num, ch.b.den, visualStyle, "var(--frac-b)")}
              ${state.selectedOption !== null ? `<span class="muted">Decimal: ${U.toDecimalText(ch.b.num, ch.b.den)}</span>` : ""}
            </div>
          </div>
        ` : `
          <div class="visual-stage" style="justify-content:center;gap:18px;font-size:1.3rem;">
            ${renderFracHtml(ch.a.num, ch.a.den, "var(--frac-a)")} <strong>+</strong> ${renderFracHtml(ch.b.num, ch.b.den, "var(--frac-b)")} <strong>= ?</strong>
          </div>
        `}

        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
          ${ch.options
            .map((opt) => {
              const active = state.selectedOption === opt.id;
              return `<button type="button" class="btn ${active ? "btn-primary" : ""}" style="min-width:84px;" data-act="ch-answer" data-ans="${opt.id}">${opt.label}</button>`;
            })
            .join("")}
        </div>

        ${
          state.selectedOption !== null
            ? `
          <div class="feedback-box ${isCorrect ? "feedback-ok" : "feedback-err"}">
            <div><strong>${isCorrect ? "🌟 ¡Correcto!" : "💡 No exactamente. Revisa esta pista:"}</strong></div>
            <div style="margin-top:4px;">${ch.explain}</div>
            ${
              isCorrect
                ? `
              <div style="margin-top:10px;">
                <button type="button" class="btn btn-primary btn-sm" data-act="ch-next">Siguiente ejercicio →</button>
              </div>
            `
                : ""
            }
          </div>
        `
            : ""
        }
      </section>
    `;
  }

  function render(container, visualStyle) {
    let html = "";
    if (state.tab === "explore") html = renderExploreSection(visualStyle);
    else if (state.tab === "ops") html = renderOpsSection(visualStyle);
    else if (state.tab === "factors") html = renderFactorsSection();
    else html = renderChallengesSection(visualStyle);

    container.innerHTML = html;
  }

  function handleInput(target, container, visualStyle) {
    if (target.dataset.input !== "explore") return false;

    const field = target.dataset.field;
    if (field !== "expNum" && field !== "expDen") return false;
    state[field] = Number(target.value);

    const output = container.querySelector(
      field === "expNum" ? "#exp-num-val" : "#exp-den-val",
    );
    if (output) output.value = String(state[field]);

    const liveRegion = container.querySelector("#explore-live");
    if (liveRegion) liveRegion.outerHTML = renderExploreLive(visualStyle);
    return true;
  }

  function resetOperationSteps() {
    state.equalized = false;
    state.summed = false;
    state.opStep = 1;
    state.opsShake = false;
    state.opsFeedback = "";
  }

  function keepSubtractionNonNegative() {
    state.opsAdjusted = false;
    if (state.opType !== "-" || state.n1 / state.d1 >= state.n2 / state.d2) {
      return;
    }

    state.n1 = Math.ceil((state.n2 * state.d1) / state.d2);
    state.opsAdjusted = true;
  }

  function handleAction(target, container, visualStyle) {
    const act = target.dataset.act;
    if (!act) return false;

    const maxOpDen = state.advancedOps ? 12 : 8;

    if (act === "exp-num") {
      const delta = Number(target.dataset.delta || 0);
      state.expNum = Math.max(1, Math.min(24, state.expNum + delta));
    } else if (act === "exp-den") {
      const delta = Number(target.dataset.delta || 0);
      state.expDen = Math.max(2, Math.min(12, state.expDen + delta));
    } else if (act === "submult") {
      state.expSubMult = Number(target.dataset.val || 1);
    } else if (act === "op-mode") {
      state.advancedOps = target.dataset.adv === "1";
      state.d1 = Math.max(2, Math.min(maxOpDen, state.d1));
      state.d2 = Math.max(2, Math.min(maxOpDen, state.d2));
      if (!state.advancedOps) {
        state.n1 = Math.min(state.n1, state.d1 - 1);
        state.n2 = Math.min(state.n2, state.d2 - 1);
      }
      resetOperationSteps();
      keepSubtractionNonNegative();
    } else if (act === "op-n1" || act === "op-n2") {
      const isA = act === "op-n1";
      const den = isA ? state.d1 : state.d2;
      const max = state.advancedOps ? den * (isA ? 3 : 2) : den - 1;
      const key = isA ? "n1" : "n2";
      state[key] = Math.max(
        1,
        Math.min(max, state[key] + Number(target.dataset.delta || 0)),
      );
      resetOperationSteps();
      keepSubtractionNonNegative();
    } else if (act === "op-d1" || act === "op-d2") {
      const isA = act === "op-d1";
      const key = isA ? "d1" : "d2";
      const numKey = isA ? "n1" : "n2";
      state[key] = Math.max(
        2,
        Math.min(maxOpDen, state[key] + Number(target.dataset.delta || 0)),
      );
      if (!state.advancedOps) {
        state[numKey] = Math.min(state[numKey], state[key] - 1);
      } else {
        state[numKey] = Math.min(
          state[numKey],
          state[key] * (isA ? 3 : 2),
        );
      }
      resetOperationSteps();
      keepSubtractionNonNegative();
    } else if (act === "op-sign") {
      state.opType = target.dataset.sign === "-" ? "-" : "+";
      resetOperationSteps();
      keepSubtractionNonNegative();
    } else if (act === "op-equalize") {
      state.equalized = true;
      state.opStep = 2;
      const calc = U.operateFractions(
        state.n1,
        state.d1,
        state.opType,
        state.n2,
        state.d2,
      );
      state.opsFeedback = `Tamaños igualados a denominador común <strong>${calc.commonDen}</strong>: ${calc.a.eqNum}/${calc.commonDen} ${state.opType} ${calc.b.eqNum}/${calc.commonDen}.`;
      state.opsShake = false;
    } else if (act === "op-compute") {
      if (state.d1 !== state.d2 && state.opStep < 2) {
        state.opsShake = true;
        state.opsFeedback =
          `✋ Tienen distinto denominador (/${state.d1} y /${state.d2}). Primero iguala denominadores para no sumar piezas de distinto tamaño.`;
      } else {
        state.equalized = true;
        state.summed = true;
        state.opStep = 3;
        state.opsShake = false;
        state.opsFeedback =
          "Operación completada. Revisa el resultado y su desglose aritmético.";
      }
    } else if (act === "op-preset") {
      state.advancedOps = true;
      const preset = OP_PRESETS[Number(target.dataset.preset)] || OP_PRESETS[0];
      [state.n1, state.d1, state.opType, state.n2, state.d2] = preset.values;
      resetOperationSteps();
      keepSubtractionNonNegative();
    } else if (act === "op-reset") {
      resetOperationSteps();
    } else if (act === "factor-mode") {
      state.factorMode = target.dataset.mode === "mcd" ? "mcd" : "lcm";
      state.factorInput =
        state.factorMode === "mcd" ? "60, 80, 40" : "8, 12, 18";
      state.factorVisibleRows = 1;
    } else if (act === "factor-preset") {
      state.factorInput = target.dataset.nums || "8, 12, 18";
      state.factorVisibleRows = 1;
    } else if (
      act === "factor-next" ||
      act === "factor-all" ||
      act === "factor-restart" ||
      act === "factor-reset"
    ) {
      const input = container.querySelector("#factor-nums-input");
      const inputValue = input ? input.value : state.factorInput;
      const inputChanged = inputValue !== state.factorInput;
      state.factorInput = inputValue;

      const parsed = state.factorInput
        .split(",")
        .map((value) => parseInt(value.trim(), 10))
        .filter((value) => Number.isFinite(value) && value > 0);
      const table = U.buildFactorTable(parsed, state.factorMode);

      if (act === "factor-reset" || act === "factor-restart") {
        state.factorVisibleRows = Math.min(1, table.rows.length);
      } else if (act === "factor-all") {
        state.factorVisibleRows = table.rows.length;
      } else if (inputChanged) {
        state.factorVisibleRows = Math.min(1, table.rows.length);
      } else {
        state.factorVisibleRows = Math.min(
          state.factorVisibleRows + 1,
          table.rows.length,
        );
      }
    } else if (act === "ch-type") {
      state.challengeType = target.dataset.type || "compare";
      state.challenge = generateChallenge(state.challengeType);
      state.selectedOption = null;
      state.challengeSolved = false;
    } else if (act === "ch-answer") {
      const ans = target.dataset.ans;
      if (state.challengeSolved) return true;
      state.selectedOption = ans;
      const nowCorrect = ans === state.challenge.correctId;
      if (nowCorrect) {
        state.streak += 1;
        state.challengeSolved = true;
        state.score += 1;
        launchConfetti();
      } else if (!nowCorrect) {
        state.streak = 0;
      }
    } else if (act === "ch-next") {
      state.challenge = generateChallenge(state.challengeType);
      state.selectedOption = null;
      state.challengeSolved = false;
    } else {
      return false;
    }

    render(container, visualStyle);
    return true;
  }

  function launchConfetti() {
    const canvas = document.getElementById("confettiCanvas");
    const context = canvas?.getContext("2d");
    if (!canvas || !context || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const colors = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#f43f5e"];
    const pieces = Array.from({ length: 65 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height - height,
      size: Math.random() * 6 + 4,
      drift: Math.random() * 65,
      color: colors[Math.floor(Math.random() * colors.length)],
      tilt: 0,
      tiltSpeed: Math.random() * 0.07 + 0.05,
    }));

    let frame = 0;
    function draw() {
      context.clearRect(0, 0, width, height);
      pieces.forEach((piece) => {
        piece.tilt += piece.tiltSpeed;
        piece.y += (Math.cos(piece.drift) + 3 + piece.size / 2) * 0.9;
        const offset = Math.sin(piece.tilt) * 12;

        context.beginPath();
        context.lineWidth = piece.size;
        context.strokeStyle = piece.color;
        context.moveTo(piece.x + offset + piece.size / 2, piece.y);
        context.lineTo(piece.x + offset, piece.y + offset + piece.size / 2);
        context.stroke();
      });

      frame += 1;
      if (frame < 100) {
        window.requestAnimationFrame(draw);
      } else {
        context.clearRect(0, 0, width, height);
      }
    }

    draw();
  }

  return {
    state,
    render,
    handleInput,
    handleAction,
  };
})();
