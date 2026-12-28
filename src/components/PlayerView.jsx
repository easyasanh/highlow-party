import React, { useEffect, useRef, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Flame,
  Lock,
  Clock,
  Trophy,
  ArrowLeft,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ClientNetwork,
  saveSession,
  loadSession,
  generatePlayerId,
} from '../net/clientNet';
import { LOBBY_URL } from '../net/lobbyHandoff';
import { PHASES, PLAYER_COLORS, STREAK_THRESHOLD, STREAK_MULTIPLIER } from '../game/engine';
import { formatItemValue, getItemName, getItemSub } from '../data/items';
import { t, formatChips } from '../i18n';
import { sfx } from '../audio/sfx';

export default function PlayerView({
  initialRoomCode,
  initialPid,
  initialName,
  initialColor,
  fromLobby,
  isEmbedded = false,
  lang,
  onLangChange,
  onBack,
}) {
  const saved = loadSession();
  const [roomCode, setRoomCode] = useState(
    () => (initialRoomCode || saved?.roomCode || '').toUpperCase()
  );
  const [name, setName] = useState(() => initialName || saved?.name || '');
  const [color, setColor] = useState(
    () => initialColor || saved?.color || PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)]
  );
  const [playerId] = useState(() => initialPid || saved?.playerId || generatePlayerId());

  const [joined, setJoined] = useState(() => Boolean(initialRoomCode && (initialName || saved?.name)));
  const [status, setStatus] = useState('idle');
  const [kicked, setKicked] = useState(false);
  const [viewState, setViewState] = useState(null);
  // Default phone SFX muted so players' phones don't clash with the Main Screen
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    sfx.setMuted(true);
  }, []);

  // Betting form state
  const [choice, setChoice] = useState(null);
  const [wager, setWager] = useState(100);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const netRef = useRef(null);
  const lastRoundRef = useRef(0);
  const lastPhaseRef = useRef(null);

  // Connect when joined
  useEffect(() => {
    if (!joined || !roomCode || !name.trim()) return;

    saveSession({
      roomCode: roomCode.toUpperCase().trim(),
      playerId,
      name: name.trim(),
      color,
    });

    const net = new ClientNetwork({
      roomCode,
      playerId,
      name: name.trim(),
      color,
      lang,
      fromLobby,
      onStatusChange: setStatus,
      onState: (nextState) => {
        setViewState(nextState);
      },
      onKicked: () => {
        setKicked(true);
        setJoined(false);
      },
      onReturnLobby: (msg) => {
        if (window.location.search.includes('embed=1') || window.parent !== window) {
          window.parent.postMessage({ type: 'HARIZ_RETURN_LOBBY' }, '*');
          return;
        }
        const base = msg?.lobbyUrl || LOBBY_URL;
        const rc = msg?.roomCode || roomCode;
        window.location.href = `${base}/?room=${encodeURIComponent(rc)}&pid=${encodeURIComponent(
          playerId
        )}&name=${encodeURIComponent(name.trim())}&color=${encodeURIComponent(
          color
        )}&lang=${encodeURIComponent(lang)}`;
      },
    });

    netRef.current = net;
    return () => {
      net.destroy();
      netRef.current = null;
    };
  }, [joined, roomCode, playerId, name, color, fromLobby]);

  // Reset choice & smart default wager on new round
  useEffect(() => {
    if (!viewState) return;
    const roundIdx = viewState.roundIndex || 0;
    if (roundIdx !== lastRoundRef.current && viewState.phase === PHASES.BETTING) {
      lastRoundRef.current = roundIdx;
      setChoice(null);
      const chips = viewState.me?.chips || 100;
      setWager(Math.min(chips, chips >= 250 ? 250 : chips));
    }

    // Play win/loss sound when entering REVEAL
    if (viewState.phase === PHASES.REVEAL && lastPhaseRef.current !== PHASES.REVEAL) {
      const res = viewState.round?.myResult;
      if (res?.correct) {
        sfx.playWinChime(res.multiplier > 1);
      } else if (res && res.wager > 0) {
        sfx.playBustBuzz();
      }
    }
    lastPhaseRef.current = viewState.phase;
  }, [viewState]);

  // Countdown display on phone
  useEffect(() => {
    if (viewState?.phase !== PHASES.BETTING || !viewState?.round?.endsAt) return;
    const tick = () => {
      const ms = Math.max(0, viewState.round.endsAt - Date.now());
      setSecondsLeft(Math.ceil(ms / 1000));
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [viewState?.phase, viewState?.round?.endsAt]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sfx.setMuted(next);
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    if (roomCode.trim().length < 4 || !name.trim()) return;
    sfx.playChipClink();
    setKicked(false);
    setJoined(true);
  };

  const handleLockIn = () => {
    if (!choice || !wager || wager <= 0 || !netRef.current) return;
    sfx.playLockIn();
    netRef.current.sendAction('BET', { choice, wager });
  };

  // --- JOIN FORM ---
  if (!joined) {
    return (
      <div className="phone-shell">
        <div className="phone-topbar">
          <button className="btn btn-ghost btn-sm" onClick={onBack}>
            <ArrowLeft size={15} /> {t(lang, 'back')}
          </button>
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
        </div>

        <div className="phone-join-card">
          <div className="join-logo">🪙 HIGHLOW</div>
          {kicked && <div className="error-banner">{t(lang, 'kicked')}</div>}
          <form onSubmit={handleJoinSubmit} className="join-form">
            <label>
              <span>{t(lang, 'enterCode')}</span>
              <input
                type="text"
                maxLength={4}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                className="code-input"
                required
              />
            </label>

            <label>
              <span>{t(lang, 'enterName')}</span>
              <input
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <div className="color-picker">
              {PLAYER_COLORS.slice(0, 7).map((c) => (
                <button
                  type="button"
                  key={c}
                  className={`color-swatch ${color === c ? 'active' : ''}`}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>

            <button type="submit" className="btn btn-gold btn-xl full-w">
              {t(lang, 'joinTable')}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- CONNECTING / NOT FOUND ---
  if (status === 'not_found') {
    return (
      <div className="phone-shell center-box">
        <div className="phone-status-card">
          <div className="status-emoji">🔍</div>
          <h2>{t(lang, 'roomNotFound')}</h2>
          <p className="muted-code">{roomCode}</p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              className="btn btn-gold btn-lg"
              onClick={() => netRef.current?.reconnect()}
            >
              {t(lang, 'tryAgain')}
            </button>
            {!fromLobby && (
              <button
                className="btn btn-ghost btn-lg"
                onClick={() => {
                  setJoined(false);
                  setStatus('idle');
                }}
              >
                {lang === 'fr' ? 'Changer de salle' : 'Change Room'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!viewState || !viewState.me) {
    return (
      <div className="phone-shell center-box">
        <div className="phone-status-card">
          <div className="status-emoji spin-slow">🪙</div>
          <h2>{status === 'reconnecting' ? t(lang, 'reconnecting') : t(lang, 'connecting')}</h2>
          <p className="muted-code">{roomCode}</p>
        </div>
      </div>
    );
  }

  const me = viewState.me;
  const round = viewState.round;
  const myChips = me.chips || 0;
  const nextWinIsStreak = me.streak + 1 >= STREAK_THRESHOLD;
  const potentialProfit = Math.round(wager * (nextWinIsStreak ? STREAK_MULTIPLIER : 1));

  return (
    <div className="phone-shell">
      {/* Compact Header */}
      <header className="phone-hud">
        <div className="hud-player">
          <span className="hud-avatar" style={{ background: me.color }}>
            {me.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <div className="hud-name">{me.name}</div>
            <div className="hud-rank">
              #{viewState.myRank} / {viewState.playerCount}
            </div>
          </div>
        </div>

        <div className="hud-right">
          {me.streak >= 2 && (
            <span className="hud-streak">
              <Flame size={14} /> {me.streak}
            </span>
          )}
          <div className="hud-chips">🪙 {formatChips(myChips)}</div>
          <button className="icon-btn sm" onClick={toggleMute}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      {/* LOBBY PHASE */}
      {viewState.phase === PHASES.LOBBY && (
        <main className="phone-body center-box">
          <div className="phone-lobby-card">
            <div className="seat-badge" style={{ background: me.color }}>
              {me.name.slice(0, 1).toUpperCase()}
            </div>
            <h2>{me.name}</h2>
            <div className="gold-tag big">{t(lang, 'startingChips')}</div>
            <p className="wait-msg">{t(lang, 'waitingHostStart')}</p>
            <div className="room-sub">
              {t(lang, 'roomCode')}: <strong>{roomCode}</strong>
            </div>
          </div>
        </main>
      )}

      {/* BETTING PHASE */}
      {viewState.phase === PHASES.BETTING && round && (
        <main className="phone-body">
          <div className="phone-round-bar">
            <span>
              {t(lang, 'roundOf')} {viewState.roundIndex}/{viewState.totalRounds}
            </span>
            <span className="unit-mini">{round.unitLabel}</span>
            {round.endsAt && (
              <span className={`phone-timer ${secondsLeft <= 5 ? 'urgent' : ''}`}>
                <Clock size={14} /> {secondsLeft}s
              </span>
            )}
          </div>

          {/* Matchup Recap */}
          <div className="phone-matchup">
            <div className="pm-side anchor">
              <span className="pm-emoji">{round.anchor.emoji}</span>
              <div className="pm-text">
                <div className="pm-name">{getItemName(round.anchor, lang)}</div>
                <div className="pm-val">{formatItemValue(round.anchor, lang)}</div>
              </div>
            </div>
            <div className="pm-vs">VS</div>
            <div className="pm-side challenger">
              <span className="pm-emoji">{round.challenger.emoji}</span>
              <div className="pm-text">
                <div className="pm-name">{getItemName(round.challenger, lang)}</div>
                <div className="pm-sub">{getItemSub(round.challenger, lang)}</div>
              </div>
              <span className="pm-q">???</span>
            </div>
          </div>

          {round.myBet ? (
            /* LOCKED IN CONFIRMATION */
            <div className="locked-receipt">
              <div className="locked-icon">
                <Lock size={30} />
              </div>
              <h2>{t(lang, 'betLocked')}</h2>
              <div className="receipt-details">
                <div>
                  <span>{t(lang, 'yourCall')}</span>
                  <strong className={round.myBet.choice === 'higher' ? 'txt-up' : 'txt-down'}>
                    {round.myBet.choice === 'higher'
                      ? `📈 ${t(lang, 'higher')}`
                      : `📉 ${t(lang, 'lower')}`}
                  </strong>
                </div>
                <div>
                  <span>{t(lang, 'yourWager')}</span>
                  <strong className="txt-gold">🪙 {formatChips(round.myBet.wager)}</strong>
                </div>
              </div>
              <p className="wait-msg">
                {t(lang, 'waitingReveal')} ({round.lockedCount}/{round.totalPlayers})
              </p>
            </div>
          ) : (
            /* BETTING CONTROLS */
            <div className="bet-controls">
              {nextWinIsStreak && (
                <div className="streak-banner">
                  <Flame size={16} />{' '}
                  {me.streak >= STREAK_THRESHOLD ? t(lang, 'streakActive') : t(lang, 'streakNext')}
                </div>
              )}

              {/* HIGHER / LOWER */}
              <div className="choice-grid">
                <button
                  className={`choice-btn higher ${choice === 'higher' ? 'selected' : ''}`}
                  onClick={() => {
                    sfx.playChipClink();
                    setChoice('higher');
                  }}
                >
                  <TrendingUp size={28} />
                  <span>{t(lang, 'higher')}</span>
                </button>
                <button
                  className={`choice-btn lower ${choice === 'lower' ? 'selected' : ''}`}
                  onClick={() => {
                    sfx.playChipClink();
                    setChoice('lower');
                  }}
                >
                  <TrendingDown size={28} />
                  <span>{t(lang, 'lower')}</span>
                </button>
              </div>

              {/* WAGER CHIPS */}
              <div className="wager-section">
                <div className="wager-header">
                  <span>{t(lang, 'selectWager')}</span>
                  <span className="wager-preview">
                    {t(lang, 'potentialWin')}:{' '}
                    <strong className="txt-up">+{formatChips(potentialProfit)} 🪙</strong>
                  </span>
                </div>

                <div className="chip-buttons">
                  {(() => {
                    const tableMax = round.tableMaxBet || 500;
                    const effectiveMax = Math.min(myChips, tableMax);
                    const isAllIn = myChips <= tableMax;
                    const presets = [100, 250, 500].filter((amt) => amt < effectiveMax);
                    return (
                      <>
                        {presets.map((amt) => {
                          const active = wager === amt;
                          return (
                            <button
                              key={amt}
                              className={`chip-btn ${active ? 'active' : ''}`}
                              onClick={() => {
                                sfx.playChipClink();
                                setWager(amt);
                              }}
                            >
                              🪙 {amt}
                            </button>
                          );
                        })}
                        <button
                          className={`chip-btn all-in ${wager === effectiveMax ? 'active' : ''}`}
                          onClick={() => {
                            sfx.playChipClink();
                            setWager(effectiveMax);
                          }}
                        >
                          {isAllIn
                            ? `🔥 ${t(lang, 'allIn')} (🪙 ${formatChips(effectiveMax)})`
                            : `MAX 🪙 ${formatChips(effectiveMax)}`}
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>

              <button
                className="btn btn-gold btn-xl full-w lock-submit"
                disabled={!choice || wager <= 0}
                onClick={handleLockIn}
              >
                <Lock size={19} />{' '}
                {choice
                  ? `${t(lang, 'lockIn')} (🪙 ${formatChips(wager)})`
                  : t(lang, 'pickDirection')}
              </button>
            </div>
          )}
        </main>
      )}

      {/* REVEAL PHASE */}
      {viewState.phase === PHASES.REVEAL && round && (
        <main className="phone-body center-box">
          {(() => {
            const res = round.myResult;
            const won = Boolean(res?.correct);
            const isPush = Boolean(res?.push && res?.choice);
            const noBet = !res || !res.choice;
            return (
              <div
                className={`phone-reveal-card ${
                  noBet || isPush ? 'neutral' : won ? 'win' : 'lose'
                }`}
              >
                <div className="reveal-emoji">
                  {noBet ? '⏳' : isPush ? '🤝' : won ? '🎉' : '💥'}
                </div>
                <h2>
                  {noBet
                    ? t(lang, 'noBet')
                    : isPush
                    ? t(lang, 'pushResult')
                    : won
                    ? t(lang, 'youWon')
                    : t(lang, 'youLost')}
                </h2>

                {!noBet && !isPush && (
                  <div className={`reveal-delta ${won ? 'pos' : 'neg'}`}>
                    {won ? `+${formatChips(res.delta)}` : formatChips(res.delta)} 🪙
                  </div>
                )}

                {won && res.multiplier > 1 && (
                  <div className="streak-pill big">
                    <Flame size={15} /> {t(lang, 'streakBonus')} ({res.newStreak}x!)
                  </div>
                )}

                {res?.bailout && (
                  <div className="bailout-banner">{t(lang, 'bailoutPlayer')}</div>
                )}

                <div className="reveal-answer-box">
                  <div className="ans-name">
                    {round.challenger.emoji} {getItemName(round.challenger, lang)}
                  </div>
                  <div className="ans-val">
                    {formatItemValue(round.challenger, lang)}
                  </div>
                  <div className="ans-compare">
                    {t(lang, 'comparedTo')} {getItemName(round.anchor, lang)} (
                    {formatItemValue(round.anchor, lang)})
                  </div>
                </div>

                <div className="reveal-stack">
                  <span>
                    {t(lang, 'rank')} #{viewState.myRank}
                  </span>
                  <strong>🪙 {formatChips(myChips)}</strong>
                </div>
              </div>
            );
          })()}
        </main>
      )}

      {/* GAME OVER PHASE */}
      {viewState.phase === PHASES.GAME_OVER && (
        <main className="phone-body center-box">
          <div className="phone-gameover-card">
            <Trophy size={44} className="txt-gold" />
            <h2>
              {t(lang, 'rank')} #{viewState.myRank} / {viewState.playerCount}
            </h2>
            <div className="final-chips-big">🪙 {formatChips(myChips)}</div>

            <div className="phone-stats-grid">
              <div>
                <span>{t(lang, 'biggestWin')}</span>
                <strong>+{formatChips(me.biggestWin)}</strong>
              </div>
              <div>
                <span>{t(lang, 'longestStreak')}</span>
                <strong>🔥 {me.bestStreak}</strong>
              </div>
              <div>
                <span>{t(lang, 'correct')}</span>
                <strong>
                  {me.correctCount}/{me.totalBets}
                </strong>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
