import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { useNavigation, useIsFocused } from "@react-navigation/native";
import Feather from "react-native-vector-icons/Feather";
import { logout } from "../../services/auth";
import { store } from "../../services/dataStore";
import GradientBackground from "../../components/GradientBackground";

export default function DashboardScreen() {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const [stats, setStats] = useState({
    totalComplaints: 0,
    pendingComplaints: 0,
    totalUsers: 0,
  });

  // Fetch and update dashboard stats when the screen is focused
  useEffect(() => {
    if (isFocused) {
      const complaints = store.getComplaints();
      const users = store.getUsers();

      const totalComplaints = complaints.length;
      const pendingComplaints = complaints.filter(
        (c) => c.status === "pending"
      ).length;
      const totalUsers = users.length;

      setStats({
        totalComplaints,
        pendingComplaints,
        totalUsers,
      });
    }
  }, [isFocused]);

  const handleLogout = async () => {
    await logout();
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.welcomeText}>👋 Hello, Admin</Text>
          <Text style={styles.subtitle}>Dashboard Overview</Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statsCard}>
            <Feather name="file-text" size={32} color="#007AFF" />
            <Text style={styles.statsCount}>{stats.totalComplaints}</Text>
            <Text style={styles.statsLabel}>Total Complaints</Text>
          </View>

          <View style={styles.statsCard}>
            <Feather name="alert-circle" size={32} color="#FF9500" />
            <Text style={styles.statsCount}>{stats.pendingComplaints}</Text>
            <Text style={styles.statsLabel}>Pending</Text>
          </View>

          <View style={styles.statsCard}>
            <Feather name="users" size={32} color="#34C759" />
            <Text style={styles.statsCount}>{stats.totalUsers}</Text>
            <Text style={styles.statsLabel}>Total Users</Text>
          </View>
        </View>

        <View style={styles.menuContainer}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate("Complaints")}
          >
            <Feather name="list" size={24} color="#007AFF" />
            <Text style={styles.menuText}>All Complaints</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate("Reports")}
          >
            <Feather name="bar-chart-2" size={24} color="#5ac8fa" />
            <Text style={styles.menuText}>Reports</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate("Users")}
          >
            <Feather name="user-plus" size={24} color="#34c759" />
            <Text style={styles.menuText}>User Management</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate("AuditLogs")}
          >
            <Feather name="archive" size={24} color="#5856d6" />
            <Text style={styles.menuText}>Audit Logs</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate("Settings")}
          >
            <Feather name="settings" size={24} color="#ff2d55" />
            <Text style={styles.menuText}>Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
            <Feather name="log-out" size={24} color="#ff3b30" />
            <Text style={styles.menuText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: "center",
  },
  header: {
    padding: 20,
    backgroundColor: "#fff",
    borderRadius: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    marginBottom: 20,
    width: "100%",
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginTop: 5,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 10,
    marginBottom: 20,
    width: "100%",
  },
  statsCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    width: "30%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  statsCount: {
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 10,
    color: "#333",
  },
  statsLabel: {
    fontSize: 12,
    color: "#888",
    textAlign: "center",
  },
  menuContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    width: "100%",
  },
  menuItem: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    width: "47%",
    marginBottom: 15,
    minHeight: 120,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  menuText: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 10,
    color: "#333",
    textAlign: "center",
  },
});