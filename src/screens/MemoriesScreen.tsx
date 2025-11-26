import React, { useState, useEffect } from "react";
import { Text, View, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";
import { useApp } from "../context/AppContext";

type MemoryCategory = {
  id: string;
  name: string;
  color: string;
  memoryCount: number;
};

// Color palette for categories without colors
const categoryColorPalette = [
  "#4C6FFF", // Blue
  "#9B51E0", // Purple
  "#27AE60", // Green
  "#F2994A", // Orange
  "#EB5757", // Red
  "#2F80ED", // Light Blue
  "#9B59B6", // Light Purple
  "#1ABC9C", // Teal
];

/**
 * Generate a deterministic color for a category name
 */
function generateColorForCategory(name: string): string {
  // Simple hash function to get consistent color for same name
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % categoryColorPalette.length;
  return categoryColorPalette[index];
}

export default function MemoriesScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { notes, refreshNotes } = useApp();
  const [categories, setCategories] = useState<MemoryCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCategoriesFromFirestore = async () => {
    try {
      setLoading(true);
      console.log('📖 MemoriesScreen: Loading categories from Firestore...');
      
      // 1. Get all categories from Firestore
      const categoriesRef = collection(db, 'categories');
      const categoriesSnapshot = await getDocs(categoriesRef);
      console.log('📖 MemoriesScreen: Found', categoriesSnapshot.docs.length, 'categories');
      
      const loadedCategories: MemoryCategory[] = [];
      
      // 2. For each category, get its memory count
      for (const categoryDoc of categoriesSnapshot.docs) {
        const categoryId = categoryDoc.id;
        const categoryData = categoryDoc.data();
        const name = categoryData.name || 'Unknown';
        
        console.log('📖 MemoriesScreen: Processing category:', name, 'ID:', categoryId);
        
        // Resolve color - use existing or generate deterministically
        let color = categoryData.color;
        if (!color) {
          color = generateColorForCategory(name);
        }
        
        // 3. Get memory count from subcollection
        const memoriesRef = collection(db, 'categories', categoryId, 'memories');
        const memoriesSnapshot = await getDocs(memoriesRef);
        const memoryCount = memoriesSnapshot.size;
        
        console.log('📖 MemoriesScreen: Category', name, 'has', memoryCount, 'memories');
        
        // 4. Build MemoryCategory object
        loadedCategories.push({
          id: categoryId,
          name: name,
          color: color,
          memoryCount: memoryCount,
        });
      }
      
      console.log('✅ MemoriesScreen: Loaded', loadedCategories.length, 'categories');
      setCategories(loadedCategories);
    } catch (error) {
      console.error("❌ MemoriesScreen: Error loading categories:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // When screen appears, always reload the categories from Firestore
    const unsubscribe = navigation.addListener('focus', () => {
      loadCategoriesFromFirestore();
      
      // Still handle newCategory param if needed, but reload from Firestore
      if ((route.params as any)?.newCategory) {
        // Clear the param
        (navigation as any).setParams({ newCategory: undefined });
      }
      
      refreshNotes();
    });
    
    // Load on initial mount
    loadCategoriesFromFirestore();
    
    return unsubscribe;
  }, [navigation, route.params, refreshNotes]);

  const handleCategoryPress = (category: MemoryCategory) => {
    (navigation as any).navigate('CategoryNotes', { 
      category: {
        id: category.id,
        name: category.name,
        color: category.color
      }
    });
  };

  const handleAddCategory = () => {
    navigation.navigate('CreateCategory' as never);
  };

  // Get note count for a category (now uses memoryCount from Firestore)
  const getNoteCount = (categoryName: string): number => {
    const cat = categories.find(c => c.name === categoryName);
    return cat?.memoryCount ?? 0;
  };

  const renderCategoryCard = (category: MemoryCategory, index: number) => {
    const noteCount = getNoteCount(category.name);
    const backgroundColor = category.color + '15'; // 15% opacity

    return (
      <View
        key={category.id}
        style={[styles.categoryCard, { backgroundColor, borderLeftColor: category.color }]}
      >
        <TouchableOpacity
          style={styles.categoryHeader}
          onPress={() => handleCategoryPress(category)}
          activeOpacity={0.7}
        >
          <View style={styles.categoryCardContent}>
            <View style={[styles.categoryColorDot, { backgroundColor: category.color }]} />
            <View style={styles.categoryHeaderText}>
              <Text style={styles.categoryName}>{category.name}</Text>
              <Text style={styles.categoryCount}>
                {noteCount} {noteCount === 1 ? 'memory' : 'memories'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Memories</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAddCategory}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="add-circle" size={28} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading categories...</Text>
        </View>
      ) : categories.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="folder-outline" size={64} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>No Categories Yet</Text>
          <Text style={styles.emptySubtitle}>
            Tap the + button to create your first category
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {categories.map(renderCategoryCard)}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: {
    ...Typography.h1,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  addButton: {
    padding: Spacing.xs,
  },
  categoryCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
    borderLeftWidth: 4,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    padding: Spacing.md,
  },
  categoryCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryColorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  categoryHeaderText: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  categoryName: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  categoryCount: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl * 2,
  },
  emptyTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    fontWeight: '600',
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.xxl * 2,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
  },
});

