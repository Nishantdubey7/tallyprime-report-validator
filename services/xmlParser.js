const { createParser, validate, parse } = require('../utils/xmlParser');

function parseXml(xml, options = {}) {
  const validation = validate(xml, options.validationOptions || {});
  if (!validation.valid) {
    const err = new Error('Invalid XML payload');
    err.validation = validation.error;
    throw err;
  }
  return parse(xml, options.parserOptions || {});
}

module.exports = { parseXml, createParser, validate };
