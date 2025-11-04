import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";

const colors = [
  "#27AE60", "#3498DB", "#9B59B6", "#F39C12", "#E74C3C",
  "#1ABC9C", "#E91E63", "#8D6E63", "#607D8B", "#FDD835",
];

const CreateCategoryScreen = () => {
  const navigation = useNavigation();
  const [name, setName] = useState("");
  const [selectedColor, setSelectedColor] = useState(colors[0]);

  const handleSave = () => {
    if (!name.trim()) {
      return;
    }

    const newCategory = { name: name.trim(), color: selectedColor };
    
    // Navigate back to Memories with the new category
    navigation.navigate('Main' as never, {
      screen: 'Memories',
      params: { newCategory }
    } as never);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.cancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.create}>Create</Text>
          <View style={{ width: 60 }} />
        </View>

        {/* Category Name */}
        <Text style={styles.label}>Category Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter category name"
          placeholderTextColor={Colors.textLight}
          value={name}
          onChangeText={setName}
          autoFocus={true}
          maxLength={50}
        />

        {/* Color Selector */}
        <Text style={styles.label}>Color</Text>
        <View style={styles.colorGrid}>
          {colors.map((color) => (
            <TouchableOpacity
              key={color}
              style={[
                styles.colorCircle,
                { backgroundColor: color },
                selectedColor === color && styles.selectedColor,
              ]}
              onPress={() => setSelectedColor(color)}
              activeOpacity={0.7}
            >
              {selectedColor === color && <Text style={styles.check}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>

        {/* Preview */}
        <Text style={styles.label}>Preview</Text>
        <View
          style={[styles.previewButton, { backgroundColor: selectedColor }]}
        >
          <Text style={styles.previewText}>{name || "Category Name"}</Text>
        </View>

        {/* Save Button */}
        <TouchableOpacity 
          style={[styles.saveButton, !name.trim() && styles.saveButtonDisabled]} 
          onPress={handleSave}
          disabled={!name.trim()}
        >
          <Text style={styles.saveText}>Save</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background || "#F9FAFB",
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  cancel: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 18,
  },
  create: {
    ...Typography.h2,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
  label: {
    ...Typography.h3,
    fontWeight: "600",
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    color: Colors.textPrimary,
  },
  input: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Typography.body,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.textPrimary,
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  colorCircle: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: "center",
    alignItems: "center",
  },
  selectedColor: {
    borderWidth: 3,
    borderColor: Colors.white,
    shadowColor: Colors.shadow,
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 4,
  },
  check: {
    color: Colors.white,
    fontSize: 22,
    fontWeight: "bold",
  },
  previewButton: {
    height: 50,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.sm,
  },
  previewText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "600",
  },
  saveButton: {
    backgroundColor: Colors.primary || "#A259FF",
    borderRadius: BorderRadius.md,
    alignItems: "center",
    paddingVertical: Spacing.md,
    marginTop: Spacing.xl,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: "700",
  },
});

export default CreateCategoryScreen;

