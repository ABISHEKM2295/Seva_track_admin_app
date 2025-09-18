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
import { useIsFocused } from "@react-navigation/native";
import GradientBackground from "../../components/GradientBackground";
import { Picker } from "@react-native-picker/picker";
import { store } from "../../services/dataStore";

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
  status: string;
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

export default function UserManagementScreen() {
  const isFocused = useIsFocused();
  const [users, setUsers] = useState<User[]>(store.getUsers());
  const [complaints, setComplaints] = useState<Complaint[]>(store.getComplaints());
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    role: roles[0],
  });
  const [reassignModalVisible, setReassignModalVisible] = useState(false);
  const [completionModalVisible, setCompletionModalVisible] = useState(false);
  const [selectedUserForAssignment, setSelectedUserForAssignment] =
    useState<User | null>(null);
  const [selectedComplaintIdForCompletion, setSelectedComplaintIdForCompletion] = useState<string | null>(null);

  useEffect(() => {
    if (isFocused) {
      refresh();
    }
  }, [isFocused]);

  function refresh() {
    setUsers(store.getUsers());
    setComplaints(store.getComplaints());
  }

  function assignRole(id: string, role: string) {
    setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, role } : u)));
  }

  function addUser() {
    if (!newUser.name || !newUser.email) {
      Alert.alert("Error", "Name and email are required.");
      return;
    }
    const newId = `u${Date.now()}`;
    const userToAdd = {
      _id: newId,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      works: [],
    };
    
    store.addUser(userToAdd);
    setUsers(store.getUsers());
    
    setNewUser({ name: "", email: "", role: roles[0] });
    Alert.alert("Success", `${newUser.name} added as ${newUser.role}`);
  }

  function openReassignModal(user: User) {
    setSelectedUserForAssignment(user);
    setReassignModalVisible(true);
  }

  function assignWork(complaintTitle: string) {
    if (selectedUserForAssignment) {
      const complaintToAssign = complaints.find(c => c.title === complaintTitle);
      if (complaintToAssign) {
          const { users: updatedUsers, complaints: updatedComplaints } = store.reassignComplaint(
              complaintToAssign._id,
              selectedUserForAssignment._id
          );
          setUsers(updatedUsers);
          setComplaints(updatedComplaints);
          Alert.alert(
              "Work Assigned",
              `Assigned "${complaintTitle}" to ${selectedUserForAssignment.name}.`
          );
      }
    }
    setReassignModalVisible(false);
  }

  // NEW: Handle completion of a complaint
  function handleComplaintCompletion() {
      if (selectedComplaintIdForCompletion) {
          const completionPhotoUrl = store.getRandomCompletionImage();
          store.updateComplaintStatus(selectedComplaintIdForCompletion, "resolved", completionPhotoUrl);
          setCompletionModalVisible(false);
          refresh();
          Alert.alert("Work Resolved", "Complaint marked as resolved with completion photo.");
      }
  }

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Text style={styles.h1}>👥 Users & Roles</Text>

        <View style={styles.card}>
          <Text style={styles.name}>Add New User</Text>
          <TextInput
            style={styles.input}
            placeholder="Name"
            value={newUser.name}
            onChangeText={(text) => setNewUser({ ...newUser, name: text })}
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            keyboardType="email-address"
            value={newUser.email}
            onChangeText={(text) => setNewUser({ ...newUser, email: text })}
          />
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={newUser.role}
              style={styles.picker}
              dropdownIconColor="#000"
              onValueChange={(value) => setNewUser({ ...newUser, role: value })}
            >
              {roles.map((r) => (
                <Picker.Item label={r} value={r} key={r} />
              ))}
            </Picker>
          </View>
          <TouchableOpacity style={styles.button} onPress={addUser}>
            <Text style={styles.buttonText}>+ Add New User</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={users}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.name}>
                {item.name} <Text style={styles.role}>({item.role})</Text>
              </Text>
              <Text style={styles.email}>{item.email}</Text>
              <Text style={styles.label}>Change Role:</Text>
              <View style={styles.pickerWrapper}>
                <Picker
                  selectedValue={item.role}
                  style={styles.picker}
                  dropdownIconColor="#000"
                  onValueChange={(value) => assignRole(item._id, value)}
                >
                  {roles.map((r) => (
                    <Picker.Item label={r} value={r} key={r} />
                  ))}
                </Picker>
              </View>

              <TouchableOpacity
                style={styles.button}
                onPress={() => openReassignModal(item)}
              >
                <Text style={styles.buttonText}>+ Assign Complaint</Text>
              </TouchableOpacity>

              {item.works.length > 0 && (
                <View style={styles.worksBox}>
                  <Text style={styles.worksTitle}>Assigned Works:</Text>
                  {item.works.map((complaintId, i) => {
                    const complaint = complaints.find(c => c._id === complaintId);
                    return complaint ? (
                        <View key={i} style={styles.workItemContainer}>
                            <Text style={styles.workItem}>
                                • {complaint.title} (Status: {complaint.status})
                            </Text>
                            {/* NEW: Mark as resolved button */}
                            {complaint.status !== 'resolved' && (
                                <TouchableOpacity
                                    style={styles.resolveButton}
                                    onPress={() => {
                                        setSelectedComplaintIdForCompletion(complaint._id);
                                        setCompletionModalVisible(true);
                                    }}
                                >
                                    <Text style={styles.buttonText}>Mark as Resolved</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    ) : null;
                  })}
                </View>
              )}
            </View>
          )}
        />
        {/* MODAL FOR ASSIGNMENT (unchanged) */}
        <Modal transparent visible={reassignModalVisible} animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>
                Assign Work to {selectedUserForAssignment?.name}
              </Text>
              <FlatList
                data={complaints}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                  <Pressable
                    style={styles.complaintOption}
                    onPress={() => assignWork(item.title)}
                  >
                    <Text>{item.title}</Text>
                  </Pressable>
                )}
              />
              <Pressable
                style={[styles.button, { backgroundColor: "#ccc", marginTop: 10 }]}
                onPress={() => setReassignModalVisible(false)}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* NEW MODAL FOR COMPLETION IMAGE UPLOAD */}
        <Modal transparent visible={completionModalVisible} animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Add Completion Photo</Text>
              <Text style={{ textAlign: "center", marginBottom: 15 }}>
                Please add a photo to mark this complaint as resolved.
              </Text>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: '#66bb6a' }]}
                onPress={handleComplaintCompletion}
              >
                <Text style={styles.buttonText}>Simulate Upload & Resolve</Text>
              </TouchableOpacity>
              <Pressable
                style={[styles.button, { backgroundColor: "#ccc", marginTop: 10 }]}
                onPress={() => setCompletionModalVisible(false)}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  h1: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 12,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    elevation: 3,
  },
  name: { fontSize: 18, fontWeight: "bold", color: "#333" },
  role: { fontSize: 14, color: "#666" },
  email: { fontSize: 14, color: "#888", marginBottom: 8 },
  label: { fontSize: 14, fontWeight: "600", marginTop: 6 },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    marginVertical: 6,
    overflow: "hidden",
  },
  picker: { height: 40 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  button: {
    backgroundColor: "#007BFF",
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 8,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "600" },
  worksBox: {
    marginTop: 10,
    backgroundColor: "#f1f1f1",
    padding: 8,
    borderRadius: 6,
  },
  worksTitle: { fontWeight: "bold", marginBottom: 4 },
  workItem: { color: "#444", fontSize: 13 },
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
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },
  complaintOption: {
    padding: 10,
    borderBottomWidth: 1,
    borderColor: "#ddd",
  },
  workItemContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  resolveButton: {
    backgroundColor: '#66bb6a',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
  },
});