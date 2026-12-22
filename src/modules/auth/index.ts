import { Elysia } from 'elysia'
import { AuthService } from './service'
import { AuthModel } from './model'
import { authPlugin } from './plugin'

const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

export const auth = new Elysia({ prefix: '/auth', detail: { tags: ['Auth'] } })
    .use(AuthModel)
    .use(authPlugin)

    .post('/firebase', async ({ body, jwt, cookie: { session }, headers, set }) => {
        try {
            const user = await AuthService.verifyFirebaseToken(body.idToken, {
                deviceInfo: headers['user-agent'],
                ipAddress: headers['x-forwarded-for'] || undefined
            })

            if (!user) {
                set.status = 401
                return { error: 'Invalid Firebase token or missing email' }
            }

            const token = await jwt.sign({
                sub: user.id,
                identifier: user.identifier,
                type: user.type
            })

            session.set({
                value: token,
                httpOnly: true,
                path: '/',
                sameSite: 'lax',
                maxAge: SESSION_MAX_AGE
            })

            return { token, user }
        } catch {
            set.status = 401
            return { error: 'Invalid or expired Firebase token' }
        }
    }, {
        body: 'auth.firebaseAuthBody',
        response: {
            200: 'auth.authResponse',
            401: 'auth.errorResponse'
        },
        detail: { summary: 'Sign in with Firebase (Google or Email/Password)' }
    })

    .get('/google', ({ redirect, set }) => {
        const url = AuthService.getGoogleAuthUrl()
        if (!url) {
            set.status = 501
            return { error: 'Google OAuth is not configured (missing GOOGLE_CLIENT_ID)' }
        }
        return redirect(url)
    }, {
        response: {
            501: 'auth.errorResponse'
        },
        detail: { summary: 'Sign in with Google' }
    })

    .get('/google/callback', async ({ query, jwt, cookie: { session }, headers, request, set }) => {
        try {
            const user = await AuthService.handleGoogleCallback(query.code, {
                deviceInfo: headers['user-agent'],
                ipAddress: headers['x-forwarded-for'] || request.headers.get('x-real-ip') || undefined
            })

            if (!user) {
                set.status = 400
                return { error: 'Failed to authenticate with Google' }
            }

            const token = await jwt.sign({
                sub: user.id,
                identifier: user.identifier,
                type: user.type
            })

            session.set({
                value: token,
                httpOnly: true,
                path: '/',
                sameSite: 'lax',
                maxAge: SESSION_MAX_AGE
            })

            return { token, user }
        } catch {
            set.status = 501
            return { error: 'Google OAuth is not configured' }
        }
    }, {
        query: 'auth.googleCallbackQuery',
        response: {
            200: 'auth.authResponse',
            400: 'auth.errorResponse',
            501: 'auth.errorResponse'
        },
        detail: { summary: 'Google OAuth callback' }
    })

    .get('/apple', ({ set }) => {
        set.status = 501
        return { error: 'Apple Sign-In is currently on hold' }
    }, {
        response: {
            501: 'auth.errorResponse'
        },
        detail: { summary: 'Sign in with Apple (on hold)' }
    })

    .post('/otp/request', async ({ body, set }) => {
        const result = await AuthService.requestOtp(body)
        if (!result.supported) {
            set.status = 501
            return { error: result.error }
        }
        return { message: 'OTP sent successfully' }
    }, {
        body: 'auth.otpRequestBody',
        response: {
            200: 'auth.messageResponse',
            501: 'auth.errorResponse'
        },
        detail: { summary: 'Request an OTP to email' }
    })

    .post('/otp/verify', async ({ body, jwt, cookie: { session }, headers, set }) => {
        const user = await AuthService.verifyOtp(body, {
            deviceInfo: headers['user-agent'],
            ipAddress: headers['x-forwarded-for'] || undefined
        })

        if (!user) {
            set.status = 400
            return { error: 'Invalid or expired OTP code' }
        }

        const token = await jwt.sign({
            sub: user.id,
            identifier: user.identifier,
            type: user.type
        })

        session.set({
            value: token,
            httpOnly: true,
            path: '/',
            sameSite: 'lax',
            maxAge: SESSION_MAX_AGE
        })

        return { token, user }
    }, {
        body: 'auth.otpVerifyBody',
        response: {
            200: 'auth.authResponse',
            400: 'auth.errorResponse'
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
