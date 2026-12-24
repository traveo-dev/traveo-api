import { Elysia, t, type UnwrapSchema } from 'elysia'

export const notificationModels = {
    notificationItem: t.Object({
        id: t.String(),
        title: t.String(),
        body: t.String(),
        type: t.String(),
        isRead: t.Boolean(),
        createdAt: t.Date()
    }),
    listResponse: t.Object({
        notifications: t.Array(
            t.Object({
                id: t.String(),
                title: t.String(),
                body: t.String(),
                type: t.String(),
                isRead: t.Boolean(),
                createdAt: t.Date()
            })
        ),
        unreadCount: t.Number()
    }),
    registerTokenBody: t.Object({
        token: t.String({ minLength: 10 })
    }),
    testNotificationBody: t.Optional(
        t.Object({
            title: t.Optional(t.Nullable(t.String({ maxLength: 120 }))),
            body: t.Optional(t.Nullable(t.String({ maxLength: 500 })))
        })
    ),
    idParam: t.Object({
        id: t.String()
    }),
    messageResponse: t.Object({
        message: t.String()
    }),
    errorResponse: t.Object({
        error: t.String()
    })
}

export type RegisterTokenBody = UnwrapSchema<typeof notificationModels.registerTokenBody>

export const NotificationModel = new Elysia({ name: 'Model.Notification' })
    .model({
        'notification.listResponse': notificationModels.listResponse,
        'notification.registerTokenBody': notificationModels.registerTokenBody,
        'notification.testBody': notificationModels.testNotificationBody,
        'notification.idParam': notificationModels.idParam,
        'notification.messageResponse': notificationModels.messageResponse,
        'notification.errorResponse': notificationModels.errorResponse
    })
