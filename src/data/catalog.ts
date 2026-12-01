import type {
  Category,
  EuShoeSize,
  ProductVariant,
  ProductWithVariants,
} from '@/types/catalog';

interface ColorwaySpec {
  readonly codeSuffix: string;
  readonly color_tr: string;
  readonly color_en: string;
  readonly color_code: string;
  readonly images: readonly string[];
  readonly sizes: readonly EuShoeSize[];
  readonly stockPattern: readonly number[];
  readonly priceOverride?: number | null;
}

interface ProductBlueprint {
  readonly id: string;
  readonly category_id: string;
  readonly skuPrefix: string;
  readonly name_tr: string;
  readonly name_en: string;
  readonly slug_tr: string;
  readonly slug_en: string;
  readonly description_tr: string;
  readonly description_en: string;
  readonly material_tr: string;
  readonly material_en: string;
  readonly purchase_price: number;
  readonly base_price: number;
  readonly discount_price: number | null;
  readonly is_bestseller: boolean;
  readonly created_at: string;
  readonly colorways: readonly ColorwaySpec[];
}

const MENS_SIZES: readonly EuShoeSize[] = ['40', '41', '42', '43', '44', '45'];
const WOMENS_SIZES: readonly EuShoeSize[] = ['36', '37', '38', '39', '40', '41'];
const UNISEX_SNEAKER_SIZES: readonly EuShoeSize[] = [
  '37',
  '38',
  '39',
  '40',
  '41',
  '42',
  '43',
  '44',
];

const CAT_ERKEK = '11111111-1111-4111-8111-111111111101';
const CAT_KADIN = '11111111-1111-4111-8111-111111111102';
const CAT_SNEAKER = '11111111-1111-4111-8111-111111111103';

