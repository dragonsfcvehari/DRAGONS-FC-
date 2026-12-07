import {
  ClubDatabase,
  ClubSettings,
  ComputedFine,
  DEFENSIVE_POSITIONS,
  FINE_AMOUNTS,
  FINE_LABELS,
  MatchRecord,
  Player,
  PlayerComputedStats,
  PlayerWithStats,
  Tournament,
} from '../types';

export function formatTeamDisplay(name: string, scope: 'external' | 'interclub'): string {
  const clean = name.trim();
  if (scope === 'interclub') {
    const upper = clean.replace(/\s*DRAGONS\s*🍁?/gi, '').replace(/[()]/g, '').trim() || 'TEAM';
    return `(${upper}) DRAGONS 🍁`;
  }
  if (/^dragons(\s*fc)?(\s*🍁)?$/i.test(clean)) {
    return 'DRAGONS 🍁';
  }
  return clean;
}

export function getMatchOutcome(match: MatchRecord): 'won' | 'draw' | 'loss' {
  if (match.homeScore > match.awayScore) return 'won';
  if (match.homeScore < match.awayScore) return 'loss';
  if (match.decidedByPenalties && match.penaltyWinnerSide) {
    return match.penaltyWinnerSide === 'home' ? 'won' : 'loss';
  }
  return 'draw';
}

export function computePlayersWithStats(
  players: Player[],
  matches: MatchRecord[]
): PlayerWithStats[] {
  const statsMap = new Map<string, PlayerComputedStats>();

  for (const p of players) {
    statsMap.set(p.id, {
      goals: p.baseStats?.goals || 0,
      assists: p.baseStats?.assists || 0,
      gamesPlayed: p.baseStats?.gamesPlayed || 0,
      hatTricks: p.baseStats?.hatTricks || 0,
      motm: p.baseStats?.motm || 0,
      penaltiesScored: p.baseStats?.penaltiesScored || 0,
      yellowCards: p.baseStats?.yellowCards || 0,
      redCards: p.baseStats?.redCards || 0,
      cleanSheets: p.baseStats?.cleanSheets || 0,
      maxGoalsInGame: p.baseStats?.goals > 0 ? Math.min(p.baseStats.goals, p.baseStats.hatTricks > 0 ? 3 : 1) : 0,
      maxAssistsInGame: p.baseStats?.assists > 0 ? 1 : 0,
    });
  }

  for (const match of matches) {
    const goalsInMatch = new Map<string, number>();
    const penGoalsInMatch = new Map<string, number>();
    const assistsInMatch = new Map<string, number>();
    const playedInMatch = new Set<string>(match.lineupPlayerIds || []);

    for (const goal of match.goals || []) {
      if (goal.playerId && goal.playerId !== 'opponent' && statsMap.has(goal.playerId)) {
        playedInMatch.add(goal.playerId);
        goalsInMatch.set(goal.playerId, (goalsInMatch.get(goal.playerId) || 0) + 1);
        if (goal.isPenalty) {
          penGoalsInMatch.set(goal.playerId, (penGoalsInMatch.get(goal.playerId) || 0) + 1);
        }
      }
      if (!goal.isPenalty && goal.assistPlayerId && statsMap.has(goal.assistPlayerId)) {
        playedInMatch.add(goal.assistPlayerId);
        assistsInMatch.set(
          goal.assistPlayerId,
          (assistsInMatch.get(goal.assistPlayerId) || 0) + 1
        );
      }
    }

    for (const card of match.cards || []) {
      if (card.playerId && statsMap.has(card.playerId)) {
        playedInMatch.add(card.playerId);
        const s = statsMap.get(card.playerId)!;
        if (card.cardType === 'yellow') s.yellowCards += 1;
        if (card.cardType === 'red') s.redCards += 1;
      }
    }

    if (match.motmPlayerId && statsMap.has(match.motmPlayerId)) {
      playedInMatch.add(match.motmPlayerId);
      statsMap.get(match.motmPlayerId)!.motm += 1;
    }

    const cleanSheetSet = new Set<string>(match.cleanSheetPlayerIds || []);
    if (match.matchScope === 'external' && match.awayScore === 0) {
      for (const pid of playedInMatch) {
        const player = players.find((p) => p.id === pid);
        if (player && player.positions.some((pos) => DEFENSIVE_POSITIONS.includes(pos))) {
          cleanSheetSet.add(pid);
        }
      }
    }

    for (const pid of cleanSheetSet) {
      const s = statsMap.get(pid);
      const player = players.find((p) => p.id === pid);
      if (s && player && player.positions.some((pos) => DEFENSIVE_POSITIONS.includes(pos))) {
        s.cleanSheets += 1;
        playedInMatch.add(pid);
      }
    }

    for (const pid of playedInMatch) {
      const s = statsMap.get(pid);
      if (!s) continue;
      s.gamesPlayed += 1;
      const g = goalsInMatch.get(pid) || 0;
      const p = penGoalsInMatch.get(pid) || 0;
      const a = assistsInMatch.get(pid) || 0;
      s.goals += g;
      s.penaltiesScored += p;
      s.assists += a;
      if (g >= 3) s.hatTricks += 1;
      if (g > s.maxGoalsInGame) s.maxGoalsInGame = g;
      if (a > s.maxAssistsInGame) s.maxAssistsInGame = a;
    }
  }

  return players.map((p) => ({
    ...p,
    stats: statsMap.get(p.id)!,
  }));
}

