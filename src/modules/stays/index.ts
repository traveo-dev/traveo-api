import { Elysia } from 'elysia'

export const stays = new Elysia({ prefix: '/stays', detail: { tags: ['Stays'] } })
    .get('/', () => 'List of properties', {
        detail: { summary: 'Get all stays/properties' }
    })
    .get('/:id', ({ params: { id } }) => `Property ${id}`, {
        detail: { summary: 'Get property by ID' }
    })
