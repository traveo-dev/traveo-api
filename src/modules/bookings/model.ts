import { Elysia, t } from 'elysia'

export const BookingItemSchema = t.Object({
    id: t.String(),
    propertyId: t.String(),
    propertyName: t.String(),
    propertyImageUrl: t.String(),
    city: t.String(),
    country: t.String(),
    checkInDate: t.String(),
    checkOutDate: t.String(),
    guests: t.Number(),
    totalPrice: t.Number(),
    status: t.String(),
    createdAt: t.String()
})

export const BookingsModel = new Elysia({ name: 'Model.Bookings' }).model({
    'bookings.idParam': t.Object({
        id: t.String()
    }),
    'bookings.createBody': t.Object({
        propertyId: t.String({ minLength: 1 }),
        checkInDate: t.String({ minLength: 1 }),
        checkOutDate: t.String({ minLength: 1 }),
        guests: t.Number({ minimum: 1 })
    }),
    'bookings.listResponse': t.Object({
        bookings: t.Array(BookingItemSchema)
    }),
    'bookings.createResponse': t.Object({
        booking: BookingItemSchema,
        message: t.String()
    }),
    'bookings.detailResponse': BookingItemSchema,
    'bookings.errorResponse': t.Object({
        error: t.String()
    })
})
