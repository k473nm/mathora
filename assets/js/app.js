(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const number = (id) => Number($(id).value);
  const fmt = (n, digits = 4) => {
    if (!Number.isFinite(n)) return "تعریف‌نشده";
    const clean = Math.abs(n) < 1e-10 ? 0 : n;
    return Number(clean.toFixed(digits)).toString();
  };
  const fa = (n) => new Intl.NumberFormat("fa-IR").format(n);
  let toastTimer;
  function toast(message) {
    const node = $("toast");
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("show"), 2600);
  }
  function showResult(id, html, kind) {
    const el = $(id);
    el.innerHTML = html;
    el.classList.remove("result-success", "result-warning", "result-error");
    if (kind) el.classList.add(kind);
  }

  // Navigation and theme
  const titles = {
    dashboard: "نمای کلی", calculator: "ماشین‌حساب علمی", "number-theory": "ک.م.م و ب.م.م", primes: "دنیای اعداد اول", graph: "رسم نمودار تابع",
    vectors: "کارگاه بردارها", equations: "حل معادله", line: "معادله خط", tiling: "کارگاه کاشی‌کاری"
  };
  function navigate(view) {
    if (!titles[view]) return;
    document.querySelectorAll(".view").forEach((el) => el.classList.toggle("active", el.id === "view-" + view));
    document.querySelectorAll(".nav-link").forEach((el) => el.classList.toggle("active", el.dataset.view === view));
    $("pageTitle").textContent = titles[view];
    $("sidebar").classList.remove("open");
    $("menuToggle").setAttribute("aria-expanded", "false");
    if (view === "graph" && window.lastGraphFunction) drawFunction();
    if (view === "vectors") drawVectors();
    if (view === "line" && window.lastLineData) drawLine();
  }
  document.querySelectorAll("[data-view]").forEach((el) => el.addEventListener("click", () => navigate(el.dataset.view)));
  document.querySelectorAll("[data-go]").forEach((el) => el.addEventListener("click", () => navigate(el.dataset.go)));
  $("menuToggle").addEventListener("click", () => {
    const open = $("sidebar").classList.toggle("open");
    $("menuToggle").setAttribute("aria-expanded", String(open));
  });

  $("sidebarCollapse").addEventListener("click", () => {
    const collapsed = document.body.classList.toggle("sidebar-collapsed");
    $("sidebarCollapse").setAttribute("aria-expanded", String(!collapsed));
    $("sidebarCollapse").setAttribute(
      "aria-label",
      collapsed ? "باز کردن نوار کناری" : "جمع کردن نوار کناری"
    );
    $("sidebarCollapse").textContent = collapsed ? "⇥" : "⇤";
  });

  document.addEventListener("click", (event) => {
    const clickedOutside =
      !$("sidebar").contains(event.target) &&
      !$("menuToggle").contains(event.target);

    if (
      window.innerWidth <= 850 &&
      $("sidebar").classList.contains("open") &&
      clickedOutside
    ) {
      $("sidebar").classList.remove("open");
      $("menuToggle").setAttribute("aria-expanded", "false");
    }
  });
  const storedTheme = localStorage.getItem("mathora-theme");
  if (storedTheme === "light") document.documentElement.dataset.theme = "light";

  function syncThemeGlyph() {
    $("themeGlyph").textContent =
      document.documentElement.dataset.theme === "light" ? "☀" : "☾";
  }

  function redrawActiveVisualization() {
    const activeView = document.querySelector(".view.active")?.id;

    if (activeView === "view-graph" && window.lastGraphFunction) {
      drawFunction();
    } else if (activeView === "view-vectors") {
      drawVectors();
    } else if (activeView === "view-line" && window.lastLineData) {
      drawLine();
    }
  }

  function applyTheme(nextTheme) {
    const root = document.documentElement;

    root.classList.add("theme-instant");
    root.dataset.theme = nextTheme;
    syncThemeGlyph();

    try {
      localStorage.setItem("mathora-theme", nextTheme);
    } catch (error) {}

    requestAnimationFrame(() => {
      requestAnimationFrame(() => root.classList.remove("theme-instant"));
    });

    // Redraw only the visible canvas, after the new colors have painted.
    window.requestAnimationFrame(() => {
      window.setTimeout(redrawActiveVisualization, 0);
    });
  }

  syncThemeGlyph();
  $("themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
  });
  const now = new Date();
  $("todayLabel").textContent = new Intl.DateTimeFormat("fa-IR", { weekday: "long", month: "long", day: "numeric" }).format(now);

  // Safe arithmetic parser: no eval and no Function constructor.
  const functions = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    sqrt: Math.sqrt, abs: Math.abs, log: Math.log10,
    ln: Math.log, exp: Math.exp, asin: Math.asin,
    acos: Math.acos, atan: Math.atan, floor: Math.floor,
    ceil: Math.ceil, round: Math.round
  };
  function compileExpression(source, functionSet = functions) {
    let text = String(source || "").toLowerCase().replace(/×/g, "*").replace(/÷/g, "/")
      .replace(/[−–]/g, "-").replace(/π/g, "pi").replace(/\s+/g, "");
    if (!text) throw new Error("عبارت خالی است.");
    const tokens = [];
    let i = 0;
    while (i < text.length) {
      const rest = text.slice(i);
      const match = rest.match(/^(?:(\d*\.?\d+(?:e[+-]?\d+)?)|([a-z]+)|([()+\-*/^,]))/i);
      if (!match) throw new Error("نماد ناشناخته در عبارت وجود دارد: " + text[i]);
      tokens.push(match[1] || match[2] || match[3]);
      i += match[0].length;
    }
    const expanded = [];
    const isAtomEnd = (t) => t === ")" || /^(\d|x$|pi$|e$)/.test(t);
    const isAtomStart = (t) => t === "(" || /^(\d|x$|pi$|e$)/.test(t) || Object.prototype.hasOwnProperty.call(functionSet, t);
    for (let j = 0; j < tokens.length; j++) {
      const previous = tokens[j - 1], current = tokens[j];
      if (j > 0 && isAtomEnd(previous) && isAtomStart(current) && !(Object.prototype.hasOwnProperty.call(functionSet, previous) && current === "(")) expanded.push("*");
      expanded.push(current);
    }
    let p = 0;
    const peek = () => expanded[p];
    const take = () => expanded[p++];
    function primary() {
      const token = take();
      if (token === undefined) throw new Error("عبارت کامل نیست.");
      if (token === "(") {
        const value = expression();
        if (take() !== ")") throw new Error("پرانتز بسته وجود ندارد.");
        return value;
      }
      if (/^\d/.test(token)) return () => Number(token);
      if (token === "x") return (x) => x;
      if (token === "pi") return () => Math.PI;
      if (token === "e") return () => Math.E;
      if (Object.prototype.hasOwnProperty.call(functionSet, token)) {
        if (take() !== "(") throw new Error("پس از نام تابع باید پرانتز باز بیاید.");
        const arg = expression();
        if (take() !== ")") throw new Error("پرانتز تابع بسته نشده است.");
        return (x) => functionSet[token](arg(x));
      }
      throw new Error("عبارت یا تابع ناشناخته است: " + token);
    }
    function power() {
      const left = primary();
      if (peek() === "^") {
        take();
        const right = unary();
        return (x) => Math.pow(left(x), right(x));
      }
      return left;
    }
    function unary() {
      if (peek() === "+") { take(); return unary(); }
      if (peek() === "-") { take(); const value = unary(); return (x) => -value(x); }
      return power();
    }
    function term() {
      let left = unary();
      while (peek() === "*" || peek() === "/") {
        const op = take(), right = unary(), old = left;
        left = op === "*" ? (x) => old(x) * right(x) : (x) => old(x) / right(x);
      }
      return left;
    }
    function expression() {
      let left = term();
      while (peek() === "+" || peek() === "-") {
        const op = take(), right = term(), old = left;
        left = op === "+" ? (x) => old(x) + right(x) : (x) => old(x) - right(x);
      }
      return left;
    }
    const result = expression();
    if (p !== expanded.length) throw new Error("بخشی از عبارت قابل خواندن نیست.");
    return result;
  }

  // Scientific functions use degrees in the calculator and quick calculator.
  const scientificFunctions = {
    ...functions,
    sin: (value) => Math.sin(value * Math.PI / 180),
    cos: (value) => Math.cos(value * Math.PI / 180),
    tan: (value) => Math.tan(value * Math.PI / 180),
    asin: (value) => Math.asin(value) * 180 / Math.PI,
    acos: (value) => Math.acos(value) * 180 / Math.PI,
    atan: (value) => Math.atan(value) * 180 / Math.PI
  };

  // Quick calculator
  function calculateQuick() {
    try {
      const expression = $("quickInput").value.replace(/,/g, ".").trim();
      const value = compileExpression(expression, scientificFunctions)(0);

      if (!Number.isFinite(value)) {
        throw new Error("نتیجه عدد حقیقی متناهی نیست.");
      }

      $("quickResult").textContent = "= " + fmt(value, 8);
    } catch (error) {
      $("quickResult").textContent = error.message;
    }
  }

  $("quickCalculate").addEventListener("click", calculateQuick);
  $("quickInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter") calculateQuick();
  });

  document.querySelectorAll("[data-quick-insert]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = $("quickInput");
      const start = input.selectionStart;
      const end = input.selectionEnd;
      input.setRangeText(button.dataset.quickInsert, start, end, "end");
      input.focus();
    });
  });

  // Scientific calculator and number theory utilities
  function updateScientificPreview() {
    const input = $("scientificInput");
    const output = $("scientificResult");
    const expression = input.value.trim();
    output.classList.remove("result-error");

    if (!expression) {
      output.textContent = "پاسخ محاسبه اینجا نمایش داده می‌شود.";
      return;
    }

    try {
      const value = compileExpression(expression, scientificFunctions)(0);
      output.textContent = Number.isFinite(value)
        ? "≈ " + fmt(value, 10)
        : "نتیجه حقیقی و متناهی نیست.";
    } catch {
      output.textContent = "در حال تکمیل عبارت…";
    }
  }

  function calculateScientific() {
    try {
      const expression = $("scientificInput").value.trim();
      const value = compileExpression(expression, scientificFunctions)(0);
      if (!Number.isFinite(value)) throw new Error("نتیجه حقیقی و متناهی نیست.");
      $("scientificResult").textContent = "= " + fmt(value, 10);
      $("scientificResult").classList.remove("result-error");
    } catch (error) {
      $("scientificResult").textContent = error.message;
      $("scientificResult").classList.add("result-error");
    }
  }

  const scientificInput = $("scientificInput");
  $("calculatorEvaluate").addEventListener("click", calculateScientific);
  scientificInput.addEventListener("input", updateScientificPreview);
  scientificInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      calculateScientific();
    }
    if (event.key === "Escape") {
      scientificInput.value = "";
      updateScientificPreview();
    }
  });
  $("calculatorClear").addEventListener("click", () => {
    scientificInput.value = "";
    scientificInput.focus();
    updateScientificPreview();
  });
  $("calculatorKeys").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const input = scientificInput;
    const start = input.selectionStart;
    const end = input.selectionEnd;

    if (button.dataset.action === "backspace") {
      const from = start === end ? Math.max(0, start - 1) : start;
      input.setRangeText("", from, end, "end");
    } else if (button.dataset.action === "sign") {
      const selected = input.value.slice(start, end);
      if (selected) {
        input.setRangeText("(-1)*(" + selected + ")", start, end, "end");
      } else {
        const beforeCursor = input.value.slice(0, start);
        const match = beforeCursor.match(/(?:^|[+*/^(,\-])(-?(?:\d+\.?\d*|\.\d+))$/);
        if (match) {
          const token = match[1];
          const tokenStart = start - token.length;
          const replacement = token.startsWith("-") ? token.slice(1) : "-" + token;
          input.setRangeText(replacement, tokenStart, start, "end");
        } else {
          input.setRangeText("-", start, end, "end");
        }
      }
    } else if (button.dataset.key) {
      input.setRangeText(button.dataset.key, start, end, "end");
    }

    input.focus();
    updateScientificPreview();
  });
  function gcd(a,b) { while (b) [a,b] = [b,a%b]; return a; }
  $("calculateGcdLcm").addEventListener("click", () => {
    const raw = $("gcdLcmInput").value.trim();
    const values = raw.split(/[\\s,،;]+/).filter(Boolean).map(Number);
    if (values.length < 2 || values.length > 20 || values.some(n => !Number.isSafeInteger(n) || n < 1)) {
      showResult("gcdResult", "حداقل دو و حداکثر بیست عدد صحیح مثبت وارد کن.", "result-error");
      showResult("lcmResult", "ورودی معتبر نیست.", "result-error"); return;
    }
    const common = values.reduce((a,b) => gcd(a,b));
    const multiple = values.reduce((a, b) => {
      if (!Number.isFinite(a)) return Infinity;
      const next = (a / gcd(a, b)) * b;
      return Number.isSafeInteger(next) ? next : Infinity;
    }, 1);
    showResult("gcdResult", "<div class='result-main'>ب.م.م = " + fa(common) + "</div><div class='result-sub'>بزرگ‌ترین عددی که همه ورودی‌ها بر آن بخش‌پذیرند.</div>", "result-success");
    showResult("lcmResult", "<div class='result-main'>ک.م.م = " + (Number.isFinite(multiple) ? fa(multiple) : "بیش از محدوده امن محاسبه") + "</div><div class='result-sub'>کوچک‌ترین مضرب مثبت مشترک همه ورودی‌ها.</div>", Number.isFinite(multiple) ? "result-success" : "result-warning");
  });

  // Prime number tools
  function isPrime(n) {
    if (!Number.isSafeInteger(n) || n < 2) return false;
    if (n === 2 || n === 3) return true;
    if (n % 2 === 0 || n % 3 === 0) return false;
    for (let i = 5; i <= Math.sqrt(n); i += 6) if (n % i === 0 || n % (i + 2) === 0) return false;
    return true;
  }
  function factorize(n) {
    const factors = [];
    let rest = n;
    for (let p = 2; p * p <= rest; p += p === 2 ? 1 : 2) {
      if (rest % p === 0) {
        let exponent = 0;
        while (rest % p === 0) { rest /= p; exponent++; }
        factors.push({ prime: p, exponent });
      }
    }
    if (rest > 1) factors.push({ prime: rest, exponent: 1 });
    return factors;
  }
  function sieve(limit) {
    const flags = new Uint8Array(limit + 1);
    flags.fill(1);
    flags[0] = 0; flags[1] = 0;
    for (let p = 2; p * p <= limit; p++) {
      if (flags[p]) for (let m = p * p; m <= limit; m += p) flags[m] = 0;
    }
    const list = [];
    for (let n = 2; n <= limit; n++) if (flags[n]) list.push(n);
    return list;
  }
  $("checkPrime").addEventListener("click", () => {
    const n = Number($("primeInput").value);
    if (!Number.isSafeInteger(n) || n < 0 || n > 1000000000000) return showResult("primeResult", "یک عدد صحیح بین ۰ تا ۱٬۰۰۰٬۰۰۰٬۰۰۰٬۰۰۰ وارد کن.", "result-error");
    if (n < 2) return showResult("primeResult", "<div class='result-warning'>عدد " + n + " اول نیست.</div><div class='result-sub'>اعداد اول از ۲ شروع می‌شوند؛ ۱ نه اول است و نه مرکب.</div>");
    if (isPrime(n)) showResult("primeResult", "<div class='result-main'>" + n + " عددی اول است ✓</div><div class='result-sub'>تنها مقسوم‌علیه‌های مثبت آن ۱ و " + n + " هستند.</div>", "result-success");
    else {
      let divisor = 2;
      while (n % divisor !== 0) divisor++;
      showResult("primeResult", "<div class='result-main'>" + n + " عددی مرکب است</div><div class='result-sub'>" + n + " = " + divisor + " × " + (n / divisor) + "</div>", "result-warning");
    }
  });
  $("factorize").addEventListener("click", () => {
    const n = Number($("factorInput").value);
    if (!Number.isSafeInteger(n) || n < 1 || n > 1000000000000) return showResult("factorResult", "یک عدد صحیح مثبت تا ۱٬۰۰۰٬۰۰۰٬۰۰۰٬۰۰۰ وارد کن.", "result-error");
    if (n === 1) return showResult("factorResult", "<div class='result-main'>۱</div><div class='result-sub'>عدد ۱ هیچ عامل اولی ندارد.</div>");
    const factors = factorize(n);
    const formula = factors.map((f) => f.prime + (f.exponent > 1 ? "<sup>" + f.exponent + "</sup>" : "")).join(" × ");
    showResult("factorResult", "<div class='result-main'>" + n + " = " + formula + "</div><div class='result-sub'>تجزیه به عوامل اول به‌صورت یکتا است.</div>", "result-success");
  });
  $("generatePrimes").addEventListener("click", () => {
    const lower = Number($("primeStart").value);
    const limit = Number($("primeLimit").value);
    if (!Number.isInteger(lower) || !Number.isInteger(limit) || lower < 2 || limit > 20000 || lower > limit) {
      return toast("کران‌ها باید صحیح باشند؛ ۲ ≤ کران پایین ≤ کران بالا ≤ ۲۰٬۰۰۰.");
    }
    const list = sieve(limit).filter((prime) => prime >= lower);
    $("primeStats").innerHTML = "<div><strong>" + fa(list.length) + "</strong><span>تعداد اعداد اول</span></div><div><strong>" + fa(list[list.length - 1] || 0) + "</strong><span>بزرگ‌ترین عدد اول</span></div><div><strong>" + fa(lower) + " تا " + fa(limit) + "</strong><span>بازه بررسی</span></div>";
    $("primeOutput").innerHTML = list.map((n) => "<span class='prime-chip'>" + n + "</span>").join("");
  });

  // Canvas helpers
  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(260, rect.width || 600), height = Math.max(220, rect.height || 320);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }
  function palette() {
    const light = document.documentElement.dataset.theme === "light";
    return { grid: light ? "rgba(60,85,125,.13)" : "rgba(146,174,214,.12)", axis: light ? "#71809a" : "#8fa4c2", text: light ? "#66758d" : "#98aac4", bg: light ? "#f8faff" : "#121f34" };
  }
  function drawAxes(ctx, w, h, bounds) {
    const c = palette(), left = 42, right = 14, top = 14, bottom = 28;
    const px = (x) => left + (x - bounds.xMin) / (bounds.xMax - bounds.xMin) * (w - left - right);
    const py = (y) => top + (bounds.yMax - y) / (bounds.yMax - bounds.yMin) * (h - top - bottom);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = c.bg; ctx.fillRect(0, 0, w, h);
    ctx.font = "10px Tahoma"; ctx.lineWidth = 1;
    const xStep = niceStep(bounds.xMax - bounds.xMin), yStep = niceStep(bounds.yMax - bounds.yMin);
    ctx.strokeStyle = c.grid; ctx.fillStyle = c.text;
    for (let x = Math.ceil(bounds.xMin / xStep) * xStep; x <= bounds.xMax; x += xStep) {
      const X = px(x); ctx.beginPath(); ctx.moveTo(X, top); ctx.lineTo(X, h - bottom); ctx.stroke();
      if (Math.abs(x) > 1e-8) ctx.fillText(fmt(x, 2), X - 8, h - 9);
    }
    for (let y = Math.ceil(bounds.yMin / yStep) * yStep; y <= bounds.yMax; y += yStep) {
      const Y = py(y); ctx.beginPath(); ctx.moveTo(left, Y); ctx.lineTo(w - right, Y); ctx.stroke();
      if (Math.abs(y) > 1e-8) ctx.fillText(fmt(y, 2), 5, Y - 3);
    }
    ctx.strokeStyle = c.axis; ctx.lineWidth = 1.4;
    if (bounds.yMin <= 0 && bounds.yMax >= 0) { ctx.beginPath(); ctx.moveTo(left, py(0)); ctx.lineTo(w - right, py(0)); ctx.stroke(); }
    if (bounds.xMin <= 0 && bounds.xMax >= 0) { ctx.beginPath(); ctx.moveTo(px(0), top); ctx.lineTo(px(0), h - bottom); ctx.stroke(); }
    return { px, py, plotWidth: w - left - right, plotHeight: h - top - bottom };
  }
  function niceStep(range) {
    const rough = range / 8;
    const power = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-8))));
    const scaled = rough / power;
    return (scaled < 1.5 ? 1 : scaled < 3.5 ? 2 : scaled < 7.5 ? 5 : 10) * power;
  }

  // Function plotter
  window.lastGraphFunction = false;
  function drawFunction() {
    const canvas = $("functionCanvas");
    const xMin = number("xMin"), xMax = number("xMax");
    if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMin >= xMax) return toast("بازه محور x معتبر نیست.");
    try {
      const fn = compileExpression($("functionInput").value);
      const values = [];
      const samples = 1000;
      for (let i = 0; i <= samples; i++) {
        const x = xMin + (xMax - xMin) * i / samples;
        const y = fn(x);
        values.push(Number.isFinite(y) && Math.abs(y) < 1e5 ? y : NaN);
      }
      const finite = values.filter(Number.isFinite).sort((a, b) => a - b);
      if (!finite.length) throw new Error("در این بازه مقدار حقیقی قابل رسم پیدا نشد.");
      const low = finite[Math.floor((finite.length - 1) * .03)];
      const high = finite[Math.floor((finite.length - 1) * .97)];
      let yMin = low, yMax = high;
      if (Math.abs(yMax - yMin) < 1e-8) { yMin -= 1; yMax += 1; }
      const pad = (yMax - yMin) * .12; yMin -= pad; yMax += pad;
      if (yMin === yMax) { yMin -= 1; yMax += 1; }
      const { ctx, width, height } = setupCanvas(canvas);
      const map = drawAxes(ctx, width, height, { xMin, xMax, yMin, yMax });
      ctx.strokeStyle = "#56dce9"; ctx.lineWidth = 2.4; ctx.shadowColor = "rgba(77,228,244,.35)"; ctx.shadowBlur = 7;
      ctx.beginPath();
      let active = false, previousY = null;
      values.forEach((y, index) => {
        if (!Number.isFinite(y) || y < yMin - (yMax - yMin) || y > yMax + (yMax - yMin)) { active = false; previousY = null; return; }
        const x = xMin + (xMax - xMin) * index / samples;
        const X = map.px(x), Y = map.py(y);
        if (!active || (previousY !== null && Math.abs(Y - previousY) > map.plotHeight * .42)) ctx.moveTo(X, Y);
        else ctx.lineTo(X, Y);
        active = true; previousY = Y;
      });
      ctx.stroke(); ctx.shadowBlur = 0;
      $("graphMessage").classList.add("hidden");
      $("graphStatus").textContent = "y = " + $("functionInput").value + "   ·   بازه x: " + fmt(xMin, 2) + " تا " + fmt(xMax, 2);
      window.lastGraphFunction = true;
    } catch (error) {
      $("graphMessage").textContent = error.message;
      $("graphMessage").classList.remove("hidden");
      $("graphStatus").textContent = "عبارت تابع نیاز به اصلاح دارد.";
    }
  }
  $("plotFunction").addEventListener("click", drawFunction);
  $("functionInput").addEventListener("keydown", (e) => { if (e.key === "Enter") drawFunction(); });
  document.querySelectorAll("[data-function]").forEach((btn) => btn.addEventListener("click", () => { $("functionInput").value = btn.dataset.function; drawFunction(); }));

  // Vector plotter
  function drawArrow(ctx, x1, y1, x2, y2, color, label) {
    const angle = Math.atan2(y2 - y1, x2 - x1), head = 9;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
    ctx.closePath(); ctx.fill();
    ctx.font = "bold 12px Tahoma"; ctx.fillText(label, x2 + 7, y2 - 7);
  }
  function drawVectors() {
    const ax = number("ax"), ay = number("ay"), bx = number("bx"), by = number("by");
    if (![ax, ay, bx, by].every(Number.isFinite)) return;
    const rx = ax + bx, ry = ay + by, mag = Math.hypot(rx, ry), angle = mag < 1e-12 ? NaN : (Math.atan2(ry, rx) * 180 / Math.PI + 360) % 360;
    $("vectorResults").innerHTML = "<div><span>A + B</span><strong>(" + fmt(rx) + ", " + fmt(ry) + ")</strong></div><div><span>اندازه برآیند</span><strong>" + fmt(mag) + "</strong></div><div><span>زاویه با محور x</span><strong>" + fmt(angle, 2) + "°</strong></div>";
    const { ctx, width, height } = setupCanvas($("vectorCanvas"));
    const max = Math.max(5, Math.abs(ax), Math.abs(ay), Math.abs(bx), Math.abs(by), Math.abs(rx), Math.abs(ry)) * 1.25;
    const scale = Math.min((width - 65) / (2 * max), (height - 55) / (2 * max));
    const ox = width / 2, oy = height / 2, X = (x) => ox + x * scale, Y = (y) => oy - y * scale;
    const c = palette(); ctx.fillStyle = c.bg; ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = c.grid; ctx.lineWidth = 1;
    for (let k = -Math.floor(max); k <= Math.floor(max); k++) { ctx.beginPath(); ctx.moveTo(X(k), 10); ctx.lineTo(X(k), height - 12); ctx.stroke(); ctx.beginPath(); ctx.moveTo(12, Y(k)); ctx.lineTo(width - 12, Y(k)); ctx.stroke(); }
    ctx.strokeStyle = c.axis; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(12, oy); ctx.lineTo(width - 12, oy); ctx.moveTo(ox, 10); ctx.lineTo(ox, height - 12); ctx.stroke();
    drawArrow(ctx, ox, oy, X(ax), Y(ay), "#50dbea", "A");
    drawArrow(ctx, ox, oy, X(bx), Y(by), "#b28aff", "B");
    drawArrow(ctx, ox, oy, X(rx), Y(ry), "#ffb76b", "R");
    ctx.fillStyle = c.text; ctx.font = "10px Tahoma"; ctx.fillText("x", width - 18, oy - 8); ctx.fillText("y", ox + 8, 15);
  }
  $("drawVectors").addEventListener("click", drawVectors);
  ["ax", "ay", "bx", "by"].forEach((id) => $(id).addEventListener("change", drawVectors));

  // Equation solvers
  $("solveLinear").addEventListener("click", () => {
    const a = number("linearA"), b = number("linearB"), c = number("linearC");
    if (![a, b, c].every(Number.isFinite)) return showResult("linearResult", "همه ضرایب باید عدد معتبر باشند.", "result-error");
    if (Math.abs(a) < 1e-12) {
      if (Math.abs(b - c) < 1e-12) return showResult("linearResult", "<div class='result-warning'>بی‌نهایت جواب</div><div class='result-sub'>دو طرف معادله یکسان‌اند و هر عدد حقیقی جواب است.</div>");
      return showResult("linearResult", "<div class='result-warning'>بدون جواب</div><div class='result-sub'>ضریب x صفر است اما دو طرف معادله برابر نیستند.</div>");
    }
    const x = (c - b) / a;
    showResult("linearResult", "<div class='result-main'>x = " + fmt(x, 8) + "</div><div class='result-sub'>" + fmt(a) + "x + " + fmt(b) + " = " + fmt(c) + "</div>", "result-success");
  });
  $("solveQuadratic").addEventListener("click", () => {
    const a = number("quadA"), b = number("quadB"), c = number("quadC");
    if (![a, b, c].every(Number.isFinite)) return showResult("quadraticResult", "ضرایب را به‌درستی وارد کن.", "result-error");
    if (Math.abs(a) < 1e-12) {
      if (Math.abs(b) < 1e-12) return showResult("quadraticResult", Math.abs(c) < 1e-12 ? "هر عدد حقیقی جواب است." : "این معادله جواب ندارد.", "result-warning");
      const x = -c / b;
      return showResult("quadraticResult", "<div class='result-main'>x = " + fmt(x) + "</div><div class='result-sub'>چون a = ۰ است، معادله در واقع خطی است.</div>", "result-success");
    }
    const delta = b * b - 4 * a * c;
    let html = "<div class='result-sub'>ممیّز: Δ = b² − 4ac = " + fmt(delta) + "</div>";
    if (delta > 1e-12) {
      const x1 = (-b + Math.sqrt(delta)) / (2 * a), x2 = (-b - Math.sqrt(delta)) / (2 * a);
      html += "<div class='result-main'>x₁ = " + fmt(x1, 8) + "</div><div class='result-main'>x₂ = " + fmt(x2, 8) + "</div><div class='result-sub'>دو ریشه حقیقی متمایز</div>";
    } else if (Math.abs(delta) <= 1e-12) {
      html += "<div class='result-main'>x = " + fmt(-b / (2 * a), 8) + "</div><div class='result-sub'>یک ریشه حقیقی مضاعف</div>";
    } else {
      const real = -b / (2 * a), imaginary = Math.sqrt(-delta) / (2 * Math.abs(a));
      html += "<div class='result-main'>" + fmt(real, 6) + " ± " + fmt(imaginary, 6) + "i</div><div class='result-sub'>ریشه حقیقی ندارد؛ دو ریشه مختلط مزدوج دارد.</div>";
    }
    showResult("quadraticResult", html, delta >= 0 ? "result-success" : "result-warning");
  });

  // Line equation and plot
  window.lastLineData = false;
  function drawLine() {
    const d = window.lastLineData;
    if (!d) return;
    const { ctx, width, height } = setupCanvas($("lineCanvas"));
    const xMin = Math.min(d.x1, d.x2, -5) - 2, xMax = Math.max(d.x1, d.x2, 5) + 2;
    const yAt = (x) => d.vertical ? 0 : d.m * x + d.b;
    let y1 = d.vertical ? Math.min(d.y1, d.y2, -5) - 2 : yAt(xMin);
    let y2 = d.vertical ? Math.max(d.y1, d.y2, 5) + 2 : yAt(xMax);
    const yMin = Math.min(y1, y2, d.y1, d.y2, -5) - 2, yMax = Math.max(y1, y2, d.y1, d.y2, 5) + 2;
    const map = drawAxes(ctx, width, height, { xMin, xMax, yMin, yMax });
    ctx.strokeStyle = "#52dce9"; ctx.lineWidth = 2.5; ctx.beginPath();
    if (d.vertical) { ctx.moveTo(map.px(d.x1), 15); ctx.lineTo(map.px(d.x1), height - 28); }
    else { ctx.moveTo(map.px(xMin), map.py(yAt(xMin))); ctx.lineTo(map.px(xMax), map.py(yAt(xMax))); }
    ctx.stroke();
    ctx.fillStyle = "#b28aff";
    [[d.x1, d.y1], [d.x2, d.y2]].forEach((p) => { ctx.beginPath(); ctx.arc(map.px(p[0]), map.py(p[1]), 5, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = palette().text; ctx.font = "10px Tahoma"; ctx.fillText("A", map.px(d.x1) + 8, map.py(d.y1) - 8); ctx.fillText("B", map.px(d.x2) + 8, map.py(d.y2) - 8);
  }
  $("calculateLine").addEventListener("click", () => {
    const x1 = number("x1"), y1 = number("y1"), x2 = number("x2"), y2 = number("y2");
    if (![x1, y1, x2, y2].every(Number.isFinite)) return showResult("lineResult", "مختصات هر دو نقطه را وارد کن.", "result-error");
    if (Math.abs(x1 - x2) < 1e-12 && Math.abs(y1 - y2) < 1e-12) return showResult("lineResult", "دو نقطه یکسان‌اند؛ از یک نقطه به‌تنهایی یک خط یکتا تعیین نمی‌شود.", "result-warning");
    const vertical = Math.abs(x1 - x2) < 1e-12;
    const m = vertical ? Infinity : (y2 - y1) / (x2 - x1);
    const b = vertical ? NaN : y1 - m * x1;
    window.lastLineData = { x1, y1, x2, y2, m, b, vertical };
    const equation = vertical ? "x = " + fmt(x1) : "y = " + fmt(m) + "x " + (b < 0 ? "− " + fmt(Math.abs(b)) : "+ " + fmt(b));
    $("lineEquationDisplay").textContent = equation;
    const slopeText = vertical ? "شیب تعریف‌نشده است (خط قائم)." : "شیب خط: m = " + fmt(m, 8);
    showResult("lineResult", "<div class='result-main'>" + equation + "</div><div class='result-sub'>" + slopeText + "</div><div class='result-sub'>خط از نقاط (" + fmt(x1) + "، " + fmt(y1) + ") و (" + fmt(x2) + "، " + fmt(y2) + ") می‌گذرد.</div>", "result-success");
    drawLine();
  });
  ["x1", "y1", "x2", "y2"].forEach((id) => $(id).addEventListener("change", () => { if (window.lastLineData) $("calculateLine").click(); }));

  // Tiling workbench
  const shapeMeta = {
    triangle: { name: "مثلث متساوی‌الاضلاع", sides: 3, angle: 60 },
    square: { name: "مربع", sides: 4, angle: 90 },
    rectangle: { name: "مستطیل", sides: 4, angle: 90 },
    pentagon: { name: "پنج‌ضلعی منتظم", sides: 5, angle: 108 },
    hexagon: { name: "شش‌ضلعی منتظم", sides: 6, angle: 120 },
    octagon: { name: "هشت‌ضلعی منتظم", sides: 8, angle: 135 },
    custom: { name: "چندضلعی منتظم دلخواه", sides: 7, angle: 0 }
  };
  const tileColors = ["#4edce9", "#a988ff", "#ff8fc1", "#ffbd72"];
  function rowIndex() {
    document.querySelectorAll(".tile-row").forEach((row, i) => {
      row.querySelector(".row-index").textContent = fa(i + 1);
      const title = row.querySelector(".tile-row-head strong");
      title.childNodes[title.childNodes.length - 1].textContent = i === 0 ? " شکل اصلی" : " شکل مکمل " + fa(i);
      const remove = row.querySelector(".remove-tile");
      if (remove) remove.classList.toggle("hidden", i === 0);
    });
  }
  function updateTileRow(row, resetAngle) {
    const shape = row.querySelector(".tile-shape").value;
    const meta = shapeMeta[shape];
    row.querySelector(".field-sides").classList.toggle("hidden", shape !== "custom");
    row.querySelector(".field-width").classList.toggle("hidden", shape !== "rectangle");
    if (resetAngle) {
      let sides = meta.sides;
      if (shape === "custom") sides = Math.max(3, Math.min(12, Number(row.querySelector(".tile-sides").value) || 7));
      row.querySelector(".tile-angle").value = shape === "custom" ? fmt(180 * (sides - 2) / sides, 4) : meta.angle;
    }
  }
  $("tileRows").addEventListener("change", (event) => {
    const row = event.target.closest(".tile-row");
    if (!row) return;
    if (event.target.classList.contains("tile-shape") || event.target.classList.contains("tile-sides")) updateTileRow(row, true);
    validateTiles(false);
  });
  $("tileRows").addEventListener("input", (event) => { if (event.target.matches("input")) validateTiles(false); });
  $("tileRows").addEventListener("click", (event) => {
    const remove = event.target.closest(".remove-tile");
    if (remove) { remove.closest(".tile-row").remove(); rowIndex(); validateTiles(false); }
  });
  $("addTile").addEventListener("click", () => {
    const extras = document.querySelectorAll(".tile-row").length - 1;
    if (extras >= 3) return toast("حداکثر سه شکل مکمل می‌توانی اضافه کنی.");
    const row = document.createElement("div");
    row.className = "tile-row";
    row.dataset.tileRow = "extra";
    row.innerHTML = "<div class='tile-row-head'><strong><span class='row-index'></span> شکل مکمل</strong><button class='remove-tile' type='button' aria-label='حذف شکل'>×</button></div><div class='tile-fields'><div class='field-grow'><label>نوع شکل</label><select class='tile-shape'><option value='triangle'>مثلث متساوی‌الاضلاع</option><option value='square'>مربع</option><option value='rectangle'>مستطیل</option><option value='pentagon'>پنج‌ضلعی منتظم</option><option value='hexagon'>شش‌ضلعی منتظم</option><option value='octagon'>هشت‌ضلعی منتظم</option><option value='custom'>چندضلعی منتظم دلخواه</option></select></div><div><label>طول ضلع</label><input class='tile-size' type='number' inputmode='decimal' min='1' max='200' value='60'></div><div class='field-angle'><label>زاویه داخلی (درجه)</label><input class='tile-angle' type='number' inputmode='decimal' min='1' max='179' value='60'></div><div><label>تعداد در رأس</label><input class='tile-count' type='number' inputmode='numeric' min='1' max='12' value='1'></div><div class='field-sides hidden'><label>تعداد ضلع</label><input class='tile-sides' type='number' inputmode='numeric' min='3' max='12' value='7'></div><div class='field-width hidden'><label>عرض</label><input class='tile-width' type='number' inputmode='decimal' min='1' max='200' value='80'></div></div>";
    $("tileRows").appendChild(row); updateTileRow(row, true); rowIndex(); validateTiles(false);
  });
  function collectTiles() {
    return Array.from(document.querySelectorAll(".tile-row")).map((row, index) => {
      const shape = row.querySelector(".tile-shape").value, meta = shapeMeta[shape];
      const n = shape === "custom" ? Number(row.querySelector(".tile-sides").value) : meta.sides;
      return {
        shape, name: meta.name, n, size: Number(row.querySelector(".tile-size").value),
        width: Number(row.querySelector(".tile-width").value), angle: Number(row.querySelector(".tile-angle").value),
        count: Number(row.querySelector(".tile-count").value), color: tileColors[index % tileColors.length]
      };
    });
  }
  function validateTiles(showToast) {
    const tiles = collectTiles();
    const validFields = tiles.every((t) => Number.isFinite(t.size) && t.size > 0 && t.size <= 200 &&
      Number.isInteger(t.count) && t.count >= 1 && t.count <= 12 && Number.isFinite(t.angle) && t.angle > 0 && t.angle < 180 &&
      Number.isInteger(t.n) && t.n >= 3 && t.n <= 12 && (t.shape !== "rectangle" || (Number.isFinite(t.width) && t.width > 0 && t.width <= 200)));
    const mismatched = tiles.find((t) => t.shape !== "rectangle" && Math.abs(t.angle - (180 * (t.n - 2) / t.n)) > .05);
    const total = tiles.reduce((sum, t) => sum + t.angle * t.count, 0);
    const box = $("tilingValidation");
    box.classList.remove("good", "bad");
    if (!validFields) { box.textContent = "اندازه‌ها، زاویه‌ها، تعداد ضلع‌ها و تعداد تکرارها را بررسی کن."; box.classList.add("bad"); return false; }
    if (mismatched) { box.textContent = "زاویه داخلی " + mismatched.name + " باید " + fmt(180 * (mismatched.n - 2) / mismatched.n, 2) + " درجه باشد. زاویه واردشده با این چندضلعی منتظم سازگار نیست."; box.classList.add("bad"); return false; }
    if (Math.abs(total - 360) < .05) {
      box.textContent = "عالی! مجموع زاویه‌های دور رأس برابر ۳۶۰ درجه است. ترکیب برای ساخت آرایش رأسی مناسب است.";
      box.classList.add("good"); return true;
    }
    box.textContent = "مجموع زاویه‌ها: " + fmt(total, 2) + "°؛ برای پر شدن یک دور کامل باید به ۳۶۰° برسد. اختلاف: " + fmt(360 - total, 2) + "°.";
    box.classList.add("bad");
    if (showToast) toast("زاویه‌ها هنوز یک دور کامل ۳۶۰ درجه را تشکیل نمی‌دهند.");
    return false;
  }
  function polygonPoints(tile) {
    if (tile.shape === "rectangle") return [[0, 0], [tile.size, 0], [tile.size, tile.width], [0, tile.width]];
    const n = tile.n, turn = 2 * Math.PI / n;
    const pts = [[0, 0]];
    let x = 0, y = 0, direction = 0;
    for (let i = 0; i < n - 1; i++) {
      x += tile.size * Math.cos(direction); y += tile.size * Math.sin(direction);
      pts.push([x, y]); direction += turn;
    }
    return pts;
  }
  function generateTiling() {
    document.querySelectorAll("[data-tiling-preset]").forEach((button) => {
      button.classList.remove("active");
      button.setAttribute("aria-pressed", "false");
    });
    if (document.querySelectorAll(".tile-row").length < 2) return toast("شکل اصلی و حداقل یک شکل مکمل لازم است.");
    if (!validateTiles(true)) return;
    const tiles = collectTiles();
    const instances = [];
    let angle = 0;
    tiles.forEach((tile) => {
      const pts = polygonPoints(tile);
      for (let k = 0; k < tile.count; k++) {
        const rad = angle * Math.PI / 180, cos = Math.cos(rad), sin = Math.sin(rad);
        const rotated = pts.map((p) => [p[0] * cos - p[1] * sin, p[0] * sin + p[1] * cos]);
        instances.push({ points: rotated, color: tile.color, name: tile.name });
        angle += tile.angle;
      }
    });
    const all = instances.flatMap((item) => item.points);
    let minX = Math.min(...all.map((p) => p[0])), maxX = Math.max(...all.map((p) => p[0]));
    let minY = Math.min(...all.map((p) => p[1])), maxY = Math.max(...all.map((p) => p[1]));
    if (maxX - minX < 1) maxX = minX + 1;
    if (maxY - minY < 1) maxY = minY + 1;
    const pad = 45, size = 500, scale = Math.min((size - pad * 2) / (maxX - minX), (size - pad * 2) / (maxY - minY));
    const offsetX = (size - (maxX - minX) * scale) / 2 - minX * scale;
    const offsetY = (size - (maxY - minY) * scale) / 2 - minY * scale;
    const shapes = instances.map((item) => {
      const points = item.points.map((p) => (offsetX + p[0] * scale).toFixed(2) + "," + (offsetY + p[1] * scale).toFixed(2)).join(" ");
      return "<polygon points='" + points + "' fill='" + item.color + "' fill-opacity='.78' stroke='#ffffff' stroke-opacity='.9' stroke-width='2.2' stroke-linejoin='round'><title>" + item.name + "</title></polygon>";
    }).join("");
    const decoration = "<circle cx='" + offsetX.toFixed(2) + "' cy='" + offsetY.toFixed(2) + "' r='5' fill='#fff' stroke='#0b1020' stroke-width='2'/>";
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 500 500' role='img' aria-label='الگوی کاشی‌کاری هندسی'><defs><radialGradient id='glow'><stop offset='0' stop-color='#fff' stop-opacity='.22'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient></defs><rect width='500' height='500' fill='transparent'/><circle cx='250' cy='250' r='220' fill='url(#glow)'/>" + shapes + decoration + "</svg>";
    $("mosaicStage").innerHTML = svg;
    const description = tiles.map((t) => t.count + " × " + t.name + " (" + fmt(t.angle, 2) + "°)").join("  +  ");
    $("mosaicCaption").textContent = description + "  =  ۳۶۰ درجه · الگوی رأسی ساخته شد.";
    toast("الگوی هندسی ساخته شد.");
  }
  $("generateTiling").addEventListener("click", generateTiling);
  $("resetTiling").addEventListener("click", () => {
    const rows = $("tileRows");
    rows.innerHTML = rows.children[0].outerHTML + rows.children[1].outerHTML;
    const extras = rows.querySelectorAll(".tile-row");
    extras[0].querySelector(".tile-shape").value = "square";
    extras[0].querySelector(".tile-size").value = 60;
    extras[0].querySelector(".tile-angle").value = 90;
    extras[0].querySelector(".tile-count").value = 2;
    extras[1].querySelector(".tile-shape").value = "triangle";
    extras[1].querySelector(".tile-angle").value = 60;
    extras[1].querySelector(".tile-count").value = 3;
    extras[1].querySelector(".tile-size").value = 60;
    extras.forEach((r) => updateTileRow(r, false));
    rowIndex(); generateTiling();
  });
  $("exportTiling").addEventListener("click", () => {
    const svg = $("mosaicStage").querySelector("svg");
    if (!svg) return toast("ابتدا یک الگو بساز.");
    const source = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 1200;
      const ctx = canvas.getContext("2d"); ctx.drawImage(img, 0, 0, 1200, 1200);
      URL.revokeObjectURL(url);
      canvas.toBlob((png) => {
        if (!png) return toast("ذخیره تصویر ممکن نشد.");
        const a = document.createElement("a"); a.href = URL.createObjectURL(png); a.download = "parametr-mosaic.png"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      }, "image/png");
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast("ساخت تصویر خروجی ناموفق بود."); };
    img.src = url;
  });


  function renderPresetTiling(kind) {
    const presets = {
      square: {
        title: "شبکه منظم مربع‌ها", width: 120, height: 120,
        pattern: "<rect width='120' height='120' fill='#142b48' stroke='#55e5f2' stroke-width='3'/><path d='M60 0V120 M0 60H120' stroke='#9c8cff' stroke-width='2' opacity='.9'/>"
      },
      triangle: {
        title: "کاشی‌کاری مثلثی", width: 120, height: 103.923,
        pattern: "<rect width='120' height='103.923' fill='#173b55'/><path d='M0 0H120M0 51.961H120M0 103.923H120M0 0L60 103.923L120 0M-60 0L0 103.923L60 0L120 103.923L180 0' fill='none' stroke='#55e5f2' stroke-width='2.5'/>"
      },
      hexagon: {
        title: "شبکه لانه‌زنبوری شش‌ضلعی", width: 155.885, height: 135,
        pattern: "<path d='M38.971 -11.25L77.942 11.25V56.25L38.971 78.75L0 56.25V11.25Z M116.913 -11.25L155.884 11.25V56.25L116.913 78.75L77.942 56.25V11.25Z M0 56.25L38.971 78.75V123.75L0 146.25L-38.971 123.75V78.75Z M77.942 56.25L116.913 78.75V123.75L77.942 146.25L38.971 123.75V78.75Z' fill='#173b55' stroke='#55e5f2' stroke-width='2.5'/>"
      }
    };
    const preset = presets[kind];
    if (!preset) return;

    let tileMarkup;

    if (kind === "hexagon") {
      const hexagons = [];

      for (let row = -1; row < 12; row++) {
        const centerY = 33.75 + row * 67.5;
        const rowOffset = row % 2 === 0 ? 38.971 : 0;

        for (let column = -1; column < 12; column++) {
          const centerX = rowOffset + column * 77.942;
          const points = Array.from({ length: 6 }, (_, index) => {
            const angle = (-90 + index * 60) * Math.PI / 180;
            const x = centerX + 45 * Math.cos(angle);
            const y = centerY + 45 * Math.sin(angle);
            return x.toFixed(2) + "," + y.toFixed(2);
          }).join(" ");
          const fill = (row + column) % 2 === 0 ? "#173b55" : "#24486a";

          hexagons.push(
            "<polygon points='" + points + "' fill='" + fill + "' stroke='#55e5f2' stroke-width='2.5'/>"
          );
        }
      }

      tileMarkup = hexagons.join("");
    } else {
      tileMarkup = "<defs><pattern id='tilePattern' width='" + preset.width + "' height='" + preset.height + "' patternUnits='userSpaceOnUse'>" +
        preset.pattern + "</pattern></defs><rect width='600' height='600' fill='url(#tilePattern)'/>";
    }

    const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600' role='img' aria-label='" + preset.title + "'>" +
      "<defs><radialGradient id='mosaicGlow'><stop offset='0' stop-color='#315d85' stop-opacity='.35'/><stop offset='1' stop-color='#0b1020' stop-opacity='0'/></radialGradient></defs>" +
      "<rect width='600' height='600' fill='#0b1425'/><rect width='600' height='600' fill='url(#mosaicGlow)'/>" +
      tileMarkup + "</svg>";

    $("mosaicStage").innerHTML = svg;
    $("mosaicCaption").textContent = preset.title + " · الگو در دو جهت تکرار می‌شود و سطح را بدون فاصله می‌پوشاند.";
    $("tilingValidation").textContent = "این یک الگوی تکرارشونده است؛ قطعات با لبه‌های مشترک کنار هم قرار گرفته‌اند.";
    $("tilingValidation").classList.remove("bad");
    $("tilingValidation").classList.add("good");
    document.querySelectorAll("[data-tiling-preset]").forEach((button) => {
      const active = button.dataset.tilingPreset === kind;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  document.querySelectorAll("[data-tiling-preset]").forEach((button) => {
    button.addEventListener("click", () => renderPresetTiling(button.dataset.tilingPreset));
  });

  // Initial values, initial results and responsive redraws
  const extraRow = document.querySelectorAll(".tile-row")[1];
  extraRow.querySelector(".tile-count").value = 3;
  document.querySelectorAll(".tile-row").forEach((row) => updateTileRow(row, false));
  rowIndex(); renderPresetTiling("square");
  $("checkPrime").click(); $("factorize").click(); $("generatePrimes").click();
  $("solveLinear").click(); $("solveQuadratic").click(); $("calculateLine").click(); drawVectors();
  window.addEventListener("resize", () => {
    if (window.lastGraphFunction && $("view-graph").classList.contains("active")) drawFunction();
    if ($("view-vectors").classList.contains("active")) drawVectors();
    if (window.lastLineData && $("view-line").classList.contains("active")) drawLine();
  });
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    let swRegistration = null;
    const checkUpdateButton = $("checkUpdate");
    const isInstalledApp = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    if (isInstalledApp) document.documentElement.classList.add("pwa-installed");
    let hadController = Boolean(navigator.serviceWorker.controller);
    let isRefreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) { hadController = true; return; }
      if (isRefreshing) return;
      isRefreshing = true;
      window.location.reload();
    });
    function showUpdateNotice() {
      if (navigator.serviceWorker.controller) $("updateBanner").classList.remove("hidden");
    }
    async function checkForUpdates() {
      if (!swRegistration || !checkUpdateButton) return;
      checkUpdateButton.disabled = true;
      checkUpdateButton.textContent = "در حال بررسی…";
      try {
        await swRegistration.update();
        if (swRegistration.waiting) {
          showUpdateNotice();
          checkUpdateButton.textContent = "نسخه جدید آماده است";
        } else {
          checkUpdateButton.textContent = "برنامه به‌روز است ✓";
          setTimeout(() => { checkUpdateButton.textContent = "↻ بررسی به‌روزرسانی"; }, 2400);
        }
      } catch (error) {
        checkUpdateButton.textContent = "بررسی انجام نشد";
        setTimeout(() => { checkUpdateButton.textContent = "↻ بررسی به‌روزرسانی"; }, 2400);
      } finally {
        checkUpdateButton.disabled = false;
      }
    }
    checkUpdateButton?.addEventListener("click", checkForUpdates);
    window.addEventListener("load", async () => {
      try {
        swRegistration = await navigator.serviceWorker.register("./sw.js");
        if (swRegistration.waiting && navigator.serviceWorker.controller) showUpdateNotice();
        if (isInstalledApp) checkForUpdates();
        swRegistration.addEventListener("updatefound", () => {
          const installing = swRegistration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) showUpdateNotice();
          });
        });
      } catch (error) {
        console.info("Parametr offline support could not start.", error);
      }
    });
    window.addEventListener("focus", () => {
      if (swRegistration) swRegistration.update().catch(() => {});
    });
    $("applyUpdate").addEventListener("click", () => {
      if (swRegistration && swRegistration.waiting) swRegistration.waiting.postMessage({ type: "SKIP_WAITING" });
      else window.location.reload();
    });
  }
})();