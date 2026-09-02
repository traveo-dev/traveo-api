import type { OtpRequestBody, OtpVerifyBody } from './model'

export abstract class AuthService {
    static async requestOtp(body: OtpRequestBody) {
        console.log(`Sending OTP to ${body.type}: ${body.identifier}`)
        return { success: true }
    }

    static async verifyOtp(body: OtpVerifyBody) {
        console.log(`Verifying OTP ${body.code} for ${body.identifier}`)
        if (body.code === '842019' || body.code === '123456') {
            return {
                token: 'mock-jwt-token',
                user: {
                    id: 'user-123',
                    identifier: body.identifier,
                    type: body.identifier.includes('@') ? 'email' : 'phone'
                }
            }
        }
        return null
    }

    static async handleOAuth(provider: 'google' | 'apple') {
        console.log(`Handling OAuth for ${provider}`)
        return `https://mock-oauth.com/login?provider=${provider}`
    }
}
