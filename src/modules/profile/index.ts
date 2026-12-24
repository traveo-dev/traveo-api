import { Elysia } from 'elysia'
import { authPlugin } from '../auth/plugin'
import { ProfileModel } from './model'
import { ProfileService } from './service'

export const profile = new Elysia({ prefix: '/profile', detail: { tags: ['Profile'] } })
    .use(ProfileModel)
    .use(authPlugin)

    .get('/', async ({ user, set }) => {
        const current = await ProfileService.getProfile(user.id)
        if (!current) {
            set.status = 404
            return { error: 'User profile not found' }
        }
        return current
    }, {
        auth: true,
        response: {
            200: 'profile.response',
            401: 'profile.errorResponse',
            404: 'profile.errorResponse'
        },
        detail: { summary: 'Get current user profile' }
    })

    .patch('/', async ({ user, body, set }) => {
        try {
            const updated = await ProfileService.updateProfile(user.id, body)
            if (!updated) {
                set.status = 404
                return { error: 'User profile not found' }
            }
            return updated
        } catch (error) {
            set.status = 400
            return {
                error: error instanceof Error ? error.message : 'Invalid profile update payload'
            }
        }
    }, {
        auth: true,
        body: 'profile.updateBody',
        response: {
            200: 'profile.response',
            400: 'profile.errorResponse',
            401: 'profile.errorResponse',
            404: 'profile.errorResponse'
        },
        detail: { summary: 'Update profile information' }
    })

    .post('/avatar', async ({ user, body, set }) => {
        try {
            const updated = await ProfileService.uploadAvatar(user.id, body.file)
            if (!updated) {
                set.status = 404
                return { error: 'User profile not found' }
            }
            return updated
        } catch (error) {
            set.status = 400
            return {
                error: error instanceof Error ? error.message : 'Failed to upload avatar'
            }
        }
    }, {
        auth: true,
        body: 'profile.avatarUploadBody',
        response: {
            200: 'profile.response',
            400: 'profile.errorResponse',
            401: 'profile.errorResponse',
            404: 'profile.errorResponse'
        },
        detail: { summary: 'Upload or replace profile avatar (auto-deletes previous image)' }
    })

    .delete('/avatar', async ({ user, set }) => {
        const updated = await ProfileService.removeAvatar(user.id)
        if (!updated) {
            set.status = 404
            return { error: 'User profile not found' }
        }
        return updated
    }, {
        auth: true,
        response: {
            200: 'profile.response',
            401: 'profile.errorResponse',
            404: 'profile.errorResponse'
        },
        detail: { summary: 'Remove profile avatar from storage and profile' }
    })

    .get('/settings', async ({ user, set }) => {
        const settings = await ProfileService.getSettings(user.id)
        if (!settings) {
            set.status = 404
            return { error: 'User settings not found' }
        }
        return settings
    }, {
        auth: true,
        response: {
            200: 'profile.settingsResponse',
            401: 'profile.errorResponse',
            404: 'profile.errorResponse'
        },
        detail: { summary: 'Get security & notification settings' }
    })

    .patch('/settings', async ({ user, body, set }) => {
        const settings = await ProfileService.updateSettings(user.id, body)
        if (!settings) {
            set.status = 404
            return { error: 'User settings not found' }
        }
        return settings
    }, {
        auth: true,
        body: 'profile.updateSettingsBody',
        response: {
            200: 'profile.settingsResponse',
            401: 'profile.errorResponse',
            404: 'profile.errorResponse'
        },
        detail: { summary: 'Update security & notification settings' }
    })

    .get('/providers', async ({ user }) => {
        const providers = await ProfileService.getProviders(user.id)
        return { providers }
    }, {
        auth: true,
        response: {
            200: 'profile.providersResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'List linked sign-in methods for current user' }
    })

    .post('/providers/google', async ({ user, body, set }) => {
        try {
            const providers = await ProfileService.linkGoogleProvider(user.id, body.idToken)
            return { providers }
        } catch (error) {
            set.status = 400
            return {
                error: error instanceof Error ? error.message : 'Failed to link Google account'
            }
        }
    }, {
        auth: true,
        body: 'profile.linkGoogleBody',
        response: {
            200: 'profile.providersResponse',
            400: 'profile.errorResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Link Google Sign-In to current account' }
    })

    .post('/providers/email', async ({ user, set }) => {
        try {
            const providers = await ProfileService.linkEmailProvider(user.id)
            return { providers }
        } catch (error) {
            set.status = 400
            return {
                error: error instanceof Error ? error.message : 'Failed to link Email OTP'
            }
        }
    }, {
        auth: true,
        response: {
            200: 'profile.providersResponse',
            400: 'profile.errorResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Link Email OTP to current account' }
    })

    .delete('/providers/:provider', async ({ user, params, set }) => {
        try {
            const providers = await ProfileService.unlinkProvider(user.id, params.provider)
            return { providers }
        } catch (error) {
            set.status = 400
            return {
                error: error instanceof Error ? error.message : 'Failed to unlink sign-in method'
            }
        }
    }, {
        auth: true,
        params: 'profile.providerParam',
        response: {
            200: 'profile.providersResponse',
            400: 'profile.errorResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Unlink a sign-in method (blocked if last remaining)' }
    })
    .get('/subscription', () => 'Subscription info', {
        detail: { summary: 'Get current subscription details' }
    })
