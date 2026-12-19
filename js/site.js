/* Dra. Lívia Mathias: home page and blog, draft 3. Small helpers; the pages read and work without them. */
(function () {
  "use strict";
  var doc = document;
  var root = doc.documentElement;

  /* 1. Measures. Anchors land below the sticky header, whatever its height is today, and the opening is sized
        to the first screen from what really stands above it (the header, an admin bar). */
  var head = doc.querySelector(".site-head");
  var main = doc.getElementById("conteudo");
  function measureHead() {
    if (!head) { return; }
    var sticky = getComputedStyle(head).position === "sticky";
    root.style.setProperty("--head-h", sticky ? head.offsetHeight + "px" : "0px");
    if (main) { root.style.setProperty("--head-about", Math.round(main.getBoundingClientRect().top + window.scrollY) + "px"); }
  }
  /* The menu is a row where it fits and a panel behind "Menu" where it does not. The stylesheet decides by window width;
     this checks the real fit (a longer menu, larger text) and hands over to the panel when the row would wrap. */
  var row = doc.querySelector(".nav-row");
  var lastWidth = -1;
  function fitMenu(force) {
    if (!head || !row) { return; }
    var width = root.clientWidth;
    if (!force && width === lastWidth) { return; }
    lastWidth = width;
    head.classList.remove("is-compact");
    head.classList.remove("is-snug");
    if (getComputedStyle(row).display === "none") { return; }
    /* the row fits when it stays clear of the logo and of the button, and no link runs into the next one */
    var inner = head.querySelector(".head-in");
    var links = row.querySelectorAll("a");
    var logo = head.querySelector(".lm-logo");
    var cta = head.querySelector(".head-cta");
    function tight() {
      var edge = logo ? logo.getBoundingClientRect().right + 16 : 0;
      for (var i = 0; i < links.length; i++) {
        var box = links[i].getBoundingClientRect();
        if (box.left < edge - 0.5) { return true; }
        edge = box.right;
      }
      if (cta && cta.offsetWidth && edge > cta.getBoundingClientRect().left - 8) { return true; }
      return inner.scrollWidth > inner.clientWidth + 1;
    }
    /* first the lists close up (is-snug); if the row still does not fit, the panel takes over (is-compact) */
    if (tight()) {
      head.classList.add("is-snug");
      if (tight()) { head.classList.add("is-compact"); }
    }
  }
  /* A post's side column travels with the reader only when the whole of it fits the window under the header. */
  var side = doc.querySelector(".post-aside");
  function fitSide() {
    if (!side) { return; }
    var under = head && getComputedStyle(head).position === "sticky" ? head.offsetHeight : 0;
    side.classList.toggle("is-sticky", side.offsetHeight + under + 64 <= window.innerHeight);
  }
  function measure() { fitMenu(false); measureHead(); fitSide(); }
  function remeasure() { fitMenu(true); measureHead(); fitSide(); }
  measure();
  if ("ResizeObserver" in window) {
    /* the header changes size with no change of window when the reader enlarges the text: the row is fitted again then */
    var watchSize = new ResizeObserver(remeasure);
    if (head) { watchSize.observe(head); }
    if (side) { watchSize.observe(side); }
  }
  window.addEventListener("resize", measure);
  window.addEventListener("load", remeasure);
  if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(remeasure); }

  /* 2. The menu panel closes when a link in it is followed, on a click outside it, when keyboard focus leaves it, and on Escape. */
  var more = doc.querySelector(".nav-more");
  if (more) {
    more.addEventListener("click", function (event) {
      if (event.target.closest && event.target.closest("a")) { more.open = false; }
    });
    doc.addEventListener("click", function (event) {
      if (more.open && !more.contains(event.target)) { more.open = false; }
    });
    more.addEventListener("focusout", function (event) {
      var to = event.relatedTarget;
      if (more.open && to && !more.contains(to)) { more.open = false; }
    });
    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && more.open) {
        more.open = false;
        more.querySelector("summary").focus();
      }
    });
  }

  /* 3. The floating WhatsApp button is always there and never moves; the stylesheet keeps the page out of its way.
        Its label shows on hover and on keyboard focus (CSS). Escape puts the label away. */
  var float = doc.getElementById("whats");
  if (float) {
    var loud = function () { float.classList.remove("is-quiet"); };
    float.addEventListener("blur", loud);
    float.addEventListener("mouseleave", loud);
    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && (doc.activeElement === float || float.matches(":hover"))) { float.classList.add("is-quiet"); }
    });
  }

  /* 3a. A visitor who comes from an ad lands on an address that ends in ?via=g (the ad account adds it). For that visitor
         the WhatsApp links open the chat with a set first sentence, so that the practice can count the chats that began
         with an ad, and the links to the site's other pages carry the mark along. Nothing is kept on the visitor's device
         and nothing is sent anywhere. The sentence and the number sit on the floating button (data-ad-text,
         data-ad-phone). The English passage keeps the plain link: its readers write in English. */
  var adText = float ? float.getAttribute("data-ad-text") : "";
  var adPhone = float ? float.getAttribute("data-ad-phone") : "";
  if (adText && /^\d{10,15}$/.test(adPhone || "") && /[?&]via=g(?:&|$)/.test(window.location.search)) {
    var adLink = "https://wa.me/" + adPhone + "?text=" + encodeURIComponent(adText);
    var here = window.location;
    Array.prototype.forEach.call(doc.querySelectorAll("a[href]"), function (a) {
      if (typeof a.href !== "string") { return; }   /* a link drawn inside a picture */
      if (/^(?:www\.)?wa\.me$|(?:^|\.)whatsapp\.com$/i.test(a.hostname)) {
        if (!a.closest('[lang="en"]')) { a.href = adLink; }
        return;
      }
      /* only the site's own pages: not a place on this page, a file, the feed or the admin */
      if (a.protocol !== here.protocol || a.host !== here.host) { return; }
      if (a.pathname === here.pathname && a.search === here.search) { return; }
      if (/[?&]via=/.test(a.search)) { return; }
      if (/^\/wp-(?:admin|login|json|content|includes)|\/feed\/?$|\.(?!html?$)[a-z0-9]{2,5}$/i.test(a.pathname)) { return; }
      a.search = a.search ? a.search + "&via=g" : "?via=g";
    });
  }

  /* 4. The patients' reviews are a row that scrolls sideways: by touch, by trackpad, or with the arrow keys once the
        row has focus. The two buttons are for a mouse. They appear only when there is more than fits and go quiet at
        each end. From 45em the row stops on the page's right line and shows whole reviews only, so the buttons turn it
        a page at a time: each page starts with the first review the last one could not hold whole, and the last page
        may end in empty space rather than show half a review. Without this script the row keeps its own scroll bar. */
  var vozes = doc.querySelector(".vozes");
  if (vozes) {
    var lane = vozes.querySelector(".vozes-scroll");
    var list = lane.querySelector(".vozes-list");
    var nav = vozes.querySelector(".vozes-nav");
    var cards = lane.querySelectorAll(".voz");
    var arrows = nav.querySelectorAll("button");
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    var wide = window.matchMedia("(min-width: 45em)");
    var starts = [0];   /* the scroll position at which each page of whole reviews begins */
    var pages = function () {
      vozes.classList.remove("has-end");
      starts = [0];
      if (!wide.matches || !cards.length) { return; }
      var box = lane.getBoundingClientRect();
      var pad = parseFloat(window.getComputedStyle(lane).paddingLeft) || 0;
      var view = lane.clientWidth - pad;
      var at = function (card) { return card.getBoundingClientRect().left - box.left + lane.scrollLeft - pad; };
      var start = 0, right = 0;
      Array.prototype.forEach.call(cards, function (card) {
        var x = at(card);
        right = x + card.getBoundingClientRect().width;
        if (right - start > view + 1) { start = x; starts.push(Math.round(x)); }
      });
      var room = start - (right - view);   /* the empty space the last page needs, so that it can begin where it should */
      if (room > 1) {
        var gap = parseFloat(window.getComputedStyle(list).columnGap) || 0;
        list.style.setProperty("--vz-end", Math.max(0, room - gap) + "px");
        vozes.classList.add("has-end");
      }
    };
    var ends = function () {
      var max = lane.scrollWidth - lane.clientWidth;
      nav.hidden = max <= 1;
      vozes.classList.toggle("has-nav", max > 1);
      arrows[0].setAttribute("aria-disabled", lane.scrollLeft <= 1 ? "true" : "false");
      arrows[1].setAttribute("aria-disabled", lane.scrollLeft >= max - 1 ? "true" : "false");
    };
    nav.addEventListener("click", function (event) {
      var arrow = event.target.closest("button");
      if (!arrow || arrow.getAttribute("aria-disabled") === "true") { return; }
      var now = lane.scrollLeft, dir = Number(arrow.getAttribute("data-dir")), to = dir > 0 ? lane.scrollWidth : 0;
      starts.forEach(function (x) {
        if (dir > 0 && x > now + 1 && x < to) { to = x; }
        if (dir < 0 && x < now - 1 && x > to) { to = x; }
      });
      lane.scrollTo({ left: to, behavior: calm.matches ? "auto" : "smooth" });
    });
    var due = false;
    lane.addEventListener("scroll", function () {
      if (due) { return; }
      due = true;
      window.requestAnimationFrame(function () { due = false; ends(); });
    }, { passive: true });
    /* On a phone a long review would make every card of the row as tall as itself. A review longer than six lines
       shows the first six and a button opens the rest. The whole text is in the page either way. */
    var narrow = window.matchMedia("(max-width: 44.99em)");
    var fold = function () {
      Array.prototype.forEach.call(cards, function (card) {
        var text = card.querySelector("blockquote p");
        var more = card.querySelector(".voz-mais");
        var open = more && more.getAttribute("aria-expanded") === "true";
        card.classList.toggle("is-cut", narrow.matches && !open);
        var cut = open || (narrow.matches && text.scrollHeight > text.clientHeight + 1);
        if (!cut) { card.classList.remove("is-cut"); }
        if (cut && !more) {
          more = doc.createElement("button");
          more.type = "button";
          more.className = "voz-mais";
          more.setAttribute("aria-expanded", "false");
          more.textContent = "Ler tudo";
          more.addEventListener("click", function () {
            var now = more.getAttribute("aria-expanded") !== "true";
            more.setAttribute("aria-expanded", now ? "true" : "false");
            more.textContent = now ? "Ler menos" : "Ler tudo";
            card.classList.toggle("is-cut", !now);
          });
          card.insertBefore(more, card.querySelector(".voz-meta"));
        }
        if (more) { more.hidden = !(cut && narrow.matches); }
      });
    };
    window.addEventListener("resize", function () { pages(); ends(); fold(); });
    window.addEventListener("load", function () { pages(); ends(); fold(); });
    pages();
    ends();
    fold();
  }

  /* 5. The form: plain messages beside each field. This draft does not send anything.
        On the real site the two closing messages are the form's data-sent and data-failed texts. */
  var form = doc.getElementById("formulario");
  if (!form) { return; }
  form.noValidate = true;
  var status = doc.getElementById("form-status");
  var checks = [
    { id: "f-nome", message: "Erro: informe seu nome.", ok: function (el) { return el.value.trim() !== ""; } },
    { id: "f-email", message: "Erro: informe um e-mail válido, como nome@exemplo.com.", ok: function (el) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()); } },
    { id: "f-mensagem", message: "Erro: escreva sua mensagem.", ok: function (el) { return el.value.trim() !== ""; } },
    { id: "f-aceite", message: "Erro: marque a caixa para autorizar o uso dos seus dados.", ok: function (el) { return el.checked; } }
  ];
  function setError(el, message) {
    var note = doc.getElementById(el.id + "-erro");
    if (message) {
      note.textContent = message;
      note.hidden = false;
      el.setAttribute("aria-invalid", "true");
    } else {
      note.textContent = "";
      note.hidden = true;
      el.removeAttribute("aria-invalid");
    }
  }
  /* how many fields still carry an error: the line under the button never shows a stale count */
  function tell() {
    var left = form.querySelectorAll('[aria-invalid="true"]').length;
    status.textContent = left === 0 ? "" : left === 1 ? "Falta corrigir 1 campo." : "Falta corrigir " + left + " campos.";
  }
  checks.forEach(function (check) {
    var el = doc.getElementById(check.id);
    /* this script does the checking, so an empty field is "required", not "invalid", until the reader has tried to send */
    if (el.required) { el.required = false; el.setAttribute("aria-required", "true"); }
    var again = function () {
      if (el.getAttribute("aria-invalid") === "true" && check.ok(el)) { setError(el, ""); tell(); }
    };
    el.addEventListener("input", again);
    el.addEventListener("change", again);
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var first = null;
    checks.forEach(function (check) {
      var el = doc.getElementById(check.id);
      if (check.ok(el)) { setError(el, ""); } else { setError(el, check.message); first = first || el; }
    });
    if (first) {
      tell();
      first.focus();
    } else {
      status.textContent = "Rascunho local: este formulário ainda não envia mensagens. Para falar com o consultório, use o WhatsApp.";
    }
  });
})();
