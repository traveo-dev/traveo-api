import { randomUUID } from 'crypto'
import { and, desc, eq } from 'drizzle-orm'
import { db } from '../../db'
import { authProviders, loginActivities, userSettings, users } from '../../db/schema'
import { firebaseAuth } from '../auth/firebase'
import type { UpdateProfileBody, UpdateSettingsBody } from './model'

function normalizeOptionalText(value: string | null | undefined): string | null | undefined {
    if (value === undefined) return undefined
    if (value === null) return null
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
}

function getFileExtension(file: File): string {
    const mimeExt = file.type.split('/')[1]?.toLowerCase()
    if (mimeExt === 'jpeg') return 'jpg'
    if (mimeExt && /^[a-z0-9]+$/.test(mimeExt)) return mimeExt
    const nameExt = file.name.split('.').pop()?.toLowerCase()
    if (nameExt && /^[a-z0-9]+$/.test(nameExt)) return nameExt
    return 'jpg'
}

function getSupabaseStorageConfig() {
    const url = process.env.SUPABASE_URL?.replace(/\/+$/, '')
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'avatars'

    if (!url || !serviceRoleKey) {
        return null
    }
    return { url, serviceRoleKey, bucket }
}

async function deleteStorageObject(objectPath: string | null | undefined): Promise<void> {
    const cfg = getSupabaseStorageConfig()
    if (!objectPath || !cfg) return

    try {
        const res = await fetch(`${cfg.url}/storage/v1/object/${cfg.bucket}`, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${cfg.serviceRoleKey}`,
                apikey: cfg.serviceRoleKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ prefixes: [objectPath] })
        })
        if (!res.ok) {
            const text = await res.text()
            console.warn(`[ProfileService] Failed to delete Supabase Storage object "${objectPath}": ${text}`)
        }
    } catch (error) {
        console.warn(`[ProfileService] Failed to delete Supabase Storage object "${objectPath}":`, error)
    }
}

const profileColumns = {
    id: users.id,
    identifier: users.identifier,
    identifierType: users.identifierType,
    fullName: users.fullName,
    avatarUrl: users.avatarUrl,
    dateOfBirth: users.dateOfBirth,
    gender: users.gender,
    countryOfResidence: users.countryOfResidence,
    homeAirport: users.homeAirport,
    createdAt: users.createdAt,
    updatedAt: users.updatedAt
}

export abstract class ProfileService {
    static async getProfile(userId: string) {
        const [profile] = await db
            .select(profileColumns)
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)

        return profile ?? null
    }

    static async updateProfile(userId: string, body: UpdateProfileBody) {
        const dateOfBirth = normalizeOptionalText(body.dateOfBirth)
        if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
            throw new Error('Invalid dateOfBirth format. Expected YYYY-MM-DD')
        }

        const updates: Partial<typeof users.$inferInsert> = {
            updatedAt: new Date()
        }

        const fullName = normalizeOptionalText(body.fullName)
        if (fullName !== undefined) updates.fullName = fullName
        if (dateOfBirth !== undefined) updates.dateOfBirth = dateOfBirth

        const gender = normalizeOptionalText(body.gender)
        if (gender !== undefined) updates.gender = gender

        const countryOfResidence = normalizeOptionalText(body.countryOfResidence)
        if (countryOfResidence !== undefined) updates.countryOfResidence = countryOfResidence

        const homeAirport = normalizeOptionalText(body.homeAirport)
        if (homeAirport !== undefined) updates.homeAirport = homeAirport

        const [updated] = await db
            .update(users)
            .set(updates)
            .where(eq(users.id, userId))
            .returning(profileColumns)

        return updated ?? null
    }

    static async uploadAvatar(userId: string, file: File) {
        const cfg = getSupabaseStorageConfig()
        if (!cfg) {
            throw new Error('Supabase Storage is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY)')
        }

        const [existing] = await db
            .select({ id: users.id, avatarPath: users.avatarPath })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)

        if (!existing) {
            return null
        }

        const ext = getFileExtension(file)
        const objectPath = `${userId}/${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
        const buffer = Buffer.from(await file.arrayBuffer())

        const uploadRes = await fetch(`${cfg.url}/storage/v1/object/${cfg.bucket}/${objectPath}`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${cfg.serviceRoleKey}`,
                apikey: cfg.serviceRoleKey,
                'Content-Type': file.type || 'image/jpeg',
                'x-upsert': 'true'
            },
            body: buffer
        })

        if (!uploadRes.ok) {
            const text = await uploadRes.text()
            throw new Error(`Failed to upload avatar to Supabase: ${text}`)
        }

        const avatarUrl = `${cfg.url}/storage/v1/object/public/${cfg.bucket}/${objectPath}`

        const [updated] = await db
            .update(users)
            .set({
                avatarUrl,
                avatarPath: objectPath,
                updatedAt: new Date()
            })
            .where(eq(users.id, userId))
            .returning(profileColumns)

        // Delete previous avatar only after the new one is saved so we never leave the user without an image on failure.
        if (existing.avatarPath && existing.avatarPath !== objectPath) {
            await deleteStorageObject(existing.avatarPath)
        }

        return updated ?? null
    }

    static async removeAvatar(userId: string) {
        const [existing] = await db
            .select({ id: users.id, avatarPath: users.avatarPath })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)

        if (!existing) {
            return null
        }

        await deleteStorageObject(existing.avatarPath)

        const [updated] = await db
            .update(users)
            .set({
                avatarUrl: null,
                avatarPath: null,
                updatedAt: new Date()
            })
            .where(eq(users.id, userId))
            .returning(profileColumns)

        return updated ?? null
    }

    static async getSettings(userId: string) {
        await db
            .insert(userSettings)
            .values({ userId })
            .onConflictDoNothing()

        const [settings] = await db
            .select({
                faceIdEnabled: userSettings.faceIdEnabled,
                twoFactorEnabled: userSettings.twoFactorEnabled,
                pushNotifications: userSettings.pushNotifications,
                emailOffers: userSettings.emailOffers
            })
            .from(userSettings)
            .where(eq(userSettings.userId, userId))
            .limit(1)

        return settings ?? null
    }

    static async updateSettings(userId: string, body: UpdateSettingsBody) {
        await db
            .insert(userSettings)
            .values({ userId })
            .onConflictDoNothing()

        const updates: Partial<typeof userSettings.$inferInsert> = {}
        if (body.faceIdEnabled !== undefined) updates.faceIdEnabled = body.faceIdEnabled
        if (body.twoFactorEnabled !== undefined) updates.twoFactorEnabled = body.twoFactorEnabled
        if (body.pushNotifications !== undefined) updates.pushNotifications = body.pushNotifications
        if (body.emailOffers !== undefined) updates.emailOffers = body.emailOffers

        if (Object.keys(updates).length === 0) {
            return ProfileService.getSettings(userId)
        }

        const [updated] = await db
            .update(userSettings)
            .set(updates)
            .where(eq(userSettings.userId, userId))
            .returning({
                faceIdEnabled: userSettings.faceIdEnabled,
                twoFactorEnabled: userSettings.twoFactorEnabled,
                pushNotifications: userSettings.pushNotifications,
                emailOffers: userSettings.emailOffers
            })

        return updated ?? null
    }

    static async getProviders(userId: string) {
        return db
            .select({
                provider: authProviders.provider,
                identifier: authProviders.identifier,
                createdAt: authProviders.createdAt
            })
            .from(authProviders)
            .where(eq(authProviders.userId, userId))
    }

    static async linkGoogleProvider(userId: string, idToken: string) {
        if (!firebaseAuth) {
            throw new Error('Firebase Admin is not configured')
        }

        const decoded = await firebaseAuth.verifyIdToken(idToken)
        if (!decoded.email) {
            throw new Error('Google account has no email address')
        }

        const [existingElsewhere] = await db
            .select({ userId: authProviders.userId })
            .from(authProviders)
            .where(
                and(
                    eq(authProviders.provider, 'google'),
                    eq(authProviders.providerSubject, decoded.uid)
                )
            )
            .limit(1)

        if (existingElsewhere && existingElsewhere.userId !== userId) {
            throw new Error('This Google account is already linked to another Traveo account')
        }

        const [alreadyLinked] = await db
            .select({ id: authProviders.id })
            .from(authProviders)
            .where(
                and(
                    eq(authProviders.userId, userId),
                    eq(authProviders.provider, 'google')
                )
            )
            .limit(1)

        if (!alreadyLinked) {
            await db.insert(authProviders).values({
                userId,
                provider: 'google',
                providerSubject: decoded.uid,
                identifier: decoded.email.trim().toLowerCase()
            })
        }

        return ProfileService.getProviders(userId)
    }

    static async linkEmailProvider(userId: string) {
        const [user] = await db
            .select({ id: users.id, identifier: users.identifier })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)

        if (!user) {
            throw new Error('User not found')
        }

        const [alreadyLinked] = await db
            .select({ id: authProviders.id })
            .from(authProviders)
            .where(
                and(
                    eq(authProviders.userId, userId),
                    eq(authProviders.provider, 'email')
                )
            )
            .limit(1)

        if (!alreadyLinked) {
            await db.insert(authProviders).values({
                userId,
                provider: 'email',
                providerSubject: user.identifier,
                identifier: user.identifier
            })
        }

        return ProfileService.getProviders(userId)
    }

    static async unlinkProvider(userId: string, provider: 'google' | 'email') {
        const current = await ProfileService.getProviders(userId)
        const target = current.find((item) => item.provider === provider)
        if (!target) {
            return current
        }

        // Guard: never allow removing the user's last remaining sign-in method.
        if (current.length <= 1) {
            throw new Error('Cannot unlink your only sign-in method. Link another method first.')
        }

        await db
            .delete(authProviders)
            .where(
                and(
                    eq(authProviders.userId, userId),
                    eq(authProviders.provider, provider)
                )
            )

        return ProfileService.getProviders(userId)
    }

    static async getLoginActivity(userId: string) {
        return db
            .select({
                id: loginActivities.id,
                deviceInfo: loginActivities.deviceInfo,
                ipAddress: loginActivities.ipAddress,
                loginAt: loginActivities.loginAt
            })
            .from(loginActivities)
            .where(eq(loginActivities.userId, userId))
            .orderBy(desc(loginActivities.loginAt))
            .limit(30)
    }

    static async getTrustedDevices(userId: string, currentUserAgent?: string) {
        const rows = await db
            .select({
                id: loginActivities.id,
                deviceInfo: loginActivities.deviceInfo,
                ipAddress: loginActivities.ipAddress,
                loginAt: loginActivities.loginAt
            })
            .from(loginActivities)
            .where(eq(loginActivities.userId, userId))
            .orderBy(desc(loginActivities.loginAt))
            .limit(100)

        const seen = new Set<string>()
        const devices: Array<{
            id: string
            deviceInfo: string
            ipAddress: string | null
            lastActiveAt: Date
            isCurrent: boolean
        }> = []

        for (const row of rows) {
            if (seen.has(row.deviceInfo)) continue
            seen.add(row.deviceInfo)
            devices.push({
                id: row.id,
                deviceInfo: row.deviceInfo,
                ipAddress: row.ipAddress,
                lastActiveAt: row.loginAt,
                isCurrent: Boolean(currentUserAgent && row.deviceInfo === currentUserAgent)
            })
        }

        return devices
    }

    static async revokeTrustedDevice(userId: string, activityId: string, currentUserAgent?: string) {
        const [target] = await db
            .select({ deviceInfo: loginActivities.deviceInfo })
            .from(loginActivities)
            .where(and(eq(loginActivities.id, activityId), eq(loginActivities.userId, userId)))
            .limit(1)

        if (target) {
            await db
                .delete(loginActivities)
                .where(and(eq(loginActivities.userId, userId), eq(loginActivities.deviceInfo, target.deviceInfo)))
        }

        return ProfileService.getTrustedDevices(userId, currentUserAgent)
    }

    static async deleteAccount(userId: string) {
        const [existing] = await db
            .select({
                id: users.id,
                identifier: users.identifier,
                avatarPath: users.avatarPath
            })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)

        if (!existing) {
            return false
        }

        await deleteStorageObject(existing.avatarPath)

        await db.delete(authProviders).where(eq(authProviders.userId, userId))
        await db.delete(userSettings).where(eq(userSettings.userId, userId))
        await db.delete(loginActivities).where(eq(loginActivities.userId, userId))

        // Soft-delete and anonymize PII while preserving user.id for referential integrity.
        const now = new Date()
        await db
            .update(users)
            .set({
                identifier: `deleted_${userId}_${existing.identifier}`,
                fullName: 'Deleted User',
                avatarUrl: null,
                avatarPath: null,
                dateOfBirth: null,
                gender: null,
                countryOfResidence: null,
                homeAirport: null,
                deletedAt: now,
                updatedAt: now
            })
            .where(eq(users.id, userId))

        return true
    }
}
