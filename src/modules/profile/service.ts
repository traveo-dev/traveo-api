import { randomUUID } from 'crypto'
import { and, desc, eq } from 'drizzle-orm'
import { db } from '../../db'
import { authProviders, bookings, loginActivities, notifications, passengers, paymentMethods, receipts, subscriptions, supportTickets, travelDocuments, travelPreferences, userSettings, users } from '../../db/schema'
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

    static async getSubscription(userId: string) {
        const [[sub], bookingRows, [defaultPm], receiptRows] = await Promise.all([
            db
                .select()
                .from(subscriptions)
                .where(eq(subscriptions.userId, userId))
                .limit(1),
            db
                .select({ totalPrice: bookings.totalPrice })
                .from(bookings)
                .where(eq(bookings.userId, userId)),
            db
                .select({
                    id: paymentMethods.id,
                    provider: paymentMethods.provider,
                    lastFour: paymentMethods.lastFour
                })
                .from(paymentMethods)
                .where(and(eq(paymentMethods.userId, userId), eq(paymentMethods.isDefault, true)))
                .limit(1),
            db
                .select()
                .from(receipts)
                .where(eq(receipts.userId, userId))
                .orderBy(desc(receipts.createdAt))
                .limit(25)
        ])

        const totalBookingSpend = bookingRows.reduce((sum, b) => sum + b.totalPrice, 0)

        return {
            plan: sub?.plan ?? 'free',
            status: sub?.status ?? 'active',
            currentPeriodEnd: sub?.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null,
            tripsBooked: bookingRows.length,
            estimatedSavings: Math.round(totalBookingSpend * 0.2),
            defaultPaymentMethod: defaultPm ?? null,
            receipts: receiptRows.map((r) => ({
                id: r.id,
                amount: r.amount,
                currency: r.currency,
                description: r.description ?? 'Traveo receipt',
                createdAt: r.createdAt.toISOString()
            }))
        }
    }

    static async subscribe(userId: string, plan: 'pro_monthly' | 'pro_yearly') {
        const now = new Date()
        const periodEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

        await db
            .insert(subscriptions)
            .values({
                userId,
                plan,
                status: 'active',
                currentPeriodEnd: periodEnd
            })
            .onConflictDoUpdate({
                target: subscriptions.userId,
                set: {
                    plan,
                    status: 'active',
                    currentPeriodEnd: periodEnd
                }
            })

        const planLabel = plan === 'pro_yearly' ? 'Pro Yearly' : 'Pro Monthly'
        await Promise.all([
            db.insert(receipts).values({
                userId,
                amount: 0,
                currency: 'USD',
                description: `Traveo ${planLabel} · 7-day free trial`
            }),
            db.insert(notifications).values({
                userId,
                title: 'Welcome to Traveo Pro!',
                body: `Your 7-day free trial for ${planLabel} is now active.`,
                type: 'subscription'
            })
        ])

        return this.getSubscription(userId)
    }

    static async cancelSubscription(userId: string) {
        const [existing] = await db
            .select()
            .from(subscriptions)
            .where(eq(subscriptions.userId, userId))
            .limit(1)

        if (!existing || existing.plan === 'free') {
            throw new Error('No active Pro subscription to cancel')
        }

        await db
            .update(subscriptions)
            .set({ status: 'canceled' })
            .where(eq(subscriptions.userId, userId))

        return this.getSubscription(userId)
    }

    static async redeemPromo(userId: string, code: string) {
        const normalized = code.trim().toUpperCase()
        if (normalized === 'TRAVEOPRO') {
            const now = new Date()
            const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
            await db
                .insert(subscriptions)
                .values({
                    userId,
                    plan: 'pro_monthly',
                    status: 'active',
                    currentPeriodEnd: periodEnd
                })
                .onConflictDoUpdate({
                    target: subscriptions.userId,
                    set: {
                        plan: 'pro_monthly',
                        status: 'active',
                        currentPeriodEnd: periodEnd
                    }
                })

            await db.insert(receipts).values({
                userId,
                amount: 0,
                currency: 'USD',
                description: 'Promo code TRAVEOPRO · 30 days Pro'
            })

            return {
                message: 'Promo applied! 30 days of Traveo Pro activated.',
                subscription: await this.getSubscription(userId)
            }
        }

        if (normalized === 'BALI20' || normalized === 'WELCOME10') {
            const discount = normalized === 'BALI20' ? '20%' : '10%'
            return {
                message: `Promo ${normalized} applied (${discount} off your next stay booking).`,
                subscription: await this.getSubscription(userId)
            }
        }

        throw new Error('Invalid or expired promo code')
    }

    static async getPassengersAndDocs(userId: string) {
        const [passengerRows, documentRows] = await Promise.all([
            db
                .select()
                .from(passengers)
                .where(eq(passengers.userId, userId)),
            db
                .select()
                .from(travelDocuments)
                .where(eq(travelDocuments.userId, userId))
                .orderBy(desc(travelDocuments.createdAt))
        ])

        return {
            passengers: passengerRows.map((p) => ({
                id: p.id,
                fullName: p.fullName,
                passengerType: p.passengerType,
                isSelf: p.isSelf,
                passportNumber: p.passportNumber ?? null,
                passportExpiry: p.passportExpiry ?? null,
                seatPreference: p.seatPreference ?? null
            })),
            documents: documentRows.map((d) => ({
                id: d.id,
                passengerId: d.passengerId ?? null,
                docType: d.docType,
                holderName: d.holderName,
                documentNumber: d.documentNumber,
                expiryDate: d.expiryDate ?? null
            }))
        }
    }

    static async addPassenger(
        userId: string,
        body: {
            fullName: string
            passengerType?: string
            isSelf?: boolean
            passportNumber?: string | null
            passportExpiry?: string | null
            seatPreference?: string | null
        }
    ) {
        await db.insert(passengers).values({
            userId,
            fullName: body.fullName.trim(),
            passengerType: body.passengerType?.trim() || 'Adult',
            isSelf: body.isSelf ?? false,
            passportNumber: body.passportNumber?.trim() || null,
            passportExpiry: body.passportExpiry?.trim() || null,
            seatPreference: body.seatPreference?.trim() || null
        })
        return this.getPassengersAndDocs(userId)
    }

    static async deletePassenger(userId: string, passengerId: string) {
        await db
            .delete(passengers)
            .where(and(eq(passengers.id, passengerId), eq(passengers.userId, userId)))
        return this.getPassengersAndDocs(userId)
    }

    static async addDocument(
        userId: string,
        body: {
            passengerId?: string | null
            docType: string
            holderName: string
            documentNumber: string
            expiryDate?: string | null
        }
    ) {
        await db.insert(travelDocuments).values({
            userId,
            passengerId: body.passengerId || null,
            docType: body.docType.trim(),
            holderName: body.holderName.trim(),
            documentNumber: body.documentNumber.trim(),
            expiryDate: body.expiryDate?.trim() || null
        })
        return this.getPassengersAndDocs(userId)
    }

    static async deleteDocument(userId: string, docId: string) {
        await db
            .delete(travelDocuments)
            .where(and(eq(travelDocuments.id, docId), eq(travelDocuments.userId, userId)))
        return this.getPassengersAndDocs(userId)
    }

    static async getTravelPreferences(userId: string) {
        const [existing] = await db
            .select()
            .from(travelPreferences)
            .where(eq(travelPreferences.userId, userId))
            .limit(1)

        if (existing) {
            return {
                cabinClass: existing.cabinClass,
                seatPreference: existing.seatPreference,
                mealPreference: existing.mealPreference,
                directFlightsOnly: existing.directFlightsOnly,
                preferredAirlines: existing.preferredAirlines,
                roomType: existing.roomType,
                minimumRating: existing.minimumRating,
                priceDropAlerts: existing.priceDropAlerts,
                gateUpdates: existing.gateUpdates
            }
        }

        const [created] = await db
            .insert(travelPreferences)
            .values({ userId })
            .returning()

        return {
            cabinClass: created.cabinClass,
            seatPreference: created.seatPreference,
            mealPreference: created.mealPreference,
            directFlightsOnly: created.directFlightsOnly,
            preferredAirlines: created.preferredAirlines,
            roomType: created.roomType,
            minimumRating: created.minimumRating,
            priceDropAlerts: created.priceDropAlerts,
            gateUpdates: created.gateUpdates
        }
    }

    static async updateTravelPreferences(
        userId: string,
        body: Partial<{
            cabinClass: string
            seatPreference: string
            mealPreference: string
            directFlightsOnly: boolean
            preferredAirlines: string
            roomType: string
            minimumRating: string
            priceDropAlerts: boolean
            gateUpdates: boolean
        }>
    ) {
        await this.getTravelPreferences(userId)
        const [updated] = await db
            .update(travelPreferences)
            .set({ ...body, updatedAt: new Date() })
            .where(eq(travelPreferences.userId, userId))
            .returning()

        return {
            cabinClass: updated.cabinClass,
            seatPreference: updated.seatPreference,
            mealPreference: updated.mealPreference,
            directFlightsOnly: updated.directFlightsOnly,
            preferredAirlines: updated.preferredAirlines,
            roomType: updated.roomType,
            minimumRating: updated.minimumRating,
            priceDropAlerts: updated.priceDropAlerts,
            gateUpdates: updated.gateUpdates
        }
    }

    static async resetTravelPreferences(userId: string) {
        return this.updateTravelPreferences(userId, {
            cabinClass: 'Economy',
            seatPreference: 'Window',
            mealPreference: 'Standard',
            directFlightsOnly: false,
            preferredAirlines: 'Any',
            roomType: 'Any',
            minimumRating: '4.0+',
            priceDropAlerts: true,
            gateUpdates: true
        })
    }

    static async getPaymentMethods(userId: string) {
        const [rows, [settings]] = await Promise.all([
            db
                .select()
                .from(paymentMethods)
                .where(eq(paymentMethods.userId, userId)),
            db
                .select({
                    billingAddress: userSettings.billingAddress,
                    saveCardsForCheckout: userSettings.saveCardsForCheckout
                })
                .from(userSettings)
                .where(eq(userSettings.userId, userId))
                .limit(1)
        ])

        const walletProviders = ['Apple Pay', 'Google Pay']
        const cards = rows.filter((r) => !walletProviders.includes(r.provider))
        const wallets = walletProviders.map((wp) => {
            const found = rows.find((r) => r.provider === wp)
            return {
                id: found?.id ?? null,
                provider: wp,
                connected: Boolean(found)
            }
        })

        return {
            cards: cards.map((c) => ({
                id: c.id,
                provider: c.provider,
                lastFour: c.lastFour ?? null,
                expiryDate: c.expiryDate ?? null,
                isDefault: c.isDefault
            })),
            wallets,
            billingAddress: settings?.billingAddress ?? null,
            saveCardsForCheckout: settings?.saveCardsForCheckout ?? true
        }
    }

    static async addPaymentMethod(
        userId: string,
        body: {
            provider: string
            lastFour?: string | null
            expiryDate?: string | null
            isDefault?: boolean
        }
    ) {
        const provider = body.provider.trim()
        const isWallet = provider === 'Apple Pay' || provider === 'Google Pay'

        if (isWallet) {
            const existing = await db
                .select({ id: paymentMethods.id })
                .from(paymentMethods)
                .where(and(eq(paymentMethods.userId, userId), eq(paymentMethods.provider, provider)))
                .limit(1)
            if (existing.length === 0) {
                await db.insert(paymentMethods).values({
                    userId,
                    provider,
                    lastFour: null,
                    expiryDate: null,
                    isDefault: false
                })
            }
            return this.getPaymentMethods(userId)
        }

        const existingCards = await db
            .select({ id: paymentMethods.id })
            .from(paymentMethods)
            .where(eq(paymentMethods.userId, userId))

        const shouldBeDefault = body.isDefault === true || existingCards.length === 0
        if (shouldBeDefault) {
            await db
                .update(paymentMethods)
                .set({ isDefault: false })
                .where(eq(paymentMethods.userId, userId))
        }

        await db.insert(paymentMethods).values({
            userId,
            provider,
            lastFour: body.lastFour?.trim().slice(-4) || null,
            expiryDate: body.expiryDate?.trim() || null,
            isDefault: shouldBeDefault
        })

        return this.getPaymentMethods(userId)
    }

    static async setDefaultPaymentMethod(userId: string, methodId: string) {
        await db
            .update(paymentMethods)
            .set({ isDefault: false })
            .where(eq(paymentMethods.userId, userId))

        await db
            .update(paymentMethods)
            .set({ isDefault: true })
            .where(and(eq(paymentMethods.id, methodId), eq(paymentMethods.userId, userId)))

        return this.getPaymentMethods(userId)
    }

    static async deletePaymentMethod(userId: string, methodId: string) {
        await db
            .delete(paymentMethods)
            .where(and(eq(paymentMethods.id, methodId), eq(paymentMethods.userId, userId)))

        return this.getPaymentMethods(userId)
    }

    static async updateBillingSettings(
        userId: string,
        body: {
            billingAddress?: string | null
            saveCardsForCheckout?: boolean
        }
    ) {
        const [existing] = await db
            .select({ userId: userSettings.userId })
            .from(userSettings)
            .where(eq(userSettings.userId, userId))
            .limit(1)

        if (!existing) {
            await db.insert(userSettings).values({
                userId,
                billingAddress: body.billingAddress ?? null,
                saveCardsForCheckout: body.saveCardsForCheckout ?? true
            })
        } else {
            await db
                .update(userSettings)
                .set({
                    ...(body.billingAddress !== undefined ? { billingAddress: body.billingAddress } : {}),
                    ...(body.saveCardsForCheckout !== undefined
                        ? { saveCardsForCheckout: body.saveCardsForCheckout }
                        : {})
                })
                .where(eq(userSettings.userId, userId))
        }

        return this.getPaymentMethods(userId)
    }

    static async getLocalePreferences(userId: string) {
        const [existing] = await db
            .select({
                language: userSettings.language,
                currency: userSettings.currency,
                dateFormat: userSettings.dateFormat,
                timeFormat: userSettings.timeFormat,
                units: userSettings.units
            })
            .from(userSettings)
            .where(eq(userSettings.userId, userId))
            .limit(1)

        if (existing) return existing

        const [created] = await db
            .insert(userSettings)
            .values({ userId })
            .returning({
                language: userSettings.language,
                currency: userSettings.currency,
                dateFormat: userSettings.dateFormat,
                timeFormat: userSettings.timeFormat,
                units: userSettings.units
            })

        return created
    }

    static async updateLocalePreferences(
        userId: string,
        body: Partial<{
            language: string
            currency: string
            dateFormat: string
            timeFormat: string
            units: string
        }>
    ) {
        await this.getLocalePreferences(userId)
        const [updated] = await db
            .update(userSettings)
            .set(body)
            .where(eq(userSettings.userId, userId))
            .returning({
                language: userSettings.language,
                currency: userSettings.currency,
                dateFormat: userSettings.dateFormat,
                timeFormat: userSettings.timeFormat,
                units: userSettings.units
            })

        return updated
    }

    static getSupportInfo() {
        return {
            supportEmail: 'support@traveo.com',
            supportPhone: '+18884021190',
            faqs: [
                {
                    question: 'How do I cancel a booking?',
                    answer: 'Open your trip or booking, tap Manage booking and choose Cancel. Free cancellation is available within 24 hours on Pro, and on fares marked Refundable.'
                },
                {
                    question: 'When will my refund arrive?',
                    answer: 'Refunds return to your original payment method. Most arrive within 5–10 business days after cancellation is confirmed.'
                },
                {
                    question: 'Can I change a passenger name?',
                    answer: 'Small corrections can be made from Passengers & Docs. For ticketed airline changes, contact support so we can check carrier rules.'
                },
                {
                    question: 'How does Traveo Pro 7-day trial work?',
                    answer: 'You get full Pro benefits for 7 days. You can switch plans or cancel anytime in Plan & Subscription before renewal.'
                }
            ]
        }
    }

    static async createSupportTicket(
        userId: string,
        body: { subject: string; message: string; channel?: string }
    ) {
        const [ticket] = await db
            .insert(supportTickets)
            .values({
                userId,
                subject: body.subject.trim(),
                message: body.message.trim(),
                channel: body.channel?.trim() || 'in_app',
                status: 'open'
            })
            .returning()

        await db.insert(notifications).values({
            userId,
            title: 'Support Request Received',
            body: `We received your request "${ticket.subject}". Reference: ${ticket.id.slice(0, 8).toUpperCase()}.`,
            type: 'support'
        })

        return {
            id: ticket.id,
            status: ticket.status,
            message: 'Support request submitted! Our team will reply shortly.'
        }
    }

    static async getPrivacySettings(userId: string) {
        const [existing] = await db
            .select({
                analyticsEnabled: userSettings.analyticsEnabled,
                personalisedOffersEnabled: userSettings.personalisedOffersEnabled
            })
            .from(userSettings)
            .where(eq(userSettings.userId, userId))
            .limit(1)

        if (existing) {
            return {
                version: '4.2',
                lastUpdated: '12 June 2026',
                ...existing
            }
        }

        const [created] = await db
            .insert(userSettings)
            .values({ userId })
            .returning({
                analyticsEnabled: userSettings.analyticsEnabled,
                personalisedOffersEnabled: userSettings.personalisedOffersEnabled
            })

        return {
            version: '4.2',
            lastUpdated: '12 June 2026',
            ...created
        }
    }

    static async updatePrivacySettings(
        userId: string,
        body: Partial<{ analyticsEnabled: boolean; personalisedOffersEnabled: boolean }>
    ) {
        await this.getPrivacySettings(userId)
        const [updated] = await db
            .update(userSettings)
            .set(body)
            .where(eq(userSettings.userId, userId))
            .returning({
                analyticsEnabled: userSettings.analyticsEnabled,
                personalisedOffersEnabled: userSettings.personalisedOffersEnabled
            })

        return {
            version: '4.2',
            lastUpdated: '12 June 2026',
            ...updated
        }
    }

    static async exportUserData(userId: string) {
        const [userRow, passengerRows, docRows, bookingRows, receiptRows] = await Promise.all([
            db.select().from(users).where(eq(users.id, userId)).limit(1),
            db.select().from(passengers).where(eq(passengers.userId, userId)),
            db.select().from(travelDocuments).where(eq(travelDocuments.userId, userId)),
            db.select().from(bookings).where(eq(bookings.userId, userId)),
            db.select().from(receipts).where(eq(receipts.userId, userId))
        ])

        const payload = {
            exportedAt: new Date().toISOString(),
            profile: userRow[0]
                ? {
                      id: userRow[0].id,
                      identifier: userRow[0].identifier,
                      fullName: userRow[0].fullName,
                      countryOfResidence: userRow[0].countryOfResidence,
                      homeAirport: userRow[0].homeAirport
                  }
                : null,
            passengersCount: passengerRows.length,
            documentsCount: docRows.length,
            bookingsCount: bookingRows.length,
            receiptsCount: receiptRows.length
        }

        return {
            exportedAt: payload.exportedAt,
            summary: JSON.stringify(payload, null, 2)
        }
    }
}
