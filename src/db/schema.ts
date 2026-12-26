import {
    pgTable,
    varchar,
    timestamp,
    boolean,
    integer,
    date,
    real
} from 'drizzle-orm/pg-core'

import { createId } from '@paralleldrive/cuid2'

// ==========================================
// User & Auth Module
// ==========================================

export const users = pgTable('users', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    identifier: varchar('identifier').notNull().unique(), // email or phone
    identifierType: varchar('identifier_type').notNull(), // 'email' | 'phone'
    fullName: varchar('full_name'),
    avatarUrl: varchar('avatar_url'),
    avatarPath: varchar('avatar_path'),
    dateOfBirth: date('date_of_birth'),
    gender: varchar('gender'),
    countryOfResidence: varchar('country_of_residence'),
    homeAirport: varchar('home_airport'),
    deletedAt: timestamp('deleted_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const userSettings = pgTable('user_settings', {
    userId: varchar('user_id').references(() => users.id).primaryKey(),
    faceIdEnabled: boolean('face_id_enabled').default(false).notNull(),
    twoFactorEnabled: boolean('two_factor_enabled').default(false).notNull(),
    pushNotifications: boolean('push_notifications').default(true).notNull(),
    emailOffers: boolean('email_offers').default(false).notNull(),
    billingAddress: varchar('billing_address'),
    saveCardsForCheckout: boolean('save_cards_for_checkout').default(true).notNull(),
    language: varchar('language').default('English').notNull(),
    currency: varchar('currency').default('USD').notNull(),
    dateFormat: varchar('date_format').default('DD.MM.YYYY').notNull(),
    timeFormat: varchar('time_format').default('24-hour').notNull(),
    units: varchar('units').default('Metric · km').notNull(),
    analyticsEnabled: boolean('analytics_enabled').default(true).notNull(),
    personalisedOffersEnabled: boolean('personalised_offers_enabled').default(false).notNull(),
})

export const supportTickets = pgTable('support_tickets', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    subject: varchar('subject').notNull(),
    message: varchar('message').notNull(),
    channel: varchar('channel').default('in_app').notNull(),
    status: varchar('status').default('open').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const loginActivities = pgTable('login_activities', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    deviceInfo: varchar('device_info').notNull(),
    ipAddress: varchar('ip_address'),
    loginAt: timestamp('login_at').defaultNow().notNull(),
})

