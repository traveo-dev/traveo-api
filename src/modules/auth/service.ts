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
