import Anthropic from '@anthropic-ai/sdk';
import { Trip } from '@/types';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? '' });

export async function generateNarrationScript(
  trip: Trip,
  travelerNames: string[],
): Promise<string> {
  const { input, itinerary } = trip;

  const namesStr =
    travelerNames.length > 0
      ? travelerNames.join(', ')
      : `your group of ${input.travelers}`;

  const highlights = itinerary.itinerary
    .map(day => {
      const acts = day.activities
        .filter(a => a.category !== 'transport')
        .slice(0, 3)
        .map(a => a.name)
        .join(', ');
      return `Day ${day.day} (${day.date}): ${acts}`;
    })
    .join('\n');

  const prompt = `You are writing a short, exciting voiceover script for a travel video reel about to be shared on social media.

Trip details:
- Destination: ${input.destination}
- Duration: ${input.days} days
- Travelers: ${namesStr}
- Dates: ${input.startDate} to ${input.endDate}
- Travel style: ${input.travelStyle.join(', ')}
- Budget: ${input.budgetLevel}

Itinerary highlights:
${highlights}

Write a voiceover script that is:
- 80-100 words maximum (must fit a ~30 second video)
- Exciting, warm, and personal — mentions the travelers by name naturally
- Informative but paints vivid pictures, not a boring list
- Ends with something memorable/shareable
- Written to be SPOKEN aloud — natural rhythm, short sentences
- Does NOT include stage directions, timestamps, or speaker labels

Output ONLY the script text, nothing else.`;

  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 400,
    messages: [{ role: 'user', content: prompt }],
  });

  return msg.content[0].type === 'text' ? msg.content[0].text.trim() : '';
}
