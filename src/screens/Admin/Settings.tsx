import React, { useState, useEffect } from "react";
import { View, Text, Switch, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { Picker } from "@react-native-picker/picker";
import GradientBackground from "../../components/GradientBackground";
import api from "../../services/api";

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [multilingual, setMultilingual] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [autoSync, setAutoSync] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState("light");

  // Fetch settings from the mock API on component load
  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await api.get("/admin/settings");
        const fetchedSettings = res.data;
        setMultilingual(fetchedSettings.multilingual);
        setPushNotifications(fetchedSettings.pushNotifications);
        setAutoSync(fetchedSettings.autoSync);
        setSelectedTheme(fetchedSettings.selectedTheme);
      } catch (error) {
        console.error("Failed to fetch settings:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  // Function to save all settings to the mock API
  async function saveSettings(updatedSettings: any) {
    try {
      await api.put("/admin/settings", updatedSettings);
      Alert.alert("Success", "Settings saved successfully!");
    } catch (error) {
      Alert.alert("Error", "Failed to save settings.");
    }
  }

  // Individual handlers for each setting that call the save function
  const handleMultilingualChange = (value: boolean) => {
    setMultilingual(value);
    saveSettings({ multilingual: value, pushNotifications, autoSync, selectedTheme });
  };

  const handleNotificationsChange = (value: boolean) => {
    setPushNotifications(value);
    saveSettings({ multilingual, pushNotifications: value, autoSync, selectedTheme });
  };

  const handleAutoSyncChange = (value: boolean) => {
    setAutoSync(value);
    saveSettings({ multilingual, pushNotifications, autoSync: value, selectedTheme });
  };

  const handleThemeChange = (value: string) => {
    setSelectedTheme(value);
    saveSettings({ multilingual, pushNotifications, autoSync, selectedTheme: value });
  };

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Text style={styles.h1}>⚙️ System Settings</Text>

        {/* Multilingual Support */}
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Enable Multilingual Support</Text>
            <Switch value={multilingual} onValueChange={handleMultilingualChange} />
          </View>
        </View>

        {/* Notification Settings */}
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Push Notifications</Text>
            <Switch
              value={pushNotifications}
              onValueChange={handleNotificationsChange}
            />
          </View>
          <Text style={styles.description}>
            Get alerts for complaint status updates and new assignments.
          </Text>
        </View>

        {/* Theme Selection */}
        <View style={styles.card}>
          <Text style={styles.label}>App Theme</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={selectedTheme}
              onValueChange={handleThemeChange}
              style={styles.picker}
            >
              <Picker.Item label="Light" value="light" />
              <Picker.Item label="Dark" value="dark" />
            </Picker>
          </View>
          <Text style={styles.description}>
            Changes the visual style of the application.
          </Text>
        </View>

        {/* Data Sync Settings */}
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Automatic Data Sync</Text>
            <Switch value={autoSync} onValueChange={handleAutoSyncChange} />
          </View>
          <Text style={styles.description}>
            Automatically fetch the latest complaint data in the background.
          </Text>
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#fff',
    fontSize: 16,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  h1: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    color: "#fff",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  description: {
    fontSize: 12,
    color: "#888",
    marginTop: 5,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    marginTop: 8,
    overflow: "hidden",
  },
  picker: {
    height: 40,
    width: "100%",
  },
});