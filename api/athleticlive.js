export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { url } = req.query;
  if (!url) {
    return res.status(400).json({ error: 'Missing AthleticLIVE meet URL parameter.' });
  }

  let portalOrigin = 'https://lexicontiming.com';
  try {
    const parsedUrl = new URL(url);
    portalOrigin = parsedUrl.origin;
  } catch (_) {}

  const meetMatch = String(url).match(/\/meets\/(\d+)/i);
  if (!meetMatch) {
    return res.status(400).json({
      error: 'Could not extract numeric meet ID from URL (expected /meets/12345).'
    });
  }
  const meetId = meetMatch[1];

  const teamUrlMatch = String(url).match(/\/meets\/\d+\/teams\/(\d+)/i);
  const directTeamId = teamUrlMatch ? teamUrlMatch[1] : null;

  const headers = {
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'User-Agent':
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
  };

  async function safeFetchInfo(targetUrl, timeoutMs = 5500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(targetUrl, {
        headers,
        redirect: 'follow',
        signal: controller.signal
      });
      const text = await response.text();
      return { ok: response.ok, status: response.status, text };
    } catch (err) {
      return { ok: false, status: 0, text: '', err: err.message };
    } finally {
      clearTimeout(timer);
    }
  }

  function extractNgState(html) {
    const match = html.match(/<script[^>]*id=["']ng-state["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!match) return null;
    try {
      const decoded = match[1]
        .replace(/&q;/g, '"')
        .replace(/&a;/g, '&')
        .replace(/&l;/g, '<')
        .replace(/&g;/g, '>')
        .replace(/&s;/g, "'");
      const rawObj = JSON.parse(decoded);

      // Angular TransferState often stores cached API payloads as JSON-encoded strings
      const deepExpandStrings = (val, depth = 0) => {
        if (depth > 5 || val === null || val === undefined) return val;
        if (typeof val === 'string') {
          const trimmed = val.trim();
          if (
            (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
            (trimmed.startsWith('[') && trimmed.endsWith(']'))
          ) {
            try {
              return deepExpandStrings(JSON.parse(trimmed), depth + 1);
            } catch (_) {
              return val;
            }
          }
          return val;
        }
        if (Array.isArray(val)) {
          return val.map((item) => deepExpandStrings(item, depth + 1));
        }
        if (typeof val === 'object') {
          const expanded = {};
          for (const [k, v] of Object.entries(val)) {
            expanded[k] = deepExpandStrings(v, depth + 1);
          }
          return expanded;
        }
        return val;
      };

      return deepExpandStrings(rawObj);
    } catch (_) {
      return null;
    }
  }

  function harvestFromState(node, context, out) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((item) => harvestFromState(item, context, out));
      return;
    }

    if (typeof node.name === 'string' && node.start_date && !out.meetName) {
      out.meetName = node.name;
      out.meetDate = String(node.start_date).slice(0, 10);
      if (/\bindoor\b/i.test(node.name) || node.is_indoor === true) out.isIndoor = true;
    }

    const nextCtx = {
      eventName:
        node.event_name ||
        (node.event && node.event.name) ||
        (node.distance && node.gender ? `${node.gender} ${node.distance}` : context.eventName),
      gender: node.gender || (node.event && node.event.gender) || context.gender,
      round: node.round || (node.event && node.event.round) || context.round
    };

    const teamStr = String(
      node.team_name ||
        (node.team && node.team.name) ||
        node.school ||
        node.affiliation ||
        ''
    );

    const markRaw =
      node.mark || node.result || node.time || node.distance_display || node.formatted_mark;
    const athleteRaw =
      node.athlete_name ||
      node.full_name ||
      (node.athlete && (node.athlete.full_name || node.athlete.name)) ||
      (node.first_name && node.last_name ? `${node.first_name} ${node.last_name}` : '');

    if (
      markRaw &&
      nextCtx.eventName &&
      (/gettysburg/i.test(teamStr) || context.isDirectTeamPayload)
    ) {
      const dedupKey = `${athleteRaw}|${nextCtx.eventName}|${markRaw}|${nextCtx.round || ''}`;
      if (!out.seen.has(dedupKey)) {
        out.seen.add(dedupKey);
        out.results.push({
          event_name: nextCtx.eventName,
          gender: nextCtx.gender || '',
          round: nextCtx.round || 'Finals',
          athlete_name: athleteRaw || 'Gettysburg Relay',
          year: node.year || node.grade || '',
          mark: String(markRaw),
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

  function parseRenderedAthleticLiveHtml(html, out) {
    if (!html) return;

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

    const dateMatch = html.match(
      /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:\s*[–-]\s*\d{1,2})?,?\s+20\d{2}\b/i
    );
    if (dateMatch && out.meetDate === '2026') {
      out.meetDate = dateMatch[0].trim();
    }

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

      const isTeamToken = /^gettysburg(?:\s+college)?$/i.test(line);
      if (isTeamToken || (out.teamId && markLineRe.test(line))) {
        const windowSlice = textLines.slice(Math.max(0, i - 4), Math.min(textLines.length, i + 6));
        const markStr = windowSlice.find((w) => markLineRe.test(w));
        if (!markStr) continue;

        const placeStr = windowSlice.find((w) => /^\d{1,3}$/.test(w) && w !== markStr) || '';
        const windMatch = windowSlice.join(' ').match(/([+-]?\d\.\d)\s*m\/s/i);
        const yrMatch = windowSlice.join(' ').match(/\bYr:\s*(FR|SO|JR|SR)\b/i);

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
    const diagnostics = {};
    const out = {
      meetName: '',
      meetDate: '2026',
      isIndoor: false,
      teamId: directTeamId,
      teamName: 'Gettysburg',
      results: [],
      seen: new Set()
    };
    // 1. Fetch meet overview HTML from canonical live.athletic.net (SSR) + custom portalOrigin
    const canonicalOrigin = 'https://live.athletic.net';
    const meetRes = await safeFetchInfo(`${canonicalOrigin}/meets/${meetId}`);
    const portalRes =
      portalOrigin !== canonicalOrigin
        ? await safeFetchInfo(`${portalOrigin}/meets/${meetId}`)
        : meetRes;
    const meetHtml = meetRes.ok && meetRes.text.includes('ng-state') ? meetRes.text : portalRes.text || meetRes.text;
    diagnostics.meetStatus = meetRes.status;
    diagnostics.meetLen = meetHtml.length;
    diagnostics.meetTitle = (meetHtml.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || '';

    if (meetHtml) {
      parseRenderedAthleticLiveHtml(meetHtml, out);
      const ngState = extractNgState(meetHtml);
      diagnostics.meetHasNgState = Boolean(ngState);
      if (ngState) harvestFromState(ngState, {}, out);

      if (!out.teamId) {
        const teamLinkMatch = meetHtml.match(
          new RegExp(`/meets/${meetId}/teams/(\\d+)[^>]*>[^<]*gettysburg`, 'i')
        );
        if (teamLinkMatch) out.teamId = teamLinkMatch[1];
      }
    }

    // 2. Fetch the dedicated team results SSR page (/meets/67372/teams/1613518) from live.athletic.net
    if (out.teamId) {
      const teamRes = await safeFetchInfo(`${canonicalOrigin}/meets/${meetId}/teams/${out.teamId}`);
      const teamHtml = teamRes.ok ? teamRes.text : '';
      diagnostics.teamStatus = teamRes.status;
      diagnostics.teamLen = teamHtml.length;
      diagnostics.teamHasNgState = /id=["']ng-state["']/i.test(teamHtml);
      diagnostics.sampleText = teamHtml
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 280);

      if (teamHtml) {
        parseRenderedAthleticLiveHtml(teamHtml, out);
        const ngState = extractNgState(teamHtml);
        if (ngState) {
          harvestFromState(ngState, { isDirectTeamPayload: true }, out);
        }
      }
    }

    // 3. If still an empty SPA shell, inspect main JS bundle for exact /api/v1/ routes & livestatic paths
    if (out.results.length === 0 && meetHtml) {
      const scriptSrcs = [...meetHtml.matchAll(/<script[^>]+src=["']([^"']+\.js)["']/gi)].map(
        (m) => (m[1].startsWith('http') ? m[1] : `${portalOrigin}/${m[1].replace(/^\//, '')}`)
      );
      const mainSrc = scriptSrcs.find((s) => /main/i.test(s)) || scriptSrcs[0];
      if (mainSrc) {
        const jsRes = await safeFetchInfo(mainSrc, 6500);
        if (jsRes.ok && jsRes.text) {
          const v1Routes = [
            ...new Set(
              (jsRes.text.match(/api\/v1\/[a-zA-Z0-9_\/-]+/g) || [])
            )
          ];
          const liveStaticPaths = [
            ...new Set(
              (jsRes.text.match(/livestatic\.athletic\.net\/[a-zA-Z0-9_\/.${}-]+/g) || [])
            )
          ];
          diagnostics.v1Routes = v1Routes.slice(0, 25);
          diagnostics.liveStaticPaths = liveStaticPaths.slice(0, 20);
        }
      }
    }

    // 4. Fallback to /reports/winners and /reports/records on canonicalOrigin if results are still empty
    if (out.results.length === 0) {
      for (const reportPath of ['reports/winners', 'reports/records']) {
        const repRes = await safeFetchInfo(`${canonicalOrigin}/meets/${meetId}/${reportPath}`);
        if (repRes.ok && repRes.text) parseRenderedAthleticLiveHtml(repRes.text, out);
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
      diagnostics,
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
