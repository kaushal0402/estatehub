const isEmail = require('validator/lib/isEmail');

module.exports = (value) => typeof value === 'string' && isEmail(value.trim());
