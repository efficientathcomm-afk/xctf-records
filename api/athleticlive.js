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

  // Extract direct team ID if user pasted /meets/67372/teams/1613518
  const directTeamMatch = rawUrl.match(/\/teams\/(\d+)/i);
  const directTeamId = directTeamMatch ? directTeamMatch[1] : null;

  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: 'application/json, text/html;q=0.9, */*;q=0.8',
    Referer: `${portalOrigin}/meets/${meetId}${directTeamId ? `/teams/${directTeamId}` : ''}`,
    Origin: portalOrigin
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
        (node.division && node.division.name) ||
        ctx.eventName ||
        '',
      gender:
        node.gender ||
        (node.event && node.event.gender) ||
        ctx.gender ||
        '',
      round:
        node.round ||
        (node.event && node.event.round) ||
        ctx.round ||
        'Finals',
      isDirectTeamPayload: Boolean(ctx.isDirectTeamPayload)
    };

    // Detect result entry belonging to Gettysburg (or any entry if fetched from direct teamId endpoint)
    const teamStr = String(
      node.team_name ||
        node.school_name ||
        (node.team && (node.team.name || node.team.short_name)) ||
        (node.athlete && node.athlete.team_name) ||
        ''
    ).toLowerCase();

    const matchesTeam =
      ctx.isDirectTeamPayload ||
      teamStr.includes(targetTeam) ||
      (out.teamId && String(node.team_id || (node.team && node.team.id) || '') === out.teamId);

    const markVal = node.mark || node.time || node.distance || node.result || node.performance;
    const athVal =
      node.athlete_name ||
      (node.athlete && (node.athlete.name || `${node.athlete.first_name || ''} ${node.athlete.last_name || ''}`.trim())) ||
      (node.first_name || node.last_name ? `${node.first_name || ''} ${node.last_name || ''}`.trim() : '');

    if (matchesTeam && markVal && nextCtx.eventName) {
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
      teamId: directTeamId,
      teamName: 'Gettysburg',
      results: [],
      seen: new Set()
    };

    // 1. Fetch main meet page (and direct team page if /teams/1613518 was pasted)
    const [meetRes, directTeamPageRes] = await Promise.all([
      fetch(`${portalOrigin}/meets/${meetId}`, { headers }),
      directTeamId
        ? fetch(`${portalOrigin}/meets/${meetId}/teams/${directTeamId}`, { headers }).catch(() => null)
        : Promise.resolve(null)
    ]);

    if (!meetRes.ok) {
      return res.status(404).json({
        error: `AthleticLIVE portal returned HTTP ${meetRes.status} for meet #${meetId}`
      });
    }

    const meetHtml = await meetRes.text();
    const titleMatch = meetHtml.match(/<title>([^|<]+)/i);
    if (titleMatch && titleMatch[1].trim() !== 'AthleticLIVE') {
      out.meetName = titleMatch[1].trim();
    }
    if (/\bindoor\b/i.test(out.meetName)) out.isIndoor = true;

    const meetState = extractNgState(meetHtml);
    if (meetState) harvestFromState(meetState, {}, out);

    if (directTeamPageRes && directTeamPageRes.ok) {
      const dtHtml = await directTeamPageRes.text();
      const dtState = extractNgState(dtHtml);
      if (dtState) harvestFromState(dtState, { isDirectTeamPayload: true }, out);
    }

    // 2. Discover backend API / Firebase RTDB host from the Angular main bundle
    const backendTargets = [
      'https://api.athletic.live/api/v1',
      'https://athleticlive-meets.firebaseio.com',
      'https://athleticlive.firebaseio.com'
    ];

    const scriptSrcs = Array.from(
      meetHtml.matchAll(/<script[^>]+src=["']([^"']+\.js)["']/gi),
      (m) => (m[1].startsWith('http') ? m[1] : `${portalOrigin}/${m[1].replace(/^\//, '')}`)
    ).filter((src) => /main|app|chunk|runtime/i.test(src));

    for (const src of scriptSrcs.slice(0, 4)) {
      try {
        const jsText = await (await fetch(src, { headers })).text();
        const fbMatch = jsText.match(/https:\/\/[a-z0-9-]+\.firebaseio\.com/i);
        if (fbMatch && !backendTargets.includes(fbMatch[0])) {
          backendTargets.unshift(fbMatch[0]);
        }
        const apiMatch = jsText.match(/https:\/\/[a-z0-9.-]*athletic[a-z0-9.-]*\/api(?:\/v\d+)?/i);
        if (apiMatch && !backendTargets.includes(apiMatch[0])) {
          backendTargets.unshift(apiMatch[0]);
        }
      } catch (_) {}
    }

    // 3. Query backend JSON endpoints for meet metadata, team ID (if unknown), and team results
    for (const base of backendTargets) {
      if (out.results.length > 0) break;
      const isFirebase = base.includes('firebaseio.com');

      try {
        const meetEndpoint = isFirebase
          ? `${base}/meets/${meetId}.json`
          : `${base}/meets/${meetId}/`;
        const mRes = await fetch(meetEndpoint, { headers });
        if (mRes.ok) {
          const mJson = await mRes.json();
          if (mJson && typeof mJson === 'object') {
            harvestFromState(mJson, {}, out);
          }
        }
      } catch (_) {}

      if (!out.teamId) {
        try {
          const teamsEndpoint = isFirebase
            ? `${base}/meets/${meetId}/teams.json`
            : `${base}/meets/${meetId}/teams/`;
          const tRes = await fetch(teamsEndpoint, { headers });
          if (tRes.ok) {
            const tJson = await tRes.json();
            if (tJson && typeof tJson === 'object') {
              harvestFromState(tJson, {}, out);
            }
          }
        } catch (_) {}
      }

      if (out.teamId) {
        const teamEndpoints = isFirebase
          ? [
              `${base}/meets/${meetId}/teams/${out.teamId}.json`,
              `${base}/team_results/${meetId}/${out.teamId}.json`
            ]
          : [
              `${base}/meets/${meetId}/teams/${out.teamId}/`,
              `${base}/meets/${meetId}/teams/${out.teamId}/results/`
            ];

        for (const ep of teamEndpoints) {
          try {
            const trRes = await fetch(ep, { headers });
            if (trRes.ok) {
              const trJson = await trRes.json();
              if (trJson && typeof trJson === 'object') {
                harvestFromState(trJson, { isDirectTeamPayload: true }, out);
                if (out.results.length > 0) break;
              }
            }
          } catch (_) {}
        }
      }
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
