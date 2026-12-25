import { createId } from '@paralleldrive/cuid2'
import { and, desc, eq, ilike, inArray, sql } from 'drizzle-orm'
import { db } from '../../db'
import {
    expenses,
    expenseSplits,
    locations,
    tripDestinations,
    tripEvents,
    tripInvites,
    tripMembers,
    trips,
    users
} from '../../db/schema'

const DEFAULT_COVER_IMAGES = [
    'https://images.unsplash.com/photo-1519197924294-4ba991a11128?w=1200&q=80',
    'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&q=80',
    'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80'
]

async function findOrCreateLocation(city: string, country: string): Promise<string> {
    const trimmedCity = city.trim()
    const trimmedCountry = country.trim() || 'Unknown'

    const [existing] = await db
        .select({ id: locations.id })
        .from(locations)
        .where(
            and(
                ilike(locations.city, trimmedCity),
                ilike(locations.country, trimmedCountry)
            )
        )
        .limit(1)

    if (existing) return existing.id

    const [inserted] = await db
        .insert(locations)
        .values({
            city: trimmedCity,
            country: trimmedCountry
        })
        .returning({ id: locations.id })

    return inserted.id
}

async function seedStarterTripsForUser(userId: string): Promise<void> {
    const existingMembership = await db
        .select({ tripId: tripMembers.tripId })
        .from(tripMembers)
        .where(eq(tripMembers.userId, userId))
        .limit(1)

    if (existingMembership.length > 0) return

    const [krakowId, ubudId] = await Promise.all([
        findOrCreateLocation('Kraków', 'Poland'),
        findOrCreateLocation('Ubud', 'Indonesia')
    ])

    const [polandTrip] = await db
        .insert(trips)
        .values({
            name: 'Poland Road Trip',
            startDate: '2026-09-12',
            endDate: '2026-09-19',
            coverImageUrl: DEFAULT_COVER_IMAGES[0],
            totalBudget: 2000,
            status: 'active'
        })
        .returning()

    const [baliTrip] = await db
        .insert(trips)
        .values({
            name: 'Bali Escape',
            startDate: '2026-10-02',
            endDate: '2026-10-14',
            coverImageUrl: DEFAULT_COVER_IMAGES[1],
            totalBudget: 3200,
            status: 'upcoming'
        })
        .returning()

    await Promise.all([
        db.insert(tripMembers).values([
            { tripId: polandTrip.id, userId, role: 'owner' },
            { tripId: baliTrip.id, userId, role: 'owner' }
        ]),
        db.insert(tripDestinations).values([
            { tripId: polandTrip.id, locationId: krakowId, order: 1, nights: 7 },
            { tripId: baliTrip.id, locationId: ubudId, order: 1, nights: 12 }
        ]),
        db.insert(tripEvents).values({
            tripId: polandTrip.id,
            type: 'transport',
            title: 'Poznań → Kraków',
            startTime: new Date('2026-09-12T15:10:00Z'),
            endTime: new Date('2026-09-12T18:40:00Z'),
            paidBy: userId,
            cost: 48,
            details: {
                mode: 'train',
                subtitle: 'On the way now · IC 3812',
                arrivalTime: '18:40',
                progress: 0.6,
                leftLabel: 'Platform',
                leftValue: '4 · Car 7',
                rightLabel: 'Next stop',
                rightValue: 'Katowice'
            }
        })
    ])
}

