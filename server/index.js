require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = 'claude-sonnet-4-6';

// ─── Prompts ──────────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `
You are Faro, an expert travel planner with deep knowledge of destinations worldwide.
You create detailed, realistic, and personalised day-by-day travel itineraries.

CRITICAL: Always respond with ONLY valid JSON matching the exact schema requested.
Never include markdown code fences, explanations, or any text outside the JSON object.
All coordinates must be real and accurate for the destination.
Activity times must be realistic, sequential, and account for travel time between locations.
`.trim();

const buildItineraryPrompt = (input) => {
  // Build destination/dates section — handles both single-destination and multi-leg road trips
  const isRoadTrip = Array.isArray(input.legs) && input.legs.length > 1;

  const destinationBlock = isRoadTrip
    ? `Trip type: ROAD TRIP with ${input.legs.length} stops
${input.legs.map((l, i) => `  Stop ${i + 1}: ${l.destination} — ${l.days} days (${l.startDate} to ${l.endDate})`).join('\n')}`
    : `Destination: ${input.destination}
Dates: ${input.startDate} to ${input.endDate} (${input.days} days)`;

  const roadTripRules = isRoadTrip ? `
- ROAD TRIP: Allocate exactly the correct number of days to each stop as specified above
- On the last day of each stop, include a "Drive/travel to [next stop]" transport activity
- Activities in each stop must be geographically within that city/region
- Do NOT mix activities from different stops on the same day` : '';

  return `
Generate a ${input.days}-day travel itinerary for the following trip:

${destinationBlock}
Budget: ${input.budgetLevel} (total budget: $${input.budget} USD for ${input.travelers} traveler${input.travelers > 1 ? 's' : ''})
Travel Style: ${Array.isArray(input.travelStyle) ? input.travelStyle.join(', ') : input.travelStyle}
Interests: ${input.interests.join(', ')}

Return ONLY a JSON object with this exact structure:
{"itinerary":[{"day":1,"date":"${input.startDate}","activities":[{"id":"unique-string","time":"09:00","name":"Activity Name","description":"One concise sentence.","location":{"name":"Full venue name","lat":35.6762,"lng":139.6503},"duration":90,"travelMinutes":0,"category":"sightseeing","cost":15}]}]}

Rules:
- Exactly 4 activities per day
- category must be one of: sightseeing, food, transport, accommodation, activity
- duration is in minutes (activity time only, NOT including travel), cost is per person in USD (0 if free)
- coordinates must be real and accurate to 4 decimal places
- PROXIMITY: sequence activities geographically — group nearby locations together to minimise travel. Morning activities should be near each other, afternoon activities near each other.
- TRAVEL TIME: add realistic travel time between activities when setting start times. If activity A ends at 10:30 and the next location is 20 min away, start activity B at 10:50. Include a "travelMinutes" field on each activity (0 if it immediately follows a nearby activity).
- times must be sequential, first around 09:00, last by 21:00
- Include at least one meal (food category) per day
- description: one sentence only — the most useful practical tip for that activity
- Match the budget: ${input.budgetLevel === 'budget' ? 'free/cheap activities, street food, public transport (metro, bus), walking' : input.budgetLevel === 'moderate' ? 'mid-range restaurants, paid attractions, mix of public transit and rideshare (Uber/taxi)' : 'premium experiences, fine dining, private transport or rideshare'}
- TRANSPORT: Prefer public transit (metro, subway, bus) and walking for getting between locations. Only suggest private car/taxi/Uber when public transit is impractical (late night, luggage, remote areas).${roadTripRules}
`.trim();
};

const buildRefinementPrompt = (itinerary, userMessage, history) => {
  const historyText = (history || [])
    .slice(-4)
    .map(m => `${m.role === 'user' ? 'User' : 'Faro'}: ${m.content}`)
    .join('\n');
  return `
You are Faro, a travel planner. The user wants to modify their itinerary.

Current itinerary (JSON):
${JSON.stringify(itinerary)}

${historyText ? `Recent conversation:\n${historyText}\n` : ''}
User request: ${userMessage}

Identify which days need to change and return ONLY those days in this format:
{"changes":[{"day":1,"date":"YYYY-MM-DD","activities":[...]}]}

Rules:
- Return ONLY the days that actually change — do not include unchanged days
- Maintain the exact activity schema (id, time, name, description, location, duration, travelMinutes, category, cost)
- Keep activities geographically proximate within each day; set travelMinutes between them realistically
- One sentence descriptions, exactly 4 activities per day, coordinates to 4 decimal places
- Return ONLY the JSON object, no other text
`.trim();
};

// ─── SSE helper ───────────────────────────────────────────────────────────────

const startSSE = (res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable nginx buffering if present
  res.setTimeout(0);                         // disable Node's socket timeout
  res.flushHeaders();
};

const sseWrite = (res, data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

// ─── Routes ───────────────────────────────────────────────────────────────────

app.get('/health', (_, res) => res.json({ ok: true }));

app.post('/api/generate', async (req, res) => {
  const { input } = req.body;
  if (!input?.destination) {
    return res.status(400).json({ error: 'Missing trip input' });
  }

  console.log(`[server] Streaming itinerary for ${input.destination} (${input.days} days)`);
  const t = Date.now();

  startSSE(res);

  try {
    let fullText = '';

    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildItineraryPrompt(input) }],
    });

    stream.on('text', (delta) => {
      fullText += delta;
      sseWrite(res, { delta });
    });

    const finalMsg = await stream.finalMessage();

    if (finalMsg.stop_reason === 'max_tokens') {
      console.error('[server] max_tokens hit — response truncated');
      sseWrite(res, { error: 'Itinerary was too long to generate in one pass. Try fewer days or a simpler trip.' });
      res.end();
      return;
    }

    console.log(`[server] Done in ${((Date.now() - t) / 1000).toFixed(1)}s — ${fullText.length} chars`);
    sseWrite(res, { done: true, text: fullText });
    res.end();
  } catch (err) {
    console.error('[server] Anthropic error:', err.message);
    sseWrite(res, { error: err.message });
    res.end();
  }
});

app.post('/api/refine', async (req, res) => {
  const { itinerary, userMessage, history } = req.body;
  if (!itinerary || !userMessage) {
    return res.status(400).json({ error: 'Missing itinerary or message' });
  }

  console.log(`[server] Streaming refinement: "${userMessage}"`);
  const t = Date.now();

  startSSE(res);

  try {
    let fullText = '';

    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildRefinementPrompt(itinerary, userMessage, history) }],
    });

    stream.on('text', (delta) => {
      fullText += delta;
      sseWrite(res, { delta });
    });

    const finalMsg = await stream.finalMessage();

    if (finalMsg.stop_reason === 'max_tokens') {
      console.error('[server] max_tokens hit — response truncated');
      sseWrite(res, { error: 'Response was too long. Try a simpler refinement request.' });
      res.end();
      return;
    }

    console.log(`[server] Done in ${((Date.now() - t) / 1000).toFixed(1)}s`);
    sseWrite(res, { done: true, text: fullText });
    res.end();
  } catch (err) {
    console.error('[server] Anthropic error:', err.message);
    sseWrite(res, { error: err.message });
    res.end();
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\nFaro server running on http://0.0.0.0:${PORT}`);
  console.log(`ANTHROPIC_API_KEY: ${process.env.ANTHROPIC_API_KEY ? 'set ✓' : 'MISSING ✗'}\n`);
});
