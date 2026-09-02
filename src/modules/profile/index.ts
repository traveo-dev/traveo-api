import { Elysia } from 'elysia'

export const profile = new Elysia({ prefix: '/profile', detail: { tags: ['Profile'] } })
    .get('/', () => 'User profile', {
        detail: { summary: 'Get current user profile' }
    })
    .patch('/', () => 'Update profile', {
        detail: { summary: 'Update profile information' }
    })
    .get('/settings', () => 'User settings', {
        detail: { summary: 'Get security & notification settings' }
    })
    .get('/subscription', () => 'Subscription info', {
        detail: { summary: 'Get current subscription details' }
    })
