require('dotenv').config();

const DEFAULT_URI = "mysql://user:password@localhost/inventory";
const DB_URI = process.env.DB_URI || DEFAULT_URI;

module.exports = {
    development: {
        url: DB_URI,
        dialect: 'mysql',
        logging: console.log
    },
    test: {
        url: DB_URI,
        dialect: 'mysql',
        logging: false
    },
    production: {
        url: DB_URI,
        dialect: 'mysql',
        logging: false
    }
};