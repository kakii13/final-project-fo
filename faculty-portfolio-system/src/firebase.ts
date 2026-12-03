import { initializeApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytesResumable } from 'firebase/storage'
import { getFirestore } from 'firebase/firestore'

export type FacultyRecord = {
  id: string
  name: string
  email: string
  rank: string
  department: string
}

export type UserProfile = {
  uid: string
  name: string
  email: string
  role: 'admin' | 'faculty'
  facultyId?: string
  status?: 'pending' | 'approved'
  rank?: string
  department?: string
  createdAt?: string
}

export type PortfolioRecord = {
  facultyId: string
  category: string
  fileName: string
  dataUrl: string
  updatedAt: string
  reviewStatus?: 'pending' | 'approved' | 'revision_requested'
  reviewNote?: string
  reviewedAt?: string
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const firebaseConfigured = Object.values(firebaseConfig).every(Boolean)

const app = firebaseConfigured ? initializeApp(firebaseConfig) : null
export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null
export const storage = app ? getStorage(app) : null

export async function signIn(email: string, password: string) {
  if (!auth) throw new Error('Firebase Authentication is not configured.')
  return signInWithEmailAndPassword(auth, email, password)
}

export async function registerFaculty(profile: Pick<UserProfile, 'name' | 'email'> & Pick<FacultyRecord, 'rank' | 'department'>, password: string) {
  if (!auth || !db) throw new Error('Firebase is not configured.')
  const credential = await createUserWithEmailAndPassword(auth, profile.email, password)
  const facultyId = credential.user.uid
  const batch = writeBatch(db)
  batch.set(doc(db, 'users', facultyId), {
    uid: facultyId,
    name: profile.name,
    email: profile.email,
    role: 'faculty',
    facultyId,
    status: 'pending',
    rank: profile.rank,
    department: profile.department,
    createdAt: new Date().toISOString(),
  } satisfies UserProfile)
  batch.set(doc(db, 'faculty', facultyId), {
    id: facultyId,
    name: profile.name,
    email: profile.email,
    rank: profile.rank,
    department: profile.department,
  } satisfies FacultyRecord)
  await batch.commit()
  return credential.user
}

export function subscribeToAuth(onChange: (user: User | null) => void) {
  if (!auth) return () => {}
  return onAuthStateChanged(auth, onChange)
}

export async function getUserProfile(uid: string) {
  if (!db) return null
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const snapshot = await getDoc(doc(db, 'users', uid))
    if (snapshot.exists()) return snapshot.data() as UserProfile
    if (attempt < 4) await new Promise((resolve) => window.setTimeout(resolve, 300))
  }
  return null
}

export async function requestPasswordReset(email: string) {
  if (!auth) throw new Error('Firebase Authentication is not configured.')
  await sendPasswordResetEmail(auth, email)
}

export async function signOutUser() {
  if (!auth) return
  await signOut(auth)
}

export function subscribePendingFaculty(onChange: (profiles: UserProfile[]) => void, onError: (error: Error) => void) {
  if (!db) return () => {}
  const pendingUsers = query(collection(db, 'users'), where('status', '==', 'pending'))
  return onSnapshot(pendingUsers, (snapshot) => {
    onChange(snapshot.docs
      .map((item) => item.data() as UserProfile)
      .filter((profile) => profile.role === 'faculty'))
  }, onError)
}

export async function approveFacultyAccount(uid: string) {
  if (!db) throw new Error('Firebase is not configured.')
  await updateDoc(doc(db, 'users', uid), {
    status: 'approved',
    approvedAt: new Date().toISOString(),
  })
}

export function subscribeFaculty(onChange: (faculty: FacultyRecord[]) => void, onError: (error: Error) => void, facultyId?: string) {
  if (!db) return () => {}
  if (facultyId) {
    return onSnapshot(doc(db, 'faculty', facultyId), (snapshot) => {
      onChange(snapshot.exists() ? [{ id: snapshot.id, ...snapshot.data() } as FacultyRecord] : [])
    }, onError)
  }
  return onSnapshot(collection(db, 'faculty'), (snapshot) => {
    onChange(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as FacultyRecord)))
  }, onError)
}

export function subscribePortfolios(onChange: (files: PortfolioRecord[]) => void, onError: (error: Error) => void, facultyId?: string) {
  if (!db) return () => {}
  const portfolioCollection = collection(db, 'portfolios')
  const source = facultyId
    ? query(portfolioCollection, where('facultyId', '==', facultyId))
    : portfolioCollection
  return onSnapshot(source, (snapshot) => {
    onChange(snapshot.docs.map((item) => item.data() as PortfolioRecord))
  }, onError)
}

export async function saveFaculty(person: FacultyRecord) {
  if (!db) throw new Error('Firebase is not configured.')
  await setDoc(doc(db, 'faculty', person.id), person)
}

export async function saveUserProfile(profile: UserProfile) {
  if (!db) throw new Error('Firebase is not configured.')
  await setDoc(doc(db, 'users', profile.uid), profile, { merge: true })
}

export async function deleteFaculty(personId: string) {
  if (!db) throw new Error('Firebase is not configured.')
  const batch = writeBatch(db)
  batch.delete(doc(db, 'faculty', personId))
  const portfolioSnapshot = await getDocs(collection(db, 'portfolios'))
  portfolioSnapshot.docs.forEach((item) => {
    if (item.data().facultyId === personId) batch.delete(item.ref)
  })
  await batch.commit()
}

export function portfolioDocumentId(facultyId: string, category: string) {
  return `${facultyId}__${encodeURIComponent(category)}`
}

export async function uploadPortfolioFile(facultyId: string, category: string, file: globalThis.File, updatedAt: string, contentType: string) {
  if (!db || !storage) throw new Error('Firebase is not configured.')
  const documentId = portfolioDocumentId(facultyId, category)
  const storagePath = `portfolios/${facultyId}/${encodeURIComponent(category)}-${file.name}`
  await uploadBytesResumable(ref(storage, storagePath), file, { contentType })
  const dataUrl = await getDownloadURL(ref(storage, storagePath))
  await setDoc(doc(db, 'portfolios', documentId), {
    facultyId,
    category,
    fileName: file.name,
    dataUrl,
    updatedAt,
    reviewStatus: 'pending',
    reviewNote: '',
    reviewedAt: '',
  } satisfies PortfolioRecord)
  return { facultyId, category, fileName: file.name, dataUrl, updatedAt, reviewStatus: 'pending', reviewNote: '', reviewedAt: '' } satisfies PortfolioRecord
}

export async function reviewPortfolioFile(file: PortfolioRecord, reviewStatus: NonNullable<PortfolioRecord['reviewStatus']>, reviewNote: string) {
  if (!db) throw new Error('Firebase is not configured.')
  const reviewedAt = new Date().toISOString()
  await updateDoc(doc(db, 'portfolios', portfolioDocumentId(file.facultyId, file.category)), {
    reviewStatus,
    reviewNote: reviewStatus === 'revision_requested' ? reviewNote.trim() : '',
    reviewedAt,
  })
  return reviewedAt
}

export async function removePortfolioFile(file: PortfolioRecord) {
  if (!db || !storage) throw new Error('Firebase is not configured.')
  const documentId = portfolioDocumentId(file.facultyId, file.category)
  await deleteDoc(doc(db, 'portfolios', documentId))
  await deleteObject(ref(storage, `portfolios/${file.facultyId}/${encodeURIComponent(file.category)}-${file.fileName}`))
}
