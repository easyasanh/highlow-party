import {
  getItemsForCategory,
  loadRecentIds,
  rememberUsedIds,
  getUnitLabel,
  formatItemValue,
} from '../data/items';

export const STARTING_CHIPS = 1000;
export const BAILOUT_CHIPS = 100;
export const STREAK_THRESHOLD = 3;
export const STREAK_MULTIPLIER = 1.5;

export const PLAYER_COLORS = [
  '#f59e0b',
  '#10b981',
  '#3b82f6',
  '#ec4899',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
  '#84cc16',
  '#f97316',
  '#14b8a6',
  '#a855f7',
  '#e11d48',
];

export const PHASES = {
  LOBBY: 'LOBBY',
  BETTING: 'BETTING',
  REVEAL: 'REVEAL',
  GAME_OVER: 'GAME_OVER',
};

export function getTableMaxBet(roundIndex, totalRounds) {
  const total = Math.max(1, Number(totalRounds) || 10);
  const idx = Math.max(1, Number(roundIndex) || 1);
  const progress = idx / total;
  if (progress > 0.8) return 1000;
  if (progress > 0.5) return 750;
  return 500;
}

function pickCloserChallenger(anchor, candidates) {
  if (!candidates || candidates.length === 0) return null;
  const aVal = Math.abs(Number(anchor.value) || 0);
  if (aVal > 0) {
    // Prefer tight, interesting matchups (within 0.25x–4x) to avoid trivial blowouts
    const tight = candidates.filter((it) => {
      const ratio = Math.max(Math.abs(it.value), aVal) / Math.max(0.0001, Math.min(Math.abs(it.value), aVal));
      return ratio <= 4;
    });
    if (tight.length > 0) return shuffle(tight)[0];

    const medium = candidates.filter((it) => {
      const ratio = Math.max(Math.abs(it.value), aVal) / Math.max(0.0001, Math.min(Math.abs(it.value), aVal));
      return ratio <= 8;
    });
    if (medium.length > 0) return shuffle(medium)[0];
  }
  return shuffle(candidates)[0];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInitialGameState(roomCode, settings = {}) {
  return {
    roomCode: roomCode.toUpperCase(),
    matchId: null,
    phase: PHASES.LOBBY,
    settings: {
      rounds: Number(settings.rounds) || 10,
      category: settings.category || 'all',
      betSeconds: settings.betSeconds !== undefined ? Number(settings.betSeconds) : 25,
    },
    players: {},
    roundIndex: 0,
    usedIds: [],
    chainCount: 0,
    round: null,
  };
}

export function upsertPlayer(state, { playerId, name, color }) {
  const existing = state.players[playerId];
  if (existing) {
    return {
      ...state,
      players: {
        ...state.players,
        [playerId]: {
          ...existing,
          name: (name || existing.name || 'Player').trim().slice(0, 18),
          color: color || existing.color,
          connected: true,
        },
      },
    };
  }

  const count = Object.keys(state.players).length;
  if (count >= 12) return state;

  const assignedColor = color || PLAYER_COLORS[count % PLAYER_COLORS.length];
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        id: playerId,
        name: (name || `Player ${count + 1}`).trim().slice(0, 18),
        color: assignedColor,
        chips: STARTING_CHIPS,
        connected: true,
        streak: 0,
        bestStreak: 0,
        biggestWin: 0,
        correctCount: 0,
        totalBets: 0,
      },
    },
  };
}

export function markPlayerDisconnected(state, playerId) {
  if (!state.players[playerId]) return state;
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...state.players[playerId],
        connected: false,
      },
    },
  };
}

export function removePlayer(state, playerId) {
  const nextPlayers = { ...state.players };
  delete nextPlayers[playerId];
  return {
    ...state,
    players: nextPlayers,
  };
}

export function updateSettings(state, patch) {
  return {
    ...state,
    settings: {
      ...state.settings,
      ...patch,
    },
  };
}

