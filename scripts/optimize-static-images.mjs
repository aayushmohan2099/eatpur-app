import sharp from "sharp";
import fs from "fs";
import path from "path";

sharp.cache(false);

const TARGETS = [
  { file: "src/assets/Img/EatPurFarmerPopLogo.png", maxWidth: 520, quality: 82 },
  { file: "src/assets/Logo3D.webp", maxWidth: 400, quality: 85 },
  { file: "src/assets/Img/IsoLogoo.webp", maxWidth: 120, quality: 80 },
  { file: "src/assets/Img/MSME_Logo_India.webp", maxWidth: 120, quality: 80 },
  { file: "src/assets/Img/nutrihublogo.webp", maxWidth: 120, quality: 80 },
  { file: "src/assets/Img/fssailogo.webp", maxWidth: 140, quality: 80 },
  { file: "src/assets/Img/startupindlogo.webp", maxWidth: 120, quality: 80 },
  { file: "public/home/Mobanner.webp", maxWidth: 1200, quality: 78 },
];

for (const item of TARGETS) {
  if (!fs.existsSync(item.file)) continue;
  const inputBuffer = fs.readFileSync(item.file);
  const outPath = item.file.replace(/\.(png|jpe?g|webp)$/i, ".webp");
  await sharp(inputBuffer)
    .resize({ width: item.maxWidth, withoutEnlargement: true })
    .webp({ quality: item.quality, effort: 6 })
    .toFile(outPath);
  console.log(`Optimized: ${item.file} -> ${outPath}`);
}

const carouselDir = "public/home/carousel";
if (fs.existsSync(carouselDir)) {
  for (const file of fs.readdirSync(carouselDir)) {
    if (!/\.(png|jpe?g)$/i.test(file)) continue;
    const fullPath = path.join(carouselDir, file);
    const inputBuffer = fs.readFileSync(fullPath);
    const outPath = fullPath.replace(/\.(png|jpe?g)$/i, ".webp");
    await sharp(inputBuffer)
      .resize({ width: 420, withoutEnlargement: true })
      .webp({ quality: 80, effort: 6 })
      .toFile(outPath);
    console.log(`Optimized carousel: ${outPath}`);
  }
}
