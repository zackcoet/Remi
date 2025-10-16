import { FirebaseService } from './firebaseService';
import { Category } from '../types';

const PRESET_CATEGORIES = [
  { name: "Work", color: "#3B82F6" },
  { name: "Personal", color: "#8B5CF6" },
  { name: "Health", color: "#10B981" },
  { name: "Ideas", color: "#F59E0B" },
  { name: "Shopping", color: "#EF4444" }
];

export class CategorySeedService {
  static async seedPresetCategories(): Promise<Category[]> {
    try {
      // Check if categories already exist
      const existingCategories = await FirebaseService.getCategories();
      
      if (existingCategories.length > 0) {
        console.log('Categories already exist, skipping seed');
        return existingCategories;
      }

      console.log('Seeding preset categories...');
      const seededCategories: Category[] = [];

      // Create each preset category
      for (const preset of PRESET_CATEGORIES) {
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
