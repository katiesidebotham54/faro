# PRD: Faro — AI-Powered Trip Planning App

**Author:** Katie Sidebotham
**Date:** 2026-03-18
**Status:** Draft
**Taskmaster Optimized:** Yes

---

## Executive Summary

Faro is an AI-powered travel planning mobile app (React Native / Expo) that helps casual travelers generate personalized, day-by-day trip itineraries using Claude AI. Users describe their trip through a structured form and a conversational chat interface, then visually customize the result via drag-and-drop cards, an interactive map, and a calendar view. Faro integrates flight and hotel data (Amadeus API), OAuth authentication, and PDF export/sharing. The MVP targets individual casual travelers planning leisure trips, with a 7-week build timeline across 14 tasks (~108 hours).

---

## Problem & Solution

### Problem

### User Impact
Casual travelers spend 5–10 hours per trip manually researching destinations, activities, and logistics across Google, TripAdvisor, Airbnb, and flight aggregators. There is no single tool that combines AI-personalized recommendations with visual itinerary editing. The result is decision fatigue, mismatched expectations, and trips that don't reflect the traveler's actual preferences.

### Business Impact
The online travel planning market is valued at $800B+ globally. AI-native tools that reduce planning friction have demonstrated 3–5x higher engagement and retention vs. static itinerary tools. Faro captures this opportunity with a low-CAC mobile-first approach targeting the 1.4B annual leisure travelers worldwide.

### Proposed Solution
Faro is a React Native / Expo mobile app that uses Claude AI (claude-sonnet-4-6) to generate personalized travel itineraries through a hybrid input model — structured forms for trip basics combined with a conversational chat interface for refinement. Users can then visually customize their itineraries via drag-and-drop day cards, a map view, day-by-day card layout, and a calendar view.

### Goals & SMART Metrics

| Goal | Metric | Baseline | Target | Timeline |
|------|--------|----------|--------|----------|
| Itinerary creation | Itineraries created per session | 0 (new app) | ≥1 itinerary per active session | Month 1 |
| User retention | D7 retention rate | 0% (launch) | ≥40% | Month 6 |
| AI quality | User itinerary edit rate | Unknown | <30% of activities edited post-generation | Month 3 |
| Export adoption | % users who export or share | 0% | ≥25% of sessions result in export/share | Month 3 |
| App store rating | App store rating | N/A | ≥4.3 stars within 3 months of launch | Month 3 |

---

## Requirements

### Must Have

1. **[REQ-001] User Authentication**
   - Task: Implement OAuth sign-in (Google + Apple) using Expo AuthSession (~8h)
   - Acceptance: User can sign in, session persists across app restarts, sign-out clears state

2. **[REQ-002] Trip Setup Form**
   - Task: Build structured input form — destination, dates, budget, travel style, number of travelers (~6h)
   - Acceptance: All fields validate correctly, form state persists if user navigates away

3. **[REQ-003] AI Itinerary Generation (Claude)**
   - Task: Integrate Anthropic SDK; build prompt template that maps form inputs + chat context to a structured JSON itinerary (~12h)
   - Acceptance: Given valid trip inputs, Claude returns a day-by-day itinerary with activities, times, and locations within 10 seconds

4. **[REQ-004] Conversational Refinement Chat**
   - Task: Build chat UI with streaming responses; allow user to modify the generated itinerary via natural language (~10h)
   - Acceptance: User can say "add a museum on day 2" or "make it more budget-friendly" and the itinerary updates accordingly

5. **[REQ-005] Day-by-Day Card Layout**
   - Task: Build itinerary view as scrollable day cards with activity items per day (~8h)
   - Acceptance: Each day renders correctly with activity name, time slot, description, and location

6. **[REQ-006] Drag-and-Drop Reordering**
   - Task: Implement drag-and-drop using `react-native-draggable-flatlist` to reorder activities within and across days (~8h)
   - Acceptance: User can drag an activity to a new position; order persists to state

7. **[REQ-007] Map View**
   - Task: Integrate Google Maps (via `react-native-maps`) to display all itinerary locations as pins per day with route overlay (~10h)
   - Acceptance: Tapping a pin highlights the corresponding activity card; map updates when itinerary changes

8. **[REQ-008] Calendar View**
   - Task: Build calendar view showing trip days, color-coded by activity density (~6h)
   - Acceptance: Tapping a calendar day scrolls to that day's card in the card layout

9. **[REQ-009] Flights & Hotels Integration**
   - Task: Integrate Amadeus API (or Skyscanner) to surface flight and hotel options relevant to trip dates and destination (~12h)
   - Acceptance: User sees at least 3 flight options and 3 hotel options per trip; options link to booking page

10. **[REQ-010] Export & Share**
    - Task: Implement PDF export (via `react-native-print` or `expo-print`) and shareable link generation (~8h)
    - Acceptance: User can export itinerary as PDF or copy a shareable link that renders a read-only web view of the trip

### Should Have

11. **[REQ-011] Itinerary History / Saved Trips**
    - Store and list past trips per user account
    - Acceptance: User can view, open, and re-edit any previously generated itinerary

