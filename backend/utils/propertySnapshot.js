const createPropertySnapshot = (property) => ({
  title: property.title,
  location: property.location,
  city: property.city,
  price: property.price,
  bedrooms: property.bedrooms,
  bathrooms: property.bathrooms,
  area: property.area,
  description: property.description,
  propertyType: property.propertyType,
  purpose: property.purpose
});

module.exports = createPropertySnapshot;
