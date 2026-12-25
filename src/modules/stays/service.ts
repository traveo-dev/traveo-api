import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import { db } from '../../db'
import {
    amenities,
    locations,
    properties,
    propertyAmenities,
    propertyGalleries,
    recentSearches,
    userFavorites
} from '../../db/schema'

const CATEGORY_DEFINITIONS = [
    { id: 'cat_stays', slug: 'stays', title: 'Stays' },
    { id: 'cat_flights', slug: 'flights', title: 'Flights' },
    { id: 'cat_rentals', slug: 'rentals', title: 'Rentals' },
    { id: 'cat_tours', slug: 'tours', title: 'Tours' }
] as const

let seedPromise: Promise<void> | null = null

async function ensureSeeded(): Promise<void> {
    if (!seedPromise) {
        seedPromise = seedIfEmpty().catch((err) => {
            seedPromise = null
            throw err
        })
    }
    return seedPromise
}

async function seedIfEmpty(): Promise<void> {
    const existing = await db.select({ id: properties.id }).from(properties).limit(1)
    if (existing.length > 0) return

    const seededLocations = [
        { id: 'loc_bali', city: 'Bali', country: 'Indonesia' },
        { id: 'loc_ubud', city: 'Ubud', country: 'Indonesia' },
        { id: 'loc_lombok', city: 'Lombok', country: 'Indonesia' },
        { id: 'loc_tokyo', city: 'Tokyo', country: 'Japan' },
        { id: 'loc_paris', city: 'Paris', country: 'France' }
    ]
    await db.insert(locations).values(seededLocations).onConflictDoNothing()

    const seededAmenities = [
        { id: 'am_wifi', name: 'Free Wi-Fi', iconName: 'wifi' },
        { id: 'am_tv', name: '65" HDTV', iconName: 'tv' },
        { id: 'am_washer', name: 'Washing Machine', iconName: 'washing_machine' },
        { id: 'am_jacuzzi', name: 'Private Jacuzzi', iconName: 'bath' },
        { id: 'am_pool', name: 'Private Pool', iconName: 'pool' },
        { id: 'am_spa', name: 'Spa & Wellness', iconName: 'spa' },
        { id: 'am_ocean', name: 'Ocean View', iconName: 'ocean' },
        { id: 'am_breakfast', name: 'Breakfast Included', iconName: 'dining' }
    ]
    await db.insert(amenities).values(seededAmenities).onConflictDoNothing()

    const seededProperties = [
        {
            id: 'prop_mulia',
            name: 'The Mulia',
            type: 'Resort',
            category: 'stays',
            description:
                'Set along the pristine shores of Nusa Dua, The Mulia offers sweeping oceanfront suites, infinity pools, and world-class dining. Wake up to uninterrupted views of the Indian Ocean and unwind at the award-winning spa.',
            address: 'Jl. Raya Nusa Dua Selatan, Bali',
            phone: '+623613017777',
            pricePerNight: 420,
            rating: 4.7,
            bedrooms: 2,
            bathrooms: 2,
            maxGuests: 4,
            isTrending: true,
            locationId: 'loc_bali'
        },
        {
            id: 'prop_kayumanis',
            name: 'Kayumanis Jimbaran Estate',
            type: 'Villa',
            category: 'stays',
            description:
                'This secluded eco-resort is tucked away in the very heart of Ubud’s lush tropical rainforests, far from the roar of motorbikes on the main streets. Each villa has its own private pool, open-air living area and garden, so you can unwind in total privacy while staying minutes away from cafés, rice terraces and art markets.',
            address: 'Jl. Yoga Perkanthi, Jimbaran, Bali',
            phone: '+62361705777',
            pricePerNight: 340,
            rating: 4.9,
            bedrooms: 3,
            bathrooms: 2,
            maxGuests: 4,
            isTrending: true,
            locationId: 'loc_bali'
        },
        {
            id: 'prop_alila',
            name: 'Alila Seminyak',
            type: 'Resort',
            category: 'stays',
            description:
                'Contemporary beachfront luxury in vibrant Seminyak with lush vertical gardens, multiple ocean-facing pools, and sunset cocktails just steps from the waves.',
            address: 'Jl. Taman Ganesha No. 9, Seminyak',
            phone: '+623613021888',
            pricePerNight: 520,
            rating: 5.0,
            bedrooms: 2,
            bathrooms: 2,
            maxGuests: 4,
            isTrending: true,
            locationId: 'loc_bali'
        },
        {
            id: 'prop_capella_ubud',
            name: 'Capella Ubud Rainforest Camp',
            type: 'Villa',
            category: 'stays',
            description:
                'Architect-designed tented sanctuaries suspended above the Keliki valley rainforest canopy, complete with saltwater plunge pools and private butler service.',
            address: 'Jl. RY Dalem, Keliki, Ubud',
            phone: '+623612091888',
            pricePerNight: 610,
            rating: 4.9,
            bedrooms: 1,
            bathrooms: 1,
            maxGuests: 2,
            isTrending: false,
            locationId: 'loc_ubud'
        },
        {
            id: 'prop_garuda_flight',
            name: 'Bali Direct Business Class',
            type: 'Flight',
            category: 'flights',
            description:
                'Non-stop lie-flat business class fare to Ngurah Rai International Airport with lounge access, priority boarding, and 40kg baggage allowance.',
            address: 'DPS Ngurah Rai Terminal, Bali',
            phone: '+622123519999',
            pricePerNight: 780,
            rating: 4.8,
            bedrooms: 1,
            bathrooms: 1,
            maxGuests: 2,
            isTrending: true,
            locationId: 'loc_bali'
        },
        {
            id: 'prop_tokyo_flight',
            name: 'Tokyo Haneda Express Flight',
            type: 'Flight',
            category: 'flights',
            description:
                'Direct overnight flight to Tokyo Haneda with ergonomic cabin seating, curated Japanese dining, and high-speed onboard Wi-Fi.',
            address: 'HND Haneda Airport, Tokyo',
            phone: '+81357578111',
            pricePerNight: 640,
            rating: 4.6,
            bedrooms: 1,
            bathrooms: 1,
            maxGuests: 4,
            isTrending: false,
            locationId: 'loc_tokyo'
        },
        {
            id: 'prop_vespa_rental',
            name: 'Bali Coastal Vespa & SUV',
            type: 'Rental',
            category: 'rentals',
            description:
                'Explore Canggu, Uluwatu, and Ubud at your own pace with a freshly serviced Vespa Primavera or compact hybrid SUV delivered straight to your villa.',
            address: 'Canggu Beach Hub, Bali',
            phone: '+628123456789',
            pricePerNight: 45,
            rating: 4.8,
            bedrooms: 1,
            bathrooms: 1,
            maxGuests: 4,
            isTrending: true,
            locationId: 'loc_bali'
        },
        {
            id: 'prop_lombok_catamaran',
            name: 'Gili Private Catamaran Charter',
            type: 'Rental',
            category: 'rentals',
            description:
                'Full-day private sailing charter around Gili Trawangan, Meno, and Air with snorkeling gear, paddleboards, and onboard lunch.',
            address: 'Teluk Nara Harbor, Lombok',
            phone: '+623706198888',
            pricePerNight: 290,
            rating: 4.9,
            bedrooms: 2,
            bathrooms: 1,
            maxGuests: 6,
            isTrending: false,
            locationId: 'loc_lombok'
        },
        {
            id: 'prop_nusa_penida_tour',
            name: 'Nusa Penida Sunrise & Reef Tour',
            type: 'Tour',
            category: 'tours',
            description:
                'Guided sunrise speedboat excursion to Kelingking Cliff, Angel’s Billabong, and Manta Point with an experienced marine guide and underwater photos.',
            address: 'Sanur Harbour Pier, Bali',
            phone: '+62361288900',
            pricePerNight: 115,
            rating: 4.9,
            bedrooms: 1,
            bathrooms: 1,
            maxGuests: 8,
            isTrending: true,
            locationId: 'loc_bali'
        },
        {
            id: 'prop_paris_seine_tour',
            name: 'Louvre & Seine Twilight Walk',
            type: 'Tour',
            category: 'tours',
            description:
                'Skip-the-line evening art walk through the Louvre followed by a private Seine river tasting cruise past illuminated Parisian landmarks.',
            address: 'Rue de Rivoli, Paris',
            phone: '+33140205050',
            pricePerNight: 165,
            rating: 4.8,
            bedrooms: 1,
            bathrooms: 1,
            maxGuests: 6,
            isTrending: true,
            locationId: 'loc_paris'
        }
    ]
    await db.insert(properties).values(seededProperties).onConflictDoNothing()

    const galleries = [
        { id: 'gal_mulia_1', propertyId: 'prop_mulia', imageUrl: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=1200&q=80', isPrimary: true },
        { id: 'gal_mulia_2', propertyId: 'prop_mulia', imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=1200&q=80', isPrimary: false },
        { id: 'gal_mulia_3', propertyId: 'prop_mulia', imageUrl: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1200&q=80', isPrimary: false },
        { id: 'gal_kayu_1', propertyId: 'prop_kayumanis', imageUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&q=80', isPrimary: true },
        { id: 'gal_kayu_2', propertyId: 'prop_kayumanis', imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&q=80', isPrimary: false },
        { id: 'gal_kayu_3', propertyId: 'prop_kayumanis', imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&q=80', isPrimary: false },
        { id: 'gal_kayu_4', propertyId: 'prop_kayumanis', imageUrl: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1200&q=80', isPrimary: false },
        { id: 'gal_alila_1', propertyId: 'prop_alila', imageUrl: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1200&q=80', isPrimary: true },
        { id: 'gal_alila_2', propertyId: 'prop_alila', imageUrl: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=1200&q=80', isPrimary: false },
        { id: 'gal_capella_1', propertyId: 'prop_capella_ubud', imageUrl: 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=1200&q=80', isPrimary: true },
        { id: 'gal_capella_2', propertyId: 'prop_capella_ubud', imageUrl: 'https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=1200&q=80', isPrimary: false },
        { id: 'gal_flight_1', propertyId: 'prop_garuda_flight', imageUrl: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=1200&q=80', isPrimary: true },
        { id: 'gal_flight_2', propertyId: 'prop_garuda_flight', imageUrl: 'https://images.unsplash.com/photo-1540339832862-474599807836?w=1200&q=80', isPrimary: false },
        { id: 'gal_tokyo_1', propertyId: 'prop_tokyo_flight', imageUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92a41f?w=1200&q=80', isPrimary: true },
        { id: 'gal_vespa_1', propertyId: 'prop_vespa_rental', imageUrl: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=1200&q=80', isPrimary: true },
        { id: 'gal_vespa_2', propertyId: 'prop_vespa_rental', imageUrl: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=1200&q=80', isPrimary: false },
        { id: 'gal_catamaran_1', propertyId: 'prop_lombok_catamaran', imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80', isPrimary: true },
        { id: 'gal_penida_1', propertyId: 'prop_nusa_penida_tour', imageUrl: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=1200&q=80', isPrimary: true },
        { id: 'gal_penida_2', propertyId: 'prop_nusa_penida_tour', imageUrl: 'https://images.unsplash.com/photo-1573790387438-4da905039392?w=1200&q=80', isPrimary: false },
        { id: 'gal_paris_1', propertyId: 'prop_paris_seine_tour', imageUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80', isPrimary: true }
    ]
    await db.insert(propertyGalleries).values(galleries).onConflictDoNothing()

    const amenityLinks = [
        { propertyId: 'prop_mulia', amenityId: 'am_wifi' },
        { propertyId: 'prop_mulia', amenityId: 'am_pool' },
        { propertyId: 'prop_mulia', amenityId: 'am_spa' },
        { propertyId: 'prop_mulia', amenityId: 'am_ocean' },
        { propertyId: 'prop_kayumanis', amenityId: 'am_wifi' },
        { propertyId: 'prop_kayumanis', amenityId: 'am_tv' },
        { propertyId: 'prop_kayumanis', amenityId: 'am_washer' },
        { propertyId: 'prop_kayumanis', amenityId: 'am_jacuzzi' },
        { propertyId: 'prop_alila', amenityId: 'am_wifi' },
        { propertyId: 'prop_alila', amenityId: 'am_pool' },
        { propertyId: 'prop_alila', amenityId: 'am_ocean' },
        { propertyId: 'prop_alila', amenityId: 'am_breakfast' },
        { propertyId: 'prop_capella_ubud', amenityId: 'am_wifi' },
        { propertyId: 'prop_capella_ubud', amenityId: 'am_pool' },
        { propertyId: 'prop_capella_ubud', amenityId: 'am_breakfast' },
        { propertyId: 'prop_garuda_flight', amenityId: 'am_wifi' },
        { propertyId: 'prop_garuda_flight', amenityId: 'am_breakfast' },
        { propertyId: 'prop_tokyo_flight', amenityId: 'am_wifi' },
        { propertyId: 'prop_vespa_rental', amenityId: 'am_wifi' },
        { propertyId: 'prop_lombok_catamaran', amenityId: 'am_ocean' },
        { propertyId: 'prop_nusa_penida_tour', amenityId: 'am_ocean' },
        { propertyId: 'prop_paris_seine_tour', amenityId: 'am_breakfast' }
    ]
    await db.insert(propertyAmenities).values(amenityLinks).onConflictDoNothing()
}

export abstract class StaysService {
    static async getCategories() {
        await ensureSeeded()
        const rows = await db
            .select({
                category: properties.category,
                count: sql<number>`count(*)::int`
            })
            .from(properties)
            .groupBy(properties.category)

        const countsBySlug = new Map(rows.map((r) => [r.category, r.count]))
        return {
            categories: CATEGORY_DEFINITIONS.map((cat) => ({
                id: cat.id,
                slug: cat.slug,
                title: cat.title,
                count: countsBySlug.get(cat.slug) ?? 0
            }))
        }
    }

    static async getLocations() {
        await ensureSeeded()
        const rows = await db
            .select({
                id: locations.id,
                city: locations.city,
                country: locations.country
            })
            .from(locations)
            .orderBy(locations.city)

        return { locations: rows }
    }

    static async list(
        filters: {
            category?: string
            location?: string
            q?: string
            trending?: boolean
            favoritesOnly?: boolean
        },
        userId?: string
    ) {
        await ensureSeeded()

        const conditions = []

        if (filters.category && filters.category.toLowerCase() !== 'all') {
            conditions.push(eq(properties.category, filters.category.toLowerCase()))
        }

        if (filters.location && filters.location.toLowerCase() !== 'all') {
            conditions.push(
                or(
                    ilike(locations.city, `%${filters.location}%`),
                    ilike(locations.country, `%${filters.location}%`)
                )
            )
        }

        if (filters.q && filters.q.trim().length > 0) {
            const pattern = `%${filters.q.trim()}%`
            conditions.push(
                or(
                    ilike(properties.name, pattern),
                    ilike(properties.type, pattern),
                    ilike(properties.address, pattern),
                    ilike(properties.description, pattern),
                    ilike(locations.city, pattern),
                    ilike(locations.country, pattern)
                )
            )
        }

        if (filters.trending) {
            conditions.push(eq(properties.isTrending, true))
        }

        const rows = await db
            .select({
                id: properties.id,
                name: properties.name,
                type: properties.type,
                category: properties.category,
                address: properties.address,
                phone: properties.phone,
                pricePerNight: properties.pricePerNight,
                rating: properties.rating,
                bedrooms: properties.bedrooms,
                bathrooms: properties.bathrooms,
                maxGuests: properties.maxGuests,
                isTrending: properties.isTrending,
                city: locations.city,
                country: locations.country
            })
            .from(properties)
            .innerJoin(locations, eq(properties.locationId, locations.id))
            .where(conditions.length > 0 ? and(...conditions) : undefined)
            .orderBy(desc(properties.isTrending), desc(properties.rating))

        if (rows.length === 0) {
            return { items: [], total: 0 }
        }

        const propertyIds = rows.map((r) => r.id)

        const [galleryRows, amenityRows, favoriteRows] = await Promise.all([
            db
                .select({
                    propertyId: propertyGalleries.propertyId,
                    imageUrl: propertyGalleries.imageUrl,
                    isPrimary: propertyGalleries.isPrimary
                })
                .from(propertyGalleries)
                .where(inArray(propertyGalleries.propertyId, propertyIds)),
            db
                .select({
                    propertyId: propertyAmenities.propertyId,
                    name: amenities.name
                })
                .from(propertyAmenities)
                .innerJoin(amenities, eq(propertyAmenities.amenityId, amenities.id))
                .where(inArray(propertyAmenities.propertyId, propertyIds)),
            userId
                ? db
                      .select({ propertyId: userFavorites.propertyId })
                      .from(userFavorites)
                      .where(
                          and(
                              eq(userFavorites.userId, userId),
                              inArray(userFavorites.propertyId, propertyIds)
                          )
                      )
                : Promise.resolve([])
        ])

        const galleriesMap = new Map<string, string[]>()
        const primaryMap = new Map<string, string>()
        for (const g of galleryRows) {
            const list = galleriesMap.get(g.propertyId) ?? []
            if (g.isPrimary) {
                primaryMap.set(g.propertyId, g.imageUrl)
                list.unshift(g.imageUrl)
            } else {
                list.push(g.imageUrl)
            }
            galleriesMap.set(g.propertyId, list)
        }

        const featuresMap = new Map<string, string[]>()
        for (const a of amenityRows) {
            const list = featuresMap.get(a.propertyId) ?? []
            list.push(a.name)
            featuresMap.set(a.propertyId, list)
        }

        const favoriteSet = new Set(favoriteRows.map((f) => f.propertyId))

        let items = rows.map((r) => {
            const galleryUrls = galleriesMap.get(r.id) ?? []
            const imageUrl = primaryMap.get(r.id) ?? galleryUrls[0] ?? ''
            return {
                id: r.id,
                name: r.name,
                type: r.type,
                category: r.category,
                city: r.city,
                country: r.country,
                address: r.address ?? `${r.city}, ${r.country}`,
                phone: r.phone ?? '+62361701888',
                pricePerNight: r.pricePerNight,
                rating: r.rating ?? 4.8,
                bedrooms: r.bedrooms,
                bathrooms: r.bathrooms,
                maxGuests: r.maxGuests,
                imageUrl,
                galleryUrls,
                features: featuresMap.get(r.id) ?? [],
                isFavorite: favoriteSet.has(r.id),
                isTrending: r.isTrending
            }
        })

        if (filters.favoritesOnly) {
            items = items.filter((item) => item.isFavorite)
        }

        return { items, total: items.length }
    }

    static async getById(propertyId: string, userId?: string) {
        await ensureSeeded()

        const [row] = await db
            .select({
                id: properties.id,
                name: properties.name,
                type: properties.type,
                category: properties.category,
                description: properties.description,
                address: properties.address,
                phone: properties.phone,
                pricePerNight: properties.pricePerNight,
                rating: properties.rating,
                bedrooms: properties.bedrooms,
                bathrooms: properties.bathrooms,
                maxGuests: properties.maxGuests,
                city: locations.city,
                country: locations.country
            })
            .from(properties)
            .innerJoin(locations, eq(properties.locationId, locations.id))
            .where(eq(properties.id, propertyId))
            .limit(1)

        if (!row) return null

        const [galleryRows, amenityRows, favRows] = await Promise.all([
            db
                .select({
                    imageUrl: propertyGalleries.imageUrl,
                    isPrimary: propertyGalleries.isPrimary
                })
                .from(propertyGalleries)
                .where(eq(propertyGalleries.propertyId, propertyId)),
            db
                .select({
                    id: amenities.id,
                    name: amenities.name,
                    iconName: amenities.iconName
                })
                .from(propertyAmenities)
                .innerJoin(amenities, eq(propertyAmenities.amenityId, amenities.id))
                .where(eq(propertyAmenities.propertyId, propertyId)),
            userId
                ? db
                      .select({ propertyId: userFavorites.propertyId })
                      .from(userFavorites)
                      .where(
                          and(
                              eq(userFavorites.userId, userId),
                              eq(userFavorites.propertyId, propertyId)
                          )
                      )
                      .limit(1)
                : Promise.resolve([])
        ])

        const orderedGallery = [...galleryRows].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))
        const galleryUrls = orderedGallery.map((g) => g.imageUrl)

        return {
            id: row.id,
            name: row.name,
            type: row.type,
            category: row.category,
            description: row.description ?? '',
            city: row.city,
            country: row.country,
            address: row.address ?? `${row.city}, ${row.country}`,
            phone: row.phone ?? '+62361701888',
            pricePerNight: row.pricePerNight,
            rating: row.rating ?? 4.8,
            bedrooms: row.bedrooms,
            bathrooms: row.bathrooms,
            maxGuests: row.maxGuests,
            imageUrl: galleryUrls[0] ?? '',
            galleryUrls,
            amenities: amenityRows.map((a) => ({
                id: a.id,
                name: a.name,
                iconName: a.iconName ?? 'star'
            })),
            isFavorite: favRows.length > 0
        }
    }

    static async toggleFavorite(userId: string, propertyId: string) {
        await ensureSeeded()

        const [existingProp] = await db
            .select({ id: properties.id })
            .from(properties)
            .where(eq(properties.id, propertyId))
            .limit(1)

        if (!existingProp) {
            return null
        }

        const existingFav = await db
            .select({ propertyId: userFavorites.propertyId })
            .from(userFavorites)
            .where(
                and(
                    eq(userFavorites.userId, userId),
                    eq(userFavorites.propertyId, propertyId)
                )
            )
            .limit(1)

        if (existingFav.length > 0) {
            await db
                .delete(userFavorites)
                .where(
                    and(
                        eq(userFavorites.userId, userId),
                        eq(userFavorites.propertyId, propertyId)
                    )
                )
            return { propertyId, isFavorite: false }
        } else {
            await db.insert(userFavorites).values({ userId, propertyId })
            return { propertyId, isFavorite: true }
        }
    }

    static async listRecentSearches(userId: string) {
        const rows = await db
            .select({
                id: recentSearches.id,
                propertyId: recentSearches.propertyId,
                title: recentSearches.title,
                subtitle: recentSearches.subtitle,
                location: recentSearches.location,
                category: recentSearches.category
            })
            .from(recentSearches)
            .where(eq(recentSearches.userId, userId))
            .orderBy(desc(recentSearches.createdAt))
            .limit(8)

        return { items: rows }
    }

    static async addRecentSearch(
        userId: string,
        payload: {
            propertyId?: string
            title: string
            subtitle: string
            location?: string
            category?: string
        }
    ) {
        // Remove duplicate title for the same user so the latest moves to top
        await db
            .delete(recentSearches)
            .where(
                and(
                    eq(recentSearches.userId, userId),
                    eq(recentSearches.title, payload.title.trim())
                )
            )

        await db.insert(recentSearches).values({
            userId,
            propertyId: payload.propertyId ?? null,
            title: payload.title.trim(),
            subtitle: payload.subtitle.trim(),
            location: payload.location ?? null,
            category: payload.category ?? null
        })

        return this.listRecentSearches(userId)
    }

    static async clearRecentSearches(userId: string) {
        await db.delete(recentSearches).where(eq(recentSearches.userId, userId))
    }
}
