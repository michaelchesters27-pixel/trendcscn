export function londonNowParts() {
  const tz = process.env.APP_TIMEZONE || 'Europe/London';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour12: false,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).formatToParts(new Date());
  const get = type => parts.find(p => p.type === type)?.value || '';
  const hh = Number(get('hour'));
  const mm = Number(get('minute'));
  const weekday = get('weekday');
  return { hh, mm, hhmm: hh * 100 + mm, weekday, tz };
}

export function getScheduleState(force = false) {
  const { hhmm, weekday } = londonNowParts();
  const weekdayOpen = ['Mon','Tue','Wed','Thu','Fri'].includes(weekday);
  if (!weekdayOpen && !force) {
    return {
      mode: 'CLOSED',
      marketOpen: false,
      activeWindow: false,
      monitorWindow: false,
      canOpenNewTrades: false,
      summary: 'Market closed — next scan Monday 07:00',
      nextScanText: 'Monday 07:00'
    };
  }
  if (force) {
    return {
      mode: 'FORCED',
      marketOpen: true,
      activeWindow: true,
      monitorWindow: false,
      canOpenNewTrades: true,
      summary: '[TEST] Forced test mode',
      nextScanText: 'Manual'
    };
  }
  if (hhmm < 700) {
    return {
      mode: 'CLOSED',
      marketOpen: false,
      activeWindow: false,
      monitorWindow: false,
      canOpenNewTrades: false,
      summary: 'Market closed — next scan 07:00',
      nextScanText: '07:00'
    };
  }
  if (hhmm >= 700 && hhmm < 1700) {
    return {
      mode: 'ACTIVE',
      marketOpen: true,
      activeWindow: true,
      monitorWindow: false,
      canOpenNewTrades: true,
      summary: 'Active session — scanning every 15 minutes',
      nextScanText: 'Every 15 minutes'
    };
  }
  if (hhmm >= 1700 && hhmm < 2200) {
    return {
      mode: 'MONITOR',
      marketOpen: true,
      activeWindow: false,
      monitorWindow: true,
      canOpenNewTrades: false,
      summary: 'Monitoring only — updates only, no new trade ideas',
      nextScanText: 'Every 2 hours'
    };
  }
  return {
    mode: 'CLOSED',
    marketOpen: false,
    activeWindow: false,
    monitorWindow: false,
    canOpenNewTrades: false,
    summary: 'Market closed — next scan Monday 07:00',
    nextScanText: 'Monday 07:00'
  };
}

export function json(statusCode, payload) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload)
  };
}

export function round5(n) {
  return typeof n === 'number' ? Math.round(n * 100000) / 100000 : null;
}
