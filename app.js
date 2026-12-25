// Interactive Portfolio Controller · Maira Aijaz (Emil Kowalski + Impeccable Craft)

const toastEl = document.getElementById('toast');
const toastMsgEl = document.getElementById('toast-msg');
let toastTimer = null;
function showToast(msg) {
  toastMsgEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

// Blur-assisted state swap (masks abrupt DOM updates)
function blurSwap(el, fn) {
  if (!el) {
    fn();
    return;
  }
  el.classList.add('is-swapping');
  setTimeout(() => {
    fn();
    el.classList.remove('is-swapping');
  }, 85);
}

// Sliding Pill Indicator Helper
function moveIndicator(container, activeEl) {
  if (!container || !activeEl) return;
  const ind = container.querySelector('.pill-indicator');
  if (!ind || getComputedStyle(ind).display === 'none') return;
  ind.style.width = `${activeEl.offsetWidth}px`;
  ind.style.height = `${activeEl.offsetHeight}px`;
  ind.style.transform = `translate3d(${activeEl.offsetLeft}px, ${activeEl.offsetTop}px, 0)`;
}

function initIndicators() {
  document.querySelectorAll('.sandbox-tabs, .filter-bar, .seg-control').forEach((group) => {
    const active = group.querySelector('.active');
    if (active) moveIndicator(group, active);
  });
}
window.addEventListener('resize', initIndicators);
requestAnimationFrame(initIndicators);

// Morphing Copy Buttons
function triggerCopy(btn, text, toastLabel) {
  const label = btn.querySelector('.copy-label');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  btn.classList.add('is-copied');
  if (label) label.textContent = 'Copied';
  showToast(toastLabel || `Copied: ${text}`);
  clearTimeout(btn._copyTimer);
  btn._copyTimer = setTimeout(() => {
    btn.classList.remove('is-copied');
    if (label) label.textContent = 'Copy Email';
  }, 1800);
}

const copyEmailBtn = document.getElementById('copy-email-btn');
copyEmailBtn?.addEventListener('click', () => {
  triggerCopy(copyEmailBtn, 'mairaaijaz7@gmail.com', 'Copied: mairaaijaz7@gmail.com');
});

// Sandbox Tabs
const sandboxTabsWrap = document.querySelector('.sandbox-tabs');
const sandboxTabs = document.querySelectorAll('.sandbox-tab');
const sandboxPanels = document.querySelectorAll('.sandbox-panel');
function activateTab(tabName) {
  let activeBtn = null;
  sandboxTabs.forEach((t) => {
    const active = t.dataset.tab === tabName;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', String(active));
    if (active) activeBtn = t;
  });
  if (activeBtn) moveIndicator(sandboxTabsWrap, activeBtn);
  sandboxPanels.forEach((p) => {
    const match = p.id === `panel-${tabName}`;
    p.classList.toggle('active', match);
    p.hidden = !match;
  });
  requestAnimationFrame(initIndicators);
}
sandboxTabs.forEach((t) => t.addEventListener('click', () => activateTab(t.dataset.tab)));

document.querySelectorAll('[data-jump-tab]').forEach((el) => {
  el.addEventListener('click', () => activateTab(el.dataset.jumpTab));
});

// Sandbox 1: Azure Entra ID + 15m SAS Simulator
let azureIdentity = 'entra';
let sasRemaining = 0;
let sasInterval = null;
let currentSasUrl = '';
const azureAuditList = document.getElementById('azure-audit-list');
const azureTimerEl = document.getElementById('azure-timer');
const azureTokenBox = document.getElementById('azure-token-box');
const azureLockBadge = document.getElementById('azure-lock-badge');
const azureNoteBody = document.getElementById('azure-note-body');
const azureNotePreview = document.getElementById('azure-note-preview');
const azureSubjectEl = document.getElementById('azure-subject');
const azureCopyBtn = document.getElementById('azure-copy-url');
const azureExpireBtn = document.getElementById('azure-expire-btn');

const subjectNotes = {
  'computer-security': 'CS-401: Row Level Security (RLS), OWASP API Top 10, CSP headers & credential isolation notes.',
  'operating-systems': 'CS-302: xv6 CPU scheduler implementation, context switch latency & workload throughput analysis.',
  'cloud-computing': 'CS-415: Azure Blob Storage SAS policies, Microsoft Entra ID tokens & Azure SQL ledger tables.',
};

function prependAudit(text, cls = '') {
  const li = document.createElement('li');
  const now = new Date().toTimeString().slice(0, 8);
  li.textContent = `[${now}] ${text}`;
  if (cls) li.className = cls;
  azureAuditList.prepend(li);
  while (azureAuditList.children.length > 4) azureAuditList.lastElementChild.remove();
}

const segIdentity = document.getElementById('seg-identity');
document.querySelectorAll('[data-identity]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-identity]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    moveIndicator(segIdentity, btn);
    azureIdentity = btn.dataset.identity;
  });
});

