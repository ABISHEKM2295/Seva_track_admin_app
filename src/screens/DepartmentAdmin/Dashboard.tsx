import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator } from "react-native";
import { LineChart, PieChart } from "react-native-chart-kit";
import Feather from "react-native-vector-icons/Feather";
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";
import { firebaseService, Report } from "../../services/firebaseService";

const { width: screenWidth } = Dimensions.get("window");

const DepartmentDashboard = () => {
  const { user, logout } = useUser();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  // Fetch reports data from Firebase
  useEffect(() => {
    const fetchReports = async () => {
      if (!user?.department) return;
      
      try {
        setLoading(true);
        setError(null);
        console.log(`🔄 Fetching reports for department: ${user.department}`);
        
        // Map user department to Firebase department field values
        const departmentMapping: Record<string, string> = {
          'water': 'Water Supply & Sewerage',
          'drainage': 'Drainage',
          'electrical': 'Electrical', 
          'road': 'Roads',
          'others': 'Other'
        };
        
        const firebaseDepartment = departmentMapping[user.department] || user.department;
        const fetchedReports = await firebaseService.getReportsByDepartment(firebaseDepartment);
        
        console.log(`✅ Fetched ${fetchedReports.length} reports for ${user.department} department`);
        setReports(fetchedReports);
      } catch (err: any) {
        console.error('❌ Error fetching reports:', err);
        setError(err.message || 'Failed to fetch reports');
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, [user?.department]);

  // Calculate real statistics from fetched reports
  const calculateStats = () => {
    const totalIssues = reports.length;
    const pendingIssues = reports.filter(r => r.status === 'pending').length;
    const inProgressIssues = reports.filter(r => r.status === 'in_progress').length;
    const resolvedIssues = reports.filter(r => r.status === 'resolved').length;
    
    // Calculate average resolution time (simplified)
    const resolvedReports = reports.filter(r => r.status === 'resolved');
    let avgResolutionDays = 0;
    if (resolvedReports.length > 0) {
      const totalDays = resolvedReports.reduce((sum, report) => {
        const diffTime = report.updatedAt.getTime() - report.createdAt.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return sum + diffDays;
      }, 0);
      avgResolutionDays = Math.round((totalDays / resolvedReports.length) * 10) / 10;
    }
    
    return {
      totalIssues,
      pendingIssues,
      inProgressIssues,
      resolvedIssues,
      fieldWorkers: 10, // This would need to be fetched separately
      avgResolutionTime: avgResolutionDays > 0 ? `${avgResolutionDays} days` : "N/A",
    };
  };

  const departmentStats = calculateStats();

  // Calculate weekly data from real reports
  const calculateWeeklyData = () => {
    const now = new Date();
    const weekData = [0, 0, 0, 0, 0, 0, 0]; // Mon to Sun
    
    reports.forEach(report => {
      const reportDate = new Date(report.createdAt);
      const daysDiff = Math.floor((now.getTime() - reportDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff < 7) {
        const dayOfWeek = (reportDate.getDay() + 6) % 7; // Convert to Mon=0, Sun=6
        weekData[dayOfWeek]++;
      }
    });
    
    return {
      labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      datasets: [
        {
          data: weekData.length > 0 ? weekData : [0, 0, 0, 0, 0, 0, 0],
          color: (opacity = 1) => getDepartmentColor(user?.department || "water").replace(')', `, ${opacity})`).replace('rgb', 'rgba'),
          strokeWidth: 3,
        },
      ],
    };
  };

  const weeklyData = calculateWeeklyData();

  // Calculate priority data from real reports
  const calculatePriorityData = () => {
    const highPriority = reports.filter(r => r.severity === 'high').length;
    const mediumPriority = reports.filter(r => r.severity === 'medium').length;
    const lowPriority = reports.filter(r => r.severity === 'low').length;
    
    return [
      { name: "High", population: highPriority, color: "#F44336", legendFontColor: "#333", legendFontSize: 12 },
      { name: "Medium", population: mediumPriority, color: "#FF9800", legendFontColor: "#333", legendFontSize: 12 },
      { name: "Low", population: lowPriority, color: "#4CAF50", legendFontColor: "#333", legendFontSize: 12 },
    ];
  };

  const priorityData = calculatePriorityData();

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

  // Get recent issues from real data
  const getRecentIssues = () => {
    return reports
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(report => {
        const timeDiff = Date.now() - new Date(report.createdAt).getTime();
        const hours = Math.floor(timeDiff / (1000 * 60 * 60));
        const days = Math.floor(hours / 24);
        
        let timeAgo;
        if (days > 0) {
          timeAgo = `${days} day${days > 1 ? 's' : ''} ago`;
        } else if (hours > 0) {
          timeAgo = `${hours} hour${hours > 1 ? 's' : ''} ago`;
        } else {
          timeAgo = "Just now";
        }
        
        return {
          id: report.id,
          title: report.description.substring(0, 50) + (report.description.length > 50 ? '...' : ''),
          location: report.location.address || 'Location not specified',
          priority: report.severity,
          status: report.status,
          time: timeAgo,
        };
      });
  };

  const recentIssues = getRecentIssues();

  // Show loading state
  if (loading) {
    return (
      <GradientBackground>
        <View style={[styles.container, styles.centerContent]}>
          <ActivityIndicator size="large" color={getDepartmentColor(user?.department || "water")} />
          <Text style={styles.loadingText}>Loading department data...</Text>
        </View>
      </GradientBackground>
    );
  }

  // Show error state
  if (error) {
    return (
      <GradientBackground>
        <View style={[styles.container, styles.centerContent]}>
          <Feather name="alert-circle" size={48} color="#F44336" />
          <Text style={styles.errorText}>Error loading data</Text>
          <Text style={styles.errorSubtext}>{error}</Text>
          <TouchableOpacity 
            style={styles.retryButton} 
            onPress={() => {
              setError(null);
              // Re-trigger useEffect by changing a dependency
              setLoading(true);
            }}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </GradientBackground>
    );
  }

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
                <View style={styles.detailRow}>
                  <Feather name="tag" size={14} color="#666" />
                  <Text style={styles.detailText}>Status: {issue.status}</Text>
                </View>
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
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    color: "#666",
    marginTop: 10,
    textAlign: "center",
  },
  errorText: {
    fontSize: 18,
    color: "#F44336",
    marginTop: 10,
    textAlign: "center",
    fontWeight: "600",
  },
  errorSubtext: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#2196F3",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 15,
  },
  retryButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default DepartmentDashboard;
