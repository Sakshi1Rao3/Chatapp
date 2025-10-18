import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
  setPersistence,
  browserLocalPersistence,
} from "firebase/auth"
import { auth, db } from "./firebase"
import { doc, setDoc, getDoc } from "firebase/firestore"

export interface UserProfile {
  uid: string
  email: string
  displayName: string
  photoURL?: string
  bio?: string
  createdAt: Date
  updatedAt: Date
}

// Enable persistence
setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.error("[v0] Error setting persistence:", error)
})

export const signUp = async (email: string, password: string, displayName: string): Promise<User> => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password)
    const user = userCredential.user

    // Create user profile in Firestore
    const userProfile: UserProfile = {
      uid: user.uid,
      email: user.email || "",
      displayName,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await setDoc(doc(db, "users", user.uid), userProfile)

    return user
  } catch (error) {
    console.error("[v0] Sign up error:", error)
    throw error
  }
}

export const signIn = async (email: string, password: string): Promise<User> => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password)
    return userCredential.user
  } catch (error) {
    console.error("[v0] Sign in error:", error)
    throw error
  }
}

export const logOut = async (): Promise<void> => {
  try {
    await signOut(auth)
  } catch (error) {
    console.error("[v0] Logout error:", error)
    throw error
  }
}

export const getCurrentUser = (): User | null => {
  return auth.currentUser
}

export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback)
}

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const docSnap = await getDoc(doc(db, "users", uid))
    if (docSnap.exists()) {
      return docSnap.data() as UserProfile
    }
    return null
  } catch (error) {
    console.error("[v0] Error fetching user profile:", error)
    return null
  }
}
