# Arsu • Mini Amazon (HTML/CSS/JS)

Fully front-end demo store with:
- Tabs (All, Bestsellers, Deals, categories)
- Search + advanced filters: price, color, size
- Product variants selection (color/size)
- Cart, Wishlist (localStorage)
- Login/Signup (localStorage)
- Location selector ("Deliver to")
- Orders list + Return request flow
- Reviews with rating + text, per product
- Responsive black & white theme, lazy-loaded images

## How to add your real products
1. Put images into `images/`.
2. Edit `data/products.js`:
   ```js
   { id:"sku001", title:"Your Item", description:"...", price: 1234, category:"Clothing", image:"images/your.png", rating:4.5, colors:["Black","White"], sizes:["M","L"], tags:["bestseller"] }
   ```
3. Open `index.html` in your browser (or host on any static server).

## Pages
- `index.html` — Home with tabs & filters
- `product.html?id=p1` — Product details + reviews + variant selectors
- `cart.html` — Cart & checkout (creates an order)
- `orders.html` — Orders & returns
- `wishlist.html` — Wishlist
- `login.html` — Login/Signup + account info

> Note: This is a no-backend demo. All data lives in your browser (localStorage).