function expireSasToken() {
  clearInterval(sasInterval);
  sasRemaining = 0;
  currentSasUrl = '';
  azureCopyBtn.disabled = true;
  azureExpireBtn.disabled = true;
  azureTimerEl.textContent = 'EXPIRED · 00:00';
  blurSwap(azureNotePreview, () => {
    azureLockBadge.textContent = 'LOCKED · SAS EXPIRED';
    azureNoteBody.textContent = 'The 15-minute SAS window has elapsed. Request a new Entra ID session to view.';
  });
  prependAudit('EXPIRED 15m SAS token (session closed)', 'log-err');
  showToast('SAS token expired (00:00)');
}

document.getElementById('azure-request-btn')?.addEventListener('click', () => {
  const subj = azureSubjectEl.value;
  if (azureIdentity === 'guest') {
    clearInterval(sasInterval);
    sasRemaining = 0;
    currentSasUrl = '';
    azureCopyBtn.disabled = true;
    azureExpireBtn.disabled = true;
    azureTimerEl.textContent = '401 · BLOCKED';
    blurSwap(azureTokenBox, () => {
      azureTokenBox.textContent = 'HTTP 401 Unauthorized: Microsoft Entra ID authentication required.';
    });
    blurSwap(azureNotePreview, () => {
      azureLockBadge.textContent = 'DENIED · NO ENTRA ID';
      azureNoteBody.textContent = 'Guest requests are rejected before any SAS token is minted.';
    });
    prependAudit(`DENIED guest -> ${subj} (401 Entra ID missing)`, 'log-err');
    showToast('401 Unauthorized: Entra ID required');
    return;
  }

  sasRemaining = 15 * 60;
  clearInterval(sasInterval);
  const renderTimer = () => {
    const m = String(Math.floor(sasRemaining / 60)).padStart(2, '0');
    const s = String(sasRemaining % 60).padStart(2, '0');
    azureTimerEl.textContent = `ACTIVE · ${m}:${s} LEFT`;
  };
  renderTimer();
  sasInterval = setInterval(() => {
    if (sasRemaining > 0) {
      sasRemaining -= 1;
      renderTimer();
    } else {
      expireSasToken();
    }
  }, 1000);

  currentSasUrl = `https://mairanotes.blob.core.windows.net/${subj}/notes.pdf?sv=2026-01&sp=r&se=+15m&sig=viewOnlyEntraBound`;
  azureCopyBtn.disabled = false;
  azureExpireBtn.disabled = false;

  blurSwap(azureTokenBox, () => {
    azureTokenBox.textContent = currentSasUrl;
  });
  blurSwap(azureNotePreview, () => {
    azureLockBadge.textContent = 'VIEW-ONLY · 15M SAS ACTIVE';
    azureNoteBody.textContent = subjectNotes[subj] || subjectNotes['computer-security'];
  });
  prependAudit(`ISSUED 15m view-only SAS to student@iba.edu.pk (${subj})`, 'log-ok');
  showToast('15-min view-only SAS token issued');
});

azureCopyBtn?.addEventListener('click', () => {
  if (!currentSasUrl) return;
  triggerCopy(azureCopyBtn, currentSasUrl, 'Copied SAS URL to clipboard');
});

azureExpireBtn?.addEventListener('click', expireSasToken);

document.getElementById('azure-download-btn')?.addEventListener('click', () => {
  prependAudit('BLOCKED download attempt (403 View-Only SAS Policy)', 'log-err');
  showToast('403 Forbidden: Downloads disabled on view-only SAS');
});

// Sandbox 2: Aura UI Fact-Drift Checker + 36-Layout Audit Stepper
const auraPanelOut = document.getElementById('aura-output-panel');
const auraStatus = document.getElementById('aura-status-pill');
const auraClaim = document.getElementById('aura-claim');
const auraDiag = document.getElementById('aura-diag');
const auraBenchCounter = document.getElementById('aura-bench-counter');
let benchTimer = null;

document.getElementById('aura-drift-btn')?.addEventListener('click', () => {
  blurSwap(auraPanelOut, () => {
    auraStatus.textContent = 'DRIFT DETECTED · 14/14';
    auraStatus.className = 'mono status-pill err';
    auraClaim.textContent = '99.4% accuracy across 5,000 samples';
    auraClaim.className = 'hl-err';
    auraDiag.textContent = 'BLOCKED: Claimed "99.4% / 5,000 samples" contradicts SRC-01 ("80.00% / 471 samples"). Layout quarantined.';
    auraDiag.className = 'mono diag-err';
  });
  showToast('Drift detected and quarantined');
});

