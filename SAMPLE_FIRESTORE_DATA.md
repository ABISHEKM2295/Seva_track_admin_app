# Sample Firestore Data for Testing

## 🎯 Problem Solution

You're getting 0 results because Firestore collections are empty or don't exist. Here's sample data to add to your Firestore database.

## 📊 How to Add Data

1. **Go to Firebase Console**: https://console.firebase.google.com/
2. **Select your project**: `civic-e7530`
3. **Go to Firestore Database** → **Data**
4. **Create "reports" collection** if it doesn't exist
5. **Add the sample documents below**

## 📋 Sample Reports Collection Data

### Document 1: Roads Report
**Collection**: `reports`  
**Document ID**: `road-report-001`

```json
{
  "category": "Road Maintenance",
  "createdAt": "2025-01-19T10:00:00Z",
  "department": "Roads",
  "description": "Large pothole on Main Street causing traffic issues. Needs immediate repair.",
  "district": "Ranchi",
  "images": [],
  "location": {
    "address": "Main Street, Ranchi, Jharkhand",
    "latitude": 23.3441,
    "longitude": 85.3096
  },
  "metadata": {
    "submittedFrom": "mobile_app",
    "version": "1.0.0"
  },
  "priority": 2,
  "severity": "medium",
  "status": "pending",
  "tags": ["road", "pothole", "traffic"],
  "updatedAt": "2025-01-19T10:00:00Z",
  "userId": "user123",
  "userEmail": "citizen1@example.com"
}
```

### Document 2: Electrical Report
**Collection**: `reports`  
**Document ID**: `electrical-report-001`

```json
{
  "category": "Street Light",
  "createdAt": "2025-01-19T11:00:00Z",
  "department": "Electrical",
  "description": "Street light not working on Park Road. Area is dark at night.",
  "district": "Ranchi",
  "images": [],
  "location": {
    "address": "Park Road, Ranchi, Jharkhand",
    "latitude": 23.3500,
    "longitude": 85.3200
  },
  "metadata": {
    "submittedFrom": "web_app",
    "version": "1.0.0"
  },
  "priority": 3,
  "severity": "high",
  "status": "pending",
  "tags": ["electrical", "street_light", "safety"],
  "updatedAt": "2025-01-19T11:00:00Z",
  "userId": "user456",
  "userEmail": "citizen2@example.com"
}
```

### Document 3: Sanitation Report
**Collection**: `reports`  
**Document ID**: `sanitation-report-001`

```json
{
  "category": "Garbage Collection",
  "createdAt": "2025-01-19T12:00:00Z",
  "department": "Sanitation",
  "description": "Garbage not collected for 3 days. Overflowing bins causing hygiene issues.",
  "district": "Ranchi",
  "images": [],
  "location": {
    "address": "Residential Area, Sector 5, Ranchi",
    "latitude": 23.3600,
    "longitude": 85.3300
  },
  "metadata": {
    "submittedFrom": "mobile_app",
    "version": "1.0.0"
  },
  "priority": 1,
  "severity": "low",
  "status": "pending",
  "tags": ["sanitation", "garbage", "hygiene"],
  "updatedAt": "2025-01-19T12:00:00Z",
  "userId": "user789",
  "userEmail": "citizen3@example.com"
}
```

### Document 4: Water Supply Report
**Collection**: `reports`  
**Document ID**: `water-report-001`

```json
{
  "category": "Water Supply",
  "createdAt": "2025-01-19T13:00:00Z",
  "department": "Water Supply & Sewerage",
  "description": "No water supply for 2 days in residential area. Pipeline issue suspected.",
  "district": "Ranchi",
  "images": [],
  "location": {
    "address": "Housing Colony, Block A, Ranchi",
    "latitude": 23.3700,
    "longitude": 85.3400
  },
  "metadata": {
    "submittedFrom": "mobile_app",
    "version": "1.0.0"
  },
  "priority": 3,
  "severity": "high",
  "status": "pending",
  "tags": ["water", "supply", "pipeline"],
  "updatedAt": "2025-01-19T13:00:00Z",
  "userId": "user101",
  "userEmail": "citizen4@example.com"
}
```

