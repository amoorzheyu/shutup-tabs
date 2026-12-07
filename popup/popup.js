import { defaults, active, host, minutes } from '../utils/rules.js';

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
let audioStats = { audible: 0, silenced: 0 };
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

function renderStage(now) {
  const mode = getMode(config);
  const isMuted = active(config, now, holidayCache);
  const isNoisy = !isMuted && audioStats.audible > 0;

  document.body.classList.toggle('state-silenced', isMuted);
  document.body.classList.toggle('state-noisy', isNoisy);

  // Header hardware mode code
  if (isMuted) {
    $('modeCode').textContent = mode === 'schedule' ? 'AUTO · MUTE' : 'MUTED';
  } else if (isNoisy) {
    $('modeCode').textContent = 'AUDIO LIVE';
  } else if (mode === 'schedule') {
    $('modeCode').textContent = 'STANDBY';
  } else {
    $('modeCode').textContent = 'LIVE';
  }

  // Acoustic stage copy & metrics
  if (isMuted) {
    $('stageStatus').textContent = mode === 'schedule' ? '定时静音生效中' : '全局静音中';
    $('stageHeadline').textContent = mode === 'schedule' ? '专注静默中' : '世界安静了';
    $('stageMetric').textContent =
      audioStats.silenced > 0 ? `已静音 ${audioStats.silenced} 个标签页` : '全站静默';
    $('stageHint').textContent = '点击恢复声音';
  } else if (isNoisy) {
    $('stageStatus').textContent = '检测到发声';
    $('stageHeadline').textContent = `${audioStats.audible} 个网页正在发声`;
    $('stageMetric').textContent = mode === 'schedule' ? '定时待命中' : '未静音';
    $('stageHint').textContent = '点击一键闭嘴';
  } else if (mode === 'schedule') {
    $('stageStatus').textContent = '定时待命中';
    $('stageHeadline').textContent = '到点自动静默';
    $('stageMetric').textContent = '当前允许发声';
    $('stageHint').textContent = '点击立即静音';
  } else {
    $('stageStatus').textContent = '未静音';
    $('stageHeadline').textContent = '允许网页发声';
    $('stageMetric').textContent = '当前安静';
    $('stageHint').textContent = '点击立即静音';
  }

  // Sliding 3-way mode track
  const track = $('modeTrack');
  track.style.setProperty('--index', String(MODE_INDEX[mode]));
  track.classList.toggle('is-engaged', mode !== 'off');

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    const selected = btn.dataset.mode === mode;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-checked', String(selected));
  });

  $('scheduleCollapse').classList.toggle('is-open', mode === 'schedule');
}

function renderSchedule(now) {
  document.querySelectorAll('.day-tab').forEach((btn) => {
    const selected = btn.dataset.day === config.dayMode;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-checked', String(selected));
  });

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
      !config.manualMute &&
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

    const left = document.createElement('div');
    left.className = 'domain-left';

    const dot = document.createElement('span');
    dot.className = 'domain-dot';
    dot.setAttribute('aria-hidden', 'true');

    const name = document.createElement('span');
    name.className = 'domain-name';
    name.textContent = domain;
    name.title = domain;

    left.append(dot, name);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-remove';
    delBtn.innerHTML = REMOVE_SVG;
    delBtn.setAttribute('aria-label', `移除 ${domain}`);
    delBtn.onclick = () => {
      config.whitelist = config.whitelist.filter((d) => d !== domain);
      save();
    };

    li.append(left, delBtn);
    listEl.append(li);
  }
}

function render() {
  const now = new Date();
  renderStage(now);
  renderSchedule(now);
  renderWhitelist();
}

async function save() {
  try {
    await chrome.storage.local.set({ config });
    render();
    // Re-read tab mute counts right after background sync settles
    setTimeout(async () => {
      await refreshTabStats();
      renderStage(new Date());
    }, 180);
  } catch (err) {
    showToast(err?.message || '保存失败', true);
  }
}

async function init() {
  const [stored] = await Promise.all([
    chrome.storage.local.get(['config', 'holidayCache']),
    refreshTabStats(),
  ]);

  config = normalizeConfig(stored.config);
  holidayCache = stored.holidayCache || {};

  // Clicking the acoustic stage toggles instant silence <-> off
  $('acousticStage').onclick = () => {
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
