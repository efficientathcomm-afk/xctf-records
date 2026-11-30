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

  // Deep-extract Gettysburg performances from data.athletic.live _source payload
  function harvestResults(node, context, out) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((item) => harvestResults(item, context, out));
      return;
    }

    if (typeof node.name === 'string' && (node.start_date || node.date) && !out.meetName) {
      out.meetName = node.name;
      out.meetDate = String(node.start_date || node.date).slice(0, 10);
      if (/\bindoor\b/i.test(node.name) || node.is_indoor === true) out.isIndoor = true;
    }

    const nextCtx = {
      eventName:
        node.event_name ||
        node.eventName ||
        (node.event && (node.event.name || node.event.event_name)) ||
        (node.distance && node.gender ? `${node.gender} ${node.distance}` : context.eventName),
      gender:
        node.gender ||
        (node.event && node.event.gender) ||
        context.gender,
      round:
        node.round ||
        node.round_name ||
        (node.event && (node.event.round || node.event.round_name)) ||
        context.round
    };

    const markRaw =
      node.mark ||
      node.result ||
      node.time ||
      node.distance_display ||
      node.formatted_mark ||
      node.performance;

    const athleteRaw =
      node.athlete_name ||
      node.full_name ||
      node.name_display ||
      (node.athlete && (node.athlete.full_name || node.athlete.name)) ||
      (node.first_name && node.last_name ? `${node.first_name} ${node.last_name}` : '');

    if (
      markRaw !== undefined &&
      markRaw !== null &&
      typeof markRaw !== 'object' &&
      nextCtx.eventName &&
      (athleteRaw || /4x|relay|dmr|medley/i.test(String(nextCtx.eventName)))
    ) {
      const markStr = String(markRaw).trim();
      if (markStr && !/^(?:DNS|DNF|DQ|NH|FOUL|ND|FS|--)$/i.test(markStr)) {
        const finalAthlete =
          athleteRaw && !/gettysburg/i.test(athleteRaw) ? String(athleteRaw).trim() : 'Gettysburg Relay';
        const dedupKey = `${finalAthlete}|${nextCtx.eventName}|${markStr}|${nextCtx.round || ''}`;
        if (!out.seen.has(dedupKey)) {
          out.seen.add(dedupKey);
          out.results.push({
            event_name: String(nextCtx.eventName).trim(),
            gender: String(nextCtx.gender || '').trim(),
            round: String(nextCtx.round || 'Finals').trim(),
            athlete_name: finalAthlete,
            year: String(node.year || node.grade || node.class_year || '').trim(),
            mark: markStr,
            wind:
              node.wind !== undefined && node.wind !== null ? String(node.wind).trim() : '',
            place:
              node.place !== undefined && node.place !== null ? String(node.place).trim() : ''
          });
        }
      }
    }

    for (const val of Object.values(node)) {
      if (val && typeof val === 'object') {
        harvestResults(val, nextCtx, out);
      }
    }
  }

  try {
    const out = {
      meetName: '',
      meetDate: '2026',
      isIndoor: false,
      teamName: team,
      results: [],
      seen: new Set()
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
        rawTeamPayload: { results: [] }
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

    // 3. Parse completed individual & multi-event results from `teamSource.r`
    if (Array.isArray(teamSource.r)) {
      teamSource.r.forEach((row) => {
        if (!row || typeof row !== 'object') return;
        const markStr = row.m !== undefined && row.m !== null ? String(row.m).trim() : '';
        if (!markStr || /^(?:DNS|DNF|DQ|NH|FOUL|ND|FS|--)$/i.test(markStr)) return;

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

        if (!finalAthlete || !eventName) return;

        const dedupKey = `${finalAthlete}|${eventName}|${markStr}|${round}`;
        if (out.seen.has(dedupKey)) return;
        out.seen.add(dedupKey);

        const isMultiSub = /\b(?:decathlon|heptathlon|pentathlon)\b/i.test(eventName);
        const parentMulti = /\bdecathlon\b/i.test(eventName)
          ? 'OUT_DEC'
          : /\bheptathlon\b/i.test(eventName)
          ? 'OUT_HEP'
          : /\bpentathlon\b/i.test(eventName)
          ? 'IN_PENT'
    // 4. Parse detailed relay results with runner legs & places from `teamSource.rts` (and event_detail if needed)
    const seenRelayEvents = new Set();
    if (Array.isArray(teamSource.rts)) {
      for (const rel of teamSource.rts) {
        if (!rel || typeof rel !== 'object') continue;
        const evObj = rel.ev || {};
        let markStr = rel.m !== undefined && rel.m !== null ? String(rel.m).trim() : '';
        let placeStr =
          rel.p !== undefined && rel.p !== null
            ? String(rel.p).trim()
            : rel.pi !== undefined && rel.pi !== null
            ? String(rel.pi).trim()
            : '';

        const rawEvName = String(evObj.n || evObj.sn || rel.en || rel.v || '').trim();
        if (!rawEvName) continue;

        const gender =
          /\b(?:women|female|w)\b|\((?:F|W|Women)\)/i.test(`${evObj.gl || ''} ${rawEvName}`)
            ? 'Women'
            : 'Men';
        const cleanEventName = rawEvName
          .replace(/^(?:Men|Women)\s+/i, '')
          .replace(/\s*\((?:M|F|W|Men|Women)\)\s*/gi, '')
          .trim();
        const round = String(evObj.runm || rel.runm || rel.rn || 'Finals').trim();

        // Extract relay runners from array (`ats` / `athletes` / `runners` / `legs` / `r`) or string
        let relayRunners = '';
        const runnersArr = rel.ats || rel.athletes || rel.runners || rel.legs || rel.r || [];
        if (Array.isArray(runnersArr) && runnersArr.length > 0) {
          relayRunners = runnersArr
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
        } else if (typeof rel.rnms === 'string' && rel.rnms.trim()) {
          relayRunners = rel.rnms.trim();
        } else if (typeof rel.runners_str === 'string' && rel.runners_str.trim()) {
          relayRunners = rel.runners_str.trim();
        }

        // If `rts` only carries event IDs without populated mark/runners, fetch event_detail/_doc/{evId}
        const evId = evObj.i || evObj.id || rel.ei || rel.event_id;
        if ((!markStr || !placeStr || !relayRunners) && evId) {
          const evDoc = await fetchJsonDoc(`https://data.athletic.live/event_detail/_doc/${evId}`);
          const evSrc = evDoc.data?._source || evDoc.data || null;
          if (evSrc) {
            const eventRows = evSrc.r || evSrc.rts || evSrc.results || [];
            if (Array.isArray(eventRows)) {
              const teamRegex = new RegExp(team.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
              const matchedRel = eventRows.find((er) => {
                const tObj = er.t || er.team || {};
                const tName = String(tObj.n || tObj.name || er.tn || er.team_name || '');
                const tIdMatch = String(tObj.i || er.ti || '') === String(teamId);
                return tIdMatch || teamRegex.test(tName);
              });
              if (matchedRel) {
                if (!markStr && matchedRel.m) markStr = String(matchedRel.m).trim();
                if (!placeStr && (matchedRel.p || matchedRel.pi)) {
                  placeStr = String(matchedRel.p || matchedRel.pi).trim();
                }
                const evRunners =
                  matchedRel.ats || matchedRel.athletes || matchedRel.runners || matchedRel.legs || [];
                if (!relayRunners && Array.isArray(evRunners) && evRunners.length > 0) {
                  relayRunners = evRunners
                    .map((runner) => {
                      const nested = runner.a || runner.athlete || runner;
                      if (nested.sn) return String(nested.sn).trim();
                      if (nested.fn && nested.l) {
                        return `${String(nested.fn).trim()[0]}. ${String(nested.l).trim()}`;
                      }
                      return String(nested.n || nested.name || '').trim();
                    })
                    .filter(Boolean)
                    .join(', ');
                }
              }
            }
          }
        }

        if (!markStr || /^(?:DNS|DNF|DQ|NH|FOUL|ND|FS|--)$/i.test(markStr)) continue;

        const squadSuffix = rel.sq || rel.squad ? ` '${rel.sq || rel.squad}'` : '';
        const relayKey = `${gender}|${cleanEventName}|${markStr}|${round}`;
        if (out.seen.has(relayKey)) continue;
        out.seen.add(relayKey);
        seenRelayEvents.add(`${gender}|${cleanEventName.toLowerCase().replace(/[^a-z0-9]/g, '')}`);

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
      }
    }

    return res.status(200).json({
      meetId,
      meetName: out.meetName || `AthleticLIVE Meet #${meetId}`,
      meetDate: out.meetDate,
      isIndoor: out.isIndoor,
      teamFound: true,
      teamId,
      teamName: out.teamName,
      rawTeamPayload: {
        results: out.results
      }
    });
  } catch (err) {
    return res.status(502).json({
      error: `AthleticLIVE data.athletic.live proxy error: ${err.message}`
    });
  }
}
