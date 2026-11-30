export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const rawUrl = String(req.query.url || '').trim();
  const targetTeam = String(req.query.team || 'Gettysburg').trim().toLowerCase();

  if (!rawUrl) {
    return res.status(400).json({ error: 'Missing ?url= parameter' });
  }

  // Extract numeric meet ID from URLs like https://lexicontiming.com/meets/67372
  const idMatch = rawUrl.match(/\/meets\/(\d+)/i) || rawUrl.match(/\b(\d{4,7})\b/);
  if (!idMatch) {
    return res.status(400).json({ error: 'Could not extract AthleticLIVE meet ID from URL.' });
  }
  const meetId = idMatch[1];

  const headers = {
    'User-Agent': 'Mozilla/5.0 (compatible; GettysburgAthletics/1.0)',
    Accept: 'application/json'
  };

  try {
    // 1. Fetch Meet Metadata & Participating Teams
    const meetRes = await fetch(`https://api.athletic.live/api/v1/meets/${meetId}/`, { headers });
    if (!meetRes.ok) {
      return res.status(meetRes.status).json({
        error: `AthleticLIVE API returned HTTP ${meetRes.status} for meet #${meetId}`
      });
    }
    const meetData = await meetRes.json();

    const meetName = meetData.name || `AthleticLIVE Meet #${meetId}`;
    const meetDate = meetData.start_date || meetData.date || '2026';
    const isIndoor =
      Boolean(meetData.is_indoor) || /\bindoor\b/i.test(`${meetName} ${meetData.venue || ''}`);

    // 2. Locate Gettysburg in meet teams list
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

    // 3. Fetch Gettysburg's Compiled Team Results
    const teamId = matchedTeam.id || matchedTeam.team_id;
    const teamRes = await fetch(
      `https://api.athletic.live/api/v1/meets/${meetId}/teams/${teamId}/`,
      { headers }
    );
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
