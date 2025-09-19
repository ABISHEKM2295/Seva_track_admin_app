# Testing Checklist for MyAdminDashboard

## Prerequisites
1. Ensure Firebase project is set up with Firestore and Storage enabled
2. Install dependencies: `npm install`
3. Start the app: `npx expo start -c`
4. Have test devices/emulators ready for different user roles

## Test A: Report Creation and Department Visibility

### Steps:
1. **Login as Municipality Admin**
   - Navigate to Reports screen
   - Create a new report with department "Roads"
   - Verify report appears in the list

2. **Login as Department Admin (Roads)**
   - Navigate to Work Assignment screen
   - Verify the new report appears in pending list
   - Verify only Roads department reports are visible

3. **Login as Department Admin (Water)**
   - Navigate to Work Assignment screen
   - Verify the Roads report is NOT visible
   - Verify only Water department reports are visible

### Expected Results:
- ✅ New reports appear only in the correct department admin's pending list
- ✅ Department admins cannot see reports from other departments
- ✅ Reports have status "pending" initially

## Test B: Assignment Logic

### Steps:
1. **Login as Department Admin (Roads)**
   - Navigate to Work Assignment screen
   - Select a pending report
   - Assign to Field Worker 1
   - Verify report status changes to "assigned"

2. **Login as Field Worker 1**
   - Navigate to Dashboard
   - Verify the assigned report appears in assigned tasks
   - Verify only reports assigned to this worker are visible

3. **Login as Field Worker 2 (same department)**
   - Navigate to Dashboard
   - Verify the report assigned to Worker 1 is NOT visible
   - Verify only reports assigned to this worker are visible

### Expected Results:
- ✅ Assignment updates report with `assignedTo.workerId` and `status: "assigned"`
- ✅ Field workers only see reports assigned to them specifically
- ✅ Field workers cannot see reports assigned to other workers

## Test C: Field Worker Workflow

### Steps:
1. **Login as Field Worker 1**
   - Navigate to Dashboard
   - Select an assigned task
   - Click "Take Photos & Start"
   - Take before photos
   - Verify status changes to "in_progress"

2. **Complete Task**
   - Navigate to Task Completion screen
   - Select the in-progress task
   - Add after photos
   - Add completion notes
   - Add materials used
   - Capture digital signature
   - Capture fingerprint/biometric
   - Submit for review

### Expected Results:
- ✅ Status changes to "in_progress" when work starts
- ✅ Before photos are uploaded to `images/<reportId>/before/` path
- ✅ After photos are uploaded to `images/<reportId>/after/` path
- ✅ Signature data is stored as structured JSON in Firestore
- ✅ Fingerprint data is stored as structured JSON in Firestore
- ✅ Status changes to "review" after completion
- ✅ All evidence is properly stored in Firestore

## Test D: Department Admin Review and Approval

### Steps:
1. **Login as Department Admin (Roads)**
   - Navigate to Task Approval screen
   - Verify completed tasks appear in review list
   - Select a task for review
   - Verify all evidence is visible (photos, signature, fingerprint data)
   - Approve the task

2. **Verify Status Change**
   - Check that task status changes to "resolved"
   - Verify task appears in completed tasks list

### Expected Results:
- ✅ Only tasks with status "review" appear in approval list
- ✅ All evidence is properly displayed
- ✅ Approval changes status to "resolved"
- ✅ Rejection changes status back to "assigned"

## Test E: Image Upload Failure Handling

### Steps:
1. **Simulate Network Issues**
   - Disable internet connection
   - Try to upload an image
   - Verify retry mechanism (3 attempts with exponential backoff)
   - Verify user-friendly error message

2. **Test Retry Queue**
   - Re-enable internet connection
   - Verify queued uploads are processed
   - Verify successful uploads are removed from queue

### Expected Results:
- ✅ Upload retries up to 3 times with delays (500ms → 1000ms → 2000ms)
- ✅ User sees friendly error message: "⚠️ Your photo could not be uploaded to the server. Please check your internet connection and try again."
- ✅ Failed uploads are queued for retry
- ✅ No mock URLs are stored in Firestore
- ✅ Console logs show detailed retry information

## Test F: Status Lifecycle Validation

### Steps:
1. **Create Test Report**
   - Create a new report
   - Verify initial status is "pending"

2. **Assignment Flow**
   - Assign to field worker
   - Verify status changes to "assigned"

3. **Work Flow**
   - Field worker starts work
   - Verify status changes to "in_progress"

4. **Completion Flow**
   - Field worker completes with evidence
   - Verify status changes to "review"

5. **Approval Flow**
   - Department admin approves
   - Verify status changes to "resolved"

### Expected Results:
- ✅ Status transitions follow: pending → assigned → in_progress → review → resolved
- ✅ No non-standard status values are used
- ✅ Status changes are properly logged

## Test G: Firebase Storage Path Validation

### Steps:
1. **Upload Before Photos**
   - Take before photos during work start
   - Verify files are stored at: `images/<reportId>/before/<timestamp>_<filename>`

2. **Upload After Photos**
   - Take after photos during completion
   - Verify files are stored at: `images/<reportId>/after/<timestamp>_<filename>`

