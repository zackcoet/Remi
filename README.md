# Remi - Recall AI

A minimalist memory app that helps users instantly capture, summarize, and recall ideas. Built with Expo (React Native) and Firebase.

## 🎯 Purpose

Remi helps users capture fleeting thoughts instantly and organizes them automatically with AI. The core idea: "Never lose another thought."

## ✨ Features

### 🟩 Core MVP Features

- **One-Tap Voice & Text Capture**: Main home screen with a single large "Capture" button for instant recording or typing
- **AI Summarization + Smart Titles**: Each new note auto-generates a short summary and smart title
- **Auto-Tag + Context Engine**: Automatically tags each note (e.g., "idea," "task," "inspiration") using AI
- **Smart Reminders**: Detects reminder phrases and creates contextual notifications
- **Offline-First & Privacy-First**: Stores notes locally first, syncs to Firebase only if enabled

### 🎨 Design

- Minimalist layout with soft greens and whites
- Clean, distraction-free interface
- One-tap simplicity
- Calming animations for saving thoughts
- Apple Notes × AI aesthetic

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- Expo CLI
- iOS Simulator or Android Emulator (or physical device with Expo Go)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Remi
```

2. Install dependencies:
```bash
npm install
```

3. Configure Firebase:
   - Create a Firebase project at https://console.firebase.google.com
   - Enable Firestore, Authentication, and Storage
   - Copy your Firebase config to `src/config/firebase.ts`

4. Start the development server:
```bash
npm start
```

5. Run on your preferred platform:
```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

## 🏗️ Project Structure

```
src/
├── components/          # Reusable UI components
│   └── NoteCard.tsx    # Note display component
├── config/             # Configuration files
│   └── firebase.ts     # Firebase configuration
├── constants/          # App constants
│   └── colors.ts       # Color palette and typography
├── context/            # React Context providers
│   └── AppContext.tsx  # Global app state management
├── navigation/         # Navigation setup
│   └── AppNavigator.tsx
├── screens/            # App screens
│   ├── HomeScreen.tsx
│   ├── NotesScreen.tsx
│   ├── CaptureScreen.tsx
│   └── SettingsScreen.tsx
├── services/           # External services
│   └── storageService.ts # Local storage management
├── types/              # TypeScript type definitions
│   └── index.ts
└── utils/              # Utility functions
    ├── aiService.ts    # AI processing functions
    └── mockData.ts     # Mock data for development
```

## 🔧 Tech Stack

- **Framework**: Expo (React Native)
- **Language**: TypeScript
- **Backend**: Firebase (Firestore + Auth + Storage)
- **Navigation**: React Navigation
- **State Management**: React Context
- **Storage**: AsyncStorage (offline-first)
- **Audio**: Expo AV
- **Icons**: Expo Vector Icons

## 🎨 Design System

### Colors
- Primary: `#4CAF50` (Green)
- Background: `#FAFAFA` (Light Gray)
- Text: `#212121` (Dark Gray)
- Success: `#4CAF50`
- Error: `#F44336`

### Typography
- H1: 32px, Bold
- H2: 24px, Semi-Bold
- H3: 20px, Semi-Bold
- Body: 16px, Regular
- Caption: 14px, Regular

## 📱 Features in Detail

### Voice & Text Capture
- One-tap recording with visual feedback
- Text input with auto-focus
- Real-time processing indicators
- Audio permission handling

### AI Processing
- Automatic summarization
- Smart title generation
- Contextual tagging
- Reminder detection
- Note expansion

### Offline-First Architecture
- Local storage with AsyncStorage
- Optional cloud sync
- Data export/import
- Privacy controls

## 🔮 Future Features

- Semantic search ("What idea did I have about the gym?")
- Capture widget for quick input outside the app
- Daily "Flashback" card to show one past idea each day
- Advanced AI features with OpenAI integration
- Cross-device synchronization

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Expo team for the amazing development platform
- React Native community for excellent libraries
- Firebase for backend services
- Design inspiration from Apple Notes and minimalist design principles
