import React from "react";
import { SafeAreaView, Text } from "react-native";

export default function RemindersScreen() {
  return (
    <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: 22, fontWeight: "600" }}>Reminders</Text>
    </SafeAreaView>
  );
}

