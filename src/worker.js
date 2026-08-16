// Worker entry point for the unified "Workers with static assets" model.
// Handles the /api/analyze-photo route itself, and hands everything else
// off to the static build output (the ASSETS binding, i.e. the ./dist folder).

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/analyze-photo" && request.method === "POST") {
      return handleAnalyzePhoto(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};

async function handleAnalyzePhoto(request, env) {
  const apiKey = env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return json({ error: "Mangler ANTHROPIC_API_KEY (sett den som Secret i Settings -> Variables and Secrets)" }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Ugyldig forespørsel (forventet JSON)" }, 400);
  }

  const imageBase64 = body && body.imageBase64;
  if (!imageBase64) {
    return json({ error: "Mangler imageBase64 i forespørselen" }, 400);
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
              {
                type: "text",
                text:
                  "Du analyserer et bilde av et rom for en hjemforsikrings-innboliste (norsk kontekst). " +
                  "Identifiser synlige LØSØRE-gjenstander av verdi: møbler (sofa, stoler, bord, skap), TV og annen elektronikk, " +
                  "lamper, sykler, kjøkkenmaskiner (kaffetrakter, kjøkkenmaskin, mikrobølgeovn osv), tepper, kunst, " +
                  "bøker/samlinger, og annet av verdi. " +
                  "IKKE ta med bygningsdeler (vegger, gulv, vinduer, dører, fastmontert innredning). " +
                  "For hver gjenstand: forsøk å identifisere MERKE og MODELL ut fra det som er synlig - sett til null hvis usikker. " +
                  "Anslå BÅDE dagens realistiske bruktverdi (norsk bruktmarked, f.eks. Finn.no) OG omtrentlig nypris " +
                  "(veiledende pris for tilsvarende nytt produkt i norsk butikk i dag), begge i norske kroner (NOK). " +
                  "Slå sammen identiske gjenstander til én linje med antall. " +
                  "Svar KUN med gyldig JSON, ingen annen tekst, ingen markdown-fences, i nøyaktig dette formatet: " +
                  '{"items":[{"name":"streng","brand":"streng eller null","model":"streng eller null","category":"streng","quantity":tall,"estimated_used_value_nok":tall,"estimated_new_price_nok":tall,"condition":"god/middels/dårlig"}]}',
              },
            ],
          },
        ],
      }),
    });

    const bodyText = await response.text();

    if (!response.ok) {
      return json({ error: `Anthropic API feilet (${response.status}): ${bodyText}` }, response.status);
    }

    const data = JSON.parse(bodyText);
    const textBlock = (data.content || []).find((b) => b.type === "text");
    let raw = textBlock ? textBlock.text : "{}";
    raw = raw.replace(/```json|```/gi, "").trim();
    const firstBrace = raw.indexOf("{");
    const lastBrace = raw.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      raw = raw.slice(firstBrace, lastBrace + 1);
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return json({ error: "Uventet svarformat fra analysen", raw }, 502);
    }

    const items = Array.isArray(parsed.items) ? parsed.items : [];
    return json({ items });
  } catch (err) {
    return json({ error: err.message || String(err) }, 500);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
