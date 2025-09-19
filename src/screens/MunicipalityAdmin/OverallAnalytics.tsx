import React from "react";
import { View, Text, StyleSheet, ScrollView, Dimensions } from "react-native";
import { LineChart, BarChart, PieChart } from "react-native-chart-kit";
import Feather from "react-native-vector-icons/Feather";
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";

const { width: screenWidth } = Dimensions.get("window");

const OverallAnalytics = () => {
  const { user } = useUser();

  const chartConfig = {
    backgroundColor: "#ffffff",
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(255, 153, 51, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
  };

  // Monthly issues data
  const monthlyData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    datasets: [
      {
        data: [45, 52, 38, 67, 59, 43],
        color: (opacity = 1) => `rgba(255, 153, 51, ${opacity})`,
        strokeWidth: 3,
      },
    ],
  };

  // Department performance data
  const departmentData = {
    labels: ["Water", "Drainage", "Electrical", "Road"],
    datasets: [
      {
        data: [85, 78, 92, 73],
      },
    ],
  };

  // Resolution time data
  const resolutionTimeData = [
    { name: "< 24 hrs", population: 35, color: "#4CAF50", legendFontColor: "#333", legendFontSize: 12 },
    { name: "1-3 days", population: 28, color: "#FF9800", legendFontColor: "#333", legendFontSize: 12 },
    { name: "3-7 days", population: 22, color: "#F44336", legendFontColor: "#333", legendFontSize: 12 },
    { name: "> 7 days", population: 15, color: "#9C27B0", legendFontColor: "#333", legendFontSize: 12 },
  ];

  const kpiData = [
    {
      title: "Average Resolution Time",
      value: "2.3 days",
      change: "-12%",
      changeType: "positive",
      icon: "clock",
      color: "#4CAF50",
    },
    {
      title: "Citizen Satisfaction",
      value: "87%",
      change: "+5%",
      changeType: "positive",
      icon: "thumbs-up",
      color: "#2196F3",
    },
    {
      title: "Department Efficiency",
      value: "82%",
      change: "+8%",
      changeType: "positive",
      icon: "trending-up",
      color: "#FF9800",
    },
    {
      title: "Response Rate",
      value: "94%",
      change: "+2%",
      changeType: "positive",
      icon: "zap",
      color: "#9C27B0",
    },
  ];

  return (
    <GradientBackground>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Municipality Analytics</Text>
          <Text style={styles.subtitle}>Performance Overview & Insights</Text>
        </View>

        {/* KPI Cards */}
        <View style={styles.kpiContainer}>
          {kpiData.map((kpi, index) => (
            <View key={index} style={styles.kpiCard}>
              <View style={[styles.kpiIcon, { backgroundColor: kpi.color }]}>
                <Feather name={kpi.icon} size={20} color="#fff" />
              </View>
              <Text style={styles.kpiValue}>{kpi.value}</Text>
              <Text style={styles.kpiTitle}>{kpi.title}</Text>
              <View style={styles.kpiChange}>
                <Feather 
                  name={kpi.changeType === "positive" ? "arrow-up" : "arrow-down"} 
                  size={12} 
                  color={kpi.changeType === "positive" ? "#4CAF50" : "#F44336"} 
                />
                <Text style={[
                  styles.kpiChangeText,
                  { color: kpi.changeType === "positive" ? "#4CAF50" : "#F44336" }
                ]}>
                  {kpi.change}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Monthly Issues Trend */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Monthly Issues Trend</Text>
          <View style={styles.chartContainer}>
            <LineChart
              data={monthlyData}
              width={screenWidth - 60}
              height={220}
              chartConfig={chartConfig}
              bezier
              style={styles.chart}
            />
          </View>
        </View>

        {/* Department Performance */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Department Performance (Resolution %)</Text>
          <View style={styles.chartContainer}>
            <BarChart
              data={departmentData}
              width={screenWidth - 60}
              height={220}
              yAxisLabel=""
              yAxisSuffix="%"
              chartConfig={{
                ...chartConfig,
                color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
              }}
              style={styles.chart}
            />
          </View>
        </View>

        {/* Resolution Time Distribution */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resolution Time Distribution</Text>
          <View style={styles.chartContainer}>
            <PieChart
              data={resolutionTimeData}
              width={screenWidth - 60}
              height={220}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        </View>

        {/* Department Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Department Breakdown</Text>
          <View style={styles.departmentBreakdown}>
            {[
              { name: "Water Department", issues: 45, resolved: 32, efficiency: 71, color: "#2196F3" },
              { name: "Drainage Department", issues: 38, resolved: 25, efficiency: 66, color: "#4CAF50" },
              { name: "Electrical Department", issues: 52, resolved: 40, efficiency: 77, color: "#FF9800" },
              { name: "Road Department", issues: 67, resolved: 48, efficiency: 72, color: "#F44336" },
            ].map((dept, index) => (
              <View key={index} style={styles.departmentCard}>
                <View style={styles.departmentHeader}>
                  <View style={[styles.departmentDot, { backgroundColor: dept.color }]} />
                  <Text style={styles.departmentName}>{dept.name}</Text>
                </View>
                <View style={styles.departmentStats}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{dept.issues}</Text>
                    <Text style={styles.statLabel}>Total Issues</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{dept.resolved}</Text>
                    <Text style={styles.statLabel}>Resolved</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: dept.color }]}>{dept.efficiency}%</Text>
                    <Text style={styles.statLabel}>Efficiency</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Recent Insights */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Key Insights</Text>
          <View style={styles.insightsContainer}>
            <View style={styles.insightCard}>
              <Feather name="trending-up" size={24} color="#4CAF50" />
              <Text style={styles.insightText}>
                Resolution time improved by 12% this month compared to last month
              </Text>
            </View>
            <View style={styles.insightCard}>
              <Feather name="alert-circle" size={24} color="#FF9800" />
              <Text style={styles.insightText}>
                Road department has the highest number of pending issues (19)
              </Text>
            </View>
            <View style={styles.insightCard}>
              <Feather name="star" size={24} color="#2196F3" />
              <Text style={styles.insightText}>
                Electrical department shows highest efficiency at 77%
              </Text>
            </View>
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
    marginBottom: 20,
    marginTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#003366",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  kpiContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  kpiCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    width: "48%",
    marginBottom: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  kpiIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#003366",
    marginBottom: 5,
  },
  kpiTitle: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
    marginBottom: 5,
  },
  kpiChange: {
    flexDirection: "row",
    alignItems: "center",
  },
  kpiChangeText: {
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 3,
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
  departmentBreakdown: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  departmentCard: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  departmentHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  departmentDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  departmentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#003366",
  },
  departmentStats: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#003366",
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  insightsContainer: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  insightCard: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    padding: 10,
    backgroundColor: "#f8f9fa",
    borderRadius: 10,
  },
  insightText: {
    fontSize: 14,
    color: "#333",
    marginLeft: 15,
    flex: 1,
    lineHeight: 20,
  },
});

export default OverallAnalytics;
