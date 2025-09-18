import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Feather from "react-native-vector-icons/Feather";
import DepartmentDashboard from "../screens/DepartmentAdmin/Dashboard";
import WorkAssignmentScreen from "../screens/DepartmentAdmin/WorkAssignmentScreen";
import EnhancedDepartmentComplaints from "../screens/DepartmentAdmin/EnhancedComplaints";
import TaskApproval from "../screens/DepartmentAdmin/TaskApproval";
import FieldWorkerManagement from "../screens/DepartmentAdmin/FieldWorkerManagement";
import DepartmentAnalytics from "../screens/DepartmentAdmin/Analytics";
import DepartmentSettings from "../screens/DepartmentAdmin/Settings";

const Tab = createBottomTabNavigator();

const DepartmentAdminNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#FF9933",
        tabBarInactiveTintColor: "gray",
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopWidth: 1,
          borderTopColor: "#e0e0e0",
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DepartmentDashboard}
        options={{
          tabBarLabel: "Dashboard",
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="WorkAssignment"
        component={WorkAssignmentScreen}
        options={{
          tabBarLabel: "Assign Work",
          tabBarIcon: ({ color, size }) => (
            <Feather name="clipboard" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Complaints"
        component={EnhancedDepartmentComplaints}
        options={{
          tabBarLabel: "Issues",
          tabBarIcon: ({ color, size }) => (
            <Feather name="alert-circle" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="TaskApproval"
        component={TaskApproval}
        options={{
          tabBarLabel: "Approvals",
          tabBarIcon: ({ color, size }) => (
            <Feather name="check-circle" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="FieldWorkers"
        component={FieldWorkerManagement}
        options={{
          tabBarLabel: "Field Workers",
          tabBarIcon: ({ color, size }) => (
            <Feather name="users" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={DepartmentAnalytics}
        options={{
          tabBarLabel: "Analytics",
          tabBarIcon: ({ color, size }) => (
            <Feather name="bar-chart-2" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={DepartmentSettings}
        options={{
          tabBarLabel: "Settings",
          tabBarIcon: ({ color, size }) => (
            <Feather name="settings" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default DepartmentAdminNavigator;
