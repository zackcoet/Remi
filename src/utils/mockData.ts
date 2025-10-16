import { Note } from '../types';

export const generateMockNotes = (): Note[] => {
  const now = new Date();
  
  return [
    {
      id: '1',
      content: 'I had this brilliant idea about creating a mobile app that helps people capture their thoughts instantly. The key is to make it as simple as possible - just one tap to record or type.',
      title: 'Business Idea at Gym',
      summary: 'AI-powered fitness app concept with personalized workouts',
      tags: ['ideas', 'pinned', 'business'],
      createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000), // 2 hours ago
      updatedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      isVoiceNote: false,
    },
    {
      id: '2',
      content: 'Remember to call John tomorrow about the project proposal. He mentioned he has some feedback on the technical architecture.',
      title: 'Call John Tomorrow',
      summary: 'Need to call John tomorrow about project proposal and technical architecture feedback.',
      tags: ['work', 'reminder', 'task'],
      createdAt: new Date(now.getTime() - 4 * 60 * 60 * 1000), // 4 hours ago
      updatedAt: new Date(now.getTime() - 4 * 60 * 60 * 1000),
      isVoiceNote: true,
      reminder: {
        text: 'Call John about project proposal',
        scheduledFor: new Date(now.getTime() + 24 * 60 * 60 * 1000), // Tomorrow
        isActive: true,
      },
    },
    {
      id: '3',
      content: 'The sunset today was absolutely breathtaking. The way the orange and pink colors blended together reminded me of a watercolor painting. I should try to capture this feeling in my next art project.',
      title: 'Beautiful Sunset',
      summary: 'Inspired by a breathtaking sunset with orange and pink colors that reminded me of watercolor painting.',
      tags: ['personal', 'inspiration', 'art'],
      createdAt: new Date(now.getTime() - 6 * 60 * 60 * 1000), // 6 hours ago
      updatedAt: new Date(now.getTime() - 6 * 60 * 60 * 1000),
      isVoiceNote: false,
    },
    {
      id: '4',
      content: 'I need to buy groceries: milk, eggs, bread, and some vegetables for dinner. Also, don\'t forget to pick up the dry cleaning.',
      title: 'Grocery List',
      summary: 'Grocery shopping list including milk, eggs, bread, vegetables, and dry cleaning pickup.',
      tags: ['shopping', 'task', 'reminder'],
      createdAt: new Date(now.getTime() - 8 * 60 * 60 * 1000), // 8 hours ago
      updatedAt: new Date(now.getTime() - 8 * 60 * 60 * 1000),
      isVoiceNote: true,
    },
    {
      id: '5',
      content: 'Had a great conversation with Sarah about the importance of work-life balance. She mentioned that taking regular breaks actually improves productivity. I should implement this in my daily routine.',
      title: 'Work-Life Balance Insight',
      summary: 'Insight from Sarah about work-life balance and how regular breaks improve productivity.',
      tags: ['personal', 'insight', 'productivity'],
      createdAt: new Date(now.getTime() - 12 * 60 * 60 * 1000), // 12 hours ago
      updatedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000),
      isVoiceNote: false,
    },
    {
      id: '6',
      content: 'The new coffee shop downtown has amazing pastries. Their croissants are perfectly flaky and the coffee is rich and smooth. I should bring the team here for our next brainstorming session.',
      title: 'New Coffee Shop Discovery',
      summary: 'Found a great new coffee shop with amazing pastries and rich coffee, perfect for team brainstorming.',
      tags: ['work', 'discovery', 'food'],
      createdAt: new Date(now.getTime() - 18 * 60 * 60 * 1000), // 18 hours ago
      updatedAt: new Date(now.getTime() - 18 * 60 * 60 * 1000),
      isVoiceNote: false,
    },
    {
      id: '7',
      content: 'I\'m feeling really grateful today. Sometimes it\'s easy to get caught up in the daily grind, but taking a moment to appreciate the small things makes everything better.',
      title: 'Gratitude Moment',
      summary: 'Feeling grateful and appreciating the small things in life despite the daily grind.',
      tags: ['personal', 'gratitude', 'reflection'],
      createdAt: new Date(now.getTime() - 24 * 60 * 60 * 1000), // 1 day ago
      updatedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      isVoiceNote: true,
    },
    {
      id: '8',
      content: 'The book I\'m reading has this interesting concept about "deep work" - the ability to focus without distraction on cognitively demanding tasks. I should try to implement this in my coding sessions.',
      title: 'Deep Work Concept',
      summary: 'Interesting concept about deep work and focused, distraction-free work sessions for coding.',
      tags: ['work', 'learning', 'productivity'],
      createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      updatedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      isVoiceNote: false,
    },
  ];
};

export const generateRandomNote = (): Note => {
  const now = new Date();
  const randomId = Math.random().toString(36).substr(2, 9);
  
  const sampleContents = [
    'Just had an amazing idea for a new feature!',
    'Need to remember to call the dentist tomorrow.',
    'This song is stuck in my head and I love it.',
    'The weather is perfect for a walk in the park.',
    'I should learn how to cook that new recipe I saw online.',
  ];
  
  const sampleTitles = [
    'New Feature Idea',
    'Dentist Appointment',
    'Great Song',
    'Perfect Weather',
    'Cooking Recipe',
  ];
  
  const sampleTags = [
    ['idea', 'feature'],
    ['task', 'appointment'],
    ['music', 'enjoyment'],
    ['weather', 'nature'],
    ['cooking', 'learning'],
  ];
  
  const randomIndex = Math.floor(Math.random() * sampleContents.length);
  
  return {
    id: randomId,
    content: sampleContents[randomIndex],
    title: sampleTitles[randomIndex],
    summary: sampleContents[randomIndex],
    tags: sampleTags[randomIndex],
    createdAt: now,
    updatedAt: now,
    isVoiceNote: Math.random() > 0.5,
  };
};
