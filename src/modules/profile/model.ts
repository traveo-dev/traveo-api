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
    }),
    passengersDocsResponse: t.Object({
        passengers: t.Array(
            t.Object({
                id: t.String(),
                fullName: t.String(),
                passengerType: t.String(),
                isSelf: t.Boolean(),
                passportNumber: t.Nullable(t.String()),
                passportExpiry: t.Nullable(t.String()),
                seatPreference: t.Nullable(t.String())
            })
        ),
        documents: t.Array(
            t.Object({
                id: t.String(),
                passengerId: t.Nullable(t.String()),
                docType: t.String(),
                holderName: t.String(),
                documentNumber: t.String(),
                expiryDate: t.Nullable(t.String())
            })
        )
    }),
    createPassengerBody: t.Object({
        fullName: t.String({ minLength: 1, maxLength: 120 }),
        passengerType: t.Optional(t.String()),
        isSelf: t.Optional(t.Boolean()),
        passportNumber: t.Optional(t.Nullable(t.String())),
        passportExpiry: t.Optional(t.Nullable(t.String())),
        seatPreference: t.Optional(t.Nullable(t.String()))
    }),
    createDocumentBody: t.Object({
        passengerId: t.Optional(t.Nullable(t.String())),
        docType: t.String({ minLength: 1 }),
        holderName: t.String({ minLength: 1, maxLength: 120 }),
        documentNumber: t.String({ minLength: 1, maxLength: 80 }),
        expiryDate: t.Optional(t.Nullable(t.String()))
    }),
    travelPreferencesResponse: t.Object({
        cabinClass: t.String(),
        seatPreference: t.String(),
        mealPreference: t.String(),
        directFlightsOnly: t.Boolean(),
        preferredAirlines: t.String(),
        roomType: t.String(),
        minimumRating: t.String(),
        priceDropAlerts: t.Boolean(),
        gateUpdates: t.Boolean()
    }),
    updateTravelPreferencesBody: t.Object({
        cabinClass: t.Optional(t.String()),
        seatPreference: t.Optional(t.String()),
        mealPreference: t.Optional(t.String()),
        directFlightsOnly: t.Optional(t.Boolean()),
        preferredAirlines: t.Optional(t.String()),
        roomType: t.Optional(t.String()),
        minimumRating: t.Optional(t.String()),
        priceDropAlerts: t.Optional(t.Boolean()),
        gateUpdates: t.Optional(t.Boolean())
    }),
    paymentMethodsResponse: t.Object({
        cards: t.Array(
            t.Object({
                id: t.String(),
                provider: t.String(),
                lastFour: t.Nullable(t.String()),
                expiryDate: t.Nullable(t.String()),
                isDefault: t.Boolean()
            })
        ),
        wallets: t.Array(
            t.Object({
                id: t.Nullable(t.String()),
                provider: t.String(),
                connected: t.Boolean()
            })
        ),
        billingAddress: t.Nullable(t.String()),
        saveCardsForCheckout: t.Boolean()
    }),
    addPaymentMethodBody: t.Object({
        provider: t.String({ minLength: 1 }),
        lastFour: t.Optional(t.Nullable(t.String())),
        expiryDate: t.Optional(t.Nullable(t.String())),
        isDefault: t.Optional(t.Boolean())
    }),
    updateBillingBody: t.Object({
        billingAddress: t.Optional(t.Nullable(t.String())),
        saveCardsForCheckout: t.Optional(t.Boolean())
    }),
    localeResponse: t.Object({
        language: t.String(),
        currency: t.String(),
        dateFormat: t.String(),
        timeFormat: t.String(),
        units: t.String()
    }),
    updateLocaleBody: t.Object({
        language: t.Optional(t.String()),
        currency: t.Optional(t.String()),
        dateFormat: t.Optional(t.String()),
        timeFormat: t.Optional(t.String()),
        units: t.Optional(t.String())
    }),
    supportInfoResponse: t.Object({
        supportEmail: t.String(),
        supportPhone: t.String(),
        faqs: t.Array(
            t.Object({
                question: t.String(),
                answer: t.String()
            })
        )
    }),
    createSupportTicketBody: t.Object({
        subject: t.String({ minLength: 1, maxLength: 140 }),
        message: t.String({ minLength: 1, maxLength: 2000 }),
        channel: t.Optional(t.String())
    }),
    supportTicketResponse: t.Object({
        id: t.String(),
        status: t.String(),
        message: t.String()
    }),
    privacySettingsResponse: t.Object({
        version: t.String(),
        lastUpdated: t.String(),
        analyticsEnabled: t.Boolean(),
        personalisedOffersEnabled: t.Boolean()
    }),
    updatePrivacyBody: t.Object({
        analyticsEnabled: t.Optional(t.Boolean()),
        personalisedOffersEnabled: t.Optional(t.Boolean())
    }),
    exportDataResponse: t.Object({
        exportedAt: t.String(),
        summary: t.String()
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
        'profile.passengersDocsResponse': profileModels.passengersDocsResponse,
        'profile.createPassengerBody': profileModels.createPassengerBody,
        'profile.createDocumentBody': profileModels.createDocumentBody,
        'profile.travelPreferencesResponse': profileModels.travelPreferencesResponse,
        'profile.updateTravelPreferencesBody': profileModels.updateTravelPreferencesBody,
        'profile.paymentMethodsResponse': profileModels.paymentMethodsResponse,
        'profile.addPaymentMethodBody': profileModels.addPaymentMethodBody,
        'profile.updateBillingBody': profileModels.updateBillingBody,
        'profile.localeResponse': profileModels.localeResponse,
        'profile.updateLocaleBody': profileModels.updateLocaleBody,
        'profile.supportInfoResponse': profileModels.supportInfoResponse,
        'profile.createSupportTicketBody': profileModels.createSupportTicketBody,
        'profile.supportTicketResponse': profileModels.supportTicketResponse,
        'profile.privacySettingsResponse': profileModels.privacySettingsResponse,
        'profile.updatePrivacyBody': profileModels.updatePrivacyBody,
        'profile.exportDataResponse': profileModels.exportDataResponse,
        'profile.errorResponse': profileModels.errorResponse
    })
