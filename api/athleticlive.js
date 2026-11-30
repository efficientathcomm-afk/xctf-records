export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const rawUrl = String(req.query.url || '').trim();
  const targetTeam = String(req.query.team || 'Gettysburg').trim().toLowerCase();

  if (!rawUrl) {
    return res.status(400).json({ error: 'Missing ?url= parameter' });
  }

  // Extract origin host (e.g. https://lexicontiming.com) & numeric meet ID (e.g. 67372)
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
    'User-Agent': 'Mozilla/5.0 (compatible; GettysburgAthletics/1.0)',
    Accept: 'application/json, text/html;q=0.9',
    Referer: `${portalOrigin}/meets/${meetId}`
  };

  // Candidate AthleticLIVE JSON endpoints across custom white-label hosts & Athletic.live
  const candidateMeetEndpoints = [
    `${portalOrigin}/api/v1/meets/${meetId}/`,
    `${portalOrigin}/api/v2/meets/${meetId}/`,
    `${portalOrigin}/api/meets/${meetId}/`,
    `https://api.athletic.live/api/v1/meets/${meetId}/`,
    `https://api.athletic.live/api/v2/meets/${meetId}/`,
    `https://live.athletic.net/api/v1/meets/${meetId}/`
  ];

  try {
    let meetData = null;
    let activeApiBase = null;

    for (const endpoint of candidateMeetEndpoints) {
      try {
        const r = await fetch(endpoint, { headers });
        if (r.ok) {
          const contentType = r.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            meetData = await r.json();
            activeApiBase = endpoint.replace(/\/$/, '');
            break;
          }
        }
      } catch (_) {}
    }

    // Fallback: inspect meet page HTML for embedded API config / Firebase URL / event links
    if (!meetData) {
      const pageRes = await fetch(`${portalOrigin}/meets/${meetId}`, { headers });
      const html = pageRes.ok ? await pageRes.text() : '';
      const discoveredApi = html.match(/https?:\/\/[^"'\\\s]+\/api\/v\d+/i);
      if (discoveredApi) {
        const retryRes = await fetch(`${discoveredApi[0]}/meets/${meetId}/`, { headers });
        if (retryRes.ok) {
          meetData = await retryRes.json();
          activeApiBase = `${discoveredApi[0]}/meets/${meetId}`;
        }
      }

      if (!meetData) {
        return res.status(200).json({
          meetId,
          meetName: `AthleticLIVE Meet #${meetId}`,
          meetDate: '2026',
          isIndoor: /indoor/i.test(html),
          teamFound: false,
          proxyNotice: `AthleticLIVE portal (${portalOrigin}) uses a dynamic SPA stream for meet #${meetId}. Copy-paste from the Teams -> Gettysburg tab into Smart-Paste for instant evaluation.`,
          rawTeamPayload: null
        });
      }
    }

    const meetName = meetData.name || `AthleticLIVE Meet #${meetId}`;
    const meetDate = meetData.start_date || meetData.date || '2026';
    const isIndoor =
      Boolean(meetData.is_indoor) || /\bindoor\b/i.test(`${meetName} ${meetData.venue || ''}`);

    // Locate Gettysburg in meet teams list
    const teams = Array.isArray(meetData.teams) ? meetData.teams : [];
    const matchedTeam = teams.find((t) =>
      String(t.name || t.short_name || t.school_name || '')
        .toLowerCase()
        .includes(targetTeam)
    );

    if (!matchedTeam) {
      return res.status(200).json({
        meetId,
        meetName,
        meetDate,
        isIndoor,
        teamFound: false,
        rawTeamPayload: null
      });
    }

    // Fetch Gettysburg's compiled team results from the resolved API base
    const teamId = matchedTeam.id || matchedTeam.team_id;
    const teamRes = await fetch(`${activeApiBase}/teams/${teamId}/`, { headers });
    const rawTeamPayload = teamRes.ok ? await teamRes.json() : {};

    return res.status(200).json({
      meetId,
      meetName,
      meetDate,
      isIndoor,
      teamFound: true,
      teamId,
      teamName: matchedTeam.name || 'Gettysburg',
      rawTeamPayload
    });
  } catch (err) {
    return res.status(502).json({
      error: `Failed to reach AthleticLIVE upstream: ${err.message}`
    });
  }
}
