import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { addCategory, getCategories, addReminder, getAllReminders } from "../utils/firebaseHelpers";

export default function TestFirebase() {
  const [categories, setCategories] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const testConnection = async () => {
    setIsLoading(true);
    try {
      console.log("🔥 Testing Firebase connection...");
      
      // Test adding a category
      console.log("Adding test category...");
      const categoryId = await addCategory("Test Category", "#3B82F6");
      console.log("✅ Category added with ID:", categoryId);
      
      // Test getting categories
      console.log("Getting all categories...");
      const allCategories = await getCategories();
      setCategories(allCategories);
      console.log("✅ Categories retrieved:", allCategories);
      
      // Test adding a reminder
      if (allCategories.length > 0) {
        console.log("Adding test reminder...");
        const reminderId = await addReminder(
          "Test Reminder",
          allCategories[0].id,
          (allCategories[0] as any).name || "Test Category",
          "2024-01-15",
          "10:00"
        );
        console.log("✅ Reminder added with ID:", reminderId);
      }
      
      // Test getting all reminders
      console.log("Getting all reminders...");
      const allReminders = await getAllReminders();
      setReminders(allReminders);
      console.log("✅ Reminders retrieved:", allReminders);
      
      console.log("🎉 Firebase connection test completed successfully!");
    } catch (error) {
      console.error("❌ Firebase connection test failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const clearTestData = async () => {
    // Note: In a real app, you'd want to implement delete functions
    console.log("Note: Clear data functionality not implemented yet");
  };

  useEffect(() => {
    testConnection();
  }, []);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Firebase Connection Test</Text>
        <Text style={styles.subtitle}>Check console logs for detailed output</Text>
        
        {isLoading && (
          <Text style={styles.loading}>Testing connection...</Text>
        )}
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categories ({categories.length})</Text>
          {categories.map((category, index) => (
            <View key={category.id || index} style={styles.item}>
              <View style={[styles.colorDot, { backgroundColor: (category as any).color || '#3B82F6' }]} />
              <Text style={styles.itemText}>{(category as any).name || 'Unknown Category'}</Text>
            </View>
          ))}
        </View>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reminders ({reminders.length})</Text>
          {reminders.map((reminder, index) => (
            <View key={reminder.id || index} style={styles.item}>
              <Text style={styles.itemText}>{(reminder as any).title || 'Unknown Title'}</Text>
              <Text style={styles.itemSubtext}>
                {(reminder as any).categoryName || 'Unknown Category'} • {(reminder as any).date || 'Unknown Date'} {(reminder as any).time || 'Unknown Time'}
              </Text>
            </View>
          ))}
        </View>
        
        <TouchableOpacity style={styles.button} onPress={testConnection}>
          <Text style={styles.buttonText}>Test Again</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.button, styles.clearButton]} onPress={clearTestData}>
          <Text style={[styles.buttonText, styles.clearButtonText]}>Clear Test Data</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  loading: {
    fontSize: 16,
    color: '#3B82F6',
    textAlign: 'center',
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  itemText: {
    fontSize: 16,
    color: '#1F2937',
    flex: 1,
  },
  itemSubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  button: {
    backgroundColor: '#3B82F6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  clearButton: {
    backgroundColor: '#EF4444',
  },
  clearButtonText: {
    color: '#FFFFFF',
  },
});
