window.FractionLab = (() => {
  const U = window.MathUtils;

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
    opsFeedback: "",
    opsShake: false,
    // Taller m.c.m. / m.c.d.
    factorMode: "lcm", // 'lcm' | 'mcd'
    factorInput: "8, 12, 18",
    // Retos tipo guía
    challengeType: "compare", // 'compare' | 'equivalent' | 'sumMixed'
    challenge: null,
    selectedOption: null,
    challengeSolved: false,
    streak: 0,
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
      parts.push(renderFracHtml(mixed.num, mixed.den, color));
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
    const cappedUnits = Math.min(unitsCount, 6);
    const items = [];
    let remaining = Math.max(0, numerator);

    for (let u = 0; u < cappedUnits; u += 1) {
      const take = Math.min(remaining, denominator);
      remaining -= take;
      items.push(
        renderUnitSvg(take, denominator, visualStyle, color, subDivisions),
      );
    }

    return `<div class="visual-stage">${items.join("")}</div>`;
  }

  function renderDecimalRulerHtml(value) {
    const maxScale = Math.max(2, Math.ceil(Math.abs(value) + 0.25));
    const clamped = Math.max(0, Math.min(value, maxScale));
    const pct = (clamped / maxScale) * 100;

    return `
      <div class="ruler-wrap">
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);">
          <span>0</span>
          <span>1 (entero)</span>
          <span>${maxScale}</span>
        </div>
        <div class="ruler-track">
          <div class="ruler-marker" style="left:${pct.toFixed(1)}%;"></div>
        </div>
        <div style="font-size:0.86rem;">
          <strong>Valor decimal:</strong> ${Number(value.toFixed(4))} en una escala de 0 a ${maxScale}.
        </div>
      </div>
    `;
  }

  // --- SECCIÓN 1: EXPLORAR, MIXTAS Y PUENTE DECIMAL ---
  function renderExploreSection(visualStyle) {
    const mixed = U.toMixed(state.expNum, state.expDen);
    const simp = U.simplifyFraction(state.expNum, state.expDen);
    const decText = U.toDecimalText(state.expNum, state.expDen);
    const decVal = state.expNum / state.expDen;

    return `
      <section class="card">
        <div class="card-header-row">
          <div>
            <h2 class="section-title">Explorar fracciones, mixtas y decimales</h2>
            <p class="muted" style="margin:2px 0 0;">Denominadores hasta 12 para visualizar partes, enteros y su equivalencia decimal.</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${state.expSubMult === 1 ? "btn-primary" : ""}" data-act="submult" data-val="1">Cortes ×1</button>
            <button type="button" class="btn btn-sm ${state.expSubMult === 2 ? "btn-primary" : ""}" data-act="submult" data-val="2">Equivalente ×2</button>
            <button type="button" class="btn btn-sm ${state.expSubMult === 3 ? "btn-primary" : ""}" data-act="submult" data-val="3">Equivalente ×3</button>
          </div>
        </div>

        <div class="stepper-row-2" style="margin-bottom:14px;">
          <div class="stepper-box">
            <span class="stepper-label">Numerador (partes)</span>
            <div class="stepper-controls">
              <button type="button" class="step-btn" data-act="exp-num" data-delta="-1" aria-label="Disminuir numerador">−</button>
              <span class="step-value">${state.expNum}</span>
              <button type="button" class="step-btn" data-act="exp-num" data-delta="1" aria-label="Aumentar numerador">+</button>
            </div>
          </div>

          <div class="stepper-box">
            <span class="stepper-label">Denominador (máx. 12)</span>
            <div class="stepper-controls">
              <button type="button" class="step-btn" data-act="exp-den" data-delta="-1" aria-label="Disminuir denominador">−</button>
              <span class="step-value">${state.expDen}</span>
              <button type="button" class="step-btn" data-act="exp-den" data-delta="1" aria-label="Aumentar denominador">+</button>
            </div>
          </div>
        </div>

        ${renderMultiUnitsHtml(state.expNum, state.expDen, visualStyle, "var(--frac-a)", state.expSubMult)}

        <div class="grid-3" style="margin-top:14px;">
          <div class="stepper-box">
            <span class="stepper-label">Fracción y simplificada</span>
            <div style="font-size:1.15rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              ${renderFracHtml(state.expNum, state.expDen, "var(--frac-a)")}
              <span>=</span>
              ${renderFracHtml(simp.num, simp.den, "var(--whole-color)")}
            </div>
          </div>

          <div class="stepper-box">
            <span class="stepper-label">Fracción mixta</span>
            <div style="font-size:1.15rem;">
              ${renderMixedHtml(mixed, "var(--result-color)")}
            </div>
          </div>

          <div class="stepper-box">
            <span class="stepper-label">Decimal (${state.expNum} ÷ ${state.expDen})</span>
            <div style="font-size:1.25rem;font-weight:800;color:var(--primary);">
              ${decText}
            </div>
          </div>
        </div>

        ${renderDecimalRulerHtml(decVal)}
      </section>
    `;
  }

  // --- SECCIÓN 2: SUMAS Y RESTAS (BÁSICO + AVANZADO IMPROPIAS) ---
  function renderOpsSection(visualStyle) {
    const maxNum = state.advancedOps ? 24 : 10;
    const maxDen = state.advancedOps ? 12 : 8;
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

    return `
      <section class="card ${state.opsShake ? "shake" : ""}">
        <div class="card-header-row">
          <div>
            <h2 class="section-title">Suma y resta visual de fracciones</h2>
            <p class="muted" style="margin:2px 0 0;">Iguala el tamaño de las partes antes de sumar o restar.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${!state.advancedOps ? "btn-primary" : ""}" data-act="op-mode" data-adv="0">Modo Básico</button>
            <button type="button" class="btn btn-sm ${state.advancedOps ? "btn-primary" : ""}" data-act="op-mode" data-adv="1">Modo Avanzado (Impropias)</button>
          </div>
        </div>

        <div class="grid-2">
          <div class="stepper-box">
            <span class="stepper-label">Primera fracción ${renderFracHtml(state.n1, state.d1, "var(--frac-a)")}</span>
            <div class="stepper-row-2">
              <div>
                <span class="muted" style="font-size:0.75rem;">Numerador</span>
                <div class="stepper-controls">
                  <button type="button" class="step-btn" data-act="op-n1" data-delta="-1">−</button>
                  <span class="step-value">${state.n1}</span>
                  <button type="button" class="step-btn" data-act="op-n1" data-delta="1">+</button>
                </div>
              </div>
              <div>
                <span class="muted" style="font-size:0.75rem;">Denominador</span>
                <div class="stepper-controls">
                  <button type="button" class="step-btn" data-act="op-d1" data-delta="-1">−</button>
                  <span class="step-value">${state.d1}</span>
                  <button type="button" class="step-btn" data-act="op-d1" data-delta="1">+</button>
                </div>
              </div>
            </div>
            ${renderMultiUnitsHtml(showNum1, showDen1, visualStyle, "var(--frac-a)")}
          </div>

          <div class="stepper-box">
            <span class="stepper-label">Segunda fracción ${renderFracHtml(state.n2, state.d2, "var(--frac-b)")}</span>
            <div class="stepper-row-2">
              <div>
                <span class="muted" style="font-size:0.75rem;">Numerador</span>
                <div class="stepper-controls">
                  <button type="button" class="step-btn" data-act="op-n2" data-delta="-1">−</button>
                  <span class="step-value">${state.n2}</span>
                  <button type="button" class="step-btn" data-act="op-n2" data-delta="1">+</button>
                </div>
              </div>
              <div>
                <span class="muted" style="font-size:0.75rem;">Denominador</span>
                <div class="stepper-controls">
                  <button type="button" class="step-btn" data-act="op-d2" data-delta="-1">−</button>
                  <span class="step-value">${state.d2}</span>
                  <button type="button" class="step-btn" data-act="op-d2" data-delta="1">+</button>
                </div>
              </div>
            </div>
            ${renderMultiUnitsHtml(showNum2, showDen2, visualStyle, "var(--frac-b)")}
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-sm ${state.opType === "+" ? "btn-primary" : ""}" data-act="op-sign" data-sign="+">Suma (+)</button>
          <button type="button" class="btn btn-sm ${state.opType === "-" ? "btn-primary" : ""}" data-act="op-sign" data-sign="-">Resta (−)</button>
          <button type="button" class="btn btn-sm btn-soft" data-act="op-equalize">Igualar tamaños (m.c.m. = ${calc.commonDen})</button>
          <button type="button" class="btn btn-sm btn-primary" data-act="op-compute">${state.opType === "+" ? "Sumar piezas" : "Restar piezas"}</button>
          <button type="button" class="btn btn-sm" data-act="op-preset" data-p="5/2+1/6">Ejemplo guía: 5/2 + 1/6</button>
          <button type="button" class="btn btn-sm" data-act="op-preset" data-p="8/5+3/8">Ejemplo guía: 8/5 + 3/8</button>
        </div>

        ${
          state.opsFeedback
            ? `
          <div class="feedback-box ${state.summed ? "feedback-ok" : "feedback-err"}">
            ${state.opsFeedback}
          </div>
        `
            : ""
        }

        ${
          state.summed
            ? `
          <div class="card" style="margin-top:12px;background:var(--surface-alt);">
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;font-size:1.1rem;">
              <span><strong>Resultado:</strong></span>
              ${renderFracHtml(calc.rawNum, calc.commonDen, "var(--result-color)")}
              ${
                calc.simplified.num !== calc.rawNum ||
                calc.simplified.den !== calc.commonDen
                  ? `<span>=</span>${renderFracHtml(calc.simplified.num, calc.simplified.den, "var(--whole-color)")}`
                  : ""
              }
              <span>=</span>
              ${renderMixedHtml(calc.mixed, "var(--result-color)")}
              <span class="muted">(Decimal: ${calc.decimal})</span>
            </div>
            ${renderMultiUnitsHtml(Math.max(0, calc.simplified.num), calc.simplified.den, visualStyle, "var(--result-color)")}
          </div>
        `
            : ""
        }

        <span class="hidden" data-limits="${maxNum}-${maxDen}-${sameDen ? 1 : 0}"></span>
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

    const purposeNote =
      state.factorMode === "lcm"
        ? "<strong>¿Para qué sirve el m.c.m. en fracciones?</strong> Te da el denominador común más pequeño para sumar o restar fracciones de distinto tamaño (por ejemplo, convertir sextos y cuartos a doceavos)."
        : "<strong>¿Para qué sirve el m.c.d. en fracciones?</strong> Te da el número más grande que divide al numerador y al denominador a la vez para simplificar una fracción de un solo paso (por ejemplo, 12/16 ÷ 4 = 3/4).";

    return `
      <section class="card">
        <div class="card-header-row">
          <div>
            <h2 class="section-title">Taller paso a paso: m.c.m. y m.c.d.</h2>
            <p class="muted" style="margin:2px 0 0;">Tabla vertical con factores primos y explicación fila por fila.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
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
            style="flex:1 1 180px;padding:9px 12px;border-radius:10px;border:1px solid var(--border);font-size:0.95rem;"
          />
          <button type="button" class="btn btn-sm" data-act="factor-preset" data-nums="8, 12, 18">Guía: 8, 12, 18</button>
          <button type="button" class="btn btn-sm" data-act="factor-preset" data-nums="60, 80, 40">Guía: 60, 80, 40</button>
          <button type="button" class="btn btn-sm" data-act="factor-preset" data-nums="24, 36, 45">Guía: 24, 36, 45</button>
        </div>

        ${
          table.valid
            ? `
          <div class="factor-table-wrap">
            <table class="factor-table">
              <thead>
                <tr>
                  <th>Cantidades</th>
                  <th class="prime-col">Factor</th>
                  <th>Explicación del paso</th>
                </tr>
              </thead>
              <tbody>
                ${table.rows
                  .map(
                    (r) => `
                  <tr>
                    <td><strong>${r.before.join(", ")}</strong> → ${r.after.join(", ")}</td>
                    <td class="prime-col">${r.factor}</td>
                    <td class="muted">${r.note}</td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>

          <div class="feedback-box feedback-ok" style="margin-top:12px;">
            <div><strong>Resultado (${state.factorMode === "lcm" ? "m.c.m." : "m.c.d."}): ${table.result}</strong></div>
            <div style="margin-top:4px;">${table.explanation}</div>
          </div>
        `
            : `
          <div class="feedback-box feedback-err">
            Escribe al menos dos números enteros positivos separados por comas (por ejemplo: <code>6, 8, 15</code>).
          </div>
        `
        }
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

  function renderChallengesSection() {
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
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${state.challengeType === "compare" ? "btn-primary" : ""}" data-act="ch-type" data-type="compare">Comparar (&lt;, &gt;, =)</button>
            <button type="button" class="btn btn-sm ${state.challengeType === "equivalent" ? "btn-primary" : ""}" data-act="ch-type" data-type="equivalent">Equivalentes</button>
            <button type="button" class="btn btn-sm ${state.challengeType === "sumMixed" ? "btn-primary" : ""}" data-act="ch-type" data-type="sumMixed">Suma a Mixta</button>
            <button type="button" class="btn btn-sm btn-soft" data-act="ch-next">Nuevo reto</button>
          </div>
        </div>

        <p style="font-size:1rem;font-weight:700;margin:8px 0 12px;">${ch.prompt}</p>

        <div class="visual-stage" style="justify-content:center;gap:18px;font-size:1.3rem;">
          ${
            ch.kind === "equivalent"
              ? `${renderFracHtml(ch.target.num, ch.target.den, "var(--primary)")}`
              : `${renderFracHtml(ch.a.num, ch.a.den, "var(--frac-a)")} ${ch.kind === "sumMixed" ? "<strong>+</strong>" : "<strong>?</strong>"} ${renderFracHtml(ch.b.num, ch.b.den, "var(--frac-b)")}`
          }
        </div>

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
            <div><strong>${isCorrect ? "¡Excelente respuesta!" : "Aún no coincide, revisa este paso:"}</strong></div>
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
    else html = renderChallengesSection();

    container.innerHTML = html;

    const inputEl = container.querySelector("#factor-nums-input");
    if (inputEl) {
      inputEl.addEventListener("input", (e) => {
        state.factorInput = e.target.value;
        render(container, visualStyle);
      });
    }
  }

  function handleAction(target, container, visualStyle) {
    const act = target.dataset.act;
    if (!act) return false;

    const maxOpNum = state.advancedOps ? 24 : 10;
    const maxOpDen = state.advancedOps ? 12 : 8;

    if (act === "exp-num") {
      const delta = Number(target.dataset.delta || 0);
      state.expNum = Math.max(0, Math.min(24, state.expNum + delta));
    } else if (act === "exp-den") {
      const delta = Number(target.dataset.delta || 0);
      state.expDen = Math.max(1, Math.min(12, state.expDen + delta));
    } else if (act === "submult") {
      state.expSubMult = Number(target.dataset.val || 1);
    } else if (act === "op-mode") {
      state.advancedOps = target.dataset.adv === "1";
      state.n1 = Math.min(state.n1, state.advancedOps ? 24 : 10);
      state.n2 = Math.min(state.n2, state.advancedOps ? 24 : 10);
      state.d1 = Math.min(state.d1, state.advancedOps ? 12 : 8);
      state.d2 = Math.min(state.d2, state.advancedOps ? 12 : 8);
      state.equalized = false;
      state.summed = false;
      state.opsFeedback = "";
    } else if (act === "op-n1") {
      state.n1 = Math.max(
        0,
        Math.min(maxOpNum, state.n1 + Number(target.dataset.delta || 0)),
      );
      state.summed = false;
    } else if (act === "op-d1") {
      state.d1 = Math.max(
        1,
        Math.min(maxOpDen, state.d1 + Number(target.dataset.delta || 0)),
      );
      state.equalized = false;
      state.summed = false;
    } else if (act === "op-n2") {
      state.n2 = Math.max(
        0,
        Math.min(maxOpNum, state.n2 + Number(target.dataset.delta || 0)),
      );
      state.summed = false;
    } else if (act === "op-d2") {
      state.d2 = Math.max(
        1,
        Math.min(maxOpDen, state.d2 + Number(target.dataset.delta || 0)),
      );
      state.equalized = false;
      state.summed = false;
    } else if (act === "op-sign") {
      state.opType = target.dataset.sign === "-" ? "-" : "+";
      state.summed = false;
    } else if (act === "op-equalize") {
      state.equalized = true;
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
      if (state.d1 !== state.d2 && !state.equalized) {
        state.opsShake = true;
        state.opsFeedback =
          "Primero iguala los tamaños de las partes (denominadores) para no sumar o restar piezas distintas.";
      } else {
        state.equalized = true;
        state.summed = true;
        state.opsShake = false;
        state.opsFeedback =
          "Operación completada. Revisa el resultado simplificado y su forma mixta.";
      }
    } else if (act === "op-preset") {
      state.advancedOps = true;
      if (target.dataset.p === "5/2+1/6") {
        state.n1 = 5;
        state.d1 = 2;
        state.opType = "+";
        state.n2 = 1;
        state.d2 = 6;
      } else {
        state.n1 = 8;
        state.d1 = 5;
        state.opType = "+";
        state.n2 = 3;
        state.d2 = 8;
      }
      state.equalized = false;
      state.summed = false;
      state.opsFeedback = "";
    } else if (act === "factor-mode") {
      state.factorMode = target.dataset.mode === "mcd" ? "mcd" : "lcm";
    } else if (act === "factor-preset") {
      state.factorInput = target.dataset.nums || "8, 12, 18";
    } else if (act === "ch-type") {
      state.challengeType = target.dataset.type || "compare";
      state.challenge = generateChallenge(state.challengeType);
      state.selectedOption = null;
      state.challengeSolved = false;
    } else if (act === "ch-answer") {
      const ans = target.dataset.ans;
      const prevCorrect = state.selectedOption === state.challenge.correctId;
      state.selectedOption = ans;
      const nowCorrect = ans === state.challenge.correctId;
      if (nowCorrect && !prevCorrect) {
        state.streak += 1;
        state.challengeSolved = true;
      } else if (!nowCorrect) {
        state.streak = 0;
        state.challengeSolved = false;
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

  return {
    state,
    render,
    handleAction,
  };
})();
