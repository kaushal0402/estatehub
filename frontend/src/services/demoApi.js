// Fictional, read-only listings for the GitHub Pages build.
const listings = [
  {
    _id: 'villa-100101', title: 'Garden villa with a private pool', propertyType: 'Villa',
    location: 'Palm Avenue, Green Hills', city: 'Mumbai', price: 18500000, purpose: 'Sale',
    bedrooms: 3, bathrooms: 3, area: 2800, photo: '1613490493576-7fde63acd811',
    description: 'French doors open from the living room to a shaded terrace, garden and pool. The upstairs bedrooms overlook the courtyard.'
  },
  {
    _id: 'room-100102', title: 'Furnished room near the metro', propertyType: 'Room',
    location: 'Indiranagar', city: 'Bengaluru', price: 12000, purpose: 'Rent',
    bedrooms: 1, bathrooms: 1, area: 180, photo: '1616594039964-ae9021a400a0',
    description: 'A private room with a desk, wardrobe and attached bathroom. Residents share the kitchen and laundry space. The metro is a short walk away.'
  },
  {
    _id: 'apartment-100103', title: 'High-rise apartment with a balcony', propertyType: 'Apartment',
    location: 'Marine Drive', city: 'Mumbai', price: 75000, purpose: 'Rent',
    bedrooms: 2, bathrooms: 2, area: 1250, photo: '1545324418-cc1a3fa10c00',
    description: 'An 18th-floor apartment with a west-facing balcony, two bedrooms and a separate utility room. The building has covered parking and a gym.'
  },
  {
    _id: 'house-100104', title: 'Independent house with a roof terrace', propertyType: 'House',
    location: 'Sector 42, Golf Course Road', city: 'Gurugram', price: 24000000, purpose: 'Sale',
    bedrooms: 4, bathrooms: 4, area: 3200, photo: '1580587771525-78b9dba3b914',
    description: 'A two-storey house with a double garage and a terrace garden. The ground floor has a guest bedroom and an open kitchen facing the dining area.'
  },
  {
    _id: 'flat-100105', title: 'Sunny two-bedroom flat near the park', propertyType: 'Flat',
    location: 'Baner', city: 'Pune', price: 28000, purpose: 'Rent',
    bedrooms: 2, bathrooms: 2, area: 1100, photo: '1502672260266-1c1ef2d93688',
    description: 'Large windows bring morning light into the living room. The flat includes fitted wardrobes, a modular kitchen and one parking space.'
  },
  {
    _id: 'apartment-100106', title: 'Penthouse with a rooftop deck', propertyType: 'Apartment',
    location: 'Banjara Hills', city: 'Hyderabad', price: 42000000, purpose: 'Sale',
    bedrooms: 4, bathrooms: 5, area: 4500, photo: '1512917774080-9991f1c4c750',
    description: 'A private lift opens onto the top floor. A wraparound deck connects the main living room to an outdoor dining area with city views.'
  },
  {
    _id: 'room-100107', title: 'Private room in a shared apartment', propertyType: 'Room',
    location: 'Hauz Khas', city: 'New Delhi', price: 15500, purpose: 'Rent',
    bedrooms: 1, bathrooms: 1, area: 215, photo: '1618773928121-c32242e63f39',
    description: 'A furnished room with an en suite bathroom in a three-bedroom apartment. The shared kitchen and lounge face a quiet residential lane.'
  },
  {
    _id: 'house-100108', title: 'Family home on a tree-lined street', propertyType: 'House',
    location: 'Vaishali Nagar', city: 'Jaipur', price: 32000, purpose: 'Rent',
    bedrooms: 3, bathrooms: 2, area: 1850, photo: '1564013799919-ab600027ffc6',
    description: 'A detached home with a front lawn, covered porch and two parking spaces. One bedroom on the ground floor doubles as a study.'
  },
  {
    _id: 'flat-100109', title: 'Corner flat with an open kitchen', propertyType: 'Flat',
    location: 'Whitefield', city: 'Bengaluru', price: 8500000, purpose: 'Sale', isAvailable: false,
    bedrooms: 2, bathrooms: 2, area: 1180, photo: '1600210492486-724fe5c67fb0',
    description: 'This corner flat has windows on two sides, a breakfast counter and a utility balcony. Both bedrooms have built-in storage.'
  }
].map(({ photo, ...listing }) => ({
  isAvailable: true,
  ...listing,
  images: [`https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=800&q=80`]
}));

const demoApi = {
  async get(url) {
    const [path, query] = url.split('?');
    if (path !== '/properties') {
      const property = listings.find(item => path === `/properties/${item._id}`);
      if (property) return { data: property };
      throw Object.assign(new Error('Property not found'), { response: { status: 404 } });
    }

    const params = new URLSearchParams(query);
    const search = (params.get('search') || params.get('location') || '').trim().toLowerCase();
    const properties = listings.filter(item => {
      if (!item.isAvailable && params.get('availableOnly') !== 'false') return false;
      for (const field of ['propertyType', 'purpose']) {
        const filter = params.get(field);
        if (filter && filter !== 'All' && filter !== item[field]) return false;
      }
      if (params.has('minPrice') && item.price < Number(params.get('minPrice'))) return false;
      if (params.has('maxPrice') && item.price > Number(params.get('maxPrice'))) return false;
      return [item.title, item.location, item.city].some(text => text.toLowerCase().includes(search));
    });

    const sort = params.get('sort');
    if (sort === 'price-low-high') properties.sort((a, b) => a.price - b.price);
    if (sort === 'price-high-low') properties.sort((a, b) => b.price - a.price);
    const limit = Math.max(1, Number(params.get('limit')) || 9);
    const totalCount = properties.length;
    const totalPages = Math.ceil(totalCount / limit);
    const page = Math.max(1, Math.min(totalPages, Number(params.get('page')) || 1));
    return { data: { properties: properties.slice((page - 1) * limit, page * limit), totalCount, totalPages, page, limit } };
  }
};

export default demoApi;
