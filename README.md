# StayEase — Full-Stack Hotel Booking Mobile App

![React Native](https://img.shields.io/badge/React_Native-Expo-000020?style=flat-square&logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)
![Strapi](https://img.shields.io/badge/Strapi-5.x-4945FF?style=flat-square&logo=strapi)
![Zustand](https://img.shields.io/badge/State-Zustand-443E38?style=flat-square)
![Jest](https://img.shields.io/badge/Testing-Jest-C21325?style=flat-square&logo=jest)

**StayEase** is a full-stack, cross-platform hotel booking application built with **React Native (Expo, TypeScript, Expo Router)** and a **Strapi 5** backend. Inspired by modern booking platforms like OYO, it allows users to create an account, discover and filter hotels by city, price, or GPS proximity, save favorites, manage bookings end-to-end with local notification reminders, and update their profile with camera/gallery uploads.

---

## Table of Contents

- [Key Features](#key-features)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [Project Structure](#project-structure)
- [Development Breakdown (Tasks 1–7)](#development-breakdown-tasks-17)
- [Technical Highlights & Engineering Decisions](#technical-highlights--engineering-decisions)
- [API & Data Models](#api--data-models)
- [Getting Started Locally](#getting-started-locally)
- [Testing & Verification](#testing--verification)
- [Roadmap & Future Improvements](#roadmap--future-improvements)
- [Author](#author)

---

## Key Features

### Authentication & Security
- Full **Login**, **Register**, and **Forgot Password** flows with real-time form validation (`React Hook Form` + `Zod`).
- Protected navigation routes (`Stack.Protected`) that automatically redirect users based on authentication state.
- Secure JWT token storage using `expo-secure-store` with Axios request interceptors that automatically attach `Bearer` tokens.
- Optional **Biometric Unlock** (`expo-local-authentication`) with password fallback.

### Hotel Discovery & Search
- **Home Screen** with greeting header, search bar, destination city circles, and horizontal **Best Deals** showcase.
- **Live Filtering & Sorting:** Filter by city or keyword, sort by **Low Price**, **High Price**, or **Nearby (GPS)**.
- **Infinite Pagination:** Loads hotels in pages using `FlatList` (`onEndReached`) with pull-to-refresh support.
- **Hotel Details Screen:** High-resolution image gallery, facilities strip (Wi-Fi, Parking, Pool, AC, Gym), pricing, and straight-line distance calculation with one-tap Google Maps redirection.
- **Wishlist / Saved Hotels:** Save and remove favorite hotels, persisted locally with `AsyncStorage`.

### Booking Management (Full CRUD)
- **Create Booking:** Visual booking form with interactive check-in/check-out date tiles, night counter, guest selector (1–4 guests), and live price breakdown (including extra guest fee calculation).
- **Upcoming & Completed Tabs:** Dedicated Bookings tab styled with a unified theme, pull-to-refresh, status badges, and empty-state illustrations.
- **Edit & Cancel Bookings:** Modify dates or guest count, or cancel upcoming stays with confirmation prompts.
- **Automated Reminders:** Local booking confirmation, update, and cancellation notifications via `expo-notifications` (safely guarded for Android Expo Go compatibility).

### Profile & Offline Experience
- **User Profile:** View and edit profile details (`phone`, `birthday`) and upload a profile avatar via `expo-image-picker` using `FormData`.
- **Network Awareness:** Real-time offline detection banner (`@react-native-community/netinfo`) alerting users when connectivity is lost.

---

## Architecture & Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Mobile Framework** | React Native, Expo, TypeScript |
| **Navigation** | Expo Router (Stack, Drawer, Bottom Tabs, Dynamic Routes, Protected Routes) |
| **State Management** | React Context (`AuthContext`), Zustand (`hotels`, `search`, `wishlist`, `profile`), AsyncStorage |
| **Forms & Validation** | React Hook Form, Zod, `@hookform/resolvers` |
| **Networking** | Axios with interceptors and centralized error handling |
| **Native Capabilities** | `expo-location`, `expo-image-picker`, `expo-notifications`, `expo-local-authentication`, `expo-secure-store`, `expo-image`, `NetInfo` |
| **UI & Animation** | Custom design tokens, Poppins (`@expo-google-fonts/poppins`), Ionicons, React Native Reanimated |
| **Backend & CMS** | Strapi 5 (TypeScript), SQLite (dev), Users & Permissions Plugin |
| **Testing & Builds** | Jest, `jest-expo`, EAS Build (Android APK) |

---

## Project Structure

```text
stayease/
├── .gitignore                   # Root ignore rules for frontend, backend, and secrets
├── README.md
├── backend/                     # Strapi 5 REST API
│   ├── config/
│   │   ├── admin.ts
│   │   ├── api.ts
│   │   ├── database.ts
│   │   ├── middlewares.ts
│   │   ├── plugins.ts           # JWT configuration & upload security rules
│   │   └── server.ts
│   └── src/
│       ├── api/
│       │   ├── booking/         # Booking content type, routes, controller, service
│       │   ├── hotel/           # Hotel content type, routes, controller, service
│       │   └── profile/         # Custom /profile/me & update endpoints
│       ├── extensions/          # Extended User schema (phone, birthday, avatar)
│       └── index.ts             # Custom middleware to delete unused hotel images
│
└── frontend/                    # Expo React Native Mobile App
    ├── app.json                 # App identity, icon, splash screen, permissions
    ├── eas.json                 # EAS Build profiles (preview APK, production)
    ├── assets/images/           # Custom logo, app icon, splash screen
    └── src/
        ├── app/
        │   ├── _layout.tsx      # Root layout, font loading, AuthProvider, route guards
        │   ├── (auth)/          # Unauthenticated stack (login, register, forgot-password)
        │   └── (app)/           # Authenticated stack
        │       ├── (drawer)/
        │       │   ├── about.tsx
        │       │   └── (tabs)/  # Home, Bookings, Saved, Profile
        │       ├── booking.tsx  # Visual create / edit booking screen
        │       └── hotel/[id].tsx
        ├── components/          # Button, Input, FormInput, AuthScreen, AuthUI, BackButton, DateField, Loader, Logo, OfflineBanner
        ├── context/             # AuthContext (session & token management)
        ├── schemas/             # Zod schemas (auth.ts, booking.ts)
        ├── services/            # api.ts (Axios), notifications.ts
        ├── store/               # Zustand stores (hotels.ts, profile.ts, search.ts, wishlist.ts)
        ├── theme/               # Centralized colors, spacing, font sizes, font families
        ├── utils/               # Booking price, date math, and Haversine distance helpers
        └── __tests__/           # Jest unit tests (booking.test.ts, price.test.ts)