12. **[REQ-012] Offline Mode (Read-Only)**
    - Cache the most recently viewed itinerary for offline access
    - Acceptance: Itinerary content visible without network; editing disabled offline

### Could Have (v2 Roadmap)

13. **[REQ-013] Targeted Refinement — Partial Day Updates** ✅ *Implemented*
    - Claude refinement returns only `{"changes":[...affected days...]}` instead of the full itinerary; client merges by day number
    - Acceptance: Single-day refinement uses ~85% fewer output tokens; unchanged days are byte-for-byte identical

14. **[REQ-014] Delete Activity + Manual Activity Creation** ✅ *Implemented*
    - Users can delete any activity from a day (with time rebalancing) and manually create custom activities via a form modal
    - Acceptance: Delete removes activity and rebalances remaining times; Add modal validates name, saves to correct day

15. **[REQ-015] Proximity-Aware AI + Travel Time UI** *(In Progress)*
    - Claude sequences activities geographically to minimise travel; `travelMinutes` field added to activity schema
    - Acceptance: Morning/afternoon activities cluster geographically; travel time separators render between activities in card view

16. **[REQ-016] Trip 'Done' State — Packing List + Countdown**
    - Departure countdown on trip cards; AI-generated packing checklist per trip; 'Mark as done' archives the trip
    - Acceptance: Countdown shows correct days remaining; packing list is destination/style-aware; checklist state persists

17. **[REQ-017] Push Notifications — Trip Reminders**
    - Local push notifications: 7-day and 1-day pre-trip reminders; morning day-of notification with first activity
    - Acceptance: Notifications fire at correct times; tap deep-links to correct trip; per-trip toggle works

18. **[REQ-018] Restaurant Reservation Deep Linking**
    - One-tap 'Reserve a table' button on food activities linking to OpenTable, Resy, or Google Maps search
    - Acceptance: Link pre-fills venue name, traveler count, date, and time; fallback chain works when primary app absent

19. **[REQ-019] Flights & Hotels v2 — Real Data**
    - Complete Amadeus API integration with real flight and hotel search; booking deep links; 30-min result cache
    - Acceptance: Real results for at least 3 flight options and 3 hotel options; cache prevents duplicate calls

20. **[REQ-020] Discovery Page — Destination Inspiration**
    - Explore tab with trending destinations, curated collections, and quick-start cards that pre-fill the trip form
    - Acceptance: Feed renders curated content; tapping a card navigates to trip setup with destination pre-filled

21. **[REQ-021] Aesthetic Trip Sharing — Image Card Export**
    - Generate a shareable visual summary card (react-native-view-shot) with destination, highlights, and cost; native share sheet
    - Acceptance: Card renders correctly for all trip lengths; share sheet opens with image; colour themes apply

22. **[REQ-022] Enhanced Trip Input UX**
    - Destination autocomplete (Google Places), smarter date defaults, 'Surprise me' travel style, richer interest grid
    - Acceptance: Autocomplete returns accurate suggestions; destination coordinates passed to Claude for better location accuracy

---

## Technical Notes

### Architecture

```
Faro (React Native / Expo)
├── Auth Layer         → Expo AuthSession (Google + Apple OAuth)
├── AI Layer           → Anthropic SDK (claude-sonnet-4-6, streaming)
├── Map Layer          → react-native-maps + Google Maps API
├── Travel Data Layer  → Amadeus API (flights + hotels)
├── State Management   → Zustand (lightweight, React Native compatible)
├── Storage            → AsyncStorage + optional Supabase for cloud sync
└── Export             → expo-print (PDF) + Expo Sharing
```

### AI Prompt Design

```typescript
// Itinerary generation prompt template
const buildItineraryPrompt = (input: TripInput, chatHistory: Message[]) => `
You are Faro, an expert travel planner. Generate a detailed day-by-day itinerary as JSON.

Trip Details:
- Destination: ${input.destination}
- Dates: ${input.startDate} to ${input.endDate} (${input.days} days)
- Budget: ${input.budget} (${input.budgetLevel})
- Travelers: ${input.travelers}
- Travel Style: ${input.travelStyle}
- Interests: ${input.interests.join(', ')}

Return valid JSON matching this schema:
{
  "itinerary": [
    {
      "day": 1,
      "date": "YYYY-MM-DD",
      "activities": [
        {
          "id": "uuid",
          "time": "09:00",
          "name": "Activity Name",
          "description": "...",
          "location": { "name": "...", "lat": 0.0, "lng": 0.0 },
          "duration": 90,
          "category": "sightseeing|food|transport|accommodation",
          "cost": 0
        }
      ]
    }
  ]
}
`;
```

### Key API Routes (if backend added later)

```
POST /api/itinerary/generate    → Proxy Claude call server-side
POST /api/itinerary/refine      → Chat refinement with history
GET  /api/trips/:id             → Fetch saved trip
POST /api/trips                 → Save trip
GET  /api/share/:shareId        → Read-only shareable trip view
```

