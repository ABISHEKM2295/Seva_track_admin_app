import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert,
  Switch,
  TextInput,
  Modal,
  StatusBar,
  ActivityIndicator
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useUser } from "../../contexts/UserContext";
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from "../../constants/theme";

interface DepartmentSettings {
  notifications: {
    newIssues: boolean;
    issueUpdates: boolean;
    completions: boolean;
    emergencyAlerts: boolean;
  };
  workHours: {
    startTime: string;
    endTime: string;
    workDays: string[];
  };
  autoAssignment: {
    enabled: boolean;
    maxIssuesPerWorker: number;
    priorityBased: boolean;
  };
  escalation: {
    enabled: boolean;
    timeThreshold: number; // hours
    escalateTo: string;
  };
  reporting: {
    dailyReports: boolean;
    weeklyReports: boolean;
    monthlyReports: boolean;
    reportEmail: string;
  };
}

const DepartmentSettings = () => {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<DepartmentSettings>({
    notifications: {
      newIssues: true,
      issueUpdates: true,
      completions: true,
      emergencyAlerts: true,
    },
    workHours: {
      startTime: '09:00',
      endTime: '17:00',
      workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    autoAssignment: {
      enabled: true,
      maxIssuesPerWorker: 5,
      priorityBased: true,
    },
    escalation: {
      enabled: true,
      timeThreshold: 24,
      escalateTo: 'municipality_admin',
    },
    reporting: {
      dailyReports: false,
      weeklyReports: true,
      monthlyReports: true,
      reportEmail: user?.email || '',
    },
  });
  
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'workHours' | 'escalation' | 'reporting' | null>(null);

  const saveSettings = async () => {
    try {
      setLoading(true);
      // In a real app, this would save to Firebase
      console.log('💾 Saving department settings:', settings);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      Alert.alert('Success', 'Settings saved successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const resetSettings = () => {
    Alert.alert(
      'Reset Settings',
      'Are you sure you want to reset all settings to default values?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setSettings({
              notifications: {
                newIssues: true,
                issueUpdates: true,
                completions: true,
                emergencyAlerts: true,
              },
              workHours: {
                startTime: '09:00',
                endTime: '17:00',
                workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
              },
              autoAssignment: {
                enabled: true,
                maxIssuesPerWorker: 5,
                priorityBased: true,
              },
              escalation: {
                enabled: true,
                timeThreshold: 24,
                escalateTo: 'municipality_admin',
              },
              reporting: {
                dailyReports: false,
                weeklyReports: true,
                monthlyReports: true,
                reportEmail: user?.email || '',
              },
            });
            Alert.alert('Success', 'Settings reset to default values');
          }
        }
      ]
    );
  };

  const renderSettingSection = (title: string, icon: string, children: React.ReactNode) => (
    <View style={styles.settingSection}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon as any} size={24} color={COLORS.primary} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );

  const renderToggleSetting = (
    label: string, 
    value: boolean, 
    onToggle: (value: boolean) => void,
    description?: string
  ) => (
    <View style={styles.settingItem}>
      <View style={styles.settingInfo}>
        <Text style={styles.settingLabel}>{label}</Text>
        {description && <Text style={styles.settingDescription}>{description}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: COLORS.text.light, true: COLORS.primary + '40' }}
        thumbColor={value ? COLORS.primary : COLORS.text.secondary}
      />
    </View>
  );

  const renderClickableSetting = (
    label: string,
    value: string,
    onPress: () => void,
    description?: string
  ) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress}>
      <View style={styles.settingInfo}>
        <Text style={styles.settingLabel}>{label}</Text>
        {description && <Text style={styles.settingDescription}>{description}</Text>}
        <Text style={styles.settingValue}>{value}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.text.secondary} />
    </TouchableOpacity>
  );

  const renderWorkHoursModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={modalVisible && modalType === 'workHours'}
      onRequestClose={() => setModalVisible(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Work Hours Configuration</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={COLORS.text.primary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalBody}>
            <View style={styles.timeInputContainer}>
              <Text style={styles.inputLabel}>Start Time</Text>
              <TextInput
                style={styles.timeInput}
                value={settings.workHours.startTime}
                onChangeText={(text) => setSettings(prev => ({
                  ...prev,
                  workHours: { ...prev.workHours, startTime: text }
                }))}
                placeholder="09:00"
              />
            </View>
            
            <View style={styles.timeInputContainer}>
              <Text style={styles.inputLabel}>End Time</Text>
              <TextInput
                style={styles.timeInput}
                value={settings.workHours.endTime}
                onChangeText={(text) => setSettings(prev => ({
                  ...prev,
                  workHours: { ...prev.workHours, endTime: text }
                }))}
                placeholder="17:00"
              />
            </View>
            
            <Text style={styles.inputLabel}>Work Days</Text>
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
              <View key={day} style={styles.dayItem}>
                <Text style={styles.dayLabel}>{day}</Text>
                <Switch
                  value={settings.workHours.workDays.includes(day)}
                  onValueChange={(enabled) => {
                    setSettings(prev => ({
                      ...prev,
                      workHours: {
                        ...prev.workHours,
                        workDays: enabled 
                          ? [...prev.workHours.workDays, day]
                          : prev.workHours.workDays.filter(d => d !== day)
                      }
                    }));
                  }}
                  trackColor={{ false: COLORS.text.light, true: COLORS.primary + '40' }}
                  thumbColor={settings.workHours.workDays.includes(day) ? COLORS.primary : COLORS.text.secondary}
                />
              </View>
            ))}
          </ScrollView>
          
          <TouchableOpacity 
            style={styles.modalSaveButton}
            onPress={() => setModalVisible(false)}
          >
            <Text style={styles.modalSaveButtonText}>Save Changes</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <LinearGradient
        colors={[COLORS.primary, COLORS.secondary, COLORS.tertiary]}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>⚙️ Department Settings</Text>
          <Text style={styles.headerSubtitle}>{user?.department || 'Department'} Configuration</Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderSettingSection('🔔 Notifications', 'notifications', (
          <>
            {renderToggleSetting(
              'New Issues',
              settings.notifications.newIssues,
              (value) => setSettings(prev => ({
                ...prev,
                notifications: { ...prev.notifications, newIssues: value }
              })),
              'Get notified when new issues are reported'
            )}
            {renderToggleSetting(
              'Issue Updates',
              settings.notifications.issueUpdates,
              (value) => setSettings(prev => ({
                ...prev,
                notifications: { ...prev.notifications, issueUpdates: value }
              })),
              'Get notified when issues are updated'
            )}
            {renderToggleSetting(
              'Completions',
              settings.notifications.completions,
              (value) => setSettings(prev => ({
                ...prev,
                notifications: { ...prev.notifications, completions: value }
              })),
              'Get notified when issues are completed'
            )}
            {renderToggleSetting(
              'Emergency Alerts',
              settings.notifications.emergencyAlerts,
              (value) => setSettings(prev => ({
                ...prev,
                notifications: { ...prev.notifications, emergencyAlerts: value }
              })),
              'Get notified for high-priority emergency issues'
            )}
          </>
        ))}

        {renderSettingSection('🕒 Work Hours', 'time', (
          <>
            {renderClickableSetting(
              'Operating Hours',
              `${settings.workHours.startTime} - ${settings.workHours.endTime}`,
              () => {
                setModalType('workHours');
                setModalVisible(true);
              },
              'Configure department working hours'
            )}
            {renderClickableSetting(
              'Work Days',
              `${settings.workHours.workDays.length} days/week`,
              () => {
                setModalType('workHours');
                setModalVisible(true);
              },
              'Select operational days of the week'
            )}
          </>
        ))}

        {renderSettingSection('🤖 Auto Assignment', 'git-branch', (
          <>
            {renderToggleSetting(
              'Enable Auto Assignment',
              settings.autoAssignment.enabled,
              (value) => setSettings(prev => ({
                ...prev,
                autoAssignment: { ...prev.autoAssignment, enabled: value }
              })),
              'Automatically assign new issues to available workers'
            )}
            {renderToggleSetting(
              'Priority-Based Assignment',
              settings.autoAssignment.priorityBased,
              (value) => setSettings(prev => ({
                ...prev,
                autoAssignment: { ...prev.autoAssignment, priorityBased: value }
              })),
              'Assign high-priority issues to experienced workers'
            )}
            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Max Issues Per Worker</Text>
                <Text style={styles.settingDescription}>Maximum concurrent issues per field worker</Text>
              </View>
              <View style={styles.numberInputContainer}>
                <TouchableOpacity
                  style={styles.numberButton}
                  onPress={() => setSettings(prev => ({
                    ...prev,
                    autoAssignment: {
                      ...prev.autoAssignment,
                      maxIssuesPerWorker: Math.max(1, prev.autoAssignment.maxIssuesPerWorker - 1)
                    }
                  }))}
                >
                  <Ionicons name="remove" size={16} color={COLORS.text.white} />
                </TouchableOpacity>
                <Text style={styles.numberValue}>{settings.autoAssignment.maxIssuesPerWorker}</Text>
                <TouchableOpacity
                  style={styles.numberButton}
                  onPress={() => setSettings(prev => ({
                    ...prev,
                    autoAssignment: {
                      ...prev.autoAssignment,
                      maxIssuesPerWorker: Math.min(20, prev.autoAssignment.maxIssuesPerWorker + 1)
                    }
                  }))}
                >
                  <Ionicons name="add" size={16} color={COLORS.text.white} />
                </TouchableOpacity>
              </View>
            </View>
          </>
        ))}

        {renderSettingSection('⚡ Escalation Rules', 'arrow-up-circle', (
          <>
            {renderToggleSetting(
              'Enable Auto Escalation',
              settings.escalation.enabled,
              (value) => setSettings(prev => ({
                ...prev,
                escalation: { ...prev.escalation, enabled: value }
              })),
              'Automatically escalate unresolved issues'
            )}
            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Escalation Threshold</Text>
                <Text style={styles.settingDescription}>Hours before escalating unresolved issues</Text>
              </View>
              <View style={styles.numberInputContainer}>
                <TouchableOpacity
                  style={styles.numberButton}
                  onPress={() => setSettings(prev => ({
                    ...prev,
                    escalation: {
                      ...prev.escalation,
                      timeThreshold: Math.max(1, prev.escalation.timeThreshold - 1)
                    }
                  }))}
                >
                  <Ionicons name="remove" size={16} color={COLORS.text.white} />
                </TouchableOpacity>
                <Text style={styles.numberValue}>{settings.escalation.timeThreshold}h</Text>
                <TouchableOpacity
                  style={styles.numberButton}
                  onPress={() => setSettings(prev => ({
                    ...prev,
                    escalation: {
                      ...prev.escalation,
                      timeThreshold: Math.min(168, prev.escalation.timeThreshold + 1)
                    }
                  }))}
                >
                  <Ionicons name="add" size={16} color={COLORS.text.white} />
                </TouchableOpacity>
              </View>
            </View>
          </>
        ))}

        {renderSettingSection('📊 Reporting', 'bar-chart', (
          <>
            {renderToggleSetting(
              'Daily Reports',
              settings.reporting.dailyReports,
              (value) => setSettings(prev => ({
                ...prev,
                reporting: { ...prev.reporting, dailyReports: value }
              })),
              'Receive daily performance reports'
            )}
            {renderToggleSetting(
              'Weekly Reports',
              settings.reporting.weeklyReports,
              (value) => setSettings(prev => ({
                ...prev,
                reporting: { ...prev.reporting, weeklyReports: value }
              })),
              'Receive weekly summary reports'
            )}
            {renderToggleSetting(
              'Monthly Reports',
              settings.reporting.monthlyReports,
              (value) => setSettings(prev => ({
                ...prev,
                reporting: { ...prev.reporting, monthlyReports: value }
              })),
              'Receive monthly analytics reports'
            )}
            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Report Email</Text>
                <Text style={styles.settingDescription}>Email address for receiving reports</Text>
              </View>
            </View>
            <TextInput
              style={styles.emailInput}
              value={settings.reporting.reportEmail}
              onChangeText={(text) => setSettings(prev => ({
                ...prev,
                reporting: { ...prev.reporting, reportEmail: text }
              }))}
              placeholder="admin@department.gov.in"
              keyboardType="email-address"
            />
          </>
        ))}

        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.saveButton]}
            onPress={saveSettings}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={COLORS.text.white} />
            ) : (
              <>
                <Ionicons name="save" size={20} color={COLORS.text.white} />
                <Text style={styles.actionButtonText}>Save Settings</Text>
              </>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.resetButton]}
            onPress={resetSettings}
          >
            <Ionicons name="refresh" size={20} color={COLORS.text.white} />
            <Text style={styles.actionButtonText}>Reset to Default</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      
      {renderWorkHoursModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
  settingSection: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.small,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.text.light,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginLeft: SPACING.sm,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.text.light + '30',
  },
  settingInfo: {
    flex: 1,
    marginRight: SPACING.md,
  },
  settingLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  settingDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
  },
  settingValue: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: FONTS.weights.medium,
    marginTop: SPACING.xs,
  },
  numberInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  numberButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.xs,
  },
  numberValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginHorizontal: SPACING.md,
    minWidth: 40,
    textAlign: 'center',
  },
  emailInput: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    borderWidth: 1,
    borderColor: COLORS.text.light,
    marginTop: SPACING.sm,
  },
  actionButtons: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
  },
  saveButton: {
    backgroundColor: COLORS.success,
  },
  resetButton: {
    backgroundColor: COLORS.warning,
  },
  actionButtonText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    marginLeft: SPACING.sm,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    width: '90%',
    maxHeight: '80%',
    ...SHADOWS.large,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.text.light,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  modalBody: {
    padding: SPACING.lg,
    maxHeight: 400,
  },
  timeInputContainer: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  timeInput: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
    borderWidth: 1,
    borderColor: COLORS.text.light,
  },
  dayItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  dayLabel: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.primary,
  },
  modalSaveButton: {
    backgroundColor: COLORS.primary,
    margin: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  modalSaveButtonText: {
    color: COLORS.text.white,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
  },
});

export default DepartmentSettings;