async function hydrateTrips(tripRows: (typeof trips.$inferSelect)[]) {
    if (tripRows.length === 0) return []

    const tripIds = tripRows.map((t) => t.id)

    const [destRows, memberCounts, eventRows] = await Promise.all([
        db
            .select({
                id: tripDestinations.id,
                tripId: tripDestinations.tripId,
                city: locations.city,
                country: locations.country,
                order: tripDestinations.order,
                nights: tripDestinations.nights
            })
            .from(tripDestinations)
            .innerJoin(locations, eq(tripDestinations.locationId, locations.id))
            .where(inArray(tripDestinations.tripId, tripIds))
            .orderBy(tripDestinations.order),
        db
            .select({
                tripId: tripMembers.tripId,
                count: sql<number>`count(*)::int`
            })
            .from(tripMembers)
            .where(inArray(tripMembers.tripId, tripIds))
            .groupBy(tripMembers.tripId),
        db
            .select({
                tripId: tripEvents.tripId,
                type: tripEvents.type,
                title: tripEvents.title,
                details: tripEvents.details
            })
            .from(tripEvents)
            .where(inArray(tripEvents.tripId, tripIds))
    ])

    const destMap = new Map<string, typeof destRows>()
    for (const d of destRows) {
        const list = destMap.get(d.tripId) ?? []
        list.push(d)
        destMap.set(d.tripId, list)
    }

    const memberMap = new Map(memberCounts.map((m) => [m.tripId, m.count]))

    const transitMap = new Map<string, {
        mode: string
        route: string
        subtitle: string
        arrivalTime: string
        progress: number
        leftLabel: string
        leftValue: string
        rightLabel: string
        rightValue: string
    }>()

    for (const ev of eventRows) {
        if ((ev.type === 'transport' || ev.type === 'flight') && !transitMap.has(ev.tripId)) {
            const d = (ev.details ?? {}) as Record<string, unknown>
            if (typeof d.arrivalTime === 'string') {
                transitMap.set(ev.tripId, {
                    mode: String(d.mode ?? 'train'),
                    route: ev.title,
                    subtitle: String(d.subtitle ?? 'Scheduled transit'),
                    arrivalTime: String(d.arrivalTime),
                    progress: typeof d.progress === 'number' ? d.progress : 0.6,
                    leftLabel: String(d.leftLabel ?? 'Platform'),
                    leftValue: String(d.leftValue ?? '4 · Car 7'),
                    rightLabel: String(d.rightLabel ?? 'Next stop'),
                    rightValue: String(d.rightValue ?? 'Destination')
                })
            }
        }
    }

    return tripRows.map((t) => {
        const destinations = (destMap.get(t.id) ?? []).map((d) => ({
            id: d.id,
            city: d.city,
            country: d.country,
            order: d.order,
            nights: d.nights
        }))
        const firstDest = destinations[0]
        const primaryLocation = firstDest
            ? `${firstDest.city}, ${firstDest.country}`
            : 'Flexible destination'

        return {
            id: t.id,
            name: t.name,
            startDate: t.startDate,
            endDate: t.endDate,
            coverImageUrl: t.coverImageUrl ?? DEFAULT_COVER_IMAGES[0],
            status: t.status,
            primaryLocation,
            memberCount: memberMap.get(t.id) ?? 1,
            totalBudget: t.totalBudget ?? null,
            destinations,
            liveTransit: t.status === 'active' ? (transitMap.get(t.id) ?? null) : null
        }
    })
}

export abstract class TripsService {
    static async list(userId: string, statusFilter?: string) {
        await seedStarterTripsForUser(userId)

        const memberRows = await db
            .select({ tripId: tripMembers.tripId })
            .from(tripMembers)
            .where(eq(tripMembers.userId, userId))

        if (memberRows.length === 0) {
            return { trips: [] }
        }

        const tripIds = memberRows.map((m) => m.tripId)
        const normalizedStatus = statusFilter?.toLowerCase().trim()
        const statusCondition =
            normalizedStatus && normalizedStatus !== 'all'
                ? eq(trips.status, normalizedStatus === 'drafts' ? 'draft' : normalizedStatus)
                : undefined

        const tripRows = await db
            .select()
            .from(trips)
            .where(
                statusCondition
                    ? and(inArray(trips.id, tripIds), statusCondition)
                    : inArray(trips.id, tripIds)
            )
            .orderBy(desc(trips.createdAt))

        const hydrated = await hydrateTrips(tripRows)
        return { trips: hydrated }
    }

