import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { Trip } from '@/types';
import { formatDate, formatTime, formatCurrency } from '@/utils';

// ─── HTML/CSS PDF Template ────────────────────────────────────────────────────

const buildPdfHtml = (trip: Trip): string => {
  const { input, itinerary } = trip;
  const totalActivities = itinerary.itinerary.reduce((s, d) => s + d.activities.length, 0);
  const totalCost = itinerary.itinerary.reduce(
    (s, d) => s + d.activities.reduce((ds, a) => ds + a.cost, 0), 0,
  );

  const daysHtml = itinerary.itinerary.map(day => {
    const activitiesHtml = day.activities.map(act => `
      <div class="act-row">
        <div class="act-time">${formatTime(act.time)}</div>
        <div class="act-body">
          <div class="act-header">
            <span class="act-name">${escapeHtml(act.name)}</span>
            ${act.cost > 0 ? `<span class="act-cost">${formatCurrency(act.cost)}</span>` : ''}
          </div>
          ${act.description ? `<p class="act-desc">${escapeHtml(act.description)}</p>` : ''}
          <div class="act-meta">
            <span>${escapeHtml(act.location.name)}</span>
            <span>${act.duration} min</span>
            <span class="cat-tag cat-${act.category}">${act.category}</span>
          </div>
        </div>
      </div>
    `).join('');

    const dayCost = day.activities.reduce((s, a) => s + a.cost, 0);

    return `
      <div class="day-section">
        <div class="day-header">
          <div class="day-badge">Day ${day.day}</div>
          <div class="day-info">
            <div class="day-date">${formatDate(day.date)}</div>
            <div class="day-meta">${day.activities.length} activities${dayCost > 0 ? ` · est. ${formatCurrency(dayCost)}` : ''}</div>
          </div>
        </div>
        <div class="activities">${activitiesHtml}</div>
      </div>
    `;
  }).join('');

  const docTitle = `${input.destination} · ${input.days}-Day Itinerary`;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; background: #fff; color: #1a1a1a; font-size: 13px; }

    .cover { background: linear-gradient(135deg, #0f0f1a, #1a1a3e); color: #fff; padding: 56px 48px; page-break-after: always; min-height: 100vh; display: flex; flex-direction: column; justify-content: flex-end; }
    .cover-logo { font-size: 14px; font-weight: 700; color: #4F6EF7; letter-spacing: 4px; text-transform: uppercase; margin-bottom: 48px; }
    .cover-dest { font-size: 42px; font-weight: 900; line-height: 1.1; margin-bottom: 12px; }
    .cover-dates { font-size: 16px; color: #a0a0c0; margin-bottom: 40px; }
    .cover-divider { width: 48px; height: 3px; background: #4F6EF7; margin-bottom: 32px; border-radius: 2px; }
    .cover-stats { display: flex; gap: 40px; }
    .cover-stat-value { font-size: 32px; font-weight: 800; color: #fff; }
    .cover-stat-label { font-size: 11px; color: #6060a0; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; }

    .section-header { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; color: #4F6EF7; padding: 24px 48px 12px; border-bottom: 2px solid #4F6EF7; }

    .day-section { padding: 24px 48px; border-bottom: 1px solid #eee; page-break-inside: avoid; break-inside: avoid; }
    .day-section:last-child { border-bottom: none; }
    .day-header { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
    .day-badge { background: #4F6EF7; color: #fff; padding: 5px 14px; border-radius: 20px; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; white-space: nowrap; }
    .day-date { font-size: 17px; font-weight: 800; color: #1a1a1a; }
    .day-meta { font-size: 12px; color: #666; margin-top: 2px; }

    .act-row { display: flex; gap: 14px; margin-bottom: 14px; padding-bottom: 14px; border-bottom: 1px solid #f0f0f0; page-break-inside: avoid; break-inside: avoid; }
    .act-row:last-child { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
    .act-time { font-size: 11px; color: #666; min-width: 52px; padding-top: 2px; font-weight: 700; }
    .act-body { flex: 1; }
    .act-header { display: flex; align-items: baseline; gap: 10px; margin-bottom: 5px; }
    .act-name { font-size: 14px; font-weight: 700; color: #1a1a1a; flex: 1; }
    .act-cost { font-size: 12px; font-weight: 700; color: #388e3c; white-space: nowrap; }
    .act-desc { font-size: 12px; color: #444; line-height: 1.6; margin-bottom: 7px; }
    .act-meta { display: flex; gap: 10px; font-size: 11px; color: #666; align-items: center; flex-wrap: wrap; }
    .cat-tag { padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 700; text-transform: capitalize; }
    .cat-sightseeing { background: #e8ecff; color: #3a55d4; }
    .cat-food { background: #ffe8e8; color: #c62828; }
    .cat-transport { background: #fff3e0; color: #e65100; }
    .cat-accommodation { background: #e8f5e9; color: #2e7d32; }
    .cat-activity { background: #f3e5f5; color: #6a1b9a; }

    .footer { padding: 20px 48px; border-top: 1px solid #eee; color: #999; font-size: 10px; display: flex; justify-content: space-between; align-items: center; }
    .footer-brand { font-weight: 800; color: #4F6EF7; letter-spacing: 2px; text-transform: uppercase; }
  </style>
</head>
<body>
  <!-- Cover -->
  <div class="cover">
    <div class="cover-logo">Faro</div>
    <div class="cover-dest">${escapeHtml(input.destination)}</div>
    <div class="cover-dates">${input.startDate} — ${input.endDate}</div>
    <div class="cover-divider"></div>
    <div class="cover-stats">
      <div>
        <div class="cover-stat-value">${input.days}</div>
        <div class="cover-stat-label">Days</div>
      </div>
      <div>
        <div class="cover-stat-value">${totalActivities}</div>
        <div class="cover-stat-label">Activities</div>
      </div>
      <div>
        <div class="cover-stat-value">${input.travelers}</div>
        <div class="cover-stat-label">Traveler${input.travelers > 1 ? 's' : ''}</div>
      </div>
      ${totalCost > 0 ? `<div>
        <div class="cover-stat-value">${formatCurrency(totalCost)}</div>
        <div class="cover-stat-label">Est. Cost</div>
      </div>` : ''}
    </div>
  </div>

  <!-- Itinerary -->
  <div class="section-header">Itinerary</div>
  ${daysHtml}

  <!-- Footer -->
  <div class="footer">
    <span class="footer-brand">Faro</span>
    <span>AI-powered travel planning · ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
  </div>
</body>
</html>`;
};

const escapeHtml = (str: string): string =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ─── Export functions ─────────────────────────────────────────────────────────

export interface ExportResult {
  success: boolean;
  uri?: string;
  error?: string;
}

export const exportToPdf = async (trip: Trip): Promise<ExportResult> => {
  try {
    const html = buildPdfHtml(trip);
    const { uri } = await Print.printToFileAsync({ html, base64: false });

    // Rename to a meaningful trip-specific filename
    const safeDest = trip.input.destination.replace(/[^a-z0-9]/gi, '_').replace(/__+/g, '_');
    const filename = `Faro_${safeDest}_${trip.input.days}Day_Itinerary.pdf`;
    const namedUri = `${FileSystem.cacheDirectory}${filename}`;
    await FileSystem.moveAsync({ from: uri, to: namedUri });

    return { success: true, uri: namedUri };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'PDF generation failed' };
  }
};

export const sharePdf = async (trip: Trip): Promise<ExportResult> => {
  const result = await exportToPdf(trip);
  if (!result.success || !result.uri) return result;

  try {
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) return { success: false, error: 'Sharing is not available on this device' };

    await Sharing.shareAsync(result.uri, {
      mimeType: 'application/pdf',
      dialogTitle: `${trip.input.destination} · ${trip.input.days}-Day Itinerary`,
      UTI: 'com.adobe.pdf',
    });
    return { success: true, uri: result.uri };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Sharing failed' };
  }
};

export const generateShareText = (trip: Trip): string => {
  const lines = [
    `✈️ My ${trip.input.destination} trip — ${trip.input.days} days`,
    `📅 ${trip.input.startDate} → ${trip.input.endDate}`,
    '',
    ...trip.itinerary.itinerary.map(d =>
      `Day ${d.day}: ${d.activities.slice(0, 3).map(a => a.name).join(', ')}${d.activities.length > 3 ? '…' : ''}`,
    ),
    '',
    'Planned with Faro 🗺️',
  ];
  return lines.join('\n');
};
