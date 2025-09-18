import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from "react-native";
import Feather from "react-native-vector-icons/Feather";
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";

const MunicipalitySettings = () => {
  const { user, logout } = useUser();
  const [notifications, setNotifications] = useState(true);
  const [autoAssign, setAutoAssign] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", style: "destructive", onPress: logout },
      ]
    );
  };

  const settingSections = [
    {
      title: "Profile Information",
      items: [
        { icon: "user", label: "Edit Profile", action: () => {} },
        { icon: "lock", label: "Change Password", action: () => {} },
        { icon: "mail", label: "Update Email", action: () => {} },
      ],
    },
    {
      title: "Municipality Settings",
      items: [
        { icon: "users", label: "Manage Departments", action: () => {} },
        { icon: "map", label: "Update Boundaries", action: () => {} },
        { icon: "settings", label: "System Configuration", action: () => {} },
      ],
    },
    {
      title: "Reports & Analytics",
      items: [
        { icon: "bar-chart-2", label: "Generate Reports", action: () => {} },
        { icon: "download", label: "Export Data", action: () => {} },
        { icon: "calendar", label: "Schedule Reports", action: () => {} },
      ],
    },
    {
      title: "Support & Help",
      items: [
        { icon: "help-circle", label: "Help Center", action: () => {} },
        { icon: "phone", label: "Contact Support", action: () => {} },
        { icon: "info", label: "About System", action: () => {} },
      ],
    },
  ];

  return (
    <GradientBackground>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Municipality Administration</Text>
        </View>

        {/* User Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileIcon}>
            <Feather name="user" size={40} color="#FF9933" />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name}</Text>
            <Text style={styles.profileRole}>Municipality Administrator</Text>
            <Text style={styles.profileMunicipality}>{user?.municipality}</Text>
          </View>
          <TouchableOpacity style={styles.editButton}>
            <Feather name="edit-2" size={20} color="#FF9933" />
          </TouchableOpacity>
        </View>

        {/* Notification Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notification Preferences</Text>
          <View style={styles.settingCard}>
            <View style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Feather name="bell" size={20} color="#666" />
                <Text style={styles.settingLabel}>Push Notifications</Text>
              </View>
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ false: "#ddd", true: "#FF9933" }}
                thumbColor="#fff"
              />
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Feather name="mail" size={20} color="#666" />
                <Text style={styles.settingLabel}>Email Alerts</Text>
              </View>
              <Switch
                value={emailAlerts}
                onValueChange={setEmailAlerts}
                trackColor={{ false: "#ddd", true: "#FF9933" }}
                thumbColor="#fff"
              />
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Feather name="message-square" size={20} color="#666" />
                <Text style={styles.settingLabel}>SMS Alerts</Text>
              </View>
              <Switch
                value={smsAlerts}
                onValueChange={setSmsAlerts}
                trackColor={{ false: "#ddd", true: "#FF9933" }}
                thumbColor="#fff"
              />
            </View>
          </View>
        </View>

        {/* System Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>System Settings</Text>
          <View style={styles.settingCard}>
            <View style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Feather name="zap" size={20} color="#666" />
                <Text style={styles.settingLabel}>Auto-assign Issues</Text>
              </View>
              <Switch
                value={autoAssign}
                onValueChange={setAutoAssign}
                trackColor={{ false: "#ddd", true: "#FF9933" }}
                thumbColor="#fff"
              />
            </View>
          </View>
        </View>

        {/* Settings Sections */}
        {settingSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.settingCard}>
              {section.items.map((item, itemIndex) => (
                <TouchableOpacity
                  key={itemIndex}
                  style={[
                    styles.settingItem,
                    itemIndex === section.items.length - 1 && styles.lastSettingItem
                  ]}
                  onPress={item.action}
                >
                  <View style={styles.settingLeft}>
                    <Feather name={item.icon} size={20} color="#666" />
                    <Text style={styles.settingLabel}>{item.label}</Text>
                  </View>
                  <Feather name="chevron-right" size={20} color="#ccc" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Quick Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Statistics</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>4</Text>
              <Text style={styles.statLabel}>Departments</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>40</Text>
              <Text style={styles.statLabel}>Field Workers</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>225</Text>
              <Text style={styles.statLabel}>Total Issues</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>163</Text>
              <Text style={styles.statLabel}>Resolved</Text>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Feather name="log-out" size={20} color="#F44336" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* App Version */}
        <View style={styles.footer}>
          <Text style={styles.versionText}>Jharkhand Municipality System v1.0.0</Text>
          <Text style={styles.copyrightText}>© 2024 Government of Jharkhand</Text>
        </View>
      </ScrollView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    marginBottom: 20,
    marginTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#003366",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  profileCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#FF9933",
    marginRight: 15,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#003366",
  },
  profileRole: {
    fontSize: 14,
    color: "#FF9933",
    marginTop: 2,
  },
  profileMunicipality: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  editButton: {
    padding: 10,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#003366",
    marginBottom: 10,
  },
  settingCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  lastSettingItem: {
    borderBottomWidth: 0,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    color: "#333",
    marginLeft: 15,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 15,
    width: "48%",
    alignItems: "center",
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FF9933",
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 5,
  },
  logoutButton: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F44336",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logoutText: {
    fontSize: 16,
    color: "#F44336",
    fontWeight: "600",
    marginLeft: 10,
  },
  footer: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  versionText: {
    fontSize: 12,
    color: "#666",
    marginBottom: 5,
  },
  copyrightText: {
    fontSize: 10,
    color: "#999",
  },
});

export default MunicipalitySettings;