3. **Upload Evidence**
   - Complete task with signature and fingerprint
   - Verify signature data is stored in Firestore as `signatureClaim`
   - Verify fingerprint data is stored in Firestore as `fingerprintClaim`

### Expected Results:
- ✅ All images are stored with proper path structure
- ✅ All URLs in Firestore are valid HTTPS URLs
- ✅ No `firebase://` mock links are stored
- ✅ Evidence data is properly structured

## Test H: Error Handling and User Messages

### Steps:
1. **Test Permission Errors**
   - Deny camera/photo permissions
   - Verify user-friendly permission request messages

2. **Test Firebase Errors**
   - Simulate Firestore permission errors
   - Verify appropriate error messages are shown

3. **Test Validation Errors**
   - Try to complete task without required fields
   - Verify validation messages are clear

### Expected Results:
- ✅ All error messages are user-friendly
- ✅ Technical errors are logged to console only
- ✅ Users get clear guidance on how to resolve issues

## Test I: Analytics and Reporting

### Steps:
1. **Login as Municipality Admin**
   - Navigate to Analytics screen
   - Verify real-time data is displayed
   - Check department statistics
   - Verify resolution rates

2. **Login as Department Admin**
   - Navigate to Analytics screen
   - Verify department-specific analytics
   - Check field worker performance

### Expected Results:
- ✅ Analytics show real data from Firestore
- ✅ No mock data is displayed
- ✅ Statistics are calculated correctly
- ✅ Department-specific filtering works

## Test J: Offline Functionality

### Steps:
1. **Test Offline Mode**
   - Disable internet connection
   - Try to perform various actions
   - Verify appropriate offline messages

2. **Test Sync on Reconnect**
   - Re-enable internet connection
   - Verify queued actions are processed
   - Verify data is synchronized

### Expected Results:
- ✅ App handles offline gracefully
- ✅ Queued actions are processed on reconnect
- ✅ Data remains consistent

## Manual Testing Commands

### Start the Application
```bash
# Install dependencies
npm install

# Start with cache clear
npx expo start -c

# For specific platform
npx expo start --android
npx expo start --ios
```

### Firebase Console Actions Required

1. **Create Firestore Indexes** (if needed):
   - Go to Firebase Console → Firestore → Indexes
   - Create composite index for: `department` + `createdAt`
   - Create composite index for: `assignedTo.workerId` + `status`

2. **Storage Rules** (Development):
   ```javascript
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       match /{allPaths=**} {
         allow read, write: if true; // DEV ONLY - NOT FOR PRODUCTION
       }
     }
   }
   ```

3. **Firestore Rules** (Development):
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if true; // DEV ONLY - NOT FOR PRODUCTION
       }
     }
   }
   ```

## Expected Console Outputs

### Successful Upload
```
🔄 Firebase uploadImageWithMetadata called with: { imageUri: "...", type: "after", reportId: "..." }
📦 Uploading blob to Storage: { storagePath: "images/.../after/...", blobSize: 123456, inferredContentType: "image/jpeg" }
⬆️ Upload attempt 1/3 → images/.../after/...
✅ Upload success. HTTPS URL: https://firebasestorage.googleapis.com/...
```

### Upload Retry
```
⬆️ Upload attempt 1/3 → images/.../after/...
⚠️ uploadBytes failed [attempt 1] { code: "storage/unknown", storagePath: "...", message: "..." }
⏳ Waiting 500ms before retry attempt 2
⬆️ Upload attempt 2/3 → images/.../after/...
✅ Upload success. HTTPS URL: https://firebasestorage.googleapis.com/...
```

### Assignment Success
```
🔄 FirebaseService - Assigning issue to field worker
✅ Issue assigned successfully
✅ Complaint assigned to John Doe
```

### Task Completion
```
🔄 Completing task with evidence: { issueId: "...", completionData: { ... } }
✅ Task completed and moved to review status: ...
```

## Rollback Instructions

If issues are encountered, rollback by:

1. **Revert Code Changes**:
   ```bash
   git checkout HEAD~1 -- src/services/firebaseService.ts
   git checkout HEAD~1 -- src/screens/FieldWorker/Dashboard.tsx
   git checkout HEAD~1 -- src/screens/FieldWorker/TaskCompletionScreen.tsx
   ```

2. **Clear Firebase Data** (if needed):
   - Go to Firebase Console
   - Delete test documents from Firestore
   - Delete test files from Storage

3. **Reset App State**:
   ```bash
   npx expo start -c
   ```

## Success Criteria

- ✅ No `firebase://` mock links in Firestore
- ✅ All images uploaded to Storage are accessible via HTTPS URLs
- ✅ Reports are visible only to assigned department admins until assigned
- ✅ After assignment, only assigned field workers can see reports
- ✅ Completion evidence triggers `status: "review"`
- ✅ Department admin approval leads to `status: "resolved"`
- ✅ All UI buttons function correctly
- ✅ Upload failures are handled gracefully with retry
- ✅ User-friendly error messages are displayed
- ✅ Status lifecycle is consistent throughout the app
