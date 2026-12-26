import { Elysia, t, type UnwrapSchema } from 'elysia'

export const profileModels = {
    profileResponse: t.Object({
        id: t.String(),
        identifier: t.String(),
        identifierType: t.String(),
        fullName: t.Nullable(t.String()),
        avatarUrl: t.Nullable(t.String()),
        dateOfBirth: t.Nullable(t.String()),
        gender: t.Nullable(t.String()),
        countryOfResidence: t.Nullable(t.String()),
        homeAirport: t.Nullable(t.String()),
        createdAt: t.Date(),
        updatedAt: t.Date()
    }),
    updateProfileBody: t.Object({
        fullName: t.Optional(t.Nullable(t.String({ maxLength: 120 }))),
        dateOfBirth: t.Optional(t.Nullable(t.String({ description: 'YYYY-MM-DD' }))),
        gender: t.Optional(t.Nullable(t.String({ maxLength: 40 }))),
        countryOfResidence: t.Optional(t.Nullable(t.String({ maxLength: 80 }))),
        homeAirport: t.Optional(t.Nullable(t.String({ maxLength: 100 })))
    }),
    avatarUploadBody: t.Object({
        file: t.File({
            type: 'image',
            maxSize: '5m',
            description: 'Profile image file (max 5MB)'
        })
    }),
    errorResponse: t.Object({
        error: t.String()
    }),
    settingsResponse: t.Object({
        faceIdEnabled: t.Boolean(),
        twoFactorEnabled: t.Boolean(),
        pushNotifications: t.Boolean(),
        emailOffers: t.Boolean()
    }),
    updateSettingsBody: t.Object({
        faceIdEnabled: t.Optional(t.Boolean()),
        twoFactorEnabled: t.Optional(t.Boolean()),
        pushNotifications: t.Optional(t.Boolean()),
        emailOffers: t.Optional(t.Boolean())
    }),
    providersResponse: t.Object({
        providers: t.Array(
            t.Object({
                provider: t.String(),
                identifier: t.String(),
                createdAt: t.Date()
            })
        )
    }),
    linkGoogleBody: t.Object({
        idToken: t.String({ description: 'Firebase ID token from Google Sign-In' })
    }),
    providerParam: t.Object({
        provider: t.Union([t.Literal('google'), t.Literal('email')])
    }),
    loginActivityResponse: t.Object({
        activities: t.Array(
            t.Object({
                id: t.String(),
                deviceInfo: t.String(),
                ipAddress: t.Nullable(t.String()),
                loginAt: t.Date()
            })
        )
    }),
    trustedDevicesResponse: t.Object({
        devices: t.Array(
            t.Object({
                id: t.String(),
                deviceInfo: t.String(),
                ipAddress: t.Nullable(t.String()),
                lastActiveAt: t.Date(),
                isCurrent: t.Boolean()
            })
        )
    }),
    deviceParam: t.Object({
        id: t.String()
    }),
    messageResponse: t.Object({
        message: t.String()
    }),
    subscriptionResponse: t.Object({
        plan: t.String(),
        status: t.String(),
        currentPeriodEnd: t.Nullable(t.String()),
        tripsBooked: t.Number(),
        estimatedSavings: t.Number(),
        defaultPaymentMethod: t.Nullable(
            t.Object({
                id: t.String(),
                provider: t.String(),
                lastFour: t.Nullable(t.String())
            })
        ),
        receipts: t.Array(
            t.Object({
                id: t.String(),
                amount: t.Number(),
                currency: t.String(),
                description: t.String(),
                createdAt: t.String()
            })
        )
    }),
    subscribeBody: t.Object({
        plan: t.Union([t.Literal('pro_monthly'), t.Literal('pro_yearly')])
    }),
    promoBody: t.Object({
        code: t.String({ minLength: 1, maxLength: 40 })
    }),
    promoResponse: t.Object({
        message: t.String(),
        subscription: t.Object({
            plan: t.String(),
            status: t.String(),
            currentPeriodEnd: t.Nullable(t.String()),
            tripsBooked: t.Number(),
            estimatedSavings: t.Number(),
            defaultPaymentMethod: t.Nullable(
                t.Object({
                    id: t.String(),
                    provider: t.String(),
                    lastFour: t.Nullable(t.String())
                })
            ),
            receipts: t.Array(
                t.Object({
                    id: t.String(),
                    amount: t.Number(),
                    currency: t.String(),
                    description: t.String(),
                    createdAt: t.String()
                })
            )
        })
    })
}

export type UpdateProfileBody = UnwrapSchema<typeof profileModels.updateProfileBody>
export type UpdateSettingsBody = UnwrapSchema<typeof profileModels.updateSettingsBody>

export const ProfileModel = new Elysia({ name: 'Model.Profile' })
    .model({
        'profile.response': profileModels.profileResponse,
        'profile.updateBody': profileModels.updateProfileBody,
        'profile.avatarUploadBody': profileModels.avatarUploadBody,
        'profile.settingsResponse': profileModels.settingsResponse,
        'profile.updateSettingsBody': profileModels.updateSettingsBody,
        'profile.providersResponse': profileModels.providersResponse,
        'profile.linkGoogleBody': profileModels.linkGoogleBody,
        'profile.providerParam': profileModels.providerParam,
        'profile.loginActivityResponse': profileModels.loginActivityResponse,
        'profile.trustedDevicesResponse': profileModels.trustedDevicesResponse,
        'profile.deviceParam': profileModels.deviceParam,
        'profile.messageResponse': profileModels.messageResponse,
        'profile.subscriptionResponse': profileModels.subscriptionResponse,
        'profile.subscribeBody': profileModels.subscribeBody,
        'profile.promoBody': profileModels.promoBody,
        'profile.promoResponse': profileModels.promoResponse,
        'profile.errorResponse': profileModels.errorResponse
    })
