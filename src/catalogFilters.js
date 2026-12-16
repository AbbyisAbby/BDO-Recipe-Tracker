export const catalogFilters = [
    {
        id: 'recipe',
        legend: 'Recipe',
        options: ['All', 'Has Recipe', 'No Recipe'],
    },
    {
        id: 'stock',
        legend: 'Stock',
        options: ['All', 'In Stock', 'Out of Stock'],
        requiresUser: true,
    },
    {
        id: 'scope',
        legend: 'Scope',
        options: ['Crafting items', 'All items'],
    },
]