export interface ClubMilestones {
  totalGames: number;
  interClubGames: number;
  wins: number;
  draws: number;
  losses: number;
  goalsScored: number;
  goalsConceded: number;
  cleanSheets: number;
  trophies: {
    total: number;
    first: number;
    second: number;
    third: number;
  };
  biggestWin: {
    opponent: string;
    scoreline: string;
    margin: number;
    date: string;
    gameNumber: number;
  } | null;
  biggestLoss: {
    opponent: string;
    scoreline: string;
    margin: number;
    date: string;
    gameNumber: number;
  } | null;
  lastFiveExternal: Array<{
    id: string;
    gameNumber: number;
    opponent: string;
    scoreline: string;
    outcome: 'won' | 'draw' | 'loss';
    date: string;
    decidedByPenalties: boolean;
  }>;
}

export function computeClubMilestones(
  matches: MatchRecord[],
  tournaments: Tournament[],
  settings: ClubSettings
): ClubMilestones {
  const externalMatches = matches
    .filter((m) => m.matchScope === 'external')
    .sort((a, b) => a.gameNumber - b.gameNumber);

  const interClubGames = matches.filter((m) => m.matchScope === 'interclub').length;

  let wins = 0;
  let draws = 0;
  let losses = 0;
  let goalsScored = 0;
  let goalsConceded = 0;
  let cleanSheets = 0;

  let biggestWin: ClubMilestones['biggestWin'] = null;
  let biggestLoss: ClubMilestones['biggestLoss'] = null;

  for (const m of externalMatches) {
    goalsScored += m.homeScore;
    goalsConceded += m.awayScore;
    if (m.awayScore === 0) cleanSheets += 1;

    const outcome = getMatchOutcome(m);
    if (outcome === 'won') wins += 1;
    else if (outcome === 'loss') losses += 1;
    else draws += 1;

    const diff = m.homeScore - m.awayScore;
    if (diff > 0) {
      if (
        !biggestWin ||
        diff > biggestWin.margin ||
        (diff === biggestWin.margin && m.homeScore > Number(biggestWin.scoreline.split('-')[0]))
      ) {
        biggestWin = {
          opponent: m.teamBName,
          scoreline: `${m.homeScore}-${m.awayScore}`,
          margin: diff,
          date: m.date,
          gameNumber: m.gameNumber,
        };
      }
    } else if (diff < 0) {
      const lossMargin = Math.abs(diff);
      if (!biggestLoss || lossMargin > biggestLoss.margin) {
        biggestLoss = {
          opponent: m.teamBName,
          scoreline: `${m.homeScore}-${m.awayScore}`,
          margin: lossMargin,
          date: m.date,
          gameNumber: m.gameNumber,
        };
      }
    }
  }

  const first =
    (settings.trophiesManual?.first || 0) +
    tournaments.filter((t) => t.clubPlacement === '1st').length;
  const second =
    (settings.trophiesManual?.second || 0) +
    tournaments.filter((t) => t.clubPlacement === '2nd').length;
  const third =
    (settings.trophiesManual?.third || 0) +
    tournaments.filter((t) => t.clubPlacement === '3rd').length;

  const lastFiveExternal = [...externalMatches]
    .sort((a, b) => b.gameNumber - a.gameNumber)
    .slice(0, 5)
    .map((m) => ({
      id: m.id,
      gameNumber: m.gameNumber,
      opponent: m.teamBName,
      scoreline: `${m.homeScore}-${m.awayScore}`,
      outcome: getMatchOutcome(m),
      date: m.date,
      decidedByPenalties: m.decidedByPenalties,
    }));

  return {
    totalGames: externalMatches.length,
    interClubGames,
    wins,
    draws,
    losses,
    goalsScored,
    goalsConceded,
    cleanSheets,
    trophies: {
      total: first + second + third,
      first,
      second,
      third,
    },
    biggestWin,
    biggestLoss,
    lastFiveExternal,
  };
}

