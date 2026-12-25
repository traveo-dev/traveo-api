import { and, desc, eq } from 'drizzle-orm'
import { db } from '../../db'
import { bookings, locations, notifications, properties, propertyGalleries, receipts } from '../../db/schema'

function computeNights(checkInDate: string, checkOutDate: string): number {
    const start = new Date(checkInDate)
    const end = new Date(checkOutDate)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return 0
    }
    const diffMs = end.getTime() - start.getTime()
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

export abstract class BookingsService {
    static async list(userId: string) {
        const rows = await db
            .select({
                id: bookings.id,
                propertyId: bookings.propertyId,
                propertyName: properties.name,
                city: locations.city,
                country: locations.country,
                checkInDate: bookings.checkInDate,
                checkOutDate: bookings.checkOutDate,
                guests: bookings.guests,
                totalPrice: bookings.totalPrice,
                status: bookings.status,
                createdAt: bookings.createdAt
            })
            .from(bookings)
            .innerJoin(properties, eq(bookings.propertyId, properties.id))
            .innerJoin(locations, eq(properties.locationId, locations.id))
            .where(eq(bookings.userId, userId))
            .orderBy(desc(bookings.createdAt))

        const result = await Promise.all(
            rows.map(async (r) => {
                const [primary] = await db
                    .select({ imageUrl: propertyGalleries.imageUrl })
                    .from(propertyGalleries)
                    .where(eq(propertyGalleries.propertyId, r.propertyId))
                    .limit(1)
                return {
                    ...r,
                    propertyImageUrl: primary?.imageUrl ?? '',
                    createdAt: r.createdAt.toISOString()
                }
            })
        )

        return { bookings: result }
    }

    static async getById(userId: string, bookingId: string) {
        const [row] = await db
            .select({
                id: bookings.id,
                propertyId: bookings.propertyId,
                propertyName: properties.name,
                city: locations.city,
                country: locations.country,
                checkInDate: bookings.checkInDate,
                checkOutDate: bookings.checkOutDate,
                guests: bookings.guests,
                totalPrice: bookings.totalPrice,
                status: bookings.status,
                createdAt: bookings.createdAt
            })
            .from(bookings)
            .innerJoin(properties, eq(bookings.propertyId, properties.id))
            .innerJoin(locations, eq(properties.locationId, locations.id))
            .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
            .limit(1)

        if (!row) return null

        const [primary] = await db
            .select({ imageUrl: propertyGalleries.imageUrl })
            .from(propertyGalleries)
            .where(eq(propertyGalleries.propertyId, row.propertyId))
            .limit(1)

        return {
            ...row,
            propertyImageUrl: primary?.imageUrl ?? '',
            createdAt: row.createdAt.toISOString()
        }
    }

    static async create(
        userId: string,
        body: {
            propertyId: string
            checkInDate: string
            checkOutDate: string
            guests: number
        }
    ) {
        const [prop] = await db
            .select({
                id: properties.id,
                name: properties.name,
                pricePerNight: properties.pricePerNight,
                maxGuests: properties.maxGuests,
                city: locations.city,
                country: locations.country
            })
            .from(properties)
            .innerJoin(locations, eq(properties.locationId, locations.id))
            .where(eq(properties.id, body.propertyId))
            .limit(1)

        if (!prop) {
            return { ok: false as const, error: 'Stay not found', status: 404 as const }
        }

        if (body.guests > prop.maxGuests) {
            return {
                ok: false as const,
                error: `Maximum ${prop.maxGuests} guests allowed for ${prop.name}`,
                status: 400 as const
            }
        }

        const nights = computeNights(body.checkInDate, body.checkOutDate)
        if (nights <= 0) {
            return {
                ok: false as const,
                error: 'Check-out date must be after check-in date',
                status: 400 as const
            }
        }

        const totalPrice = nights * prop.pricePerNight

        const [inserted] = await db
            .insert(bookings)
            .values({
                userId,
                propertyId: prop.id,
                checkInDate: body.checkInDate,
                checkOutDate: body.checkOutDate,
                guests: body.guests,
                totalPrice,
                status: 'confirmed'
            })
            .returning()

        await Promise.all([
            db.insert(receipts).values({
                userId,
                bookingId: inserted.id,
                amount: totalPrice,
                currency: 'USD',
                description: `${prop.name} (${nights} night${nights > 1 ? 's' : ''})`
            }),
            db.insert(notifications).values({
                userId,
                title: 'Booking Confirmed!',
                body: `Your reservation at ${prop.name} (${body.checkInDate} to ${body.checkOutDate}) is confirmed.`,
                type: 'booking'
            })
        ])

        const [primary] = await db
            .select({ imageUrl: propertyGalleries.imageUrl })
            .from(propertyGalleries)
            .where(eq(propertyGalleries.propertyId, prop.id))
            .limit(1)

        return {
            ok: true as const,
            status: 201 as const,
            booking: {
                id: inserted.id,
                propertyId: inserted.propertyId,
                propertyName: prop.name,
                propertyImageUrl: primary?.imageUrl ?? '',
                city: prop.city,
                country: prop.country,
                checkInDate: inserted.checkInDate,
                checkOutDate: inserted.checkOutDate,
                guests: inserted.guests,
                totalPrice: inserted.totalPrice,
                status: inserted.status,
                createdAt: inserted.createdAt.toISOString()
            }
        }
    }
}
