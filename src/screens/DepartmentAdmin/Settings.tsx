import React from "react";
import { View, Text, StyleSheet } from "react-native";
import GradientBackground from "../../components/GradientBackground";

const DepartmentSettings = () => {
  return (
    <GradientBackground>
      <View style={styles.container}>
        <Text style={styles.title}>Department Settings</Text>
        <Text style={styles.subtitle}>Configure Department Preferences</Text>
      </View>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#003366",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
});

export default DepartmentSettings;
