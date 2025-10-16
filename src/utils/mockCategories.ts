import { Category } from '../types';

export const generateMockCategories = (): Category[] => {
  const now = new Date();
  
  return [
    {
      id: 'work-1',
      name: 'Work',
      color: '#2196F3', // Blue
      createdAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'health-1',
      name: 'Health',
      color: '#4CAF50', // Green
      createdAt: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'personal-1',
      name: 'Personal',
      color: '#9C27B0', // Purple
      createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'shopping-1',
      name: 'Shopping',
      color: '#FF9800', // Orange
      createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
    },
  ];
};