### Database Schema (Supabase / SQLite)

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT,
  name TEXT,
  auth_provider TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE trips (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  destination TEXT,
  start_date DATE,
  end_date DATE,
  itinerary JSONB,
  share_id TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Dependencies

```json
{
  "expo": "~52.0.0",
  "react-native": "0.76.x",
  "@anthropic-ai/sdk": "^0.39.0",
  "react-native-maps": "^1.18.0",
  "react-native-draggable-flatlist": "^4.0.1",
  "expo-auth-session": "~5.5.0",
  "expo-print": "~13.0.0",
  "expo-sharing": "~12.0.0",
  "zustand": "^5.0.0",
  "@react-native-async-storage/async-storage": "^2.1.0"
}
```

---

## Implementation Phases

**Phase 1 — Foundation** (Week 1–2):
- Task 1: Project scaffold (Expo + TypeScript + Zustand) (4h)
- Task 2: OAuth authentication (Google + Apple) (8h)
- Task 3: Trip setup form UI (6h)
- Task 4: Claude AI integration + itinerary generation (12h)
- **Validation Checkpoint 1:** User can sign in, fill trip form, and receive a valid JSON itinerary from Claude. Verify auth persists, form validates, AI returns structured data.

**Phase 2 — Core Itinerary UI** (Week 3–4):
- Task 5: Day-by-day card layout (8h)
- Task 6: Drag-and-drop reordering (8h)
- Task 7: Conversational chat refinement (10h)
- **Validation Checkpoint 2:** User can view itinerary as day cards, reorder activities via drag-and-drop, and refine via chat. Verify state updates persist across all views.

**Phase 3 — Map & Calendar** (Week 5):
- Task 8: Google Maps integration + pins (10h)
- Task 9: Calendar view (6h)
- **Validation Checkpoint 3:** All itinerary locations appear as map pins; tapping a pin highlights the activity card. Calendar shows trip days and tapping scrolls to correct day.

**Phase 4 — Integrations & Export** (Week 6):
- Task 10: Flights & hotels (Amadeus) (12h)
- Task 11: PDF export + shareable link (8h)
- **Validation Checkpoint 4:** User sees ≥3 flight and ≥3 hotel options relevant to their trip. PDF export renders correctly; share link opens read-only itinerary view.

**Phase 5 — Polish & Launch** (Week 7):
- Task 12: Saved trips / history (6h)
- Task 13: Offline caching (4h)
- Task 14: App Store / Play Store submission prep (6h)
- **Validation Checkpoint 5:** Past trips accessible from profile; cached trip readable offline. App passes App Store / Play Store review guidelines (icons, metadata, privacy policy).

**Total Estimate:** ~108 hours across 14 tasks

---

## Out of Scope (MVP)

- Real-time collaborative trip planning (multiple editors)
- In-app booking / payment processing
- Social features (public trip sharing feed, follows)
- Group expense splitting
- AI-generated packing lists (post-MVP)

---

## Open Questions

1. **Backend or client-side AI calls?** — Calling Claude directly from the app exposes the API key. Recommend a lightweight proxy API (e.g., Expo + Supabase Edge Functions). Owner: Katie, Deadline: Before Phase 1
2. **Amadeus vs. Skyscanner API?** — Amadeus has a free sandbox tier; Skyscanner requires partnership approval. Recommend Amadeus for MVP. Owner: Katie, Deadline: Before Phase 4
3. **Share link hosting** — Read-only trip view needs a web host (Next.js on Vercel is simplest). Owner: Katie, Deadline: Before Phase 4

---

## Task Breakdown for Taskmaster

1. Project scaffold (Expo + TypeScript + Zustand + folder structure) — Small (4h) — Depends on: none
2. OAuth authentication (Google + Apple via Expo AuthSession) — Medium (8h) — Depends on: Task 1
3. Trip setup form (destination, dates, budget, style, travelers) — Small (6h) — Depends on: Task 1
4. Claude AI integration + structured JSON itinerary generation — Large (12h) — Depends on: Tasks 2, 3
5. Day-by-day card layout (scrollable, per-activity detail) — Medium (8h) — Depends on: Task 4
6. Drag-and-drop reordering (within and across days) — Medium (8h) — Depends on: Task 5
7. Conversational chat refinement UI + streaming responses — Medium (10h) — Depends on: Task 4
8. Google Maps integration (pins, route overlay, tap-to-highlight) — Medium (10h) — Depends on: Task 5
9. Calendar view (color-coded days, tap-to-scroll) — Small (6h) — Depends on: Task 5
10. Flights & hotels integration (Amadeus API, surfaced in itinerary) — Large (12h) — Depends on: Task 4
11. PDF export + shareable link generation — Medium (8h) — Depends on: Task 5
12. Saved trips / itinerary history — Small (6h) — Depends on: Task 2, 4
13. Offline read-only caching — Small (4h) — Depends on: Task 12
14. App Store / Play Store submission prep (icons, metadata, screenshots) — Small (6h) — Depends on: Tasks 1–13

**Critical Path:** Task 1 → Task 4 → Task 5 → Task 8
**Total:** ~108 hours across 14 tasks
