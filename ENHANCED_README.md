# 🏛️ Civic Issue Reporting System - Government of Jharkhand

## 🇮🇳 Overview

A comprehensive civic issue reporting and management system designed for local governments with a patriotic UI/UX theme. This React Native/Expo application features a three-tier administrative structure for efficient issue tracking, assignment, and resolution.

## 🎯 Key Features

### 🏢 Three-Tier Administrative Structure

1. **Municipality Admin** 🏛️
   - Overview of all 4 department types (Water, Drainage, Electrical, Road)
   - Comprehensive dashboard with analytics and insights
   - Department management and staff oversight
   - System-wide reporting and analytics

2. **Department Admin** 👨‍💼
   - Department-specific issue management
   - Work assignment to field workers
   - Progress tracking and monitoring
   - Department analytics and reporting

3. **Field Worker** 🔧
   - Task assignment and management
   - Before/after photo documentation
   - Work completion reporting
   - Real-time status updates

### 🎨 Patriotic Design Theme

- **Colors**: Indian flag colors (Saffron #FF9933, White #FFFFFF, Green #138808)
- **Government Blue**: Professional government portal aesthetics
- **Modern UI/UX**: Clean, accessible, and user-friendly interface
- **Responsive Design**: Optimized for mobile and tablet devices

### 🔥 Firebase Backend Integration

- **Real-time Database**: Firestore for scalable data management
- **Authentication**: Secure user authentication system
- **Storage**: Firebase Storage for image uploads
- **Analytics**: Built-in analytics and reporting

## 📱 Application Structure

### Core Screens

#### Municipality Admin
- `EnhancedDashboard.tsx` - Comprehensive overview with department stats
- `DepartmentManagement.tsx` - Manage all departments
- `AllComplaints.tsx` - System-wide issue tracking
- `OverallAnalytics.tsx` - System analytics and insights
- `StaffManagement.tsx` - Staff management across departments

#### Department Admin
- `WorkAssignmentScreen.tsx` - Assign work to field workers
- `Dashboard.tsx` - Department-specific overview
- `Complaints.tsx` - Department issue management
- `FieldWorkerManagement.tsx` - Manage field workers
- `Analytics.tsx` - Department analytics

#### Field Worker
- `TaskCompletionScreen.tsx` - Complete tasks with photo documentation
- `Dashboard.tsx` - Personal task overview
- `AssignedTasks.tsx` - View assigned tasks
- `WorkHistory.tsx` - Work completion history
- `Profile.tsx` - Personal profile management

### Authentication
- `LoginScreen.tsx` - Enhanced patriotic login interface
- Role-based authentication (Municipality Admin, Department Admin, Field Worker)
- Department selection for non-admin roles

## 🛠️ Technical Stack

### Frontend
- **React Native** with Expo
- **TypeScript** for type safety
- **React Navigation** for navigation
- **Expo Linear Gradient** for patriotic gradients
- **React Native Chart Kit** for analytics
- **Expo Image Picker** for photo uploads
- **React Native Vector Icons** for UI icons

### Backend
- **Firebase Firestore** - NoSQL database
- **Firebase Authentication** - User management
- **Firebase Storage** - File storage
- **Firebase Analytics** - Usage analytics

### Design System
- **Patriotic Theme** - Indian flag colors and government aesthetics
- **Consistent Typography** - Government-grade fonts and sizing
- **Responsive Layout** - Mobile-first design approach
- **Accessibility** - WCAG compliant design patterns

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Expo CLI
- Firebase project setup
- Android Studio / Xcode (for device testing)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd MyAdminDashboard
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**
   - Update `src/config/firebase.ts` with your Firebase configuration
   - Enable Firestore, Authentication, and Storage in Firebase Console

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Run on device/emulator**
   ```bash
   npm run android  # For Android
   npm run ios      # For iOS
   ```

## 🔧 Configuration

### Firebase Setup

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com)
2. Enable the following services:
   - **Firestore Database**
   - **Authentication** (Email/Password)
   - **Storage**
   - **Analytics**

3. Update `src/config/firebase.ts`:
   ```typescript
   const firebaseConfig = {
     apiKey: "your-api-key",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project-id",
     storageBucket: "your-project.appspot.com",
     messagingSenderId: "your-sender-id",
     appId: "your-app-id"
   };
   ```

### Theme Customization

The patriotic theme can be customized in `src/constants/theme.ts`:

```typescript
export const COLORS = {
  primary: '#FF9933',    // Saffron
  secondary: '#FFFFFF',  // White
  tertiary: '#138808',   // Green
  governmentBlue: '#003366',
  // ... other colors
};
```

## 📊 Features in Detail

### 🏛️ Municipality Admin Features

- **Department Overview**: Visual cards showing each department's performance
- **Real-time Analytics**: Charts and graphs for issue trends
- **Staff Management**: Comprehensive staff oversight across all departments
- **System Monitoring**: Overall system health and performance metrics

### 👨‍💼 Department Admin Features

- **Work Assignment**: Intuitive interface to assign tasks to field workers
- **Progress Tracking**: Real-time monitoring of assigned work
- **Worker Management**: Manage field workers within the department
- **Department Analytics**: Detailed insights into department performance

### 🔧 Field Worker Features

- **Task Management**: View and manage assigned tasks
- **Photo Documentation**: Before/after photo capture and upload
- **Status Updates**: Real-time work progress reporting
- **Work History**: Complete history of completed tasks

## 🎨 UI/UX Highlights

### Patriotic Design Elements
- **Tricolor Header**: Indian flag colors in gradients
- **Government Branding**: Official government portal aesthetics
- **Cultural Icons**: Use of Indian flag emoji and patriotic symbols
- **Professional Typography**: Government-grade font hierarchy

### User Experience
- **Intuitive Navigation**: Role-based navigation structure
- **Responsive Design**: Optimized for various screen sizes
- **Accessibility**: Screen reader compatible and high contrast
- **Performance**: Optimized for smooth performance on mobile devices

## 🔒 Security Features

- **Role-based Access Control**: Three-tier permission system
- **Secure Authentication**: Firebase Authentication integration
- **Data Validation**: Input validation and sanitization
- **Image Security**: Secure image upload and storage

## 📈 Analytics & Reporting

### Municipality Admin Analytics
- System-wide issue statistics
- Department performance comparison
- Monthly trend analysis
- Resolution time metrics

### Department Admin Analytics
- Department-specific metrics
- Field worker performance
- Issue category analysis
- Completion rate tracking

### Field Worker Analytics
- Personal performance metrics
- Task completion history
- Rating and feedback system
- Work efficiency tracking

## 🚀 Deployment

### Development
```bash
npm start
```

### Production Build
```bash
npm run build
```

### App Store Deployment
```bash
eas build --platform android
eas build --platform ios
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details.

## 🙏 Acknowledgments

- **Government of Jharkhand** - For the opportunity to serve the nation
- **Ministry of Housing and Urban Affairs** - For policy guidance
- **Citizens of Jharkhand** - For their trust in digital governance
- **Development Team** - For their dedication to public service

## 📞 Support

For technical support or queries:
- **Email**: support@jharkhand.gov.in
- **Helpline**: 1800-XXX-XXXX
- **Website**: [https://jharkhand.gov.in](https://jharkhand.gov.in)

---

**🇮🇳 Serving the Nation with Excellence | Government of Jharkhand**

*This application is developed as part of the Digital India initiative to enhance citizen services and promote transparent governance.*
