import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from '../../components/GradientBackground';
import firebaseService, { Report } from '../../services/firebaseService';

interface DepartmentReportsScreenProps {
  route?: {
    params?: {
      department: string;
      userRole?: string;
    };
  };
}

export default function DepartmentReportsScreen({ route }: DepartmentReportsScreenProps) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [distributionStats, setDistributionStats] = useState<any>(null);
  
  const department = route?.params?.department || 'Sanitation';
  const userRole = route?.params?.userRole || 'department_admin';

  useEffect(() => {
    loadDepartmentReports();
    if (userRole === 'municipality_admin') {
      loadDistributionStats();
    }
  }, [department]);

  const loadDepartmentReports = async () => {
    try {
      setLoading(true);
      console.log(`🔄 Loading reports for ${department} department...`);
      
      // Fetch reports for this specific department
      const departmentReports = await firebaseService.getReportsByDepartment(department);
      setReports(departmentReports);
      
      console.log(`✅ Loaded ${departmentReports.length} reports for ${department} department`);
    } catch (error) {
      console.error('Error loading department reports:', error);
      Alert.alert('Error', 'Failed to load department reports. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadDistributionStats = async () => {
    try {
      const validation = await firebaseService.validateReportDistribution();
      setDistributionStats(validation);
    } catch (error) {
      console.error('Error loading distribution stats:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDepartmentReports();
    if (userRole === 'municipality_admin') {
      await loadDistributionStats();
    }
    setRefreshing(false);
  };

  const validateDepartmentAccess = async () => {
    try {
      Alert.alert('Validating...', 'Checking department access to reports');
      const isValid = await firebaseService.verifyDepartmentAccess();
      
      if (isValid) {
        Alert.alert(
          'Validation Successful ✅',
          'All departments can access their assigned reports correctly.'
        );
      } else {
        Alert.alert(
          'Validation Failed ❌',
          'Some departments have report access issues. Check console for details.'
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to validate department access.');
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'high':
        return '#FF6B6B';
      case 'medium':
        return '#FFD93D';
      case 'low':
        return '#6BCF7F';
      default:
        return '#95A5A6';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return '#F39C12';
      case 'assigned':
        return '#3498DB';
      case 'in_progress':
        return '#9B59B6';
      case 'resolved':
        return '#27AE60';
      case 'rejected':
        return '#E74C3C';
      default:
        return '#95A5A6';
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const renderReport = ({ item }: { item: Report }) => (
    <TouchableOpacity style={styles.reportCard}>
      <View style={styles.reportHeader}>
        <View style={styles.reportTitleContainer}>
          <Text style={styles.reportCategory}>{item.category}</Text>
          <Text style={styles.reportId}>ID: {item.id.substring(0, 8)}...</Text>
        </View>
        <View style={styles.statusContainer}>
          <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(item.severity) }]}>
            <Text style={styles.badgeText}>{item.severity.toUpperCase()}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.badgeText}>{item.status.toUpperCase()}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.reportDescription} numberOfLines={2}>
        {item.description}
      </Text>

      <View style={styles.locationContainer}>
        <Ionicons name="location-outline" size={16} color="#666" />
        <Text style={styles.locationText} numberOfLines={1}>
          {item.location.address}
        </Text>
      </View>

      <View style={styles.reportFooter}>
        <View style={styles.userContainer}>
          <Ionicons name="person-outline" size={16} color="#666" />
          <Text style={styles.userText}>{item.user.email}</Text>
        </View>
        <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
      </View>

      <View style={styles.metadataContainer}>
        <Text style={styles.metadataText}>District: {item.district}</Text>
        <Text style={styles.metadataText}>Priority: {item.priority}</Text>
        <Text style={styles.metadataText}>Images: {item.images.length}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderDistributionStats = () => {
    if (!distributionStats || userRole !== 'municipality_admin') return null;

    return (
      <View style={styles.statsContainer}>
        <Text style={styles.statsTitle}>📊 Report Distribution Overview</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{distributionStats.totalReports}</Text>
            <Text style={styles.statLabel}>Total Reports</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{Object.keys(distributionStats.departmentDistribution).length}</Text>
            <Text style={styles.statLabel}>Departments</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: distributionStats.unassignedReports > 0 ? '#FF6B6B' : '#6BCF7F' }]}>
              {distributionStats.unassignedReports}
            </Text>
            <Text style={styles.statLabel}>Unassigned</Text>
          </View>
        </View>
        
        <Text style={styles.departmentBreakdownTitle}>Department Breakdown:</Text>
        {Object.entries(distributionStats.departmentDistribution).map(([dept, count]) => (
          <View key={dept} style={styles.departmentItem}>
            <Text style={styles.departmentName}>{dept}</Text>
            <Text style={styles.departmentCount}>{count as number} reports</Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{department} Department</Text>
          <Text style={styles.subtitle}>Municipal Reports Dashboard</Text>
        </View>

        {/* Admin Controls */}
        {userRole === 'municipality_admin' && (
          <View style={styles.adminControls}>
            <TouchableOpacity style={styles.validateButton} onPress={validateDepartmentAccess}>
              <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
              <Text style={styles.validateButtonText}>Validate Access</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Distribution Stats for Admin */}
        {renderDistributionStats()}

        {/* Department Reports */}
        <View style={styles.reportsSection}>
          <Text style={styles.sectionTitle}>
            📋 {department} Reports ({reports.length})
          </Text>
          
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.loadingText}>Loading {department} reports...</Text>
            </View>
          ) : (
            <FlatList
              data={reports}
              keyExtractor={(item) => item.id}
              renderItem={renderReport}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />
              }
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Ionicons name="document-outline" size={64} color="#ccc" />
                  <Text style={styles.emptyText}>No reports found</Text>
                  <Text style={styles.emptySubtext}>
                    No reports assigned to {department} department
                  </Text>
                </View>
              }
              contentContainerStyle={reports.length === 0 ? styles.emptyListContainer : undefined}
            />
          )}
        </View>

        {/* Footer Stats */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            ✅ Showing all reports assigned to {department} department
          </Text>
          <Text style={styles.footerSubtext}>
            Last updated: {new Date().toLocaleTimeString()}
          </Text>
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#E8F4FD',
    marginTop: 4,
  },
  adminControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  validateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  validateButtonText: {
    color: '#fff',
    marginLeft: 8,
    fontWeight: '500',
  },
  statsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: '#E8F4FD',
    marginTop: 4,
  },
  departmentBreakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  departmentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  departmentName: {
    color: '#E8F4FD',
    fontSize: 14,
  },
  departmentCount: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  reportsSection: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  reportCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reportTitleContainer: {
    flex: 1,
  },
  reportCategory: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 2,
  },
  reportId: {
    fontSize: 12,
    color: '#7F8C8D',
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  reportDescription: {
    fontSize: 14,
    color: '#34495E',
    lineHeight: 20,
    marginBottom: 12,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
    flex: 1,
  },
  reportFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  dateText: {
    fontSize: 12,
    color: '#999',
  },
  metadataContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  metadataText: {
    fontSize: 12,
    color: '#666',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: 12,
    fontSize: 16,
  },
  emptyListContainer: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#E8F4FD',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  footer: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  footerText: {
    color: '#E8F4FD',
    fontSize: 14,
    fontWeight: '500',
  },
  footerSubtext: {
    color: '#B0C4DE',
    fontSize: 12,
    marginTop: 4,
  },
});
