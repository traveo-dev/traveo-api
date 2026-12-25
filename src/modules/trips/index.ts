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
    .get('/:id/members', async ({ user, params, status }) => {
        const data = await TripsService.getMembers(user.id, params.id)
        if (!data) {
            return status(404, { error: 'Trip not found' })
        }
        return data
    }, {
        auth: true,
        params: 'trips.idParam',
        response: {
            200: 'trips.membersResponse',
            401: 'trips.errorResponse',
            404: 'trips.errorResponse'
        },
        detail: { summary: 'Get members and pending invites of a trip' }
    })
    .post('/:id/invites', async ({ user, params, body, status }) => {
        const data = await TripsService.addInvites(user.id, params.id, body.invites)
        if (!data) {
            return status(404, { error: 'Trip not found' })
        }
        return data
    }, {
        auth: true,
        params: 'trips.idParam',
        body: 'trips.inviteBody',
        response: {
            200: 'trips.membersResponse',
            401: 'trips.errorResponse',
            404: 'trips.errorResponse'
        },
        detail: { summary: 'Invite friends to the trip' }
    })
    .patch('/:id/members/:userId', async ({ user, params, body, status }) => {
        const result = await TripsService.updateMemberRole(user.id, params.id, params.userId, body.role)
        if (!result.ok) {
            if (result.status === 403) {
                return status(403, { error: result.error })
            }
            return status(404, { error: result.error })
        }
        return result.data
    }, {
        auth: true,
        params: 'trips.memberParam',
        body: 'trips.updateRoleBody',
        response: {
            200: 'trips.membersResponse',
            401: 'trips.errorResponse',
            403: 'trips.errorResponse',
            404: 'trips.errorResponse'
        },
        detail: { summary: 'Update a trip member role' }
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
