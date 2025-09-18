import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Feather from "react-native-vector-icons/Feather";
import FieldWorkerDashboard from "../screens/FieldWorker/Dashboard";
import AssignedTasks from "../screens/FieldWorker/AssignedTasks";
import TaskCompletionScreen from "../screens/FieldWorker/TaskCompletionScreen";
import TaskCompletion from "../screens/FieldWorker/TaskCompletion";
import WorkHistory from "../screens/FieldWorker/WorkHistory";
import FieldWorkerProfile from "../screens/FieldWorker/Profile";

const Tab = createBottomTabNavigator();

const FieldWorkerNavigator = () => {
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
        component={FieldWorkerDashboard}
        options={{
          tabBarLabel: "Dashboard",
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="AssignedTasks"
        component={AssignedTasks}
        options={{
          tabBarLabel: "My Tasks",
          tabBarIcon: ({ color, size }) => (
            <Feather name="clipboard" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="TaskCompletion"
        component={TaskCompletion}
        options={{
          tabBarLabel: "Complete Task",
          tabBarIcon: ({ color, size }) => (
            <Feather name="check-circle" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="WorkHistory"
        component={WorkHistory}
        options={{
          tabBarLabel: "History",
          tabBarIcon: ({ color, size }) => (
            <Feather name="clock" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={FieldWorkerProfile}
        options={{
          tabBarLabel: "Profile",
          tabBarIcon: ({ color, size }) => (
            <Feather name="user" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default FieldWorkerNavigator;
