import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getMessaging } from 'firebase-admin/messaging'

const projectId = process.env.FIREBASE_PROJECT_ID
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

const app =
    getApps().length > 0
        ? getApps()[0]
        : projectId && clientEmail && privateKey
            ? initializeApp({
                credential: cert({ projectId, clientEmail, privateKey })
            })
            : null

export const firebaseAuth = app ? getAuth(app) : null
export const firebaseMessaging = app ? getMessaging(app) : null