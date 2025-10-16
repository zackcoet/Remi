import { db } from "../config/firebaseConfig";
import { collection, addDoc, getDocs, query, where, orderBy, serverTimestamp } from "firebase/firestore";

// Add a new category
export const addCategory = async (name: string, color: string) => {
  try {
    const docRef = await addDoc(collection(db, "categories"), {
      name,
      color,
      createdAt: serverTimestamp(),
    });
    console.log("Category added with ID:", docRef.id);
    return docRef.id;
  } catch (e) {
    console.error("Error adding category:", e);
    throw e;
  }
};

// Get all categories
export const getCategories = async () => {
  try {
    const snapshot = await getDocs(collection(db, "categories"));
    const categories = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    console.log("Retrieved categories:", categories);
    return categories;
  } catch (e) {
    console.error("Error getting categories:", e);
    throw e;
  }
};

// Add a new reminder
export const addReminder = async (title: string, categoryId: string, categoryName: string, date: string, time: string) => {
  try {
    const docRef = await addDoc(collection(db, "reminders"), {
      title,
      categoryId,
      categoryName,
      date,
      time,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    console.log("Reminder added with ID:", docRef.id);
    return docRef.id;
  } catch (e) {
    console.error("Error adding reminder:", e);
    throw e;
  }
};

// Get reminders by category
export const getRemindersByCategory = async (categoryId: string) => {
  try {
    const q = query(
      collection(db, "reminders"),
      where("categoryId", "==", categoryId),
      orderBy("createdAt", "desc")
    );
    const snapshot = await getDocs(q);
    const reminders = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    console.log(`Retrieved ${reminders.length} reminders for category ${categoryId}`);
    return reminders;
  } catch (e) {
    console.error("Error getting reminders by category:", e);
    throw e;
  }
};

// Get all reminders
export const getAllReminders = async () => {
  try {
    const snapshot = await getDocs(collection(db, "reminders"));
    const reminders = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    console.log(`Retrieved ${reminders.length} total reminders`);
    return reminders;
  } catch (e) {
    console.error("Error getting all reminders:", e);
    throw e;
  }
};
