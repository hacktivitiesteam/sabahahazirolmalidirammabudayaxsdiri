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
  setDoc,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import type { Mountain, InfoItem, Reservation, InfoCategory, Feedback, UserProfile, Company, Tour, Coupon } from './definitions';
import { slugify } from './utils';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

// --- User & Agent Creation ---

async function createAuthUser(email: string, password: string): Promise<string> {
    const auth = getAuth();
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    return userCredential.user.uid;
}

export async function createUserProfile(db: Firestore, data: Omit<UserProfile, 'email' | 'balance'> & { email: string; password?: string; referredBy?: string }) {
    if (!data.password) throw new Error("Password is required to create a user.");
    const userId = await createAuthUser(data.email, data.password);

    const batch = writeBatch(db);
    const userDocRef = doc(db, 'users', userId);
    
    const profileData: UserProfile = {
        email: data.email,
        role: 'user',
        balance: 0,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        name: data.name,
        gender: data.gender,
        age: data.age,
        family: data.family,
        referredBy: data.referredBy,
    };

    // Add welcome coupon
    const welcomeCouponRef = doc(collection(db, 'coupons'));
    const welcomeCoupon: Omit<Coupon, 'id'> = {
        userId,
        code: 'WELCOME10',
        description: 'İlk qeydiyyat üçün 10 XAL hədiyyə!',
        points: 10,
        isUsed: false,
        createdAt: serverTimestamp(),
    };
    batch.set(welcomeCouponRef, welcomeCoupon);

    // If referred, give points to referrer
    if (data.referredBy) {
        const referrerRef = doc(db, 'users', data.referredBy);
        batch.update(referrerRef, { balance: increment(50) });
    }
    
    Object.keys(profileData).forEach(key => {
        const k = key as keyof UserProfile;
        if(profileData[k] === undefined) delete profileData[k];
    });

    batch.set(userDocRef, profileData);

    await batch.commit().catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'create',
            requestResourceData: profileData,
        }));
        throw error;
    });
}

export async function createAgentProfile(db: Firestore, data: Omit<Company, 'id' | 'userId' | 'status' | 'createdAt'> & { password?: string }) {
    if (!data.password) throw new Error("Password is required to create an agent.");
    const userId = await createAuthUser(data.email, data.password);

    const batch = writeBatch(db);

    // 1. Create user profile
    const userDocRef = doc(db, 'users', userId);
    const userProfileData: UserProfile = {
        email: data.email,
        role: 'agent',
        balance: 0,
        name: data.companyName,
        emergencyContactName: 'N/A',
        emergencyContactPhone: 'N/A'
    };
    batch.set(userDocRef, userProfileData);

    // 2. Create company profile
    const companyDocRef = doc(collection(db, 'companies'));
    const companyData: Omit<Company, 'id'> = {
        userId: userId,
        email: data.email,
        companyName: data.companyName,
        phone: data.phone,
        address: data.address,
        licenseNumber: data.licenseNumber,
        description: data.description || '',
        status: 'pending',
        createdAt: serverTimestamp(),
    };
    batch.set(companyDocRef, companyData);

    await batch.commit().catch(error => {
         errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `batch write for user ${userId}`,
            operation: 'create',
            requestResourceData: { userProfileData, companyData }
        }));
        throw error;
    });
}


// --- User Profile Actions ---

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
        return docSnap.data() as UserProfile;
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

// --- Company Actions ---
export async function getCompanies(db: Firestore): Promise<Company[]> {
    const companiesCol = collection(db, 'companies');
    const q = query(companiesCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
      } as Company;
    });
}

export async function approveCompany(db: Firestore, companyId: string): Promise<void> {
    const companyDocRef = doc(db, 'companies', companyId);
    await updateDoc(companyDocRef, { status: 'active' }).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: companyDocRef.path,
            operation: 'update',
            requestResourceData: { status: 'active' },
        }));
        throw error;
    });
}


// --- Tour Actions ---
export async function createOrUpdateTour(db: Firestore, agentId: string, tour: Omit<Tour, 'id' | 'agentId' | 'createdAt'>, id?: string): Promise<void> {
  const tourData: Omit<Tour, 'id' | 'createdAt'> = {
    ...tour,
    agentId,
  };

  if (id) {
    const tourDoc = doc(db, 'tours', id);
    await updateDoc(tourDoc, tourData).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: tourDoc.path, operation: 'update', requestResourceData: tourData }));
        throw error;
    });
  } else {
    const toursCol = collection(db, 'tours');
    await addDoc(toursCol, { ...tourData, createdAt: serverTimestamp() }).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: toursCol.path, operation: 'create', requestResourceData: tourData }));
        throw error;
    });
  }
}

export async function fetchToursForAgent(db: Firestore, agentId: string): Promise<Tour[]> {
    const toursCol = collection(db, 'tours');
    const q = query(toursCol, where('agentId', '==', agentId), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tour));
}

export async function deleteTour(db: Firestore, id: string): Promise<void> {
    const tourDoc = doc(db, 'tours', id);
    await deleteDoc(tourDoc).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: tourDoc.path, operation: 'delete' }));
        throw error;
    });
}

// --- Coupon Actions ---

export async function getCouponsForUser(db: Firestore, userId: string): Promise<Coupon[]> {
    const couponsCol = collection(db, 'coupons');
    const q = query(couponsCol, where('userId', '==', userId), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : null,
        } as Coupon;
    });
}

export async function claimCoupon(db: Firestore, userId: string, couponId: string): Promise<void> {
    const couponRef = doc(db, 'coupons', couponId);
    const userRef = doc(db, 'users', userId);

    const couponSnap = await getDoc(couponRef);
    if (!couponSnap.exists()) {
        throw new Error('Kupon tapılmadı.');
    }
    const coupon = couponSnap.data() as Coupon;
    if (coupon.isUsed) {
        throw new Error('Bu kupon artıq istifadə edilib.');
    }
    if (coupon.userId !== userId) {
        throw new Error('Bu kupon sizə aid deyil.');
    }
    
    const batch = writeBatch(db);
    batch.update(couponRef, { isUsed: true });
    batch.update(userRef, { balance: increment(coupon.points) });
    
    await batch.commit().catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: `batch write for coupon ${couponId} and user ${userId}`,
            operation: 'update',
        }));
        throw error;
    });
}
