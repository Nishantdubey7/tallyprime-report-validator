const pino = require('pino');
const { env } = require('./index');

if (env === 'development') {
	// lightweight pretty logger for development to avoid extra dependencies
	const prettyLogger = {
		info: (...args) => console.log('[info]', ...args),
		warn: (...args) => console.warn('[warn]', ...args),
		error: (...args) => console.error('[error]', ...args),
		child: () => prettyLogger,
	};
	module.exports = prettyLogger;
} else {
	module.exports = pino();
}
