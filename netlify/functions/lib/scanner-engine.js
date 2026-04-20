import { getSupabase } from './supabase.js';
import { getScheduleState, londonNowParts, round5 } from './helpers.js';

function buildDemoDecision(schedule, force = false) {
  // Placeholder deterministic engine structure.
  // Replace candle logic here with Twelve Data reads.
  if (!schedule.canOpenNewTrades) {
    return {
      state: 'NO_TRADE',
      summary: schedule.summary,
      bias: 'NEUTRAL',
      trendContext: 'Outside active trade-idea window',
      pullbackContext: '-',
      confirmationContext: '-',
      idea: null
    };
  }

  if (force) {
    const entry = 1.0850;
    const stop = 1.0835;
    const risk = entry - stop;
    const target = entry + (risk * 2);
    return {
      state: 'BUY_IDEA',
      summary: '[TEST] Trend continuation buy idea',
      bias: 'BULLISH',
      trendContext: '1H bullish structure intact',
      pullbackContext: 'Pullback held prior breakout shelf',
      confirmationContext: 'Continuation candle confirmed',
      idea: {
        direction: 'BUY',
        entry: round5(entry),
        stop: round5(stop),
        target: round5(target),
        rr: '1:2',
        setupNote: 'Forced test mode'
      }
    };
  }

  return {
    state: 'NO_TRADE',
    summary: 'No qualifying continuation setup on this scan',
    bias: 'NEUTRAL',
    trendContext: 'Trend filter not fully aligned',
    pullbackContext: 'No clean pullback in value zone',
    confirmationContext: 'No valid continuation break',
    idea: null
  };
}

async function upsertState(supabase, payload) {
  const row = {
    id: 1,
    scanner_name: 'Trend Continuation Scanner',
    scanner_code: 'trend-continuation',
    pair: process.env.PAIR || 'EUR/USD',
    state: payload.state,
    summary: payload.summary,
    next_scan_text: payload.nextScanText,
    market_open: payload.marketOpen,
    active_window: payload.activeWindow,
    monitor_window: payload.monitorWindow,
    can_open_new_trades: payload.canOpenNewTrades,
    bias: payload.bias,
    trend_context: payload.trendContext,
    pullback_context: payload.pullbackContext,
    confirmation_context: payload.confirmationContext,
    rr_model: '1:2 fixed',
    last_scan_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  const { error } = await supabase.from('scanner_state').upsert(row, { onConflict: 'id' });
  if (error) throw error;
}

async function maybeInsertIdea(supabase, decision) {
  if (!decision.idea) return;
  const row = {
    scanner_code: 'trend-continuation',
    pair: process.env.PAIR || 'EUR/USD',
    direction: decision.idea.direction,
    state: decision.state,
    entry: decision.idea.entry,
    stop: decision.idea.stop,
    target: decision.idea.target,
    rr: decision.idea.rr,
    bias: decision.bias,
    setup_note: decision.idea.setupNote,
    status: 'ACTIVE'
  };
  const { error } = await supabase.from('trade_ideas').insert(row);
  if (error) throw error;
}

async function buildDashboardPayload(supabase) {
  const [{ data: stateRow, error: stateErr }, { data: ideas, error: ideasErr }] = await Promise.all([
    supabase.from('scanner_state').select('*').eq('id', 1).single(),
    supabase.from('trade_ideas').select('*').order('created_at', { ascending: false }).limit(25)
  ]);
  if (stateErr) throw stateErr;
  if (ideasErr) throw ideasErr;

  const counts = { totalIdeas: 0, wins: 0, losses: 0, active: 0, passed: 0, expired: 0, close: 0 };
  for (const row of ideas || []) {
    counts.totalIdeas += 1;
    const s = (row.status || '').toUpperCase();
    if (s === 'WON') counts.wins += 1;
    else if (s === 'LOST') counts.losses += 1;
    else if (s === 'ACTIVE') counts.active += 1;
    else if (s === 'PASSED') counts.passed += 1;
    else if (s === 'EXPIRED') counts.expired += 1;
  }
  counts.winRate = counts.wins + counts.losses > 0 ? `${Math.round((counts.wins / (counts.wins + counts.losses)) * 100)}%` : '0%';

  return {
    ok: true,
    scanner: {
      name: stateRow.scanner_name,
      code: stateRow.scanner_code,
      pair: stateRow.pair,
      state: stateRow.state,
      summary: stateRow.summary,
      nextScanText: stateRow.next_scan_text,
      marketOpen: stateRow.market_open,
      activeWindow: stateRow.active_window,
      monitorWindow: stateRow.monitor_window,
      canOpenNewTrades: stateRow.can_open_new_trades,
      bias: stateRow.bias,
      trendContext: stateRow.trend_context,
      pullbackContext: stateRow.pullback_context,
      confirmationContext: stateRow.confirmation_context,
      rrModel: stateRow.rr_model,
      lastScanAt: stateRow.last_scan_at
    },
    stats: counts,
    ideas: (ideas || []).map(row => ({
      id: row.id,
      createdAt: row.created_at,
      direction: row.direction,
      state: row.state,
      entry: row.entry,
      stop: row.stop,
      target: row.target,
      rr: row.rr,
      bias: row.bias,
      setupNote: row.setup_note,
      status: row.status
    }))
  };
}

export async function runScan({ force = false } = {}) {
  const supabase = getSupabase();
  const schedule = getScheduleState(force);
  const decision = buildDemoDecision(schedule, force);

  await upsertState(supabase, {
    state: decision.state,
    summary: decision.summary,
    nextScanText: schedule.nextScanText,
    marketOpen: schedule.marketOpen,
    activeWindow: schedule.activeWindow,
    monitorWindow: schedule.monitorWindow,
    canOpenNewTrades: schedule.canOpenNewTrades,
    bias: decision.bias,
    trendContext: decision.trendContext,
    pullbackContext: decision.pullbackContext,
    confirmationContext: decision.confirmationContext
  });

  if (schedule.canOpenNewTrades && decision.idea) {
    await maybeInsertIdea(supabase, decision);
  }

  const dashboard = await buildDashboardPayload(supabase);
  return {
    ok: true,
    mode: schedule.mode,
    message: decision.summary,
    dashboard
  };
}

export async function readState() {
  const supabase = getSupabase();
  return buildDashboardPayload(supabase);
}