export interface PlayerMilestoneRecord {
  key: string;
  label: string;
  value: number;
  unit: string;
  holders: PlayerWithStats[];
}

export function computePlayerMilestones(
  playersWithStats: PlayerWithStats[]
): PlayerMilestoneRecord[] {
  const findRecord = (
    key: string,
    label: string,
    unit: string,
    selector: (p: PlayerWithStats) => number
  ): PlayerMilestoneRecord => {
    let maxVal = 0;
    for (const p of playersWithStats) {
      const val = selector(p);
      if (val > maxVal) maxVal = val;
    }
    const holders =
      maxVal > 0 ? playersWithStats.filter((p) => selector(p) === maxVal) : [];
    return { key, label, value: maxVal, unit, holders };
  };

  return [
    findRecord('most_matches', 'Most Matches Played', 'Games', (p) => p.stats.gamesPlayed),
    findRecord('most_goals', 'Most Goals Scored', 'Goals', (p) => p.stats.goals),
    findRecord('most_assists', 'Most Assists Provided', 'Assists', (p) => p.stats.assists),
    findRecord('most_goals_game', 'Most Goals in One Game', 'Goals', (p) => p.stats.maxGoalsInGame),
    findRecord('most_assists_game', 'Most Assists in One Game', 'Assists', (p) => p.stats.maxAssistsInGame),
    findRecord('most_hattricks', 'Most Hat-Tricks', 'Hat-Tricks', (p) => p.stats.hatTricks),
    findRecord('most_yellow', 'Most Yellow Cards', 'Cards', (p) => p.stats.yellowCards),
    findRecord('most_red', 'Most Red Cards', 'Cards', (p) => p.stats.redCards),
  ];
}

export interface HeadToHeadRecord {
  opponent: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  winRate: number;
  matches: MatchRecord[];
}

export function computeHeadToHead(matches: MatchRecord[]): HeadToHeadRecord[] {
  const map = new Map<string, MatchRecord[]>();
  for (const m of matches) {
    if (m.matchScope !== 'external') continue;
    const key = m.teamBName.trim();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(m);
  }

  const list: HeadToHeadRecord[] = [];
  for (const [opponent, oppMatches] of map.entries()) {
    const sorted = [...oppMatches].sort((a, b) => b.gameNumber - a.gameNumber);
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;
    for (const m of sorted) {
      goalsFor += m.homeScore;
      goalsAgainst += m.awayScore;
      const outcome = getMatchOutcome(m);
      if (outcome === 'won') wins += 1;
      else if (outcome === 'loss') losses += 1;
      else draws += 1;
    }
    list.push({
      opponent,
      played: sorted.length,
      wins,
      draws,
      losses,
      goalsFor,
      goalsAgainst,
      winRate: sorted.length > 0 ? Math.round((wins / sorted.length) * 100) : 0,
      matches: sorted,
    });
  }

  return list.sort((a, b) => b.played - a.played || b.wins - a.wins);
}

export function computeDisciplineFines(db: ClubDatabase): ComputedFine[] {
  const fines: ComputedFine[] = [];

  for (const match of db.matches) {
    const opponentLabel =
      match.matchScope === 'interclub'
        ? `${formatTeamDisplay(match.teamAName, 'interclub')} vs ${formatTeamDisplay(match.teamBName, 'interclub')}`
        : match.teamBName;

    for (const card of match.cards || []) {
      const reason = card.cardType === 'yellow' ? 'yellow_card' : 'red_card';
      const id = `auto_${match.id}_${card.id}`;
      const paidAt = db.paidFines[id];
      fines.push({
        id,
        playerId: card.playerId,
        playerName: card.playerName,
        reason,
        reasonLabel: FINE_LABELS[reason],
        amount: FINE_AMOUNTS[reason],
        opponentTeam: opponentLabel,
        gameNumber: match.gameNumber,
        date: match.date,
        status: paidAt ? 'paid' : 'pending',
        paidAt,
        isAutoLinked: true,
      });
    }
  }

  for (const mf of db.manualFines || []) {
    const paidAt = db.paidFines[mf.id];
    fines.push({
      id: mf.id,
      playerId: mf.playerId,
      playerName: mf.playerName,
      reason: mf.reason,
      reasonLabel: FINE_LABELS[mf.reason],
      amount: mf.amount,
      opponentTeam: mf.opponentTeam,
      gameNumber: mf.gameNumber,
      date: mf.date,
      status: paidAt ? 'paid' : 'pending',
      paidAt,
      isAutoLinked: false,
    });
  }

  return fines.sort((a, b) => b.gameNumber - a.gameNumber || b.date.localeCompare(a.date));
}

