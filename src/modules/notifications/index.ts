import { Elysia } from 'elysia'
import { authPlugin } from '../auth/plugin'
import { NotificationModel } from './model'
import { NotificationService } from './service'

export const notificationsModule = new Elysia({
    prefix: '/notifications',
    detail: { tags: ['Notifications'] }
})
    .use(NotificationModel)
    .use(authPlugin)

    .get('/', async ({ user }) => {
        return NotificationService.list(user.id)
    }, {
        auth: true,
        response: {
            200: 'notification.listResponse',
            401: 'notification.errorResponse'
        },
        detail: { summary: 'Get current user notifications' }
    })

    .post('/token', async ({ user, body, headers }) => {
        await NotificationService.registerToken(user.id, body.token, headers['user-agent'])
        return { message: 'FCM token registered' }
    }, {
        auth: true,
        body: 'notification.registerTokenBody',
        response: {
            200: 'notification.messageResponse',
            401: 'notification.errorResponse'
        },
        detail: { summary: 'Register or refresh device FCM token' }
    })

    .patch('/:id/read', async ({ user, params }) => {
        return NotificationService.markAsRead(user.id, params.id)
    }, {
        auth: true,
        params: 'notification.idParam',
        response: {
            200: 'notification.listResponse',
            401: 'notification.errorResponse'
        },
        detail: { summary: 'Mark a notification as read' }
    })

    .patch('/read-all', async ({ user }) => {
        return NotificationService.markAllAsRead(user.id)
    }, {
        auth: true,
        response: {
            200: 'notification.listResponse',
            401: 'notification.errorResponse'
        },
        detail: { summary: 'Mark all notifications as read' }
    })

    .post('/test', async ({ user, body }) => {
        const title = body?.title?.trim() || 'Welcome to Traveo!'
        const messageBody =
            body?.body?.trim() ||
            'Your push and in-app notifications are working.'

        const result = await NotificationService.sendToUser(user.id, title, messageBody, 'promo')
        return {
            message:
                result.pushed > 0
                    ? `Sent push notification to ${result.pushed} device(s)`
                    : `Saved in-app notification (${result.skipped ?? 'no devices'})`
        }
    }, {
        auth: true,
        body: 'notification.testBody',
        response: {
            200: 'notification.messageResponse',
            401: 'notification.errorResponse'
        },
        detail: { summary: 'Send a test push + in-app notification to current user' }
    })
