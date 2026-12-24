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
        'profile.errorResponse': profileModels.errorResponse
    })
