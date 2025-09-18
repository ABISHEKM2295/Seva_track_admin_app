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

export default function MyTasksScreen() {
  const isFocused = useIsFocused();
  const [complaints, setComplaints] = useState(store.getComplaints());
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<string | null>(null);

  const currentUser = store.getCurrentUser('u2'); // We simulate the assigned user here

  useEffect(() => {
    if (isFocused) {
      refresh();
    }
  }, [isFocused]);

  function refresh() {
    setComplaints(store.getComplaints());
  }

  function handleStatus(cid: string, status: string) {
    store.updateComplaintStatus(cid, status);
    refresh();
  }

  function handleSubmitForReview() {
    if (selectedComplaint) {
      const complaintToUpdate = complaints.find(c => c._id === selectedComplaint);
      if (complaintToUpdate) {
        const completionPhotoUrl = store.getRandomCompletionImage(complaintToUpdate.category);
        store.updateComplaintStatus(selectedComplaint, "in_review", completionPhotoUrl);
        setModalVisible(false);
        refresh();
      }
    }
  }

  const myTasks = complaints.filter(c => c.assignedTo === currentUser?._id);

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Text style={styles.h1}>💼 My Assigned Tasks</Text>
        <Text style={{ textAlign: 'center', color: '#fff', marginBottom: 10 }}>
            Logged in as: {currentUser?.name} ({currentUser?.role})
        </Text>

        <FlatList
          data={myTasks}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => {
            return (
              <View style={styles.item}>
                {item.completionPhoto ? (
                  <View style={styles.completionContainer}>
                    <Image
                      source={{ uri: item.completionPhoto }}
                      style={styles.image}
                      resizeMode="cover"
                    />
                    <Text style={styles.completedText}>✅ Work Completed!</Text>
                  </View>
                ) : (
                  <Image
                    source={{ uri: item.photo }}
                    style={styles.image}
                    resizeMode="cover"
                  />
                )}
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.desc}>{item.description}</Text>
                <Text style={styles.meta}>
                  {item.category} • {item.status} • Priority: {item.priority}
                </Text>
                {item.urgent && (
                  <Text style={styles.urgent}>⚡ Urgent Complaint</Text>
                )}
                <View style={styles.actions}>
                    {item.status === 'pending' && (
                        <TouchableOpacity
                            onPress={() => handleStatus(item._id, "in_progress")}
                            style={[styles.btn, { backgroundColor: "#29b6f6" }]}
                        >
                            <Text>Start Work</Text>
                        </TouchableOpacity>
                    )}
                    {item.status === 'in_progress' && (
                        <TouchableOpacity
                            onPress={() => { setSelectedComplaint(item._id); setModalVisible(true); }}
                            style={[styles.btn, { backgroundColor: "#66bb6a" }]}
                        >
                            <Text>Submit for Review</Text>
                        </TouchableOpacity>
                    )}
                </View>
              </View>
            );
          }}
        />

        <Modal transparent visible={modalVisible} animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Add Completion Photo</Text>
              <Text style={{ textAlign: "center", marginBottom: 15 }}>
                Simulate a photo upload to submit this complaint for admin review.
              </Text>
              <TouchableOpacity style={styles.completionButton} onPress={handleSubmitForReview}>
                <Text style={styles.buttonText}>Simulate Upload & Submit</Text>
              </TouchableOpacity>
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
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  }
});