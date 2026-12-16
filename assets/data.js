/* STOCKMIND public demo - entirely fictional data (products, brands, people, customers). */
window.SM_DATA = {
  currency: "$",
  products: [
    { sku: "SM-LT-AERO14-16", name: "Aero 14 Laptop i5 16GB 512GB", cat: "Laptops", loc: "Showroom", onHand: 12, reserved: 2, price: 899, cost: 620, words: "laptop notebook aero 14 i5 16gb 512gb" },
    { sku: "SM-LT-AERO14-8", name: "Aero 14 Laptop i5 8GB 256GB", cat: "Laptops", loc: "Store", onHand: 9, reserved: 0, price: 749, cost: 510, words: "laptop notebook aero 14 i5 8gb 256gb" },
    { sku: "SM-LT-FLEX13-16", name: "Flex 13 2-in-1 i5 16GB 512GB", cat: "Laptops", loc: "Store", onHand: 7, reserved: 0, price: 1049, cost: 760, words: "laptop notebook flex 13 2-in-1 convertible i5 16gb 512gb" },
    { sku: "SM-LT-PRO16-32", name: "Pro 16 Workstation i7 32GB 1TB", cat: "Laptops", loc: "Showroom", onHand: 4, reserved: 1, price: 1899, cost: 1350, words: "laptop notebook workstation pro 16 i7 32gb 1tb" },
    { sku: "SM-MN-VIEW24", name: "ViewLine 24in FHD Monitor", cat: "Monitors", loc: "Store", onHand: 22, reserved: 3, price: 179, cost: 115, words: "monitor screen display viewline 24 fhd" },
    { sku: "SM-MN-VIEW27Q", name: "ViewLine 27in QHD Monitor", cat: "Monitors", loc: "Showroom", onHand: 11, reserved: 0, price: 329, cost: 225, words: "monitor screen display viewline 27 qhd" },
    { sku: "SM-MN-CURVE34", name: "Curve 34in Ultrawide Monitor", cat: "Monitors", loc: "Showroom", onHand: 3, reserved: 0, price: 549, cost: 400, words: "monitor screen display curve 34 ultrawide" },
    { sku: "SM-AC-DOCKC", name: "USB-C Dock 11-in-1", cat: "Accessories", loc: "Store", onHand: 18, reserved: 0, price: 129, cost: 78, words: "dock docking station usb-c usbc hub" },
    { sku: "SM-AC-CHG65", name: "65W USB-C Charger", cat: "Accessories", loc: "Store", onHand: 40, reserved: 5, price: 39, cost: 21, words: "charger adapter power 65w usb-c usbc" },
    { sku: "SM-AC-MOUSE", name: "Silent Wireless Mouse", cat: "Accessories", loc: "Store", onHand: 55, reserved: 0, price: 19, cost: 9, words: "mouse mice wireless silent" },
    { sku: "SM-AC-KEYB", name: "Compact Mechanical Keyboard", cat: "Accessories", loc: "Showroom", onHand: 14, reserved: 0, price: 89, cost: 52, words: "keyboard mechanical compact" },
    { sku: "SM-MEM-D4-8", name: "8GB DDR4-3200 SODIMM", cat: "Memory & Storage", loc: "Store", onHand: 20, reserved: 0, price: 29, cost: 17, words: "ram memory ddr4 8gb sodimm stick" },
    { sku: "SM-MEM-D4-16", name: "16GB DDR4-3200 SODIMM", cat: "Memory & Storage", loc: "Store", onHand: 16, reserved: 2, price: 49, cost: 31, words: "ram memory ddr4 16gb sodimm stick" },
    { sku: "SM-SSD-NV1T", name: "1TB NVMe SSD", cat: "Memory & Storage", loc: "Store", onHand: 25, reserved: 0, price: 79, cost: 52, words: "ssd nvme drive storage 1tb" },
    { sku: "SM-NW-AX3000", name: "AX3000 Wi-Fi 6 Router", cat: "Networking", loc: "Store", onHand: 8, reserved: 0, price: 119, cost: 80, words: "router wifi wi-fi wireless ax3000" },
    { sku: "SM-NW-SW8", name: "8-Port Gigabit Switch", cat: "Networking", loc: "Store", onHand: 13, reserved: 0, price: 35, cost: 20, words: "switch network gigabit 8-port ethernet" }
  ],
  customers: [
    { id: "C-101", name: "Northwind Traders", words: "northwind" },
    { id: "C-102", name: "Bluepeak Design Studio", words: "bluepeak" },
    { id: "C-103", name: "Harbor Family Clinic", words: "harbor clinic" }
  ],
  personas: {
    sales:   { id: "sales",   name: "Sam",    title: "Sales Associate", initials: "SA",
               perms: ["ask", "report", "receive", "count", "quote"] },
    manager: { id: "manager", name: "Morgan", title: "Store Manager",   initials: "MO",
               perms: ["ask", "report", "receive", "count", "quote", "approve", "invoice"] },
    owner:   { id: "owner",   name: "Alex",   title: "Owner",           initials: "AL",
               perms: ["ask", "report", "receive", "count", "quote", "approve", "invoice", "price"] }
  },
  permissionLabels: [
    ["ask", "Ask stock & prices"], ["report", "Inventory report PDF"], ["receive", "Receive stock"],
    ["count", "Request count correction"], ["quote", "Issue quotation"], ["approve", "Approve corrections"],
    ["invoice", "Issue invoice"], ["price", "Change selling price"]
  ]
};
