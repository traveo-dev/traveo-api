import { Elysia, t, type UnwrapSchema } from 'elysia'

export const authModels = {
    firebaseAuthBody: t.Object({
        idToken: t.String({ description: 'Firebase ID token from client SDK' })
    }),
    otpRequestBody: t.Object({
        identifier: t.String({ description: 'Email address (phone SMS is currently on hold)' }),
        type: t.Union([t.Literal('email'), t.Literal('phone')], { description: 'Type of identifier' })
    }),
    otpVerifyBody: t.Object({
        identifier: t.String({ description: 'Email address' }),
        code: t.String({ description: '6-digit OTP code', minLength: 6, maxLength: 6 })
    }),
    googleCallbackQuery: t.Object({
        code: t.String({ description: 'Authorization code from Google OAuth' })
    }),
    authUser: t.Object({
        id: t.String(),
        identifier: t.String(),
        type: t.String()
    }),
    authResponse: t.Object({
        token: t.String({ description: 'Session JWT token' }),
        user: t.Object({
            id: t.String(),
            identifier: t.String(),
            type: t.String()
        })
    }),
    meResponse: t.Object({
        id: t.String(),
        identifier: t.String(),
        identifierType: t.String(),
        fullName: t.Nullable(t.String()),
        createdAt: t.Date()
    }),
    messageResponse: t.Object({
        message: t.String()
    }),
    errorResponse: t.Object({
        error: t.String()
    })
}

export type OtpRequestBody = UnwrapSchema<typeof authModels.otpRequestBody>
export type OtpVerifyBody = UnwrapSchema<typeof authModels.otpVerifyBody>

export const AuthModel = new Elysia({ name: 'Model.Auth' })
    .model({
        'auth.firebaseAuthBody': authModels.firebaseAuthBody,
        'auth.otpRequestBody': authModels.otpRequestBody,
        'auth.otpVerifyBody': authModels.otpVerifyBody,
        'auth.googleCallbackQuery': authModels.googleCallbackQuery,
        'auth.authResponse': authModels.authResponse,
        'auth.meResponse': authModels.meResponse,
        'auth.messageResponse': authModels.messageResponse,
        'auth.errorResponse': authModels.errorResponse
    })
