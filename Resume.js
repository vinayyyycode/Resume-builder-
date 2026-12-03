
window.SAMPLE_RESUME = [
  "# Your Name",
  "",
  "City, State | +00 00000 00000 | you@example.com | [github.com/yourname](https://github.com/yourname) | [linkedin.com/in/yourname](https://linkedin.com/in/yourname)",
  "",
  "## Education",
  "",
  "### B.Tech, Computer Science and Engineering | 2026 - 2030",
  "Your University, City",
  "",
  "## Projects",
  "",
  "### Project Name | Jan 2027",
  "- One line on what it does and the tech you used (HTML, CSS, JavaScript, Node.js).",
  "- One measurable result: users, speed, accuracy, or hackathon placement.",
  "",
  "### Another Project | Nov 2026",
  "- Describe the problem you solved and how.",
  "",
  "## Skills",
  "",
  "- **Languages:** C++, Python, JavaScript",
  "- **Tools:** Git, VS Code, Linux",
  "- **Core topics:** Data structures and algorithms, web development",
  "",
  "## Hackathons and Achievements",
  "",
  "- Event name: what you built and how you placed."
].join("\n");

// ---------- Markdown to safe HTML ----------
// Uses marked.js when loaded, otherwise a small built-in renderer.
(function (root) {
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function inline(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+|mailto:[^)\s]+)\)/g, '<a href="$2">$1</a>');
  }
  function mini(src) {
    var out = [], inList = false;
    function close() { if (inList) { out.push("</ul>"); inList = false; } }
    src.split(/\r?\n/).forEach(function (line) {
      var m;
      if ((m = line.match(/^(#{1,6})\s+(.*)$/))) { close(); out.push("<h" + m[1].length + ">" + inline(m[2]) + "</h" + m[1].length + ">"); }
      else if ((m = line.match(/^\s*[-*+]\s+(.*)$/))) { if (!inList) { out.push("<ul>"); inList = true; } out.push("<li>" + inline(m[1]) + "</li>"); }
      else if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { close(); out.push("<hr>"); }
      else if (line.trim() === "") { close(); }
      else { close(); out.push("<p>" + inline(line) + "</p>"); }
    });
    close();
    return out.join("");
  }

  function sanitize(html) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("script, style, iframe, object, embed, link, meta, form").forEach(function (n) { n.remove(); });
    doc.body.querySelectorAll("*").forEach(function (n) {
      Array.from(n.attributes).forEach(function (a) {
        var name = a.name.toLowerCase();
        if (name.indexOf("on") === 0 || ((name === "href" || name === "src") && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name);
      });
    });
    return doc.body;
  }

  // "### Title | Date" becomes one line with the date on the right (still plain text for ATS).
  function alignDates(target) {
    target.querySelectorAll("h3").forEach(function (h) {
      var text = h.textContent, i = text.lastIndexOf(" | ");
      if (h.children.length || i < 0) return;
      h.textContent = "";
      h.classList.add("split-line");
      var left = document.createElement("span"), when = document.createElement("span");
      left.textContent = text.slice(0, i);
      when.className = "when";
      when.textContent = text.slice(i + 3);
      h.append(left, when);
    });
  }

  function render(src, target) {
    var hasMarked = !!(root.marked && typeof root.marked.parse === "function");
    var html = hasMarked ? root.marked.parse(src) : mini(src);
    target.replaceChildren.apply(target, Array.from(sanitize(html).childNodes));
    alignDates(target);
    return hasMarked ? "Rendered with marked.js" : "marked.js not loaded; using built-in renderer";
  }

  root.ResumeMarkdown = { render: render };
})(window);

// ---------- UI: templates, fonts, colours, autosave ----------
(function () {
  var KEY = "resumeStudio.v1";
  var TEMPLATES = [
    { id: "classic", name: "Classic", font: "Lato", accent: "#1f5f4a" },
    { id: "modern", name: "Modern", font: "Inter", accent: "#2563eb" },
    { id: "creative", name: "Creative", font: "Poppins", accent: "#db2777" },
    { id: "elegant", name: "Elegant", font: "Playfair Display", accent: "#7a4b2a" },
    { id: "bold", name: "Bold", font: "Space Grotesk", accent: "#7c3aed" }
  ];
  var FONTS = {
    "Inter": '"Inter", system-ui, Arial, sans-serif',
    "Poppins": '"Poppins", "Segoe UI", Arial, sans-serif',
    "Lato": '"Lato", Calibri, Arial, sans-serif',
    "Merriweather": '"Merriweather", Georgia, serif',
    "Playfair Display": '"Playfair Display", Georgia, serif',
    "Space Grotesk": '"Space Grotesk", "Segoe UI", Arial, sans-serif',
    "Arial (ATS-safe)": "Arial, Helvetica, sans-serif"
  };
  var SIZES = ["9.5pt", "10.5pt", "11.5pt"];
  var SWATCHES = ["#1f5f4a", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#0d9488", "#b45309", "#111827"];

  var $ = function (id) { return document.getElementById(id); };
  var md = $("md"), paper = $("paper"), engine = $("engine"), status = $("status");
  var tplBox = $("templates"), swBox = $("swatches"), fontSel = $("font"), sizeSel = $("size"), custom = $("custom");

  var state = { markdown: window.SAMPLE_RESUME, template: "modern", font: "Inter", accent: "#2563eb", size: "10.5pt" };

  // Copy only known, valid fields from browser storage.
  function adopt(data) {
    if (!data || typeof data !== "object") return;
    if (typeof data.markdown === "string") state.markdown = data.markdown;
    if (TEMPLATES.some(function (t) { return t.id === data.template; })) state.template = data.template;
    if (FONTS[data.font]) state.font = data.font;
    if (SIZES.indexOf(data.size) >= 0) state.size = data.size;
    if (/^#[0-9a-f]{6}$/i.test(data.accent)) state.accent = data.accent;
  }

  function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ } }
  try { adopt(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first visit */ }

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }

  TEMPLATES.forEach(function (t) {
    var b = el("button", "tpl", t.name);
    b.type = "button"; b.dataset.id = t.id; b.setAttribute("role", "radio");
    b.addEventListener("click", function () {
      state.template = t.id; state.font = t.font; state.accent = t.accent;
      apply(true); saveLocal();
    });
    tplBox.appendChild(b);
  });
  Object.keys(FONTS).forEach(function (name) { fontSel.add(new Option(name, name)); });
  SWATCHES.forEach(function (color) {
    var b = el("button", "sw");
    b.type = "button"; b.dataset.color = color; b.style.background = color;
    b.setAttribute("role", "radio"); b.setAttribute("aria-label", "Colour " + color);
    b.addEventListener("click", function () { state.accent = color; apply(false); saveLocal(); });
    swBox.appendChild(b);
  });

  function apply(animate) {
    paper.dataset.template = state.template;
    paper.style.setProperty("--accent", state.accent);
    paper.style.setProperty("--font", FONTS[state.font]);
    paper.style.setProperty("--size", state.size);
    Array.from(tplBox.children).forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.id === state.template)); });
    Array.from(swBox.children).forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.color === state.accent)); });
    fontSel.value = state.font; sizeSel.value = state.size; custom.value = state.accent;
    if (animate) { paper.classList.remove("swap"); void paper.offsetWidth; paper.classList.add("swap"); }
  }
  function render() { engine.textContent = ResumeMarkdown.render(state.markdown, paper); }
  function loadAll() { md.value = state.markdown; apply(true); render(); }

  md.addEventListener("input", function () { state.markdown = md.value; render(); saveLocal(); });
  fontSel.addEventListener("change", function () { state.font = fontSel.value; apply(false); saveLocal(); });
  sizeSel.addEventListener("change", function () { state.size = sizeSel.value; apply(false); saveLocal(); });
  custom.addEventListener("input", function () { state.accent = custom.value; apply(false); saveLocal(); });

  $("sample").addEventListener("click", function () {
    if (state.markdown !== window.SAMPLE_RESUME && !window.confirm("Replace your text with the sample?")) return;
    state.markdown = window.SAMPLE_RESUME; loadAll(); saveLocal(); md.focus();
  });

  $("export").addEventListener("click", function () { window.print(); });
  var oldTitle = document.title;
  window.addEventListener("beforeprint", function () {
    var h = paper.querySelector("h1");
    document.title = (h && h.textContent.trim() ? h.textContent.trim() : "Resume") + " - Resume";
  });
  window.addEventListener("afterprint", function () { document.title = oldTitle; });

  loadAll();
})();
