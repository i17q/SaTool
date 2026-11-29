import { api } from './api';
// ============= نظام إدارة المشاركات =============

export interface Submission {
  id: string;
  userId: number;
  username: string;
  displayName: string;
  title: string;
  description: string;
  code: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  type: 'code' | 'file' | 'project';
  status: 'pending' | 'reviewing' | 'approved' | 'rejected' | 'needs_fixes';
  rating: number | null;
  pointsAwarded: number;
  adminNotes: string[];
  chatMessages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'admin';
  message: string;
  timestamp: string;
}

const STORAGE_KEY = 'submissions_data';

const getSubmissions = (): Submission[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Error loading submissions:', e);
  }
  // بيانات افتراضية
  return [];
};

export const saveSubmissions = (submissions: Submission[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(submissions));
};

export const getSubmissionById = (id: string): Submission | null => {
  const submissions = getSubmissions();
  return submissions.find(s => s.id === id) || null;
};

export const createSubmission = (data: Omit<Submission, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'rating' | 'pointsAwarded' | 'adminNotes' | 'chatMessages'>): Submission => {
  const submissions = getSubmissions();
  const newSubmission: Submission = {
    ...data,
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    status: 'pending',
    rating: null,
    pointsAwarded: 0,
    adminNotes: [],
    chatMessages: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  submissions.unshift(newSubmission);
  saveSubmissions(submissions);
  return newSubmission;
};

export const updateSubmissionStatus = (id: string, status: Submission['status'], adminNote?: string) => {
  const submissions = getSubmissions();
  const index = submissions.findIndex(s => s.id === id);
  if (index === -1) return null;
  
  submissions[index].status = status;
  submissions[index].updatedAt = new Date().toISOString();
  if (adminNote) {
    submissions[index].adminNotes.push(adminNote);
  }
  saveSubmissions(submissions);
  return submissions[index];
};

export const addSubmissionChatMessage = (id: string, sender: 'user' | 'admin', message: string) => {
  const submissions = getSubmissions();
  const index = submissions.findIndex(s => s.id === id);
  if (index === -1) return null;
  
  submissions[index].chatMessages.push({
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sender,
    message,
    timestamp: new Date().toISOString(),
  });
  submissions[index].updatedAt = new Date().toISOString();
  saveSubmissions(submissions);
  return submissions[index];
};

export const rateSubmission = (id: string, rating: number, points: number, adminNote?: string) => {
  const submissions = getSubmissions();
  const index = submissions.findIndex(s => s.id === id);
  if (index === -1) return null;
  
  submissions[index].rating = Math.min(5, Math.max(1, rating));
  submissions[index].pointsAwarded = points;
  submissions[index].status = 'approved';
  submissions[index].updatedAt = new Date().toISOString();
  if (adminNote) {
    submissions[index].adminNotes.push(adminNote);
  }
  
  // إضافة النقاط للمستخدم عبر الخادم (الفرق فقط إذا تم التقييم سابقاً)
  const previouslyAwarded = (submissions[index] as any).pointsAwarded || 0;
  const delta = points - previouslyAwarded;
  if (delta !== 0) {
    api("POST", `/api/admin/users/${submissions[index].userId}/points`, { delta, reason: "submission rating" }).catch(() => {});
    (submissions[index] as any).pointsAwarded = points;
  }

  saveSubmissions(submissions);
  return submissions[index];
};

export const deleteSubmission = (id: string) => {
  const submissions = getSubmissions();
  const filtered = submissions.filter(s => s.id !== id);
  saveSubmissions(filtered);
  return filtered;
};

export const getAllSubmissions = () => {
  return getSubmissions();
};

export const getSubmissionsByUser = (userId: number) => {
  const submissions = getSubmissions();
  return submissions.filter(s => s.userId === userId);
};