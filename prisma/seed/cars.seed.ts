import { CarClass, PrismaClient } from '@prisma/client';

type Groups = Partial<Record<CarClass, string[]>>;

const CAR_BODY_TYPES: Record<string, Groups> = {
  Hyundai: {
    sedan: ['Avante', 'Elantra', 'Accent', 'Verna', 'Sonata', 'Azera', 'Grandeur', 'Genesis'],
    hatchback: ['Accent', 'Pride', 'Atos', 'Getz', 'i10', 'i20', 'i30'],
    coupe: ['Veloster', 'Genesis'],
    suv: ['Tucson', 'Santa Fe', 'Veracruz', 'Creta'],
    van: ['Matrix', 'H1'],
    pickup: ['H100', 'Porter'],
  },
  Kia: {
    sedan: ['Rio', 'Cerato', 'Forte', 'Optima', 'K5', 'Cadenza', 'K7', 'Sephia', 'Shuma', 'Spectra', 'Pride'],
    hatchback: ['Rio', 'Cerato', 'Forte', 'Picanto', 'Morning', 'Soul', 'Shuma', 'Spectra', 'Pride'],
    coupe: ['Cerato Koup'],
    suv: ['Sportage', 'Sorento', 'Mohave'],
    van: ['Carens', 'Carnival', 'Pregio', 'Bongo'],
    pickup: ['K2700', 'Bongo', 'K4000'],
  },
  Toyota: {
    sedan: ['Corolla', 'Camry', 'Yaris', 'Avensis', 'Corona', 'Cressida', 'Carina', 'Aurion', 'Echo', 'Tercel'],
    hatchback: ['Corolla', 'Yaris', 'Prius', 'Echo', 'Tercel', 'Starlet'],
    coupe: ['Celica'],
    suv: ['Land Cruiser', 'Prado', 'RAV4', 'Fortuner', 'FJ Cruiser'],
    pickup: ['Hilux'],
    van: ['Hiace'],
  },
  'Mercedes-Benz': {
    sedan: ['W123', 'W124', 'W140', 'W201 (190E)', 'W202 (C-Class)', 'W203 (C-Class)', 'W204 (C-Class)', 'W210 (E-Class)', 'W211 (E-Class)', 'W212 (E-Class)', 'W220 (S-Class)', 'W221 (S-Class)', 'C180', 'C200', 'C230', 'C300', 'E200', 'E230', 'E240', 'E300', 'E320', 'S320', 'S350', 'S500', 'S600'],
    suv: ['ML320', 'ML350'],
    coupe: ['CLK'],
    convertible: ['CLK', 'SLK'],
  },
  BMW: {
    sedan: ['E30 (3 Series)', 'E36 (3 Series)', 'E46 (3 Series)', 'E90 (3 Series)', 'F30 (3 Series)', 'E34 (5 Series)', 'E39 (5 Series)', 'E60 (5 Series)', 'F10 (5 Series)', 'E38 (7 Series)', 'E65 (7 Series)', '316i', '318i', '320i', '325i', '328i', '330i', '520i', '523i', '525i', '528i', '530i', '728i', '735i', '740i'],
    coupe: ['E30 (3 Series)', 'E36 (3 Series)', 'E46 (3 Series)'],
    suv: ['X3', 'X5', 'X6'],
    convertible: ['Z3', 'Z4'],
  },
  Volkswagen: {
    sedan: ['Bora', 'Jetta', 'Passat', 'Polo', 'Vento'],
    hatchback: ['Golf', 'Polo', 'Beetle', 'Parati', 'Pointer'],
    convertible: ['Beetle'],
    suv: ['Tiguan', 'Touareg'],
    van: ['Caddy', 'Transporter', 'Caravelle'],
  },
  Peugeot: {
    sedan: ['206 Sedan', '306', '405', '406', '407', '504', '505', 'Pars', 'Persia', 'RoA'],
    hatchback: ['206', '207', '306', '307', '308'],
    pickup: ['504'],
    van: ['Partner'],
  },
  Renault: {
    sedan: ['Logan', 'Symbol', 'Megane', 'Fluence', 'Clio', 'Safrane', 'Laguna', 'Renault 9', 'Renault 12', 'Renault 18', 'Renault 19', 'Renault 21'],
    hatchback: ['Megane', 'Clio', 'Sandero', 'Laguna', 'Renault 5', 'Renault 11', 'Renault 19'],
    suv: ['Duster'],
    van: ['Scenic', 'Kangoo'],
  },
  Honda: {
    sedan: ['Civic', 'Accord', 'City', 'Integra', 'Legend'],
    hatchback: ['Civic', 'Jazz', 'Fit'],
    coupe: ['Prelude', 'Integra'],
    suv: ['CR-V'],
    van: ['Odyssey'],
  },
  Nissan: {
    sedan: ['Sunny', 'Tiida', 'Sentra', 'Maxima', 'Altima'],
    hatchback: ['Tiida', 'Micra'],
    suv: ['Qashqai', 'X-Trail', 'Murano', 'Pathfinder', 'Patrol', 'Juke'],
    pickup: ['Navara', 'Datsun', 'Pickup'],
    van: ['Urvan'],
  },
  Mazda: {
    sedan: ['323', '626', '929', 'Mazda 3', 'Mazda 6'],
    hatchback: ['323', 'Mazda 2', 'Mazda 3'],
    suv: ['CX-7', 'CX-9'],
    van: ['MPV', 'Premacy'],
    pickup: ['B2200', 'B2500', 'T3500', 'T4000'],
  },
  Mitsubishi: {
    sedan: ['Lancer', 'Lancer EX', 'Galant', 'Carisma'],
    hatchback: ['Colt', 'Carisma'],
    suv: ['Pajero', 'Pajero iO', 'Outlander', 'Nativa'],
    pickup: ['L200', 'Sportero', 'Canter'],
    van: ['Space Wagon'],
  },
  Chevrolet: {
    sedan: ['Aveo', 'Optra', 'Cruze', 'Lacetti', 'Epica', 'Caprice', 'Lumina'],
    hatchback: ['Aveo', 'Lacetti', 'Spark'],
    coupe: ['Camaro'],
    convertible: ['Camaro'],
    suv: ['Captiva', 'Tahoe', 'Suburban', 'TrailBlazer'],
  },
  Daewoo: {
    sedan: ['Lanos', 'Nubira', 'Leganza', 'Cielo', 'Nexia', 'Espero', 'Racer'],
    hatchback: ['Lanos', 'Nexia', 'Racer', 'Matiz', 'Tico'],
    suv: ['Musso'],
    van: ['Damas'],
    pickup: ['Labo'],
  },
  Chery: {
    sedan: ['A11', 'Windcloud', 'A15', 'Cowin', 'A5', 'Fora', 'E5', 'A3', 'Eastar', 'Arrizo 3', 'Arrizo 5'],
    hatchback: ['QQ', 'A1', 'Kimo', 'A3', 'M11'],
    suv: ['Tiggo', 'Tiggo 3', 'Tiggo 5', 'Tiggo 7', 'Tiggo 8'],
  },
  Geely: {
    sedan: ['CK', 'Otaka', 'MK', 'Emgrand EC7', 'Emgrand EC8', 'FC', 'Vision'],
    hatchback: ['MK', 'Emgrand EC7', 'LC', 'Panda'],
    suv: ['Emgrand X7'],
  },
  BYD: {
    sedan: ['F3', 'G3', 'L3', 'F6'],
    hatchback: ['F0', 'Flyer'],
    suv: ['S6'],
  },
  'Iran Khodro': {
    sedan: ['Sham', 'Samand', 'Samand LX', 'Soren', 'Runna', 'Dena', 'Dena Plus'],
  },
  Saipa: {
    sedan: ['Saba', 'Pride 131', '132', 'Saina'],
    hatchback: ['141', 'Tiba', 'Quik'],
  },
  Skoda: {
    sedan: ['Octavia', 'Superb', 'Laura', 'Rapid'],
    hatchback: ['Octavia', 'Fabia', 'Felicia', 'Favorit', 'Rapid'],
    van: ['Roomster'],
  },
  Audi: {
    sedan: ['A4', 'A6', 'A8', '80', '90', '100'],
    hatchback: ['A3'],
    suv: ['Q5', 'Q7'],
    coupe: ['TT'],
    convertible: ['TT'],
  },
  Opel: {
    sedan: ['Vectra', 'Astra', 'Omega', 'Kadett', 'Ascona', 'Rekord'],
    hatchback: ['Vectra', 'Astra', 'Corsa', 'Kadett'],
    coupe: ['Tigra'],
    van: ['Zafira'],
  },
  Suzuki: {
    sedan: ['Baleno', 'Liana', 'SX4'],
    hatchback: ['Swift', 'Baleno', 'Liana', 'Alto', 'Maruti 800', 'Celerio', 'SX4'],
    suv: ['Vitara', 'Grand Vitara', 'Jimny', 'Samurai'],
    pickup: ['Carry'],
    van: ['Carry'],
  },
  Ford: {
    sedan: ['Focus', 'Mondeo', 'Fusion', 'Escort', 'Sierra', 'Crown Victoria'],
    hatchback: ['Focus', 'Fiesta', 'Mondeo', 'Escort', 'Sierra'],
    coupe: ['Mustang'],
    convertible: ['Mustang'],
    suv: ['Explorer', 'Edge', 'Escape', 'Expedition'],
    pickup: ['F-150', 'Ranger'],
  },
  Fiat: {
    sedan: ['Siena', 'Linea', 'Tipo', 'Tempra', 'Regata', '128', '131', '132', 'Shahin', 'Dogan'],
    hatchback: ['Palio', 'Punto', 'Uno', 'Tipo', '127'],
    van: ['Fiorino', 'Doblo'],
  },
  Lada: {
    sedan: ['2105', '2107', 'Riva', '2101', '2103', '2106', '21099', '110', 'Kalina', 'Priora', 'Granta', 'Vesta'],
    hatchback: ['Samara', '2108', '2109', '111', '112', 'Kalina', 'Priora', 'Granta'],
    suv: ['Niva'],
  },
  Subaru: {
    sedan: ['Impreza', 'Legacy', 'Leone'],
    hatchback: ['Impreza', 'Vivio'],
    suv: ['Forester', 'Outback'],
  },
  Citroen: {
    sedan: ['C4', 'C5', 'ZX', 'C-Elysee'],
    hatchback: ['C3', 'C4', 'Xsara', 'Saxo', 'ZX', 'Xantia'],
    van: ['Berlingo'],
  },
  SEAT: {
    sedan: ['Cordoba', 'Toledo'],
    hatchback: ['Ibiza', 'Leon'],
  },
  Lifan: {
    sedan: ['520', '620'],
    hatchback: ['320'],
    suv: ['X60'],
  },
  Hafei: { hatchback: ['Lobo', 'Saibao', 'Ruiyi'] },
  Brilliance: {
    sedan: ['Galena', 'FSV'],
    hatchback: ['FRV'],
    suv: ['V5'],
  },
  Zotye: {
    sedan: ['Z300'],
    hatchback: ['2008', 'Z100'],
    suv: ['5008', 'T600'],
  },
  FAW: {
    sedan: ['Besturn B50', 'Besturn B70'],
    hatchback: ['Vita'],
  },
  'Great Wall': {
    hatchback: ['Florid', 'Peri'],
    suv: ['Hover'],
    pickup: ['Wingle', 'Deer'],
  },
  JAC: {
    sedan: ['J3', 'J4', 'J5'],
    hatchback: ['J2', 'J3'],
    suv: ['S3', 'S5'],
  },
  Changan: {
    sedan: ['Eado'],
    hatchback: ['Benni'],
    suv: ['CS35', 'CS75'],
    van: ['Star'],
  },
  MG: {
    sedan: ['MG 5', 'MG 6'],
    hatchback: ['MG 6'],
    suv: ['ZS', 'RX5'],
  },
  DFSK: {
    pickup: ['K01'],
    van: ['K07', 'C37'],
    suv: ['Glory'],
  },
  Soueast: { sedan: ['Lioncel'] },
};

