import React, { useState, useEffect } from "react";
import { SafeAreaView, Text, View, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";
import { useApp } from "../context/AppContext";

const defaultCategories = [
  { name: "Work", color: "#4C6FFF" },
  { name: "Personal", color: "#9B51E0" },
  { name: "Health", color: "#27AE60" },
  { name: "Ideas", color: "#F2994A" },
  { name: "Travel", color: "#EB5757" },
];

export default function MemoriesScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { notes, refreshNotes } = useApp();
  const [categories, setCategories] = useState(defaultCategories);

  useEffect(() => {
    // Listen for new category from CreateCategoryScreen and refresh notes
    const unsubscribe = navigation.addListener('focus', () => {
      if (route.params?.newCategory) {
        const newCategory = route.params.newCategory as { name: string; color: string };
        
        // Check if category name already exists and add it
        setCategories(prevCategories => {
          if (!prevCategories.some(cat => cat.name.toLowerCase() === newCategory.name.toLowerCase())) {
            return [...prevCategories, newCategory];
          }
          return prevCategories;
        });
        
        // Clear the param
        navigation.setParams({ newCategory: undefined } as never);
      }
      refreshNotes();
    });
    return unsubscribe;
  }, [navigation, route.params, refreshNotes]);

  const handleCategoryPress = (category: { name: string; color: string }) => {
    navigation.navigate('CategoryNotes' as never, { category } as never);
  };

  const handleAddCategory = () => {
    navigation.navigate('CreateCategory' as never);
  };

  // Get note count for a category
  const getNoteCount = (categoryName: string): number => {
    return notes.filter(note => note.category === categoryName).length;
  };

  const renderCategoryCard = (category: { name: string; color: string }, index: number) => {
    const noteCount = getNoteCount(category.name);
    const backgroundColor = category.color + '15'; // 15% opacity

    return (
      <View
        key={category.name}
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

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {categories.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="folder-outline" size={64} color={Colors.textLight} />
              <Text style={styles.emptyTitle}>No Categories Yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap the + button to create your first category
              </Text>
            </View>
          ) : (
            <View style={styles.categoriesList}>
              {categories.map(renderCategoryCard)}
            </View>
          )}
        </View>
      </ScrollView>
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
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  categoriesList: {
    gap: Spacing.md,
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
    justifyContent: 'space-between',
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
});

