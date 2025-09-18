import React from "react";
import { View, Text, StyleSheet, Alert, TouchableOpacity } from "react-native";
import GradientBackground from "../../components/GradientBackground";
import api from "../../services/api"; // This now points to the new api.ts

export default function Reports() {
  // Function to simulate a successful CSV export
  async function exportComplaintsCSV() {
    try {
      // The `api.post` call will now be handled by the mock API
      const res = await api.post("/admin/export/csv", {}, { responseType: "text" });
      Alert.alert(
        "Export Successful",
        `All complaints CSV report generated.\nSize: ${res.data.length} characters`
      );
    } catch (err) {
      Alert.alert(
        "Error",
        "Could not export. Please check the mock API service."
      );
    }
  }

  // New function to generate a report for pending complaints
  async function generatePendingReport() {
    try {
      const res = await api.get("/admin/complaints");
      const complaints = res.data.data;
      const pending = complaints.filter((c) => c.status === "pending");
      const pendingCount = pending.length;
      let reportText = `Pending Complaints: ${pendingCount}\n\n`;

      if (pendingCount > 0) {
        pending.forEach((c) => {
          reportText += `• ${c.title} (Priority: ${c.priority})\n`;
        });
        Alert.alert("Pending Complaints Report", reportText);
      } else {
        Alert.alert("Pending Complaints Report", "No pending complaints found.");
      }
    } catch (error) {
      Alert.alert("Error", "Could not fetch complaints data.");
    }
  }

  // New function to generate a workload report for each user
  async function generateWorkloadReport() {
    try {
      const usersRes = await api.get("/admin/users");
      const complaintsRes = await api.get("/admin/complaints");
      const users = usersRes.data.data;
      const complaints = complaintsRes.data.data;

      let reportText = "Assigned Workload per User:\n\n";

      users.forEach((u) => {
        const workloadCount = complaints.filter(c => c.assignedTo === u._id).length;
        reportText += `• ${u.name} (${u.role}): ${workloadCount} assigned work(s)\n`;
      });
      
      Alert.alert("Workload Report", reportText);

    } catch (error) {
      Alert.alert("Error", "Could not fetch user or complaints data.");
    }
  }

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Text style={styles.h1}>📊 Reports & Analytics</Text>

        <TouchableOpacity style={styles.button} onPress={exportComplaintsCSV}>
          <Text style={styles.buttonText}>Export All Complaints (CSV)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={generatePendingReport}
        >
          <Text style={styles.secondaryButtonText}>
            Generate Pending Complaints Report
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={generateWorkloadReport}
        >
          <Text style={styles.secondaryButtonText}>
            Generate Workload Report
          </Text>
        </TouchableOpacity>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
  },
  h1: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    color: "#fff",
    marginBottom: 30,
  },
  button: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: "#007AFF", // Primary blue color
    marginBottom: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  secondaryButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#007AFF",
  },
  secondaryButtonText: {
    color: "#007AFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});