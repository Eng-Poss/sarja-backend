import { PrismaClient } from '@prisma/client';

// الأسماء بالإنجليزية كما في ملفك السابق. التقسيم بالتعليقات للتنظيم فقط
const CARS: Record<string, string[]> = {
  // ===== كورية =====
  Daewoo: ['Tico', 'Damas', 'Labo', 'Matiz', 'Cielo', 'Nexia', 'Espero', 'Prince', 'Racer', 'Lanos', 'Sens', 'Nubira', 'Leganza', 'Lacetti', 'Kalos', 'Tacuma', 'Magnus', 'Musso'],
  Hyundai: ['Pony', 'Excel', 'Accent', 'Elantra', 'Sonata', 'Getz', 'Atos', 'Matrix', 'Coupe', 'Trajet', 'Azera', 'Grandeur', 'Genesis', 'Veloster', 'Verna', 'i10', 'i20', 'i30', 'i40', 'ix35', 'Tucson', 'Santa Fe', 'Terracan', 'Galloper', 'Creta', 'Kona', 'Venue', 'Palisade', 'Starex', 'H1', 'Porter'],
  Kia: ['Pride', 'Sephia', 'Shuma', 'Spectra', 'Rio', 'Cerato', 'Forte', 'Picanto', 'Optima', 'Magentis', 'K3', 'K5', 'K900', 'Cadenza', 'Stinger', 'Sportage', 'Sorento', 'Mohave', 'Seltos', 'Soul', 'Niro', 'Carens', 'Carnival', 'Sedona', 'Bongo', 'Besta'],
  SsangYong: ['Musso', 'Korando', 'Rexton', 'Actyon', 'Kyron', 'Rodius', 'Tivoli', 'Istana', 'Chairman'],
  Genesis: ['G70', 'G80', 'G90', 'GV70', 'GV80'],

  // ===== يابانية =====
  Toyota: ['Corolla', 'Corona', 'Carina', 'Camry', 'Crown', 'Cressida', 'Mark II', 'Avensis', 'Avalon', 'Tercel', 'Starlet', 'Yaris', 'Auris', 'Aygo', 'Echo', 'Celica', 'Supra', 'Prius', 'RAV4', 'C-HR', 'Fortuner', 'Rush', 'Highlander', '4Runner', 'Prado', 'Land Cruiser', 'FJ Cruiser', 'Sequoia', 'Hilux', 'Tacoma', 'Tundra', 'Hiace', 'Coaster', 'Previa', 'Sienna', 'Innova', 'Dyna'],
  Nissan: ['Sunny', 'Almera', 'Sentra', 'Tiida', 'Pulsar', 'Primera', 'Bluebird', 'Micra', 'Note', 'Maxima', 'Altima', 'Teana', 'Cefiro', 'Skyline', 'Juke', 'Qashqai', 'X-Trail', 'Murano', 'Pathfinder', 'Terrano', 'Patrol', 'Armada', 'Kicks', 'Navara', 'Pickup', '350Z', '370Z'],
  Mitsubishi: ['Colt', 'Lancer', 'Lancer Evolution', 'Galant', 'Sigma', 'Mirage', 'Attrage', 'Carisma', 'Space Star', 'Space Wagon', 'Eclipse', 'Outlander', 'ASX', 'Pajero', 'Montero', 'L200', 'Triton', 'Pickup', 'L300', 'Canter', 'Delica'],
  Suzuki: ['Alto', 'Swift', 'Baleno', 'Ignis', 'Liana', 'SX4', 'Splash', 'Celerio', 'Dzire', 'Kizashi', 'Wagon R', 'Cultus', 'Vitara', 'Grand Vitara', 'S-Cross', 'Jimny', 'Samurai', 'Ertiga', 'Carry'],
  Mazda: ['121', '323', '626', '929', 'Mazda2', 'Mazda3', 'Mazda5', 'Mazda6', 'Demio', 'Familia', 'Protege', 'Atenza', 'Axela', 'Xedos 6', 'Millenia', 'Premacy', 'MPV', 'Tribute', 'CX-3', 'CX-30', 'CX-5', 'CX-7', 'CX-9', 'MX-5', 'RX-7', 'RX-8', 'BT-50', 'Pickup'],
  Honda: ['Civic', 'Accord', 'City', 'Jazz', 'Fit', 'Prelude', 'Integra', 'Legend', 'Concerto', 'Stream', 'Insight', 'S2000', 'CR-V', 'HR-V', 'Element', 'Pilot', 'Odyssey', 'Shuttle', 'Ridgeline'],
  Daihatsu: ['Charade', 'Cuore', 'Applause', 'Feroza', 'Terios', 'Sirion', 'Materia', 'YRV', 'Move', 'Mira', 'Rocky', 'Gran Move', 'Copen', 'Hijet'],
  Isuzu: ['Gemini', 'Impulse', 'Trooper', 'Bighorn', 'Rodeo', 'Amigo', 'D-Max', 'MU-X', 'Pickup', 'NPR', 'Elf'],
  Subaru: ['Justy', 'Vivio', 'Leone', 'Impreza', 'Legacy', 'Outback', 'Forester', 'XV', 'Tribeca', 'WRX', 'BRZ', 'SVX', 'Baja'],
  Lexus: ['IS', 'ES', 'GS', 'LS', 'CT', 'RC', 'SC', 'LC', 'UX', 'NX', 'RX', 'GX', 'LX'],
  Infiniti: ['G35', 'G37', 'M35', 'FX35', 'Q30', 'Q50', 'Q60', 'Q70', 'QX50', 'QX60', 'QX70', 'QX80'],

  // ===== ألمانية =====
  'Mercedes-Benz': ['190', '200', '220', '230', '240', '250', '280', '300', '320', '500', 'A-Class', 'B-Class', 'C-Class', 'E-Class', 'S-Class', 'CLA', 'CLK', 'CLS', 'SLK', 'SL', 'SLC', 'GLA', 'GLB', 'GLC', 'GLE', 'GLK', 'GLS', 'ML', 'GL', 'G-Class', 'R-Class', 'V-Class', 'Vito', 'Viano', 'Sprinter', 'Citan'],
  BMW: ['1 Series', '2 Series', '3 Series', '4 Series', '5 Series', '6 Series', '7 Series', '8 Series', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'Z3', 'Z4', 'M3', 'M5', 'i3', 'i8'],
  Audi: ['80', '90', '100', '200', 'Coupe', 'Quattro', 'A1', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q2', 'Q3', 'Q5', 'Q7', 'Q8', 'TT', 'R8'],
  Volkswagen: ['Beetle', 'Golf', 'Jetta', 'Passat', 'Polo', 'Santana', 'Vento', 'Bora', 'Lupo', 'Derby', 'Scirocco', 'Corrado', 'CC', 'Eos', 'Arteon', 'Phaeton', 'Up', 'Caddy', 'Touran', 'Sharan', 'Tiguan', 'Touareg', 'T-Roc', 'T-Cross', 'Transporter', 'Multivan', 'Amarok'],
  Opel: ['Kadett', 'Ascona', 'Rekord', 'Omega', 'Senator', 'Manta', 'Calibra', 'Astra', 'Corsa', 'Vectra', 'Tigra', 'Agila', 'Signum', 'Insignia', 'Zafira', 'Meriva', 'Mokka', 'Antara', 'Frontera', 'Monterey', 'Combo', 'Vivaro'],
  Porsche: ['911', '928', '944', '968', 'Boxster', 'Cayman', 'Cayenne', 'Macan', 'Panamera', 'Taycan'],
  Smart: ['Fortwo', 'Forfour', 'Roadster'],
  Mini: ['Cooper', 'One', 'Clubman', 'Countryman', 'Paceman', 'Coupe'],

  // ===== فرنسية =====
  Peugeot: ['104', '106', '107', '205', '206', '207', '208', '301', '304', '305', '306', '307', '308', '309', '404', '405', '406', '407', '504', '505', '508', '2008', '3008', '5008', 'RCZ', 'Partner', 'Expert', 'Boxer'],
  Renault: ['R4', 'R5', 'R9', 'R11', 'R12', 'R18', 'R19', 'R21', 'Express', 'Fuego', 'Clio', 'Symbol', 'Megane', 'Laguna', 'Safrane', 'Fluence', 'Talisman', 'Latitude', 'Logan', 'Sandero', 'Twingo', 'Scenic', 'Espace', 'Captur', 'Kadjar', 'Koleos', 'Duster', 'Kangoo', 'Trafic', 'Master'],
  Citroen: ['2CV', 'Dyane', 'GS', 'CX', 'BX', 'AX', 'Visa', 'ZX', 'Xantia', 'XM', 'Saxo', 'Xsara', 'C1', 'C2', 'C3', 'C4', 'C5', 'C-Elysee', 'DS3', 'Berlingo', 'Jumpy', 'Jumper'],

  // ===== إيطالية =====
  Fiat: ['124', '125', '126', '127', '128', '131', 'Uno', 'Tipo', 'Tempra', 'Regata', 'Ritmo', 'Panda', 'Punto', 'Palio', 'Siena', 'Albea', 'Bravo', 'Brava', 'Marea', 'Stilo', 'Linea', 'Croma', '500', 'Doblo', 'Strada', 'Ducato'],
  'Alfa Romeo': ['33', '75', '145', '146', '147', '155', '156', '159', '164', '166', 'GTV', 'Spider', 'Brera', 'MiTo', 'Giulietta', 'Giulia', 'Stelvio', '4C'],
  Lancia: ['Y10', 'Ypsilon', 'Delta', 'Dedra', 'Thema', 'Kappa', 'Lybra', 'Beta'],

  // ===== بريطانية =====
  'Land Rover': ['Defender', 'Discovery', 'Freelander', 'Range Rover', 'Range Rover Sport', 'Evoque', 'Velar'],
  Jaguar: ['XJ', 'XF', 'XE', 'XK', 'S-Type', 'X-Type', 'F-Type', 'F-Pace', 'E-Pace', 'E-Type'],
  Rover: ['Metro', 'Maestro', 'Montego', 'SD1', '25', '45', '75', '200', '400', '600', '800'],

  // ===== سويدية وتشيكية وإسبانية ورومانية =====
  Volvo: ['240', '340', '440', '460', '740', '850', '940', '960', 'C30', 'C70', 'S40', 'S60', 'S70', 'S80', 'S90', 'V40', 'V50', 'V60', 'V70', 'V90', 'XC60', 'XC70', 'XC90'],
  Saab: ['99', '900', '9000', '9-3', '9-5'],
  Skoda: ['105', '120', 'Favorit', 'Felicia', 'Fabia', 'Octavia', 'Superb', 'Rapid', 'Roomster', 'Yeti', 'Citigo', 'Kodiaq', 'Karoq', 'Kamiq', 'Scala'],
  Seat: ['Marbella', 'Ronda', 'Malaga', 'Ibiza', 'Cordoba', 'Toledo', 'Leon', 'Arosa', 'Altea', 'Alhambra', 'Exeo', 'Ateca', 'Arona', 'Tarraco'],
  Dacia: ['1300', '1310', 'Logan', 'Sandero', 'Duster', 'Lodgy', 'Dokker', 'Spring'],

  // ===== روسية وشرق أوروبية =====
  Lada: ['2105', '2106', '2107', '2108', '2109', '2110', '2112', 'Niva', 'Samara', 'Kalina', 'Priora', 'Granta', 'Vesta', 'Largus'],
  Moskvitch: ['400', '402', '407', '408', '412', '2140', '2141', 'Aleko'],
  UAZ: ['452', '469', 'Hunter', 'Patriot', 'Pickup'],
  GAZ: ['66', 'Volga 21', 'Volga 24', '3110', 'Gazelle', 'Sobol'],
  Zastava: ['101', '128', '750', 'Yugo', 'Florida', 'Koral', 'Skala'],

  // ===== أمريكية =====
  Ford: ['Corcel', 'Escort', 'Orion', 'Fiesta', 'Focus', 'Mondeo', 'Sierra', 'Granada', 'Taurus', 'Crown Victoria', 'Fusion', 'Mustang', 'Explorer', 'Expedition', 'Edge', 'Escape', 'Kuga', 'EcoSport', 'Ranger', 'F-150', 'Transit', 'Pickup'],
  Chevrolet: ['Spark', 'Matiz', 'Aveo', 'Optra', 'Lacetti', 'Cruze', 'Cobalt', 'Epica', 'Evanda', 'Nubira', 'Cavalier', 'Lumina', 'Malibu', 'Impala', 'Caprice', 'Monte Carlo', 'Camaro', 'Corvette', 'Captiva', 'Equinox', 'Traverse', 'Trailblazer', 'Blazer', 'Tahoe', 'Suburban', 'Silverado'],
  Dodge: ['Neon', 'Stratus', 'Intrepid', 'Avenger', 'Caliber', 'Charger', 'Challenger', 'Magnum', 'Dart', 'Viper', 'Journey', 'Nitro', 'Durango', 'Caravan', 'Grand Caravan', 'Dakota', 'Ram'],
  Chrysler: ['LeBaron', 'Cirrus', 'Concorde', 'Sebring', 'Crossfire', 'PT Cruiser', '300', '300C', 'Voyager', 'Grand Voyager', 'Town & Country', 'Pacifica'],
  Jeep: ['CJ', 'Wrangler', 'Cherokee', 'Grand Cherokee', 'Wagoneer', 'Liberty', 'Commander', 'Patriot', 'Compass', 'Renegade', 'Gladiator'],
  Cadillac: ['DeVille', 'Seville', 'Eldorado', 'Fleetwood', 'Catera', 'CTS', 'STS', 'SRX', 'ATS', 'XT5', 'Escalade'],
  Lincoln: ['Town Car', 'Continental', 'Mark VIII', 'LS', 'MKZ', 'MKX', 'Navigator', 'Aviator'],
  GMC: ['Jimmy', 'Safari', 'Savana', 'Sierra', 'Canyon', 'Envoy', 'Terrain', 'Acadia', 'Yukon', 'Suburban'],
  Pontiac: ['Firebird', 'Trans Am', 'Grand Am', 'Grand Prix', 'Bonneville', 'Sunfire', 'Vibe'],
  Buick: ['LeSabre', 'Century', 'Regal', 'Park Avenue', 'Lucerne', 'Enclave'],
  Mercury: ['Cougar', 'Sable', 'Grand Marquis', 'Mountaineer', 'Marauder'],
  Hummer: ['H1', 'H2', 'H3'],
  Tesla: ['Model S', 'Model 3', 'Model X', 'Model Y', 'Cybertruck', 'Roadster'],

  // ===== صينية وأخرى =====
  Chery: ['QQ', 'Amulet', 'Eastar', 'A1', 'A3', 'A5', 'Cowin', 'Fulwin', 'E5', 'Arrizo 5', 'Tiggo', 'Tiggo 7', 'Tiggo 8', 'Karry'],
  Geely: ['CK', 'MK', 'Panda', 'Emgrand', 'Coolray', 'Atlas'],
  BYD: ['F0', 'F3', 'G3', 'S6', 'Qin', 'Song', 'Tang', 'Han', 'Yuan', 'Dolphin', 'Seal', 'Atto 3'],
  MG: ['MG3', 'MG5', 'MG6', '350', '550', 'GT', 'ZS', 'HS', 'RX5', '4'],
  'Great Wall': ['Safe', 'Deer', 'Florid', 'Voleex', 'Hover', 'Wingle', 'Poer'],
  Haval: ['H2', 'H6', 'H9', 'Jolion', 'Dargo'],
  JAC: ['J3', 'J4', 'J5', 'J6', 'S2', 'S3', 'S5', 'T6', 'T8', 'Refine'],
  Changan: ['Alsvin', 'Eado', 'CS35', 'CS75', 'Hunter', 'Raeton'],
  Lifan: ['320', '520', '620', 'Solano', 'X60'],
  Proton: ['Saga', 'Wira', 'Persona', 'Waja', 'Gen-2', 'Satria', 'Preve', 'Exora', 'X70'],
};

export async function seedCars(prisma: PrismaClient) {
  console.log('🚗 جاري إضافة ماركات وموديلات السيارات (قديمة وجديدة)...');

  let modelsCount = 0;
  for (const [brandName, models] of Object.entries(CARS)) {
    const brand = await prisma.carBrand.upsert({
      where: { name: brandName },
      update: {},
      create: { name: brandName },
    });

    // لا يكرّر الموديلات الموجودة، ولا يمس ما أضافه الأدمن
    await prisma.carModel.createMany({
      data: models.map((name) => ({ brandId: brand.id, name })),
      skipDuplicates: true,
    });
    modelsCount += models.length;
  }

  console.log(`✅ تم: ${Object.keys(CARS).length} ماركة، ${modelsCount} موديل`);
}