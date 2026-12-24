import { eq } from 'drizzle-orm'
import { db } from '../../db'
import { users } from '../../db/schema'
import type { UpdateProfileBody } from './model'

function normalizeOptionalText(value: string | null | undefined): string | null | undefined {
    if (value === undefined) return undefined
    if (value === null) return null
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
}

const profileColumns = {
    id: users.id,
    identifier: users.identifier,
    identifierType: users.identifierType,
    fullName: users.fullName,
    dateOfBirth: users.dateOfBirth,
    gender: users.gender,
    countryOfResidence: users.countryOfResidence,
    homeAirport: users.homeAirport,
    createdAt: users.createdAt,
    updatedAt: users.updatedAt
}

export abstract class ProfileService {
    static async getProfile(userId: string) {
        const [profile] = await db
            .select(profileColumns)
            .from(users)
            .where(eq(users.id, userId))
            .limit(1)

        return profile ?? null
    }

    static async updateProfile(userId: string, body: UpdateProfileBody) {
        const dateOfBirth = normalizeOptionalText(body.dateOfBirth)
        if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
            throw new Error('Invalid dateOfBirth format. Expected YYYY-MM-DD')
        }

        const updates: Partial<typeof users.$inferInsert> = {
            updatedAt: new Date()
        }

        const fullName = normalizeOptionalText(body.fullName)
        if (fullName !== undefined) updates.fullName = fullName
        if (dateOfBirth !== undefined) updates.dateOfBirth = dateOfBirth

        const gender = normalizeOptionalText(body.gender)
        if (gender !== undefined) updates.gender = gender

        const countryOfResidence = normalizeOptionalText(body.countryOfResidence)
        if (countryOfResidence !== undefined) updates.countryOfResidence = countryOfResidence

        const homeAirport = normalizeOptionalText(body.homeAirport)
        if (homeAirport !== undefined) updates.homeAirport = homeAirport

        const [updated] = await db
            .update(users)
            .set(updates)
            .where(eq(users.id, userId))
            .returning(profileColumns)

        return updated ?? null
    }
}
