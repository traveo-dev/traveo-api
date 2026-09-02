import { Elysia, t, type UnwrapSchema } from 'elysia'

export const authModels = {
    otpRequestBody: t.Object({
        identifier: t.String({ description: 'Email address or phone number' }),
        type: t.Union([t.Literal('email'), t.Literal('phone')], { description: 'Type of identifier' })
    }),
    otpVerifyBody: t.Object({
        identifier: t.String({ description: 'Email address or phone number' }),
        code: t.String({ description: '6-digit OTP code', minLength: 6, maxLength: 6 })
    }),
    authResponse: t.Object({
        token: t.String({ description: 'Session JWT token' }),
        user: t.Object({
            id: t.String(),
            identifier: t.String(),
            type: t.String()
        })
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
        'auth.otpRequestBody': authModels.otpRequestBody,
        'auth.otpVerifyBody': authModels.otpVerifyBody,
        'auth.authResponse': authModels.authResponse,
        'auth.messageResponse': authModels.messageResponse,
        'auth.errorResponse': authModels.errorResponse
    })
