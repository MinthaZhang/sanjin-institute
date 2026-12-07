/* ==========================================================================
   天津外星语大学三金研究院 — 站点交互
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function on(node, evt, fn, opts) {
    if (node) node.addEventListener(evt, fn, opts || false);
  }

  function lockBody(lock) {
    document.documentElement.style.overflow = lock ? "hidden" : "";
    document.body.style.overflow = lock ? "hidden" : "";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function highlight(text, q) {
    var safe = escapeHtml(text);
    if (!q) return safe;
    var pattern = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp("(" + pattern + ")", "gi"), "<mark>$1</mark>");
  }

  /* ---------------------------------------------------------------------
     Sticky nav shadow + back to top + year
     --------------------------------------------------------------------- */
  function initChrome() {
    var nav = $("#mainnav");
    var top = $(".to-top");
    var ticking = false;
    function update() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (nav) {
        if (y > 120) nav.classList.add("is-stuck");
        else nav.classList.remove("is-stuck");
      }
      if (top) {
        if (y > 640) top.classList.add("is-visible");
        else top.classList.remove("is-visible");
      }
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();

    if (top) {
      top.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    $$("[data-year]").forEach(function (node) {
      node.textContent = new Date().getFullYear();
    });
  }

  /* ---------------------------------------------------------------------
     Mobile drawer
     --------------------------------------------------------------------- */
  function initDrawer() {
    var drawer = $("#drawer");
    if (!drawer) return;
    var openBtn = $("[data-menu-toggle]");
    var closeBtn = $("[data-menu-close]", drawer);
    var lastFocus = null;

    function open() {
      lastFocus = document.activeElement;
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      if (openBtn) openBtn.setAttribute("aria-expanded", "true");
      lockBody(true);
      if (closeBtn) closeBtn.focus();
    }
    function close() {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      if (openBtn) openBtn.setAttribute("aria-expanded", "false");
      lockBody(false);
      if (lastFocus) lastFocus.focus();
    }
    on(openBtn, "click", open);
    on(closeBtn, "click", close);
    drawer.addEventListener("click", function (e) {
      if (e.target === drawer) close();
    });
    $$("[data-drawer-sub]", drawer).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var group = btn.closest(".drawer__group");
        if (!group) return;
        var isOpen = group.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) close();
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 980 && drawer.classList.contains("is-open")) close();
    });
  }

  /* ---------------------------------------------------------------------
     Search
     --------------------------------------------------------------------- */
  function initSearch() {
    var overlay = $("#searchOverlay");
    if (!overlay) return;
    var input = $("[data-search-input]", overlay);
    var results = $("[data-search-results]", overlay);
    var closeBtn = $("[data-search-close]", overlay);
    var count = $("[data-search-count]", overlay);
    var data = window.TSJ_SEARCH || [];
    var lastFocus = null;
    var openers = $$("[data-search-open]");

    function render(q) {
      var query = (q || "").trim();
      var list = data;
      if (query) {
        var lower = query.toLowerCase();
        list = data.map(function (item) {
          var title = (item.title || "").toLowerCase();
          var section = (item.section || "").toLowerCase();
          var desc = (item.desc || "").toLowerCase();
          var body = (item.text || "").toLowerCase();
          var score = 0;
          if (title.indexOf(lower) !== -1) score += 8;
          if (section.indexOf(lower) !== -1) score += 3;
          if (desc.indexOf(lower) !== -1) score += 2;
          if (body.indexOf(lower) !== -1) score += 1;
          if (item.date && item.date.indexOf(query) !== -1) score += 2;
          return { item: item, score: score };
        }).filter(function (x) { return x.score > 0; })
          .sort(function (a, b) { return b.score - a.score; })
          .map(function (x) { return x.item; });
      } else {
        list = data.slice(0, 6);
      }
      list = list.slice(0, 12);
      if (!list.length) {
        results.innerHTML = '<div class="search-empty">未找到与“' + escapeHtml(query) + '”相关的内容。<br>可尝试检索“档案”“泡面指数”“候面教”或“研讨会”。</div>';
      } else {
        results.innerHTML = list.map(function (item) {
          return '<a class="search-result" href="' + escapeHtml(item.url) + '">' +
            '<span class="search-result__meta"><span>' + escapeHtml(item.section || "研究院") + '</span>' +
            (item.date ? '<span>' + escapeHtml(item.date) + '</span>' : '') + '</span>' +
            '<span class="search-result__title">' + highlight(item.title, query) + '</span>' +
            '<span class="search-result__desc">' + highlight(item.desc || "", query) + '</span>' +
            '</a>';
        }).join("");
      }
      if (count) count.textContent = query ? "共 " + list.length + " 条结果" : "推荐阅读";
    }

    function open() {
      lastFocus = document.activeElement;
      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");
      lockBody(true);
      var q = "";
      try {
        q = new URLSearchParams(window.location.search).get("q") || "";
      } catch (err) { q = ""; }
      if (input) {
        input.value = q;
        render(q);
        setTimeout(function () { input.focus(); }, 60);
      }
    }

    function close() {
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
      lockBody(false);
      if (lastFocus) lastFocus.focus();
    }

    openers.forEach(function (btn) { on(btn, "click", open); });
    on(closeBtn, "click", close);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });
    if (input) {
      input.addEventListener("input", function () { render(input.value); });
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          var first = $(".search-result", results);
          if (first) window.location.href = first.getAttribute("href");
        }
      });
    }
    document.addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      var typing = /INPUT|TEXTAREA|SELECT/.test(tag) || (document.activeElement && document.activeElement.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (!overlay.classList.contains("is-open")) open();
        return;
      }
      if (e.key === "/" && !typing) {
        e.preventDefault();
        if (!overlay.classList.contains("is-open")) open();
      }
      if (e.key === "Escape" && overlay.classList.contains("is-open")) close();
    });
    if (new URLSearchParams(window.location.search).get("q")) {
      open();
    }
  }

  /* ---------------------------------------------------------------------
     Hero carousel
     --------------------------------------------------------------------- */
  function initCarousel() {
    $$("[data-carousel]").forEach(function (root) {
      var slides = $$(".slide", root);
      if (!slides.length) return;
      var dotsWrap = $(".carousel__dots", root);
      var prev = $("[data-carousel-prev]", root);
      var next = $("[data-carousel-next]", root);
      var index = Math.max(0, slides.findIndex(function (s) { return s.classList.contains("is-active"); }));
      var timer = null;
      var delay = 7200;
      var paused = false;

      if (!dotsWrap) {
        dotsWrap = document.createElement("div");
        dotsWrap.className = "carousel__dots";
        root.appendChild(dotsWrap);
      }
      dotsWrap.innerHTML = "";
      slides.forEach(function (_, i) {
        var dot = document.createElement("button");
        dot.className = "carousel__dot" + (i === index ? " is-active" : "");
        dot.type = "button";
        dot.setAttribute("aria-label", "查看第 " + (i + 1) + " 张");
        dot.addEventListener("click", function () { go(i); restart(); });
        dotsWrap.appendChild(dot);
      });
      var dots = $$(".carousel__dot", dotsWrap);

      function go(i) {
        index = (i + slides.length) % slides.length;
        slides.forEach(function (s, k) {
          var active = k === index;
          s.classList.toggle("is-active", active);
          s.setAttribute("aria-hidden", active ? "false" : "true");
          if ("inert" in s) s.inert = !active;
        });
        dots.forEach(function (d, k) {
          d.classList.toggle("is-active", k === index);
          d.setAttribute("aria-current", k === index ? "true" : "false");
        });
      }
      function nextSlide() { go(index + 1); }
      function prevSlide() { go(index - 1); }
      function start() {
        stop();
        if (paused) return;
        timer = window.setInterval(nextSlide, delay);
      }
      function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
      function restart() { stop(); start(); }

      on(prev, "click", function () { prevSlide(); restart(); });
      on(next, "click", function () { nextSlide(); restart(); });
      root.addEventListener("mouseenter", function () { paused = true; stop(); });
      root.addEventListener("mouseleave", function () { paused = false; start(); });
      root.addEventListener("focusin", function () { paused = true; stop(); });
      root.addEventListener("focusout", function () {
        setTimeout(function () {
          if (!root.contains(document.activeElement)) { paused = false; start(); }
        }, 50);
      });
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) stop(); else start();
      });

      var touchX = null;
      root.addEventListener("touchstart", function (e) {
        touchX = e.touches[0].clientX;
      }, { passive: true });
      root.addEventListener("touchend", function (e) {
        if (touchX === null) return;
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 45) {
          if (dx < 0) nextSlide(); else prevSlide();
          restart();
        }
        touchX = null;
      }, { passive: true });

      go(index);
      start();
    });
  }

  /* ---------------------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------------------- */
  function initReveal() {
    var items = $$(".reveal");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (n) { n.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (n) { io.observe(n); });
  }

  /* ---------------------------------------------------------------------
     Generic filters
     --------------------------------------------------------------------- */
  function initFilters() {
    $$("[data-filter-scope]").forEach(function (scope) {
      var items = $$("[data-filter-item]", scope);
      var buttons = $$("[data-filter-key]", scope);
      var input = $("[data-filter-search]", scope);
      var count = $("[data-filter-count]", scope);
      var empty = $("[data-filter-empty]", scope);
      var filters = {};

      function apply() {
        var q = input ? input.value.trim().toLowerCase() : "";
        var visible = 0;
        items.forEach(function (item) {
          var ok = true;
          Object.keys(filters).forEach(function (key) {
            var value = filters[key];
            if (value && value !== "all") {
              var attr = (item.getAttribute("data-" + key) || "").toLowerCase();
              if (attr.split(/\s+/).indexOf(value.toLowerCase()) === -1) ok = false;
            }
          });
          if (ok && q) {
            var hay = (item.getAttribute("data-search") || "") + " " + item.textContent;
            if (hay.toLowerCase().indexOf(q) === -1) ok = false;
          }
          item.hidden = !ok;
          if (ok) visible++;
        });
        if (count) count.textContent = visible;
        if (empty) empty.hidden = visible !== 0;
      }

      buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-filter-key");
          var value = btn.getAttribute("data-filter-value") || "all";
          if (filters[key] === value) {
            filters[key] = "all";
          } else {
            filters[key] = value;
          }
          $$('[data-filter-key="' + key + '"]', scope).forEach(function (b) {
            b.classList.toggle("is-active", b === btn && filters[key] !== "all");
            b.setAttribute("aria-pressed", b === btn && filters[key] !== "all" ? "true" : "false");
          });
          apply();
        });
      });
      if (input) {
        input.addEventListener("input", apply);
        input.addEventListener("search", apply);
      }
      apply();
    });
  }

  /* ---------------------------------------------------------------------
     Archive modal
     --------------------------------------------------------------------- */
  function initModal() {
    var modal = $("#archiveModal");
    if (!modal) return;
    var panel = $(".modal__panel", modal);
    var body = $("[data-modal-body]", modal);
    var title = $("[data-modal-title]", modal);
    var code = $("[data-modal-code]", modal);
    var closeBtn = $("[data-modal-close]", modal);
    var lastFocus = null;

    function close() {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      lockBody(false);
      if (lastFocus) lastFocus.focus();
    }
    function open(id) {
      var tpl = document.getElementById("tpl-" + id);
      if (!tpl) return;
      var card = document.querySelector('[data-modal-open="' + id + '"]');
      lastFocus = card || document.activeElement;
      if (title) title.textContent = card ? card.getAttribute("data-title") : "档案详情";
      if (code) code.textContent = card ? card.getAttribute("data-code") : "";
      if (body) {
        body.innerHTML = "";
        body.appendChild(tpl.content.cloneNode(true));
      }
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      lockBody(true);
      if (closeBtn) closeBtn.focus();
    }
    $$("[data-modal-open]").forEach(function (btn) {
      btn.addEventListener("click", function () { open(btn.getAttribute("data-modal-open")); });
    });
    on(closeBtn, "click", close);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal.classList.contains("is-open")) close();
    });
    var initialHash = (window.location.hash || "").replace("#", "");
    if (initialHash && document.getElementById("tpl-" + initialHash)) {
      setTimeout(function () { open(initialHash); }, 350);
    }
    if (panel) {
      modal.addEventListener("keydown", function (e) {
        if (e.key !== "Tab") return;
        var focusables = $$("a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex='-1'])", panel)
          .filter(function (n) { return n.offsetParent !== null; });
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    }
  }

  /* ---------------------------------------------------------------------
     Tabs
     --------------------------------------------------------------------- */
  function initTabs() {
    $$("[data-tabs]").forEach(function (root) {
      var buttons = $$("[data-tab]", root);
      var panels = $$("[data-panel]", root);
      buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-tab");
          buttons.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-selected", active ? "true" : "false");
          });
          panels.forEach(function (p) {
            var active = p.getAttribute("data-panel") === id;
            p.hidden = !active;
            p.classList.toggle("is-active", active);
          });
        });
      });
    });
  }

  /* ---------------------------------------------------------------------
     Noodle equivalent calculator
     --------------------------------------------------------------------- */
  function initCalculator() {
    var root = $("#noodleCalc");
    if (!root) return;
    var input = $("#calcAmount", root);
    var packsEl = $("#calcPacks", root);
    var daysEl = $("#calcDays", root);
    var mealsEl = $("#calcMeals", root);
    var price = 4.5;
    var button = $("#calcBtn", root);

    function calc() {
      var amount = parseFloat(input.value.replace(/[^\d.]/g, ""));
      if (!isFinite(amount) || amount < 0) amount = 0;
      var packs = amount / price;
      var meals = packs;
      var days = packs / 3;
      packsEl.textContent = packs.toFixed(1);
      mealsEl.textContent = Math.round(meals).toString();
      daysEl.textContent = days.toFixed(1);
    }
    on(button, "click", function (e) { e.preventDefault(); calc(); });
    on(input, "input", calc);
    calc();
  }

  /* ---------------------------------------------------------------------
     Charts
     --------------------------------------------------------------------- */
  function initCharts() {
    var data = window.TSJ_DATA || {};
    if (!window.TSJCharts) return;
    var pmi = data.pmi || {};
    var home = $("#homePmiChart");
    if (home && pmi.values) {
      window.TSJCharts.line(home, {
        labels: pmi.labels.slice(-8),
        values: pmi.values.slice(-8),
        unit: "",
        aria: "2026 年 4 月至 11 月泡面价格指数走势",
        min: 98,
        max: 103
      });
    }
    var lab = $("#labPmiChart");
    if (lab && pmi.values) {
      window.TSJCharts.line(lab, {
        labels: pmi.labels,
        values: pmi.values,
        aria: "近十二个月泡面价格指数走势",
        min: 98,
        max: 103,
        light: true
      });
    }
    var bars = $("#labBarChart");
    if (bars && data.equivalents) {
      window.TSJCharts.bars(bars, {
        items: data.equivalents,
        unit: " 包",
        aria: "常见消费品的泡面当量对比",
        light: true
      });
    }
    var donut = $("#labDonut");
    if (donut && data.consumption) {
      window.TSJCharts.donut(donut, {
        items: data.consumption,
        centerValue: "100%",
        centerLabel: "月度支出结构",
        aria: "月度消费结构",
        light: true
      });
    }
    var reportChart = $("#reportsYearChart");
    if (reportChart && data.reportsByYear) {
      window.TSJCharts.bars(reportChart, {
        items: data.reportsByYear,
        unit: " 份",
        aria: "历年报告归档数量",
        light: true
      });
    }
  }

  /* ---------------------------------------------------------------------
     Copy buttons
     --------------------------------------------------------------------- */
  function initCopy() {
    $$("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sel = btn.getAttribute("data-copy");
        var target = document.querySelector(sel);
        if (!target) return;
        var content = target.getAttribute("data-copy-text") || target.textContent;
        function done() {
          var old = btn.textContent;
          btn.textContent = "已复制";
          btn.classList.add("is-copied");
          setTimeout(function () { btn.textContent = old; btn.classList.remove("is-copied"); }, 1800);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(content).then(done).catch(function () { fallback(); });
        } else {
          fallback();
        }
        function fallback() {
          var ta = document.createElement("textarea");
          ta.value = content;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); done(); } catch (err) { /* noop */ }
          document.body.removeChild(ta);
        }
      });
    });
  }

  function initPrint() {
    $$("[data-print]").forEach(function (btn) {
      btn.addEventListener("click", function () { window.print(); });
    });
  }

  /* ---------------------------------------------------------------------
     Init
     --------------------------------------------------------------------- */
  function init() {
    initChrome();
    initDrawer();
    initSearch();
    initCarousel();
    initReveal();
    initFilters();
    initModal();
    initTabs();
    initCalculator();
    initCharts();
    initCopy();
    initPrint();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
