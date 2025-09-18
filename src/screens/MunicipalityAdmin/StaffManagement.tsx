import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import GradientBackground from '../../components/GradientBackground';
import { useUser } from '../../contexts/UserContext';
import firebaseService, { FieldWorker } from '../../services/firebaseService';

interface Staff extends FieldWorker {
  role: string;
  status: 'active' | 'inactive';
  assignedTasks: number;
  completedTasks: number;
  joinedDate: Date;
  avatar?: string;
}

const StaffManagement = ({ navigation }: any) => {
  const { user } = useUser();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    phone: '',
    department: 'water' as const,
    role: 'Field Worker',
  });

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const fieldWorkers = await firebaseService.getFieldWorkers();
      // Transform FieldWorker data to Staff data
      const transformedStaff: Staff[] = fieldWorkers.map((worker: FieldWorker) => ({
        ...worker,
        role: 'Field Worker',
        status: worker.isActive ? 'active' : 'inactive' as 'active' | 'inactive',
        assignedTasks: worker.assignedIssues?.length || 0,
        completedTasks: worker.completedIssues?.length || 0,
        joinedDate: worker.createdAt || new Date().toISOString(),
      }));
      setStaff(transformedStaff);
    } catch (error) {
      console.error('Error loading staff:', error);
      // Fallback to mock data
      setStaff(mockStaffData);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStaff();
    setRefreshing(false);
  };

  const handleAddStaff = async () => {
    if (!newStaff.name || !newStaff.email || !newStaff.phone) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    try {
      const staffData = {
        ...newStaff,
        status: 'active' as const,
        assignedTasks: 0,
        completedTasks: 0,
        joinedDate: new Date(),
      };

      await firebaseService.createFieldWorker(staffData);
      Alert.alert('Success', 'Staff member added successfully');
      setAddModalVisible(false);
      setNewStaff({
        name: '',
        email: '',
        phone: '',
        department: 'water',
        role: 'Field Worker',
      });
      loadStaff();
    } catch (error) {
      Alert.alert('Error', 'Failed to add staff member');
    }
  };

  const handleEditStaff = (staffMember: Staff) => {
    setSelectedStaff(staffMember);
    setEditModalVisible(true);
  };

  const handleUpdateStaff = async () => {
    if (!selectedStaff) return;

    try {
      await firebaseService.updateFieldWorker(selectedStaff.id, selectedStaff);
      Alert.alert('Success', 'Staff member updated successfully');
      setEditModalVisible(false);
      setSelectedStaff(null);
      loadStaff();
    } catch (error) {
      Alert.alert('Error', 'Failed to update staff member');
    }
  };

  const handleToggleStatus = async (staffId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    
    Alert.alert(
      'Confirm Action',
      `Are you sure you want to ${newStatus === 'active' ? 'activate' : 'deactivate'} this staff member?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await firebaseService.updateFieldWorker(staffId, { isActive: newStatus === 'active' });
              loadStaff();
            } catch (error) {
              Alert.alert('Error', 'Failed to update staff status');
            }
          },
        },
      ]
    );
  };

  const getDepartmentColor = (department: string) => {
    switch (department) {
      case 'water': return '#2196F3';
      case 'drainage': return '#4CAF50';
      case 'electrical': return '#FF9800';
      case 'road': return '#F44336';
      default: return '#9C27B0';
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

  const filteredStaff = filter === 'all' 
    ? staff 
    : staff.filter(member => member.department === filter);

  const mockStaffData: Staff[] = [
    {
      id: '1',
      name: 'Rajesh Kumar',
      email: 'rajesh.kumar@municipality.gov.in',
      phone: '+91 9876543210',
      department: 'water',
      municipality: 'Ranchi Municipal Corporation',
      assignedIssues: ['issue1', 'issue2', 'issue3', 'issue4', 'issue5'],
      completedIssues: Array.from({length: 23}, (_, i) => `completed${i}`),
      rating: 4.5,
      isActive: true,
      createdAt: new Date('2023-01-15T00:00:00Z'),
      updatedAt: new Date(),
      role: 'Senior Field Worker',
      status: 'active',
      assignedTasks: 5,
      completedTasks: 23,
      joinedDate: new Date('2023-01-15'),
    },
    {
      id: '2',
      name: 'Priya Singh',
      email: 'priya.singh@municipality.gov.in',
      phone: '+91 9876543211',
      department: 'drainage',
      municipality: 'Ranchi Municipal Corporation',
      assignedIssues: ['issue6', 'issue7', 'issue8'],
      completedIssues: Array.from({length: 18}, (_, i) => `completed${i}`),
      rating: 4.2,
      isActive: true,
      createdAt: new Date('2023-03-20T00:00:00Z'),
      updatedAt: new Date(),
      role: 'Field Worker',
      status: 'active',
      assignedTasks: 3,
      completedTasks: 18,
      joinedDate: new Date('2023-03-20'),
    },
    {
      id: '3',
      name: 'Amit Sharma',
      email: 'amit.sharma@municipality.gov.in',
      phone: '+91 9876543212',
      department: 'electrical',
      municipality: 'Ranchi Municipal Corporation',
      assignedIssues: Array.from({length: 7}, (_, i) => `issue${i + 9}`),
      completedIssues: Array.from({length: 31}, (_, i) => `completed${i}`),
      rating: 4.8,
      isActive: true,
      createdAt: new Date('2022-11-10T00:00:00Z'),
      updatedAt: new Date(),
      role: 'Field Worker',
      status: 'active',
      assignedTasks: 7,
      completedTasks: 31,
      joinedDate: new Date('2022-11-10'),
    },
    {
      id: '4',
      name: 'Sunita Devi',
      email: 'sunita.devi@municipality.gov.in',
      phone: '+91 9876543213',
      department: 'road',
      municipality: 'Ranchi Municipal Corporation',
      assignedIssues: [],
      completedIssues: Array.from({length: 12}, (_, i) => `completed${i}`),
      rating: 3.9,
      isActive: false,
      createdAt: new Date('2023-06-05T00:00:00Z'),
      updatedAt: new Date(),
      role: 'Field Worker',
      status: 'inactive',
      assignedTasks: 0,
      completedTasks: 12,
      joinedDate: new Date('2023-06-05'),
    },
  ];

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading staff...</Text>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#003366" />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.title}>Staff Management</Text>
            <Text style={styles.subtitle}>{staff.length} Total Staff Members</Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setAddModalVisible(true)}
          >
            <Ionicons name="add" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: '#4CAF50' }]}>
            <Ionicons name="people" size={24} color="#FFF" />
            <Text style={styles.statNumber}>
              {staff.filter(s => s.status === 'active').length}
            </Text>
            <Text style={styles.statLabel}>Active Staff</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#FF9800' }]}>
            <Ionicons name="briefcase" size={24} color="#FFF" />
            <Text style={styles.statNumber}>
              {staff.reduce((sum, s) => sum + s.assignedTasks, 0)}
            </Text>
            <Text style={styles.statLabel}>Active Tasks</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#2196F3' }]}>
            <Ionicons name="checkmark-circle" size={24} color="#FFF" />
            <Text style={styles.statNumber}>
              {staff.reduce((sum, s) => sum + s.completedTasks, 0)}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        {/* Filter Buttons */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
          {['all', 'water', 'drainage', 'electrical', 'road', 'others'].map((dept) => (
            <TouchableOpacity
              key={dept}
              style={[
                styles.filterButton,
                filter === dept && styles.activeFilterButton,
                filter === dept && { backgroundColor: getDepartmentColor(dept) }
              ]}
              onPress={() => setFilter(dept)}
            >
              <Text style={[
                styles.filterText,
                filter === dept && styles.activeFilterText
              ]}>
                {dept === 'all' ? 'All Departments' : dept.charAt(0).toUpperCase() + dept.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Staff List */}
        <ScrollView
          style={styles.staffList}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {filteredStaff.map((member) => (
            <View key={member.id} style={styles.staffCard}>
              <View style={styles.staffHeader}>
                <View style={styles.staffInfo}>
                  <View style={styles.avatarContainer}>
                    {member.avatar ? (
                      <Image source={{ uri: member.avatar }} style={styles.avatar} />
                    ) : (
                      <View style={[styles.avatarPlaceholder, { backgroundColor: getDepartmentColor(member.department) }]}>
                        <Text style={styles.avatarText}>
                          {member.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <View style={[
                      styles.statusIndicator,
                      { backgroundColor: member.status === 'active' ? '#4CAF50' : '#F44336' }
                    ]} />
                  </View>
                  <View style={styles.staffDetails}>
                    <Text style={styles.staffName}>{member.name}</Text>
                    <Text style={styles.staffRole}>{member.role}</Text>
                    <View style={styles.departmentBadge}>
                      <Ionicons
                        name={getDepartmentIcon(member.department)}
                        size={12}
                        color={getDepartmentColor(member.department)}
                      />
                      <Text style={[styles.departmentText, { color: getDepartmentColor(member.department) }]}>
                        {member.department.charAt(0).toUpperCase() + member.department.slice(1)}
                      </Text>
                    </View>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.menuButton}
                  onPress={() => handleEditStaff(member)}
                >
                  <Ionicons name="ellipsis-vertical" size={20} color="#666" />
                </TouchableOpacity>
              </View>

              <View style={styles.staffStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{member.assignedTasks}</Text>
                  <Text style={styles.statName}>Active Tasks</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{member.completedTasks}</Text>
                  <Text style={styles.statName}>Completed</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {member.completedTasks > 0 
                      ? Math.round((member.completedTasks / (member.completedTasks + member.assignedTasks)) * 100)
                      : 0}%
                  </Text>
                  <Text style={styles.statName}>Success Rate</Text>
                </View>
              </View>

              <View style={styles.staffActions}>
                <TouchableOpacity style={styles.contactButton}>
                  <Ionicons name="call" size={16} color="#2196F3" />
                  <Text style={styles.contactText}>Call</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.contactButton}>
                  <Ionicons name="mail" size={16} color="#2196F3" />
                  <Text style={styles.contactText}>Email</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.statusButton,
                    { backgroundColor: member.status === 'active' ? '#F44336' : '#4CAF50' }
                  ]}
                  onPress={() => handleToggleStatus(member.id, member.status)}
                >
                  <Text style={styles.statusButtonText}>
                    {member.status === 'active' ? 'Deactivate' : 'Activate'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Add Staff Modal */}
        <Modal
          visible={addModalVisible}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setAddModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Staff Member</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter full name"
                  value={newStaff.name}
                  onChangeText={(text) => setNewStaff({ ...newStaff, name: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter email address"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={newStaff.email}
                  onChangeText={(text) => setNewStaff({ ...newStaff, email: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="+91 XXXXX XXXXX"
                  keyboardType="phone-pad"
                  value={newStaff.phone}
                  onChangeText={(text) => setNewStaff({ ...newStaff, phone: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Department *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={newStaff.department}
                    onValueChange={(value) => setNewStaff({ ...newStaff, department: value })}
                  >
                    <Picker.Item label="Water Department" value="water" />
                    <Picker.Item label="Drainage Department" value="drainage" />
                    <Picker.Item label="Electrical Department" value="electrical" />
                    <Picker.Item label="Road Department" value="road" />
                    <Picker.Item label="Others" value="others" />
                  </Picker>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Role</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Field Worker"
                  value={newStaff.role}
                  onChangeText={(text) => setNewStaff({ ...newStaff, role: text })}
                />
              </View>

              <TouchableOpacity style={styles.submitButton} onPress={handleAddStaff}>
                <Text style={styles.submitButtonText}>Add Staff Member</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </Modal>

        {/* Edit Staff Modal */}
        <Modal
          visible={editModalVisible}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setEditModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Staff Member</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            {selectedStaff && (
              <ScrollView style={styles.modalContent}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Full Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter full name"
                    value={selectedStaff.name}
                    onChangeText={(text) => setSelectedStaff({ ...selectedStaff, name: text })}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Email *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter email address"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={selectedStaff.email}
                    onChangeText={(text) => setSelectedStaff({ ...selectedStaff, email: text })}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Phone Number *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="+91 XXXXX XXXXX"
                    keyboardType="phone-pad"
                    value={selectedStaff.phone}
                    onChangeText={(text) => setSelectedStaff({ ...selectedStaff, phone: text })}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Role</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Field Worker"
                    value={selectedStaff.role}
                    onChangeText={(text) => setSelectedStaff({ ...selectedStaff, role: text })}
                  />
                </View>

                <TouchableOpacity style={styles.submitButton} onPress={handleUpdateStaff}>
                  <Text style={styles.submitButtonText}>Update Staff Member</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </Modal>
      </View>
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
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  backButton: {
    padding: 8,
    marginRight: 15,
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#003366',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#4CAF50',
    padding: 12,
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
    padding: 16,
    borderRadius: 12,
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
  filterContainer: {
    marginBottom: 20,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFF',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#DDD',
  },
  activeFilterButton: {
    borderColor: 'transparent',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeFilterText: {
    color: '#FFF',
  },
  staffList: {
    flex: 1,
  },
  staffCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  staffHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  staffInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  staffDetails: {
    flex: 1,
  },
  staffName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#003366',
    marginBottom: 4,
  },
  staffRole: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
  },
  departmentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  departmentText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  menuButton: {
    padding: 8,
  },
  staffStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F0F0F0',
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#003366',
  },
  statName: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  staffActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
  },
  contactText: {
    fontSize: 14,
    color: '#2196F3',
    marginLeft: 4,
    fontWeight: '600',
  },
  statusButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  statusButtonText: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#003366',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#DDD',
  },
  pickerContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD',
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default StaffManagement;
