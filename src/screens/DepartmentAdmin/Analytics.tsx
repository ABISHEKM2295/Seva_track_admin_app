import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  Dimensions
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue, Report } from "../../services/firebaseService";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

const { width: screenWidth } = Dimensions.get("window");

const DepartmentAnalytics = () => {
  const { user } = useUser();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'quarter'>('month');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      console.log('🔄 Loading Department Analytics data...');
      
      const [issuesData, reportsData] = await Promise.all([
        firebaseService.getIssues(),
        firebaseService.getReports()
      ]);
      
      console.log(`📊 Loaded ${issuesData.length} issues and ${reportsData.length} reports`);
      
      // Filter data for current department
      const departmentIssues = issuesData.filter(issue => 
        issue.department.toLowerCase() === (user?.department || '').toLowerCase()
      );
      
      const departmentReports = reportsData.filter(report => 
        report.department.toLowerCase() === (user?.department || '').toLowerCase()
      );
      
      setIssues(departmentIssues);
      setReports(departmentReports);
      
      console.log(`📈 Analytics: ${departmentIssues.length} issues, ${departmentReports.length} reports for ${user?.department} department`);
    } catch (error) {
      console.error('❌ Error loading analytics data:', error);
      Alert.alert('Error', 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getFilteredDataByPeriod = () => {
    const now = new Date();
    const periodDays = selectedPeriod === 'week' ? 7 : selectedPeriod === 'month' ? 30 : 90;
    const cutoffDate = new Date(now.getTime() - (periodDays * 24 * 60 * 60 * 1000));
    
    return {
      issues: issues.filter(issue => new Date(issue.createdAt) >= cutoffDate),
      reports: reports.filter(report => new Date(report.createdAt) >= cutoffDate)
    };
  };

  const calculateMetrics = () => {
    const { issues: periodIssues, reports: periodReports } = getFilteredDataByPeriod();
    
    const totalIssues = periodIssues.length;
    const resolvedIssues = periodIssues.filter(i => i.status === 'resolved').length;
    const inProgressIssues = periodIssues.filter(i => i.status === 'in_progress').length;
    const pendingIssues = periodIssues.filter(i => i.status === 'pending').length;
    const assignedIssues = periodIssues.filter(i => i.status === 'assigned').length;
    
    const resolutionRate = totalIssues > 0 ? Math.round((resolvedIssues / totalIssues) * 100) : 0;
    const avgResolutionTime = calculateAvgResolutionTime(periodIssues.filter(i => i.status === 'resolved'));
    
    // Priority breakdown
    const highPriorityIssues = periodIssues.filter(i => i.priority === 'high').length;
    const mediumPriorityIssues = periodIssues.filter(i => i.priority === 'medium').length;
    const lowPriorityIssues = periodIssues.filter(i => i.priority === 'low').length;
    
    // Severity breakdown (using priority as fallback since severity might not exist)
    const highSeverityIssues = periodIssues.filter(i => (i as any).severity === 'high' || i.priority === 'high').length;
    const mediumSeverityIssues = periodIssues.filter(i => (i as any).severity === 'medium' || i.priority === 'medium').length;
    const lowSeverityIssues = periodIssues.filter(i => (i as any).severity === 'low' || i.priority === 'low').length;
    
    return {
      totalIssues,
      resolvedIssues,
      inProgressIssues,
      pendingIssues,
      assignedIssues,
      resolutionRate,
      avgResolutionTime,
      totalReports: periodReports.length,
      highPriorityIssues,
      mediumPriorityIssues,
      lowPriorityIssues,
      highSeverityIssues,
      mediumSeverityIssues,
      lowSeverityIssues
    };
  };

  const calculateAvgResolutionTime = (resolvedIssues: Issue[]) => {
    if (resolvedIssues.length === 0) return 0;
    
    const totalTime = resolvedIssues.reduce((sum, issue) => {
      if (issue.resolvedAt) {
        const createdTime = new Date(issue.createdAt).getTime();
        const resolvedTime = new Date(issue.resolvedAt).getTime();
        return sum + (resolvedTime - createdTime);
      }
      return sum;
    }, 0);
    
    const avgTimeMs = totalTime / resolvedIssues.length;
    return Math.round(avgTimeMs / (1000 * 60 * 60 * 24)); // Convert to days
  };

  const renderPeriodSelector = () => (
    <View style={styles.periodSelector}>
      {(['week', 'month', 'quarter'] as const).map(period => (
        <TouchableOpacity
          key={period}
          style={[
            styles.periodButton,
            selectedPeriod === period && styles.activePeriodButton
          ]}
          onPress={() => setSelectedPeriod(period)}
        >
          <Text style={[
            styles.periodButtonText,
            selectedPeriod === period && styles.activePeriodButtonText
          ]}>
            {period === 'week' ? 'Last 7 Days' : 
             period === 'month' ? 'Last 30 Days' : 'Last 90 Days'}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderMetricCard = (title: string, value: string | number, icon: string, color: string, subtitle?: string) => (
    <View style={[styles.metricCard, { borderLeftColor: color }]}>
      <View style={styles.metricHeader}>
        <Ionicons name={icon as any} size={24} color={color} />
        <Text style={styles.metricTitle}>{title}</Text>
      </View>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      {subtitle && <Text style={styles.metricSubtitle}>{subtitle}</Text>}
    </View>
  );

  const renderStatusBreakdown = () => {
    const metrics = calculateMetrics();
    const total = metrics.totalIssues;
    
    if (total === 0) {
      return (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>📊 Status Distribution</Text>
          <View style={styles.emptyChart}>
            <Text style={styles.emptyChartText}>No data available for selected period</Text>
          </View>
        </View>
      );
    }
    
    const statusData = [
      { label: 'Resolved', count: metrics.resolvedIssues, color: COLORS.success, percentage: Math.round((metrics.resolvedIssues / total) * 100) },
      { label: 'In Progress', count: metrics.inProgressIssues, color: COLORS.info, percentage: Math.round((metrics.inProgressIssues / total) * 100) },
      { label: 'Assigned', count: metrics.assignedIssues, color: COLORS.primary, percentage: Math.round((metrics.assignedIssues / total) * 100) },
      { label: 'Pending', count: metrics.pendingIssues, color: COLORS.warning, percentage: Math.round((metrics.pendingIssues / total) * 100) }
    ];
    
    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>📊 Status Distribution</Text>
        <View style={styles.chartContent}>
          {statusData.map((item, index) => (
            <View key={index} style={styles.chartItem}>
              <View style={styles.chartItemHeader}>
                <View style={[styles.chartColorIndicator, { backgroundColor: item.color }]} />
                <Text style={styles.chartItemLabel}>{item.label}</Text>
                <Text style={styles.chartItemPercentage}>{item.percentage}%</Text>
              </View>
              <View style={styles.chartBar}>
                <View 
                  style={[
                    styles.chartBarFill, 
                    { backgroundColor: item.color, width: `${item.percentage}%` }
                  ]} 
                />
              </View>
              <Text style={styles.chartItemCount}>{item.count} issues</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderPriorityBreakdown = () => {
    const metrics = calculateMetrics();
    const total = metrics.totalIssues;
    
    if (total === 0) return null;
    
    const priorityData = [
      { label: 'High Priority', count: metrics.highPriorityIssues, color: COLORS.danger, percentage: Math.round((metrics.highPriorityIssues / total) * 100) },
      { label: 'Medium Priority', count: metrics.mediumPriorityIssues, color: COLORS.warning, percentage: Math.round((metrics.mediumPriorityIssues / total) * 100) },
      { label: 'Low Priority', count: metrics.lowPriorityIssues, color: COLORS.success, percentage: Math.round((metrics.lowPriorityIssues / total) * 100) }
    ];
    
    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>🎯 Priority Breakdown</Text>
        <View style={styles.priorityGrid}>
          {priorityData.map((item, index) => (
            <View key={index} style={styles.priorityCard}>
              <View style={[styles.priorityIndicator, { backgroundColor: item.color }]} />
              <Text style={styles.priorityLabel}>{item.label}</Text>
              <Text style={[styles.priorityCount, { color: item.color }]}>{item.count}</Text>
              <Text style={styles.priorityPercentage}>{item.percentage}%</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderPerformanceInsights = () => {
    const metrics = calculateMetrics();
    
    const insights = [
      {
        title: 'Resolution Efficiency',
        value: `${metrics.resolutionRate}%`,
        trend: metrics.resolutionRate >= 80 ? 'up' : metrics.resolutionRate >= 60 ? 'stable' : 'down',
        description: metrics.resolutionRate >= 80 ? 'Excellent performance' : 
                    metrics.resolutionRate >= 60 ? 'Good performance' : 'Needs improvement'
      },
      {
        title: 'Average Resolution Time',
        value: `${metrics.avgResolutionTime} days`,
        trend: metrics.avgResolutionTime <= 3 ? 'up' : metrics.avgResolutionTime <= 7 ? 'stable' : 'down',
        description: metrics.avgResolutionTime <= 3 ? 'Very fast response' : 
                    metrics.avgResolutionTime <= 7 ? 'Good response time' : 'Slow response'
      },
      {
        title: 'Active Issues',
        value: `${metrics.inProgressIssues + metrics.assignedIssues}`,
        trend: 'stable',
        description: 'Currently being worked on'
      }
    ];
    
    return (
      <View style={styles.insightsContainer}>
        <Text style={styles.chartTitle}>💡 Performance Insights</Text>
        {insights.map((insight, index) => (
          <View key={index} style={styles.insightCard}>
            <View style={styles.insightHeader}>
              <Text style={styles.insightTitle}>{insight.title}</Text>
              <Ionicons 
                name={insight.trend === 'up' ? 'trending-up' : insight.trend === 'down' ? 'trending-down' : 'remove'} 
                size={20} 
                color={insight.trend === 'up' ? COLORS.success : insight.trend === 'down' ? COLORS.danger : COLORS.warning} 
              />
            </View>
            <Text style={styles.insightValue}>{insight.value}</Text>
            <Text style={styles.insightDescription}>{insight.description}</Text>
          </View>
        ))}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
          style={styles.loadingGradient}
        >
          <ActivityIndicator size="large" color={COLORS.text.white} />
          <Text style={styles.loadingText}>Loading Analytics...</Text>
        </LinearGradient>
      </View>
    );
  }

  const metrics = calculateMetrics();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <LinearGradient
        colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>📈 Department Analytics</Text>
          <Text style={styles.headerSubtitle}>{user?.department || 'Department'} Performance Metrics</Text>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {renderPeriodSelector()}
        
        <View style={styles.metricsGrid}>
          {renderMetricCard('Total Issues', metrics.totalIssues, 'list', COLORS.primary)}
          {renderMetricCard('Resolution Rate', `${metrics.resolutionRate}%`, 'checkmark-circle', COLORS.success)}
          {renderMetricCard('In Progress', metrics.inProgressIssues, 'time', COLORS.info)}
          {renderMetricCard('Avg Resolution', `${metrics.avgResolutionTime}d`, 'speedometer', COLORS.warning)}
        </View>

        {renderStatusBreakdown()}
        {renderPriorityBreakdown()}
        {renderPerformanceInsights()}
        
        <View style={styles.additionalMetrics}>
          <Text style={styles.chartTitle}>📋 Additional Metrics</Text>
          <View style={styles.additionalMetricsGrid}>
            {renderMetricCard('Total Reports', metrics.totalReports, 'document-text', COLORS.secondary)}
            {renderMetricCard('High Severity', metrics.highSeverityIssues, 'warning', COLORS.danger)}
            {renderMetricCard('Pending Issues', metrics.pendingIssues, 'hourglass', COLORS.warning)}
            {renderMetricCard('Resolved Issues', metrics.resolvedIssues, 'checkmark-done', COLORS.success)}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
  },
  loadingGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.medium,
    marginTop: SPACING.md,
  },
  header: {
    paddingTop: 50,
    paddingBottom: SPACING.lg,
    paddingHorizontal: SPACING.md,
  },
  headerContent: {
    marginBottom: SPACING.lg,
  },
  headerTitle: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
  },
  headerSubtitle: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.md,
    opacity: 0.9,
    marginTop: 4,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    marginBottom: SPACING.lg,
    ...SHADOWS.small,
  },
  periodButton: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    alignItems: 'center',
  },
  activePeriodButton: {
    backgroundColor: COLORS.primary,
  },
  periodButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontWeight: FONTS.weights.medium,
  },
  activePeriodButtonText: {
    color: COLORS.text.white,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  metricCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    width: (screenWidth - SPACING.md * 3) / 2,
    marginBottom: SPACING.md,
    borderLeftWidth: 4,
    ...SHADOWS.small,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  metricTitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginLeft: SPACING.xs,
    fontWeight: FONTS.weights.medium,
  },
  metricValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    marginBottom: SPACING.xs,
  },
  metricSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
  },
  chartContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.small,
  },
  chartTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  chartContent: {
    marginTop: SPACING.sm,
  },
  chartItem: {
    marginBottom: SPACING.md,
  },
  chartItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  chartColorIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: SPACING.sm,
  },
  chartItemLabel: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.primary,
    fontWeight: FONTS.weights.medium,
  },
  chartItemPercentage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontWeight: FONTS.weights.bold,
  },
  chartBar: {
    height: 8,
    backgroundColor: COLORS.text.light,
    borderRadius: 4,
    marginBottom: SPACING.xs,
  },
  chartBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  chartItemCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
  },
  emptyChart: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyChartText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
  },
  priorityGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  priorityCard: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
    marginHorizontal: SPACING.xs,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.sm,
  },
  priorityIndicator: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginBottom: SPACING.sm,
  },
  priorityLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  priorityCount: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    marginBottom: SPACING.xs,
  },
  priorityPercentage: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
  },
  insightsContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.small,
  },
  insightCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  insightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  insightTitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    fontWeight: FONTS.weights.medium,
  },
  insightValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  insightDescription: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
  },
  additionalMetrics: {
    marginBottom: SPACING.xl,
  },
  additionalMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});

export default DepartmentAnalytics;
