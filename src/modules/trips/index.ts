import { Elysia } from 'elysia'
import { authPlugin } from '../auth/plugin'
import { TripsModel } from './model'
import { TripsService } from './service'

export const trips = new Elysia({ prefix: '/trips', detail: { tags: ['Trips'] } })
    .use(TripsModel)
    .use(authPlugin)

    .get('/', async ({ user, query }) => {
        return TripsService.list(user.id, query.status)
    }, {
        auth: true,
        query: 'trips.listQuery',
        response: {
            200: 'trips.listResponse',
            401: 'trips.errorResponse'
        },
        detail: { summary: 'Get all user trips' }
    })

    .post('/', async ({ user, body }) => {
        const trip = await TripsService.create(user.id, body)
        return {
            trip,
            message: 'Trip created!'
        }
    }, {
        auth: true,
        body: 'trips.createBody',
        response: {
            200: 'trips.createResponse',
            401: 'trips.errorResponse'
        },
        detail: { summary: 'Create a new trip' }
    })

    .get('/:id', async ({ user, params, status }) => {
        const trip = await TripsService.getById(user.id, params.id)
        if (!trip) {
            return status(404, { error: 'Trip not found' })
        }
        return trip
    }, {
        auth: true,
        params: 'trips.idParam',
        response: {
            200: 'trips.detailResponse',
            401: 'trips.errorResponse',
            404: 'trips.errorResponse'
        },
        detail: { summary: 'Get trip by ID' }
    })
    .get('/:id/members', ({ params: { id } }) => `Members for trip ${id}`, {
        detail: { summary: 'Get members of a trip' }
    })
    .post('/:id/invites', () => 'Create an invite', {
        detail: { summary: 'Invite a friend to the trip' }
    })
    .get('/:id/events', ({ params: { id } }) => `Events for trip ${id}`, {
        detail: { summary: 'Get timeline itinerary for a trip' }
    })
    .get('/:id/expenses', ({ params: { id } }) => `Expenses for trip ${id}`, {
        detail: { summary: 'Get budget and expenses for a trip' }
    })
    .post('/:id/expenses', () => 'Add an expense', {
        detail: { summary: 'Add an expense to the trip' }
    })
