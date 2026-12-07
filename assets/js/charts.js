/* ==========================================================================
   TSJ Charts — dependency-free SVG charts
   ========================================================================== */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var uid = 0;

  function el(name, attrs) {
    var node = document.createElementNS(NS, name);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (attrs[key] !== null && attrs[key] !== undefined) {
          node.setAttribute(key, attrs[key]);
        }
      });
    }
    return node;
  }

  function text(node, x, y, content, cls, anchor) {
    var t = el("text", { x: x, y: y, "class": cls || "chart__label" });
    if (anchor) t.setAttribute("text-anchor", anchor);
    t.textContent = content;
    node.appendChild(t);
    return t;
  }

  function format(n) {
    if (Math.abs(n) >= 1000) return n.toLocaleString("zh-CN");
    return (Math.round(n * 10) / 10).toString();
  }

  function line(mount, cfg) {
    if (!mount) return;
    var W = 640, H = 300;
    var m = { top: 24, right: 18, bottom: 36, left: 48 };
    var iw = W - m.left - m.right;
    var ih = H - m.top - m.bottom;
    var labels = cfg.labels || [];
    var values = cfg.values || [];
    var min = cfg.min !== undefined ? cfg.min : Math.min.apply(null, values);
    var max = cfg.max !== undefined ? cfg.max : Math.max.apply(null, values);
    var pad = (max - min) * 0.28 || 1;
    min = min - pad;
    max = max + pad;
    var light = !!cfg.light;
    var id = "area-" + (++uid);
    var svg = el("svg", {
      viewBox: "0 0 " + W + " " + H,
      role: "img",
      "aria-label": cfg.aria || "折线图"
    });
    var defs = el("defs");
    var grad = el("linearGradient", { id: id, x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.appendChild(el("stop", { offset: "0", "stop-color": light ? "#9e3b2f" : "#c9a86a", "stop-opacity": ".24" }));
    grad.appendChild(el("stop", { offset: "1", "stop-color": light ? "#9e3b2f" : "#c9a86a", "stop-opacity": "0" }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    var x = function (i) { return m.left + (iw * i) / Math.max(1, values.length - 1); };
    var y = function (v) { return m.top + ih - ((v - min) / (max - min)) * ih; };

    for (var g = 0; g <= 4; g++) {
      var gy = m.top + (ih * g) / 4;
      svg.appendChild(el("line", { x1: m.left, y1: gy, x2: W - m.right, y2: gy, "class": "chart__grid" }));
      var val = max - ((max - min) * g) / 4;
      text(svg, m.left - 8, gy + 3, format(val), "chart__label", "end");
    }

    var lineD = "";
    values.forEach(function (v, i) {
      lineD += (i === 0 ? "M" : "L") + x(i).toFixed(1) + " " + y(v).toFixed(1) + " ";
    });
    var areaD = lineD + "L" + x(values.length - 1).toFixed(1) + " " + (m.top + ih) + " L" + m.left + " " + (m.top + ih) + " Z";
    svg.appendChild(el("path", { d: areaD, fill: "url(#" + id + ")" }));
    svg.appendChild(el("path", { d: lineD, "class": "chart__line" }));

    values.forEach(function (v, i) {
      if (labels.length > 8 && i % 2 !== 0 && i !== values.length - 1) return;
      text(svg, x(i), H - 12, labels[i] || "", "chart__label", "middle");
    });

    values.forEach(function (v, i) {
      var dot = el("circle", { cx: x(i), cy: y(v), r: 3.2, "class": "chart__dot" });
      var title = el("title");
      title.textContent = (labels[i] || "") + "：" + format(v) + (cfg.unit || "");
      dot.appendChild(title);
      svg.appendChild(dot);
    });

    var last = values.length - 1;
    var label = text(svg, x(last), y(values[last]) - 12, format(values[last]) + (cfg.unit || ""), "chart__value", "end");
    if (light) label.setAttribute("fill", "#9e3b2f");
    mount.appendChild(svg);
  }

  function bars(mount, cfg) {
    if (!mount) return;
    var items = cfg.items || [];
    var W = 640;
    var rowH = 34;
    var H = items.length * rowH + 30;
    var left = 150;
    var right = 54;
    var max = Math.max.apply(null, items.map(function (d) { return d.value; })) || 1;
    var light = !!cfg.light;
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": cfg.aria || "条形图" });

    items.forEach(function (d, i) {
      var yy = i * rowH + 12;
      var barW = ((W - left - right) * d.value) / max;
      text(svg, left - 10, yy + 14, d.label, "chart__label", "end");
      svg.appendChild(el("rect", { x: left, y: yy + 3, width: W - left - right, height: 15, fill: light ? "rgba(14,44,73,.08)" : "rgba(246,244,238,.08)" }));
      var bar = el("rect", { x: left, y: yy + 3, width: Math.max(2, barW), height: 15, "class": "chart__bar", rx: 0 });
      var title = el("title");
      title.textContent = d.label + "：" + format(d.value) + (cfg.unit || "");
      bar.appendChild(title);
      svg.appendChild(bar);
      text(svg, W - right + 8, yy + 15, format(d.value), "chart__value", "start");
    });
    if (cfg.note) text(svg, left, H - 8, cfg.note, "chart__label");
    mount.appendChild(svg);
  }

  function donut(mount, cfg) {
    if (!mount) return;
    var items = cfg.items || [];
    var total = items.reduce(function (s, d) { return s + d.value; }, 0) || 1;
    var W = 360, H = 300, cx = 140, cy = 145, r = 92, sw = 30;
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": cfg.aria || "环形图" });
    var offset = 0;
    var circumference = 2 * Math.PI * r;
    items.forEach(function (d, i) {
      var frac = d.value / total;
      var circle = el("circle", {
        cx: cx, cy: cy, r: r,
        fill: "none",
        stroke: d.color || "#c9a86a",
        "stroke-width": sw,
        "stroke-dasharray": (frac * circumference - 2) + " " + circumference,
        "stroke-dashoffset": -offset,
        transform: "rotate(-90 " + cx + " " + cy + ")"
      });
      var title = el("title");
      title.textContent = d.label + "：" + Math.round(frac * 100) + "%";
      circle.appendChild(title);
      svg.appendChild(circle);
      offset += frac * circumference;
    });
    text(svg, cx, cy - 4, cfg.centerValue || "", "chart__value", "middle");
    var center = svg.lastChild;
    center.setAttribute("font-size", "26");
    center.setAttribute("fill", cfg.light ? "#0e2c49" : "#f6f4ee");
    if (cfg.centerLabel) {
      var lab = text(svg, cx, cy + 18, cfg.centerLabel, "chart__label", "middle");
      lab.setAttribute("font-size", "9");
    }
    items.forEach(function (d, i) {
      var yy = 38 + i * 28;
      svg.appendChild(el("rect", { x: 250, y: yy - 10, width: 10, height: 10, fill: d.color || "#c9a86a" }));
      text(svg, 268, yy, d.label, "chart__label");
      var v = text(svg, 350, yy, Math.round((d.value / total) * 100) + "%", "chart__label", "end");
      if (cfg.light) v.setAttribute("fill", "#6f746f");
    });
    mount.appendChild(svg);
  }

  window.TSJCharts = { line: line, bars: bars, donut: donut };
})();