export interface TournamentStandingRow {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
}

export function computeTournamentStandings(
  tournament: Tournament,
  allMatches: MatchRecord[]
): TournamentStandingRow[] {
  const table = new Map<string, TournamentStandingRow>();

  const ensureTeam = (raw: string) => {
    const display = formatTeamDisplay(raw, tournament.scope);
    if (!table.has(display)) {
      table.set(display, {
        team: display,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        points: 0,
      });
    }
    return table.get(display)!;
  };

  for (const t of tournament.teams) {
    ensureTeam(t);
  }

  const recordResult = (
    nameA: string,
    nameB: string,
    scoreA: number,
    scoreB: number,
    decidedByPenalties?: boolean,
    penWinner?: 'home' | 'away'
  ) => {
    const a = ensureTeam(nameA);
    const b = ensureTeam(nameB);
    a.played += 1;
    b.played += 1;
    a.gf += scoreA;
    a.ga += scoreB;
    b.gf += scoreB;
    b.ga += scoreA;
    a.gd = a.gf - a.ga;
    b.gd = b.gf - b.ga;

    if (scoreA > scoreB) {
      a.won += 1;
      a.points += 3;
      b.lost += 1;
    } else if (scoreB > scoreA) {
      b.won += 1;
      b.points += 3;
      a.lost += 1;
    } else if (decidedByPenalties && penWinner) {
      if (penWinner === 'home') {
        a.won += 1;
        a.points += 2;
        b.lost += 1;
        b.points += 1;
      } else {
        b.won += 1;
        b.points += 2;
        a.lost += 1;
        a.points += 1;
      }
    } else {
      a.drawn += 1;
      b.drawn += 1;
      a.points += 1;
      b.points += 1;
    }
  };

  const tMatches = allMatches.filter((m) => m.tournamentId === tournament.id);
  for (const m of tMatches) {
    recordResult(
      m.teamAName,
      m.teamBName,
      m.homeScore,
      m.awayScore,
      m.decidedByPenalties,
      m.penaltyWinnerSide
    );
  }

  for (const fx of tournament.otherFixtures || []) {
    recordResult(
      fx.teamAName,
      fx.teamBName,
      fx.scoreA,
      fx.scoreB,
      fx.decidedByPenalties,
      fx.penaltyWinnerSide
    );
  }

  return Array.from(table.values()).sort(
    (a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf || a.team.localeCompare(b.team)
  );
}

export function computeTournamentAutoLeaders(
  tournamentId: string,
  allMatches: MatchRecord[]
) {
  const tMatches = allMatches.filter((m) => m.tournamentId === tournamentId);
  const goalsMap = new Map<string, { id: string; name: string; count: number }>();
  const assistsMap = new Map<string, { id: string; name: string; count: number }>();

  for (const m of tMatches) {
    for (const g of m.goals || []) {
      if (g.playerId && g.playerId !== 'opponent') {
        const cur = goalsMap.get(g.playerId) || { id: g.playerId, name: g.playerName, count: 0 };
        cur.count += 1;
        goalsMap.set(g.playerId, cur);
      }
      if (!g.isPenalty && g.assistPlayerId) {
        const cur = assistsMap.get(g.assistPlayerId) || {
          id: g.assistPlayerId,
          name: g.assistPlayerName || 'Player',
          count: 0,
        };
        cur.count += 1;
        assistsMap.set(g.assistPlayerId, cur);
      }
    }
  }

  const topScorer = Array.from(goalsMap.values()).sort((a, b) => b.count - a.count)[0] || null;
  const topAssister = Array.from(assistsMap.values()).sort((a, b) => b.count - a.count)[0] || null;

  return { topScorer, topAssister };
}
