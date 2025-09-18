import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import GradientBackground from "../../components/GradientBackground";
import api from "../../services/api";

export default function AuditLogs() {
  const isFocused = useIsFocused();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isFocused) {
      fetchLogs();
    }
  }, [isFocused]);

  async function fetchLogs() {
    setLoading(true);
    try {
      const res = await api.get("/admin/auditlogs");
      setLogs(res.data.logs || []);
    } catch (error) {
      console.error("Failed to fetch audit logs:", error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No audit logs found.</Text>
    </View>
  );

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Text style={styles.h1}>🔍 Audit Logs</Text>
        {loading ? (
          <ActivityIndicator size="large" color="#fff" />
        ) : (
          <FlatList
            data={logs}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => (
              <View style={styles.logItem}>
                <Text style={styles.logAction}>
                  {item.action} — **{item.actor}**
                </Text>
                <Text style={styles.logDate}>
                  {new Date(item.createdAt).toLocaleString()}
                </Text>
              </View>
            )}
            ListEmptyComponent={renderEmptyComponent}
          />
        )}
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 12,
  },
  h1: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    color: "#fff",
    marginBottom: 20,
  },
  logItem: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logAction: {
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 4,
  },
  logDate: {
    color: "#666",
    fontSize: 12,
  },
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
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  emptyText: {
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
  }
});