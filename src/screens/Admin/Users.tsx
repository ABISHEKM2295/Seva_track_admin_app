import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  Pressable,
} from "react-native";
import GradientBackground from "../../components/GradientBackground";
import { Picker } from "@react-native-picker/picker";
import { store } from "../../services/dataStore"; // Import the data store

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  works: string[];
}

interface Complaint {
  _id: string;
  title: string;
  assignedTo?: string;
}

const roles = [
  "Commissioner",
  "Deputy Commissioner (Works)",
  "Deputy Commissioner (Health)",
  "Regional Deputy Commissioner (North)",
  "Zonal Officer",
  "Assistant Engineer",
  "Junior Engineer",
  "Health Officer",
  "Law Officer",
  "Vigilance Officer",
];

export default function Users() {
  const [users, setUsers] = useState<User[]>(store.getUsers());
  const [complaints, setComplaints] = useState<Complaint[]>(store.getComplaints());
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    role: roles[0],
  });
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedUserForAssignment, setSelectedUserForAssignment] =
    useState<User | null>(null);

  function refresh() {
    setUsers(store.getUsers());
    setComplaints(store.getComplaints());
  }

  function assignRole(id: string, role: string) {
    store.updateUserRole(id, role);
    refresh();
  }

  function addUser() {
    if (!newUser.name || !newUser.email) {
      Alert.alert("Error", "Name and email are required.");
      return;
    }
    const newId = `u${Date.now()}`;
    const userToAdd: User = {
      _id: newId,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      works: [],
    };
    store.addUser(userToAdd);
    refresh();
    setNewUser({ name: "", email: "", role: roles[0] }); // Reset form
    Alert.alert("Success", `${userToAdd.name} added as ${userToAdd.role}`);
  }

  function openAssignModal(user: User) {
    setSelectedUserForAssignment(user);
    setModalVisible(true);
  }

  function assignComplaintToUser(complaintId: string) {
    if (selectedUserForAssignment) {
      store.assignComplaint(complaintId, selectedUserForAssignment._id);
      Alert.alert(
        "Success",
        `Complaint assigned to ${selectedUserForAssignment.name}`
      );
      setModalVisible(false);
      refresh();
    }
  }

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Text style={styles.h1}>👥 User Management</Text>

        {/* Add User Form */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Add New User</Text>
          <TextInput
            placeholder="Name"
            value={newUser.name}
            onChangeText={(t) => setNewUser({ ...newUser, name: t })}
            style={styles.input}
          />
          <TextInput
            placeholder="Email"
            value={newUser.email}
            onChangeText={(t) => setNewUser({ ...newUser, email: t })}
            style={styles.input}
          />
          <Picker
            selectedValue={newUser.role}
            onValueChange={(val) => setNewUser({ ...newUser, role: val })}
          >
            {roles.map((r) => (
              <Picker.Item key={r} label={r} value={r} />
            ))}
          </Picker>
          <TouchableOpacity style={styles.addBtn} onPress={addUser}>
            <Text style={styles.addBtnText}>Add User</Text>
          </TouchableOpacity>
        </View>

        {/* Users List */}
        <FlatList
          data={users}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <View style={styles.userCard}>
              <Text style={styles.userName}>{item.name}</Text>
              <Text style={styles.userEmail}>{item.email}</Text>
              <Picker
                selectedValue={item.role}
                onValueChange={(val) => assignRole(item._id, val)}
              >
                {roles.map((r) => (
                  <Picker.Item key={r} label={r} value={r} />
                ))}
              </Picker>
              <TouchableOpacity
                style={styles.assignBtn}
                onPress={() => openAssignModal(item)}
              >
                <Text style={{ color: "#fff" }}>Assign Complaint</Text>
              </TouchableOpacity>
            </View>
          )}
        />

        {/* Modal for Assigning Complaints */}
        <Modal visible={modalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>
                Assign Complaint to {selectedUserForAssignment?.name}
              </Text>
              <FlatList
                data={complaints.filter((c) => !c.assignedTo)}
                keyExtractor={(c) => c._id}
                renderItem={({ item }) => (
                  <Pressable
                    style={styles.complaintItem}
                    onPress={() => assignComplaintToUser(item._id)}
                  >
                    <Text>{item.title}</Text>
                  </Pressable>
                )}
              />
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={{ color: "#fff" }}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12 },
  h1: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
    color: "#fff",
  },
  card: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  sectionTitle: { fontWeight: "700", marginBottom: 8, fontSize: 16 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  addBtn: {
    backgroundColor: "#007AFF",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  addBtnText: { color: "#fff", fontWeight: "600" },
  userCard: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  userName: { fontWeight: "700", fontSize: 16 },
  userEmail: { color: "#666", marginBottom: 8 },
  assignBtn: {
    backgroundColor: "#34c759",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBox: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 10,
    width: "80%",
    maxHeight: "70%",
  },
  modalTitle: { fontSize: 18, fontWeight: "700", marginBottom: 10 },
  complaintItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderColor: "#ddd",
  },
  closeBtn: {
    backgroundColor: "#ff3b30",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
});
