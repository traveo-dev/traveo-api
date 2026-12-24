import { and, desc, eq, inArray } from 'drizzle-orm'
import { db } from '../../db'
import { fcmTokens, notifications, userSettings } from '../../db/schema'
import { firebaseMessaging } from '../auth/firebase'

export abstract class NotificationService {
    static async list(userId: string) {
        const rows = await db
            .select({
                id: notifications.id,
                title: notifications.title,
                body: notifications.body,
                type: notifications.type,
                isRead: notifications.isRead,
                createdAt: notifications.createdAt
            })
            .from(notifications)
            .where(eq(notifications.userId, userId))
            .orderBy(desc(notifications.createdAt))
            .limit(50)

        const unreadCount = rows.filter((item) => !item.isRead).length
        return { notifications: rows, unreadCount }
    }

    static async registerToken(userId: string, token: string, deviceInfo?: string) {
        const now = new Date()
        await db
            .insert(fcmTokens)
            .values({
                userId,
                token,
                deviceInfo: deviceInfo || null,
                updatedAt: now
            })
            .onConflictDoUpdate({
                target: fcmTokens.token,
                set: {
                    userId,
                    deviceInfo: deviceInfo || null,
                    updatedAt: now
                }
            })
    }

    static async markAsRead(userId: string, notificationId: string) {
        await db
            .update(notifications)
            .set({ isRead: true })
            .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))

        return NotificationService.list(userId)
    }

    static async markAllAsRead(userId: string) {
        await db
            .update(notifications)
            .set({ isRead: true })
            .where(eq(notifications.userId, userId))

        return NotificationService.list(userId)
    }

    static async sendToUser(
        userId: string,
        title: string,
        body: string,
        type = 'general'
    ) {
        await db.insert(notifications).values({
            userId,
            title,
            body,
            type
        })

        const [settings] = await db
            .select({ pushNotifications: userSettings.pushNotifications })
            .from(userSettings)
            .where(eq(userSettings.userId, userId))
            .limit(1)

        if (settings && !settings.pushNotifications) {
            return { pushed: 0, skipped: 'push_disabled' as const }
        }

        if (!firebaseMessaging) {
            return { pushed: 0, skipped: 'fcm_not_configured' as const }
        }

        const tokenRows = await db
            .select({ token: fcmTokens.token })
            .from(fcmTokens)
            .where(eq(fcmTokens.userId, userId))

        if (tokenRows.length === 0) {
            return { pushed: 0, skipped: 'no_tokens' as const }
        }

        const tokens = tokenRows.map((r) => r.token)
        const response = await firebaseMessaging.sendEachForMulticast({
            tokens,
            notification: { title, body },
            data: { type, title, body }
        })

        // Clean up invalid/unregistered FCM tokens automatically.
        const invalidTokens: string[] = []
        response.responses.forEach((res, idx) => {
            const code = res.error?.code
            if (
                code === 'messaging/registration-token-not-registered' ||
                code === 'messaging/invalid-registration-token'
            ) {
                invalidTokens.push(tokens[idx])
            }
        })

        if (invalidTokens.length > 0) {
            await db.delete(fcmTokens).where(inArray(fcmTokens.token, invalidTokens))
        }

        const firstError = response.responses.find((r) => r.error)?.error
        if (response.successCount === 0 && firstError) {
            console.error('[FCM] Failed to send push:', firstError.code, firstError.message)
            return {
                pushed: 0,
                skipped: 'fcm_send_failed' as const
            }
        }

        return { pushed: response.successCount }
    }
}
