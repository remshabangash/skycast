/**
 * ============================================================
 *  ASSISTANT.JS — Shared floating AI assistant widget
 * ------------------------------------------------------------
 *  Rule-based (offline, no API key). Every site configures it
 *  with `window.ASSISTANT_CONFIG` BEFORE loading this file:
 *
 *    window.ASSISTANT_CONFIG = {
 *      name: 'Aura', avatar: 'A',
 *      accent: '#3b82f6', accent2: '#6366f1',
 *      dark: false,                       // use .dark panel theme
 *      greeting: 'Hi! I\u2019m your assistant...',
 *      fallback: 'Sorry, I didn\u2019t catch that...',
 *      chips: ['Features', 'Pricing', 'Contact'],
 *      knowledge: [
 *        { keys: ['feature', 'what do you'], reply: '...' },
 *        { regex: /^(hi|hello|hey)\b/, reply: '...' },
 *        { keys: ['price'], reply: function () { return '...'; } }
 *      ]
 *    };
 *
 *  Matching is case-insensitive, punctuation-stripped keyword
 *  matching over `keys`, or a raw `regex` over the normalized text.
 *  The widget is injected at the end of <body>.
 * ============================================================
 */
(function () {
  'use strict';

  var CFG = window.ASSISTANT_CONFIG || {};

  function normalize(s) {
    return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function replyFor(text) {
    var n = normalize(text);
    var kb = CFG.knowledge || [];
    for (var i = 0; i < kb.length; i++) {
      var item = kb[i];
      if (item.regex && item.regex.test(n)) {
        return typeof item.reply === 'function' ? item.reply() : item.reply;
      }
      if (Array.isArray(item.keys)) {
        for (var k = 0; k < item.keys.length; k++) {
          var key = normalize(item.keys[k]);
          if (key && n.indexOf(key) !== -1) {
            return typeof item.reply === 'function' ? item.reply() : item.reply;
          }
        }
      }
    }
    return CFG.fallback || "I'm not sure about that yet. Try asking me about this site's features, or ask to see my help chips.";
  }

  function build() {
    var root = document.createElement('div');
    root.className = 'asst' + (CFG.dark ? ' dark' : '');
    root.style.setProperty('--asst-a', CFG.accent || '#3b82f6');
    root.style.setProperty('--asst-b', CFG.accent2 || '#6366f1');
    root.innerHTML =
      '<button class="asst-fab" id="asstFab" aria-label="Chat with ' + esc(CFG.name || 'assistant') + '">' +
        '<span class="asst-fab-ic"><i class="fa-solid fa-robot"></i></span>' +
        '<span class="asst-fab-label">' + esc(CFG.name || 'Assistant') + '<span class="asst-fab-sub">Ask me anything</span></span>' +
        '<span class="asst-fab-dot"></span>' +
      '</button>' +
      '<div class="asst-panel" id="asstPanel" aria-hidden="true">' +
        '<div class="asst-head">' +
          '<span class="asst-avatar">' + esc(CFG.avatar || 'A') + '</span>' +
          '<div class="asst-head-info"><h4>' + esc(CFG.name || 'Assistant') + '</h4><span><span class="online-dot"></span> Online \u00b7 ask me anything</span></div>' +
          '<button class="asst-close" id="asstClose" aria-label="Minimize"><i class="fa-solid fa-minus"></i></button>' +
        '</div>' +
        '<div class="asst-body" id="asstBody"></div>' +
        '<div class="asst-chips" id="asstChips"></div>' +
        '<form class="asst-input" id="asstForm">' +
          '<input type="text" id="asstField" placeholder="Type your message..." autocomplete="off" aria-label="Message the assistant">' +
          '<button type="submit" aria-label="Send"><i class="fa-solid fa-paper-plane"></i></button>' +
        '</form>' +
        '<div class="asst-credit">Built by <a href="https://github.com/remshabangash" target="_blank" rel="noopener">Remsha Bangash</a></div>' +
      '</div>';
    document.body.appendChild(root);
    return root;
  }

  function init() {
    var root = build();
    var fab = root.querySelector('#asstFab');
    var close = root.querySelector('#asstClose');
    var panel = root.querySelector('#asstPanel');
    var body = root.querySelector('#asstBody');
    var chips = root.querySelector('#asstChips');
    var form = root.querySelector('#asstForm');
    var field = root.querySelector('#asstField');
    var typingEl = null;
    var open = false;

    function bubble(text, cls) {
      var div = document.createElement('div');
      div.className = 'asst-msg ' + cls;
      div.innerHTML = text;
      body.appendChild(div);
      body.scrollTop = body.scrollHeight;
      return div;
    }

    function typing(on) {
      if (on) {
        typingEl = document.createElement('div');
        typingEl.className = 'asst-msg bot asst-typing';
        typingEl.innerHTML = '<i></i><i></i><i></i>';
        body.appendChild(typingEl);
      } else if (typingEl) {
        typingEl.remove();
        typingEl = null;
      }
      body.scrollTop = body.scrollHeight;
    }

    function respond(text) {
      typing(true);
      var delay = 550 + Math.min(900, Math.floor(text.length * 12));
      setTimeout(function () {
        typing(false);
        bubble(esc(replyFor(text)).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'), 'bot');
      }, delay);
    }

    function send(text) {
      text = (text || '').trim();
      if (!text) return;
      bubble(esc(text), 'user');
      field.value = '';
      respond(text);
    }

    function renderChips() {
      (CFG.chips || []).forEach(function (label) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'asst-chip';
        b.textContent = label;
        b.addEventListener('click', function () { send(label); });
        chips.appendChild(b);
      });
    }

    function setOpen(v) {
      open = v;
      root.classList.toggle('open', v);
      panel.setAttribute('aria-hidden', String(!v));
      if (v) field.focus();
    }

    fab.addEventListener('click', function () { setOpen(true); });
    close.addEventListener('click', function () { setOpen(false); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      send(field.value);
    });

    // Greeting on first open.
    var greeted = false;
    renderChips();
    fab.addEventListener('click', function () {
      if (!greeted) {
        greeted = true;
        bubble(esc(CFG.greeting || 'Hi there! How can I help you today?'), 'bot');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
