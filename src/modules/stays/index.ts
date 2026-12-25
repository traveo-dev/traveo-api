import { Elysia } from 'elysia'
import { authPlugin } from '../auth/plugin'
import { StaysModel } from './model'
import { StaysService } from './service'

export const stays = new Elysia({ prefix: '/stays', detail: { tags: ['Stays'] } })
    .use(StaysModel)
    .use(authPlugin)

    .get('/categories', async () => {
        return StaysService.getCategories()
    }, {
        response: {
            200: 'stays.categoriesResponse'
        },
        detail: { summary: 'Get explore categories with property counts' }
    })

    .get('/locations', async () => {
        return StaysService.getLocations()
    }, {
        response: {
            200: 'stays.locationsResponse'
        },
        detail: { summary: 'Get available explore locations' }
    })

    .get('/recent-searches', async ({ user }) => {
        return StaysService.listRecentSearches(user.id)
    }, {
        auth: true,
        response: {
            200: 'stays.recentSearchesResponse',
            401: 'stays.errorResponse'
        },
        detail: { summary: 'Get recent searches for current user' }
    })

    .post('/recent-searches', async ({ user, body }) => {
        return StaysService.addRecentSearch(user.id, body)
    }, {
        auth: true,
        body: 'stays.recentSearchBody',
        response: {
            200: 'stays.recentSearchesResponse',
            401: 'stays.errorResponse'
        },
        detail: { summary: 'Record a recent search item' }
    })

    .delete('/recent-searches', async ({ user }) => {
        await StaysService.clearRecentSearches(user.id)
        return { message: 'Recent searches cleared' }
    }, {
        auth: true,
        response: {
            200: 'stays.messageResponse',
            401: 'stays.errorResponse'
        },
        detail: { summary: 'Clear recent searches for current user' }
    })

    .get('/', async ({ query, jwt, headers }) => {
        const authHeader = headers.authorization
        const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined
        const payload = token ? await jwt.verify(token) : null
        const userId = payload && typeof payload.sub === 'string' ? payload.sub : undefined

        return StaysService.list(
            {
                category: query.category,
                location: query.location,
                q: query.q,
                trending: query.trending === 'true',
                favoritesOnly: query.favoritesOnly === 'true'
            },
            userId
        )
    }, {
        query: 'stays.listQuery',
        response: {
            200: 'stays.listResponse'
        },
        detail: { summary: 'List stays/explore items filtered by category, location, or query' }
    })

    .get('/:id', async ({ params, jwt, headers, status }) => {
        const authHeader = headers.authorization
        const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined
        const payload = token ? await jwt.verify(token) : null
        const userId = payload && typeof payload.sub === 'string' ? payload.sub : undefined

        const detail = await StaysService.getById(params.id, userId)
        if (!detail) {
            return status(404, { error: 'Stay not found' })
        }
        return detail
    }, {
        params: 'stays.idParam',
        response: {
            200: 'stays.detailResponse',
            404: 'stays.errorResponse'
        },
        detail: { summary: 'Get stay/property detail by ID' }
    })

    .post('/:id/favorite', async ({ user, params, status }) => {
        const result = await StaysService.toggleFavorite(user.id, params.id)
        if (!result) {
            return status(404, { error: 'Stay not found' })
        }
        return result
    }, {
        auth: true,
        params: 'stays.idParam',
        response: {
            200: 'stays.favoriteResponse',
            401: 'stays.errorResponse',
            404: 'stays.errorResponse'
        },
        detail: { summary: 'Toggle favorite status for a stay/property' }
    })
