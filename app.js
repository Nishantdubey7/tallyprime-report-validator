const express = require('express');
const routes = require('./routes');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(requestLogger);

app.use('/api', routes);

// health endpoint at root
app.get('/', (req, res) => res.send('Welcome to the API'));

// Error handler (last middleware)
app.use(errorHandler);

module.exports = app;
