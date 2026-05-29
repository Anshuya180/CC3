const express  = require("express");
const MenuItem = require("../models/MenuItem");
const { protect } = require("../middleware/auth");

const router = express.Router();

// The same menu data that lives in your script.js —
// kept here so the DB can be seeded once and the frontend
// can fetch from the API instead of using the hardcoded array.
const SEED_MENU = [
  { id:1,  name:"Masala Dosa",          cat:"south",     price:65,  veg:true,  rating:4.6, desc:"Crispy dosa with potato masala",          img:"https://delishglobe.com/wp-content/uploads/2024/09/Masala-dosa-1.png" },
  { id:2,  name:"Idli Sambhar",         cat:"south",     price:50,  veg:true,  rating:4.4, desc:"Soft idlis with hot sambhar",              img:"https://images.squarespace-cdn.com/content/v1/5e558c8165fc4c78f502938d/1614365325445-7480O0Y2L91QASF9KBKQ/Idli+Kalpana+Sunder.jpg" },
  { id:3,  name:"Paneer Butter Masala", cat:"north",     price:140, veg:true,  rating:4.7, desc:"Creamy tomato gravy with paneer",          img:"https://indianambrosia.com/wp-content/uploads/2019/09/paneer-butter-masala-2706.jpg" },
  { id:4,  name:"Butter Chicken",       cat:"north",     price:170, veg:false, rating:4.8, desc:"Tender chicken in rich gravy",             img:"https://themom100.com/wp-content/uploads/2021/01/butter-chicken-murgh-makhani-396-scaled.jpg" },
  { id:5,  name:"Veg Hakka Noodles",    cat:"chinese",   price:90,  veg:true,  rating:4.3, desc:"Indo-Chinese style noodles",              img:"https://vegecravings.com/wp-content/uploads/2017/03/veg-hakka-noodles-recipe-with-step-by-step-instructions-1024x832.jpg.webp" },
  { id:6,  name:"Chicken Manchurian",   cat:"chinese",   price:130, veg:false, rating:4.5, desc:"Crispy chicken in spicy sauce",           img:"https://www.indianhealthyrecipes.com/wp-content/uploads/2015/07/chicken-manchurian-1.jpg" },
  { id:7,  name:"Aloo Paratha",         cat:"breakfast", price:60,  veg:true,  rating:4.4, desc:"Stuffed paratha with curd",               img:"https://www.seriouseats.com/thmb/tRWGfWOQV3O7P1YveeDtNRS1JBY=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/__opt__aboutcom__coeus__resources__content_migration__serious_eats__seriouseats.com__2021__01__20210106-aloo-parathas-nik-sharma-13-52b77ba4cbad4c4f844f2f88910b2b53.jpg" },
  { id:8,  name:"Poha",                 cat:"breakfast", price:45,  veg:true,  rating:4.2, desc:"Flattened rice with peanuts",             img:"https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=80" },
  { id:9,  name:"Cold Coffee",          cat:"beverages", price:70,  veg:true,  rating:4.5, desc:"Creamy & chilled",                        img:"https://images.unsplash.com/photo-1512568400610-62da28bc8a13?auto=format&fit=crop&w=800&q=80" },
  { id:10, name:"Lassi (Sweet)",        cat:"beverages", price:55,  veg:true,  rating:4.6, desc:"Traditional Punjabi lassi",               img:"https://images.unsplash.com/photo-1627308594171-8d9d628e6c75?auto=format&fit=crop&w=800&q=80" },
  { id:11, name:"Samosa",               cat:"snacks",    price:40,  veg:true,  rating:4.3, desc:"Crispy & spicy",                          img:"https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80" },
  { id:12, name:"Veg Spring Roll",      cat:"snacks",    price:85,  veg:true,  rating:4.4, desc:"8 pcs with schezwan dip",                 img:"https://thehiddenveggies.com/wp-content/uploads/2021/09/vegetable-hakka-noodles-3.jpg" },
  { id:13, name:"Thali (Veg)",          cat:"combos",    price:140, veg:true,  rating:4.5, desc:"Full meal with 3 sabzi",                  img:"https://delishglobe.com/wp-content/uploads/2024/09/Masala-dosa-1.png" },
  { id:14, name:"Chicken Biryani",      cat:"combos",    price:180, veg:false, rating:4.7, desc:"Hyderabadi style",                        img:"https://themom100.com/wp-content/uploads/2021/01/butter-chicken-murgh-makhani-396-scaled.jpg" },
  { id:15, name:"Chole Bhature",        cat:"north",     price:110, veg:true,  rating:4.6, desc:"Spicy chole with bhature",                img:"https://indianambrosia.com/wp-content/uploads/2019/09/paneer-butter-masala-2706.jpg" },
];

// ─── GET /api/menu ────────────────────────────────────────────────────────────
// Optional query params: ?cat=south  ?veg=true  ?search=dosa
router.get("/", async (req, res) => {
  try {
    const filter = { available: true };

    if (req.query.cat && req.query.cat !== "all") filter.cat = req.query.cat;
    if (req.query.veg !== undefined) filter.veg = req.query.veg === "true";
    if (req.query.search) filter.name = { $regex: req.query.search, $options: "i" };

    const items = await MenuItem.find(filter).sort({ cat: 1, name: 1 });
    res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/menu/:id ────────────────────────────────────────────────────────
router.get("/:id", async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── POST /api/menu/seed ─────────────────────────────────────────────────────
// One-time route: call it once to populate the DB from the hardcoded array.
// Clears existing items first, then inserts fresh ones.
router.post("/seed", async (req, res) => {
  try {
    await MenuItem.deleteMany({});
    const inserted = await MenuItem.insertMany(SEED_MENU);
    res.status(201).json({ success: true, inserted: inserted.length, message: "Menu seeded ✅" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── PUT /api/menu/:id  (protected – admin only for now) ─────────────────────
// Update price / availability / any field
router.put("/:id", protect, async (req, res) => {
  try {
    const item = await MenuItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;
