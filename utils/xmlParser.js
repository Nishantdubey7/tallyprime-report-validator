const { XMLParser, XMLValidator } = require('fast-xml-parser');

const defaultOptions = {
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  allowBooleanAttributes: true,
  // Keep namespace prefixes in keys so callers can decide how to handle them
  removeNSPrefix: false,
  // Do not automatically try to parse values to number/boolean — caller controls it
  parseTagValue: true,
  parseAttributeValue: false,
};

function createParser(options = {}) {
  const opts = Object.assign({}, defaultOptions, options);
  return new XMLParser(opts);
}

function validate(xml, options = {}) {
  if (typeof xml !== 'string') {
    return { valid: false, error: 'XML must be a string' };
  }
  const opts = Object.assign({}, options);
  const res = XMLValidator.validate(xml, opts);
  if (res === true) return { valid: true };
  return { valid: false, error: res };
}

function parse(xml, options = {}) {
  const parser = createParser(options);
  return parser.parse(xml);
}

module.exports = { createParser, validate, parse };
