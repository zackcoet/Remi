import { Note } from '../types';

// Mock AI service for generating summaries, titles, and tags
// In a real app, this would connect to OpenAI API or similar

export const generateSummary = async (content: string): Promise<string> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Simple mock summarization logic
  const words = content.split(' ');
  if (words.length <= 10) {
    return content;
  }
  
  // Take first few words and add ellipsis
  const summary = words.slice(0, 15).join(' ');
  return summary + (words.length > 15 ? '...' : '');
};

export const generateTitle = async (content: string): Promise<string> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  // Simple mock title generation
  const words = content.split(' ');
  const firstWords = words.slice(0, 4).join(' ');
  
  // Capitalize first letter
  return firstWords.charAt(0).toUpperCase() + firstWords.slice(1);
};

export const generateTags = async (content: string): Promise<string[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 600));
  
  // Simple mock tag generation based on keywords
  const tags: string[] = [];
  const lowerContent = content.toLowerCase();
  
  // Define keyword mappings
  const keywordMappings: { [key: string]: string[] } = {
    'idea': ['idea'],
    'app': ['app', 'mobile'],
    'work': ['work', 'task'],
    'call': ['task', 'reminder'],
    'tomorrow': ['reminder', 'task'],
    'beautiful': ['inspiration'],
    'sunset': ['nature', 'inspiration'],
    'art': ['art', 'inspiration'],
    'grocery': ['shopping', 'task'],
    'buy': ['shopping', 'task'],
    'coffee': ['food', 'discovery'],
    'grateful': ['gratitude', 'personal'],
    'book': ['learning'],
    'learn': ['learning'],
    'coding': ['coding', 'work'],
    'productivity': ['productivity'],
    'balance': ['personal', 'insight'],
  };
  
  // Check for keywords and add corresponding tags
  Object.entries(keywordMappings).forEach(([keyword, tagList]) => {
    if (lowerContent.includes(keyword)) {
      tags.push(...tagList);
    }
  });
  
  // Remove duplicates and limit to 3 tags
  return Array.from(new Set(tags)).slice(0, 3);
};

export const detectReminder = async (content: string): Promise<{ text: string; scheduledFor: Date } | null> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const lowerContent = content.toLowerCase();
  
  // Simple reminder detection patterns
  const reminderPatterns = [
    /remind me to (.+?) tomorrow/i,
    /call (.+?) tomorrow/i,
    /don't forget to (.+?) tomorrow/i,
    /remember to (.+?) tomorrow/i,
  ];
  
  for (const pattern of reminderPatterns) {
    const match = content.match(pattern);
    if (match) {
      const reminderText = match[1] || match[0];
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0); // Set to 9 AM tomorrow
      
      return {
        text: reminderText.trim(),
        scheduledFor: tomorrow,
      };
    }
  }
  
  return null;
};

export const expandNote = async (note: Note): Promise<string> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Mock expansion based on note content
  const expansions: { [key: string]: string } = {
    'idea': 'This is a fascinating concept that could have significant potential. Consider exploring the technical feasibility, market demand, and implementation timeline. What specific problems would this solve? Who would be the target audience?',
    'task': 'This is an important task that requires attention. Consider breaking it down into smaller, manageable steps. What resources or information do you need to complete this? Is there a specific deadline or priority level?',
    'inspiration': 'This moment of inspiration is valuable and worth exploring further. What specific aspects resonated with you? How might you incorporate this inspiration into your work or personal projects?',
    'reminder': 'This reminder is important for staying organized and on track. Consider setting up additional context or notes about why this is important. What preparation might be needed?',
  };
  
  // Find the most relevant expansion based on tags
  const primaryTag = note.tags[0] || 'general';
  return expansions[primaryTag] || 'This note contains valuable information worth reflecting on further. Consider the implications and potential next steps.';
};

export const processNote = async (content: string, isVoiceNote: boolean = false): Promise<Partial<Note>> => {
  try {
    const [summary, title, tags, reminder] = await Promise.all([
      generateSummary(content),
      generateTitle(content),
      generateTags(content),
      detectReminder(content),
    ]);
    
    return {
      content,
      summary,
      title,
      tags,
      isVoiceNote,
      reminder: reminder ? {
        ...reminder,
        isActive: true,
      } : undefined,
    };
  } catch (error) {
    console.error('Error processing note:', error);
    // Return basic processing if AI fails
    return {
      content,
      summary: content.length > 50 ? content.substring(0, 50) + '...' : content,
      title: content.split(' ').slice(0, 4).join(' '),
      tags: ['general'],
      isVoiceNote,
    };
  }
};
