import { Elysia } from 'elysia'
import { AuthService } from './service'
import { AuthModel } from './model'

export const auth = new Elysia({ prefix: '/auth', detail: { tags: ['Auth'] } })
    .use(AuthModel)

    // // Simplify the validate error
    // .onError(({ code, error, set }) => {
    //     if (code === 'VALIDATION') {
    //         set.status = 400

    //         // const isDev = process.env.NODE_ENV !== 'production'

    //         return {
    //             error: 'Validation Failed',
    //             details: error.all.map(e => `${e.path.replace('/', '')}: ${e.message}`),
    //             // ...(isDev && { raw: error.all }) // Expose raw TypeBox error object during development
    //         }
    //     }
    // })

    .get('/google', async ({ redirect }) => {
        const url = await AuthService.handleOAuth('google')
        return redirect(url)
    }, {
        detail: { summary: 'Sign in with Google' }
    })

    .get('/apple', async ({ redirect }) => {
        const url = await AuthService.handleOAuth('apple')
        return redirect(url)
    }, {
        detail: { summary: 'Sign in with Apple' }
    })

    .post('/otp/request', async ({ body }) => {
        await AuthService.requestOtp(body as any)
        return { message: 'OTP sent successfully' }
    }, {
        body: 'auth.otpRequestBody',
        response: {
            200: 'auth.messageResponse'
        },
        detail: { summary: 'Request an OTP to email or phone number' }
    })

    .post('/otp/verify', async ({ body, cookie: { session }, set }) => {
        const response = await AuthService.verifyOtp(body as any)

        if (!response) {
            set.status = 400
            return { error: 'Invalid OTP code' }
        }

        if (session) {
            session.value = response.token
        }

        return response
    }, {
        body: 'auth.otpVerifyBody',
        response: {
            200: 'auth.authResponse',
            400: 'auth.errorResponse'
        },
        detail: { summary: 'Verify OTP code and sign in' }
    })
