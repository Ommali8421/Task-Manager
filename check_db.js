const db = require('./db');

db.query('DESCRIBE users', (err, results) => {
    if (err) {
        console.error('Error describing users table:', err.message);
    } else {
        console.table(results);
    }
    
    db.query('SHOW TABLES', (err2, res2) => {
        if (err2) console.error(err2.message);
        else console.table(res2);
        process.exit();
    });
});
