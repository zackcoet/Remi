import React, { useState } from "react";
import { SafeAreaView, Text, View, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import AddCategoryModal from "../components/AddCategoryModal";
import { useApp } from "../context/AppContext";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";
import { Category } from "../types";

export default function MemoriesScreen() {
  const navigation = useNavigation();
  const { addCategory, categories } = useApp();
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);

  const handleAddCategory = async (name: string, color: string) => {
    try {
      await addCategory(name, color);
    } catch (error) {
      console.error('Error adding category:', error);
      throw error;
    }
  };

  const handleCategoryPress = (category: Category) => {
    navigation.navigate('CategoryNotes' as never, { category } as never);
  };

  const renderCategoryCard = (category: Category) => {
    return (
      <TouchableOpacity
        key={category.id}
        style={[styles.categoryCard, { backgroundColor: category.color + '15', borderLeftColor: category.color }]}
        onPress={() => handleCategoryPress(category)}
        activeOpacity={0.7}
      >
        <View style={styles.categoryCardContent}>
          <View style={[styles.categoryColorDot, { backgroundColor: category.color }]} />
          <Text style={styles.categoryName}>{category.name}</Text>
        </View>
        <Ionicons 
          name="chevron-forward" 
          size={20} 
          color={Colors.textSecondary} 
        />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Memories</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddCategoryModal(true)}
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

      <AddCategoryModal
        visible={showAddCategoryModal}
        onClose={() => setShowAddCategoryModal(false)}
        onSave={handleAddCategory}
      />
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
    paddingHorizontal: 24,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  addButton: {
    padding: Spacing.sm,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: Spacing.xl,
  },
  categoriesList: {
    gap: Spacing.md,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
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
    marginRight: Spacing.sm,
  },
  categoryName: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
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

