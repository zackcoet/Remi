/**
 * Ask Remi Service
 * Fetches relevant memories and reminders, then queries OpenAI for conversational answers
 */

import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { getConversationalResponse } from './openAiService';
import { fetchAllCategoryReminders } from './reminderStorage';
import { ContactsService } from './contactsService';

interface MemoryContext {
  category: string;
  entity?: string;
  section?: string;
  content: string;
}

interface ReminderContext {
  title: string;
  datetime?: string;
  category: string;
}

interface ContactContext {
  name: string;
  phone?: string;
  email?: string;
  type: 'self' | 'person';
}

export interface ActiveEntity {
  id: string;
  name: string;
  type: 'person' | 'self';
}

/**
 * Fetch all memories across all categories for context
 */
async function fetchAllMemories(): Promise<MemoryContext[]> {
  try {
    const memories: MemoryContext[] = [];
    
    // Get all categories
    const categoriesSnapshot = await getDocs(collection(db, 'categories'));
    
    for (const categoryDoc of categoriesSnapshot.docs) {
      const categoryId = categoryDoc.id;
      const categoryData = categoryDoc.data();
      const categoryName = categoryData.name || 'Unknown';
      
      // Get all memories in this category
      const memoriesRef = collection(db, 'categories', categoryId, 'memories');
      const memoriesSnapshot = await getDocs(memoriesRef);
      
      for (const memoryDoc of memoriesSnapshot.docs) {
        const memoryData = memoryDoc.data();
        
        // Handle entity profiles (structured memories)
        if (memoryData.isProfile === true && memoryData.sections) {
          const sections = memoryData.sections || {};
          const entity = memoryData.entity || 'Unknown';
          
          // Extract content from each section
          Object.entries(sections).forEach(([sectionName, entries]) => {
            if (Array.isArray(entries)) {
              entries.forEach((entry: any) => {
                if (entry.content) {
                  memories.push({
                    category: categoryName,
                    entity: entity,
                    section: sectionName,
                    content: entry.content,
                  });
                }
              });
            }
          });
        } 
        // Handle flat memories
        else if (memoryData.content) {
          memories.push({
            category: categoryName,
            entity: memoryData.entity || undefined,
            section: memoryData.subHeading || undefined,
            content: memoryData.content,
          });
        }
      }
    }
    
    console.log(`📚 Fetched ${memories.length} memory entries for context`);
    return memories;
  } catch (error) {
    console.error('❌ Error fetching memories for context:', error);
    return [];
  }
}

/**
 * Fetch all reminders for context
 */
async function fetchAllReminders(): Promise<ReminderContext[]> {
  try {
    const reminderList = await fetchAllCategoryReminders();
    
    const reminders: ReminderContext[] = reminderList
      .filter(r => r.status === 'pending' || !r.status) // Only pending reminders
      .map(r => ({
        title: r.reminder,
        datetime: r.datetime ? r.datetime.toISOString() : undefined,
        category: r.categoryName,
      }));
    
    console.log(`⏰ Fetched ${reminders.length} reminders for context`);
    return reminders;
  } catch (error) {
    console.error('❌ Error fetching reminders for context:', error);
    return [];
  }
}

/**
 * Fetch all contacts for context
 */
async function fetchAllContacts(): Promise<ContactContext[]> {
  try {
    const contacts = await ContactsService.getContacts();
    
    const contactContexts: ContactContext[] = contacts.map(c => ({
      name: c.name,
      phone: c.phone,
      email: c.email,
      type: c.type,
    }));
    
    console.log(`👥 Fetched ${contactContexts.length} contacts for context`);
    return contactContexts;
  } catch (error) {
    console.error('❌ Error fetching contacts for context:', error);
    return [];
  }
}

/**
 * Build context string from memories, reminders, and contacts
 */
function buildContextString(
  memories: MemoryContext[],
  reminders: ReminderContext[],
  contacts: ContactContext[],
  activeEntity?: ActiveEntity | null
): string {
  let context = 'You are Remi, a helpful memory and reminders assistant. Answer questions based on the following information:\n\n';
  
  // Add active entity context if present
  if (activeEntity) {
    context += `CURRENT CONVERSATION CONTEXT:\n`;
    context += `The user is currently asking about: ${activeEntity.name}`;
    if (activeEntity.type === 'self') {
      context += ' (this is the user themselves)';
    }
    context += '\n\n';
  }
  
  // Add contacts context
  if (contacts.length > 0) {
    context += 'CONTACTS:\n';
    contacts.forEach(contact => {
      context += `- ${contact.name}`;
      if (contact.type === 'self') context += ' (this is the user)';
      if (contact.phone) context += ` | Phone: ${contact.phone}`;
      if (contact.email) context += ` | Email: ${contact.email}`;
      context += '\n';
    });
    context += '\n';
  }
  
  // Add memories context
  if (memories.length > 0) {
    context += 'MEMORIES:\n';
    memories.forEach(memory => {
      context += `- Category: ${memory.category}`;
      if (memory.entity) context += ` | Entity: ${memory.entity}`;
      if (memory.section) context += ` | Section: ${memory.section}`;
      context += ` | Content: ${memory.content}\n`;
    });
    context += '\n';
  }
  
  // Add reminders context
  if (reminders.length > 0) {
    context += 'UPCOMING REMINDERS:\n';
    reminders.slice(0, 20).forEach(reminder => { // Limit to 20 most recent
      context += `- ${reminder.title}`;
      if (reminder.datetime) {
        const date = new Date(reminder.datetime);
        context += ` | Date: ${date.toLocaleDateString()}`;
      }
      context += ` | Category: ${reminder.category}\n`;
    });
    context += '\n';
  }
  
  return context;
}

/**
 * Query Remi with user's question
 * @param question - The user's natural language question (may be pronoun-resolved)
 * @param activeEntity - The currently active entity in the conversation (optional)
 * @returns Remi's conversational answer
 */
export async function askRemi(
  question: string,
  activeEntity?: ActiveEntity | null
): Promise<string> {
  try {
    console.log('💬 Ask Remi query:', question);
    if (activeEntity) {
      console.log('👤 Active entity:', activeEntity.name, `(${activeEntity.type})`);
    }
    
    // Fetch all context
    const [memories, reminders, contacts] = await Promise.all([
      fetchAllMemories(),
      fetchAllReminders(),
      fetchAllContacts(),
    ]);
    
    // Build context string with active entity
    const context = buildContextString(memories, reminders, contacts, activeEntity);
    
    // Build the prompt
    const prompt = `${context}\n\nUSER QUESTION: ${question}\n\nINSTRUCTIONS:\n- Answer directly and conversationally\n- Reference specific facts from the context above\n- If you don't know the answer, say "I don't have that information in your memories."\n- Be concise and helpful\n- Do NOT make up information\n${activeEntity ? `- The current conversation is about ${activeEntity.name}\n` : ''}\nANSWER:`;
    
    // Query OpenAI for conversational response
    const response = await getConversationalResponse(prompt);
    
    console.log('✅ Remi response:', response);
    return response;
  } catch (error) {
    console.error('❌ Error asking Remi:', error);
    throw new Error('Failed to get answer from Remi. Please try again.');
  }
}

