import { Elysia } from 'elysia'
import { AuthService } from './service'
import { AuthModel } from './model'
import { authPlugin, type AuthUser } from './plugin'

const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

async function issueSession(
    user: AuthUser,
    jwt: { sign: (payload: Record<string, string>) => Promise<string> },
    sessionCookie: { set: (options: Record<string, unknown>) => void }
) {
    const token = await jwt.sign({
        sub: user.id,
        identifier: user.identifier,
        type: user.type
    })

    // Also set cookie so Swagger UI can test authenticated routes seamlessly.
    sessionCookie.set({
        value: token,
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        maxAge: SESSION_MAX_AGE
    })

    return { token, user }
}

export const auth = new Elysia({ prefix: '/auth', detail: { tags: ['Auth'] } })
    .use(AuthModel)
    .use(authPlugin)

    .post('/google', async ({ body, jwt, cookie: { session }, headers, set }) => {
        try {
            const result = await AuthService.verifyFirebaseToken(body.idToken, {
                deviceInfo: headers['user-agent'],
                ipAddress: headers['x-forwarded-for'] || undefined
            })

            if (!result) {
                set.status = 401
                return { error: 'Invalid Firebase token or missing email' }
            }

            if (!result.ok) {
                set.status = result.status
                return { error: result.error }
            }

            return issueSession(result.user, jwt, session)
        } catch {
            set.status = 401
            return { error: 'Invalid or expired Firebase token' }
        }
    }, {
        body: 'auth.firebaseAuthBody',
        response: {
            200: 'auth.authResponse',
            401: 'auth.errorResponse',
            403: 'auth.errorResponse'
        },
        detail: { summary: 'Sign in with Google' }
    })

    .post('/otp/request', async ({ body }) => {
        await AuthService.requestOtp(body)
        return { message: 'OTP sent successfully' }
    }, {
        body: 'auth.otpRequestBody',
        response: {
            200: 'auth.messageResponse'
        },
        detail: { summary: 'Request an OTP to email' }
    })

    .post('/otp/verify', async ({ body, jwt, cookie: { session }, headers, set }) => {
        const result = await AuthService.verifyOtp(body, {
            deviceInfo: headers['user-agent'],
            ipAddress: headers['x-forwarded-for'] || undefined
        })

        if (!result) {
            set.status = 400
            return { error: 'Invalid or expired OTP code' }
        }

        if (!result.ok) {
            set.status = result.status
            return { error: result.error }
        }

        return issueSession(result.user, jwt, session)
    }, {
        body: 'auth.otpVerifyBody',
        response: {
            200: 'auth.authResponse',
            400: 'auth.errorResponse',
            403: 'auth.errorResponse'
        },
        detail: { summary: 'Verify OTP code and sign in' }
    })

    .get('/me', async ({ user, set }) => {
        const profile = await AuthService.getUserById(user.id)
        if (!profile) {
            set.status = 404
            return { error: 'User not found' }
        }
        return profile
    }, {
        auth: true,
        response: {
            200: 'auth.meResponse',
            401: 'auth.errorResponse',
            404: 'auth.errorResponse'
        },
        detail: { summary: 'Get current authenticated user' }
    })

    .post('/logout', ({ cookie: { session } }) => {
        session.remove()
        return { message: 'Logged out successfully' }
    }, {
        response: {
            200: 'auth.messageResponse'
        },
        detail: { summary: 'Sign out and clear session cookie' }
    })
