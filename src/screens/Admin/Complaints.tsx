// src/screens/admin/Complaints.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  Modal,
  Pressable,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import GradientBackground from "../../components/GradientBackground";
import { store } from "../../services/dataStore";

export default function Complaints() {
  const isFocused = useIsFocused();
  const [complaints, setComplaints] = useState(store.getComplaints());
  const [users, setUsers] = useState(store.getUsers());
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");

  const currentUser = store.getCurrentUser("u1"); // 'u1' is the admin

  useEffect(() => {
    if (isFocused) {
      refresh();
    }
  }, [isFocused]);

  function refresh() {
    setComplaints(store.getComplaints());
    setUsers(store.getUsers());
  }

  function handleAdminResolve(cid: string) {
    store.updateComplaintStatus(cid, "resolved");
    refresh();
    alert("Complaint resolved by Admin!");
  }

  function openReassign(cid: string) {
    setSelectedComplaint(cid);
    setModalVisible(true);
  }

  function assignToUser(uid: string) {
    if (selectedComplaint) {
      store.reassignComplaint(selectedComplaint, uid);
    }
    setModalVisible(false);
    refresh();
  }

  const filteredComplaints = complaints.filter(
    (c) => filterStatus === "all" || c.status === filterStatus
  );

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Text style={styles.h1}>📢 All Complaints</Text>
        <Text style={{ textAlign: "center", color: "#fff", marginBottom: 10 }}>
          Logged in as: {currentUser?.name} ({currentUser?.role})
        </Text>

        <View style={styles.filterContainer}>
          {["all", "pending", "in_progress", "in_review", "resolved"].map(
            (status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.filterBtn,
                  filterStatus === status && styles.filterBtnActive,
                ]}
                onPress={() => setFilterStatus(status)}
              >
                <Text
                  style={[
                    styles.filterText,
                    filterStatus === status && styles.filterTextActive,
                  ]}
                >
                  {status.replace("_", " ").charAt(0).toUpperCase() +
                    status.replace("_", " ").slice(1)}
                </Text>
              </TouchableOpacity>
            )
          )}
        </View>

        <FlatList
          data={filteredComplaints}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => {
            const assignedUser = users.find((u) => u._id === item.assignedTo);
            const isAdmin = currentUser?.role === "Ward Officer";

            return (
              <View style={styles.item}>
                {item.completionPhoto ? (
                  <View style={styles.completionContainer}>
                    <Image
                      source={{
                        uri: `${item.completionPhoto}?w=800&h=600&fit=crop&q=80`,
                      }}
                      style={styles.image}
                      resizeMode="cover"
                      onError={() =>
                        console.log("Image failed to load:", item.completionPhoto)
                      }
                    />
                    <Text style={styles.completedText}>✅ Work Completed!</Text>
                  </View>
                ) : (
                  <Image
                    source={{
                      uri: `${item.photo}?w=800&h=600&fit=crop&q=80`,
                    }}
                    style={styles.image}
                    resizeMode="cover"
                    onError={() => console.log("Image failed to load:", item.photo)}
                  />
                )}
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.desc}>{item.description}</Text>
                <Text style={styles.meta}>
                  {item.category} • {item.status} • Priority: {item.priority}
                  {item.urgent && <Text style={styles.urgent}> ⚡ Urgent</Text>}
                </Text>
                <Text style={styles.location}>
                  📍 {item.location.lat}, {item.location.lng}
                </Text>
                {assignedUser && (
                  <Text style={styles.assigned}>
                    Assigned To: {assignedUser.name} ({assignedUser.role})
                  </Text>
                )}

                <View style={styles.actions}>
                  {isAdmin && (
                    <>
                      <TouchableOpacity
                        onPress={() => openReassign(item._id)}
                        style={[styles.btn, { backgroundColor: "#fdd835" }]}
                      >
                        <Text>Reassign</Text>
                      </TouchableOpacity>
                      {item.status === "in_review" && (
                        <TouchableOpacity
                          onPress={() => handleAdminResolve(item._id)}
                          style={[styles.btn, { backgroundColor: "#66bb6a" }]}
                        >
                          <Text>Resolve</Text>
                        </TouchableOpacity>
                      )}
                    </>
                  )}
                </View>
              </View>
            );
          }}
        />

        <Modal transparent visible={modalVisible} animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Assign to User</Text>
              {users.map((u) => (
                <Pressable
                  key={u._id}
                  style={styles.userOption}
                  onPress={() => assignToUser(u._id)}
                >
                  <Text style={{ fontSize: 16 }}>
                    {u.name} ({u.role})
                  </Text>
                </Pressable>
              ))}
              <Pressable
                style={[styles.btn, { backgroundColor: "#ccc", marginTop: 10 }]}
                onPress={() => setModalVisible(false)}
              >
                <Text>Cancel</Text>
              </Pressable>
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
  item: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
  },
  image: {
    width: "100%",
    height: 180,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: "#ddd",
  },
  completionContainer: {
    position: "relative",
    width: "100%",
  },
  completedText: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "rgba(102, 187, 106, 0.8)",
    color: "#fff",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
    fontWeight: "bold",
    zIndex: 1,
  },
  completionButton: {
    backgroundColor: "#66bb6a",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 10,
  },
  title: { fontWeight: "700", fontSize: 16 },
  desc: { color: "#444", marginBottom: 6 },
  meta: { color: "#666", marginBottom: 4 },
  location: { fontSize: 12, color: "#007BFF", marginBottom: 4 },
  urgent: { color: "red", fontWeight: "bold", marginBottom: 6 },
  assigned: { marginTop: 6, fontWeight: "600", color: "green" },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  btn: {
    padding: 8,
    borderRadius: 6,
    flex: 1,
    alignItems: "center",
    marginHorizontal: 4,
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
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    textAlign: "center",
  },
  userOption: {
    padding: 10,
    borderBottomWidth: 1,
    borderColor: "#ddd",
  },
  filterContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginBottom: 10,
  },
  filterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    margin: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#fff",
    backgroundColor: "transparent",
  },
  filterBtnActive: {
    backgroundColor: "#fff",
  },
  filterText: {
    color: "#fff",
    fontWeight: "bold",
  },
  filterTextActive: {
    color: "#007AFF",
  },
});
