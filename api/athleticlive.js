export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { url, team = 'Gettysburg' } = req.query;
  if (!url) {
    return res.status(400).json({ error: 'Missing AthleticLIVE meet URL parameter.' });
  }

  let portalOrigin = 'https://lexicontiming.com';
  try {
    portalOrigin = new URL(url).origin;
  } catch (_) {}

  const meetMatch = String(url).match(/\/meets\/(\d+)/i);
  if (!meetMatch) {
    return res.status(400).json({
      error: 'Could not extract numeric meet ID from URL (expected /meets/12345).'
    });
  }
  const meetId = meetMatch[1];

  const teamUrlMatch = String(url).match(/\/meets\/\d+\/teams\/(\d+)/i);
  let teamId = teamUrlMatch ? teamUrlMatch[1] : null;

  const headers = {
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    Origin: portalOrigin,
    Referer: `${portalOrigin}/`,
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'
  };

  async function fetchJsonDoc(targetUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(targetUrl, {
        headers,
        signal: controller.signal
      });
      if (!response.ok) {
        return { ok: false, status: response.status, data: null };
      }
      const data = await response.json();
      return { ok: true, status: response.status, data };
    } catch (err) {
      return { ok: false, status: 0, data: null, err: err.message };
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    const out = {
      meetName: '',
      meetDate: '2026',
      location: '',
      isIndoor: false,
      isXC: false,
      teamName: team,
      results: [],
      entries: [],
      scratches: [],
      seen: new Set(),
      seenEntries: new Set(),
      seenScratches: new Set()
    };

    const extractLocationFromObj = (obj) => {
      if (!obj || typeof obj !== 'object') return '';
      const rawLoc =
        obj.ln ||
        obj.loc ||
        obj.location ||
        obj.vn ||
        obj.venue ||
        obj.venue_name ||
        obj.facility ||
        obj.course ||
        (typeof obj.l === 'string' ? obj.l : obj.l?.n || obj.l?.name || '');
      const city = obj.c || obj.city || obj.l?.c || '';
      const state = obj.st || obj.state || obj.l?.st || '';
      const locStr = String(rawLoc || '').trim();
      const cityState = [city, state].map((s) => String(s || '').trim()).filter(Boolean).join(', ');
      if (locStr && cityState && !locStr.toLowerCase().includes(city.toLowerCase())) {
        return `${locStr} (${cityState})`;
      }
      return locStr || cityState || '';
    };

    // 1. Fetch meet_detail from data.athletic.live to resolve meet metadata & Gettysburg's teamId
    const meetDoc = await fetchJsonDoc(`https://data.athletic.live/meet_detail/_doc/${meetId}`);
    const meetSource = meetDoc.data?._source || meetDoc.data || null;

    if (meetSource) {
      const mName = meetSource.n || meetSource.name || meetSource.mn || '';
      if (mName) {
        out.meetName = String(mName);
        if (/\bindoor\b/i.test(out.meetName) || meetSource.ii === true || meetSource.is_indoor === true) {
          out.isIndoor = true;
        }
        if (
          /\b(?:xc|cross\s*country)\b/i.test(out.meetName) ||
          /xc|cross/i.test(String(meetSource.sp || meetSource.sport || ''))
        ) {
          out.isXC = true;
        }
      }
      const mDate = meetSource.sd || meetSource.start_date || meetSource.d || meetSource.date || '';
      if (mDate) {
        out.meetDate = String(mDate).slice(0, 10);
      }
      const mLoc = extractLocationFromObj(meetSource);
      if (mLoc) out.location = mLoc;

      const teamsArr = meetSource.tms || meetSource.teams || meetSource.t || [];
      if (!teamId && Array.isArray(teamsArr)) {
        const teamRegex = new RegExp(team.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        const matchedTeam = teamsArr.find((t) =>
          teamRegex.test(String(t.n || t.name || t.sn || t.team_name || ''))
        );
        if (matchedTeam) {
          teamId = String(matchedTeam.i || matchedTeam.id || matchedTeam.team_id || matchedTeam._id);
          out.teamName = matchedTeam.n || matchedTeam.name || team;
        }
      }
    }

    if (!teamId) {
      return res.status(200).json({
        meetId,
        meetName: out.meetName || `AthleticLIVE Meet #${meetId}`,
        meetDate: out.meetDate,
        location: out.location,
        isIndoor: out.isIndoor,
        isXC: out.isXC,
        seasonType: out.isXC ? 'XC' : out.isIndoor ? 'INDOOR' : 'OUTDOOR',
        teamFound: false,
        teamId: null,
        teamName: team,
        rawTeamPayload: { results: [], entries: [] }
      });
    }

    // 2. Fetch team_detail directly from data.athletic.live/team_detail/_doc/{teamId}
    const teamDoc = await fetchJsonDoc(`https://data.athletic.live/team_detail/_doc/${teamId}`);
    const teamSource = teamDoc.data?._source || teamDoc.data || null;

    if (!teamSource) {
      return res.status(502).json({
        error: `data.athletic.live returned HTTP ${teamDoc.status} for team_detail #${teamId}`
      });
    }

    if (teamSource.n || teamSource.name) out.teamName = teamSource.n || teamSource.name;
    const meetInfo = teamSource.mi && typeof teamSource.mi === 'object' ? teamSource.mi : null;
    if (meetInfo) {
      const mInfoName = meetInfo.n || meetInfo.name || meetInfo.mn || '';
      if (mInfoName && !out.meetName) {
        out.meetName = String(mInfoName);
        if (/\bindoor\b/i.test(out.meetName) || meetInfo.ii === true) out.isIndoor = true;
        if (/\b(?:xc|cross\s*country)\b/i.test(out.meetName)) out.isXC = true;
      }
      const mInfoDate = meetInfo.sd || meetInfo.start_date || meetInfo.d || '';
      if (mInfoDate && out.meetDate === '2026') {
        out.meetDate = String(mInfoDate).slice(0, 10);
      }
      if (!out.location) {
        const miLoc = extractLocationFromObj(meetInfo);
        if (miLoc) out.location = miLoc;
      }
    }
    if (!out.location) {
      const tsLoc = extractLocationFromObj(teamSource);
      if (tsLoc) out.location = tsLoc;
    }
    if (teamSource.mn && !out.meetName) {
      out.meetName = String(teamSource.mn);
      if (/\bindoor\b/i.test(out.meetName)) out.isIndoor = true;
      if (/\b(?:xc|cross\s*country)\b/i.test(out.meetName)) out.isXC = true;
    }
      }
      const mDate = meetSource.sd || meetSource.start_date || meetSource.d || meetSource.date || '';
      if (mDate) {
        out.meetDate = String(mDate).slice(0, 10);
      }

      const teamsArr = meetSource.tms || meetSource.teams || meetSource.t || [];
      if (!teamId && Array.isArray(teamsArr)) {
        const teamRegex = new RegExp(team.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        const matchedTeam = teamsArr.find((t) =>
          teamRegex.test(String(t.n || t.name || t.sn || t.team_name || ''))
        );
        if (matchedTeam) {
          teamId = String(matchedTeam.i || matchedTeam.id || matchedTeam.team_id || matchedTeam._id);
          out.teamName = matchedTeam.n || matchedTeam.name || team;
        }
      }
    }

    if (!teamId) {
      return res.status(200).json({
        meetId,
        meetName: out.meetName || `AthleticLIVE Meet #${meetId}`,
        meetDate: out.meetDate,
        isIndoor: out.isIndoor,
        teamFound: false,
        teamId: null,
        teamName: team,
        rawTeamPayload: { results: [], entries: [] }
      });
    }

    // 2. Fetch team_detail directly from data.athletic.live/team_detail/_doc/{teamId}
    const teamDoc = await fetchJsonDoc(`https://data.athletic.live/team_detail/_doc/${teamId}`);
    const teamSource = teamDoc.data?._source || teamDoc.data || null;

    if (!teamSource) {
      return res.status(502).json({
        error: `data.athletic.live returned HTTP ${teamDoc.status} for team_detail #${teamId}`
      });
    }

    if (teamSource.n || teamSource.name) out.teamName = teamSource.n || teamSource.name;
    const meetInfo = teamSource.mi && typeof teamSource.mi === 'object' ? teamSource.mi : null;
    if (meetInfo) {
      const mInfoName = meetInfo.n || meetInfo.name || meetInfo.mn || '';
      if (mInfoName && !out.meetName) {
        out.meetName = String(mInfoName);
        if (/\bindoor\b/i.test(out.meetName) || meetInfo.ii === true) out.isIndoor = true;
      }
      const mInfoDate = meetInfo.sd || meetInfo.start_date || meetInfo.d || '';
      if (mInfoDate && out.meetDate === '2026') {
        out.meetDate = String(mInfoDate).slice(0, 10);
      }
    }
    if (teamSource.mn && !out.meetName) {
      out.meetName = String(teamSource.mn);
      if (/\bindoor\b/i.test(out.meetName)) out.isIndoor = true;
    }

    const formatRunnerNames = (arr) => {
      if (!Array.isArray(arr) || arr.length === 0) return '';
      return arr
        .map((runner) => {
          if (typeof runner === 'string') return runner.trim();
          if (!runner || typeof runner !== 'object') return '';
          const nested = runner.a || runner.athlete || runner;
          if (nested.sn) return String(nested.sn).trim();
          if (nested.fn && nested.l) {
            return `${String(nested.fn).trim()[0]}. ${String(nested.l).trim()}`;
          }
          return String(nested.n || nested.name || '').trim();
        })
        .filter(Boolean)
        .join(', ');
    };

    // Helper to extract a pre-meet entry / heat-sheet row when no result mark exists yet
    const pushUpcomingEntry = (row, fallbackEvMeta = null) => {
      if (!row || typeof row !== 'object') return;
      const evObj = row.ev || row.rv || fallbackEvMeta || {};
      const rawEvName = String(evObj.n || evObj.sn || row.en || row.v || '').trim();
      if (!rawEvName) return;

      const gender = String(evObj.gl || row.g || rawEvName).trim();
      const round = String(evObj.runm || row.rn || 'Finals').trim();
      const athObj = row.a || row.athlete || {};
      const athleteRaw =
        athObj.n ||
        (athObj.fn && athObj.l ? `${athObj.fn} ${athObj.l}` : '') ||
        row.an ||
        row.n ||
        '';
      const isRelay = /4x|relay|dmr|medley/i.test(rawEvName);
      const squadCode = row.rd || row.sq || row.squad || '';
      const squadSuffix = squadCode ? ` '${squadCode}'` : '';
      const finalAthlete =
        athleteRaw && !/gettysburg/i.test(String(athleteRaw))
          ? String(athleteRaw).trim()
          : isRelay
          ? `Gettysburg Relay${squadSuffix}`
          : '';
      if (!finalAthlete) return;

      const relayRunners = isRelay
        ? formatRunnerNames(
            row.rm || row.ats || row.athletes || row.runners || row.legs || row.lgs || row.a || []
          ) ||
          (typeof row.rnm === 'string' ? row.rnm.trim() : '') ||
          (typeof row.rnms === 'string' ? row.rnms.trim() : '')
        : '';

      const seedMark = String(
        row.sm || row.seed || row.seed_mark || row.em || row.entry_mark || ''
      ).trim();
      const heat = row.h ?? row.ht ?? row.fl ?? row.flight ?? row.sec ?? '';
      const lane = row.ln ?? row.lane ?? row.pos ?? row.p ?? row.ord ?? '';

      const entryKey = `${rawEvName}|${gender}|${finalAthlete}|${round}|${squadCode}`;
      if (out.seenEntries.has(entryKey)) return;
      out.seenEntries.add(entryKey);

      out.entries.push({
        event_name: rawEvName,
        gender,
        round,
        athlete_name: finalAthlete,
        relay_runners: relayRunners,
        year: String(athObj.y || row.y || '').trim(),
        seed_mark: seedMark,
        heat: heat !== undefined && heat !== null ? String(heat).trim() : '',
        lane: lane !== undefined && lane !== null ? String(lane).trim() : '',
        status: 'entry'
      });
    };

    const pushScratchStatus = (row, statusCode, fallbackEvMeta = null) => {
      if (!row || typeof row !== 'object') return;
      const evObj = row.ev || row.rv || fallbackEvMeta || {};
      const rawEvName = String(evObj.n || evObj.sn || row.en || row.v || '').trim();
      if (!rawEvName) return;

      const gender = String(evObj.gl || row.g || rawEvName).trim();
      const round = String(evObj.runm || row.rn || 'Finals').trim();
      const athObj = row.a || row.athlete || {};
      const athleteRaw =
        athObj.n ||
        (athObj.fn && athObj.l ? `${athObj.fn} ${athObj.l}` : '') ||
        row.an ||
        row.n ||
        '';
      const isRelay = /4x|relay|dmr|medley/i.test(rawEvName);
      const squadCode = row.rd || row.sq || row.squad || '';
      const squadSuffix = squadCode ? ` '${squadCode}'` : '';
      const finalAthlete =
        athleteRaw && !/gettysburg/i.test(String(athleteRaw))
          ? String(athleteRaw).trim()
          : isRelay
          ? `Gettysburg Relay${squadSuffix}`
          : '';
      if (!finalAthlete) return;

      const scratchKey = `${rawEvName}|${gender}|${finalAthlete}|${round}`;
      if (out.seenScratches.has(scratchKey)) return;
      out.seenScratches.add(scratchKey);

      out.scratches.push({
        event_name: rawEvName,
        gender,
        round,
        athlete_name: finalAthlete,
        mark: statusCode,
        status: statusCode
      });
    };

    // 3. Parse completed results AND uncompeted entries from `teamSource.r`
    if (Array.isArray(teamSource.r)) {
      teamSource.r.forEach((row) => {
        if (!row || typeof row !== 'object') return;
        const markStr = row.m !== undefined && row.m !== null ? String(row.m).trim() : '';
        if (!markStr || markStr === '--') {
          pushUpcomingEntry(row);
          return;
        }
        if (/^(?:DNS|DNF|DQ|NH|FOUL|ND|FS)$/i.test(markStr)) {
          pushScratchStatus(row, markStr.toUpperCase());
          return;
        }

        const evObj = row.ev || {};
        const eventName = String(evObj.n || evObj.sn || row.en || '').trim();
        const gender = String(evObj.gl || row.g || '').trim();
        const round = String(evObj.runm || row.rn || 'Finals').trim();

        const athObj = row.a || {};
        const athleteRaw =
          athObj.n ||
          (athObj.fn && athObj.l ? `${athObj.fn} ${athObj.l}` : '') ||
          row.an ||
          row.n ||
          '';

        const isRelay = /4x|relay|dmr|medley/i.test(eventName);
        const finalAthlete =
          athleteRaw && !/gettysburg/i.test(String(athleteRaw))
            ? String(athleteRaw).trim()
            : isRelay
            ? 'Gettysburg Relay'
            : '';

        if (!eventName || !finalAthlete) return;

        const windStr = row.w !== undefined && row.w !== null ? String(row.w).trim() : '';
        const placeStr =
          row.p !== undefined && row.p !== null
            ? String(row.p).trim()
            : row.pi !== undefined && row.pi !== null
            ? String(row.pi).trim()
            : '';

        const isMultiSub = /\b(?:decathlon|heptathlon|pentathlon)\s+/i.test(eventName);
        const parentMulti = /\bdecathlon\b/i.test(eventName)
          ? 'OUT_DEC'
          : /\bheptathlon\b/i.test(eventName)
          ? 'OUT_HEP'
          : /\bpentathlon\b/i.test(eventName)
          ? 'IN_PENT'
          : '';

        const dedupKey = `${eventName}|${finalAthlete}|${markStr}|${round}`;
        if (out.seen.has(dedupKey)) return;
        out.seen.add(dedupKey);

        const rankingsArr = Array.isArray(row.rks) ? row.rks : [];
        const diiiRankObj =
          rankingsArr.find((rk) => /diii|division\s*iii|ncaa/i.test(String(rk.n || rk.ab || ''))) ||
          rankingsArr[0] ||
          null;
        const diiiRankLabel = diiiRankObj ? String(diiiRankObj.ab || diiiRankObj.n || '').trim() : '';
        const diiiRankMatch = diiiRankLabel.match(/#(\d+)/);
        const diiiRankNum = diiiRankMatch ? parseInt(diiiRankMatch[1], 10) : null;
        const multiPtsNum =
          row.cp !== undefined && row.cp !== null && Number.isFinite(Number(row.cp)) && Number(row.cp) > 0
            ? Math.round(Number(row.cp))
            : null;

        out.results.push({
          event_name: eventName,
          gender,
          round,
          athlete_name: finalAthlete,
          year: String(athObj.y || row.y || '').trim(),
          mark: markStr,
          wind: windStr,
          place: placeStr,
          is_multi_sub: isMultiSub,
          parent_multi: parentMulti,
          multi_points: multiPtsNum,
          diii_rank_label: diiiRankLabel,
          diii_rank_num: diiiRankNum
        });
      });
    }

    // 3b. Parse dedicated pre-meet entry arrays on teamSource (`en` = individual entries, `rns` = relay entries)
    const teamEntryCandidates = [
      ...(Array.isArray(teamSource.en) ? teamSource.en : []),
      ...(Array.isArray(teamSource.rns) ? teamSource.rns : []),
      ...(Array.isArray(teamSource.e) ? teamSource.e : []),
      ...(Array.isArray(teamSource.entries) ? teamSource.entries : []),
      ...(Array.isArray(teamSource.ets) ? teamSource.ets : []),
      ...(Array.isArray(teamSource.hs) ? teamSource.hs : []),
      ...(Array.isArray(teamSource.re) ? teamSource.re : []),
      ...(Array.isArray(teamSource.rt_entries) ? teamSource.rt_entries : [])
    ];
    teamEntryCandidates.forEach((entryRow) => pushUpcomingEntry(entryRow));

    // 3c. Parse pre-heat start lists nested inside `teamSource.ats` (Team Athletes & their entered events)
    const teamAthletesArr = Array.isArray(teamSource.ats)
      ? teamSource.ats
      : teamSource.ats && typeof teamSource.ats === 'object'
      ? Object.values(teamSource.ats)
      : [];

    teamAthletesArr.forEach((ath) => {
      if (!ath || typeof ath !== 'object') return;
      const athEntries = [
        ...(Array.isArray(ath.e) ? ath.e : []),
        ...(Array.isArray(ath.entries) ? ath.entries : []),
        ...(Array.isArray(ath.evs) ? ath.evs : []),
        ...(Array.isArray(ath.r) ? ath.r : [])
      ];
      athEntries.forEach((ent) => {
        if (!ent || typeof ent !== 'object') return;
        const markStr = ent.m !== undefined && ent.m !== null ? String(ent.m).trim() : '';
        if (/^(?:DNS|DNF|DQ|NH|FOUL|ND|FS)$/i.test(markStr)) {
          pushScratchStatus(
            {
              ...ent,
              a: ent.a || {
                n: ath.n || (ath.fn && ath.l ? `${ath.fn} ${ath.l}` : ''),
                fn: ath.fn,
                l: ath.l,
                y: ath.y
              }
            },
            markStr.toUpperCase()
          );
          return;
        }
        if (markStr && markStr !== '--') {
          return;
        }
        pushUpcomingEntry({
          ...ent,
          a: ent.a || {
            n: ath.n || (ath.fn && ath.l ? `${ath.fn} ${ath.l}` : ''),
            fn: ath.fn,
            l: ath.l,
            y: ath.y
          }
        });
      });
    });

    // 4. Parse detailed relay results AND uncompeted relay entries from `teamSource.rts`
    const rtsRaw = Array.isArray(teamSource.rts)
      ? teamSource.rts
      : teamSource.rts && typeof teamSource.rts === 'object'
      ? Object.values(teamSource.rts)
      : [];

    rtsRaw.forEach((row) => {
      if (!row || typeof row !== 'object') return;
      const markStr = row.m !== undefined && row.m !== null ? String(row.m).trim() : '';
      if (!markStr || markStr === '--') {
        pushUpcomingEntry(row);
        return;
      }
      if (/^(?:DNS|DNF|DQ|NH|FOUL|ND|FS)$/i.test(markStr)) {
        pushScratchStatus(row, markStr.toUpperCase());
        return;
      }

      const evObj = row.rv || row.ev || {};
      const rawEvName = String(evObj.n || evObj.sn || row.en || row.v || '').trim();
      if (!rawEvName) return;

      const gender = /\b(?:women|female|w)\b|\((?:F|W|Women)\)/i.test(
        `${evObj.gl || row.g || ''} ${rawEvName}`
      )
        ? 'Women'
        : 'Men';
      const cleanEventName = rawEvName
        .replace(/^(?:Men|Women)\s+/i, '')
        .replace(/\s*\((?:M|F|W|Men|Women)\)\s*/gi, '')
        .trim();
      const round = String(evObj.runm || row.rn || 'Finals').trim();

      const placeStr =
        row.p !== undefined && row.p !== null
          ? String(row.p).trim()
          : row.pi !== undefined && row.pi !== null
          ? String(row.pi).trim()
          : '';

      const relayRunners =
        formatRunnerNames(
          row.rm ||
            row.ats ||
            row.athletes ||
            row.runners ||
            row.legs ||
            row.lgs ||
            row.a ||
            row.r ||
            []
        ) ||
        (typeof row.rnm === 'string' ? row.rnm.trim() : '') ||
        (typeof row.rnms === 'string' ? row.rnms.trim() : '') ||
        (typeof row.runners_str === 'string' ? row.runners_str.trim() : '');

      const squadCode = row.rd || row.sq || row.squad || '';
      const squadSuffix = squadCode ? ` '${squadCode}'` : '';
      const relayKey = `${gender}|${cleanEventName}|${markStr}|${round}`;
      if (out.seen.has(relayKey)) return;
      out.seen.add(relayKey);

      const rankingsArr = Array.isArray(row.rks) ? row.rks : [];
      const diiiRankObj =
        rankingsArr.find((rk) => /diii|division\s*iii|ncaa/i.test(String(rk.n || rk.ab || ''))) ||
        rankingsArr[0] ||
        null;
      const diiiRankLabel = diiiRankObj ? String(diiiRankObj.ab || diiiRankObj.n || '').trim() : '';
      const diiiRankMatch = diiiRankLabel.match(/#(\d+)/);
      const diiiRankNum = diiiRankMatch ? parseInt(diiiRankMatch[1], 10) : null;

      out.results.push({
        event_name: `${gender} ${cleanEventName}`,
        gender,
        round,
    // Infer indoor or XC season from event names if meet title didn't specify
    if (!out.isXC && !out.isIndoor) {
      const hasXcEv = [...out.results, ...out.entries].some((item) =>
        /\b(?:6k|8k|6000m|8000m|4k|4000m|1\.24\s*mi|3\.4\s*mi|4\s*mi|5\s*mi|cross\s*country|\bxc\b)\b/i.test(
          String(item.event_name || '')
        )
      );
      if (hasXcEv) {
        out.isXC = true;
      }
    }

    if (!out.isXC && !out.isIndoor && !/\boutdoor\b/i.test(out.meetName)) {
      const hasIndoorOnlyEv = [...out.results, ...out.entries].some((item) =>
        /\b(?:55m|60m|60\s*m|300m|500m|600m|1000m|weight\s*throw|pentathlon)\b/i.test(
          String(item.event_name || '')
        )
      );
      const isWinterMonth = /^(?:20\d\d-(?:12|01|02)|(?:Dec|Jan|Feb)\b)/i.test(
        String(out.meetDate || '')
      );
      if (hasIndoorOnlyEv || isWinterMonth) {
        out.isIndoor = true;
      }
    }

    // 5. Check meetSource events (`evs` / `events`) for relays (and all events when pre-meet entries are empty)
    const eventIdsToInspect = new Set();
    const shouldFetchAllEventsForPreMeet = out.results.length === 0 && out.entries.length === 0;
    if (meetSource) {
      const evList = meetSource.evs || meetSource.events || meetSource.e || [];
      if (Array.isArray(evList)) {
        evList.forEach((ev) => {
          if (!ev || typeof ev !== 'object') return;
          const evName = String(ev.n || ev.sn || ev.name || '');
          const isRel =
            String(ev.peg || '').toLowerCase() === 'relay' ||
            /4x|relay|dmr|medley/i.test(evName);
          const evId = ev.i || ev.id;
          if (evId && (isRel || shouldFetchAllEventsForPreMeet)) {
            eventIdsToInspect.add(String(evId));
          }
        });
      }
    }

    if (eventIdsToInspect.size > 0) {
      const evDocs = await Promise.all(
        Array.from(eventIdsToInspect).map((evId) =>
          fetchJsonDoc(`https://data.athletic.live/event_detail/_doc/${evId}`)
        )
      );

      const teamRegex = new RegExp(team.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

      evDocs.forEach((evDoc) => {
        const evSrc = evDoc.data?._source || evDoc.data || null;
        if (!evSrc) return;

        const evMeta = evSrc.ev || evSrc;
        const rawEvName = String(evMeta.n || evMeta.sn || evSrc.name || '').trim();
        if (!rawEvName) return;

        const gender = /\b(?:women|female|w)\b|\((?:F|W|Women)\)/i.test(
          `${evMeta.gl || ''} ${rawEvName}`
        )
          ? 'Women'
          : 'Men';
        const cleanEventName = rawEvName
          .replace(/^(?:Men|Women)\s+/i, '')
          .replace(/\s*\((?:M|F|W|Men|Women)\)\s*/gi, '')
          .trim();
        const round = String(evMeta.runm || evSrc.runm || 'Finals').trim();

        // Also unpack flighted/heated arrays (`fls` / `flights` / `hts` / `heats`) on event_detail
        const flightHeatRows = [];
        const nestedGroups = [
          ...(Array.isArray(evSrc.fls) ? evSrc.fls : []),
          ...(Array.isArray(evSrc.flights) ? evSrc.flights : []),
          ...(Array.isArray(evSrc.hts) ? evSrc.hts : []),
          ...(Array.isArray(evSrc.heats) ? evSrc.heats : [])
        ];
        nestedGroups.forEach((grp) => {
          if (!grp || typeof grp !== 'object') return;
          const grpNum = grp.n ?? grp.num ?? grp.f ?? grp.h ?? '';
          const members = [
            ...(Array.isArray(grp.e) ? grp.e : []),
            ...(Array.isArray(grp.entries) ? grp.entries : []),
            ...(Array.isArray(grp.r) ? grp.r : []),
            ...(Array.isArray(grp.ats) ? grp.ats : [])
          ];
          members.forEach((mRow) => {
            if (mRow && typeof mRow === 'object') {
              flightHeatRows.push({
                ...mRow,
                fl: mRow.fl ?? grpNum
              });
            }
          });
        });

        const candidateRows = [
          ...(Array.isArray(evSrc.r) ? evSrc.r : []),
          ...(Array.isArray(evSrc.rts) ? evSrc.rts : []),
          ...(Array.isArray(evSrc.results) ? evSrc.results : []),
          ...(Array.isArray(evSrc.e) ? evSrc.e : []),
          ...(Array.isArray(evSrc.entries) ? evSrc.entries : []),
          ...(Array.isArray(evSrc.hs) ? evSrc.hs : []),
          ...flightHeatRows
        ];

        candidateRows.forEach((row) => {
          if (!row || typeof row !== 'object') return;
          const tObj = row.t || row.team || {};
          const tName = String(
            tObj.n || tObj.name || row.tn || row.team_name || row.n || ''
          );
          const tIdMatch = String(tObj.i || row.ti || row.team_id || '') === String(teamId);
          if (!tIdMatch && !teamRegex.test(tName)) return;

          const markStr = row.m !== undefined && row.m !== null ? String(row.m).trim() : '';
          if (!markStr || markStr === '--') {
            pushUpcomingEntry(row, { n: `${gender} ${cleanEventName}`, gl: gender, runm: round });
            return;
          }
          if (/^(?:DNS|DNF|DQ|NH|FOUL|ND|FS)$/i.test(markStr)) {
            pushScratchStatus(row, markStr.toUpperCase(), {
              n: `${gender} ${cleanEventName}`,
              gl: gender,
              runm: round
            });
            return;
          }

          const placeStr =
            row.p !== undefined && row.p !== null
              ? String(row.p).trim()
              : row.pi !== undefined && row.pi !== null
              ? String(row.pi).trim()
              : '';

          const relayRunners =
            formatRunnerNames(
              row.ats || row.athletes || row.runners || row.legs || row.lgs || row.r || row.a || []
            ) ||
            (typeof row.rnms === 'string' ? row.rnms.trim() : '') ||
            (typeof row.runners_str === 'string' ? row.runners_str.trim() : '');

          const squadSuffix = row.sq || row.squad ? ` '${row.sq || row.squad}'` : '';
          const relayKey = `${gender}|${cleanEventName}|${markStr}|${round}`;
          if (out.seen.has(relayKey)) return;
          out.seen.add(relayKey);

          out.results.push({
            event_name: `${gender} ${cleanEventName}`,
            gender,
            round,
            athlete_name: `Gettysburg Relay${squadSuffix}`,
            relay_runners: relayRunners,
            year: '',
            mark: markStr,
            wind: '',
            place: placeStr
          });
        });
      });
    }

    return res.status(200).json({
      meetId,
      meetName: out.meetName || `AthleticLIVE Meet #${meetId}`,
      meetDate: out.meetDate,
      location: out.location,
      isIndoor: out.isIndoor,
      isXC: out.isXC,
      seasonType: out.isXC ? 'XC' : out.isIndoor ? 'INDOOR' : 'OUTDOOR',
      teamFound: true,
      teamId,
      teamName: out.teamName,
      rawTeamPayload: {
        results: out.results,
        entries: out.entries,
        scratches: out.scratches,
        rtsSample: rtsRaw.slice(0, 2),
        debugTeamKeys: Object.keys(teamSource)
      }
    });
  } catch (err) {
    return res.status(502).json({
      error: `AthleticLIVE data.athletic.live proxy error: ${err.message}`
    });
  }
}
