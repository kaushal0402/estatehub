const defaultPropertyImage = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80';

const propertyImagePreview = (property) => {
  if (!property) return property;

  const data = typeof property.toObject === 'function' ? property.toObject() : { ...property };
  const images = Array.isArray(data.images) ? data.images.filter(Boolean) : [];
  const { image, ...propertyData } = data;

  return {
    ...propertyData,
    images: [images[0] || image || defaultPropertyImage]
  };
};

module.exports = propertyImagePreview;
