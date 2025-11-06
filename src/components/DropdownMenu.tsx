import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Colors, Spacing, Typography } from '../constants/colors';

interface DropdownMenuProps {
  visible: boolean;
  onClose: () => void;
}

const DropdownMenu = ({ visible, onClose }: DropdownMenuProps) => {
  const navigation = useNavigation();

  const menuItems = [
    { 
      label: 'Profile', 
      icon: 'person-outline', 
      onPress: () => {
        onClose();
        // Navigate to Profile tab - Main is the TabNavigator
        (navigation as any).navigate('Main', { screen: 'Profile' });
      }
    },
    { 
      label: 'Settings', 
      icon: 'settings-outline', 
      onPress: () => {
        onClose();
        // Navigate to Profile tab (where settings are)
        try {
          (navigation as any).navigate('Main', { screen: 'Profile' });
        } catch {
          navigation.navigate('SetReminder' as never);
        }
      }
    },
    { 
      label: 'Notifications', 
      icon: 'notifications-outline', 
      onPress: () => {
        onClose();
        // Navigate to Profile tab
        try {
          (navigation as any).navigate('Main', { screen: 'Profile' });
        } catch {
          navigation.navigate('SetReminder' as never);
        }
      }
    },
    { 
      label: 'Help & Support', 
      icon: 'help-circle-outline', 
      onPress: () => {
        onClose();
        // Navigate to Help & Support screen
      }
    },
    { 
      label: 'Sign Out', 
      icon: 'log-out-outline', 
      onPress: () => {
        onClose();
        // Handle sign out
      }
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity 
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.menuContainer}>
          <TouchableOpacity 
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.menu}>
              <View style={styles.header}>
                <Text style={styles.headerTitle}>Menu</Text>
              </View>
              {menuItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.menuItem}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <Ionicons name={item.icon as any} size={24} color={Colors.textPrimary} />
                  <Text style={styles.menuItemText}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    paddingTop: 60,
    paddingLeft: 20,
  },
  menuContainer: {
    alignItems: 'flex-start',
  },
  menu: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    minWidth: 280,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: '#F5F5F5',
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuItemText: {
    ...Typography.body,
    color: Colors.textPrimary,
    marginLeft: Spacing.md,
    flex: 1,
    fontWeight: '500',
  },
});

export default DropdownMenu;

