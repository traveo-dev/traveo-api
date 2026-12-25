import { Elysia, t } from 'elysia'

export const TripDestinationSchema = t.Object({
    id: t.String(),
    city: t.String(),
    country: t.String(),
    order: t.Number(),
    nights: t.Number()
})

export const LiveTransitSchema = t.Object({
    mode: t.String(),
    route: t.String(),
    subtitle: t.String(),
    arrivalTime: t.String(),
    progress: t.Number(),
    leftLabel: t.String(),
    leftValue: t.String(),
    rightLabel: t.String(),
    rightValue: t.String()
})

export const TripSummarySchema = t.Object({
    id: t.String(),
    name: t.String(),
    startDate: t.String(),
    endDate: t.String(),
    coverImageUrl: t.String(),
    status: t.String(),
    primaryLocation: t.String(),
    memberCount: t.Number(),
    totalBudget: t.Nullable(t.Number()),
    destinations: t.Array(TripDestinationSchema),
    liveTransit: t.Nullable(LiveTransitSchema)
})

export const TripsModel = new Elysia({ name: 'Model.Trips' }).model({
    'trips.listQuery': t.Object({
        status: t.Optional(t.String())
    }),
    'trips.idParam': t.Object({
        id: t.String()
    }),
    'trips.createBody': t.Object({
        name: t.String({ minLength: 1 }),
        startDate: t.String({ minLength: 1 }),
        endDate: t.String({ minLength: 1 }),
        status: t.Optional(t.String()),
        totalBudget: t.Optional(t.Number()),
        coverImageUrl: t.Optional(t.String()),
        destinations: t.Array(
            t.Object({
                city: t.String({ minLength: 1 }),
                country: t.Optional(t.String()),
                nights: t.Number({ minimum: 1 })
            })
        ),
        invites: t.Optional(t.Array(t.String()))
    }),
    'trips.listResponse': t.Object({
        trips: t.Array(TripSummarySchema)
    }),
    'trips.detailResponse': TripSummarySchema,
    'trips.createResponse': t.Object({
        trip: TripSummarySchema,
        message: t.String()
    }),
    'trips.errorResponse': t.Object({
        error: t.String()
    })
})
