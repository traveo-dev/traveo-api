import { randomInt } from 'crypto'
import nodemailer from 'nodemailer'
import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import { db } from '../../db'
import { loginActivities, otpCodes, userSettings, users } from '../../db/schema'
import type { OtpRequestBody, OtpVerifyBody } from './model'
import { firebaseAuth } from './firebase'

interface LoginMeta {
    ipAddress?: string
    deviceInfo?: string
}

const OTP_TTL_MS = 10 * 60 * 1000 // 10 minutes

function hashOtp(code: string): string {
    return new Bun.CryptoHasher('sha256').update(code).digest('hex')
}

async function sendEmailOtp(email: string, code: string): Promise<void> {
    const smtpUser = process.env.SMTP_USER
    const smtpPass = process.env.SMTP_PASS

    if (!smtpUser || !smtpPass) {
        console.log(`[DEV OTP] Email: ${email} -> Code: ${code}`)
        return
    }

    const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com'
    const smtpPort = Number(process.env.SMTP_PORT || 465)
    const fromEmail = process.env.EMAIL_FROM || `Traveo <${smtpUser}>`

    const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
            user: smtpUser,
            pass: smtpPass
        }
    })

    await transporter.sendMail({
        from: fromEmail,
        to: email,
        subject: 'Your Traveo verification code',
        text: `Your Traveo verification code is: ${code}. It expires in 10 minutes.`
    })
}

async function findOrCreateUser(
    identifier: string,
    identifierType: 'email' | 'phone',
    fullName?: string | null,
    meta?: LoginMeta
) {
    let [user] = await db
        .select()
        .from(users)
        .where(eq(users.identifier, identifier))
        .limit(1)

    if (!user) {
        const [created] = await db
            .insert(users)
            .values({
                identifier,
                identifierType,
                ...(fullName ? { fullName } : {})
            })
            .returning()
        user = created

        await db
            .insert(userSettings)
            .values({ userId: user.id })
            .onConflictDoNothing()
    } else if (fullName && !user.fullName) {
        const [updated] = await db
            .update(users)
            .set({ fullName, updatedAt: new Date() })
            .where(eq(users.id, user.id))
            .returning()
        user = updated
    }

    await db.insert(loginActivities).values({
        userId: user.id,
        deviceInfo: meta?.deviceInfo || 'Unknown device',
        ipAddress: meta?.ipAddress || null
    })

    return {
        id: user.id,
        identifier: user.identifier,
        type: user.identifierType
    }
}

export abstract class AuthService {
    static async verifyFirebaseToken(idToken: string, meta?: LoginMeta) {
        if (!firebaseAuth) {
            throw new Error('Firebase Admin is not configured')
        }

        const decoded = await firebaseAuth.verifyIdToken(idToken)
        if (!decoded.email) {
            return null
        }

        return findOrCreateUser(
            decoded.email.trim().toLowerCase(),
            'email',
            decoded.name ?? null,
            meta
        )
    }

    static async requestOtp(body: OtpRequestBody) {
        if (body.type === 'phone') {
            return {
                supported: false as const,
                error: 'Phone/SMS OTP is currently on hold. Please sign in with email.'
            }
        }

        const identifier = body.identifier.trim().toLowerCase()
        const code = randomInt(100000, 1000000).toString()
        const codeHash = hashOtp(code)
        const expiresAt = new Date(Date.now() + OTP_TTL_MS)

        await db.insert(otpCodes).values({
            identifier,
            type: 'email',
            codeHash,
            expiresAt
        })

        await sendEmailOtp(identifier, code)

        return { supported: true as const }
    }

    static async verifyOtp(body: OtpVerifyBody, meta?: LoginMeta) {
        const identifier = body.identifier.trim().toLowerCase()
        const codeHash = hashOtp(body.code.trim())
        const now = new Date()

        const [otpRecord] = await db
            .select()
            .from(otpCodes)
            .where(
                and(
                    eq(otpCodes.identifier, identifier),
                    eq(otpCodes.codeHash, codeHash),
                    isNull(otpCodes.usedAt),
                    gt(otpCodes.expiresAt, now)
                )
            )
            .orderBy(desc(otpCodes.createdAt))
            .limit(1)

        if (!otpRecord) {
            return null
        }

        await db
            .update(otpCodes)
            .set({ usedAt: now })
            .where(eq(otpCodes.id, otpRecord.id))

        return findOrCreateUser(identifier, 'email', null, meta)
    }

    static getGoogleAuthUrl(): string | null {
        const clientId = process.env.GOOGLE_CLIENT_ID
        if (!clientId) return null

        const redirectUri =
            process.env.GOOGLE_REDIRECT_URI ||
            'http://localhost:3000/auth/google/callback'

        const params = new URLSearchParams({
            client_id: clientId,
            redirect_uri: redirectUri,
            response_type: 'code',
            scope: 'openid email profile',
            access_type: 'offline',
            prompt: 'consent'
        })

        return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
    }

    static async handleGoogleCallback(code: string, meta?: LoginMeta) {
        const clientId = process.env.GOOGLE_CLIENT_ID
        const clientSecret = process.env.GOOGLE_CLIENT_SECRET
        const redirectUri =
            process.env.GOOGLE_REDIRECT_URI ||
            'http://localhost:3000/auth/google/callback'

        if (!clientId || !clientSecret) {
            throw new Error('Google OAuth is not configured')
        }

        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code'
            })
        })

        if (!tokenRes.ok) {
            return null
        }

        const tokenData = (await tokenRes.json()) as { access_token?: string }
        if (!tokenData.access_token) {
            return null
        }

        const userRes = await fetch(
            'https://www.googleapis.com/oauth2/v2/userinfo',
            {
                headers: { Authorization: `Bearer ${tokenData.access_token}` }
            }
        )

        if (!userRes.ok) {
            return null
        }

        const profile = (await userRes.json()) as {
            email?: string
            name?: string
        }
        if (!profile.email) {
            return null
        }

        return findOrCreateUser(
            profile.email.trim().toLowerCase(),
            'email',
            profile.name ?? null,
            meta
        )
    }

    static async getUserById(userId: string) {
        const [user] = await db
            .select({
                id: users.id,
                identifier: users.identifier,
                identifierType: users.identifierType,
                fullName: users.fullName,
                createdAt: users.createdAt
            })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)

        return user ?? null
    }
}
