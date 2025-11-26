import { collection, getDocs } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

export type ReminderListItem = {
  id: string;
  categoryId: string;
  categoryName: string;
  reminder: string;
  datetime: string | null;
  status: string;
  tags: string[];
  categoryColor?: string;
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

      results.push({
        id: reminderDoc.id,
        categoryId,
        categoryName,
        categoryColor,
        reminder: r.reminder ?? "",
        datetime: r.datetime ?? null,
        status: r.status ?? "pending",
        tags: r.tags ?? [],
      });
    }
  }

  // 3. Sort (newest datetime first)
  results.sort((a, b) => {
    if (!a.datetime && !b.datetime) return 0;
    if (!a.datetime) return 1;
    if (!b.datetime) return -1;
    return new Date(b.datetime).getTime() - new Date(a.datetime).getTime();
  });

  return results;
}