document.getElementById('aura-reset-btn')?.addEventListener('click', () => {
  blurSwap(auraPanelOut, () => {
    auraStatus.textContent = 'VERIFIED · MATCH';
    auraStatus.className = 'mono status-pill ok';
    auraClaim.textContent = '80.00% federated accuracy (471 samples)';
    auraClaim.className = 'hl-ok';
    auraDiag.textContent = 'PASS: Numeric claim (80.00%, 471 samples) matches SRC-01 verbatim.';
    auraDiag.className = 'mono diag-ok';
  });
  showToast('Reverted to verified source fact');
});

document.getElementById('aura-bench-btn')?.addEventListener('click', () => {
  clearInterval(benchTimer);
  let checked = 0;
  let caught = 0;
  benchTimer = setInterval(() => {
    checked += 3;
    caught = Math.min(14, Math.round((checked / 36) * 14));
    auraBenchCounter.textContent = `${checked} / 36 CHECKED · ${caught} / 14 DRIFT CAUGHT`;
    if (checked >= 36) {
      clearInterval(benchTimer);
      showToast('Benchmark complete: 14/14 drifted layouts caught');
    }
  }, 45);
});

// Sandbox 3: Live Editable MedAssist PII Redactor + HEW Bilingual RTL
const medInput = document.getElementById('med-live-input');
const medClean = document.getElementById('med-clean-box');
const medPill = document.getElementById('med-emergency-pill');

function updatePiiOutput(text, animate = false) {
  const apply = () => {
    const scrubbed = text
      .replace(/\b\d{5}-\d{7}-\d\b/g, '[CNIC_REDACTED]')
      .replace(/\b03\d{2}-?\d{7}\b/g, '[PHONE_REDACTED]');
    medClean.textContent = `SENT TO GEMINI: "${scrubbed || '...'}"`;
    const isEmergency = /chest pain|unconscious|bleeding|stroke|breath/i.test(text);
    medPill.textContent = isEmergency ? 'EMERGENCY RULE: TRIGGERED' : 'EMERGENCY RULE: CLEAR';
    medPill.className = `mono status-pill ${isEmergency ? 'err' : 'ok'}`;
  };
  animate ? blurSwap(medClean, apply) : apply();
}

medInput?.addEventListener('input', () => updatePiiOutput(medInput.value, false));

document.getElementById('med-sample-pii')?.addEventListener('click', () => {
  const txt = 'My CNIC is 42101-8829102-1, call 0309-2668818, experiencing severe chest pain.';
  medInput.value = txt;
  updatePiiOutput(txt, true);
  showToast('PII scrubbed + emergency rule triggered');
});

document.getElementById('med-sample-normal')?.addEventListener('click', () => {
  const txt = 'Mild fever for 2 days, no allergies, requesting general physician follow-up.';
  medInput.value = txt;
  updatePiiOutput(txt, true);
  showToast('Standard sanitized intake ready');
});

const segLang = document.getElementById('seg-lang');
const hewCard = document.getElementById('hew-card');
const hewTitle = document.getElementById('hew-title');
const hewSub = document.getElementById('hew-sub');
document.querySelectorAll('[data-lang]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-lang]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    moveIndicator(segLang, btn);
    blurSwap(hewCard, () => {
      if (btn.dataset.lang === 'ur') {
        hewCard.setAttribute('dir', 'rtl');
        hewTitle.textContent = 'کلینک اپوائنٹمنٹ بک کریں';
        hewSub.textContent = 'مریض کا مرکزی ریکارڈ · برانچ آئسولیشن · مکمل آڈٹ لاگ';
      } else {
        hewCard.setAttribute('dir', 'ltr');
        hewTitle.textContent = 'Book Clinic Appointment';
        hewSub.textContent = 'Unified Patient Health Record · Branch-Isolated · Audit Logged';
      }
    });
  });
});

// Project Filters with Sliding Pill
const filterBar = document.querySelector('.filter-bar');
const filterPills = document.querySelectorAll('.filter-pill');
const projCards = document.querySelectorAll('.proj-card');
filterPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    filterPills.forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    moveIndicator(filterBar, pill);
    const f = pill.dataset.filter;
    projCards.forEach((card) => {
      card.hidden = f !== 'all' && !card.dataset.cat.includes(f);
    });
  });
});

// Smooth Animated Project Accordions
document.querySelectorAll('.acc-trigger').forEach((btn) => {
  btn.addEventListener('click', () => {
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!expanded));
  });
});