function pickMatchup(category, usedIds, previousChallenger = null, chainCount = 0) {
  const pool = getItemsForCategory(category);
  const recentIds = new Set(loadRecentIds());
  const sessionUsed = new Set(usedIds);

  // Try chaining: previousChallenger becomes the new anchor if same unitGroup has unused items
  // In 'all' mode, switch category/unitGroup after 2 chained rounds for maximum variety!
  const shouldTryChain =
    previousChallenger &&
    (category !== 'all' || chainCount < 2) &&
    pool.some((it) => it.id === previousChallenger.id);

  if (shouldTryChain) {
    const sameUnit = pool.filter(
      (it) =>
        it.unitGroup === previousChallenger.unitGroup &&
        it.id !== previousChallenger.id &&
        it.value !== previousChallenger.value
    );

    const fresh = sameUnit.filter((it) => !sessionUsed.has(it.id) && !recentIds.has(it.id));
    const unusedInSession = sameUnit.filter((it) => !sessionUsed.has(it.id));
    const candidates = fresh.length ? fresh : unusedInSession;

    if (candidates.length > 0) {
      const challenger = pickCloserChallenger(previousChallenger, candidates);
      rememberUsedIds([challenger.id]);
      return {
        anchor: previousChallenger,
        challenger,
        chained: true,
      };
    }
  }

  // Otherwise pick a fresh unitGroup (preferring a different unitGroup from previousChallenger)
  const unitGroups = [...new Set(pool.map((it) => it.unitGroup))];
  const preferredGroups = previousChallenger
    ? unitGroups.filter((ug) => ug !== previousChallenger.unitGroup)
    : unitGroups;
  const orderedGroups = shuffle(preferredGroups.length ? preferredGroups : unitGroups);

  for (const ug of orderedGroups) {
    const groupItems = pool.filter((it) => it.unitGroup === ug);
    const fresh = groupItems.filter((it) => !sessionUsed.has(it.id) && !recentIds.has(it.id));
    const unusedInSession = groupItems.filter((it) => !sessionUsed.has(it.id));
    const source = fresh.length >= 2 ? fresh : unusedInSession.length >= 2 ? unusedInSession : groupItems;

    const shuffled = shuffle(source);
    const anchor = shuffled[0];
    const challengerPool = shuffled.filter((it) => it.id !== anchor.id && it.value !== anchor.value);
    const challenger = pickCloserChallenger(anchor, challengerPool);
    if (anchor && challenger) {
      rememberUsedIds([anchor.id, challenger.id]);
      return { anchor, challenger, chained: false };
    }
  }

  // Absolute fallback
  const anchor = pool[0];
  const challenger = pool.find((it) => it.unitGroup === anchor.unitGroup && it.value !== anchor.value) || pool[1];
  return { anchor, challenger, chained: false };
}

export function startGame(state) {
  const resetPlayers = {};
  for (const [id, p] of Object.entries(state.players)) {
    resetPlayers[id] = {
      ...p,
      chips: STARTING_CHIPS,
      streak: 0,
      bestStreak: 0,
      biggestWin: 0,
      correctCount: 0,
      totalBets: 0,
    };
  }

  const baseState = {
    ...state,
    matchId: `${state.roomCode}_hl_${Date.now()}`,
    players: resetPlayers,
    roundIndex: 0,
    usedIds: [],
    chainCount: 0,
    round: null,
  };

  return startNextRound(baseState);
}

export function startNextRound(state) {
  const nextRoundIndex = state.roundIndex + 1;
  if (nextRoundIndex > state.settings.rounds) {
    return {
      ...state,
      phase: PHASES.GAME_OVER,
    };
  }

  const prevChallenger = state.round?.challenger || null;
  const { anchor, challenger, chained } = pickMatchup(
    state.settings.category,
    state.usedIds,
    prevChallenger,
    state.chainCount
  );

  const nextUsed = [...new Set([...state.usedIds, anchor.id, challenger.id])];
  const now = Date.now();
  const endsAt = state.settings.betSeconds > 0 ? now + state.settings.betSeconds * 1000 : null;

  return {
    ...state,
    phase: PHASES.BETTING,
    roundIndex: nextRoundIndex,
    usedIds: nextUsed,
    chainCount: chained ? state.chainCount + 1 : 0,
    round: {
      anchor,
      challenger,
      bets: {},
      results: null,
      startedAt: now,
      endsAt,
      chained,
    },
  };
}

export function placeBet(state, playerId, { choice, wager }) {
  if (state.phase !== PHASES.BETTING || !state.round) return state;
  const player = state.players[playerId];
  if (!player) return state;
  if (choice !== 'higher' && choice !== 'lower') return state;

  const tableMaxBet = getTableMaxBet(state.roundIndex, state.settings.rounds);
  const maxChips = Math.min(Math.max(0, player.chips), tableMaxBet);
  const clampedWager = Math.min(maxChips, Math.max(1, Math.round(Number(wager) || 0)));
  if (clampedWager <= 0) return state;

  return {
    ...state,
    round: {
      ...state.round,
      bets: {
        ...state.round.bets,
        [playerId]: {
          choice,
          wager: clampedWager,
          lockedAt: Date.now(),
        },
      },
    },
  };
}

export function allConnectedLockedIn(state) {
  if (state.phase !== PHASES.BETTING || !state.round) return false;
  const connected = Object.values(state.players).filter((p) => p.connected);
  if (connected.length === 0) return false;
  return connected.every((p) => Boolean(state.round.bets[p.id]));
}

