export interface Note {
  id: string;
  content: string;
  title: string;
  summary: string;
  tags: string[];
  category?: string; // Category name (Work, Personal, School, Health)
  pinned?: boolean; // Whether the note is pinned
  createdAt: Date;
  updatedAt: Date;
  isVoiceNote: boolean;
  audioUrl?: string;
  reminder?: {
    text: string;
    scheduledFor: Date;
    isActive: boolean;
  };
}

export interface Category {
  id: string;
  name: string;
  color: string; // hex color
  createdAt: Date;
  updatedAt: Date;
}

export interface Reminder {
  id: string;
  title: string;
  categoryId: string; // links to categories.id
  categoryName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  repeat: 'none' | 'daily' | 'weekly' | 'monthly';
  earlyReminder: boolean;
  earlyReminderMinutes: number;
  status: 'pending' | 'done';
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}

export interface User {
  id: string;
  email: string;
  displayName?: string;
  createdAt: Date;
  lastActiveAt: Date;
}

export interface CaptureMode {
  type: 'voice' | 'text';
  isRecording?: boolean;
}

export interface Contact {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  birthday?: string; // ISO date string (YYYY-MM-DD)
  company?: string;
  jobTitle?: string;
  note?: string;
  type: 'self' | 'person';
  source: 'device_import' | 'manual';
  createdAt: Date;
  updatedAt: Date;
}

export interface AppState {
  notes: Note[];
  reminders: Reminder[];
  categories: Category[];
  isLoading: boolean;
  isOffline: boolean;
  user: User | null;
  syncEnabled?: boolean;
}
