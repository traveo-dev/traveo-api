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

export const TripMemberSchema = t.Object({
    userId: t.String(),
    name: t.String(),
    subtitle: t.String(),
    role: t.String(),
    avatarUrl: t.Nullable(t.String()),
    isCurrentUser: t.Boolean()
})

export const TripInviteSchema = t.Object({
    id: t.String(),
    emailOrPhone: t.String(),
    inviteCode: t.String(),
    status: t.String(),
    createdAt: t.String()
})

export const TripEventSchema = t.Object({
    id: t.String(),
    tripId: t.String(),
    type: t.String(),
    title: t.String(),
    subtitle: t.String(),
    duration: t.String(),
    startTime: t.String(),
    endTime: t.Nullable(t.String()),
    cost: t.Nullable(t.Number()),
    tags: t.Array(t.String())
})

export const TripBudgetCategorySchema = t.Object({
    category: t.String(),
    count: t.Number(),
    totalAmount: t.Number()
})

export const TripExpenseSchema = t.Object({
    id: t.String(),
    tripId: t.String(),
    title: t.String(),
    amount: t.Number(),
    currency: t.String(),
    category: t.String(),
    paidBy: t.String(),
    paidByName: t.String(),
    date: t.String()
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
    'trips.memberParam': t.Object({
        id: t.String(),
        userId: t.String()
    }),
    'trips.membersResponse': t.Object({
        members: t.Array(TripMemberSchema),
        pendingInvites: t.Array(TripInviteSchema)
    }),
    'trips.inviteBody': t.Object({
        invites: t.Array(t.String({ minLength: 1 }))
    }),
    'trips.updateRoleBody': t.Object({
        role: t.Union([t.Literal('owner'), t.Literal('editor'), t.Literal('viewer')])
    }),
    'trips.eventParam': t.Object({
        id: t.String(),
        eventId: t.String()
    }),
    'trips.eventsResponse': t.Object({
        events: t.Array(TripEventSchema)
    }),
    'trips.createEventBody': t.Object({
        type: t.String({ minLength: 1 }),
        title: t.String({ minLength: 1 }),
        subtitle: t.Optional(t.String()),
        duration: t.Optional(t.String()),
        startTime: t.String({ minLength: 1 }),
        endTime: t.Optional(t.String()),
        cost: t.Optional(t.Number()),
        tags: t.Optional(t.Array(t.String()))
    }),
    'trips.createEventResponse': t.Object({
        event: TripEventSchema,
        message: t.String()
    }),
    'trips.messageResponse': t.Object({
        message: t.String()
    }),
    'trips.expensesResponse': t.Object({
        totalBudget: t.Number(),
        totalSpent: t.Number(),
        remaining: t.Number(),
        usedPercent: t.Number(),
        perPerson: t.Number(),
        categories: t.Array(TripBudgetCategorySchema),
        expenses: t.Array(TripExpenseSchema)
    }),
    'trips.createExpenseBody': t.Object({
        title: t.String({ minLength: 1 }),
        amount: t.Number({ minimum: 0.01 }),
        category: t.String({ minLength: 1 }),
        currency: t.Optional(t.String()),
        date: t.Optional(t.String())
    }),
    'trips.createExpenseResponse': t.Object({
        expense: TripExpenseSchema,
        message: t.String()
    }),
    'trips.errorResponse': t.Object({
        error: t.String()
    })
})