export function resolveRound(state) {
  if (state.phase !== PHASES.BETTING || !state.round) return state;
  const { anchor, challenger, bets } = state.round;
  const isFormattedTie =
    challenger.value === anchor.value ||
    formatItemValue(challenger, 'en') === formatItemValue(anchor, 'en');
  const correctChoice = isFormattedTie
    ? 'tie'
    : challenger.value > anchor.value
    ? 'higher'
    : 'lower';

  const nextPlayers = { ...state.players };
  const results = {};

  for (const [pid, player] of Object.entries(state.players)) {
    const bet = bets[pid];
    if (!bet) {
      // No bet placed: streak resets (unless round was a push tie), chips unchanged
      const keptStreak = correctChoice === 'tie' ? player.streak : 0;
      nextPlayers[pid] = {
        ...player,
        streak: keptStreak,
      };
      results[pid] = {
        choice: null,
        wager: 0,
        correct: false,
        push: correctChoice === 'tie',
        delta: 0,
        multiplier: 1,
        newChips: player.chips,
        newStreak: keptStreak,
        bailout: false,
      };
      continue;
    }

    if (correctChoice === 'tie') {
      // Push tie: wager returned, streak preserved, chips unchanged
      nextPlayers[pid] = {
        ...player,
      };
      results[pid] = {
        choice: bet.choice,
        wager: bet.wager,
        correct: false,
        push: true,
        delta: 0,
        multiplier: 1,
        newChips: player.chips,
        newStreak: player.streak,
        bailout: false,
      };
      continue;
    }

    const isCorrect = bet.choice === correctChoice;
    if (isCorrect) {
      const newStreak = player.streak + 1;
      const multiplier = newStreak >= STREAK_THRESHOLD ? STREAK_MULTIPLIER : 1;
      const profit = Math.round(bet.wager * multiplier);
      const newChips = player.chips + profit;

      nextPlayers[pid] = {
        ...player,
        chips: newChips,
        streak: newStreak,
        bestStreak: Math.max(player.bestStreak, newStreak),
        biggestWin: Math.max(player.biggestWin, profit),
        correctCount: player.correctCount + 1,
        totalBets: player.totalBets + 1,
      };

      results[pid] = {
        choice: bet.choice,
        wager: bet.wager,
        correct: true,
        delta: profit,
        multiplier,
        newChips,
        newStreak,
        bailout: false,
      };
    } else {
      let newChips = Math.max(0, player.chips - bet.wager);
      let bailout = false;
      if (newChips <= 0) {
        newChips = BAILOUT_CHIPS;
        bailout = true;
      }

      nextPlayers[pid] = {
        ...player,
        chips: newChips,
        streak: 0,
        totalBets: player.totalBets + 1,
      };

      results[pid] = {
        choice: bet.choice,
        wager: bet.wager,
        correct: false,
        delta: -bet.wager,
        multiplier: 1,
        newChips,
        newStreak: 0,
        bailout,
      };
    }
  }

  return {
    ...state,
    phase: PHASES.REVEAL,
    players: nextPlayers,
    round: {
      ...state.round,
      correctChoice,
      results,
    },
  };
}

export function getSortedLeaderboard(state) {
  return Object.values(state.players).sort((a, b) => {
    if (b.chips !== a.chips) return b.chips - a.chips;
    if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
    return b.correctCount - a.correctCount;
  });
}

// Builds a strictly spoiler-free view for a specific player's phone!
export function buildPlayerView(state, playerId, lang = 'en') {
  const me = state.players[playerId] || null;
  const leaderboard = getSortedLeaderboard(state);
  const myRank = leaderboard.findIndex((p) => p.id === playerId) + 1;

  let roundView = null;
  if (state.round) {
    const { anchor, challenger, bets, results, endsAt, correctChoice } = state.round;
    const myBet = bets[playerId] || null;
    const isRevealed = state.phase === PHASES.REVEAL || state.phase === PHASES.GAME_OVER;

    roundView = {
      unitGroup: anchor.unitGroup,
      unitLabel: getUnitLabel(anchor.unitGroup, lang),
      anchor: {
        id: anchor.id,
        name: anchor.name,
        nameFr: anchor.nameFr,
        sub: anchor.sub,
        subFr: anchor.subFr,
        emoji: anchor.emoji,
        value: anchor.value,
        unitGroup: anchor.unitGroup,
      },
      // NEVER send challenger.value while in BETTING phase!
      challenger: {
        id: challenger.id,
        name: challenger.name,
        nameFr: challenger.nameFr,
        sub: challenger.sub,
        subFr: challenger.subFr,
        emoji: challenger.emoji,
        unitGroup: challenger.unitGroup,
        ...(isRevealed ? { value: challenger.value } : {}),
      },
      myBet,
      myResult: isRevealed && results ? results[playerId] || null : null,
      correctChoice: isRevealed ? correctChoice : null,
      endsAt,
      tableMaxBet: getTableMaxBet(state.roundIndex, state.settings.rounds),
      lockedCount: Object.keys(bets).length,
      totalPlayers: Object.keys(state.players).length,
    };
  }

  return {
    roomCode: state.roomCode,
    phase: state.phase,
    roundIndex: state.roundIndex,
    totalRounds: state.settings.rounds,
    me,
    myRank,
    playerCount: leaderboard.length,
    topPlayers: leaderboard.slice(0, 5).map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      chips: p.chips,
      streak: p.streak,
    })),
    round: roundView,
  };
}
