import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  Volume2,
  VolumeX,
  TrendingUp,
  TrendingDown,
  Crown,
  Flame,
  Trophy,
  RotateCcw,
  ArrowLeft,
  Lock,
  Clock,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { HostNetwork, generateRoomCode } from '../net/hostNet';
import { loadLobbyLaunchSettings } from '../net/lobbyHandoff';
import {
  PHASES,
  createInitialGameState,
  upsertPlayer,
  markPlayerDisconnected,
  removePlayer,
  updateSettings,
  startGame,
  startNextRound,
  placeBet,
  allConnectedLockedIn,
  resolveRound,
  getSortedLeaderboard,
  buildPlayerView,
} from '../game/engine';
import {
  CATEGORIES,
  formatItemValue,
  getUnitLabel,
  getItemName,
  getItemSub,
} from '../data/items';
import { t, formatChips } from '../i18n';
import { sfx } from '../audio/sfx';

export default function HostView({
  initialRoomCode,
  fromLobby,
  isEmbedded = false,
  lang,
  onLangChange,
  onBack,
}) {
  const [roomCode] = useState(() => (initialRoomCode || generateRoomCode()).toUpperCase());
  const [gameState, setGameState] = useState(() => createInitialGameState(roomCode));
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [muted, setMuted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [displayValue, setDisplayValue] = useState(null);
  const [revealDone, setRevealDone] = useState(false);
  const [returningLobby, setReturningLobby] = useState(false);

  const netRef = useRef(null);
  const stateRef = useRef(gameState);
  const langRef = useRef(lang);
  const lastTickSecRef = useRef(-1);
  const awardedMatchRef = useRef(null);

  stateRef.current = gameState;
  langRef.current = lang;

  useEffect(() => {
    sfx.setMuted(false);
  }, []);

  const broadcastState = useCallback((nextState) => {
    const net = netRef.current;
    if (!net) return;
    for (const pid of Object.keys(nextState.players)) {
      const view = buildPlayerView(nextState, pid, langRef.current);
      net.sendToPlayer(pid, { type: 'STATE', state: view, ts: Date.now() });
    }
  }, []);

  // Pure state commit; network broadcast runs in a dedicated useEffect outside the state updater!
  const commitState = useCallback((updater) => {
    setGameState(updater);
  }, []);

  useEffect(() => {
    stateRef.current = gameState;
    broadcastState(gameState);
  }, [gameState, lang, broadcastState]);

  // Load lobby launch settings if launched from Party Hub
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const autoStartedRef = useRef(false);
  const expectedPlayers = useMemo(() => {
    if (typeof window === 'undefined') return 0;
    return Number(new URLSearchParams(window.location.search).get('expected')) || 0;
  }, []);

  useEffect(() => {
    let active = true;
    loadLobbyLaunchSettings(roomCode)
      .then((settings) => {
        if (!active) return;
        if (settings) {
          const patch = {};
          if (settings.rounds) patch.rounds = Number(settings.rounds) || 10;
          if (settings.category && CATEGORIES.includes(settings.category)) {
            patch.category = settings.category;
          }
          if (settings.betSeconds !== undefined) patch.betSeconds = Number(settings.betSeconds);
          if (Object.keys(patch).length > 0) {
            commitState((prev) => updateSettings(prev, patch));
          }
        }
        setSettingsLoaded(true);
      })
      .catch(() => {
        if (active) setSettingsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [roomCode, commitState]);

  useEffect(() => {
    if (!isEmbedded || !settingsLoaded || autoStartedRef.current || gameState.phase !== PHASES.LOBBY) return undefined;
    const minNeeded = Math.max(1, expectedPlayers);
    if (Object.keys(gameState.players || {}).length < minNeeded) return undefined;
    const timer = setTimeout(() => {
      if (autoStartedRef.current || stateRef.current.phase !== PHASES.LOBBY) return;
      autoStartedRef.current = true;
      commitState((prev) => startGame(prev));
    }, 850);
    return () => clearTimeout(timer);
  }, [isEmbedded, settingsLoaded, expectedPlayers, gameState.phase, gameState.players, commitState]);

  // Generate QR code for join URL (standalone only)
  useEffect(() => {
    if (isEmbedded) return;
    const origin = window.location.origin;
    const path = window.location.pathname;
    const joinUrl = `${origin}${path}?room=${encodeURIComponent(roomCode)}&lang=${lang}`;
    QRCode.toDataURL(joinUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#111312', light: '#f4ebd9' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [roomCode, lang, isEmbedded]);

  // Initialize HostNetwork
  useEffect(() => {
    const net = new HostNetwork({
      roomCode,
      onPlayerMessage: (playerId, msg) => {
        if (!playerId || !msg) return;
        if (msg.type === 'JOIN') {
          commitState((prev) =>
            upsertPlayer(prev, {
              playerId,
              name: msg.name,
              color: msg.color,
            })
          );
        } else if (msg.type === 'ACTION' && msg.action === 'BET') {
          sfx.playLockIn();
          commitState((prev) => placeBet(prev, playerId, msg.payload || {}));
        }
      },
      onPlayerDisconnect: (playerId) => {
        commitState((prev) => markPlayerDisconnected(prev, playerId));
      },
    });
    netRef.current = net;
    return () => {
      net.destroy();
      netRef.current = null;
    };
  }, [roomCode, commitState]);

  // Auto-reveal if all connected players have locked in
  useEffect(() => {
    if (gameState.phase !== PHASES.BETTING) return;
    if (allConnectedLockedIn(gameState)) {
      const timer = setTimeout(() => {
        commitState((prev) => resolveRound(prev));
      }, 550);
      return () => clearTimeout(timer);
    }
  }, [gameState, commitState]);

  // Betting countdown timer
  useEffect(() => {
    if (gameState.phase !== PHASES.BETTING || !gameState.round?.endsAt) {
      lastTickSecRef.current = -1;
      return;
    }

    const updateTimer = () => {
      const remainingMs = Math.max(0, gameState.round.endsAt - Date.now());
      const sec = Math.ceil(remainingMs / 1000);
      setSecondsLeft(sec);

      if (sec <= 5 && sec > 0 && sec !== lastTickSecRef.current) {
        lastTickSecRef.current = sec;
        sfx.playTick(sec <= 3);
      }

      if (remainingMs <= 0) {
        commitState((prev) => resolveRound(prev));
      }
    };

    updateTimer();
    const id = setInterval(updateTimer, 150);
    return () => clearInterval(id);
  }, [gameState.phase, gameState.round?.endsAt, commitState]);

  // Dramatic count-up animation during REVEAL phase
  useEffect(() => {
    if (gameState.phase !== PHASES.REVEAL || !gameState.round?.challenger) {
      setDisplayValue(null);
      setRevealDone(false);
      return;
    }

    const target = gameState.round.challenger.value;
    const duration = 1250;
    const startTime = performance.now();
    let frameId = null;
    let lastSoundAt = 0;

    setRevealDone(false);
    setDisplayValue(0);

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(target * eased);

      if (now - lastSoundAt > 90 && progress < 0.96) {
        lastSoundAt = now;
        sfx.playCountTick(progress);
      }

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplayValue(target);
        setRevealDone(true);

        const results = Object.values(stateRef.current.round?.results || {});
        const anyWon = results.some((r) => r.correct);
        const anyPush = results.some((r) => r.push);
        const anyStreak = results.some((r) => r.correct && r.multiplier > 1);
        if (anyWon) {
          sfx.playWinChime(anyStreak);
        } else if (anyPush) {
          sfx.playChipClink();
        } else if (results.some((r) => r.wager > 0)) {
          sfx.playBustBuzz();
        }
      }
    };

    frameId = requestAnimationFrame(step);
    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [gameState.phase, gameState.roundIndex]);

  // Fanfare + Trophy Board Wiring (HARIZ_AWARD_POINTS [3, 2, 1] once per match) on GAME_OVER
  useEffect(() => {
    if (gameState.phase !== PHASES.GAME_OVER) return;
    sfx.playFanfare();
    const ranked = getSortedLeaderboard(gameState);
    if (ranked.length === 0) return;

    const matchId = gameState.matchId || `highlow_${roomCode}_${gameState.settings.rounds}`;
    if (awardedMatchRef.current === matchId) return;
    awardedMatchRef.current = matchId;

    const trophyScale = [3, 2, 1];
    const topChips = ranked[0]?.chips ?? 0;
    const entries = ranked
      .map((p, idx) => ({
        name: p.name,
        color: p.color,
        points: trophyScale[idx] || 0,
        win: idx === 0 || (topChips > 0 && p.chips === topChips),
      }))
      .filter((e) => e.points > 0);

    if (typeof window !== 'undefined' && window.self !== window.top && entries.length > 0) {
      window.parent.postMessage({ type: 'HARIZ_AWARD_POINTS', matchId, entries }, '*');
    }
  }, [gameState, roomCode]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sfx.setMuted(next);
  };

  const handleReturnLobby = async () => {
    if (returningLobby) return;
    setReturningLobby(true);
    const pids = Object.keys(stateRef.current.players);
    if (netRef.current) {
      await netRef.current.returnAllToLobby(pids, lang);
    } else {
      onBack?.();
    }
  };

  const handleKick = (pid) => {
    netRef.current?.kickPlayer(pid);
    commitState((prev) => removePlayer(prev, pid));
  };

  const playersList = Object.values(gameState.players);
  const leaderboard = getSortedLeaderboard(gameState);

  const catLabels = {
    all: t(lang, 'catAll'),
    geography: t(lang, 'catGeography'),
    movies: t(lang, 'catMovies'),
    music: t(lang, 'catMusic'),
    world: t(lang, 'catWorld'),
  };

  return (
    <div className="host-shell">
      {/* Top Bar */}
      <header className="host-topbar">
        <div className="host-brand">
          <span className="brand-chip">🪙</span>
          <span className="brand-name">HIGHLOW</span>
          <span className="room-pill">
            {t(lang, 'roomCode')}: <strong>{roomCode}</strong>
          </span>
          {gameState.phase !== PHASES.LOBBY && (
            <span className="round-pill">
              {t(lang, 'roundOf')} {gameState.roundIndex} / {gameState.settings.rounds}
            </span>
          )}
        </div>

        <div className="host-controls">
          <button
            className="icon-btn"
            onClick={toggleMute}
            title={muted ? t(lang, 'unmute') : t(lang, 'mute')}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          {!isEmbedded && (
            <>
              <div className="lang-toggle">
                <button
                  className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                  onClick={() => onLangChange('en')}
                >
                  EN
                </button>
                <button
                  className={`lang-btn ${lang === 'fr' ? 'active' : ''}`}
                  onClick={() => onLangChange('fr')}
                >
                  FR
                </button>
              </div>
              {fromLobby ? (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={handleReturnLobby}
                  disabled={returningLobby}
                >
                  {t(lang, 'switchGameLobby')}
                </button>
              ) : (
                <button className="btn btn-ghost btn-sm" onClick={onBack}>
                  <ArrowLeft size={15} /> {t(lang, 'back')}
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* LOBBY PHASE */}
      {gameState.phase === PHASES.LOBBY && (
        <main
          className="host-lobby"
          style={isEmbedded ? { gridTemplateColumns: '1fr', maxWidth: 680, margin: '0 auto', width: '100%' } : undefined}
        >
          {!isEmbedded && (
          <section className="lobby-card qr-panel">
            {!isEmbedded && (
              <>
                <div className="big-room-code">{roomCode}</div>
                <p className="scan-caption">{t(lang, 'scanToJoin')}</p>
                {qrDataUrl && (
                  <div className="qr-frame">
                    <img src={qrDataUrl} alt="Join QR Code" />
                  </div>
                )}
              </>
            )}

            <div className={`settings-box ${isEmbedded ? 'no-top-border' : ''}`}>
              <h3>{t(lang, 'settings')}</h3>

              <div className="setting-row">
                <label>{t(lang, 'category')}</label>
                <div className="pill-group">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      className={`pill-btn ${
                        gameState.settings.category === cat ? 'active' : ''
                      }`}
                      onClick={() =>
                        commitState((prev) => updateSettings(prev, { category: cat }))
                      }
                    >
                      {catLabels[cat]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-row">
                <label>{t(lang, 'rounds')}</label>
                <div className="pill-group">
                  {[5, 10, 15, 20].map((n) => (
                    <button
                      key={n}
                      className={`pill-btn ${gameState.settings.rounds === n ? 'active' : ''}`}
                      onClick={() => commitState((prev) => updateSettings(prev, { rounds: n }))}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-row">
                <label>{t(lang, 'betTimer')}</label>
                <div className="pill-group">
                  {[15, 25, 40, 0].map((sec) => (
                    <button
                      key={sec}
                      className={`pill-btn ${
                        gameState.settings.betSeconds === sec ? 'active' : ''
                      }`}
                      onClick={() =>
                        commitState((prev) => updateSettings(prev, { betSeconds: sec }))
                      }
                    >
                      {sec > 0 ? `${sec}s` : lang === 'fr' ? 'Aucun' : 'Off'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
          )}

          <section className="lobby-card players-panel">
            <div className="panel-head">
              <h2>
                <Users size={20} /> {t(lang, 'playersJoined')} ({playersList.length}/12)
              </h2>
              <span className="gold-tag">{t(lang, 'startingChips')}</span>
            </div>

            {playersList.length === 0 ? (
              <div className="empty-players">
                <div className="pulse-icon">🎰</div>
                <p>{t(lang, 'waitingPlayers')}</p>
              </div>
            ) : (
              <div className="player-grid">
                {playersList.map((p) => (
                  <div
                    key={p.id}
                    className={`player-seat ${p.connected ? '' : 'offline'}`}
                    style={{ borderColor: p.color }}
                  >
                    <div className="seat-avatar" style={{ background: p.color }}>
                      {p.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="seat-info">
                      <div className="seat-name">{p.name}</div>
                      <div className="seat-chips">🪙 {formatChips(p.chips)}</div>
                    </div>
                    <button
                      className="kick-btn"
                      onClick={() => handleKick(p.id)}
                      title={t(lang, 'kick')}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="lobby-footer">
              {playersList.length < 2 && (
                <p className="hint-text">{t(lang, 'needPlayers')}</p>
              )}
              <button
                className="btn btn-gold btn-xl"
                disabled={playersList.length < 1}
                onClick={() => {
                  sfx.playChipClink();
                  commitState((prev) => startGame(prev));
                }}
              >
                <Sparkles size={19} />{' '}
                {playersList.length === 1 ? t(lang, 'startSolo') : t(lang, 'startGame')}
              </button>
            </div>
          </section>
        </main>
      )}

      {/* BETTING & REVEAL PHASES */}
      {(gameState.phase === PHASES.BETTING || gameState.phase === PHASES.REVEAL) &&
        gameState.round && (
          <main className="host-stage">
            {/* Category + Status Header */}
            <div className="stage-header">
              <div className="unit-badge">
                {getUnitLabel(gameState.round.anchor.unitGroup, lang)}
              </div>

              {gameState.phase === PHASES.BETTING ? (
                <div className="timer-cluster">
                  {gameState.round.endsAt && (
                    <div className={`countdown-pill ${secondsLeft <= 5 ? 'urgent' : ''}`}>
                      <Clock size={17} />
                      <span>{secondsLeft}s</span>
                    </div>
                  )}
                  <div className="locked-pill">
                    <Lock size={14} /> {Object.keys(gameState.round.bets).length} /{' '}
                    {playersList.length} {t(lang, 'lockedCount')}
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => commitState((prev) => resolveRound(prev))}
                  >
                    {t(lang, 'revealNow')}
                  </button>
                </div>
              ) : (
                <div className="reveal-action-bar">
                  {revealDone && (
                    <div className={`verdict-banner ${gameState.round.correctChoice}`}>
                      {gameState.round.correctChoice === 'higher' ? (
                        <>
                          <TrendingUp size={20} /> {t(lang, 'itsHigher')}
                        </>
                      ) : gameState.round.correctChoice === 'lower' ? (
                        <>
                          <TrendingDown size={20} /> {t(lang, 'itsLower')}
                        </>
                      ) : (
                        <>{t(lang, 'itsTie')}</>
                      )}
                    </div>
                  )}
                  <button
                    className="btn btn-gold btn-lg"
                    onClick={() => {
                      sfx.playChipClink();
                      commitState((prev) => startNextRound(prev));
                    }}
                  >
                    {gameState.roundIndex >= gameState.settings.rounds
                      ? t(lang, 'finalResults')
                      : t(lang, 'nextMatchup')}
                  </button>
                </div>
              )}
            </div>

            {/* Dramatic Side-by-Side Matchup Cards */}
            <div className="duel-arena">
              {/* LEFT CARD (ANCHOR) */}
              <div className="duel-card anchor-card">
                <div className="card-role-tag">{t(lang, 'anchorLabel')}</div>
                <div className="card-emoji">{gameState.round.anchor.emoji}</div>
                <h2 className="card-title">{getItemName(gameState.round.anchor, lang)}</h2>
                <p className="card-sub">{getItemSub(gameState.round.anchor, lang)}</p>
                <div className="card-value-box known">
                  {formatItemValue(gameState.round.anchor, lang)}
                </div>
              </div>

              {/* VS ORB */}
              <div className="vs-orb">
                <span>{t(lang, 'vs')}</span>
              </div>

              {/* RIGHT CARD (CHALLENGER) */}
              <div
                className={`duel-card challenger-card ${
                  gameState.phase === PHASES.REVEAL && revealDone
                    ? `verdict-${gameState.round.correctChoice}`
                    : ''
                }`}
              >
                <div className="card-role-tag challenger">{t(lang, 'challengerLabel')}</div>
                <div className="card-emoji">{gameState.round.challenger.emoji}</div>
                <h2 className="card-title">{getItemName(gameState.round.challenger, lang)}</h2>
                <p className="card-sub">{getItemSub(gameState.round.challenger, lang)}</p>

                {gameState.phase === PHASES.BETTING ? (
                  <div className="card-value-box mystery">
                    <span className="mystery-q">???</span>
                    <span className="mystery-prompt">{t(lang, 'higherOrLower')}</span>
                  </div>
                ) : (
                  <div className="card-value-box revealed">
                    {formatItemValue(
                      gameState.round.challenger,
                      lang,
                      displayValue !== null ? displayValue : gameState.round.challenger.value
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* BOTTOM SECTION: Lock-in strip during BETTING, Leaderboard with Deltas during REVEAL */}
            {gameState.phase === PHASES.BETTING ? (
              <div className="lockin-strip">
                <div className="lockin-label">{t(lang, 'placeYourBets')}</div>
                <div className="lockin-badges">
                  {leaderboard.map((p) => {
                    const locked = Boolean(gameState.round.bets[p.id]);
                    return (
                      <div
                        key={p.id}
                        className={`lock-badge ${locked ? 'is-locked' : ''}`}
                        style={{ '--pcolor': p.color }}
                      >
                        <span className="dot" style={{ background: p.color }} />
                        <span className="name">{p.name}</span>
                        {p.streak >= 2 && <span className="mini-fire">🔥{p.streak}</span>}
                        {locked ? (
                          <span className="lock-check">🔒</span>
                        ) : (
                          <span className="thinking-dots">•••</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="reveal-board">
                <div className="board-title">
                  <Trophy size={16} /> {t(lang, 'leaderboard')}
                </div>
                <div className="board-rows">
                  {leaderboard.map((p, idx) => {
                    const res = gameState.round.results?.[p.id];
                    return (
                      <div key={p.id} className="board-row">
                        <div className="row-left">
                          <span className={`rank-num rank-${idx + 1}`}>#{idx + 1}</span>
                          <span className="row-avatar" style={{ background: p.color }}>
                            {p.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="row-name">{p.name}</span>
                          {res?.choice && (
                            <span className={`pick-tag ${res.choice}`}>
                              {res.choice === 'higher' ? '📈' : '📉'} {formatChips(res.wager)}
                            </span>
                          )}
                          {p.streak >= 2 && (
                            <span className="streak-pill">
                              <Flame size={12} /> {p.streak}x
                              {p.streak >= 3 ? ' (1.5x!)' : ''}
                            </span>
                          )}
                          {res?.bailout && (
                            <span className="bailout-pill">{t(lang, 'bailoutHost')}</span>
                          )}
                        </div>

                        <div className="row-right">
                          {res && res.push && res.choice && (
                            <span className="delta-val push">PUSH</span>
                          )}
                          {res && res.delta !== 0 && (
                            <span className={`delta-val ${res.delta > 0 ? 'pos' : 'neg'}`}>
                              {res.delta > 0 ? `+${formatChips(res.delta)}` : formatChips(res.delta)}
                            </span>
                          )}
                          <span className="total-chips">🪙 {formatChips(p.chips)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </main>
        )}

      {/* GAME OVER PHASE (COMPACT 722PX FIT) */}
      {gameState.phase === PHASES.GAME_OVER && (
        <main className="host-gameover">
          <div className="gameover-badge">
            <Crown size={18} /> {t(lang, 'winnerPodium')}
          </div>

          <div className="gameover-body-grid">
            <div className="gameover-left-col">
              {/* Podium Top 3 */}
              <div className="podium">
                {leaderboard[1] && (
                  <div className="podium-col second">
                    <div className="podium-avatar" style={{ background: leaderboard[1].color }}>
                      {leaderboard[1].name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="podium-name">{leaderboard[1].name}</div>
                    <div className="podium-chips">🪙 {formatChips(leaderboard[1].chips)}</div>
                    <div className="podium-block">2</div>
                  </div>
                )}

                {leaderboard[0] && (
                  <div className="podium-col first">
                    <div className="crown-float">👑</div>
                    <div className="podium-avatar" style={{ background: leaderboard[0].color }}>
                      {leaderboard[0].name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="podium-name">{leaderboard[0].name}</div>
                    <div className="podium-chips">🪙 {formatChips(leaderboard[0].chips)}</div>
                    <div className="podium-block">1</div>
                  </div>
                )}

                {leaderboard[2] && (
                  <div className="podium-col third">
                    <div className="podium-avatar" style={{ background: leaderboard[2].color }}>
                      {leaderboard[2].name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="podium-name">{leaderboard[2].name}</div>
                    <div className="podium-chips">🪙 {formatChips(leaderboard[2].chips)}</div>
                    <div className="podium-block">3</div>
                  </div>
                )}
              </div>

              {/* Full Standings if > 3 players */}
              {leaderboard.length > 3 && (
                <div className="rest-standings">
                  {leaderboard.slice(3).map((p, idx) => (
                    <div key={p.id} className="rest-row">
                      <span>
                        #{idx + 4} {p.name}
                      </span>
                      <span>🪙 {formatChips(p.chips)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Superlative Awards */}
            {leaderboard.length > 0 && (
              <div className="awards-grid">
                {(() => {
                  const topWin = [...leaderboard].sort((a, b) => b.biggestWin - a.biggestWin)[0];
                  const topStreak = [...leaderboard].sort(
                    (a, b) => b.bestStreak - a.bestStreak
                  )[0];
                  const topAcc = [...leaderboard].sort(
                    (a, b) =>
                      (b.totalBets ? b.correctCount / b.totalBets : 0) -
                      (a.totalBets ? a.correctCount / a.totalBets : 0)
                  )[0];
                  return (
                    <>
                      <div className="award-card">
                        <span className="award-icon">💰</span>
                        <div className="award-label">{t(lang, 'biggestWin')}</div>
                        <div className="award-winner">{topWin.name}</div>
                        <div className="award-stat">+{formatChips(topWin.biggestWin)} 🪙</div>
                      </div>
                      <div className="award-card">
                        <span className="award-icon">🔥</span>
                        <div className="award-label">{t(lang, 'longestStreak')}</div>
                        <div className="award-winner">{topStreak.name}</div>
                        <div className="award-stat">
                          {topStreak.bestStreak} {t(lang, 'inARow')}
                        </div>
                      </div>
                      <div className="award-card">
                        <span className="award-icon">🎯</span>
                        <div className="award-label">{t(lang, 'accuracy')}</div>
                        <div className="award-winner">{topAcc.name}</div>
                        <div className="award-stat">
                          {topAcc.totalBets
                            ? `${Math.round((topAcc.correctCount / topAcc.totalBets) * 100)}%`
                            : '0%'}{' '}
                          ({topAcc.correctCount}/{topAcc.totalBets})
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="gameover-actions">
            <button
              className="btn btn-gold btn-xl"
              onClick={() => {
                sfx.playChipClink();
                commitState((prev) => startGame(prev));
              }}
            >
              <RotateCcw size={19} /> {t(lang, 'playAgain')}
            </button>
            {!isEmbedded && (
              <button
                className="btn btn-ghost btn-xl"
                onClick={handleReturnLobby}
                disabled={returningLobby}
              >
                {t(lang, 'switchGameLobby')}
              </button>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
