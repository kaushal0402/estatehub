import React from 'react';

const propertyTypes = ['House', 'Flat', 'Apartment', 'Villa', 'Room'];

const PropertyTypeOptions = () => propertyTypes.map((type) => (
  <option key={type} value={type}>{type}</option>
));

export default PropertyTypeOptions;
