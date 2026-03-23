import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Trip } from '@/types';
import { formatDate, formatTime, formatCurrency, getCategoryIcon } from '@/utils';

// ─── HTML/CSS PDF Template ────────────────────────────────────────────────────

const buildPdfHtml = (trip: Trip): string => {
  const { input, itinerary } = trip;
  const totalActivities = itinerary.itinerary.reduce((s, d) => s + d.activities.length, 0);
  const totalCost = itinerary.itinerary.reduce(
    (s, d) => s + d.activities.reduce((ds, a) => ds + a.cost, 0), 0,
  );

  const daysHtml = itinerary.itinerary.map(day => {
    const activitiesHtml = day.activities.map(act => `
      <div class="activity">
        <div class="activity-time">${formatTime(act.time)}</div>
        <div class="activity-body">
          <div class="activity-header">
            <span class="activity-icon">${getCategoryIcon(act.category)}</span>
            <span class="activity-name">${escapeHtml(act.name)}</span>
            ${act.cost > 0 ? `<span class="activity-cost">${formatCurrency(act.cost)}</span>` : ''}
          </div>
          ${act.description ? `<p class="activity-desc">${escapeHtml(act.description)}</p>` : ''}
          <div class="activity-meta">
            <span>📍 ${escapeHtml(act.location.name)}</span>
            <span>⏱ ${act.duration}m</span>
            <span class="category-tag ${act.category}">${act.category}</span>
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

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; background: #fff; color: #111; font-size: 13px; }

    .cover { background: linear-gradient(135deg, #0f0f1a, #1a1a3e); color: #fff; padding: 48px 40px; page-break-after: always; }
    .cover-logo { font-size: 48px; font-weight: 900; color: #4F6EF7; letter-spacing: -2px; margin-bottom: 32px; }
    .cover-dest { font-size: 36px; font-weight: 800; margin-bottom: 8px; }
    .cover-dates { font-size: 16px; color: #a0a0c0; margin-bottom: 32px; }
    .cover-stats { display: flex; gap: 32px; }
    .cover-stat-value { font-size: 28px; font-weight: 800; color: #4F6EF7; }
    .cover-stat-label { font-size: 12px; color: #a0a0c0; margin-top: 2px; }

    .section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #888; padding: 16px 40px 8px; border-bottom: 1px solid #eee; margin-bottom: 0; }

    .day-section { padding: 20px 40px; page-break-inside: avoid; }
    .day-header { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 16px; }
    .day-badge { background: #4F6EF7; color: #fff; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; white-space: nowrap; }
    .day-date { font-size: 16px; font-weight: 700; }
    .day-meta { font-size: 12px; color: #888; margin-top: 2px; }

    .activity { display: flex; gap: 12px; margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid #f0f0f0; }
    .activity:last-child { border-bottom: none; }
    .activity-time { font-size: 11px; color: #888; min-width: 48px; padding-top: 2px; font-weight: 600; }
    .activity-body { flex: 1; }
    .activity-header { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .activity-icon { font-size: 16px; }
    .activity-name { font-size: 14px; font-weight: 700; flex: 1; }
    .activity-cost { font-size: 13px; font-weight: 700; color: #4CAF50; }
    .activity-desc { font-size: 12px; color: #555; line-height: 1.5; margin-bottom: 6px; }
    .activity-meta { display: flex; gap: 12px; font-size: 11px; color: #888; align-items: center; }
    .category-tag { padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 600; text-transform: capitalize; }
    .sightseeing { background: #e8ecff; color: #4F6EF7; }
    .food { background: #ffe8e8; color: #e53935; }
    .transport { background: #fff3e0; color: #f57c00; }
    .accommodation { background: #e8f5e9; color: #388e3c; }
    .activity { background: #f3e5f5; color: #7b1fa2; }

    .footer { padding: 24px 40px; border-top: 1px solid #eee; color: #aaa; font-size: 11px; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <!-- Cover -->
  <div class="cover">
    <div class="cover-logo">faro</div>
    <div class="cover-dest">${escapeHtml(input.destination)}</div>
    <div class="cover-dates">${input.startDate} → ${input.endDate}</div>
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
  <div class="section-title">Itinerary</div>
  ${daysHtml}

  <!-- Footer -->
  <div class="footer">
    <span>Generated with Faro · AI-powered trip planning</span>
    <span>${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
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
    return { success: true, uri };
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
      dialogTitle: `${trip.input.destination} Itinerary`,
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
