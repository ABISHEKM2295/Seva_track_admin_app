import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from "../../components/GradientBackground";
import { useUser } from "../../contexts/UserContext";
import firebaseService, { Issue } from "../../services/firebaseService";

const FieldWorkerDashboard = ({ navigation }: any) => {
  const { user, logout } = useUser();
  const [assignedTasks, setAssignedTasks] = useState<Issue[]>([]);
  const [completedTasks, setCompletedTasks] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalAssigned: 0,
    inProgress: 0,
    completed: 0,
    completionRate: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load all issues and filter by field worker
      const allIssues = await firebaseService.getIssues();
      
      console.log('🔍 Debug - User:', user);
      console.log('🔍 Debug - All Issues:', allIssues.length);
      console.log('🔍 Debug - Sample Issue:', allIssues[0]);
      
      // Filter tasks assigned to current field worker specifically
      const assignedTasks = allIssues.filter((issue: Issue) => {
        const assignedObj = issue.assignedTo as any;
        const isAssignedToWorker = (assignedObj?.workerId === user?.id) || 
                                  (issue.fieldWorkerId === user?.id) ||
                                  (typeof assignedObj === 'string' && assignedObj === user?.id);
        const isAssignedStatus = issue.status === 'assigned';
        
        console.log(`🔍 Issue ${issue.id}: assignedTo="${JSON.stringify(assignedObj)}", fieldWorkerId="${issue.fieldWorkerId}", user.id="${user?.id}"`);
        console.log(`🔍 Is assigned to worker: ${isAssignedToWorker}, is assigned status: ${isAssignedStatus}`);
        
        // Show only tasks assigned to this specific worker
        const shouldShow = isAssignedToWorker && isAssignedStatus;
        
        if (shouldShow) {
          console.log(`✅ Task ${issue.id} included for worker ${user?.id}`);
        }
        
        return shouldShow;
      });
      
      const inProgressTasks = allIssues.filter((issue: Issue) => {
        const assignedObj = issue.assignedTo as any;
        const isAssignedToWorker = (assignedObj?.workerId === user?.id) || 
                                  (issue.fieldWorkerId === user?.id) ||
                                  (typeof assignedObj === 'string' && assignedObj === user?.id);
        return isAssignedToWorker && issue.status === 'in_progress';
      });
      
      const completedTasks = allIssues.filter((issue: Issue) => {
        const assignedObj = issue.assignedTo as any;
        const isAssignedToWorker = (assignedObj?.workerId === user?.id) || 
                                  (issue.fieldWorkerId === user?.id) ||
                                  (typeof assignedObj === 'string' && assignedObj === user?.id);
        const isCompletedStatus = issue.status === 'resolved' || issue.status === 'review';
        return isCompletedStatus && isAssignedToWorker;
      });

      console.log('🔍 Final counts - Assigned:', assignedTasks.length, 'InProgress:', inProgressTasks.length, 'Completed:', completedTasks.length);
      
      const allAssigned = [...assignedTasks, ...inProgressTasks];
      setAssignedTasks(allAssigned);
      setCompletedTasks(completedTasks);

      // Calculate stats
      const totalAssigned = allAssigned.length + completedTasks.length;
      const completionRate = totalAssigned > 0 ? (completedTasks.length / totalAssigned) * 100 : 0;

      setStats({
        totalAssigned: allAssigned.length,
        inProgress: inProgressTasks.length,
        completed: completedTasks.length,
        completionRate: Math.round(completionRate),
      });

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const handleTaskPress = (task: Issue) => {
    if (task.status === 'assigned') {
      Alert.alert(
        '📸 Start Work - Photo Required',
        'To start this task, you need to take "before" photos to document the current condition. This ensures accountability and helps track progress.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: '📷 Take Photos & Start',
            onPress: () => {
              // Navigate directly to TaskCompletion for photo capture
              navigation.navigate('TaskCompletion', { taskId: task.id });
            },
          },
        ]
      );
    } else if (task.status === 'in_progress') {
      navigation.navigate('TaskCompletion', { taskId: task.id });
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#FF4757';
      case 'medium': return '#FFA726';
      case 'low': return '#66BB6A';
      default: return '#757575';
    }
  };

  const getDepartmentIcon = (department: string) => {
    switch (department) {
      case 'water': return 'water';
      case 'drainage': return 'layers';
      case 'electrical': return 'flash';
      case 'road': return 'car';
      default: return 'construct';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'assigned': return 'time';
      case 'in_progress': return 'play-circle';
      case 'resolved': return 'checkmark-circle';
      default: return 'help-circle';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return '#FF9800';
      case 'in_progress': return '#2196F3';
      case 'resolved': return '#4CAF50';
      default: return '#757575';
    }
  };

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading your dashboard...</Text>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.nameText}>{user?.name}</Text>
            <Text style={styles.roleText}>Field Worker • {user?.department} Department</Text>
          </View>
          <TouchableOpacity style={styles.logoutButton} onPress={logout}>
            <Ionicons name="log-out" size={24} color="#FF9933" />
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: '#2196F3' }]}>
            <Ionicons name="briefcase" size={24} color="#FFF" />
            <Text style={styles.statNumber}>{stats.totalAssigned}</Text>
            <Text style={styles.statLabel}>Total Assigned</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#FF9800' }]}>
            <Ionicons name="play-circle" size={24} color="#FFF" />
            <Text style={styles.statNumber}>{stats.inProgress}</Text>
            <Text style={styles.statLabel}>In Progress</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#4CAF50' }]}>
            <Ionicons name="checkmark-circle" size={24} color="#FFF" />
            <Text style={styles.statNumber}>{stats.completed}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        {/* Completion Rate */}
        <View style={styles.completionRateCard}>
          <View style={styles.completionRateHeader}>
            <Ionicons name="trending-up" size={24} color="#4CAF50" />
            <Text style={styles.completionRateTitle}>Completion Rate</Text>
          </View>
          <Text style={styles.completionRateValue}>{stats.completionRate}%</Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${stats.completionRate}%` }
              ]}
            />
          </View>
          <Text style={styles.completionRateSubtext}>
            Keep up the great work! 🎯
          </Text>
        </View>

        {/* Active Tasks */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Tasks ({assignedTasks.length})</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('AssignedTasks')}
            >
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {assignedTasks.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="clipboard-outline" size={64} color="#FF9933" />
              <Text style={styles.emptyTitle}>🇮🇳 Ready for Service!</Text>
              <Text style={styles.emptySubtext}>
                No tasks assigned yet. Your Department Admin will assign work soon. Check back later or contact your supervisor.
              </Text>
              <TouchableOpacity 
                style={styles.refreshButton}
                onPress={loadDashboardData}
              >
                <Ionicons name="refresh" size={16} color="#FF9933" />
                <Text style={styles.refreshButtonText}>Refresh Tasks</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.refreshButton, { backgroundColor: '#2196F3', borderColor: '#2196F3', marginTop: 10 }]}
                onPress={async () => {
                  const allIssues = await firebaseService.getIssues();
                  Alert.alert('Debug Info', `Total Issues: ${allIssues.length}\nUser: ${user?.name}\nID: ${user?.id}\nDept: ${user?.department}`);
                }}
              >
                <Ionicons name="bug" size={16} color="#FFF" />
                <Text style={[styles.refreshButtonText, { color: '#FFF' }]}>Debug Info</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.refreshButton, { backgroundColor: '#4CAF50', borderColor: '#4CAF50', marginTop: 10 }]}
                onPress={async () => {
                  try {
                    const isConnected = await firebaseService.testFirebaseConnection();
                    if (isConnected) {
                      Alert.alert('🔥 Firebase Connected!', 'Connection to Firebase is working. Would you like to seed some test data?', [
                        { text: 'Cancel', style: 'cancel' },
                        { 
                          text: 'Seed Data', 
                          onPress: async () => {
                            try {
                              await firebaseService.seedInitialData();
                              Alert.alert('✅ Success', 'Test data has been added to Firebase!');
                              loadDashboardData();
                            } catch (error) {
                              Alert.alert('❌ Error', 'Failed to seed data: ' + error);
                            }
                          }
                        }
                      ]);
                    } else {
                      Alert.alert('❌ Firebase Error', 'Cannot connect to Firebase. Check your configuration.');
                    }
                  } catch (error) {
                    Alert.alert('❌ Error', 'Firebase test failed: ' + error);
                  }
                }}
              >
                <Ionicons name="cloud-upload" size={16} color="#FFF" />
                <Text style={[styles.refreshButtonText, { color: '#FFF' }]}>Test Firebase</Text>
              </TouchableOpacity>
            </View>
          ) : (
            assignedTasks.slice(0, 3).map((task) => (
              <TouchableOpacity
                key={task.id}
                style={styles.taskCard}
                onPress={() => handleTaskPress(task)}
              >
                <View style={styles.taskHeader}>
                  <View style={styles.taskInfo}>
                    <Ionicons
                      name={getDepartmentIcon(task.department)}
                      size={20}
                      color="#007AFF"
                    />
                    <View style={styles.taskDetails}>
                      <Text style={styles.taskTitle} numberOfLines={2}>
                        {task.title}
                      </Text>
                      <Text style={styles.taskLocation} numberOfLines={1}>
                        📍 {task.location.address}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.taskBadges}>
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(task.status) }
                    ]}>
                      <Ionicons
                        name={getStatusIcon(task.status)}
                        size={12}
                        color="#FFF"
                      />
                      <Text style={styles.statusText}>
                        {task.status === 'in_progress' ? 'In Progress' : 'Assigned'}
                      </Text>
                    </View>
                    <View style={[
                      styles.priorityBadge,
                      { backgroundColor: getPriorityColor(task.priority) }
                    ]}>
                      <Text style={styles.priorityText}>
                        {task.priority.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.taskDescription} numberOfLines={2}>
                  {task.description}
                </Text>

                <View style={styles.taskFooter}>
                  <Text style={styles.taskDate}>
                    Assigned: {new Date(task.updatedAt).toLocaleDateString()}
                  </Text>
                  <View style={styles.taskAction}>
                    <Text style={[
                      styles.actionText,
                      { color: task.status === 'assigned' ? '#4CAF50' : '#2196F3' }
                    ]}>
                      {task.status === 'assigned' ? '📷 Take Photos & Start' : '🔧 Continue Work'}
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={task.status === 'assigned' ? '#4CAF50' : '#2196F3'}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Recent Completions */}
        {completedTasks.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Completions</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('WorkHistory')}
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {completedTasks.slice(0, 2).map((task) => (
              <View key={task.id} style={styles.completedTaskCard}>
                <View style={styles.completedTaskHeader}>
                  <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                  <Text style={styles.completedTaskTitle}>{task.title}</Text>
                </View>
                <Text style={styles.completedTaskDate}>
                  Completed: {task.resolvedAt ? new Date(task.resolvedAt).toLocaleDateString() : 'Recently'}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => navigation.navigate('AssignedTasks')}
            >
              <Ionicons name="list" size={24} color="#2196F3" />
              <Text style={styles.quickActionText}>All Tasks</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => navigation.navigate('TaskCompletion')}
            >
              <Ionicons name="checkmark-done" size={24} color="#4CAF50" />
              <Text style={styles.quickActionText}>Complete Task</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionButton}
              onPress={() => navigation.navigate('WorkHistory')}
            >
              <Ionicons name="time" size={24} color="#FF9800" />
              <Text style={styles.quickActionText}>Work History</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  userInfo: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 16,
    color: '#666',
  },
  nameText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 4,
  },
  roleText: {
    fontSize: 14,
    color: '#FF9933',
    fontWeight: '600',
  },
  logoutButton: {
    padding: 10,
    backgroundColor: '#FFF',
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    padding: 20,
    borderRadius: 15,
    marginHorizontal: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#FFF',
    marginTop: 4,
    textAlign: 'center',
  },
  completionRateCard: {
    backgroundColor: '#FFF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  completionRateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  completionRateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#003366',
    marginLeft: 8,
  },
  completionRateValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#4CAF50',
    textAlign: 'center',
    marginBottom: 10,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  completionRateSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#003366',
  },
  viewAllText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#003366',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  taskCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  taskInfo: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 10,
  },
  taskDetails: {
    flex: 1,
    marginLeft: 10,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 4,
  },
  taskLocation: {
    fontSize: 12,
    color: '#666',
  },
  taskBadges: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  statusText: {
    fontSize: 10,
    color: '#FFF',
    fontWeight: '600',
    marginLeft: 4,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFF',
  },
  taskDescription: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 12,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskDate: {
    fontSize: 12,
    color: '#999',
  },
  taskAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: 4,
  },
  completedTaskCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  completedTaskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  completedTaskTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#003366',
    marginLeft: 8,
    flex: 1,
  },
  completedTaskDate: {
    fontSize: 12,
    color: '#666',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  quickActionButton: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  quickActionText: {
    fontSize: 12,
    color: '#003366',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '600',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 16,
    borderWidth: 2,
    borderColor: '#FF9933',
  },
  refreshButtonText: {
    color: '#FF9933',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default FieldWorkerDashboard;
