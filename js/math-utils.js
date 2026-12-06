window.MathUtils = (() => {
  function gcdTwo(a, b) {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y !== 0) {
      const temp = y;
      y = x % y;
      x = temp;
    }
    return x || 1;
  }

  function gcdMany(numbers) {
    if (!Array.isArray(numbers) || numbers.length === 0) return 1;
    return numbers.reduce((acc, n) => gcdTwo(acc, n));
  }

  function lcmTwo(a, b) {
    const x = Math.abs(Math.trunc(a));
    const y = Math.abs(Math.trunc(b));
    if (x === 0 || y === 0) return 0;
    return Math.abs((x / gcdTwo(x, y)) * y);
  }

  function lcmMany(numbers) {
    if (!Array.isArray(numbers) || numbers.length === 0) return 1;
    return numbers.reduce((acc, n) => lcmTwo(acc, n));
  }

  function smallestPrimeFactor(value) {
    for (let factor = 2; factor * factor <= value; factor += 1) {
      if (value % factor === 0) return factor;
    }
    return value;
  }

  function simplifyFraction(num, den) {
    if (den === 0) return { num: 0, den: 1, divisor: 1 };
    const sign = den < 0 ? -1 : 1;
    const n = num * sign;
    const d = Math.abs(den);
    if (n === 0) return { num: 0, den: d, divisor: d };
    const divisor = gcdTwo(n, d);
    return {
      num: n / divisor,
      den: d / divisor,
      divisor,
    };
  }

  function toMixed(num, den) {
    if (den === 0) return { whole: 0, num: 0, den: 1, isExactWhole: false };
    const sign = num < 0 ? -1 : 1;
    const absNum = Math.abs(num);
    const wholeAbs = Math.floor(absNum / den);
    const remAbs = absNum % den;
    return {
      whole: sign * wholeAbs,
      num: sign * remAbs,
      den,
      isExactWhole: remAbs === 0,
    };
  }

  function toDecimalText(num, den, decimals = 4) {
    if (den === 0) return "0";
    const val = num / den;
    if (Number.isInteger(val)) return String(val);
    const rounded = Number(val.toFixed(decimals));
    return String(rounded);
  }

  function buildFactorTable(rawNumbers, mode = "lcm") {
    const nums = rawNumbers
      .map((n) => Math.abs(Math.trunc(Number(n))))
      .filter((n) => Number.isFinite(n) && n > 0);

    if (nums.length < 2) {
      return {
        valid: false,
        rows: [],
        result: 1,
        factors: [],
        explanation: "",
      };
    }

    const rows = [];
    const selectedFactors = [];
    let current = [...nums];

    if (mode === "mcd") {
      while (true) {
        const commonDivisor = gcdMany(current);
        if (commonDivisor === 1) break;
        const divisor = smallestPrimeFactor(commonDivisor);

        const before = [...current];
        current = current.map((val) => val / divisor);
        selectedFactors.push(divisor);
        rows.push({
          before,
          after: [...current],
          factor: divisor,
          note: `Todos (${before.join(", ")}) son divisibles entre ${divisor}.`,
        });
      }

      const result =
        selectedFactors.length > 0
          ? selectedFactors.reduce((acc, f) => acc * f, 1)
          : 1;

      return {
        valid: true,
        mode: "mcd",
        initial: nums,
        rows,
        factors: selectedFactors,
        result,
        explanation:
          selectedFactors.length > 0
            ? `Se multiplican los factores comunes: ${selectedFactors.join(" × ")} = ${result}.`
            : `No comparten factores primos mayores a 1, por lo que el m.c.d. es 1.`,
      };
    }

    // Modo m.c.m.
    while (!current.every((val) => val === 1)) {
      const divisor = Math.min(
        ...current
          .filter((val) => val > 1)
          .map((val) => smallestPrimeFactor(val)),
      );

      const before = [...current];
      const notes = [];
      current = current.map((val) => {
        if (val > 1 && val % divisor === 0) {
          notes.push(`${val} ÷ ${divisor} = ${val / divisor}`);
          return val / divisor;
        }
        if (val === 1) {
          notes.push("1 ya llegó a 1");
        } else {
          notes.push(`${val} no es divisible entre ${divisor} (baja igual)`);
        }
        return val;
      });

      selectedFactors.push(divisor);
      rows.push({
        before,
        after: [...current],
        factor: divisor,
        note: notes.join(" · "),
      });
    }

    const result =
      selectedFactors.length > 0
        ? selectedFactors.reduce((acc, f) => acc * f, 1)
        : 1;

    return {
      valid: true,
      mode: "lcm",
      initial: nums,
      rows,
      factors: selectedFactors,
      result,
      explanation:
        selectedFactors.length > 0
          ? `Se multiplican todos los factores de la derecha: ${selectedFactors.join(" × ")} = ${result}.`
          : `El m.c.m. es ${result}.`,
    };
  }

  function operateFractions(n1, d1, op, n2, d2) {
    const commonDen = lcmTwo(d1, d2);
    const eq1 = n1 * (commonDen / d1);
    const eq2 = n2 * (commonDen / d2);
    const rawNum = op === "-" ? eq1 - eq2 : eq1 + eq2;
    const simplified = simplifyFraction(rawNum, commonDen);
    const mixed = toMixed(simplified.num, simplified.den);

    return {
      op,
      a: { num: n1, den: d1, eqNum: eq1, denCommon: commonDen },
      b: { num: n2, den: d2, eqNum: eq2, denCommon: commonDen },
      commonDen,
      rawNum,
      simplified,
      mixed,
      decimal: toDecimalText(simplified.num, simplified.den),
    };
  }

  return {
    gcdTwo,
    gcdMany,
    lcmTwo,
    lcmMany,
    simplifyFraction,
    toMixed,
    toDecimalText,
    buildFactorTable,
    operateFractions,
  };
})();
