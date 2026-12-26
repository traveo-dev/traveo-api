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

    .get('/login-activity', async ({ user }) => {
        const activities = await ProfileService.getLoginActivity(user.id)
        return { activities }
    }, {
        auth: true,
        response: {
            200: 'profile.loginActivityResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Get recent login activity' }
    })

    .get('/trusted-devices', async ({ user, headers }) => {
        const devices = await ProfileService.getTrustedDevices(user.id, headers['user-agent'])
        return { devices }
    }, {
        auth: true,
        response: {
            200: 'profile.trustedDevicesResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'List trusted devices' }
    })

    .delete('/trusted-devices/:id', async ({ user, params, headers }) => {
        const devices = await ProfileService.revokeTrustedDevice(
            user.id,
            params.id,
            headers['user-agent']
        )
        return { devices }
    }, {
        auth: true,
        params: 'profile.deviceParam',
        response: {
            200: 'profile.trustedDevicesResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Revoke a trusted device' }
    })

    .delete('/', async ({ user, cookie: { session }, set }) => {
        const deleted = await ProfileService.deleteAccount(user.id)
        if (!deleted) {
            set.status = 404
            return { error: 'User not found' }
        }
        session.remove()
        return { message: 'Account deleted successfully' }
    }, {
        auth: true,
        response: {
            200: 'profile.messageResponse',
            401: 'profile.errorResponse',
            404: 'profile.errorResponse'
        },
        detail: { summary: 'Soft-delete account and anonymize personal data' }
    })
    .get('/subscription', async ({ user }) => {
        return ProfileService.getSubscription(user.id)
    }, {
        auth: true,
        response: {
            200: 'profile.subscriptionResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Get current subscription, billing stats, and receipts' }
    })

    .post('/subscription/subscribe', async ({ user, body }) => {
        return ProfileService.subscribe(user.id, body.plan)
    }, {
        auth: true,
        body: 'profile.subscribeBody',
        response: {
            200: 'profile.subscriptionResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Start 7-day free trial or switch Pro plan' }
    })

    .post('/subscription/cancel', async ({ user, set }) => {
        try {
            return await ProfileService.cancelSubscription(user.id)
        } catch (error) {
            set.status = 400
            return {
                error: error instanceof Error ? error.message : 'Unable to cancel subscription'
            }
        }
    }, {
        auth: true,
        response: {
            200: 'profile.subscriptionResponse',
            400: 'profile.errorResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Cancel active Pro subscription at period end' }
    })

    .post('/subscription/promo', async ({ user, body, set }) => {
        try {
            return await ProfileService.redeemPromo(user.id, body.code)
        } catch (error) {
            set.status = 400
            return {
                error: error instanceof Error ? error.message : 'Invalid promo code'
            }
        }
    }, {
        auth: true,
        body: 'profile.promoBody',
        response: {
            200: 'profile.promoResponse',
            400: 'profile.errorResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Redeem a subscription or booking promo code' }
    })

    .get('/passengers-docs', async ({ user }) => {
        return ProfileService.getPassengersAndDocs(user.id)
    }, {
        auth: true,
        response: {
            200: 'profile.passengersDocsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Get saved passengers and travel documents' }
    })

    .post('/passengers', async ({ user, body }) => {
        return ProfileService.addPassenger(user.id, body)
    }, {
        auth: true,
        body: 'profile.createPassengerBody',
        response: {
            200: 'profile.passengersDocsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Add a saved passenger' }
    })

    .delete('/passengers/:id', async ({ user, params }) => {
        return ProfileService.deletePassenger(user.id, params.id)
    }, {
        auth: true,
        params: 'profile.deviceParam',
        response: {
            200: 'profile.passengersDocsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Delete a saved passenger' }
    })

    .post('/documents', async ({ user, body }) => {
        return ProfileService.addDocument(user.id, body)
    }, {
        auth: true,
        body: 'profile.createDocumentBody',
        response: {
            200: 'profile.passengersDocsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Add a travel document' }
    })

    .delete('/documents/:id', async ({ user, params }) => {
        return ProfileService.deleteDocument(user.id, params.id)
    }, {
        auth: true,
        params: 'profile.deviceParam',
        response: {
            200: 'profile.passengersDocsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Delete a travel document' }
    })

    .get('/travel-preferences', async ({ user }) => {
        return ProfileService.getTravelPreferences(user.id)
    }, {
        auth: true,
        response: {
            200: 'profile.travelPreferencesResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Get user travel preferences' }
    })

    .patch('/travel-preferences', async ({ user, body }) => {
        return ProfileService.updateTravelPreferences(user.id, body)
    }, {
        auth: true,
        body: 'profile.updateTravelPreferencesBody',
        response: {
            200: 'profile.travelPreferencesResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Update user travel preferences' }
    })

    .post('/travel-preferences/reset', async ({ user }) => {
        return ProfileService.resetTravelPreferences(user.id)
    }, {
        auth: true,
        response: {
            200: 'profile.travelPreferencesResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Reset travel preferences to defaults' }
    })

    .get('/payment-methods', async ({ user }) => {
        return ProfileService.getPaymentMethods(user.id)
    }, {
        auth: true,
        response: {
            200: 'profile.paymentMethodsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Get saved cards, wallets, and billing settings' }
    })

    .post('/payment-methods', async ({ user, body }) => {
        return ProfileService.addPaymentMethod(user.id, body)
    }, {
        auth: true,
        body: 'profile.addPaymentMethodBody',
        response: {
            200: 'profile.paymentMethodsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Add a card or connect a wallet' }
    })

    .patch('/payment-methods/:id/default', async ({ user, params }) => {
        return ProfileService.setDefaultPaymentMethod(user.id, params.id)
    }, {
        auth: true,
        params: 'profile.deviceParam',
        response: {
            200: 'profile.paymentMethodsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Set default payment method' }
    })

    .delete('/payment-methods/:id', async ({ user, params }) => {
        return ProfileService.deletePaymentMethod(user.id, params.id)
    }, {
        auth: true,
        params: 'profile.deviceParam',
        response: {
            200: 'profile.paymentMethodsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Delete a card or disconnect a wallet' }
    })

    .patch('/payment-methods/billing', async ({ user, body }) => {
        return ProfileService.updateBillingSettings(user.id, body)
    }, {
        auth: true,
        body: 'profile.updateBillingBody',
        response: {
            200: 'profile.paymentMethodsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Update billing address and checkout card-save preference' }
    })

    .get('/locale', async ({ user }) => {
        return ProfileService.getLocalePreferences(user.id)
    }, {
        auth: true,
        response: {
            200: 'profile.localeResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Get language, currency, and format preferences' }
    })

    .patch('/locale', async ({ user, body }) => {
        return ProfileService.updateLocalePreferences(user.id, body)
    }, {
        auth: true,
        body: 'profile.updateLocaleBody',
        response: {
            200: 'profile.localeResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Update language, currency, or format preferences' }
    })

    .get('/support', () => {
        return ProfileService.getSupportInfo()
    }, {
        response: {
            200: 'profile.supportInfoResponse'
        },
        detail: { summary: 'Get support contact info and FAQs' }
    })

    .post('/support/tickets', async ({ user, body }) => {
        return ProfileService.createSupportTicket(user.id, body)
    }, {
        auth: true,
        body: 'profile.createSupportTicketBody',
        response: {
            200: 'profile.supportTicketResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Submit a support ticket or trip issue report' }
    })

    .get('/privacy', async ({ user }) => {
        return ProfileService.getPrivacySettings(user.id)
    }, {
        auth: true,
        response: {
            200: 'profile.privacySettingsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Get privacy policy version and consent toggles' }
    })

    .patch('/privacy', async ({ user, body }) => {
        return ProfileService.updatePrivacySettings(user.id, body)
    }, {
        auth: true,
        body: 'profile.updatePrivacyBody',
        response: {
            200: 'profile.privacySettingsResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Update analytics and personalised offers consent' }
    })

    .get('/export', async ({ user }) => {
        return ProfileService.exportUserData(user.id)
    }, {
        auth: true,
        response: {
            200: 'profile.exportDataResponse',
            401: 'profile.errorResponse'
        },
        detail: { summary: 'Export user account data summary' }
    })
