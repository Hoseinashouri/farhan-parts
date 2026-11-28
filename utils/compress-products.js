const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const inputDir = 'D:/Site/farhan-parts/uploads/products';
const outputDir = 'D:/Site/farhan-parts/uploads/products-compressed';
const quality = 80;

async function compress() {
  const files = fs.readdirSync(inputDir).filter(f => /\.(jpg|jpeg|png)$/i.test(f));
  console.log(`Compressing ${files.length} product images...\n`);
  
  let totalBefore = 0;
  let totalAfter = 0;
  fs.mkdirSync(outputDir, { recursive: true });
  
  for (const file of files) {
    const inputPath = path.join(inputDir, file);
    const ext = path.extname(file).toLowerCase();
    const outFile = ext === '.png' ? path.join(outputDir, file.replace('.png', '.webp')) : path.join(outputDir, file);
    
    const stats = fs.statSync(inputPath);
    totalBefore += stats.size;
    
    try {
      if (ext === '.png') {
        await sharp(inputPath).webp({ quality, effort: 6 }).toFile(outFile);
      } else {
        await sharp(inputPath).jpeg({ quality, mozjpeg: true, progressive: true }).toFile(outFile);
      }
      
      const afterStats = fs.statSync(outFile);
      totalAfter += afterStats.size;
      const reduction = Math.round((1 - afterStats.size / stats.size) * 100);
      
      console.log(`✅ ${file}: ${(stats.size/1024).toFixed(1)}KB → ${(afterStats.size/1024).toFixed(1)}KB (${reduction}% reduction)`);
    } catch(err) {
      console.error(`❌ ${file}: ${err.message}`);
    }
  }
  
  console.log(`\nTotal: ${(totalBefore/1024).toFixed(1)}KB → ${(totalAfter/1024).toFixed(1)}KB (${Math.round((1-totalAfter/totalBefore)*100)}% reduction)`);
}

compress().catch(console.error);
