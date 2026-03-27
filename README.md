# Faro

AI-powered travel planning app built with React Native and Expo. Faro generates personalised multi-day itineraries, surfaces real-time flights, hotels, and weather, and lets you export your trip as a PDF or a shareable video reel.

---

## Features

- **AI Itinerary Generation** — Claude generates a full day-by-day itinerary from destination, dates, budget, travel style, and interests
- **Itinerary Management** — drag-and-drop reordering, activity editing, move-to-day, undo
- **Map & Calendar Views** — visualise the itinerary on a map or in a calendar layout
- **Flights & Hotels** — real-time search via Amadeus API with mock fallback
- **Weather Strip** — per-day forecast shown inline with each day card
- **Packing List** — auto-generated smart checklist inferred from activities, weather, and travel style
- **Trip Package** — AI-generated video reel (Ken Burns slideshow + voiceover + music) bundled with a PDF itinerary, shareable to Instagram Reels, TikTok, and Stories
- **Community Feed** — share itineraries publicly, browse and like trips from other travellers (Supabase)
- **PDF Export** — polished multi-page PDF with cover page, day-by-day breakdown, and cost summary
- **Destination Images** — Unsplash photos on trip cards, itinerary headers, and activity badges
- **Authentication** — Google and Apple sign-in
- **Offline Support** — read-only access to saved trips when offline

---

## Tech Stack

### Core
| Technology | Purpose |
|---|---|
| [React Native](https://reactnative.dev) | Cross-platform mobile framework |
| [Expo SDK 54](https://expo.dev) | Build tooling, native modules, OTA updates |
| [Expo Router](https://expo.github.io/router) | File-based navigation |
| TypeScript | Type safety throughout |
| [Zustand](https://github.com/pmndrs/zustand) | Global state management |

### AI & Content
| Integration | Purpose | Key |
|---|---|---|
| [Anthropic Claude](https://anthropic.com) (`claude-sonnet-4-6`) | Itinerary generation, trip narration scripts | `ANTHROPIC_API_KEY` |
| [Unsplash](https://unsplash.com/developers) | Destination and activity photos | `EXPO_PUBLIC_UNSPLASH_ACCESS_KEY` |

### Video & Media
| Integration | Purpose | Key |
|---|---|---|
| [Shotstack](https://shotstack.io) | Video render API — Ken Burns slideshow assembly, text overlays, music | `EXPO_PUBLIC_SHOTSTACK_API_KEY` |
| [ElevenLabs](https://elevenlabs.io) | Text-to-speech voiceover for trip reels | `EXPO_PUBLIC_ELEVENLABS_API_KEY` |
| [Lottie](https://lottiefiles.com) (`lottie-react-native`) | Loading, empty state, and success animations | — |

### Travel Data
| Integration | Purpose | Key |
|---|---|---|
| [Amadeus](https://developers.amadeus.com) | Live flight and hotel search | `EXPO_PUBLIC_AMADEUS_CLIENT_ID` / `SECRET` |
| [Open-Meteo](https://open-meteo.com) | Free 16-day weather forecast (no key required) | — |

### Backend & Auth
| Integration | Purpose | Key |
|---|---|---|
| [Supabase](https://supabase.com) | Community feed, user profiles, voiceover file storage | `EXPO_PUBLIC_SUPABASE_URL` / `ANON_KEY` |
| [Google Sign-In](https://developers.google.com/identity) | OAuth authentication | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` / `IOS_CLIENT_ID` |
| Apple Authentication | iOS sign-in | Native (no key) |

### UI & Device
| Library | Purpose |
|---|---|
| `@expo/vector-icons` (Ionicons) | Icons throughout the app |
| `@expo-google-fonts/poppins` | Typography |
| `react-native-maps` | Map view for itinerary |
| `react-native-reanimated` + `react-native-gesture-handler` | Animations and drag-and-drop |
| `react-native-draggable-flatlist` | Drag-to-reorder day cards |
| `expo-print` + `expo-sharing` | PDF generation and file sharing |

---

## Project Structure

```
app/
  (auth)/         # Welcome, sign-in, password flows
  (tabs)/         # Discover, Trips, Travel, Community, Profile
  itinerary/      # View, Map, Calendar, Generate, Chat
  plan/           # 3-step trip planning wizard
  profile/        # Profile editing and preferences
src/
  components/     # Shared UI components
  hooks/          # Custom React hooks
  services/       # API integrations (AI, Shotstack, Amadeus, etc.)
  store/          # Zustand stores
  types/          # TypeScript types
  utils/          # Helpers and itinerary utilities
  constants/      # Colors, fonts, airports, airlines, hotels
assets/
  animations/     # Lottie JSON files (download from lottiefiles.com)
supabase/
  schema.sql      # Database schema and RLS policies
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in your keys.

```env
# Required
ANTHROPIC_API_KEY=

# Images
EXPO_PUBLIC_UNSPLASH_ACCESS_KEY=

# Video package (optional — enables Trip Package feature)
EXPO_PUBLIC_SHOTSTACK_API_KEY=
EXPO_PUBLIC_SHOTSTACK_ENV=stage          # use 'v1' for production (removes watermark)
EXPO_PUBLIC_ELEVENLABS_API_KEY=          # optional voiceover
EXPO_PUBLIC_ELEVENLABS_VOICE_ID=pNInz6obpgDQGcFmaJgB

# Travel data (optional — falls back to mock data)
EXPO_PUBLIC_AMADEUS_CLIENT_ID=
EXPO_PUBLIC_AMADEUS_CLIENT_SECRET=

# Community & storage (optional)
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=

# Auth (optional)
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=
```

> **Supabase Storage** — if using ElevenLabs voiceover, create a public bucket named `trip-assets` in your Supabase dashboard so Shotstack can access the audio URL.

---

## Getting Started

```bash
# Install dependencies
yarn install

# Start dev server
npx expo start --clear

# iOS simulator
npx expo start --ios

# Android emulator
npx expo start --android
```

> Requires a development build (not Expo Go) due to native modules: `react-native-maps`, `lottie-react-native`, Google Sign-In, Apple Auth.

---

## Lottie Animations

Placeholder files are in `assets/animations/`. Replace them with real animations from [lottiefiles.com](https://lottiefiles.com):

| File | Search |
|---|---|
| `travel-loading.json` | "travel loading" or "world map" |
| `empty-trips.json` | "empty travel" or "no trips" |
| `empty-community.json` | "community people" |
| `success.json` | "confetti success" or "celebration checkmark" |