// Vaul-style Bottom Sheet / Modal with Swipe-Down Momentum Dismiss
const cvBackdrop = document.getElementById('cv-sheet-backdrop');
const cvSheet = document.getElementById('cv-sheet');
function openCvSheet() {
  if (!cvBackdrop || !cvSheet) return;
  cvSheet.style.transform = '';
  cvSheet.style.transition = '';
  cvBackdrop.setAttribute('data-open', 'true');
  cvBackdrop.setAttribute('aria-hidden', 'false');
}
function closeCvSheet() {
  if (!cvBackdrop || !cvSheet) return;
  cvSheet.style.transform = '';
  cvSheet.style.transition = '';
  cvBackdrop.setAttribute('data-open', 'false');
  cvBackdrop.setAttribute('aria-hidden', 'true');
}
['open-cv-top', 'open-cv-hero', 'open-cv-dock'].forEach((id) => {
  document.getElementById(id)?.addEventListener('click', () => {
    showToast('Downloading Maira_CV.pdf...');
  });
});
document.getElementById('close-cv-sheet')?.addEventListener('click', closeCvSheet);
cvBackdrop?.addEventListener('click', (e) => {
  if (e.target === cvBackdrop) closeCvSheet();
});

// Mobile Swipe-Down Gesture on Sheet Handle
const dragHandle = document.getElementById('cv-drag-handle');
let dragStartY = 0;
let dragStartTime = 0;
let currentDeltaY = 0;
let isDraggingSheet = false;

dragHandle?.addEventListener('pointerdown', (e) => {
  if (window.innerWidth > 820) return;
  isDraggingSheet = true;
  dragStartY = e.clientY;
  dragStartTime = Date.now();
  currentDeltaY = 0;
  cvSheet.style.transition = 'none';
  dragHandle.setPointerCapture(e.pointerId);
});

dragHandle?.addEventListener('pointermove', (e) => {
  if (!isDraggingSheet) return;
  const rawDelta = e.clientY - dragStartY;
  // Rubber-band upward drag; 1:1 downward drag
  currentDeltaY = rawDelta < 0 ? rawDelta * 0.2 : rawDelta;
  cvSheet.style.transform = `translateY(${currentDeltaY}px)`;
});

function endSheetDrag() {
  if (!isDraggingSheet) return;
  isDraggingSheet = false;
  const elapsed = Math.max(1, Date.now() - dragStartTime);
  const velocity = currentDeltaY / elapsed;
  cvSheet.style.transition = '';
  if (currentDeltaY > 90 || velocity > 0.11) {
    closeCvSheet();
  } else {
    cvSheet.style.transform = '';
  }
}
dragHandle?.addEventListener('pointerup', endSheetDrag);
dragHandle?.addEventListener('pointercancel', endSheetDrag);

// Scroll-Spy for Desktop Nav & Mobile Bottom Dock
const spyTargets = ['hero', 'sandboxes', 'projects', 'experience', 'research']
  .map((id) => document.getElementById(id))
  .filter(Boolean);

if ('IntersectionObserver' in window) {
  const spyObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        document.querySelectorAll('.desktop-nav a[data-spy]').forEach((a) => {
          a.classList.toggle('is-active', a.dataset.spy === id);
        });
        document.querySelectorAll('.mobile-dock .dock-item[data-spy]').forEach((d) => {
          d.classList.toggle('active', d.dataset.spy === id);
        });
      });
    },
    { rootMargin: '-30% 0px -55% 0px', threshold: 0.01 }
  );
  spyTargets.forEach((sec) => spyObserver.observe(sec));
}

// Instant Command Palette (⌘K / Ctrl+K, no animation per Emil Kowalski)
const cmdBackdrop = document.getElementById('cmd-backdrop');
const cmdInput = document.getElementById('cmd-input');
const cmdItems = document.querySelectorAll('#cmd-list li');
function openCmd() {
  cmdBackdrop.hidden = false;
  cmdInput.value = '';
  cmdItems.forEach((li) => (li.hidden = false));
  cmdInput.focus();
}
function closeCmd() { cmdBackdrop.hidden = true; }

document.getElementById('open-cmd')?.addEventListener('click', openCmd);
cmdBackdrop?.addEventListener('click', (e) => {
  if (e.target === cmdBackdrop) closeCmd();
});
cmdInput?.addEventListener('input', () => {
  const q = cmdInput.value.trim().toLowerCase();
  cmdItems.forEach((li) => {
    li.hidden = !li.textContent.toLowerCase().includes(q);
  });
});
document.querySelectorAll('#cmd-list button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const act = btn.dataset.action;
    closeCmd();
    if (act === 'scroll') document.querySelector(btn.dataset.target)?.scrollIntoView();
    if (act === 'cv') {
      const a = document.createElement('a');
      a.href = 'cv/Maira_CV.pdf';
      a.download = 'Maira_CV.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Downloading Maira_CV.pdf...');
    }
    if (act === 'copy-email') triggerCopy(copyEmailBtn, 'mairaaijaz7@gmail.com', 'Copied: mairaaijaz7@gmail.com');
  });
});

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    cmdBackdrop.hidden ? openCmd() : closeCmd();
  }
  if (e.key === 'Escape') {
    closeCmd();
    closeCvSheet();
  }
});
