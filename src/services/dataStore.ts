// src/services/dataStore.ts

// Sample categories
const categories = ["Garbage", "Pothole", "Streetlight", "Water Leakage"];
const statuses = ["pending", "in_progress", "in_review", "resolved"];
const priorities = ["low", "medium", "high"];

// ✅ Fixed Unsplash URLs with required params
const issueImages = {
  garbage:
    "https://images.unsplash.com/photo-1579782414781-435163ed8e1b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  pothole:
    "https://images.unsplash.com/photo-1549419137-334336d39673?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  streetlight:
    "https://images.unsplash.com/photo-1601007785311-c914e6b52780?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  water:
    "https://images.unsplash.com/photo-1542475878-360e7e174b1e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
};

const completionImages = {
  garbage:
    "https://images.unsplash.com/photo-1559869680-ce65f80b2d6a?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  pothole:
    "https://images.unsplash.com/photo-1576189569032-90176008801d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  streetlight:
    "https://images.unsplash.com/photo-1601007785311-c914e6b52780?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  water:
    "https://images.unsplash.com/photo-1542475878-360e7e174b1e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
};

function randomLocation() {
  const lat = (13 + Math.random()).toFixed(4);
  const lng = (80 + Math.random()).toFixed(4);
  return { lat, lng };
}

let complaints = [
  {
    _id: "c1",
    title: "Garbage not collected in Ward 5",
    description: "Trash has been piling up for 3 days.",
    category: "Garbage",
    status: "pending",
    priority: "high",
    urgent: true,
    photo: issueImages.garbage,
    completionPhoto: null,
    location: { lat: "13.0827", lng: "80.2707" },
    assignedTo: null,
  },
  {
    _id: "c2",
    title: "Pothole on Anna Salai",
    description: "Large pothole causing traffic jams.",
    category: "Pothole",
    status: "in_progress",
    priority: "medium",
    urgent: false,
    photo: issueImages.pothole,
    completionPhoto: null,
    location: { lat: "13.0500", lng: "80.2500" },
    assignedTo: "u2",
  },
  {
    _id: "c3",
    title: "Streetlight not working",
    description: "Streetlight is fused near the park.",
    category: "Streetlight",
    status: "in_review",
    priority: "low",
    urgent: false,
    photo: issueImages.streetlight,
    completionPhoto: completionImages.streetlight,
    location: { lat: "13.1000", lng: "80.2900" },
    assignedTo: "u3",
  },
  {
    _id: "c4",
    title: "Water Leakage",
    description: "Major water leakage on the main road.",
    category: "Water Leakage",
    status: "resolved",
    priority: "high",
    urgent: true,
    photo: issueImages.water,
    completionPhoto: completionImages.water,
    location: { lat: "13.0850", lng: "80.2810" },
    assignedTo: "u1",
  },
];

let users = [
  { _id: "u1", name: "Ravi Kumar", role: "Ward Officer", email: "ravi@gov.in", works: [] },
  { _id: "u2", name: "Meena", role: "Health Officer", email: "meena@gov.in", works: ["c2"] },
  { _id: "u3", name: "Arun", role: "Engineer", email: "arun@gov.in", works: ["c3"] },
];

let notifications: { id: string; userId: string; message: string; read: boolean }[] = [];

export const store = {
  getComplaints: () => complaints,
  getUsers: () => users,
  getCurrentUser: (id: string) => users.find((u) => u._id === id),
  getNotifications: (userId: string) => notifications.filter((n) => n.userId === userId),
  addNotification: (userId: string, message: string) => {
    notifications.push({ id: `notif-${Date.now()}`, userId, message, read: false });
  },
  markNotificationsAsRead: (userId: string) => {
    notifications = notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n));
  },
  getAnalytics: () => {
    const counts: any = {};
    complaints.forEach((c) => {
      counts[c.category] = (counts[c.category] || 0) + 1;
    });
    return {
      complaintsByCategory: counts,
      totalComplaints: complaints.length,
      totalResolved: complaints.filter((c) => c.status === "resolved").length,
      totalPending: complaints.filter((c) => c.status === "pending").length,
      totalInReview: complaints.filter((c) => c.status === "in_review").length,
    };
  },
  updateComplaintStatus: (id: string, status: string, completionPhoto: string | null = null) => {
    complaints = complaints.map((c) => (c._id === id ? { ...c, status, completionPhoto } : c));
    return complaints;
  },
  reassignComplaint: (cid: string, uid: string) => {
    complaints = complaints.map((c) => {
      if (c._id === cid) {
        store.addNotification(uid, `You have been assigned a new complaint: ${c.title}`);
        return { ...c, assignedTo: uid, status: "pending" };
      }
      return c;
    });
    users = users.map((u) =>
      u._id === uid ? { ...u, works: [...new Set([...u.works, cid])] } : u
    );
    return { complaints, users };
  },
  addUser: (newUser: any) => {
    users.push(newUser);
    store.addNotification(newUser._id, `Welcome! Your account has been created.`);
    return users;
  },
  getRandomCompletionImage: (category: string) => {
    const completionImage =
      completionImages[category.toLowerCase() as keyof typeof completionImages];
    return completionImage || null;
  },
};