export const authProviders = pgTable('auth_providers', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    provider: varchar('provider').notNull(), // 'google' | 'email'
    providerSubject: varchar('provider_subject').notNull(), // Firebase UID or lowercased email
    identifier: varchar('identifier').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const fcmTokens = pgTable('fcm_tokens', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    token: varchar('token').notNull().unique(),
    deviceInfo: varchar('device_info'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const notifications = pgTable('notifications', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    title: varchar('title').notNull(),
    body: varchar('body').notNull(),
    type: varchar('type').default('general').notNull(),
    isRead: boolean('is_read').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const otpCodes = pgTable('otp_codes', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    identifier: varchar('identifier').notNull(),
    type: varchar('type').notNull(), // 'email' | 'phone'
    codeHash: varchar('code_hash').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    usedAt: timestamp('used_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ==========================================
// Stays (Properties) Module
// ==========================================

export const locations = pgTable('locations', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    city: varchar('city').notNull(),
    country: varchar('country').notNull(),
})

export const properties = pgTable('properties', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    name: varchar('name').notNull(),
    type: varchar('type').notNull(), // Villa, Cottage, Resort, Hotel
    category: varchar('category').default('stays').notNull(), // 'stays' | 'flights' | 'rentals' | 'tours'
    description: varchar('description'),
    address: varchar('address'),
    phone: varchar('phone'),
    pricePerNight: real('price_per_night').notNull(),
    rating: real('rating'),
    bedrooms: integer('bedrooms').notNull(),
    bathrooms: integer('bathrooms').notNull(),
    maxGuests: integer('max_guests').notNull(),
    isTrending: boolean('is_trending').default(false).notNull(),
    locationId: varchar('location_id').references(() => locations.id).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const amenities = pgTable('amenities', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    name: varchar('name').notNull(),
    iconName: varchar('icon_name'),
})

export const propertyAmenities = pgTable('property_amenities', {
    propertyId: varchar('property_id').references(() => properties.id).notNull(),
    amenityId: varchar('amenity_id').references(() => amenities.id).notNull(),
})

export const propertyGalleries = pgTable('property_galleries', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    propertyId: varchar('property_id').references(() => properties.id).notNull(),
    imageUrl: varchar('image_url').notNull(),
    isPrimary: boolean('is_primary').default(false).notNull(),
})

export const userFavorites = pgTable('user_favorites', {
    userId: varchar('user_id').references(() => users.id).notNull(),
    propertyId: varchar('property_id').references(() => properties.id).notNull(),
})

export const recentSearches = pgTable('recent_searches', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    propertyId: varchar('property_id').references(() => properties.id),
    title: varchar('title').notNull(),
    subtitle: varchar('subtitle').notNull(),
    location: varchar('location'),
    category: varchar('category'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ==========================================
// Subscription & Payments Module
// ==========================================

export const subscriptions = pgTable('subscriptions', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull().unique(),
    plan: varchar('plan').notNull(), // 'free' | 'pro_monthly' | 'pro_yearly'
    status: varchar('status').notNull(), // 'active' | 'canceled' | 'past_due'
    currentPeriodEnd: timestamp('current_period_end'),
})

export const paymentMethods = pgTable('payment_methods', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    provider: varchar('provider').notNull(), // 'Visa', 'Mastercard', 'Apple Pay', 'Google Pay'
    lastFour: varchar('last_four'),
    expiryDate: varchar('expiry_date'),
    isDefault: boolean('is_default').default(false).notNull(),
})

export const receipts = pgTable('receipts', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    bookingId: varchar('booking_id'), // optional, depends on if booking exists
    amount: real('amount').notNull(),
    currency: varchar('currency').default('USD').notNull(),
    description: varchar('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ==========================================
// Booking & Passengers Module
// ==========================================

export const bookings = pgTable('bookings', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    propertyId: varchar('property_id').references(() => properties.id).notNull(),
    checkInDate: date('check_in_date').notNull(),
    checkOutDate: date('check_out_date').notNull(),
    guests: integer('guests').notNull(),
    totalPrice: real('total_price').notNull(),
    status: varchar('status').notNull(), // 'pending', 'confirmed', 'cancelled'
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const passengers = pgTable('passengers', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    fullName: varchar('full_name').notNull(),
    passengerType: varchar('passenger_type').default('Adult').notNull(),
    isSelf: boolean('is_self').default(false).notNull(),
    passportNumber: varchar('passport_number'),
    passportExpiry: date('passport_expiry'),
    seatPreference: varchar('seat_preference'),
})

export const travelDocuments = pgTable('travel_documents', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    passengerId: varchar('passenger_id').references(() => passengers.id),
    docType: varchar('doc_type').notNull(), // 'Passport' | 'Visa' | 'ID Card'
    holderName: varchar('holder_name').notNull(),
    documentNumber: varchar('document_number').notNull(),
    expiryDate: date('expiry_date'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const travelPreferences = pgTable('travel_preferences', {
    userId: varchar('user_id').references(() => users.id).primaryKey(),
    cabinClass: varchar('cabin_class').default('Economy').notNull(),
    seatPreference: varchar('seat_preference').default('Window').notNull(),
    mealPreference: varchar('meal_preference').default('Standard').notNull(),
    directFlightsOnly: boolean('direct_flights_only').default(false).notNull(),
    preferredAirlines: varchar('preferred_airlines').default('Any').notNull(),
    roomType: varchar('room_type').default('Any').notNull(),
    minimumRating: varchar('minimum_rating').default('4.0+').notNull(),
    priceDropAlerts: boolean('price_drop_alerts').default(true).notNull(),
    gateUpdates: boolean('gate_updates').default(true).notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// ==========================================
// Trips Module
// ==========================================

export const trips = pgTable('trips', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    name: varchar('name').notNull(),
    startDate: date('start_date').notNull(),
    endDate: date('end_date').notNull(),
    coverImageUrl: varchar('cover_image_url'),
    totalBudget: real('total_budget'),
    status: varchar('status').default('upcoming').notNull(), // 'active', 'upcoming', 'draft', 'archive'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const tripDestinations = pgTable('trip_destinations', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    tripId: varchar('trip_id').references(() => trips.id).notNull(),
    locationId: varchar('location_id').references(() => locations.id).notNull(),
    order: integer('order').notNull(),
    nights: integer('nights').notNull(),
})

// ==========================================
// Trip Members & Access Module
// ==========================================

export const tripMembers = pgTable('trip_members', {
    tripId: varchar('trip_id').references(() => trips.id).notNull(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    role: varchar('role').default('viewer').notNull(), // 'owner', 'editor', 'viewer'
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
})

export const tripInvites = pgTable('trip_invites', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    tripId: varchar('trip_id').references(() => trips.id).notNull(),
    emailOrPhone: varchar('email_or_phone').notNull(),
    inviteCode: varchar('invite_code').notNull(),
    status: varchar('status').default('pending').notNull(), // 'pending', 'accepted'
    createdAt: timestamp('created_at').defaultNow().notNull(),
})

// ==========================================
// Trip Itinerary / Timeline Module
// ==========================================
import { jsonb } from 'drizzle-orm/pg-core'

export const tripEvents = pgTable('trip_events', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    tripId: varchar('trip_id').references(() => trips.id).notNull(),
    type: varchar('type').notNull(), // 'flight', 'transport', 'stay', 'dining', 'activity'
    title: varchar('title').notNull(),
    startTime: timestamp('start_time').notNull(),
    endTime: timestamp('end_time'),
    paidBy: varchar('paid_by').references(() => users.id),
    cost: real('cost'),
    details: jsonb('details'), // Flexible JSON data (e.g. { "flightNumber": "LO3823" })
})

// ==========================================
// Budget & Expenses Module
// ==========================================

export const expenses = pgTable('expenses', {
    id: varchar('id').$defaultFn(() => createId()).primaryKey(),
    tripId: varchar('trip_id').references(() => trips.id).notNull(),
    eventId: varchar('event_id'), // Link to tripEvents if this expense belongs to an itinerary item (like a flight)
    title: varchar('title').notNull(),
    amount: real('amount').notNull(),
    currency: varchar('currency').default('USD').notNull(),
    category: varchar('category').notNull(), // 'food', 'transport', 'stay', 'tickets'
    paidBy: varchar('paid_by').references(() => users.id).notNull(),
    date: date('date').notNull(),
    receiptUrl: varchar('receipt_url'),
})

export const expenseSplits = pgTable('expense_splits', {
    expenseId: varchar('expense_id').references(() => expenses.id).notNull(),
    userId: varchar('user_id').references(() => users.id).notNull(),
    amountOwed: real('amount_owed').notNull(),
})

export const table = {
    users,
    userSettings,
    loginActivities,
    otpCodes,
    supportTickets,
    locations,
    properties,
    amenities,
    propertyAmenities,
    propertyGalleries,
    userFavorites,
    recentSearches,
    subscriptions,
    paymentMethods,
    receipts,
    bookings,
    passengers,
    travelDocuments,
    travelPreferences,
    trips,
    tripDestinations,
    tripMembers,
    tripInvites,
    tripEvents,
    expenses,
    expenseSplits
} as const

export type Table = typeof table
