import { Elysia } from 'elysia'

export const trips = new Elysia({ prefix: '/trips', detail: { tags: ['Trips'] } })
    .get('/', () => 'List of trips', {
        detail: { summary: 'Get all user trips' }
    })
    .post('/', () => 'Create a trip', {
        detail: { summary: 'Create a new trip' }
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
