// ... existing code ...
  // Helper: parse rendered Angular SSR HTML from AthleticLIVE team & meet pages
  function parseRenderedAthleticLiveHtml(html, out) {
    // Extract meet title from <title> or <h1>
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch && !out.meetName) {
      const cleanTitle = titleMatch[1]
        .replace(/^(?:Teams|Events|Winners|Records)\s*-\s*/i, '')
        .split('|')[0]
        .trim();
      if (cleanTitle && cleanTitle !== 'AthleticLIVE') {
        out.meetName = cleanTitle;
        if (/\bindoor\b/i.test(cleanTitle)) out.isIndoor = true;
      }
    }

    // Extract meet date if present (e.g., "May 1 – 3, 2026" or "Feb 28, 2026")
    const dateMatch = html.match(
      /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:\s*[–-]\s*\d{1,2})?,?\s+20\d{2}\b/i
    );
    if (dateMatch && out.meetDate === '2026') {
      out.meetDate = dateMatch[0].trim();
    }

    // Strip scripts/styles and convert block tags into newline-delimited text lines
    const textLines = html
      .replace(/<script[\s\S]*?<\/script>/gi, '\n')
      .replace(/<style[\s\S]*?<\/style>/gi, '\n')
      .replace(/<\/(?:div|tr|li|p|h[1-6]|td|th|section|article|a|span)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter(Boolean);

    const eventHeaderRe =
      /^(Men|Women)\s+((?:Dec|Hept|Pent)\s+)?(60mH|60m Hurdles|60m|100mH|100m Hurdles|110mH|110m Hurdles|100m|200m|300m|400mH|400m Hurdles|400m|500m|600m|800m|1000m|1500m|Mile|3000m Steeple(?:chase)?|3000m|5000m|10000m|4x100mR?|4x200mR?|4x400mR?|4x800mR?|4x1600mR?|Distance Medley Relay|DMR|High Jump|Pole Vault|Long Jump|Triple Jump|Shot Put|Discus(?: Throw)?|Hammer(?: Throw)?|Javelin(?: Throw)?|Weight Throw|Decathlon|Heptathlon|Pentathlon)(?:\s*-\s*(Finals|Prelims|Trials))?$/i;

    const markLineRe =
      /^(\d{1,2}:\d{2}\.\d{1,2}|\d{1,3}\.\d{2}m|\d{1,2}['\-]\d{1,2}(?:\.\d+)?["']?|\d{4,5})$/;

    let currentEvent = '';
    let currentGender = '';
    let currentRound = 'Finals';

    for (let i = 0; i < textLines.length; i++) {
      const line = textLines[i];
      const evMatch = line.match(eventHeaderRe);
      if (evMatch) {
        currentGender = evMatch[1];
        const multiPrefix = evMatch[2] ? evMatch[2].trim() + ' ' : '';
        currentEvent = `${evMatch[1]} ${multiPrefix}${evMatch[3].replace(/R$/i, ' Relay')}`.trim();
        currentRound = evMatch[4] || 'Finals';
        continue;
      }

      if (!currentEvent) continue;

      // On /teams/1613518 page, entries list Athlete Name, Place/Mark/Wind/Year nearby
      // On event/report pages, "Gettysburg" appears right after the athlete name
      const isTeamToken = /^gettysburg(?:\s+college)?$/i.test(line);
      if (isTeamToken || (out.teamId && markLineRe.test(line))) {
        const windowSlice = textLines.slice(Math.max(0, i - 4), Math.min(textLines.length, i + 6));
        const markStr = windowSlice.find((w) => markLineRe.test(w));
        if (!markStr) continue;

        const placeStr = windowSlice.find((w) => /^\d{1,3}$/.test(w) && w !== markStr) || '';
        const windMatch = windowSlice.join(' ').match(/([+-]?\d\.\d)\s*m\/s/i);
        const yrMatch = windowSlice.join(' ').match(/\bYr:\s*(FR|SO|JR|SR)\b/i);

        // Find athlete name (non-numeric, non-status, not "Gettysburg", not event name)
        const athleteCandidate =
          windowSlice.find(
            (w) =>
              w !== markStr &&
              w !== placeStr &&
              !/^gettysburg/i.test(w) &&
              !/^(?:official|finals|prelims|dns|dnf|dq|nh|foul|--)$/i.test(w) &&
              !/pts|m\/s|Yr:|H\d|New '/i.test(w) &&
              !/^\d/.test(w) &&
              /[a-zA-Z]{2,}\s+[a-zA-Z]{2,}/.test(w)
          ) || (/4x|dmr|medley/i.test(currentEvent) ? 'Gettysburg Relay' : '');

        if (!athleteCandidate) continue;

        const dedupKey = `${athleteCandidate}|${currentEvent}|${markStr}|${currentRound}`;
        if (!out.seen.has(dedupKey)) {
          out.seen.add(dedupKey);
          out.results.push({
            event_name: currentEvent,
            gender: currentGender,
            round: currentRound,
            athlete_name: athleteCandidate,
            year: yrMatch ? yrMatch[1].toUpperCase() : '',
            mark: markStr,
            wind: windMatch ? windMatch[1] : '',
            place: placeStr
          });
        }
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

    // 1. Fetch meet overview HTML to discover teamId (if not in URL) and meet metadata
    const meetPageUrl = `${portalOrigin}/meets/${meetId}`;
    try {
      const meetRes = await fetch(meetPageUrl, { headers });
      if (meetRes.ok) {
        const meetHtml = await meetRes.text();
        parseRenderedAthleticLiveHtml(meetHtml, out);
        const ngState = extractNgState(meetHtml);
        if (ngState) harvestFromState(ngState, {}, out);

        // Discover teamId from href="/meets/67372/teams/1613518" or text if not passed
        if (!out.teamId) {
          const teamLinkMatch = meetHtml.match(
            new RegExp(`/meets/${meetId}/teams/(\\d+)[^>]*>[^<]*gettysburg`, 'i')
          );
          if (teamLinkMatch) out.teamId = teamLinkMatch[1];
        }
      }
    } catch (_) {}

    // 2. Fetch the dedicated team results SSR page (/meets/67372/teams/1613518)
    if (out.teamId) {
      const teamPageUrl = `${portalOrigin}/meets/${meetId}/teams/${out.teamId}`;
      try {
        const teamRes = await fetch(teamPageUrl, { headers });
        if (teamRes.ok) {
          const teamHtml = await teamRes.text();
          parseRenderedAthleticLiveHtml(teamHtml, out);
          const ngState = extractNgState(teamHtml);
          if (ngState) {
            harvestFromState(ngState, { isDirectTeamPayload: true }, out);
          }
        }
      } catch (_) {}
    }

    // 3. Also check /reports/winners and /reports/records SSR pages if results are still sparse
    if (out.results.length === 0) {
      for (const reportPath of ['reports/winners', 'reports/records']) {
        try {
          const repRes = await fetch(`${portalOrigin}/meets/${meetId}/${reportPath}`, { headers });
          if (repRes.ok) {
            const repHtml = await repRes.text();
            parseRenderedAthleticLiveHtml(repHtml, out);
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
