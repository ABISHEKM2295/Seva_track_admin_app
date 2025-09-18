import React, { useEffect, useState } from "react";
import { View, Text, Dimensions, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { BarChart } from "react-native-chart-kit";
import GradientBackground from "../../components/GradientBackground";
import api from "../../services/api";
import { useIsFocused } from '@react-navigation/native';

export default function Analytics() {
  const isFocused = useIsFocused();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isFocused) {
        fetchData();
    }
  }, [isFocused]);

  async function fetchData() {
    setLoading(true);
    try {
      const res = await api.get("/admin/stats");
      setStats(res.data);
    } catch (err) {
      console.error("Failed to fetch analytics data", err);
    } finally {
      setLoading(false);
    }
  }

  const screenWidth = Dimensions.get("window").width - 32;

  // Transform data for the BarChart
  const chartData = stats ? {
      labels: Object.keys(stats.complaintsByCategory),
      datasets: [{
          data: Object.values(stats.complaintsByCategory)
      }]
  } : {
      labels: [],
      datasets: [{ data: [] }]
  };

  const chartConfig = {
    backgroundColor: "#fff",
    backgroundGradientFrom: "#fff",
    backgroundGradientTo: "#fff",
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 71, 191, ${opacity})`,
    labelColor: () => "#444",
    barPercentage: 0.8,
    propsForLabels: {
        fontSize: 10,
    }
  };

  if (loading) {
      return (
          <GradientBackground>
              <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#fff" />
                  <Text style={styles.loadingText}>Loading Analytics...</Text>
              </View>
          </GradientBackground>
      );
  }

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.h1}>📊 Analytics</Text>

        <View style={styles.card}>
            <Text style={styles.cardTitle}>Complaints by Category</Text>
            {stats && (
                <BarChart
                    data={chartData}
                    width={screenWidth - 20}
                    height={250}
                    yAxisLabel=""
                    yAxisSuffix=""
                    chartConfig={chartConfig}
                    style={{ marginVertical: 8, borderRadius: 12 }}
                    verticalLabelRotation={30}
                />
            )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Complaint Status Overview</Text>
          <View style={styles.statsRow}>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatCount}>{stats?.totalPending || 0}</Text>
              <Text style={styles.miniStatLabel}>Pending</Text>
            </View>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatCount}>{stats?.totalInReview || 0}</Text>
              <Text style={styles.miniStatLabel}>In Review</Text>
            </View>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatCount}>{stats?.totalResolved || 0}</Text>
              <Text style={styles.miniStatLabel}>Resolved</Text>
            </View>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatCount}>{stats?.totalComplaints || 0}</Text>
              <Text style={styles.miniStatLabel}>Total</Text>
            </View>
          </View>
        </View>

      </ScrollView>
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
    padding: 16,
    paddingBottom: 50,
  },
  h1: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#fff',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  miniStat: {
    alignItems: 'center',
  },
  miniStatCount: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  miniStatLabel: {
    fontSize: 12,
    color: '#888',
  },
});