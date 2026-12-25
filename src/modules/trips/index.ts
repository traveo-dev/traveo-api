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
    .get('/:id/events', async ({ user, params, status }) => {
        const data = await TripsService.listEvents(user.id, params.id)
        if (!data) {
            return status(404, { error: 'Trip not found' })
        }
        return data
    }, {
        auth: true,
        params: 'trips.idParam',
        response: {
            200: 'trips.eventsResponse',
            401: 'trips.errorResponse',
            404: 'trips.errorResponse'
        },
        detail: { summary: 'Get timeline itinerary for a trip' }
    })
    .post('/:id/events', async ({ user, params, body, status }) => {
        const event = await TripsService.createEvent(user.id, params.id, body)
        if (!event) {
            return status(404, { error: 'Trip not found' })
        }
        return {
            event,
            message: 'Event added!'
        }
    }, {
        auth: true,
        params: 'trips.idParam',
        body: 'trips.createEventBody',
        response: {
            200: 'trips.createEventResponse',
            401: 'trips.errorResponse',
            404: 'trips.errorResponse'
        },
        detail: { summary: 'Add an itinerary event to a trip' }
    })
    .delete('/:id/events/:eventId', async ({ user, params, status }) => {
        const ok = await TripsService.deleteEvent(user.id, params.id, params.eventId)
        if (!ok) {
            return status(404, { error: 'Trip not found' })
        }
        return { message: 'Event deleted' }
    }, {
        auth: true,
        params: 'trips.eventParam',
        response: {
            200: 'trips.messageResponse',
            401: 'trips.errorResponse',
            404: 'trips.errorResponse'
        },
        detail: { summary: 'Delete an itinerary event from a trip' }
    })
    .get('/:id/expenses', async ({ user, params, status }) => {
        const data = await TripsService.listExpenses(user.id, params.id)
        if (!data) {
            return status(404, { error: 'Trip not found' })
        }
        return data
    }, {
        auth: true,
        params: 'trips.idParam',
        response: {
            200: 'trips.expensesResponse',
            401: 'trips.errorResponse',
            404: 'trips.errorResponse'
        },
        detail: { summary: 'Get budget and expenses for a trip' }
    })
    .post('/:id/expenses', async ({ user, params, body, status }) => {
        const expense = await TripsService.createExpense(user.id, params.id, body)
        if (!expense) {
            return status(404, { error: 'Trip not found' })
        }
        return {
            expense,
            message: 'Expense added!'
        }
    }, {
        auth: true,
        params: 'trips.idParam',
        body: 'trips.createExpenseBody',
        response: {
            200: 'trips.createExpenseResponse',
            401: 'trips.errorResponse',
            404: 'trips.errorResponse'
        },
        detail: { summary: 'Add an expense to the trip' }
    })
