import { defaults, active, host, minutes } from '../utils/rules.js';

const $ = (id) => document.getElementById(id);

const MODE_LABELS = {
  everyday: '每天',
  weekday: '周一至周五',
  cn_workday: '法定上班日',
};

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
  };
}

let config = normalizeConfig();
let holidayCache = {};
let currentDomain = '';
let toastTimer = null;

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

function renderStatus(now) {
  const isMuted = active(config, now, holidayCache);
  const isScheduledNow = !config.manualMute && isMuted;

  const pill = $('statusPill');
  pill.classList.toggle('is-active', isMuted);
  $('statusText').textContent = isMuted ? '静音中' : '未静音';

  const heroCard = $('heroCard');
  heroCard.classList.toggle('is-manual', config.manualMute);
  heroCard.classList.toggle('is-scheduled', isScheduledNow);
  $('manualMute').checked = config.manualMute;

  const heroSub = $('heroSub');
  if (isScheduledNow) {
    heroSub.textContent = '定时静音生效中';
    heroSub.hidden = false;
  } else {
    heroSub.hidden = true;
  }
}

function renderSchedule(now) {
  $('scheduleEnabled').checked = config.scheduleEnabled;
  $('scheduleCollapse').classList.toggle('is-open', config.scheduleEnabled);

  // Subtle 1-line summary only when collapsed
  const summary = $('scheduleSummary');
  if (!config.scheduleEnabled && config.timeRanges.length > 0) {
    const first = config.timeRanges[0];
    const more = config.timeRanges.length > 1 ? ` 等 ${config.timeRanges.length} 个时段` : '';
    summary.textContent = `${MODE_LABELS[config.dayMode] || ''} · ${first.start}–${first.end}${more}`;
    summary.hidden = false;
  } else {
    summary.hidden = true;
  }

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    const selected = btn.dataset.mode === config.dayMode;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-checked', String(selected));
  });

  // Only show holiday banner when data is actually missing
  const missingHoliday =
    config.dayMode === 'cn_workday' && !holidayCache[now.getFullYear()];
  $('holidayWarn').hidden = !missingHoliday;

  const rangesEl = $('ranges');
  rangesEl.replaceChildren();

  config.timeRanges.forEach((range, index) => {
    const startMin = minutes(range.start);
    const endMin = minutes(range.end);
    const isInvalid = startMin === endMin;
    const isOvernight = startMin > endMin;
    const isRowActive =
      config.scheduleEnabled &&
      !isInvalid &&
      active({ ...config, manualMute: false, timeRanges: [range] }, now, holidayCache);

    const row = document.createElement('div');
    row.className = 'range-row';
    if (isInvalid) row.classList.add('is-invalid');
    else if (isRowActive) row.classList.add('is-active');

    const startInput = document.createElement('input');
    startInput.type = 'time';
    startInput.className = 'time-input';
    startInput.value = range.start;
    startInput.setAttribute('aria-label', '开始时间');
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
    endInput.setAttribute('aria-label', '结束时间');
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
      tag.textContent = '无效';
      tag.title = '相同起止时间不生效';
      row.append(tag);
    } else if (isOvernight) {
      const tag = document.createElement('span');
      tag.className = 'range-tag tag-overnight';
      tag.textContent = '次日';
      tag.title = '跨天时段按开始当天判断生效日';
      row.append(tag);
    }

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-remove';
    delBtn.innerHTML = REMOVE_SVG;
    delBtn.setAttribute('aria-label', '删除时间段');
    delBtn.onclick = () => {
      config.timeRanges.splice(index, 1);
      save();
    };
    row.append(delBtn);

    rangesEl.append(row);
  });
}

function renderWhitelist() {
  const btn = $('currentBtn');
  if (!currentDomain) {
    btn.disabled = true;
    btn.classList.remove('is-added');
    btn.textContent = '+ 当前网站';
    btn.title = '当前页面不支持添加';
  } else if (config.whitelist.includes(currentDomain)) {
    btn.disabled = true;
    btn.classList.add('is-added');
    btn.textContent = '已放行';
    btn.title = `${currentDomain} 已在白名单`;
  } else {
    btn.disabled = false;
    btn.classList.remove('is-added');
    btn.textContent = '+ 当前网站';
    btn.title = `添加 ${currentDomain}`;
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
    delBtn.setAttribute('aria-label', `移除 ${domain}`);
    delBtn.onclick = () => {
      config.whitelist = config.whitelist.filter((d) => d !== domain);
      save();
    };

    li.append(name, delBtn);
    listEl.append(li);
  }
}

function render() {
  const now = new Date();
  renderStatus(now);
  renderSchedule(now);
  renderWhitelist();
}

async function save() {
  try {
    await chrome.storage.local.set({ config });
    render();
  } catch (err) {
    showToast(err?.message || '保存失败', true);
  }
}

async function init() {
  const [stored, tabs] = await Promise.all([
    chrome.storage.local.get(['config', 'holidayCache']),
    chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []),
  ]);

  config = normalizeConfig(stored.config);
  holidayCache = stored.holidayCache || {};
  currentDomain = host(tabs[0]?.url);

  $('manualMute').onchange = () => {
    config.manualMute = $('manualMute').checked;
    save();
  };

  $('scheduleEnabled').onchange = () => {
    config.scheduleEnabled = $('scheduleEnabled').checked;
    save();
  };

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.onclick = () => {
      const mode = btn.dataset.mode;
      if (config.dayMode !== mode) {
        config.dayMode = mode;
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
      showToast('当前页面没有可添加的域名', true);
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
}

init();
