import { Elysia, t } from 'elysia'

export const StayCategorySchema = t.Object({
    id: t.String(),
    slug: t.String(),
    title: t.String(),
    count: t.Number()
})

export const StayLocationSchema = t.Object({
    id: t.String(),
    city: t.String(),
    country: t.String()
})

export const StaySummarySchema = t.Object({
    id: t.String(),
    name: t.String(),
    type: t.String(),
    category: t.String(),
    city: t.String(),
    country: t.String(),
    address: t.String(),
    phone: t.String(),
    pricePerNight: t.Number(),
    rating: t.Number(),
    bedrooms: t.Number(),
    bathrooms: t.Number(),
    maxGuests: t.Number(),
    imageUrl: t.String(),
    galleryUrls: t.Array(t.String()),
    features: t.Array(t.String()),
    isFavorite: t.Boolean(),
    isTrending: t.Boolean()
})

export const StayAmenitySchema = t.Object({
    id: t.String(),
    name: t.String(),
    iconName: t.String()
})

export const StayDetailSchema = t.Object({
    id: t.String(),
    name: t.String(),
    type: t.String(),
    category: t.String(),
    description: t.String(),
    city: t.String(),
    country: t.String(),
    address: t.String(),
    phone: t.String(),
    pricePerNight: t.Number(),
    rating: t.Number(),
    bedrooms: t.Number(),
    bathrooms: t.Number(),
    maxGuests: t.Number(),
    imageUrl: t.String(),
    galleryUrls: t.Array(t.String()),
    amenities: t.Array(StayAmenitySchema),
    isFavorite: t.Boolean()
})

export const RecentSearchSchema = t.Object({
    id: t.String(),
    propertyId: t.Nullable(t.String()),
    title: t.String(),
    subtitle: t.String(),
    location: t.Nullable(t.String()),
    category: t.Nullable(t.String())
})

export const StaysModel = new Elysia({ name: 'Model.Stays' }).model({
    'stays.listQuery': t.Object({
        category: t.Optional(t.String()),
        location: t.Optional(t.String()),
        q: t.Optional(t.String()),
        trending: t.Optional(t.String()),
        favoritesOnly: t.Optional(t.String())
    }),
    'stays.idParam': t.Object({
        id: t.String()
    }),
    'stays.categoriesResponse': t.Object({
        categories: t.Array(StayCategorySchema)
    }),
    'stays.locationsResponse': t.Object({
        locations: t.Array(StayLocationSchema)
    }),
    'stays.listResponse': t.Object({
        items: t.Array(StaySummarySchema),
        total: t.Number()
    }),
    'stays.detailResponse': StayDetailSchema,
    'stays.favoriteResponse': t.Object({
        propertyId: t.String(),
        isFavorite: t.Boolean()
    }),
    'stays.recentSearchBody': t.Object({
        propertyId: t.Optional(t.String()),
        title: t.String({ minLength: 1 }),
        subtitle: t.String(),
        location: t.Optional(t.String()),
        category: t.Optional(t.String())
    }),
    'stays.recentSearchesResponse': t.Object({
        items: t.Array(RecentSearchSchema)
    }),
    'stays.messageResponse': t.Object({
        message: t.String()
    }),
    'stays.errorResponse': t.Object({
        error: t.String()
    })
})