const PRODUCT_BLUEPRINTS: readonly ProductBlueprint[] = [
  // ==========================================
  // 1. ERKEK AYAKKABI (7 Models)
  // ==========================================
  {
    id: '22222222-2222-4222-8222-222222222101',
    category_id: CAT_ERKEK,
    skuPrefix: 'KVK-ERK-OXF01',
    name_tr: 'Galata Kapaklı Oxford',
    name_en: 'Galata Cap-Toe Oxford',
    slug_tr: 'galata-kapakli-oxford',
    slug_en: 'galata-cap-toe-oxford',
    description_tr:
      'Gedikpaşa atölyemizde Blake dikiş tekniğiyle üretilen klasik kapalı bağcıklı dana derisi Oxford.',
    description_en:
      'Classic closed-lacing full-grain calfskin Oxford crafted with Blake-stitched leather soles in our Istanbul workshop.',
    material_tr: 'Tam sırçalı dana derisi saya, bitkisel tabaklanmış kösele taban, nefes alan deri astar.',
    material_en: 'Full-grain calfskin upper, vegetable-tanned leather sole, breathable calf lining.',
    purchase_price: 1650,
    base_price: 3490,
    discount_price: null,
    is_bestseller: true,
    created_at: '2026-10-01T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'KNY',
        color_tr: 'Konyak',
        color_en: 'Cognac',
        color_code: '#9A5B2C',
        images: [
          '/images/products/oxford-cognac-1.webp',
          '/images/products/oxford-cognac-2.webp',
          '/images/products/oxford-cognac-3.webp',
        ],
        sizes: MENS_SIZES,
        stockPattern: [6, 8, 5, 2, 4, 0],
      },
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: [
          '/images/products/oxford-black-1.webp',
          '/images/products/oxford-black-2.webp',
        ],
        sizes: MENS_SIZES,
        stockPattern: [4, 7, 9, 5, 1, 3],
      },
      {
        codeSuffix: 'ESP',
        color_tr: 'Espresso Kahve',
        color_en: 'Espresso',
        color_code: '#4A3224',
        images: [
          '/images/products/oxford-espresso-1.webp',
          '/images/products/oxford-espresso-2.webp',
        ],
        sizes: MENS_SIZES,
        stockPattern: [2, 5, 6, 4, 0, 2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222102',
    category_id: CAT_ERKEK,
    skuPrefix: 'KVK-ERK-DRB02',
    name_tr: 'Karaköy Pütürlü Derby',
    name_en: 'Karaköy Pebbled Derby',
    slug_tr: 'karakoy-puturlu-derby',
    slug_en: 'karakoy-pebbled-derby',
    description_tr:
      'Yağmurlu İstanbul sokakları için fırtına dikişli, kaymaz kauçuk tabanlı pütürlü dana derisi Derby.',
    description_en:
      'Storm-welted pebbled grain calfskin Derby set on an all-weather commando lug sole.',
    material_tr: 'Pütürlü tam sırça deri, 360° fırtına dikişi, dayanıklı hafif kauçuk taban.',
    material_en: 'Pebble-grain calfskin, 360° storm welt, lightweight lugged rubber outsole.',
    purchase_price: 1750,
    base_price: 3690,
    discount_price: 3290,
    is_bestseller: true,
    created_at: '2026-10-05T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'CVZ',
        color_tr: 'Ceviz Kahve',
        color_en: 'Walnut',
        color_code: '#6B4226',
        images: [
          '/images/products/derby-walnut-1.webp',
          '/images/products/derby-walnut-2.webp',
        ],
        sizes: MENS_SIZES,
        stockPattern: [5, 2, 7, 6, 3, 1],
      },
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: ['/images/products/derby-black-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [3, 4, 0, 5, 4, 2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222103',
    category_id: CAT_ERKEK,
    skuPrefix: 'KVK-ERK-CHL03',
    name_tr: 'Taksim Deri Chelsea Bot',
    name_en: 'Taksim Pull-Up Chelsea Boot',
    slug_tr: 'taksim-deri-chelsea-bot',
    slug_en: 'taksim-pull-up-chelsea-boot',
    description_tr:
      'Tek parça yağlı pull-up deriden şekillendirilen, dokuma yan lastikli ve katmanlı ökçeli Chelsea bot.',
    description_en:
      'Whole-cut pull-up leather Chelsea boot finished with heavy-duty elastic gussets and stacked leather heel.',
    material_tr: 'Yağlı pull-up dana derisi, pamuk dokuma yan lastik, katmanlı kösele ökçe.',
    material_en: 'Oiled pull-up calfskin, woven cotton side gussets, stacked leather heel.',
    purchase_price: 1950,
    base_price: 4190,
    discount_price: null,
    is_bestseller: true,
    created_at: '2026-10-09T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'ESP',
        color_tr: 'Espresso Kahve',
        color_en: 'Espresso',
        color_code: '#3E2B22',
        images: [
          '/images/products/chelsea-espresso-1.webp',
          '/images/products/chelsea-espresso-2.webp',
        ],
        sizes: MENS_SIZES,
        stockPattern: [4, 6, 8, 2, 5, 0],
      },
      {
        codeSuffix: 'KNY',
        color_tr: 'Konyak',
        color_en: 'Cognac',
        color_code: '#9A5B2C',
        images: ['/images/products/chelsea-cognac-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [3, 5, 2, 4, 3, 1],
      },
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: ['/images/products/chelsea-black-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [5, 7, 6, 4, 2, 3],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222104',
    category_id: CAT_ERKEK,
    skuPrefix: 'KVK-ERK-LFR04',
    name_tr: 'Nişantaşı Klasik Penny Loafer',
    name_en: 'Nişantaşı Handsewn Penny Loafer',
    slug_tr: 'nisantasi-klasik-penny-loafer',
    slug_en: 'nisantasi-handsewn-penny-loafer',
    description_tr:
      'El dikişli burun formu ve esnek kösele tabanıyla dört mevsim konfor sunan klasik mokasen.',
    description_en:
      'Hand-stitched apron penny loafer crafted on a supple Blake-stitched leather sole.',
    material_tr: 'Parlatılmış dana derisi, yumuşak dana astar, kösele taban.',
    material_en: 'Burnished calfskin, supple glove-leather lining, leather outsole.',
    purchase_price: 1550,
    base_price: 3290,
    discount_price: null,
    is_bestseller: true,
    created_at: '2026-10-12T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'ESP',
        color_tr: 'Espresso Kahve',
        color_en: 'Espresso',
        color_code: '#4A3224',
        images: [
          '/images/products/mloafer-espresso-1.webp',
          '/images/products/mloafer-espresso-2.webp',
        ],
        sizes: MENS_SIZES,
        stockPattern: [7, 5, 4, 1, 3, 0],
      },
      {
        codeSuffix: 'KNY',
        color_tr: 'Konyak',
        color_en: 'Cognac',
        color_code: '#9A5B2C',
        images: ['/images/products/mloafer-cognac-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [4, 6, 5, 3, 2, 2],
      },
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: ['/images/products/mloafer-black-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [6, 4, 8, 5, 4, 1],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222105',
    category_id: CAT_ERKEK,
    skuPrefix: 'KVK-ERK-DRB05',
    name_tr: 'Beyoğlu Split-Toe Derby',
    name_en: 'Beyoğlu Split-Toe Derby',
    slug_tr: 'beyoglu-split-toe-derby',
    slug_en: 'beyoglu-split-toe-derby',
    description_tr:
      'Özel saraç el dikişli burun hattı ve rahat kalıbıyla işten hafta sonuna uyumlu Derby.',
    description_en:
      'Hand-sewn apron split-toe Derby pairing refined tailoring with relaxed weekday comfort.',
    material_tr: 'Doğal konyak dana derisi, kösele ara taban, doğal kauçuk topuk.',
    material_en: 'Natural cognac calfskin, leather midsole, stacked heel with rubber top-lift.',
    purchase_price: 1680,
    base_price: 3590,
    discount_price: 3190,
    is_bestseller: false,
    created_at: '2026-10-16T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'KNY',
        color_tr: 'Konyak',
        color_en: 'Cognac',
        color_code: '#9A5B2C',
        images: ['/images/products/derby-cognac-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [3, 5, 6, 4, 2, 1],
      },
      {
        codeSuffix: 'CVZ',
        color_tr: 'Ceviz Kahve',
        color_en: 'Walnut',
        color_code: '#6B4226',
        images: ['/images/products/derby-walnut-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [4, 2, 5, 3, 0, 2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222106',
    category_id: CAT_ERKEK,
    skuPrefix: 'KVK-ERK-OXF06',
    name_tr: 'İstiklal Tören Oxford',
    name_en: 'İstiklal Formal Wholecut Oxford',
    slug_tr: 'istiklal-toren-oxford',
    slug_en: 'istiklal-formal-oxford',
    description_tr:
      'Resmi davetler ve takım elbise kombinleri için ipeksi mat siyah kutu dana derisinden Oxford.',
    description_en:
      'Sleek matte box-calfskin Oxford engineered for black-tie evenings and tailored suiting.',
    material_tr: 'Siyah kutu dana derisi, kapalı kanal kösele taban.',
    material_en: 'Black box-calfskin upper, closed-channel leather outsole.',
    purchase_price: 1720,
    base_price: 3790,
    discount_price: null,
    is_bestseller: false,
    created_at: '2026-10-20T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: [
          '/images/products/oxford-black-1.webp',
          '/images/products/oxford-black-2.webp',
        ],
        sizes: MENS_SIZES,
        stockPattern: [5, 4, 7, 6, 2, 3],
      },
      {
        codeSuffix: 'ESP',
        color_tr: 'Espresso Kahve',
        color_en: 'Espresso',
        color_code: '#4A3224',
        images: ['/images/products/oxford-espresso-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [2, 3, 4, 2, 1, 0],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222107',
    category_id: CAT_ERKEK,
    skuPrefix: 'KVK-ERK-LFR07',
    name_tr: 'Cihangir Günlük Mokasen',
    name_en: 'Cihangir Everyday Loafer',
    slug_tr: 'cihangir-gunluk-mokasen',
    slug_en: 'cihangir-everyday-loafer',
    description_tr:
      'Hafif ve astarsız esnek yapısıyla günlük şehir yürüyüşleri için üretilen atölye mokasen.',
    description_en:
      'Lightweight, unlined flexible slip-on loafer designed for effortless daily city wear.',
    material_tr: 'Yumuşatılmış dana derisi, hafıza süngerli iç taban.',
    material_en: 'Tumbled calfskin upper, cushioned ergonomic footbed.',
    purchase_price: 320,
    base_price: 690,
    discount_price: null,
    is_bestseller: false,
    created_at: '2026-10-22T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'KNY',
        color_tr: 'Konyak',
        color_en: 'Cognac',
        color_code: '#9A5B2C',
        images: ['/images/products/mloafer-cognac-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [6, 8, 9, 4, 2, 0],
      },
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: ['/images/products/mloafer-black-1.webp'],
        sizes: MENS_SIZES,
        stockPattern: [4, 5, 6, 3, 1, 2],
      },
    ],
  },

  // ==========================================
  // 2. KADIN AYAKKABI (7 Models)
  // ==========================================
  {
    id: '22222222-2222-4222-8222-222222222201',
    category_id: CAT_KADIN,
    skuPrefix: 'KVK-KDN-LFR01',
    name_tr: 'Pera Yumuşak Deri Loafer',
    name_en: 'Pera Soft Lambskin Loafer',
    slug_tr: 'pera-yumusak-deri-loafer',
    slug_en: 'pera-soft-lambskin-loafer',
    description_tr:
      'Badem burun formu ve tereyağı yumuşaklığındaki kuzu derisiyle ayağı saran zarif loafer.',
    description_en:
      'Almond-toe minimalist loafer sculpted in buttery glove lambskin with a slim leather sole.',
    material_tr: 'Hakiki kuzu derisi saya, ortopedik deri iç taban, 1.5 cm alçak ahşap ökçe.',
    material_en: 'Supple lambskin upper, cushioned leather insole, 1.5 cm stacked heel.',
    purchase_price: 1380,
    base_price: 2890,
    discount_price: null,
    is_bestseller: true,
    created_at: '2026-10-03T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi Krem',
        color_en: 'Ivory Cream',
        color_code: '#E6DEC8',
        images: [
          '/images/products/wloafer-ivory-1.webp',
          '/images/products/wloafer-ivory-2.webp',
        ],
        sizes: WOMENS_SIZES,
        stockPattern: [5, 7, 4, 2, 6, 0],
      },
      {
        codeSuffix: 'BRD',
        color_tr: 'Bordo',
        color_en: 'Oxblood Burgundy',
        color_code: '#5C1E24',
        images: [
          '/images/products/wloafer-bordo-1.webp',
          '/images/products/wloafer-bordo-2.webp',
        ],
        sizes: WOMENS_SIZES,
        stockPattern: [4, 6, 8, 3, 1, 2],
      },
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: ['/images/products/wloafer-black-1.webp'],
        sizes: WOMENS_SIZES,
        stockPattern: [6, 5, 7, 4, 3, 2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    category_id: CAT_KADIN,
    skuPrefix: 'KVK-KDN-BOT02',
    name_tr: 'Kuruçeşme Süet Topuklu Bot',
    name_en: 'Kuruçeşme Suede Block Boot',
    slug_tr: 'kurucesme-suet-topuklu-bot',
    slug_en: 'kurucesme-suede-block-boot',
    description_tr:
      'Su itici kadife süet ve gün boyu denge sağlayan 4 cm mimari blok topuklu bilek bot.',
    description_en:
      'Water-repellent velvety suede ankle boot grounded on an architectural 4 cm stacked block heel.',
    material_tr: 'Su itici dana süet, tam deri astar, yan fermuarlı rahat giyim.',
    material_en: 'Water-repellent calf suede, full leather lining, concealed medial zip.',
    purchase_price: 1620,
    base_price: 3590,
    discount_price: 3190,
    is_bestseller: true,
    created_at: '2026-10-06T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'KUM',
        color_tr: 'Kumlu Bej',
        color_en: 'Warm Sand',
        color_code: '#C4AF92',
        images: [
          '/images/products/wboot-sand-1.webp',
          '/images/products/wboot-sand-2.webp',
        ],
        sizes: WOMENS_SIZES,
        stockPattern: [3, 6, 5, 2, 4, 0],
      },
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: [
          '/images/products/wboot-black-1.webp',
          '/images/products/wboot-black-2.webp',
        ],
        sizes: WOMENS_SIZES,
        stockPattern: [5, 8, 6, 4, 2, 1],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    category_id: CAT_KADIN,
    skuPrefix: 'KVK-KDN-LFR03',
    name_tr: 'Bebek Parlak Bordo Loafer',
    name_en: 'Bebek Glazed Penny Loafer',
    slug_tr: 'bebek-parlak-bordo-loafer',
    slug_en: 'bebek-glazed-penny-loafer',
    description_tr:
      'Derin vişne-bordo tonu ve el cilalı dana derisiyle ofis stilinin odak noktası.',
    description_en:
      'Deep oxblood-burgundy glazed calfskin loafer tailored for structured office dressing.',
    material_tr: 'Cilalı dana derisi, kösele-kauçuk hibrit taban.',
    material_en: 'Glazed calfskin, leather-rubber hybrid outsole.',
    purchase_price: 1420,
    base_price: 2990,
    discount_price: null,
    is_bestseller: true,
    created_at: '2026-10-10T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'BRD',
        color_tr: 'Bordo',
        color_en: 'Oxblood Burgundy',
        color_code: '#5C1E24',
        images: [
          '/images/products/wloafer-bordo-1.webp',
          '/images/products/wloafer-bordo-2.webp',
        ],
        sizes: WOMENS_SIZES,
        stockPattern: [4, 7, 5, 1, 3, 2],
      },
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi Krem',
        color_en: 'Ivory Cream',
        color_code: '#E6DEC8',
        images: ['/images/products/wloafer-ivory-1.webp'],
        sizes: WOMENS_SIZES,
        stockPattern: [3, 5, 4, 2, 0, 1],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    category_id: CAT_KADIN,
    skuPrefix: 'KVK-KDN-BOT04',
    name_tr: 'Etiler Siyah Deri Bilek Bot',
    name_en: 'Etiler Matte Calf Ankle Boot',
    slug_tr: 'etiler-siyah-deri-bilek-bot',
    slug_en: 'etiler-matte-calf-ankle-boot',
    description_tr:
      'Kusursuz dikiş hatlarına sahip mat siyah dana derisi bilek bot. Kış gardırobunun temel parçası.',
    description_en:
      'Clean-lined matte black calfskin ankle boot built as a cold-weather wardrobe cornerstone.',
    material_tr: 'Mat siyah dana derisi, ısı yalıtımlı ince deri astar.',
    material_en: 'Matte black calfskin, fine leather-lined interior, 4 cm heel.',
    purchase_price: 1650,
    base_price: 3690,
    discount_price: null,
    is_bestseller: false,
    created_at: '2026-10-14T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: [
          '/images/products/wboot-black-1.webp',
          '/images/products/wboot-black-2.webp',
        ],
        sizes: WOMENS_SIZES,
        stockPattern: [6, 5, 7, 3, 2, 0],
      },
      {
        codeSuffix: 'KUM',
        color_tr: 'Kumlu Bej',
        color_en: 'Warm Sand',
        color_code: '#C4AF92',
        images: ['/images/products/wboot-sand-1.webp'],
        sizes: WOMENS_SIZES,
        stockPattern: [2, 4, 5, 3, 1, 2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    category_id: CAT_KADIN,
    skuPrefix: 'KVK-KDN-LFR05',
    name_tr: 'Teşvikiye Minimalist Siyah Loafer',
    name_en: 'Teşvikiye Noir Leather Loafer',
    slug_tr: 'tesvikiye-minimalist-siyah-loafer',
    slug_en: 'tesvikiye-noir-leather-loafer',
    description_tr:
      'İnce şerit detayı ve yumuşak arka bilek yapısıyla basılarak da giyilebilen modern siyah loafer.',
    description_en:
      'Minimalist black calfskin loafer with collapsible heel counter for versatile all-day comfort.',
    material_tr: 'Siyah dana derisi, ekstra esnek kösele taban.',
    material_en: 'Black calfskin, ultra-flexible leather sole.',
    purchase_price: 1350,
    base_price: 2790,
    discount_price: 2490,
    is_bestseller: false,
    created_at: '2026-10-18T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: ['/images/products/wloafer-black-1.webp'],
        sizes: WOMENS_SIZES,
        stockPattern: [5, 6, 4, 2, 3, 1],
      },
      {
        codeSuffix: 'BRD',
        color_tr: 'Bordo',
        color_en: 'Oxblood Burgundy',
        color_code: '#5C1E24',
        images: ['/images/products/wloafer-bordo-1.webp'],
        sizes: WOMENS_SIZES,
        stockPattern: [3, 4, 5, 2, 0, 2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    category_id: CAT_KADIN,
    skuPrefix: 'KVK-KDN-BOT06',
    name_tr: 'Arnavutköy Süet Kısa Bot',
    name_en: 'Arnavutköy Mid-Calf Suede Boot',
    slug_tr: 'arnavutkoy-suet-kisa-bot',
    slug_en: 'arnavutkoy-mid-calf-suede-boot',
    description_tr:
      'Sonbahar ve ilkbahar geçişlerinde triko elbiselerle kusursuz uyum sağlayan kum rengi süet bot.',
    description_en:
      'Transitional warm sand suede ankle boot designed to pair effortlessly with knitwear and denim.',
    material_tr: 'İnce kadife dana süet, yastıklı iç taban.',
    material_en: 'Fine velvety calf suede, padded ergonomic insole.',
    purchase_price: 1580,
    base_price: 3390,
    discount_price: null,
    is_bestseller: false,
    created_at: '2026-10-21T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'KUM',
        color_tr: 'Kumlu Bej',
        color_en: 'Warm Sand',
        color_code: '#C4AF92',
        images: [
          '/images/products/wboot-sand-1.webp',
          '/images/products/wboot-sand-2.webp',
        ],
        sizes: WOMENS_SIZES,
        stockPattern: [4, 5, 3, 2, 1, 2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222207',
    category_id: CAT_KADIN,
    skuPrefix: 'KVK-KDN-LFR07',
    name_tr: 'Suadiye İnce Babet Loafer',
    name_en: 'Suadiye Soft Travel Flat',
    slug_tr: 'suadiye-ince-babet-loafer',
    slug_en: 'suadiye-soft-travel-flat',
    description_tr:
      'Çantada kolay taşınabilen, ultra hafif katlanabilir seyahat ve ofis babeti.',
    description_en:
      'Ultra-light foldable travel flat crafted in soft cream leather for effortless everyday wear.',
    material_tr: 'Yumuşak kuzu derisi, esnek kauçuk ince taban.',
    material_en: 'Soft lambskin upper, flexible thin rubber sole.',
    purchase_price: 300,
    base_price: 649,
    discount_price: null,
    is_bestseller: false,
    created_at: '2026-10-24T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi Krem',
        color_en: 'Ivory Cream',
        color_code: '#E6DEC8',
        images: ['/images/products/wloafer-ivory-1.webp'],
        sizes: WOMENS_SIZES,
        stockPattern: [5, 8, 6, 4, 2, 0],
      },
      {
        codeSuffix: 'SYH',
        color_tr: 'Siyah',
        color_en: 'Black',
        color_code: '#1A1918',
        images: ['/images/products/wloafer-black-1.webp'],
        sizes: WOMENS_SIZES,
        stockPattern: [4, 6, 5, 3, 2, 1],
      },
    ],
  },

  // ==========================================
  // 3. SNEAKER & SPOR (7 Models)
  // ==========================================
  {
    id: '22222222-2222-4222-8222-222222222301',
    category_id: CAT_SNEAKER,
    skuPrefix: 'KVK-SNK-CRT01',
    name_tr: 'Cadde Minimalist Deri Sneaker',
    name_en: 'Cadde Minimalist Court Sneaker',
    slug_tr: 'cadde-minimalist-deri-sneaker',
    slug_en: 'cadde-minimalist-court-sneaker',
    description_tr:
      'Margom-stili doğal kauçuk bal rengi tabanlı, dikişli tam sırçalı fildişi deri kort sneaker.',
    description_en:
      'Hand-stitched ivory full-grain leather court sneaker set on a natural honey-gum rubber cupsole.',
    material_tr: 'Tam sırça nappa deri saya, mumlu pamuk bağcık, doğal kauçuk taban.',
    material_en: 'Full-grain nappa leather upper, waxed cotton laces, natural gum cupsole.',
    purchase_price: 1280,
    base_price: 2790,
    discount_price: null,
    is_bestseller: true,
    created_at: '2026-10-02T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi / Bal Taban',
        color_en: 'Ivory / Gum',
        color_code: '#EDE8DC',
        images: [
          '/images/products/sneaker-ivory-1.webp',
          '/images/products/sneaker-ivory-2.webp',
          '/images/products/sneaker-ivory-3.webp',
        ],
        sizes: UNISEX_SNEAKER_SIZES,
        stockPattern: [5, 7, 9, 6, 8, 2, 4, 0],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222302',
    category_id: CAT_SNEAKER,
    skuPrefix: 'KVK-SNK-CRT02',
    name_tr: 'Bomonti Kort Deri Sneaker',
    name_en: 'Bomonti Atelier Leather Sneaker',
    slug_tr: 'bomonti-kort-deri-sneaker',
    slug_en: 'bomonti-atelier-leather-sneaker',
    description_tr:
      'Tamamen deri astarlı iç yapısı ve ortopedik çıkarılabilir iç tabanıyla gün boyu terletmeyen sneaker.',
    description_en:
      'All-leather lined court trainer featuring a breathable removable anatomical footbed.',
    material_tr: 'Yumuşak nappa deri, çıkarılabilir lateks iç taban, dikişli taban birleşimi.',
    material_en: 'Supple nappa leather, removable latex insole, sidewall-stitched cupsole.',
    purchase_price: 1320,
    base_price: 2890,
    discount_price: 2590,
    is_bestseller: true,
    created_at: '2026-10-08T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi / Bal Taban',
        color_en: 'Ivory / Gum',
        color_code: '#EDE8DC',
        images: [
          '/images/products/sneaker-ivory-2.webp',
          '/images/products/sneaker-ivory-1.webp',
        ],
        sizes: UNISEX_SNEAKER_SIZES,
        stockPattern: [4, 6, 8, 5, 7, 3, 1, 2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222303',
    category_id: CAT_SNEAKER,
    skuPrefix: 'KVK-SNK-CRT03',
    name_tr: 'Kalamış Gum Taban Sneaker',
    name_en: 'Kalamış Heritage Gum Sneaker',
    slug_tr: 'kalamis-gum-taban-sneaker',
    slug_en: 'kalamis-heritage-gum-sneaker',
    description_tr:
      'Klasik 70’ler tenis kortlarından ilham alan temiz hatlı fildişi sneaker.',
    description_en:
      'Low-profile 1970s tennis-inspired trainer cut in clean ivory calf leather.',
    material_tr: 'Nappa dana derisi, doğal bal kauçuk taban.',
    material_en: 'Calf nappa leather, natural honey-gum rubber sole.',
    purchase_price: 1240,
    base_price: 2690,
    discount_price: null,
    is_bestseller: false,
    created_at: '2026-10-13T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi / Bal Taban',
        color_en: 'Ivory / Gum',
        color_code: '#EDE8DC',
        images: [
          '/images/products/sneaker-ivory-3.webp',
          '/images/products/sneaker-ivory-1.webp',
        ],
        sizes: UNISEX_SNEAKER_SIZES,
        stockPattern: [3, 5, 4, 7, 6, 2, 0, 1],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222304',
    category_id: CAT_SNEAKER,
    skuPrefix: 'KVK-SNK-CRT04',
    name_tr: 'Fenerbahçe Şehir Sneaker',
    name_en: 'Fenerbahçe City Trainer',
    slug_tr: 'fenerbahce-sehir-sneaker',
    slug_en: 'fenerbahce-city-trainer',
    description_tr:
      'Darbelere karşı topuk destekli ve ekstra hafif tabanlı günlük şehir sneakerı.',
    description_en:
      'Daily city leather sneaker with reinforced heel counter and shock-absorbing cupsole.',
    material_tr: 'Tam sırça deri, yastıklı topuk bileziği.',
    material_en: 'Full-grain leather, padded Achilles collar.',
    purchase_price: 1290,
    base_price: 2790,
    discount_price: null,
    is_bestseller: false,
    created_at: '2026-10-15T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi / Bal Taban',
        color_en: 'Ivory / Gum',
        color_code: '#EDE8DC',
        images: ['/images/products/sneaker-ivory-1.webp'],
        sizes: UNISEX_SNEAKER_SIZES,
        stockPattern: [6, 5, 4, 8, 5, 2, 3, 1],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222305',
    category_id: CAT_SNEAKER,
    skuPrefix: 'KVK-SNK-CRT05',
    name_tr: 'Levent Takım Elbise Sneaker',
    name_en: 'Levent Tailored Leather Sneaker',
    slug_tr: 'levent-takim-elbise-sneaker',
    slug_en: 'levent-tailored-leather-sneaker',
    description_tr:
      'Logo ve dikiş karmaşasından arındırılmış, smart-casual takım elbiselerle uyumlu tasarım.',
    description_en:
      'Stripped-back minimalist leather trainer designed specifically to pair with tailored trousers.',
    material_tr: 'Pürüzsüz fildişi nappa deri, ince profil taban.',
    material_en: 'Smooth ivory nappa leather, low-profile cupsole.',
    purchase_price: 1350,
    base_price: 2990,
    discount_price: 2690,
    is_bestseller: false,
    created_at: '2026-10-19T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi / Bal Taban',
        color_en: 'Ivory / Gum',
        color_code: '#EDE8DC',
        images: [
          '/images/products/sneaker-ivory-2.webp',
          '/images/products/sneaker-ivory-3.webp',
        ],
        sizes: UNISEX_SNEAKER_SIZES,
        stockPattern: [4, 4, 6, 7, 5, 1, 2, 0],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222306',
    category_id: CAT_SNEAKER,
    skuPrefix: 'KVK-SNK-CRT06',
    name_tr: 'Maçka Yürüyüş Sneaker',
    name_en: 'Maçka Walkable Leather Sneaker',
    slug_tr: 'macka-yuruyus-sneaker',
    slug_en: 'macka-walkable-leather-sneaker',
    description_tr:
      'Uzun parkur yürüyüşlerinde yorgunluk hissini azaltan yüksek yoğunluklu taban yapısı.',
    description_en:
      'High-density cushioned outsole engineered for long urban walks without fatigue.',
    material_tr: 'Nefes alan deri astar, antibakteriyel iç taban.',
    material_en: 'Breathable calf lining, supportive ergonomic footbed.',
    purchase_price: 1260,
    base_price: 2690,
    discount_price: null,
    is_bestseller: false,
    created_at: '2026-10-23T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi / Bal Taban',
        color_en: 'Ivory / Gum',
        color_code: '#EDE8DC',
        images: ['/images/products/sneaker-ivory-1.webp'],
        sizes: UNISEX_SNEAKER_SIZES,
        stockPattern: [3, 6, 5, 4, 6, 2, 3, 2],
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222307',
    category_id: CAT_SNEAKER,
    skuPrefix: 'KVK-SNK-CNV07',
    name_tr: 'Yeniköy Hafif Yazlık Sneaker',
    name_en: 'Yeniköy Light Summer Sneaker',
    slug_tr: 'yenikoy-hafif-yazlik-sneaker',
    slug_en: 'yenikoy-light-summer-sneaker',
    description_tr:
      'Yaz ayları için astarsız yumuşak saya ve hafif tabanla üretilen erişilebilir günlük sneaker.',
    description_en:
      'Breathable unlined summer sneaker offering light everyday wear at workshop entry pricing.',
    material_tr: 'Hafifletilmiş yumuşak saya, esnek kauçuk taban.',
    material_en: 'Lightweight unlined upper, flexible rubber outsole.',
    purchase_price: 340,
    base_price: 690,
    discount_price: null,
    is_bestseller: false,
    created_at: '2026-10-26T10:00:00Z',
    colorways: [
      {
        codeSuffix: 'FLD',
        color_tr: 'Fildişi / Bal Taban',
        color_en: 'Ivory / Gum',
        color_code: '#EDE8DC',
        images: ['/images/products/sneaker-ivory-3.webp'],
        sizes: UNISEX_SNEAKER_SIZES,
        stockPattern: [5, 7, 8, 6, 4, 2, 1, 0],
      },
    ],
  },
];

export function buildInitialCatalogCategories(): Category[] {
  return [
    {
      id: CAT_ERKEK,
      name_tr: 'Erkek Ayakkabı',
      name_en: "Men's Shoes",
      slug_tr: 'erkek-ayakkabi',
      slug_en: 'mens-shoes',
      image_url: '/images/categories/erkek-ayakkabi.webp',
      display_order: 1,
      is_active: true,
    },
    {
      id: CAT_KADIN,
      name_tr: 'Kadın Ayakkabı',
      name_en: "Women's Shoes",
      slug_tr: 'kadin-ayakkabi',
      slug_en: 'womens-shoes',
      image_url: '/images/categories/kadin-ayakkabi.webp',
      display_order: 2,
      is_active: true,
    },
    {
      id: CAT_SNEAKER,
      name_tr: 'Sneaker & Spor',
      name_en: 'Sneakers & Sport',
      slug_tr: 'sneaker-spor',
      slug_en: 'sneakers-sport',
      image_url: '/images/categories/sneaker-spor.webp',
      display_order: 3,
      is_active: true,
    },
  ];
}

export function buildInitialCatalogProducts(): ProductWithVariants[] {
  const categories = buildInitialCatalogCategories();
  const catMap = new Map(categories.map((c) => [c.id, c]));

  return PRODUCT_BLUEPRINTS.map((bp) => {
    const variants: ProductVariant[] = [];
    const productGallery = new Set<string>();

    for (const cw of bp.colorways) {
      for (const img of cw.images) {
        productGallery.add(img);
      }

      cw.sizes.forEach((size, idx) => {
        const stock = cw.stockPattern[idx % cw.stockPattern.length] ?? 4;
        const sku = `${bp.skuPrefix}-${cw.codeSuffix}-${size}`;
        variants.push({
          id: `var-${sku.toLowerCase()}`,
          product_id: bp.id,
          color_tr: cw.color_tr,
          color_en: cw.color_en,
          color_code: cw.color_code,
          size,
          sku,
          barcode: `869${bp.id.slice(-4)}${idx}${cw.codeSuffix}`,
          stock_quantity: stock,
          purchase_price: bp.purchase_price,
          price_override: cw.priceOverride ?? null,
          images: [...cw.images],
        });
      });
    }

    const featuredImage =
      bp.colorways[0]?.images[0] ?? '/images/products/oxford-cognac-1.webp';

    return {
      id: bp.id,
      category_id: bp.category_id,
      name_tr: bp.name_tr,
      name_en: bp.name_en,
      slug_tr: bp.slug_tr,
      slug_en: bp.slug_en,
      description_tr: bp.description_tr,
      description_en: bp.description_en,
      material_tr: bp.material_tr,
      material_en: bp.material_en,
      purchase_price: bp.purchase_price,
      base_price: bp.base_price,
      discount_price: bp.discount_price,
      featured_image: featuredImage,
      images: Array.from(productGallery),
      is_bestseller: bp.is_bestseller,
      is_active: true,
      created_at: bp.created_at,
      category: catMap.get(bp.category_id),
      variants,
    };
  });
}
