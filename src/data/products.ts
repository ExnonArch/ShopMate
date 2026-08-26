import electronics from "@/assets/cat-electronics.jpg";
import stationery from "@/assets/cat-stationery.jpg";
import home from "@/assets/cat-home.jpg";
import accessories from "@/assets/cat-accessories.jpg";
import travel from "@/assets/cat-travel.jpg";
import fitness from "@/assets/cat-fitness.jpg";
import school from "@/assets/cat-school.jpg";

export const CATEGORIES = [
  "Electronics",
  "Stationery",
  "Home",
  "Accessories",
  "Travel",
  "Fitness",
  "School",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Availability = "in_stock" | "low_stock" | "out_of_stock";

export interface Product {
  id: string;
  name: string;
  category: Category;
  price: number;
  currency: string;
  rating: number;
  reviewCount: number;
  description: string;
  tags: string[];
  image: string;
  availability: Availability;
}

export const CATEGORY_IMAGES: Record<Category, string> = {
  Electronics: electronics,
  Stationery: stationery,
  Home: home,
  Accessories: accessories,
  Travel: travel,
  Fitness: fitness,
  School: school,
};

type Row = [
  id: string,
  name: string,
  category: Category,
  price: number,
  rating: number,
  reviewCount: number,
  description: string,
  tags: string,
  availability: Availability,
];

const ROWS: Row[] = [
  // Electronics
  ["p-001", "Aurora Wireless Headphones", "Electronics", 79.99, 4.6, 1842, "Over-ear Bluetooth headphones with 38-hour battery life and hybrid noise cancelling.", "headphones,audio,bluetooth,noise-cancelling", "in_stock"],
  ["p-002", "Aurora Budget Headphones", "Electronics", 24.5, 4.1, 903, "Lightweight on-ear headphones tuned for study sessions and calls.", "headphones,audio,budget,school", "in_stock"],
  ["p-003", "Pulse Wireless Earbuds", "Electronics", 39.0, 4.3, 2210, "Compact true-wireless earbuds with a pocketable charging case.", "earbuds,audio,bluetooth", "in_stock"],
  ["p-004", "Pulse Pro ANC Earbuds", "Electronics", 119.0, 4.7, 764, "Flagship earbuds with adaptive noise cancelling and wireless charging.", "earbuds,audio,premium,noise-cancelling", "low_stock"],
  ["p-005", "Nimbus Bluetooth Speaker", "Electronics", 45.0, 4.4, 1120, "Splash-resistant portable speaker with 12 hours of playback.", "speaker,audio,portable", "in_stock"],
  ["p-006", "Volt 10K Power Bank", "Electronics", 22.0, 4.5, 3312, "10,000 mAh USB-C power bank that charges a phone twice over.", "charger,power,usb-c,travel", "in_stock"],
  ["p-007", "Volt 20K Power Bank", "Electronics", 38.0, 4.6, 1450, "20,000 mAh fast-charging bank with dual output ports.", "charger,power,usb-c,travel", "in_stock"],
  ["p-008", "Beam USB-C Charger 65W", "Electronics", 29.99, 4.5, 880, "Compact GaN wall charger that powers a laptop and phone at once.", "charger,usb-c,laptop", "in_stock"],
  ["p-009", "Clarity 1080p Webcam", "Electronics", 42.0, 4.2, 615, "Auto-focus webcam with a dual-mic array for class calls.", "webcam,video,study", "in_stock"],
  ["p-010", "Keystroke Wireless Keyboard", "Electronics", 49.0, 4.4, 726, "Low-profile wireless keyboard with a quiet scissor switch.", "keyboard,desk,wireless", "in_stock"],
  ["p-011", "Glide Silent Mouse", "Electronics", 18.5, 4.3, 1904, "Silent-click wireless mouse with an 18-month battery.", "mouse,desk,wireless,budget", "in_stock"],
  ["p-012", "Focus USB Desk Mic", "Electronics", 59.0, 4.5, 402, "Cardioid USB microphone for lectures, podcasts, and calls.", "microphone,audio,study", "low_stock"],
  ["p-013", "Slate 10\" Study Tablet", "Electronics", 159.0, 4.2, 588, "Entry-level tablet for reading, notes, and lecture playback.", "tablet,study,school", "low_stock"],
  ["p-014", "Orbit Smart Watch Lite", "Electronics", 89.0, 4.1, 1332, "Fitness-focused smart watch with heart-rate and sleep tracking.", "watch,fitness,wearable", "in_stock"],
  ["p-015", "Signal Wi-Fi Extender", "Electronics", 34.0, 3.9, 470, "Dual-band range extender for dorm rooms and small apartments.", "wifi,network,home", "out_of_stock"],

  // Stationery
  ["p-016", "Composition Notebook 3-Pack", "Stationery", 9.99, 4.5, 2410, "Three 120-page ruled notebooks with durable stitched spines.", "notebook,paper,school,budget", "in_stock"],
  ["p-017", "Meridian Hardcover Notebook", "Stationery", 16.0, 4.7, 1580, "A5 dotted hardcover journal with 160 gsm bleed-resistant paper.", "notebook,journal,premium", "in_stock"],
  ["p-018", "Spiral Subject Notebook", "Stationery", 4.75, 4.2, 3120, "Single-subject spiral notebook with perforated pages.", "notebook,school,budget", "in_stock"],
  ["p-019", "Glide Gel Pens (12-Pack)", "Stationery", 8.5, 4.6, 4102, "Quick-drying 0.5 mm gel pens in twelve colours.", "pens,writing,school", "in_stock"],
  ["p-020", "Precision Mechanical Pencils", "Stationery", 6.25, 4.4, 1899, "0.7 mm mechanical pencils with refillable lead and erasers.", "pencils,writing,school", "in_stock"],
  ["p-021", "Highlighter Pastel Set", "Stationery", 7.0, 4.5, 1240, "Six chisel-tip pastel highlighters that do not bleed through.", "highlighter,study,school", "in_stock"],
  ["p-022", "Sticky Note Value Pack", "Stationery", 5.5, 4.3, 2670, "Twelve pads of repositionable sticky notes in assorted sizes.", "sticky-notes,study,budget", "in_stock"],
  ["p-023", "Canvas Pencil Case", "Stationery", 11.0, 4.4, 860, "Water-resistant zip case with three internal compartments.", "pencil-case,school,storage", "in_stock"],
  ["p-024", "Geometry Set", "Stationery", 8.0, 4.1, 640, "Compass, protractor, set squares, and a 15 cm steel ruler.", "geometry,math,school", "in_stock"],
  ["p-025", "Scientific Calculator SC-82", "Stationery", 21.0, 4.6, 2044, "240-function scientific calculator approved for most exams.", "calculator,math,school", "in_stock"],
  ["p-026", "Document Wallet 5-Pack", "Stationery", 12.0, 4.0, 410, "Elastic-closure A4 wallets for assignments and handouts.", "folder,organisation,school", "low_stock"],
  ["p-027", "Whiteboard Marker Set", "Stationery", 9.25, 4.2, 730, "Eight low-odour dry-erase markers with a magnetic eraser.", "markers,whiteboard,study", "in_stock"],

  // Home
  ["p-028", "Halo LED Desk Lamp", "Home", 34.0, 4.5, 1710, "Dimmable desk lamp with three colour temperatures and USB port.", "lamp,desk,study,lighting", "in_stock"],
  ["p-029", "Clip-On Reading Light", "Home", 12.0, 4.2, 980, "Flexible clip light with warm and cool modes for late study.", "lamp,reading,budget", "in_stock"],
  ["p-030", "Bamboo Desk Organiser", "Home", 26.0, 4.6, 620, "Sustainable bamboo caddy with pen wells and a phone stand.", "organiser,desk,storage", "in_stock"],
  ["p-031", "Aroma Ceramic Mug", "Home", 14.0, 4.3, 1130, "350 ml double-glazed ceramic mug, microwave and dishwasher safe.", "mug,kitchen,desk", "in_stock"],
  ["p-032", "Storage Cube Set (3)", "Home", 28.0, 4.1, 505, "Collapsible fabric cubes that fit standard shelving units.", "storage,organisation,home", "in_stock"],
  ["p-033", "Quiet Desk Fan", "Home", 31.0, 4.0, 388, "Three-speed USB desk fan measured under 30 dB on low.", "fan,cooling,desk", "low_stock"],
  ["p-034", "Blackout Sleep Mask", "Home", 15.0, 4.4, 1420, "Contoured memory-foam mask with a zero-pressure eye cavity.", "sleep,travel,comfort", "in_stock"],
  ["p-035", "Laundry Hamper Pop-Up", "Home", 19.0, 3.9, 296, "Pop-up mesh hamper that folds flat for dorm storage.", "laundry,storage,home", "in_stock"],

  // Accessories
  ["p-036", "Slim RFID Card Wallet", "Accessories", 24.0, 4.5, 1665, "Six-slot RFID-blocking wallet in full-grain leather.", "wallet,leather,everyday", "in_stock"],
  ["p-037", "Cable Roll Organiser", "Accessories", 13.5, 4.4, 890, "Rolled organiser that keeps chargers and adapters untangled.", "cables,organiser,travel", "in_stock"],
  ["p-038", "Everyday Sunglasses UV400", "Accessories", 27.0, 4.1, 742, "Polarised UV400 lenses in a lightweight acetate frame.", "sunglasses,outdoor,everyday", "in_stock"],
  ["p-039", "Laptop Sleeve 14\"", "Accessories", 22.5, 4.6, 1310, "Padded water-resistant sleeve with a front accessory pocket.", "laptop,sleeve,school,protection", "in_stock"],
  ["p-040", "Phone Stand Aluminium", "Accessories", 16.0, 4.5, 970, "Adjustable aluminium stand with a silicone anti-slip base.", "phone,desk,stand", "in_stock"],
  ["p-041", "Compact Umbrella", "Accessories", 18.0, 4.2, 655, "Wind-resistant nine-rib umbrella that folds to 24 cm.", "umbrella,weather,travel", "low_stock"],

  // Travel
  ["p-042", "Trailhead 22L Backpack", "Travel", 54.0, 4.6, 2135, "22-litre daypack with a padded 15\" laptop sleeve and rain cover.", "backpack,school,laptop,travel", "in_stock"],
  ["p-043", "Campus 18L Backpack", "Travel", 32.0, 4.3, 1560, "Lightweight 18-litre backpack sized for books and a tablet.", "backpack,school,budget", "in_stock"],
  ["p-044", "Summit 30L Backpack", "Travel", 89.0, 4.7, 640, "Weatherproof 30-litre pack with a suspended back panel.", "backpack,travel,premium,hiking", "low_stock"],
  ["p-045", "Insulated Water Bottle 750ml", "Travel", 21.0, 4.7, 3980, "Vacuum-insulated steel bottle: 24 hours cold, 12 hours hot.", "bottle,hydration,school,travel", "in_stock"],
  ["p-046", "Tritan Water Bottle 700ml", "Travel", 11.5, 4.2, 2110, "Lightweight BPA-free bottle with a flip-top straw lid.", "bottle,hydration,budget,school", "in_stock"],
  ["p-047", "Packing Cube Trio", "Travel", 25.0, 4.5, 720, "Three mesh-top cubes that compress clothes for trips.", "packing,organisation,travel", "in_stock"],
  ["p-048", "Bento Lunch Box", "Travel", 17.5, 4.4, 1290, "Leak-resistant two-tier lunch box with a cutlery slot.", "lunch,school,kitchen", "in_stock"],

  // Fitness
  ["p-049", "Grip Yoga Mat 6mm", "Fitness", 33.0, 4.5, 1480, "Non-slip 6 mm TPE mat with alignment guides and a carry strap.", "yoga,mat,exercise", "in_stock"],
  ["p-050", "Resistance Band Set", "Fitness", 19.0, 4.4, 2260, "Five latex-free bands from light to extra heavy with a door anchor.", "bands,strength,home-gym", "in_stock"],
  ["p-051", "Adjustable Dumbbell 10kg", "Fitness", 64.0, 4.3, 540, "Single adjustable dumbbell with quick-change 1 kg plates.", "dumbbell,strength,home-gym", "low_stock"],
  ["p-052", "Jump Rope Pro", "Fitness", 12.0, 4.2, 1780, "Ball-bearing speed rope with an adjustable steel cable.", "cardio,rope,budget", "in_stock"],
  ["p-053", "Foam Roller 45cm", "Fitness", 23.0, 4.5, 830, "High-density roller with a textured recovery surface.", "recovery,mobility,home-gym", "in_stock"],

  // School
  ["p-054", "School Starter Stationery Kit", "School", 27.0, 4.4, 990, "Bundle of notebooks, pens, pencils, ruler, and sticky notes.", "bundle,school,stationery,budget", "in_stock"],
  ["p-055", "A4 Ring Binder 4-Pack", "School", 14.0, 4.1, 610, "Two-inch D-ring binders with clear front pockets.", "binder,organisation,school", "in_stock"],
  ["p-056", "Index Card Set (500)", "School", 6.5, 4.3, 1420, "Five hundred ruled revision cards in five colours.", "revision,cards,study,budget", "in_stock"],
  ["p-057", "Study Timer Cube", "School", 18.0, 4.2, 480, "Flip-to-start pomodoro timer with 5, 15, 25, and 45 minute faces.", "timer,focus,study", "in_stock"],
  ["p-058", "Backpack Rain Cover", "School", 9.5, 4.0, 350, "Elasticated reflective cover that fits 18-30 litre packs.", "backpack,weather,school,budget", "in_stock"],
];

export const PRODUCTS: Product[] = ROWS.map(
  ([id, name, category, price, rating, reviewCount, description, tags, availability]) => ({
    id,
    name,
    category,
    price,
    currency: "USD",
    rating,
    reviewCount,
    description,
    tags: tags.split(","),
    image: CATEGORY_IMAGES[category],
    availability,
  }),
);

export const PRODUCTS_BY_ID: Record<string, Product> = Object.fromEntries(
  PRODUCTS.map((p) => [p.id, p]),
);

export function formatPrice(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
}

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
};