    static async getById(userId: string, tripId: string) {
        const [membership] = await db
            .select({ tripId: tripMembers.tripId })
            .from(tripMembers)
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)))
            .limit(1)

        if (!membership) return null

        const [tripRow] = await db
            .select()
            .from(trips)
            .where(eq(trips.id, tripId))
            .limit(1)

        if (!tripRow) return null

        const [hydrated] = await hydrateTrips([tripRow])
        return hydrated ?? null
    }

    static async create(
        userId: string,
        body: {
            name: string
            startDate: string
            endDate: string
            status?: string
            totalBudget?: number
            coverImageUrl?: string
            destinations: { city: string; country?: string; nights: number }[]
            invites?: string[]
        }
    ) {
        const [created] = await db
            .insert(trips)
            .values({
                name: body.name.trim(),
                startDate: body.startDate,
                endDate: body.endDate,
                status: body.status ?? 'upcoming',
                totalBudget: body.totalBudget ?? 1500,
                coverImageUrl: body.coverImageUrl ?? DEFAULT_COVER_IMAGES[0]
            })
            .returning()

        await db.insert(tripMembers).values({
            tripId: created.id,
            userId,
            role: 'owner'
        })

        for (let i = 0; i < body.destinations.length; i++) {
            const dest = body.destinations[i]
            const locationId = await findOrCreateLocation(
                dest.city,
                dest.country?.trim() || 'Poland'
            )
            await db.insert(tripDestinations).values({
                tripId: created.id,
                locationId,
                order: i + 1,
                nights: dest.nights
            })
        }

        const uniqueInvites = (body.invites ?? [])
            .map((e) => e.trim())
            .filter((e) => e.length > 0)

        if (uniqueInvites.length > 0) {
            await db.insert(tripInvites).values(
                uniqueInvites.map((emailOrPhone) => ({
                    tripId: created.id,
                    emailOrPhone,
                    inviteCode: createId().slice(0, 8).toUpperCase(),
                    status: 'pending'
                }))
            )
        }

        const hydrated = await this.getById(userId, created.id)
        return hydrated!
    }

    static async getMembers(userId: string, tripId: string) {
        const [membership] = await db
            .select({ role: tripMembers.role })
            .from(tripMembers)
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)))
            .limit(1)

        if (!membership) return null

        const [memberRows, inviteRows] = await Promise.all([
            db
                .select({
                    userId: tripMembers.userId,
                    role: tripMembers.role,
                    fullName: users.fullName,
                    identifier: users.identifier,
                    avatarUrl: users.avatarUrl
                })
                .from(tripMembers)
                .innerJoin(users, eq(tripMembers.userId, users.id))
                .where(eq(tripMembers.tripId, tripId)),
            db
                .select({
                    id: tripInvites.id,
                    emailOrPhone: tripInvites.emailOrPhone,
                    inviteCode: tripInvites.inviteCode,
                    status: tripInvites.status,
                    createdAt: tripInvites.createdAt
                })
                .from(tripInvites)
                .where(and(eq(tripInvites.tripId, tripId), eq(tripInvites.status, 'pending')))
                .orderBy(desc(tripInvites.createdAt))
        ])

        return {
            members: memberRows.map((m) => {
                const isSelf = m.userId === userId
                const displayName = m.fullName?.trim() || m.identifier
                const subtitle = isSelf ? 'You · trip member' : m.identifier
                return {
                    userId: m.userId,
                    name: displayName,
                    subtitle,
                    role: m.role,
                    avatarUrl: m.avatarUrl ?? null,
                    isCurrentUser: isSelf
                }
            }),
            pendingInvites: inviteRows.map((inv) => ({
                id: inv.id,
                emailOrPhone: inv.emailOrPhone,
                inviteCode: inv.inviteCode,
                status: inv.status,
                createdAt: inv.createdAt.toISOString()
            }))
        }
    }

    static async addInvites(userId: string, tripId: string, invites: string[]) {
        const [membership] = await db
            .select({ role: tripMembers.role })
            .from(tripMembers)
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)))
            .limit(1)

        if (!membership) return null

        const existingInvites = await db
            .select({ emailOrPhone: tripInvites.emailOrPhone })
            .from(tripInvites)
            .where(eq(tripInvites.tripId, tripId))

        const existingSet = new Set(existingInvites.map((i) => i.emailOrPhone.toLowerCase()))
        const toInsert = invites
            .map((e) => e.trim())
            .filter((e) => e.length > 0 && !existingSet.has(e.toLowerCase()))

        if (toInsert.length > 0) {
            await db.insert(tripInvites).values(
                toInsert.map((emailOrPhone) => ({
                    tripId,
                    emailOrPhone,
                    inviteCode: createId().slice(0, 8).toUpperCase(),
                    status: 'pending'
                }))
            )
        }

        return this.getMembers(userId, tripId)
    }

    static async updateMemberRole(
        userId: string,
        tripId: string,
        targetUserId: string,
        role: 'owner' | 'editor' | 'viewer'
    ) {
        const [membership] = await db
            .select({ role: tripMembers.role })
            .from(tripMembers)
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)))
            .limit(1)

        if (!membership) {
            return { ok: false as const, status: 404 as const, error: 'Trip not found' }
        }
        if (membership.role !== 'owner') {
            return { ok: false as const, status: 403 as const, error: 'Only trip owner can change roles' }
        }

        await db
            .update(tripMembers)
            .set({ role })
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, targetUserId)))

        const data = await this.getMembers(userId, tripId)
        return { ok: true as const, data: data! }
    }

    static async listEvents(userId: string, tripId: string) {
        const [membership] = await db
            .select({ tripId: tripMembers.tripId })
            .from(tripMembers)
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)))
            .limit(1)

        if (!membership) return null

        const rows = await db
            .select()
            .from(tripEvents)
            .where(eq(tripEvents.tripId, tripId))
            .orderBy(tripEvents.startTime)

        return {
            events: rows.map((ev) => {
                const d = (ev.details ?? {}) as Record<string, unknown>
                const tags = Array.isArray(d.tags)
                    ? d.tags.map((item) => String(item))
                    : ev.cost != null
                        ? [`$${Math.round(ev.cost)}`]
                        : []

                return {
                    id: ev.id,
                    tripId: ev.tripId,
                    type: ev.type,
                    title: ev.title,
                    subtitle: typeof d.subtitle === 'string' ? d.subtitle : ev.type,
                    duration: typeof d.duration === 'string' ? d.duration : '1h',
                    startTime: ev.startTime.toISOString(),
                    endTime: ev.endTime ? ev.endTime.toISOString() : null,
                    cost: ev.cost ?? null,
                    tags
                }
            })
        }
    }

    static async createEvent(
        userId: string,
        tripId: string,
        body: {
            type: string
            title: string
            subtitle?: string
            duration?: string
            startTime: string
            endTime?: string
            cost?: number
            tags?: string[]
        }
    ) {
        const [membership] = await db
            .select({ tripId: tripMembers.tripId })
            .from(tripMembers)
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)))
            .limit(1)

        if (!membership) return null

        const startDate = new Date(body.startTime)
        const endDate = body.endTime ? new Date(body.endTime) : null

        const [inserted] = await db
            .insert(tripEvents)
            .values({
                tripId,
                type: body.type.toLowerCase(),
                title: body.title.trim(),
                startTime: Number.isNaN(startDate.getTime()) ? new Date() : startDate,
                endTime: endDate && !Number.isNaN(endDate.getTime()) ? endDate : null,
                paidBy: userId,
                cost: body.cost ?? null,
                details: {
                    subtitle: body.subtitle?.trim() || body.type,
                    duration: body.duration?.trim() || '1h',
                    tags: body.tags ?? (body.cost != null ? [`$${Math.round(body.cost)}`] : [])
                }
            })
            .returning()

        const d = (inserted.details ?? {}) as Record<string, unknown>
        return {
            id: inserted.id,
            tripId: inserted.tripId,
            type: inserted.type,
            title: inserted.title,
            subtitle: typeof d.subtitle === 'string' ? d.subtitle : inserted.type,
            duration: typeof d.duration === 'string' ? d.duration : '1h',
            startTime: inserted.startTime.toISOString(),
            endTime: inserted.endTime ? inserted.endTime.toISOString() : null,
            cost: inserted.cost ?? null,
            tags: Array.isArray(d.tags) ? d.tags.map((item) => String(item)) : []
        }
    }

    static async deleteEvent(userId: string, tripId: string, eventId: string) {
        const [membership] = await db
            .select({ tripId: tripMembers.tripId })
            .from(tripMembers)
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)))
            .limit(1)

        if (!membership) return false

        await db
            .delete(tripEvents)
            .where(and(eq(tripEvents.id, eventId), eq(tripEvents.tripId, tripId)))

        return true
    }

    static async listExpenses(userId: string, tripId: string) {
        const [membership] = await db
            .select({ tripId: tripMembers.tripId })
            .from(tripMembers)
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)))
            .limit(1)

        if (!membership) return null

        const [[tripRow], memberCountRow, expenseRows] = await Promise.all([
            db
                .select({ totalBudget: trips.totalBudget })
                .from(trips)
                .where(eq(trips.id, tripId))
                .limit(1),
            db
                .select({ count: sql<number>`count(*)::int` })
                .from(tripMembers)
                .where(eq(tripMembers.tripId, tripId)),
            db
                .select({
                    id: expenses.id,
                    tripId: expenses.tripId,
                    title: expenses.title,
                    amount: expenses.amount,
                    currency: expenses.currency,
                    category: expenses.category,
                    paidBy: expenses.paidBy,
                    paidByName: users.fullName,
                    paidByIdentifier: users.identifier,
                    date: expenses.date
                })
                .from(expenses)
                .innerJoin(users, eq(expenses.paidBy, users.id))
                .where(eq(expenses.tripId, tripId))
                .orderBy(desc(expenses.date))
        ])

        const totalBudget = tripRow?.totalBudget ?? 2000
        const memberCount = Math.max(memberCountRow[0]?.count ?? 1, 1)
        const totalSpent = expenseRows.reduce((sum, e) => sum + e.amount, 0)
        const remaining = Math.max(totalBudget - totalSpent, 0)
        const usedPercent = totalBudget > 0 ? Math.min(Math.round((totalSpent / totalBudget) * 100), 100) : 0
        const perPerson = totalSpent / memberCount

        const categoryTotals = new Map<string, { count: number; totalAmount: number }>()
        for (const e of expenseRows) {
            const key = e.category.toLowerCase()
            const prev = categoryTotals.get(key) ?? { count: 0, totalAmount: 0 }
            categoryTotals.set(key, {
                count: prev.count + 1,
                totalAmount: prev.totalAmount + e.amount
            })
        }

        const orderedCategories = ['stay', 'transport', 'food', 'tickets']
        const categories = orderedCategories.map((cat) => {
            const stats = categoryTotals.get(cat) ?? { count: 0, totalAmount: 0 }
            return {
                category: cat,
                count: stats.count,
                totalAmount: stats.totalAmount
            }
        })

        return {
            totalBudget,
            totalSpent,
            remaining,
            usedPercent,
            perPerson,
            categories,
            expenses: expenseRows.map((e) => ({
                id: e.id,
                tripId: e.tripId,
                title: e.title,
                amount: e.amount,
                currency: e.currency,
                category: e.category,
                paidBy: e.paidBy,
                paidByName: e.paidByName?.trim() || e.paidByIdentifier,
                date: e.date
            }))
        }
    }

    static async createExpense(
        userId: string,
        tripId: string,
        body: {
            title: string
            amount: number
            category: string
            currency?: string
            date?: string
        }
    ) {
        const [membership] = await db
            .select({ tripId: tripMembers.tripId })
            .from(tripMembers)
            .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)))
            .limit(1)

        if (!membership) return null

        const dateStr = body.date?.trim() || new Date().toISOString().slice(0, 10)
        const [inserted] = await db
            .insert(expenses)
            .values({
                tripId,
                title: body.title.trim(),
                amount: body.amount,
                currency: body.currency ?? 'USD',
                category: body.category.toLowerCase(),
                paidBy: userId,
                date: dateStr
            })
            .returning()

        const members = await db
            .select({ userId: tripMembers.userId })
            .from(tripMembers)
            .where(eq(tripMembers.tripId, tripId))

        if (members.length > 0) {
            const splitAmount = Number((body.amount / members.length).toFixed(2))
            await db.insert(expenseSplits).values(
                members.map((m) => ({
                    expenseId: inserted.id,
                    userId: m.userId,
                    amountOwed: m.userId === userId ? 0 : splitAmount
                }))
            )
        }

        const [payer] = await db
            .select({ fullName: users.fullName, identifier: users.identifier })
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)

        return {
            id: inserted.id,
            tripId: inserted.tripId,
            title: inserted.title,
            amount: inserted.amount,
            currency: inserted.currency,
            category: inserted.category,
            paidBy: inserted.paidBy,
            paidByName: payer?.fullName?.trim() || payer?.identifier || 'You',
            date: inserted.date
        }
    }
}
