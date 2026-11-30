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
      if (meetSource.name) {
        out.meetName = meetSource.name;
        if (/\bindoor\b/i.test(meetSource.name) || meetSource.is_indoor === true) {
          out.isIndoor = true;
        }
      }
      if (meetSource.start_date || meetSource.date) {
        out.meetDate = String(meetSource.start_date || meetSource.date).slice(0, 10);
      }

      if (!teamId && Array.isArray(meetSource.teams)) {
        const teamRegex = new RegExp(team.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        const matchedTeam = meetSource.teams.find((t) =>
          teamRegex.test(String(t.name || t.team_name || t.short_name || ''))
        );
        if (matchedTeam) {
          teamId = String(matchedTeam.id || matchedTeam.team_id || matchedTeam._id);
          out.teamName = matchedTeam.name || team;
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

    if (teamSource.name) out.teamName = teamSource.name;
    if (teamSource.meet?.name && !out.meetName) {
      out.meetName = teamSource.meet.name;
      if (/\bindoor\b/i.test(out.meetName)) out.isIndoor = true;
    }
    if ((teamSource.meet?.start_date || teamSource.meet?.date) && out.meetDate === '2026') {
      out.meetDate = String(teamSource.meet.start_date || teamSource.meet.date).slice(0, 10);
    }

    harvestResults(teamSource, {}, out);

    return res.status(200).json({
      meetId,
      meetName: out.meetName || `AthleticLIVE Meet #${meetId}`,
      meetDate: out.meetDate,
      isIndoor: out.isIndoor,
      teamFound: true,
      teamId,
      teamName: out.teamName,
      rawTeamPayload: {
        results: out.results,
        sourceKeys: Object.keys(teamSource)
      }
    });
  } catch (err) {
    return res.status(502).json({
      error: `AthleticLIVE data.athletic.live proxy error: ${err.message}`
    });
  }
}