export async function seedCarBodyTypes(prisma: PrismaClient) {
  console.log('🧹 [1/3] جاري تنظيف بيانات السيارات القديمة من قاعدة البيانات...');
  
  // ⚠️ الترتيب مهم جداً لتجنب أخطاء Foreign Key:
  // 1. نحذف تفاصيل السيارات المرتبطة بالإعلانات أولاً (الإعلانات نفسها ستبقى، لكن بدون تفاصيل سيارة)
  await prisma.carDetail.deleteMany({});
  
  // 2. نحذف الموديلات
  await prisma.carModel.deleteMany({});
  
  // 3. نحذف الماركات
  await prisma.carBrand.deleteMany({});

  console.log('✅ تم تنظيف البيانات القديمة بنجاح.');
  console.log('🚙 [2/3] جاري إضافة ماركات وموديلات السيارات الجديدة...');

  let totalModels = 0;

  for (const [brandName, groups] of Object.entries(CAR_BODY_TYPES)) {
    // إنشاء الماركة (نستخدم create لأن الجدول فارغ الآن، وهو أسرع من upsert)
    const brand = await prisma.carBrand.create({
      data: { name: brandName },
    });

    // تجميع هياكل كل موديل (لضمان عدم تكرار نفس الهيكل للموديل الواحد)
    const byModel = new Map<string, CarClass[]>();
    for (const [type, models] of Object.entries(groups) as [CarClass, string[]][]) {
      for (const name of models) {
        const currentTypes = byModel.get(name) ?? [];
        if (!currentTypes.includes(type)) {
          currentTypes.push(type);
        }
        byModel.set(name, currentTypes);
      }
    }

    // تحضير البيانات للإدراج الجماعي (أسرع بكثير من الحلقات)
    const modelsToCreate = Array.from(byModel.entries()).map(([name, bodyTypes]) => ({
      brandId: brand.id,
      name,
      bodyTypes,
    }));

    // إدراج جميع الموديلات دفعة واحدة
    await prisma.carModel.createMany({
      data: modelsToCreate,
    });
    
    totalModels += modelsToCreate.length;
  }

  console.log(`🎉 [3/3] تمت العملية بنجاح: ${Object.keys(CAR_BODY_TYPES).length} ماركة، و ${totalModels} موديل ببيانات نظيفة 100%.`);
}