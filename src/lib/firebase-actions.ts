'use client';

import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  getDoc,
  orderBy,
  serverTimestamp,
  Firestore,
  writeBatch,
} from 'firebase/firestore';
import type { Mountain, InfoItem, Reservation, InfoCategory, Feedback, UserProfile, AgentRequest } from './definitions';
import { slugify } from './utils';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

// --- User Profile Actions ---

export async function createUserProfile(db: Firestore, data: UserProfile): Promise<string> {
    const usersCol = collection(db, 'users');
    const docRef = await addDoc(usersCol, data).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: usersCol.path,
            operation: 'create',
            requestResourceData: data,
        }));
        throw error;
    });
    return docRef.id;
}

export async function updateUserProfile(db: Firestore, userId: string, data: Partial<UserProfile>) {
    const userDocRef = doc(db, 'users', userId);
    await updateDoc(userDocRef, data).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: data,
        }));
        throw error;
    });
}

export async function getUserProfile(db: Firestore, userId: string): Promise<UserProfile | null> {
    const userDocRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userDocRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as UserProfile;
    }
    return null;
}


// --- Mountain Actions ---

export async function fetchMountains(db: Firestore): Promise<Mountain[]> {
  const mountainsCol = collection(db, 'mountains');
  const mountainSnapshot = await getDocs(query(mountainsCol, orderBy('name', 'asc')));
  const mountainList = mountainSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mountain));
  return mountainList;
}

export async function getMountainData(db: Firestore, mountainSlug: string): Promise<Mountain | null> {
    const q = query(collection(db, "mountains"), where("slug", "==", mountainSlug));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
        return null;
    }
    const doc = querySnapshot.docs[0];
    return { id: doc.id, ...doc.data() } as Mountain;
}

export async function createOrUpdateMountain(db: Firestore, mountain: Omit<Mountain, 'id' | 'slug'>, id?: string): Promise<void> {
  const mountainSlug = slugify(mountain.name);
  const mountainData: Partial<Mountain> = { 
      ...mountain, 
      slug: mountainSlug,
  };
  
  Object.keys(mountainData).forEach(key => {
      const itemKey = key as keyof typeof mountainData;
      if (mountainData[itemKey] === '' || mountainData[itemKey] === undefined || mountainData[itemKey] === null) {
          delete mountainData[itemKey];
      }
  });

  if (id) {
    const mountainDoc = doc(db, 'mountains', id);
    updateDoc(mountainDoc, mountainData).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: mountainDoc.path,
            operation: 'update',
            requestResourceData: mountainData
        }))
    });
  } else {
    const mountainsCol = collection(db, 'mountains');
    addDoc(mountainsCol, mountainData).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: mountainsCol.path,
            operation: 'create',
            requestResourceData: mountainData
        }))
    });
  }
}

export async function deleteMountain(db: Firestore, id: string): Promise<void> {
  const mountainDoc = doc(db, 'mountains', id);
  deleteDoc(mountainDoc).catch(error => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: mountainDoc.path,
        operation: 'delete'
    }))
  });

  const infoItemsSnapshot = await getDocs(query(collection(db, 'infoItems'), where('mountainId', '==', id)));
  const deletePromises = infoItemsSnapshot.docs.map(doc => deleteDoc(doc.ref));
  await Promise.all(deletePromises);
}

// --- Info Item Actions ---

export async function fetchAllInfoItems(db: Firestore): Promise<InfoItem[]> {
  const infoItemsCol = collection(db, 'infoItems');
  const infoItemSnapshot = await getDocs(infoItemsCol);
  const infoItemList = infoItemSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InfoItem));
  return infoItemList;
}

export async function getItemsForMountain(db: Firestore, mountainSlug: string): Promise<InfoItem[]> {
  const q = query(collection(db, 'infoItems'), where('mountainSlug', '==', mountainSlug));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InfoItem));
}

export async function getInfoItems(db: Firestore, mountainSlug: string, category: InfoCategory): Promise<InfoItem[]> {
  const q = query(collection(db, 'infoItems'), where('mountainSlug', '==', mountainSlug), where('category', '==', category));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InfoItem));
}

export async function getInfoItemById(db: Firestore, itemId: string): Promise<InfoItem | null> {
  const itemDocRef = doc(db, 'infoItems', itemId);
  const itemDoc = await getDoc(itemDocRef);
  if (itemDoc.exists()) {
    const data = itemDoc.data();
    return { id: itemDoc.id, ...data } as InfoItem;
  }
  return null;
}

export async function getInfoItemByName(db: Firestore, name: string): Promise<InfoItem | null> {
    const q = query(collection(db, "infoItems"), where("name", "==", name));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
        return null;
    }
    const doc = querySnapshot.docs[0];
    return { id: doc.id, ...doc.data() } as InfoItem;
}

