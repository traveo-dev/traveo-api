import { Elysia } from 'elysia'

export const bookings = new Elysia({ prefix: '/bookings', detail: { tags: ['Bookings'] } })
    .get('/', () => 'List of bookings', {
        detail: { summary: 'Get user bookings' }
    })
    .post('/', () => 'Create booking', {
        detail: { summary: 'Create a new booking' }
    })
    .get('/:id', ({ params: { id } }) => `Booking ${id}`, {
        detail: { summary: 'Get booking by ID' }
    })
