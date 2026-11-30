export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const rawUrl = String(req.query.url || '').trim();
  const targetTeam = String(req.query.team || 'Gettysburg').trim().toLowerCase();

  if (!rawUrl) {
    return res.status(400).json({ error: 'Missing ?url= parameter' });
  }

  let portalOrigin = 'https://live.athletic.net';
  try {
    const parsedUrl = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    portalOrigin = parsedUrl.origin;
  } catch (_) {}

  const idMatch = rawUrl.match(/\/meets\/(\d+)/i) || rawUrl.match(/\b(\d{4,7})\b/);
  if (!idMatch) {
    return res.status(400).json({ error: 'Could not extract AthleticLIVE meet ID from URL.' });
  }
  const meetId = idMatch[1];

  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
    Referer: `${portalOrigin}/meets/${meetId}`
  };

  // Helper: extract Angular Universal <script id="ng-state" type="application/json"> payload
  function extractNgState(html) {
    const match = html.match(/<script[^>]+id=["']ng-state["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!match) return null;
    try {
      return JSON.parse(match[1]);
    } catch (_) {
      return null;
    }
  }

  // Recursive walker to harvest meet metadata, team IDs, and Gettysburg result entries from ng-state
  function harvestFromState(node, ctx, out) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) harvestFromState(item, ctx, out);
      return;
    }

    if (node.name && (node.start_date || node.city || node.venue)) {
      if (!out.meetName) out.meetName = String(node.name);
      if (node.start_date && !out.meetDate) out.meetDate = String(node.start_date);
      if (node.is_indoor !== undefined) out.isIndoor = Boolean(node.is_indoor);
    }

    // Track team ID if encountered
    if (
      (node.id || node.team_id) &&
      (node.name || node.short_name || node.school_name) &&
      String(node.name || node.short_name || node.school_name)
        .toLowerCase()
        .includes(targetTeam)
    ) {
      out.teamId = String(node.id || node.team_id);
      out.teamName = String(node.name || node.short_name || 'Gettysburg');
    }

    // Inherit event context if present on parent object
    const nextCtx = {
      eventName:
        node.event_name ||
        (node.event && node.event.name) ||
        (node.division && node.name) ||
        ctx.eventName,
      gender:
        node.gender ||
        (node.event && node.event.gender) ||
        ctx.gender,
      round:
        node.round ||
        (node.event && node.event.round) ||
        ctx.round
    };

    // Detect result entry belonging to Gettysburg
    const teamStr = String(
      node.team_name ||
        node.school_name ||
        (node.team && (node.team.name || node.team.short_name)) ||
        (node.athlete && node.athlete.team_name) ||
        ''
    ).toLowerCase();

    const markVal = node.mark || node.time || node.distance || node.result || node.performance;
    const athVal =
      node.athlete_name ||
      (node.athlete && (node.athlete.name || `${node.athlete.first_name || ''} ${node.athlete.last_name || ''}`.trim())) ||
      (node.first_name || node.last_name ? `${node.first_name || ''} ${node.last_name || ''}`.trim() : '');

    if (teamStr.includes(targetTeam) && markVal && nextCtx.eventName) {
      const dedupKey = `${athVal}|${nextCtx.eventName}|${markVal}|${node.place || ''}`;
      if (!out.seen.has(dedupKey)) {
        out.seen.add(dedupKey);
        out.results.push({
          event_name: String(nextCtx.eventName),
          gender: String(nextCtx.gender || nextCtx.eventName),
          round: String(nextCtx.round || 'Finals'),
          athlete_name: athVal || 'Gettysburg Relay',
          year: String(node.year || node.grade || (node.athlete && node.athlete.year) || ''),
          mark: String(markVal),
          wind: node.wind !== undefined && node.wind !== null ? String(node.wind) : '',
          place: node.place !== undefined && node.place !== null ? String(node.place) : ''
        });
      }
    }

    for (const val of Object.values(node)) {
      if (val && typeof val === 'object') {
        harvestFromState(val, nextCtx, out);
      }
    }
  }

  try {
    const out = {
      meetName: '',
      meetDate: '2026',
      isIndoor: false,
      teamId: null,
      teamName: 'Gettysburg',
      results: [],
      seen: new Set()
    };

    // 1. Fetch main meet SSR page + teams index page
    const [meetRes, teamsRes] = await Promise.all([
      fetch(`${portalOrigin}/meets/${meetId}`, { headers }),
      fetch(`${portalOrigin}/meets/${meetId}/teams`, { headers }).catch(() => null)
    ]);

    if (!meetRes.ok) {
      return res.status(404).json({
        error: `AthleticLIVE portal returned HTTP ${meetRes.status} for meet #${meetId}`
      });
    }

    const meetHtml = await meetRes.text();
    const titleMatch = meetHtml.match(/<title>([^|<]+)/i);
    if (titleMatch) out.meetName = titleMatch[1].trim();
    if (/\bindoor\b/i.test(out.meetName)) out.isIndoor = true;

    const meetState = extractNgState(meetHtml);
    if (meetState) harvestFromState(meetState, {}, out);

    // Check teams page HTML + ng-state for Gettysburg team link/ID
    let teamsHtml = '';
    if (teamsRes && teamsRes.ok) {
      teamsHtml = await teamsRes.text();
      const teamsState = extractNgState(teamsHtml);
      if (teamsState) harvestFromState(teamsState, {}, out);

      if (!out.teamId) {
        const teamHrefMatch = teamsHtml.match(
          new RegExp(`href=["']/meets/${meetId}/teams/(\\d+)["'][^>]*>[^<]*${targetTeam}`, 'i')
        );
        if (teamHrefMatch) out.teamId = teamHrefMatch[1];
      }
    }

    // 2. If Gettysburg teamId was discovered, fetch Gettysburg's compiled team SSR page!
    if (out.teamId) {
      const teamPageRes = await fetch(`${portalOrigin}/meets/${meetId}/teams/${out.teamId}`, {
        headers
      });
      if (teamPageRes.ok) {
        const teamHtml = await teamPageRes.text();
        const teamState = extractNgState(teamHtml);
        if (teamState) harvestFromState(teamState, {}, out);
      }
    }

    // 3. Fallback: scan individual event URLs embedded in the SSR HTML if team page yielded 0 marks
    if (out.results.length === 0) {
      const eventPaths = Array.from(
        new Set(
          (meetHtml.match(new RegExp(`/meets/${meetId}/events/(?:individual|relay)/\\d+`, 'g')) || [])
        )
      ).slice(0, 45);

      await Promise.all(
        eventPaths.map(async (evPath) => {
          try {
            const evRes = await fetch(`${portalOrigin}${evPath}`, { headers });
            if (!evRes.ok) return;
            const evHtml = await evRes.text();
            const evState = extractNgState(evHtml);
            if (evState) harvestFromState(evState, {}, out);
          } catch (_) {}
        })
      );
    }

    return res.status(200).json({
      meetId,
      meetName: out.meetName || `AthleticLIVE Meet #${meetId}`,
      meetDate: out.meetDate,
      isIndoor: out.isIndoor,
      teamFound: Boolean(out.teamId || out.results.length > 0),
      teamId: out.teamId,
      teamName: out.teamName,
      rawTeamPayload: {
        results: out.results
      }
    });
  } catch (err) {
    return res.status(502).json({
      error: `Failed to parse AthleticLIVE SSR stream: ${err.message}`
    });
  }
}
