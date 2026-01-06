import { collection, getDocs, Timestamp } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

export type ReminderListItem = {
  id: string;
  categoryId: string;
  categoryName: string;
  reminder: string;
  datetime: Date | null;
  status: string;
  tags: string[];
  categoryColor?: string;
  source?: 'manual' | 'calendar_import' | 'gmail_import';
};

export async function fetchAllCategoryReminders(): Promise<ReminderListItem[]> {
  const results: ReminderListItem[] = [];

  // 1. Load Categories
  const categoriesSnap = await getDocs(collection(db, "categories"));

  for (const catDoc of categoriesSnap.docs) {
    const categoryId = catDoc.id;
    const data = catDoc.data();
    const categoryName = data.name || "Uncategorized";
    const categoryColor = data.color || "#4C6FFF";

    // 2. Load Reminders for each category
    const remindersRef = collection(db, "categories", categoryId, "reminders");
    const remindersSnap = await getDocs(remindersRef);

    for (const reminderDoc of remindersSnap.docs) {
      const r = reminderDoc.data();

      // Convert Firestore Timestamp to Date
      let datetime: Date | null = null;
      if (r.datetime) {
        if (r.datetime instanceof Timestamp) {
          datetime = r.datetime.toDate();
        } else if (r.datetime.toDate && typeof r.datetime.toDate === 'function') {
          datetime = r.datetime.toDate();
        } else if (typeof r.datetime === 'string') {
          // Legacy: handle string datetime (should not happen with new code)
          datetime = new Date(r.datetime);
        }
      }

      results.push({
        id: reminderDoc.id,
        categoryId,
        categoryName,
        categoryColor,
        reminder: r.reminder ?? "",
        datetime: datetime,
        status: r.status ?? "pending",
        tags: r.tags ?? [],
        source: r.source || undefined,
      });
    }
  }

  // 3. Sort (newest datetime first)
  results.sort((a, b) => {
    if (!a.datetime && !b.datetime) return 0;
    if (!a.datetime) return 1;
    if (!b.datetime) return -1;
    return b.datetime.getTime() - a.datetime.getTime();
  });

  return results;
}
