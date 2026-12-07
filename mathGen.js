(function (global) {
  "use strict";

  const OP_DISPLAY = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷",
  };

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function rangeForDigits(d) {
    if (d === 2) return [10, 99];
    if (d === 3) return [100, 999];
    return [0, 9];
  }

  // Evaluate AST with exact integer division and non-negative check
  function evalExpr(tokens) {
    // Shunting-yard to RPN
    const out = [];
    const ops = [];
    const prec = { "+": 1, "-": 1, "*": 2, "/": 2 };

    for (const tk of tokens) {
      if (typeof tk === "number") {
        out.push(tk);
      } else if (tk === "(") {
        ops.push(tk);
      } else if (tk === ")") {
        while (ops.length && ops[ops.length - 1] !== "(") {
          out.push(ops.pop());
        }
        if (!ops.length) return null;
        ops.pop();
      } else {
        while (
          ops.length &&
          ops[ops.length - 1] !== "(" &&
          prec[ops[ops.length - 1]] >= prec[tk]
        ) {
          out.push(ops.pop());
        }
        ops.push(tk);
      }
    }
    while (ops.length) {
      const o = ops.pop();
      if (o === "(") return null;
      out.push(o);
    }

    const st = [];
    for (const item of out) {
      if (typeof item === "number") {
        st.push(item);
      } else {
        if (st.length < 2) return null;
        const b = st.pop();
        const a = st.pop();
        let res;
        if (item === "+") res = a + b;
        else if (item === "-") {
          res = a - b;
          if (res < 0) return null;
        } else if (item === "*") {
          res = a * b;
        } else if (item === "/") {
          if (b === 0 || a % b !== 0) return null;
          res = a / b;
        }
        if (!Number.isFinite(res) || res < 0 || res > 9999) return null;
        st.push(res);
      }
    }
    return st.length === 1 ? st[0] : null;
  }

  function formatTokens(tokens, unknownIndex) {
    let opIdx = 0;
    return tokens
      .map((tk) => {
        if (typeof tk === "number") {
          const s = opIdx === unknownIndex ? "□" : String(tk);
          opIdx++;
          return s;
        }
        if (tk === "(" || tk === ")") return tk;
        return OP_DISPLAY[tk] || tk;
      })
      .join(" ")
      .replace(/\( /g, "(")
      .replace(/ \)/g, ")");
  }

  function countOperators(tokens) {
    let c = 0;
    for (const tk of tokens) {
      if (tk === "+" || tk === "-" || tk === "*" || tk === "/") c++;
    }
    return c;
  }

  function buildParenthesizedTokens(nums, chosenOps, useParens) {
    const n = nums.length;
    if (!useParens || n < 3) {
      const t = [];
      for (let i = 0; i < n; i++) {
        t.push(nums[i]);
        if (i < chosenOps.length) t.push(chosenOps[i]);
      }
      return t;
    }

    // Choose 1 or 2 valid paren spans covering 2..(n-1) operands
    const spans = [];
    if (n === 3) {
      const start = Math.random() < 0.5 ? 0 : 1;
      spans.push([start, start + 1]);
    } else {
      // n === 4
      const pattern = randInt(0, 3);
      if (pattern === 0) spans.push([0, 1]);
      else if (pattern === 1) spans.push([1, 2]);
      else if (pattern === 2) spans.push([2, 3]);
      else {
        spans.push([0, 1]);
        spans.push([2, 3]);
      }
    }

    const t = [];
    for (let i = 0; i < n; i++) {
      for (const sp of spans) {
        if (sp[0] === i) t.push("(");
      }
      t.push(nums[i]);
      for (const sp of spans) {
        if (sp[1] === i) t.push(")");
      }
      if (i < chosenOps.length) t.push(chosenOps[i]);
    }
    return t;
  }

  function generateQuestion(settings) {
    if (settings.multMode) {
      const bases = settings.multBases && settings.multBases.length ? settings.multBases : [2, 3, 4, 5];
      const a = pick(bases);
      const b = randInt(1, 10);
      return {
        text: `${a} × ${b} = ?`,
        answer: a * b,
        opCount: 1,
      };
    }

    const opCount = Math.max(2, Math.min(4, settings.opCount || 2));
    const ops = settings.ops && settings.ops.length ? settings.ops : ["+"];
    const digits = settings.digits || [1, 1, 1, 1];
    const useParens = Boolean(settings.useParens && opCount >= 3);
    const isEq = settings.qForm === "equation";

    for (let attempt = 0; attempt < 600; attempt++) {
      const nums = [];
      const chosenOps = [];
      for (let i = 0; i < opCount; i++) {
        const [lo, hi] = rangeForDigits(digits[i] || 1);
        nums.push(randInt(lo, hi));
      }
      for (let i = 0; i < opCount - 1; i++) {
        chosenOps.push(pick(ops));
      }

      // Help division succeed quickly by nudging divisor/dividend when 2 operands or right-side division
      for (let i = 0; i < chosenOps.length; i++) {
        if (chosenOps[i] === "/") {
          const [dLo, dHi] = rangeForDigits(digits[i + 1] || 1);
          const divisor = Math.max(1, randInt(Math.max(1, dLo), Math.min(dHi, 20)));
          nums[i + 1] = divisor;
          if (i === 0 && !useParens) {
            const [aLo, aHi] = rangeForDigits(digits[0] || 1);
            const maxQ = Math.floor(aHi / divisor);
            const minQ = Math.ceil(aLo / divisor);
            if (maxQ >= minQ && maxQ >= 0) {
              const q = randInt(Math.max(0, minQ), Math.min(maxQ, 99));
              nums[0] = q * divisor;
            }
          }
        }
      }

      const tokens = buildParenthesizedTokens(nums, chosenOps, useParens);
      const rhs = evalExpr(tokens);
      if (rhs === null) continue;

      if (!isEq) {
        return {
          text: `${formatTokens(tokens, -1)} = ?`,
          answer: rhs,
          opCount: countOperators(tokens),
        };
      }

      // Simple equation mode: hide one operand as □ and verify uniqueness (avoid 0 * □ or □ / 0 ambiguity)
      const unknownIdx = randInt(0, opCount - 1);
      const hiddenVal = nums[unknownIdx];
      // Test nearby values to ensure the equation uniquely determines hiddenVal
      let ambiguous = false;
      for (const probe of [hiddenVal === 0 ? 1 : 0, hiddenVal + 1]) {
        const probeNums = nums.slice();
        probeNums[unknownIdx] = probe;
        const probeTokens = buildParenthesizedTokens(probeNums, chosenOps, useParens);
        if (evalExpr(probeTokens) === rhs) {
          ambiguous = true;
          break;
        }
      }
      if (ambiguous) continue;

      return {
        text: `${formatTokens(tokens, unknownIdx)} = ${rhs}`,
        answer: hiddenVal,
        opCount: countOperators(tokens),
      };
    }

    // Safe fallback if user picked an impossible combination (e.g. 3-digit / 3-digit non-zero)
    const a = randInt(1, 9);
    const b = randInt(1, 9);
    if (isEq) {
      return { text: `${a} + □ = ${a + b}`, answer: b, opCount: 1 };
    }
    return { text: `${a} + ${b} = ?`, answer: a + b, opCount: 1 };
  }

  global.WKMathGen = { generateQuestion };
})(window);
