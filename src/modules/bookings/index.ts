import { Elysia } from 'elysia'
import { authPlugin } from '../auth/plugin'
import { BookingsModel } from './model'
import { BookingsService } from './service'

export const bookings = new Elysia({ prefix: '/bookings', detail: { tags: ['Bookings'] } })
    .use(BookingsModel)
    .use(authPlugin)

    .get('/', async ({ user }) => {
        return BookingsService.list(user.id)
    }, {
        auth: true,
        response: {
            200: 'bookings.listResponse',
            401: 'bookings.errorResponse'
        },
        detail: { summary: 'Get user bookings' }
    })

    .post('/', async ({ user, body, status }) => {
        const result = await BookingsService.create(user.id, body)
        if (!result.ok) {
            if (result.status === 404) {
                return status(404, { error: result.error })
            }
            return status(400, { error: result.error })
        }
        return {
            booking: result.booking,
            message: 'Booking confirmed!'
        }
    }, {
        auth: true,
        body: 'bookings.createBody',
        response: {
            200: 'bookings.createResponse',
            400: 'bookings.errorResponse',
            401: 'bookings.errorResponse',
            404: 'bookings.errorResponse'
        },
        detail: { summary: 'Create a new booking' }
    })

    .get('/:id', async ({ user, params, status }) => {
        const booking = await BookingsService.getById(user.id, params.id)
        if (!booking) {
            return status(404, { error: 'Booking not found' })
        }
        return booking
    }, {
        auth: true,
        params: 'bookings.idParam',
        response: {
            200: 'bookings.detailResponse',
            401: 'bookings.errorResponse',
            404: 'bookings.errorResponse'
        },
        detail: { summary: 'Get booking by ID' }
    })
