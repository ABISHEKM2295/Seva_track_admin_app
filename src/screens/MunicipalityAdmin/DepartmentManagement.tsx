import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert } from "react-native";
import Feather from "react-native-vector-icons/Feather";
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";

interface DepartmentData {
  id: string;
  name: string;
  type: string;
  adminName: string;
  adminEmail: string;
  fieldWorkers: number;
  activeIssues: number;
  resolvedIssues: number;
  color: string;
}

const DepartmentManagement = () => {
  const { user } = useUser();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDepartment, setNewDepartment] = useState({
    name: "",
    adminName: "",
    adminEmail: "",
  });

  const [departments, setDepartments] = useState<DepartmentData[]>([
    {
      id: "1",
      name: "Water Department",
      type: "water",
      adminName: "Rajesh Kumar",
      adminEmail: "rajesh.water@ranchi.gov.in",
      fieldWorkers: 8,
      activeIssues: 13,
      resolvedIssues: 32,
      color: "#2196F3",
    },
    {
      id: "2",
      name: "Drainage Department",
      type: "drainage",
      adminName: "Priya Singh",
      adminEmail: "priya.drainage@ranchi.gov.in",
      fieldWorkers: 6,
      activeIssues: 13,
      resolvedIssues: 25,
      color: "#4CAF50",
    },
    {
      id: "3",
      name: "Electrical Department",
      type: "electrical",
      adminName: "Amit Sharma",
      adminEmail: "amit.electrical@ranchi.gov.in",
      fieldWorkers: 10,
      activeIssues: 12,
      resolvedIssues: 40,
      color: "#FF9800",
    },
    {
      id: "4",
      name: "Road Department",
      type: "road",
      adminName: "Sunita Devi",
      adminEmail: "sunita.road@ranchi.gov.in",
      fieldWorkers: 12,
      activeIssues: 19,
      resolvedIssues: 48,
      color: "#F44336",
    },
  ]);

  const getDepartmentIcon = (type: string) => {
    switch (type) {
      case "water": return "droplet";
      case "drainage": return "layers";
      case "electrical": return "zap";
      case "road": return "truck";
      default: return "more-horizontal";
    }
  };

  const handleAddDepartment = () => {
    if (!newDepartment.name || !newDepartment.adminName || !newDepartment.adminEmail) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    const department: DepartmentData = {
      id: Date.now().toString(),
      name: newDepartment.name,
      type: newDepartment.name.toLowerCase().replace(" department", ""),
      adminName: newDepartment.adminName,
      adminEmail: newDepartment.adminEmail,
      fieldWorkers: 0,
      activeIssues: 0,
      resolvedIssues: 0,
      color: "#607D8B",
    };

    setDepartments([...departments, department]);
    setNewDepartment({ name: "", adminName: "", adminEmail: "" });
    setShowAddModal(false);
    Alert.alert("Success", "Department added successfully!");
  };

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Department Management</Text>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => setShowAddModal(true)}
          >
            <Feather name="plus" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.departmentsList}>
          {departments.map((dept) => (
            <View key={dept.id} style={styles.departmentCard}>
              <View style={styles.departmentHeader}>
                <View style={[styles.departmentIcon, { backgroundColor: dept.color }]}>
                  <Feather name={getDepartmentIcon(dept.type)} size={24} color="#fff" />
                </View>
                <View style={styles.departmentInfo}>
                  <Text style={styles.departmentName}>{dept.name}</Text>
                  <Text style={styles.adminName}>Admin: {dept.adminName}</Text>
                  <Text style={styles.adminEmail}>{dept.adminEmail}</Text>
                </View>
                <TouchableOpacity style={styles.moreButton}>
                  <Feather name="more-vertical" size={20} color="#666" />
                </TouchableOpacity>
              </View>

              <View style={styles.departmentStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{dept.fieldWorkers}</Text>
                  <Text style={styles.statLabel}>Field Workers</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statNumber, { color: "#FF9800" }]}>{dept.activeIssues}</Text>
                  <Text style={styles.statLabel}>Active Issues</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statNumber, { color: "#4CAF50" }]}>{dept.resolvedIssues}</Text>
                  <Text style={styles.statLabel}>Resolved</Text>
                </View>
              </View>

              <View style={styles.actionButtons}>
                <TouchableOpacity style={[styles.actionButton, { backgroundColor: "#2196F3" }]}>
                  <Feather name="users" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Manage Staff</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, { backgroundColor: "#4CAF50" }]}>
                  <Feather name="eye" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>View Issues</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>

        <Modal
          visible={showAddModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowAddModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add New Department</Text>
                <TouchableOpacity onPress={() => setShowAddModal(false)}>
                  <Feather name="x" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.input}
                placeholder="Department Name"
                value={newDepartment.name}
                onChangeText={(text) => setNewDepartment({ ...newDepartment, name: text })}
              />

              <TextInput
                style={styles.input}
                placeholder="Admin Name"
                value={newDepartment.adminName}
                onChangeText={(text) => setNewDepartment({ ...newDepartment, adminName: text })}
              />

              <TextInput
                style={styles.input}
                placeholder="Admin Email"
                value={newDepartment.adminEmail}
                onChangeText={(text) => setNewDepartment({ ...newDepartment, adminEmail: text })}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setShowAddModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalButton, styles.addButtonModal]}
                  onPress={handleAddDepartment}
                >
                  <Text style={styles.addButtonText}>Add Department</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#003366",
  },
  addButton: {
    backgroundColor: "#FF9933",
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  departmentsList: {
    flex: 1,
  },
  departmentCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  departmentHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  departmentIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  departmentInfo: {
    flex: 1,
  },
  departmentName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#003366",
  },
  adminName: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  adminEmail: {
    fontSize: 12,
    color: "#999",
    marginTop: 1,
  },
  moreButton: {
    padding: 5,
  },
  departmentStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 15,
    paddingVertical: 10,
    backgroundColor: "#f8f9fa",
    borderRadius: 10,
  },
  statItem: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#003366",
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 8,
    flex: 0.48,
    justifyContent: "center",
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    width: "90%",
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#003366",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  modalButton: {
    flex: 0.48,
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#f0f0f0",
  },
  cancelButtonText: {
    color: "#666",
    fontWeight: "600",
  },
  addButtonModal: {
    backgroundColor: "#FF9933",
  },
  addButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
});

export default DepartmentManagement;
