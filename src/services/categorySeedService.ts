import { FirebaseService } from './firebaseService';
import { Category } from '../types';

const PRESET_CATEGORIES = [
  { name: "Family", color: "#10B981" },
  { name: "Friends", color: "#3B82F6" },
  { name: "Work", color: "#8B5CF6" },
  { name: "Kids", color: "#F59E0B" },
  { name: "Activities", color: "#EC4899" },
  { name: "Ideas", color: "#06B6D4" },
  { name: "Finances", color: "#14B8A6" }
];

export class CategorySeedService {
  static async seedPresetCategories(): Promise<Category[]> {
    try {
      // Get existing categories
      const existingCategories = await FirebaseService.getCategories();
      const existingNames = existingCategories.map(c => c.name.toLowerCase());
      
      console.log('Seeding preset categories...');
      const seededCategories: Category[] = [...existingCategories];

      // Create each preset category if it doesn't exist
      for (const preset of PRESET_CATEGORIES) {
        if (existingNames.includes(preset.name.toLowerCase())) {
          console.log(`Category "${preset.name}" already exists, skipping`);
          continue;
        }
        
        try {
          const categoryId = await FirebaseService.addCategory(preset);
          const category: Category = {
            id: categoryId,
            name: preset.name,
            color: preset.color,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          seededCategories.push(category);
          console.log(`✅ Seeded category: ${preset.name}`);
        } catch (error) {
          console.error(`Error seeding category ${preset.name}:`, error);
        }
      }

      console.log(`Successfully seeded ${seededCategories.length} categories`);
      return seededCategories;
    } catch (error) {
      console.error('Error seeding preset categories:', error);
      throw error;
    }
  }

  static async ensureCategoriesExist(): Promise<Category[]> {
    try {
      let categories = await FirebaseService.getCategories();
      
      if (categories.length === 0) {
        console.log('No categories found, seeding preset categories...');
        categories = await this.seedPresetCategories();
      }
      
      return categories;
    } catch (error) {
      console.error('Error ensuring categories exist:', error);
      // Return empty array if there's an error
      return [];
    }
  }
}
