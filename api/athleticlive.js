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

    // 1. Fetch meet/team shell HTML and inspect embedded Angular SSR state (ng-state)
    const entryUrl = `${portalOrigin}/meets/${meetId}${directTeamId ? `/teams/${directTeamId}` : ''}`;
    let meetHtml = '';
    try {
      const pageRes = await fetch(entryUrl, { headers });
      if (pageRes.ok) {
        meetHtml = await pageRes.text();
        const ngState = extractNgState(meetHtml);
        if (ngState) {
          harvestFromState(ngState, { isDirectTeamPayload: Boolean(directTeamId) }, out);
        }
      }
    } catch (_) {}

    // 2. Discover backend API / Firebase RTDB / Firestore host from the Angular main bundle
    const backendTargets = [
      'https://api.athletic.live/api',
      'https://athleticlive-meets.firebaseio.com',
      'https://athleticlive.firebaseio.com',
      'https://athleticlive-prod.firebaseio.com'
    ];
    let discoveredProjectId = null;
    let discoveredAuthHeader = null;

    const scriptSrcs = Array.from(
      meetHtml.matchAll(/<script[^>]+src=["']([^"']+\.js)["']/gi),
      (m) => (m[1].startsWith('http') ? m[1] : `${portalOrigin}/${m[1].replace(/^\//, '')}`)
    );

    for (const src of scriptSrcs.slice(0, 8)) {
      try {
        const jsText = await (await fetch(src, { headers })).text();
        const fbMatches = jsText.match(/https:\/\/[a-z0-9-]+\.firebaseio\.com/gi) || [];
        for (const fbUrl of fbMatches) {
          if (!backendTargets.includes(fbUrl)) backendTargets.unshift(fbUrl);
        }
        const apiMatches =
          jsText.match(/https:\/\/[a-z0-9.-]*athletic[a-z0-9.-]*\/api(?:\/v\d+)?/gi) || [];
        for (const apiUrl of apiMatches) {
          if (!backendTargets.includes(apiUrl)) backendTargets.unshift(apiUrl);
        }
        const projMatch = jsText.match(/projectId\s*:\s*["']([a-z0-9-]+)["']/i);
        if (projMatch) discoveredProjectId = projMatch[1];

        // Extract Bearer / Token / API key if embedded in Angular environment config
        const authMatch = jsText.match(/["']((?:Bearer|Token|Api-Key)\s+[A-Za-z0-9._-]+)["']/i);
        if (authMatch && !discoveredAuthHeader) {
          discoveredAuthHeader = authMatch[1];
        }
      } catch (_) {}
    }

    const apiHeaders = {
      ...headers,
      ...(discoveredAuthHeader ? { Authorization: discoveredAuthHeader } : {})
    };

    // 3. Query backend JSON endpoints for meet metadata, team ID (if unknown), and team results
    const probedStatuses = [];
    for (const base of backendTargets) {
      if (out.results.length > 0) break;
      const isFirebase = base.includes('firebaseio.com');

      try {
        const meetEndpoint = isFirebase
          ? `${base}/meets/${meetId}.json`
          : `${base}/meets/${meetId}/`;
        const mRes = await fetch(meetEndpoint, { headers: apiHeaders });
        probedStatuses.push(`${meetEndpoint} -> ${mRes.status}`);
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
          const tRes = await fetch(teamsEndpoint, { headers: apiHeaders });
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
              `${base}/team_results/${meetId}/${out.teamId}.json`,
              `${base}/meet_teams/${meetId}/${out.teamId}.json`,
              `${base}/results/${meetId}.json?orderBy=%22team_id%22&equalTo=${out.teamId}`,
              `${base}/results/${meetId}.json?orderBy=%22team_id%22&equalTo=%22${out.teamId}%22`
            ]
          : [
              `${base}/meets/${meetId}/teams/${out.teamId}/`,
              `${base}/meets/${meetId}/teams/${out.teamId}/results/`,
              `${base}/meets/${meetId}/results/?team=${out.teamId}`,
              `${base}/team-results/?meet=${meetId}&team=${out.teamId}`,
              `${base}/results/?meet=${meetId}&team=${out.teamId}`
            ];

        for (const ep of teamEndpoints) {
          try {
            const trRes = await fetch(ep, { headers: apiHeaders });
            probedStatuses.push(`${ep} -> ${trRes.status}`);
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

    // 4. Probe Firestore REST API if projectId was discovered in bundle
    if (out.results.length === 0 && discoveredProjectId && out.teamId) {
      const fsEndpoints = [
        `https://firestore.googleapis.com/v1/projects/${discoveredProjectId}/databases/(default)/documents/meets/${meetId}/teams/${out.teamId}`,
        `https://firestore.googleapis.com/v1/projects/${discoveredProjectId}/databases/(default)/documents/meets/${meetId}`
      ];
      for (const fsEp of fsEndpoints) {
        try {
          const fsRes = await fetch(fsEp, { headers });
          probedStatuses.push(`${fsEp} -> ${fsRes.status}`);
          if (fsRes.ok) {
            const fsJson = await fsRes.json();
            harvestFromState(fsJson, { isDirectTeamPayload: true }, out);
          }
        } catch (_) {}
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
      discoveredProjectId,
      probedStatuses: out.results.length === 0 ? probedStatuses.slice(0, 12) : undefined,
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
