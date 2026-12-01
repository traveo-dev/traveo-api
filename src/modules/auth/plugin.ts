import { Elysia } from 'elysia'
import { jwt } from '@elysiajs/jwt'

export interface AuthUser {
    id: string
    identifier: string
    type: string
}

export const authPlugin = new Elysia({ name: 'Plugin.Auth' })
    .use(
        jwt({
            name: 'jwt',
            secret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
            exp: '7d'
        })
    )
    .macro({
        auth: {
            async resolve({ jwt, headers, cookie, status }) {
                const authHeader = headers.authorization
                const bearerToken = authHeader?.startsWith('Bearer ')
                    ? authHeader.slice(7).trim()
                    : undefined
                const cookieToken = typeof cookie.session?.value === 'string'
                    ? cookie.session.value
                    : undefined

                const token = bearerToken || cookieToken
                if (!token) {
                    return status(401, { error: 'Unauthorized' })
                }

                const payload = await jwt.verify(token)
                if (!payload || typeof payload.sub !== 'string') {
                    return status(401, { error: 'Invalid or expired token' })
                }

                return {
                    user: {
                        id: payload.sub,
                        identifier: String(payload.identifier ?? ''),
                        type: String(payload.type ?? 'email')
                    } satisfies AuthUser
                }
            }
        }
    })
