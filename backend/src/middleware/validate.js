const { ValidationError } = require('../utils/errors');

const validate = (schema, target = 'body') => (req, res, next) => {
  try {
    const dataToValidate = req[target];
    const parsed = schema.safeParse(dataToValidate);
    
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }));
      throw new ValidationError('VALIDATION_ERROR', details);
    }
    
    // Replace req object contents with validated and parsed data
    req[target] = parsed.data;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = validate;
