import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from "react-native";
import { LineChart, PieChart } from "react-native-chart-kit";
import Feather from "react-native-vector-icons/Feather";
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";

const { width: screenWidth } = Dimensions.get("window");

const DepartmentDashboard = () => {
  const { user, logout } = useUser();

  const getDepartmentIcon = (department: string) => {
    switch (department) {
      case "water": return "droplet";
      case "drainage": return "layers";
      case "electrical": return "zap";
      case "road": return "truck";
      default: return "more-horizontal";
    }
  };

  const getDepartmentColor = (department: string) => {
    switch (department) {
      case "water": return "#2196F3";
      case "drainage": return "#4CAF50";
      case "electrical": return "#FF9800";
      case "road": return "#F44336";
      default: return "#9C27B0";
    }
  };

  const getDepartmentName = (department: string) => {
    switch (department) {
      case "water": return "Water Department";
      case "drainage": return "Drainage Department";
      case "electrical": return "Electrical Department";
      case "road": return "Road Department";
      default: return "Other Department";
    }
  };

  // Mock data based on department
  const departmentStats = {
    totalIssues: 52,
    pendingIssues: 12,
    inProgressIssues: 8,
    resolvedIssues: 32,
    fieldWorkers: 10,
    avgResolutionTime: "2.1 days",
  };

  const weeklyData = {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    datasets: [
      {
        data: [8, 12, 6, 15, 9, 4, 7],
        color: (opacity = 1) => getDepartmentColor(user?.department || "water").replace(')', `, ${opacity})`).replace('rgb', 'rgba'),
        strokeWidth: 3,
      },
    ],
  };

  const priorityData = [
    { name: "High", population: 8, color: "#F44336", legendFontColor: "#333", legendFontSize: 12 },
    { name: "Medium", population: 15, color: "#FF9800", legendFontColor: "#333", legendFontSize: 12 },
    { name: "Low", population: 9, color: "#4CAF50", legendFontColor: "#333", legendFontSize: 12 },
  ];

  const chartConfig = {
    backgroundColor: "#ffffff",
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 0,
    color: (opacity = 1) => getDepartmentColor(user?.department || "water").replace(')', `, ${opacity})`).replace('rgb', 'rgba'),
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
  };

  const recentIssues = [
    {
      id: "1",
      title: "Pipeline Leak on Main Street",
      location: "Main Street, Ranchi",
      priority: "high",
      status: "in_progress",
      assignedTo: "Ramesh Kumar",
      time: "2 hours ago",
    },
    {
      id: "2",
      title: "Water Pressure Issue",
      location: "Park Colony, Ranchi",
      priority: "medium",
      status: "pending",
      time: "4 hours ago",
    },
    {
      id: "3",
      title: "Meter Reading Problem",
      location: "Civil Lines, Ranchi",
      priority: "low",
      status: "assigned",
      assignedTo: "Suresh Singh",
      time: "1 day ago",
    },
  ];

  return (
    <GradientBackground>
      <ScrollView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.nameText}>{user?.name}</Text>
            <Text style={[styles.roleText, { color: getDepartmentColor(user?.department || "water") }]}>
              {getDepartmentName(user?.department || "water")} Admin
            </Text>
          </View>
          <TouchableOpacity style={styles.logoutButton} onPress={logout}>
            <Feather name="log-out" size={24} color={getDepartmentColor(user?.department || "water")} />
          </TouchableOpacity>
        </View>

        {/* Department Stats */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: getDepartmentColor(user?.department || "water") }]}>
            <Feather name={getDepartmentIcon(user?.department || "water")} size={24} color="#fff" />
            <Text style={styles.statNumber}>{departmentStats.totalIssues}</Text>
            <Text style={styles.statLabel}>Total Issues</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: "#FF9800" }]}>
            <Feather name="clock" size={24} color="#fff" />
            <Text style={styles.statNumber}>{departmentStats.pendingIssues}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: "#4CAF50" }]}>
            <Feather name="check-circle" size={24} color="#fff" />
            <Text style={styles.statNumber}>{departmentStats.resolvedIssues}</Text>
            <Text style={styles.statLabel}>Resolved</Text>
          </View>
        </View>

        {/* Performance Metrics */}
        <View style={styles.metricsContainer}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{departmentStats.fieldWorkers}</Text>
            <Text style={styles.metricLabel}>Field Workers</Text>
            <Feather name="users" size={20} color={getDepartmentColor(user?.department || "water")} />
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{departmentStats.avgResolutionTime}</Text>
            <Text style={styles.metricLabel}>Avg Resolution Time</Text>
            <Feather name="clock" size={20} color={getDepartmentColor(user?.department || "water")} />
          </View>
        </View>

        {/* Weekly Issues Trend */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Weekly Issues Trend</Text>
          <View style={styles.chartContainer}>
            <LineChart
              data={weeklyData}
              width={screenWidth - 60}
              height={200}
              chartConfig={chartConfig}
              bezier
              style={styles.chart}
            />
          </View>
        </View>

        {/* Priority Distribution */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Issues by Priority</Text>
          <View style={styles.chartContainer}>
            <PieChart
              data={priorityData}
              width={screenWidth - 60}
              height={200}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        </View>

        {/* Recent Issues */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Issues</Text>
          {recentIssues.map((issue) => (
            <View key={issue.id} style={styles.issueCard}>
              <View style={styles.issueHeader}>
                <Text style={styles.issueTitle}>{issue.title}</Text>
                <View style={[
                  styles.priorityBadge,
                  { backgroundColor: issue.priority === "high" ? "#F44336" : issue.priority === "medium" ? "#FF9800" : "#4CAF50" }
                ]}>
                  <Text style={styles.badgeText}>{issue.priority.toUpperCase()}</Text>
                </View>
              </View>
              <View style={styles.issueDetails}>
                <View style={styles.detailRow}>
                  <Feather name="map-pin" size={14} color="#666" />
                  <Text style={styles.detailText}>{issue.location}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Feather name="clock" size={14} color="#666" />
                  <Text style={styles.detailText}>{issue.time}</Text>
                </View>
                {issue.assignedTo && (
                  <View style={styles.detailRow}>
                    <Feather name="user" size={14} color="#666" />
                    <Text style={styles.detailText}>Assigned to: {typeof issue.assignedTo === 'object' ? issue.assignedTo.workerName : issue.assignedTo}</Text>
                  </View>
                )}
              </View>
              <View style={styles.issueActions}>
                <TouchableOpacity style={[styles.actionButton, { backgroundColor: getDepartmentColor(user?.department || "water") }]}>
                  <Feather name="eye" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>View</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, { backgroundColor: "#FF9800" }]}>
                  <Feather name="edit" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Assign</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsContainer}>
            <TouchableOpacity style={styles.actionCard}>
              <Feather name="plus-circle" size={24} color={getDepartmentColor(user?.department || "water")} />
              <Text style={styles.actionText}>Add Field Worker</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <Feather name="file-text" size={24} color={getDepartmentColor(user?.department || "water")} />
              <Text style={styles.actionText}>Generate Report</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <Feather name="settings" size={24} color={getDepartmentColor(user?.department || "water")} />
              <Text style={styles.actionText}>Department Settings</Text>
            </TouchableOpacity>
          </View>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
    marginTop: 20,
  },
  welcomeText: {
    fontSize: 16,
    color: "#666",
  },
  nameText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#003366",
  },
  roleText: {
    fontSize: 14,
    fontWeight: "600",
  },
  logoutButton: {
    padding: 10,
    backgroundColor: "#fff",
    borderRadius: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    padding: 20,
    borderRadius: 15,
    marginHorizontal: 5,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: "#fff",
    marginTop: 5,
  },
  metricsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  metricCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 15,
    flex: 1,
    marginHorizontal: 5,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#003366",
  },
  metricLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 5,
    marginBottom: 10,
    textAlign: "center",
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#003366",
    marginBottom: 15,
  },
  chartContainer: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chart: {
    borderRadius: 16,
  },
  issueCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  issueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  issueTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#003366",
    flex: 1,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "600",
  },
  issueDetails: {
    marginBottom: 15,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },
  detailText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 8,
  },
  issueActions: {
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
  actionsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  actionCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    flex: 1,
    marginHorizontal: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionText: {
    fontSize: 12,
    color: "#003366",
    marginTop: 8,
    textAlign: "center",
  },
});

export default DepartmentDashboard;
