const CARS: Record<string, string[]> = {
  "Hyundai": [
    "Avante", "Elantra", "Accent", "Verna", "Pride", "Tucson", "Santa Fe", 
    "Sonata", "Azera", "Grandeur", "Atos", "Getz", "Matrix", "i10", "i20", 
    "i30", "Veloster", "Genesis", "Veracruz", "Creta", "H1", "H100", "Porter"
  ],
  "Kia": [
    "Rio", "Cerato", "Forte", "Cerato Koup", "Picanto", "Morning", "Sportage", 
    "Sorento", "Optima", "K5", "Cadenza", "K7", "Soul", "Carens", "Carnival", 
    "Mohave", "Sephia", "Shuma", "Spectra", "Pride", "Pregio", "K2700", "Bongo", "K4000"
  ],
  "Toyota": [
    "Corolla", "Camry", "Yaris", "Hilux", "Land Cruiser", "Prado", "RAV4", 
    "Avensis", "Corona", "Cressida", "Carina", "Celica", "Fortuner", "FJ Cruiser", 
    "Aurion", "Prius", "Echo", "Tercel", "Starlet", "Hiace"
  ],
  "Mercedes-Benz": [
    "W123", "W124", "W140", "W201 (190E)", "W202 (C-Class)", "W203 (C-Class)", 
    "W204 (C-Class)", "W210 (E-Class)", "W211 (E-Class)", "W212 (E-Class)", 
    "W220 (S-Class)", "W221 (S-Class)", "C180", "C200", "C230", "C300", 
    "E200", "E230", "E240", "E300", "E320", "S320", "S350", "S500", "S600", 
    "ML320", "ML350", "CLK", "SLK"
  ],
  "BMW": [
    "E30 (3 Series)", "E36 (3 Series)", "E46 (3 Series)", "E90 (3 Series)", 
    "F30 (3 Series)", "E34 (5 Series)", "E39 (5 Series)", "E60 (5 Series)", 
    "F10 (5 Series)", "E38 (7 Series)", "E65 (7 Series)", "316i", "318i", 
    "320i", "325i", "328i", "330i", "520i", "523i", "525i", "528i", "530i", 
    "728i", "735i", "740i", "X3", "X5", "X6", "Z3", "Z4"
  ],
  "Volkswagen": [
    "Golf", "Bora", "Jetta", "Passat", "Polo", "Tiguan", "Touareg", "Caddy", 
    "Beetle", "Transporter", "Caravelle", "Vento", "Parati", "Pointer"
  ],
  "Peugeot": [
    "206", "206 Sedan", "207", "306", "307", "308", "405", "406", "407", 
    "504", "505", "Pars", "Persia", "RoA", "Partner"
  ],
  "Renault": [
    "Logan", "Symbol", "Megane", "Fluence", "Clio", "Sandero", "Duster", 
    "Safrane", "Laguna", "Scenic", "Kangoo", "Renault 5", "Renault 9", 
    "Renault 11", "Renault 12", "Renault 18", "Renault 19", "Renault 21"
  ],
  "Honda": [
    "Civic", "Accord", "CR-V", "City", "Jazz", "Fit", "Prelude", "Integra", "Legend", "Odyssey"
  ],
  "Nissan": [
    "Sunny", "Tiida", "Sentra", "Maxima", "Altima", "Qashqai", "X-Trail", 
    "Murano", "Pathfinder", "Patrol", "Navara", "Datsun", "Pickup", "Micra", "Juke", "Urvan"
  ],
  "Mazda": [
    "323", "626", "929", "Mazda 2", "Mazda 3", "Mazda 6", "CX-7", "CX-9", 
    "MPV", "Premacy", "B2200", "B2500", "T3500", "T4000"
  ],
  "Mitsubishi": [
    "Lancer", "Lancer EX", "Galant", "Pajero", "Pajero iO", "Outlander", 
    "Nativa", "L200", "Sportero", "Colt", "Carisma", "Space Wagon", "Canter"
  ],
  "Chevrolet": [
    "Aveo", "Optra", "Cruze", "Lacetti", "Spark", "Epica", "Captiva", "Tahoe", 
    "Suburban", "TrailBlazer", "Camaro", "Caprice", "Lumina"
  ],
  "Daewoo": [
    "Lanos", "Nubira", "Leganza", "Cielo", "Nexia", "Espero", "Racer", "Matiz", "Tico", "Damas", "Labo", "Musso"
  ],
  "Chery": [
    "A11", "Windcloud", "A15", "Cowin", "A5", "Fora", "E5", "QQ", "A1", "Kimo", 
    "A3", "M11", "Tiggo", "Tiggo 3", "Tiggo 5", "Tiggo 7", "Tiggo 8", "Eastar", "Arrizo 3", "Arrizo 5"
  ],
  "Geely": [
    "CK", "Otaka", "MK", "Emgrand EC7", "Emgrand EC8", "Emgrand X7", "LC", "Panda", "FC", "Vision"
  ],
  "BYD": [
    "F3", "F0", "G3", "L3", "F6", "S6", "Flyer"
  ],
  "Iran Khodro": [
    "Sham", "Samand", "Samand LX", "Soren", "Runna", "Dena", "Dena Plus"
  ],
  "Saipa": [
    "Saba", "Pride 131", "132", "141", "Tiba", "Saina", "Quik"
  ],
  "Skoda": [
    "Octavia", "Fabia", "Felicia", "Favorit", "Superb", "Roomster", "Laura", "Rapid"
  ],
  "Audi": [
    "A3", "A4", "A6", "A8", "Q5", "Q7", "TT", "80", "90", "100"
  ],
  "Opel": [
    "Vectra", "Astra", "Corsa", "Omega", "Kadett", "Ascona", "Rekord", "Tigra", "Zafira"
  ],
  "Suzuki": [
    "Swift", "Baleno", "Liana", "Alto", "Maruti 800", "Celerio", "SX4", "Vitara", "Grand Vitara", "Jimny", "Samurai", "Carry"
  ],
  "Ford": [
    "Focus", "Fiesta", "Mondeo", "Fusion", "Mustang", "Explorer", "Edge", 
    "Escape", "Expedition", "F-150", "Ranger", "Escort", "Sierra", "Crown Victoria"
  ],
  "Fiat": [
    "Siena", "Palio", "Punto", "Linea", "Uno", "Tipo", "Tempra", "Regata", 
    "127", "128", "131", "132", "Shahin", "Dogan", "Fiorino", "Doblo"
  ],
  "Lada": [
    "2105", "2107", "Riva", "2101", "2103", "2106", "Samara", "2108", "2109", 
    "21099", "110", "111", "112", "Kalina", "Priora", "Granta", "Vesta", "Niva"
  ],
  "Subaru": [
    "Impreza", "Legacy", "Forester", "Outback", "Vivio", "Leone"
  ],
  "Citroen": [
    "C3", "C4", "C5", "Xsara", "Saxo", "ZX", "Xantia", "Berlingo", "C-Elysee"
  ],
  "SEAT": [
    "Ibiza", "Cordoba", "Leon", "Toledo"
  ],
  "Lifan": [
    "320", "520", "620", "X60"
  ],
  "Hafei": [
    "Lobo", "Saibao", "Ruiyi"
  ],
  "Brilliance": [
    "Galena", "FRV", "FSV", "V5"
  ],
  "Zotye": [
    "2008", "5008", "Z100", "Z300", "T600"
  ],
  "FAW": [
    "Besturn B50", "Besturn B70", "Vita"
  ],
  "Great Wall": [
    "Florid", "Peri", "Hover", "Wingle", "Deer"
  ],
  "JAC": [
    "J2", "J3", "J4", "J5", "S3", "S5"
  ],
  "Changan": [
    "Benni", "Eado", "CS35", "CS75", "Star"
  ],
  "MG": [
    "MG 5", "MG 6", "ZS", "RX5"
  ],
  "DFSK": [
    "K01", "K07", "C37", "Glory"
  ],
  "Soueast": [
    "Lioncel"
  ]
};
import { PrismaClient } from '@prisma/client';


export async function seedCars(prisma: PrismaClient) {
  console.log('🧹 جاري تنظيف بيانات السيارات القديمة من قاعدة البيانات...');
  
  // 1. حذف الموديلات أولاً (لتجنب أخطاء علاقات Foreign Key)
  await prisma.carModel.deleteMany({});
  
  // 2. حذف الماركات
  await prisma.carBrand.deleteMany({});
  
  console.log('✅ تم تنظيف البيانات القديمة بنجاح.');
  console.log('🚗 جاري إضافة ماركات وموديلات السيارات (مخصصة للسوق المحلي)...');

  let modelsCount = 0;
  for (const [brandName, models] of Object.entries(CARS)) {
    const brand = await prisma.carBrand.create({
      data: { name: brandName },
    });

    await prisma.carModel.createMany({
      data: models.map((name) => ({ brandId: brand.id, name })),
    });
    modelsCount += models.length;
  }

  console.log(`🎉 تم بنجاح: ${Object.keys(CARS).length} ماركة، و ${modelsCount} موديل جديد ونظيف.`);
}