### Document 5: Sewerage Report
**Collection**: `reports`  
**Document ID**: `sewerage-report-001`

```json
{
  "category": "Drainage",
  "createdAt": "2025-01-19T14:00:00Z",
  "department": "Sewerage",
  "description": "Blocked drain causing water logging during rain. Needs cleaning.",
  "district": "Ranchi",
  "images": [],
  "location": {
    "address": "Commercial Street, Ranchi",
    "latitude": 23.3800,
    "longitude": 85.3500
  },
  "metadata": {
    "submittedFrom": "web_app",
    "version": "1.0.0"
  },
  "priority": 2,
  "severity": "medium",
  "status": "pending",
  "tags": ["sewerage", "drainage", "flooding"],
  "updatedAt": "2025-01-19T14:00:00Z",
  "userId": "user202",
  "userEmail": "citizen5@example.com"
}
```

## 🔧 Quick Setup Steps

### Step 1: Add Sample Data
1. Copy each JSON document above
2. In Firebase Console → Firestore → Data
3. Click "Start collection" or select existing "reports" collection
4. Click "Add document"
5. Use the specified Document ID
6. Paste the JSON data
7. Click "Save"

### Step 2: Test the Fix
```typescript
import dataFetchTestSuite from './services/dataFetchTest';

// Run comprehensive test
await dataFetchTestSuite.runCompleteDataFetchTest();

// Quick priority test
await dataFetchTestSuite.quickPriorityErrorTest();
```

### Step 3: Verify Results
After adding the data, you should see:
```
✅ 5 issues fetched from Firestore "reports" collection
✅ 1 issues fetched from Firestore for Roads department
✅ 1 issues fetched from Firestore for Electrical department
✅ 1 issues fetched from Firestore for Sanitation department
✅ 1 issues fetched from Firestore for Water Supply & Sewerage department
```

## 📊 Expected Department Distribution

After adding the sample data:
- **Roads**: 1 report (road-report-001)
- **Electrical**: 1 report (electrical-report-001)
- **Sanitation**: 2 reports (sanitation-report-001, sewerage-report-001)
- **Water**: 1 report (water-report-001)
- **Total**: 5 reports

## 🎯 Priority Field Fix

The sample data includes different priority formats:
- `priority: 1` → Will be converted to `"low"`
- `priority: 2` → Will be converted to `"medium"`
- `priority: 3` → Will be converted to `"high"`

This tests the priority normalization fix and prevents the `.toUpperCase()` error.

## 🔍 Verification Commands

```typescript
// Test basic fetch
const issues = await firebaseService.getIssues();
console.log(`Total issues: ${issues.length}`);

// Test department filtering
const roadIssues = await firebaseService.getIssues({ department: 'Roads' });
console.log(`Roads issues: ${roadIssues.length}`);

// Test priority handling
issues.forEach(issue => {
  console.log(`Priority: ${issue.priority} (${typeof issue.priority})`);
  console.log(`Upper: ${issue.priority.toUpperCase()}`); // Should work now
});
```

## 🚨 Troubleshooting

If you still get 0 results after adding data:

1. **Check Firestore Rules**: Ensure read access is allowed
2. **Verify Collection Name**: Must be exactly "reports"
3. **Check Document Structure**: Ensure all required fields are present
4. **Test Connection**: Run `firestoreConnectionDiagnostic.quickConnectionTest()`

## ✅ Success Indicators

When working correctly, you should see:
- ✅ No more `.toUpperCase()` errors
- ✅ Real data in dashboards instead of empty states
- ✅ Department filtering working correctly
- ✅ Admin dashboards showing appropriate reports
