const db = require('../db');

db.serialize(() => {
    // 1. Remove over-budget extra expenses from piggybank
    db.run("DELETE FROM piggybank WHERE source = 'extra_expense' OR title LIKE 'Over-Budget%'", function(err) {
        if (err) console.error('Error removing extra expenses from piggybank:', err);
        else console.log(`✅ Removed ${this.changes} extra expense entries from piggybank.`);
    });

    // 2. Ensure 'Savings' category exists in categories table
    db.get("SELECT id FROM categories WHERE name = 'Savings'", (err, row) => {
        if (!err && !row) {
            db.run("INSERT INTO categories (name, color, icon) VALUES ('Savings', '#10b981', '💰')", (insErr) => {
                if (!insErr) console.log('✅ Added Savings category to categories table.');
            });
        } else {
            console.log('✅ Savings category already exists.');
        }
    });
});

setTimeout(() => {
    console.log('Unlink migration complete.');
    process.exit(0);
}, 1000);
