import {bundledHolidays} from '../utils/bundled-holidays.js';
import { defaults, active, host, minutes } from '../utils/rules.js';
import { getMessages, resolveLang } from '../utils/i18n.js';

const $ = (id) => document.getElementById(id);

const MODE_INDEX = { off: 0, always: 1, schedule: 2 };

const REMOVE_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
`;

function normalizeConfig(raw) {
  const merged = { ...defaults, ...raw };
  return {
    ...merged,
    timeRanges: (merged.timeRanges || []).map((r) => ({ ...r })),
    whitelist: [...(merged.whitelist || [])],
    language: merged.language || 'auto',
  };
}

function getMode(c) {
  if (c.manualMute) return 'always';
  if (c.scheduleEnabled) return 'schedule';
  return 'off';
}

function setMode(c, mode) {
  c.manualMute = mode === 'always';
  c.scheduleEnabled = mode === 'schedule';
}

let config = normalizeConfig();
let holidayCache = {};
let currentDomain = '';
let shortcuts = {};
let audioStats = { audible: 0, silenced: 0 };
let view = 'main';
let lastMuted = null;
let toastTimer = null;

const SHORTCUT_ITEMS = [
  { name: 'toggle-mute', labelKey: 'shortcutToggleMute' },
  { name: 'toggle-schedule', labelKey: 'shortcutToggleSchedule' },
  { name: 'toggle-whitelist', labelKey: 'shortcutToggleWhitelist' },
];

function t() {
  return getMessages(config.language);
}

function showToast(message, isError = false) {
  const el = $('toast');
  clearTimeout(toastTimer);
  el.textContent = message;
  el.classList.toggle('is-error', isError);
  el.hidden = false;
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

function nextDefaultRange(existing) {
  const presets = [
    { start: '09:00', end: '18:30' },
    { start: '13:30', end: '18:00' },
    { start: '22:00', end: '07:00' },
  ];
  for (const preset of presets) {
    if (!existing.some((r) => r.start === preset.start && r.end === preset.end)) {
      return { ...preset };
    }
  }
  return { start: '09:00', end: '18:30' };
}

async function refreshTabStats() {
  try {
    const [allTabs, activeTabs] = await Promise.all([
      chrome.tabs.query({}),
      chrome.tabs.query({ active: true, currentWindow: true }),
    ]);

    currentDomain = host(activeTabs[0]?.url);

    let audible = 0;
    let silenced = 0;
    const extId = chrome.runtime?.id;

    for (const tab of allTabs) {
      const muted = Boolean(tab.mutedInfo?.muted);
      const byUs =
        muted &&
        tab.mutedInfo?.reason === 'extension' &&
        (!extId || tab.mutedInfo?.extensionId === extId);

      if (byUs) silenced += 1;
      else if (tab.audible && !muted) audible += 1;
    }

    audioStats = { audible, silenced };
  } catch {
    // Ignore tab query errors in restricted contexts.
  }
}

async function refreshShortcuts() {
  try {
    const commands = await chrome.commands?.getAll();
    const map = {};
    for (const cmd of commands || []) {
      map[cmd.name] = cmd.shortcut || '';
    }
    shortcuts = map;
  } catch {
    shortcuts = {};
  }
}

function renderStaticText() {
  const msg = t();
  const lang = resolveLang(config.language);

  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = msg.appName;

  $('brandName').textContent = msg.appName;
  $('openSettings').setAttribute('aria-label', msg.settings);
  $('openSettings').title = msg.settings;

  document.querySelector('[data-mode="off"]').textContent = msg.modeOff;
  document.querySelector('[data-mode="always"]').textContent = msg.modeAlways;
  document.querySelector('[data-mode="schedule"]').textContent = msg.modeSchedule;

  document.querySelector('[data-day="everyday"]').textContent = msg.dayEveryday;
  document.querySelector('[data-day="weekday"]').textContent = msg.dayWeekday;
  document.querySelector('[data-day="cn_workday"]').textContent = msg.dayCnWorkday;

  $('holidayWarn').textContent = msg.holidayWarn;
  $('addRangeLabel').textContent = msg.addRange;
  $('whitelistHeading').textContent = msg.whitelistTitle;
  $('whitelistEmpty').textContent = msg.whitelistEmpty;

  // Settings view strings
  $('backLabel').textContent = msg.back;
  $('settingsTitle').textContent = msg.settings;
  $('langHeading').textContent = msg.langTitle;
  document.querySelector('[data-lang="auto"]').textContent = msg.langAuto;
  document.querySelector('[data-lang="zh"]').textContent = msg.langZh;
  document.querySelector('[data-lang="en"]').textContent = msg.langEn;
  $('shortcutHeading').textContent = msg.shortcutTitle;
  $('shortcutHint').textContent = msg.shortcutHint;
  $('repoLabel').textContent = msg.aboutRepo;

  const ver = chrome.runtime?.getManifest?.()?.version;
  $('appVersion').textContent = ver ? `v${ver}` : '';
}

function renderHero(now) {
  const msg = t();
  const mode = getMode(config);
  const isMuted = active(config, now, holidayCache);
  const isNoisy = !isMuted && audioStats.audible > 0;

  document.body.classList.toggle('state-silenced', isMuted);
  document.body.classList.toggle('state-noisy', isNoisy);

  if (lastMuted !== null && lastMuted !== isMuted) {
    const coin = $('mascotCoin');
    coin.classList.remove('flip-to-mute', 'flip-to-live');
    void coin.offsetWidth;
    coin.classList.add(isMuted ? 'flip-to-mute' : 'flip-to-live');
  }
  lastMuted = isMuted;

  if (isMuted) {
    $('statusLabel').textContent = mode === 'schedule' ? msg.statusScheduled : msg.statusMuted;
    $('heroTitle').textContent = mode === 'schedule' ? msg.heroScheduledTitle : msg.heroMutedTitle;
    $('heroSub').textContent = msg.heroMutedSub(audioStats.silenced);
  } else if (isNoisy) {
    $('statusLabel').textContent = msg.statusAudible(audioStats.audible);
    $('heroTitle').textContent = msg.heroNoisyTitle;
    $('heroSub').textContent = msg.heroNoisySub;
  } else if (mode === 'schedule') {
    $('statusLabel').textContent = msg.statusStandby;
    $('heroTitle').textContent = msg.heroStandbyTitle;
    $('heroSub').textContent = msg.heroStandbySub;
  } else {
    $('statusLabel').textContent = msg.statusUnmuted;
    $('heroTitle').textContent = msg.heroLiveTitle;
    $('heroSub').textContent = msg.heroLiveSub;
  }

  $('modeTrack').style.setProperty('--index', String(MODE_INDEX[mode]));

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    const selected = btn.dataset.mode === mode;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-checked', String(selected));
  });

  $('scheduleCollapse').classList.toggle('is-open', mode === 'schedule');
}

function renderSchedule(now) {
  const msg = t();

  document.querySelectorAll('.day-tab').forEach((btn) => {
    const selected = btn.dataset.day === config.dayMode;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-checked', String(selected));
  });

  const missingHoliday =
    config.dayMode === 'cn_workday' && !holidayCache[now.getFullYear()] && !bundledHolidays[now.getFullYear()];
  $('holidayWarn').hidden = !missingHoliday;

  const rangesEl = $('ranges');
  rangesEl.replaceChildren();

  config.timeRanges.forEach((range, index) => {
    const startMin = minutes(range.start);
    const endMin = minutes(range.end);
    const isInvalid = startMin === endMin;
    const isOvernight = startMin > endMin;

    const row = document.createElement('div');
    row.className = 'range-row';
    if (isInvalid) row.classList.add('is-invalid');

    const startInput = document.createElement('input');
    startInput.type = 'time';
    startInput.className = 'time-input';
    startInput.value = range.start;
    startInput.setAttribute('aria-label', msg.startTime);
    startInput.onchange = () => {
      if (startInput.value) {
        range.start = startInput.value;
        save();
      }
    };

    const sep = document.createElement('span');
    sep.className = 'range-sep';
    sep.textContent = '–';
    sep.setAttribute('aria-hidden', 'true');

    const endInput = document.createElement('input');
    endInput.type = 'time';
    endInput.className = 'time-input';
    endInput.value = range.end;
    endInput.setAttribute('aria-label', msg.endTime);
    endInput.onchange = () => {
      if (endInput.value) {
        range.end = endInput.value;
        save();
      }
    };

    row.append(startInput, sep, endInput);

    if (isInvalid) {
      const tag = document.createElement('span');
      tag.className = 'range-tag tag-invalid';
      tag.textContent = msg.tagInvalid;
      tag.title = msg.tagInvalidTip;
      row.append(tag);
    } else if (isOvernight) {
      const tag = document.createElement('span');
      tag.className = 'range-tag tag-overnight';
      tag.textContent = msg.tagOvernight;
      tag.title = msg.tagOvernightTip;
      row.append(tag);
    }

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-remove';
    delBtn.innerHTML = REMOVE_SVG;
    delBtn.setAttribute('aria-label', msg.removeRange);
    delBtn.onclick = () => {
      config.timeRanges.splice(index, 1);
      save();
    };
    row.append(delBtn);

    rangesEl.append(row);
  });
}

function renderWhitelist() {
  const msg = t();
  const btn = $('currentBtn');

  if (!currentDomain) {
    btn.disabled = true;
    btn.classList.remove('is-added');
    btn.textContent = msg.addCurrent;
    btn.title = msg.addCurrentUnsupported;
  } else if (config.whitelist.includes(currentDomain)) {
    btn.disabled = true;
    btn.classList.add('is-added');
    btn.textContent = msg.alreadyAllowed;
    btn.title = msg.alreadyAllowedTip(currentDomain);
  } else {
    btn.disabled = false;
    btn.classList.remove('is-added');
    btn.textContent = msg.addCurrent;
    btn.title = msg.addCurrentTip(currentDomain);
  }

  const listEl = $('whitelist');
  listEl.replaceChildren();
  $('whitelistEmpty').hidden = config.whitelist.length > 0;

  for (const domain of config.whitelist) {
    const li = document.createElement('li');
    li.className = 'whitelist-item';

    const name = document.createElement('span');
    name.className = 'domain-name';
    name.textContent = domain;
    name.title = domain;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-remove';
    delBtn.innerHTML = REMOVE_SVG;
    delBtn.setAttribute('aria-label', msg.removeDomain(domain));
    delBtn.onclick = () => {
      config.whitelist = config.whitelist.filter((d) => d !== domain);
      save();
    };

    li.append(name, delBtn);
    listEl.append(li);
  }
}

function renderSettings() {
  const msg = t();

  $('mainView').hidden = view !== 'main';
  $('settingsView').hidden = view !== 'settings';

  document.querySelectorAll('.lang-tab').forEach((btn) => {
    const selected = btn.dataset.lang === config.language;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-checked', String(selected));
  });

  $('shortcutBtn').textContent = msg.shortcutConfigure;

  const listEl = $('shortcutList');
  listEl.replaceChildren();
  for (const item of SHORTCUT_ITEMS) {
    const li = document.createElement('li');
    li.className = 'shortcut-row';

    const label = document.createElement('span');
    label.className = 'shortcut-name';
    label.textContent = msg[item.labelKey];

    const keyEl = document.createElement('kbd');
    const bound = shortcuts[item.name] || '';
    keyEl.className = bound ? 'keycap' : 'keycap is-unset';
    keyEl.textContent = bound || msg.shortcutUnset;

    li.append(label, keyEl);
    listEl.append(li);
  }
}

function render() {
  const now = new Date();
  renderStaticText();
  renderHero(now);
  renderSchedule(now);
  renderWhitelist();
  renderSettings();
}

async function save() {
  try {
    await chrome.storage.local.set({ config });
    render();
    setTimeout(async () => {
      await refreshTabStats();
      renderHero(new Date());
    }, 180);
  } catch (err) {
    showToast(err?.message || t().saveError, true);
  }
}

async function init() {
  const [stored] = await Promise.all([
    chrome.storage.local.get(['config', 'holidayCache']),
    refreshTabStats(),
    refreshShortcuts(),
  ]);

  config = normalizeConfig(stored.config);
  holidayCache = stored.holidayCache || {};

  $('openSettings').onclick = async () => {
    await refreshShortcuts();
    view = 'settings';
    renderSettings();
  };

  $('closeSettings').onclick = () => {
    view = 'main';
    renderSettings();
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && view === 'settings') {
      view = 'main';
      renderSettings();
    }
  });

  document.querySelectorAll('.lang-tab').forEach((btn) => {
    btn.onclick = () => {
      const lang = btn.dataset.lang;
      if (config.language !== lang) {
        config.language = lang;
        save();
      }
    };
  });

  $('shortcutBtn').onclick = () => {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  };

  $('heroBtn').onclick = () => {
    const isMuted = active(config, new Date(), holidayCache);
    setMode(config, isMuted ? 'off' : 'always');
    save();
  };

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.onclick = () => {
      const next = btn.dataset.mode;
      if (getMode(config) !== next) {
        setMode(config, next);
        save();
      }
    };
  });

  document.querySelectorAll('.day-tab').forEach((btn) => {
    btn.onclick = () => {
      const day = btn.dataset.day;
      if (config.dayMode !== day) {
        config.dayMode = day;
        save();
      }
    };
  });

  $('addRange').onclick = () => {
    config.timeRanges.push(nextDefaultRange(config.timeRanges));
    save();
  };

  $('currentBtn').onclick = () => {
    if (!currentDomain) {
      showToast(t().noDomainError, true);
      return;
    }
    if (!config.whitelist.includes(currentDomain)) {
      config.whitelist.push(currentDomain);
      save();
    }
  };

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.holidayCache) {
      holidayCache = changes.holidayCache.newValue || {};
      render();
    }
    if (changes.config && changes.config.newValue) {
      config = normalizeConfig(changes.config.newValue);
      render();
    }
  });

  render();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.body.classList.add('is-ready');
    });
  });
}

init();