export async function createOrUpdateInfoItem(db: Firestore, item: Partial<InfoItem>, id?: string): Promise<string> {
  if (id) {
    const itemDoc = doc(db, 'infoItems', id);
    await updateDoc(itemDoc, item).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: itemDoc.path,
            operation: 'update',
            requestResourceData: item
        }))
        throw error;
    });
    return id;
  } else {
    const infoItemsCol = collection(db, 'infoItems');
    const docRef = await addDoc(infoItemsCol, item).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: infoItemsCol.path,
            operation: 'create',
            requestResourceData: item
        }))
        throw error;
    });
    return docRef.id;
  }
}

export async function deleteInfoItem(db: Firestore, id: string): Promise<void> {
  const itemDoc = doc(db, 'infoItems', id);
  deleteDoc(itemDoc).catch(error => {
    errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: itemDoc.path,
        operation: 'delete'
    }))
  });
}

// --- Reservation Actions ---

export async function addReservation(db: Firestore, reservation: Omit<Reservation, 'id' | 'createdAt'>): Promise<void> {
  const reservationsCol = collection(db, 'reservations');
  addDoc(reservationsCol, {
    ...reservation,
    createdAt: serverTimestamp()
  }).then(docRef => {
    console.log("Reservation added with ID: ", docRef.id);
  }).catch(error => {
    console.error("Error adding reservation: ", error);
    errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: reservationsCol.path,
        operation: 'create',
        requestResourceData: reservation
    }))
  });
}

export async function getReservations(db: Firestore): Promise<Reservation[]> {
    const reservationsCol = collection(db, 'reservations');
    const q = query(reservationsCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        mountainSlug: data.mountainSlug,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      } as Reservation;
    });
}

// --- Feedback Actions ---

export async function addFeedback(db: Firestore, feedback: Omit<Feedback, 'id' | 'createdAt'>): Promise<void> {
  const feedbackCol = collection(db, 'feedback');
  addDoc(feedbackCol, {
    ...feedback,
    createdAt: serverTimestamp()
  }).then(docRef => {
    console.log("Feedback added with ID: ", docRef.id);
  }).catch(error => {
    console.error("Error adding feedback: ", error);
    errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: feedbackCol.path,
        operation: 'create',
        requestResourceData: feedback
    }))
  });
}

export async function getFeedback(db: Firestore): Promise<Feedback[]> {
    const feedbackCol = collection(db, 'feedback');
    const q = query(feedbackCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      } as Feedback;
    });
}

// --- Agent Request Actions ---
export async function addAgentRequest(firestore: Firestore, requestData: Omit<AgentRequest, 'id' | 'createdAt' | 'status'>) {
    const agentRequestsCol = collection(firestore, 'agentRequests');
    const generatedEmail = `agent${Date.now()}@turism.app`;
    const generatedPassword = Math.random().toString(36).slice(-8);

    const dataToSave = {
        ...requestData,
        status: 'pending',
        createdAt: serverTimestamp(),
        generatedEmail,
        generatedPassword
    };

    await addDoc(agentRequestsCol, dataToSave).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: agentRequestsCol.path,
            operation: 'create',
            requestResourceData: dataToSave,
        }));
        throw error;
    });
    return { generatedEmail, generatedPassword };
}

export async function getAgentRequests(firestore: Firestore): Promise<AgentRequest[]> {
    const requestsCol = collection(firestore, 'agentRequests');
    const q = query(requestsCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AgentRequest));
}

export async function approveAgentRequest(firestore: Firestore, requestId: string, email: string, password: string) {
    const requestDocRef = doc(firestore, 'agentRequests', requestId);
    const batch = writeBatch(firestore);

    // This is a simulation. A real app would use server-side logic (e.g., Cloud Functions)
    // to securely create an auth user and then update the Firestore documents.
    // We are only updating the status here as requested.
    batch.update(requestDocRef, { status: 'approved' });
    
    // We also need to create a corresponding user profile for the agent
    const userProfileRef = doc(firestore, 'users', requestId); // Use request ID as user ID for simplicity
    batch.set(userProfileRef, {
        email: email,
        role: 'agent',
        // Add other relevant fields if necessary
    });

    await batch.commit().catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `batch write for ${requestDocRef.path}`,
            operation: 'write',
        }));
        throw error;
    });
}


export async function rejectAgentRequest(firestore: Firestore, requestId: string) {
    const requestDocRef = doc(firestore, 'agentRequests', requestId);
    await updateDoc(requestDocRef, { status: 'rejected' }).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: requestDocRef.path,
            operation: 'update',
            requestResourceData: { status: 'rejected' },
        }));
        throw error;
    });
}
