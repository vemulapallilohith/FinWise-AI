import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, User } from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  addDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  getDocFromServer,
  Firestore
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// Initialize Firestore with the database ID - CRITICAL for custom database instances
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection test as required by firebase-integration skill
async function testConnection() {
  try {
    // Attempt a lightweight server check
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration or network status.");
    }
  }
}
testConnection();

// Types matching SavedReport
export interface SavedReport {
  id: string;
  stats: any;
  report: string;
  timestamp: string;
}

// Save a report to Firestore
export async function saveReportToFirestore(userId: string, report: SavedReport) {
  const path = `users/${userId}/reports/${report.id}`;
  try {
    const docRef = doc(db, "users", userId, "reports", report.id);
    await setDoc(docRef, {
      id: report.id,
      stats: report.stats,
      report: report.report,
      timestamp: report.timestamp,
      userId: userId
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Fetch all saved reports for a user from Firestore
export async function fetchUserReportsFromFirestore(userId: string): Promise<SavedReport[]> {
  const path = `users/${userId}/reports`;
  try {
    const collRef = collection(db, "users", userId, "reports");
    const q = query(collRef);
    const snapshot = await getDocs(q);
    const reports: SavedReport[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      reports.push({
        id: data.id,
        stats: data.stats,
        report: data.report,
        timestamp: data.timestamp
      });
    });
    return reports;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// Delete a report from Firestore
export async function deleteReportFromFirestore(userId: string, reportId: string) {
  const path = `users/${userId}/reports/${reportId}`;
  try {
    const docRef = doc(db, "users", userId, "reports", reportId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
