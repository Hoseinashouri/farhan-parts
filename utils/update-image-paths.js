const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Update product image references in db.json
const dbPath = 'D:/Site/farhan-parts/data/db.json';
const outputDir = 'D:/Site/farhan-parts/uploads/products';

try {
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  
  if (db.products && Array.isArray(db.products)) {
    let updated = 0;
    for (const p of db.products) {
      if (p.image && p.image.startsWith('uploads/products/')) {
        const newImg = 'uploads/products-compressed/' + path.basename(p.image);
        // Check if compressed version exists
        const compressedPath = path.join('D:/Site/farhan-parts', newImg);
        if (fs.existsSync(compressedPath)) {
          p.image = newImg;
          updated++;
        }
      }
    }
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
    console.log(`Updated ${updated} product image references to use compressed versions`);
  }
} catch(err) {
  console.error('Error:', err.message);
}
