import { randomInt } from 'crypto'
import nodemailer from 'nodemailer'
import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import { db } from '../../db'
import { authProviders, loginActivities, otpCodes, userSettings, users } from '../../db/schema'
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

function buildOtpEmailHtml(code: string): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Traveo Verification Code</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#ffffff;border-radius:16px;border:1px solid #e5e7eb;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;border-bottom:1px solid #f3f4f6;">
              <div style="font-size:20px;font-weight:700;letter-spacing:-0.3px;color:#0f172a;">Traveo</div>
              <div style="margin-top:4px;font-size:13px;color:#6b7280;">Account Verification</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;">
              <h1 style="margin:0 0 12px;font-size:20px;font-weight:600;color:#111827;">Your verification code</h1>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.5;color:#4b5563;">
                Enter the code below in the Traveo app to finish signing in.
              </p>
              <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:18px 24px;text-align:center;margin-bottom:24px;">
                <span style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0f172a;">${code}</span>
              </div>
              <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#6b7280;">
                This code expires in <strong>10 minutes</strong>. For your security, never share it with anyone.
              </p>
              <p style="margin:0;font-size:13px;line-height:1.5;color:#9ca3af;">
                Didn't request this email? You can safely ignore it.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background-color:#f9fafb;border-top:1px solid #f3f4f6;font-size:12px;color:#9ca3af;text-align:center;">
              Sent by Traveo
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim()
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
        subject: `${code} is your Traveo verification code`,
        text: `Your Traveo verification code is: ${code}. It expires in 10 minutes. Never share this code with anyone.`,
        html: buildOtpEmailHtml(code)
    })
}

async function recordLoginAndFormat(
    user: { id: string; identifier: string; identifierType: string },
    meta?: LoginMeta
) {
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

async function signInWithProvider(
    provider: 'google' | 'email',
    providerSubject: string,
    email: string,
    fullName?: string | null,
    meta?: LoginMeta
): Promise<
    | { ok: true; user: { id: string; identifier: string; type: string } }
    | { ok: false; status: 403; error: string }
> {
    const [existingLink] = await db
        .select({ userId: authProviders.userId })
        .from(authProviders)
        .where(
            and(
                eq(authProviders.provider, provider),
                eq(authProviders.providerSubject, providerSubject)
            )
        )
        .limit(1)

    if (existingLink) {
        let [user] = await db
            .select()
            .from(users)
            .where(eq(users.id, existingLink.userId))
            .limit(1)

        if (user) {
            if (fullName && !user.fullName) {
                const [updated] = await db
                    .update(users)
                    .set({ fullName, updatedAt: new Date() })
                    .where(eq(users.id, user.id))
                    .returning()
                user = updated
            }
            return { ok: true, user: await recordLoginAndFormat(user, meta) }
        }
    }

    let [user] = await db
        .select()
        .from(users)
        .where(eq(users.identifier, email))
        .limit(1)

    if (!user) {
        const [created] = await db
            .insert(users)
            .values({
                identifier: email,
                identifierType: 'email',
                ...(fullName ? { fullName } : {})
            })
            .returning()
        user = created

        await db
            .insert(userSettings)
            .values({ userId: user.id })
            .onConflictDoNothing()

        await db.insert(authProviders).values({
            userId: user.id,
            provider,
            providerSubject,
            identifier: email
        })

        return { ok: true, user: await recordLoginAndFormat(user, meta) }
    }

    const label = provider === 'google' ? 'Google Sign-In' : 'Email OTP'
    const otherLabel = provider === 'google' ? 'Email OTP' : 'Google Sign-In'
    return {
        ok: false,
        status: 403,
        error: `${label} is not linked to this account. Sign in with ${otherLabel} and link it in Settings & Security.`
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

        return signInWithProvider(
            'google',
            decoded.uid,
            decoded.email.trim().toLowerCase(),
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

        return signInWithProvider('email', identifier, identifier, null, meta)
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
