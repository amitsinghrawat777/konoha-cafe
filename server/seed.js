require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');
const Table = require('./models/Table');
const Floor = require('./models/Floor');
const MenuItem = require('./models/MenuItem');
const Employee = require('./models/Employee');
const Client = require('./models/Client');
const Restaurant = require('./models/Restaurant');

const seed = async () => {
  await connectDB();
  console.log('Seeding database...');
  await Promise.all([User.deleteMany(), Table.deleteMany(), MenuItem.deleteMany(), Employee.deleteMany(), Client.deleteMany(), Floor.deleteMany(), Restaurant.deleteMany()]);
  await User.create({ name: 'Admin', email: 'admin@konohacafe.com', password: 'admin123', role: 'admin' });
  await User.create({ name: 'Chef Choji', email: 'chef@konohacafe.com', password: 'chef123', role: 'chef' });
  await User.create({ name: 'Counter Shikamaru', email: 'counter@konohacafe.com', password: 'counter123', role: 'counter', mpin: '1234' });
  await Restaurant.create({
    name: 'Konoha Cafe', tagline: 'Anime-Inspired Dining Experience',
    address: 'Dehradun, Uttarakhand, India', phone: '+91 135-KONOHA',
    email: 'hello@konohacafe.com', gst: '05AABCU9603R1ZX', taxRate: 5,
    openTime: '10:00', closeTime: '23:00',
  });

  // Create default floor with zones
  await Floor.create({
    name: 'Ground Floor', key: 'floor-1', order: 0,
    zones: [
      { key: 'window',  label: 'Window Area',  x: 16, y: 16, w: 560, h: 100, color: '#fefce8' },
      { key: 'main',    label: 'Main Hall',    x: 16, y: 130, w: 360, h: 230, color: '#f0fdf4' },
      { key: 'private', label: 'Private Room', x: 16, y: 374, w: 360, h: 110, color: '#faf5ff' },
      { key: 'bar',     label: 'Bar Section',  x: 390, y: 130, w: 295, h: 354, color: '#fff7ed' },
    ],
  });
  const tableData = [
    { number: 1, capacity: 2, shape: 'round', position: { x: 80, y: 80 }, section: 'window' },
    { number: 2, capacity: 2, shape: 'round', position: { x: 200, y: 80 }, section: 'window' },
    { number: 3, capacity: 4, shape: 'square', position: { x: 80, y: 200 }, section: 'main' },
    { number: 4, capacity: 4, shape: 'square', position: { x: 220, y: 200 }, section: 'main' },
    { number: 5, capacity: 4, shape: 'square', position: { x: 360, y: 200 }, section: 'main' },
    { number: 6, capacity: 6, shape: 'rectangle', position: { x: 80, y: 340 }, section: 'main' },
    { number: 7, capacity: 6, shape: 'rectangle', position: { x: 280, y: 340 }, section: 'main' },
    { number: 8, capacity: 8, shape: 'rectangle', position: { x: 80, y: 460 }, section: 'private' },
    { number: 9, capacity: 4, shape: 'square', position: { x: 360, y: 80 }, section: 'bar' },
    { number: 10, capacity: 4, shape: 'square', position: { x: 480, y: 80 }, section: 'bar' },
  ];
  const tables = await Table.insertMany(tableData);
  await Table.findByIdAndUpdate(tables[2]._id, { status: 'occupied' });
  await Table.findByIdAndUpdate(tables[4]._id, { status: 'booked' });
  await Table.findByIdAndUpdate(tables[6]._id, { status: 'occupied' });
  const menuItems = [
    { name: 'Ninja Gyoza', category: 'starters', price: 199, description: 'Pan-fried dumplings with spicy dipping sauce', isVeg: false, tags: ['popular'], spiceLevel: 1 },
    { name: 'Ramen Bruschetta', category: 'starters', price: 179, description: 'Crispy bread with ramen-inspired topping', isVeg: true, spiceLevel: 0 },
    { name: 'Akatsuki Fries', category: 'starters', price: 149, description: 'Loaded fries with cloud topping', isVeg: true, tags: ['bestseller'], spiceLevel: 0 },
    { name: 'Naruto Ramen Bowl', category: 'mains', price: 349, description: 'Signature tonkotsu ramen with pork belly', isVeg: false, tags: ['bestseller', 'popular'], spiceLevel: 2 },
    { name: 'Sasuke Dark Ramen', category: 'mains', price: 369, description: 'Black garlic ramen with charred chicken', isVeg: false, spiceLevel: 3 },
    { name: 'Sakura Curry', category: 'mains', price: 319, description: 'Pink creamy Thai curry', isVeg: true, tags: ['popular'], spiceLevel: 2 },
    { name: 'Konoha Green Bowl', category: 'mains', price: 299, description: 'Buddha bowl with quinoa', isVeg: true, spiceLevel: 0 },
    { name: 'Itachi Teriyaki', category: 'mains', price: 389, description: 'Smoky teriyaki chicken with rice', isVeg: false, spiceLevel: 1 },
    { name: 'Mochi Ice Dream', category: 'desserts', price: 199, description: 'Japanese mochi with 3 ice cream flavours', isVeg: true, tags: ['popular'] },
    { name: 'Sharingan Cheesecake', category: 'desserts', price: 219, description: 'Red velvet cheesecake', isVeg: true, tags: ['bestseller'] },
    { name: 'Chakra Green Tea', category: 'beverages', price: 99, description: 'Premium Japanese matcha', isVeg: true, preparationTime: 5 },
    { name: 'Rasengan Blue Lemonade', category: 'beverages', price: 149, description: 'Butterfly pea flower lemonade', isVeg: true, preparationTime: 5 },
    { name: 'Konoha Cold Brew', category: 'beverages', price: 179, description: '24-hour cold brew', isVeg: true, preparationTime: 5 },
    { name: 'Konoha Feast Platter', category: 'anime-special', price: 899, description: 'Ultimate sharing platter for 4', isVeg: false, tags: ['sharing'] },
    { name: 'Sage Mode Bowl', category: 'anime-special', price: 479, description: 'Spicy noodle challenge', isVeg: false, spiceLevel: 3 },
  ];
  await MenuItem.insertMany(menuItems);
  const employees = [
    { name: 'Yamato Senpai', role: 'manager', phone: '9876543210', salary: 45000 },
    { name: 'Rock Lee', role: 'waiter', phone: '9876543211', salary: 22000 },
    { name: 'Tenten', role: 'waiter', phone: '9876543212', salary: 22000 },
    { name: 'Choji Akimichi', role: 'chef', phone: '9876543213', salary: 38000 },
    { name: 'Ino Yamanaka', role: 'host', phone: '9876543214', salary: 25000 },
    { name: 'Shikamaru', role: 'cashier', phone: '9876543215', salary: 28000 },
  ];
  await Employee.insertMany(employees);
  const clients = [
    { name: 'Naruto Uzumaki', phone: '9000000001', email: 'naruto@konoha.com', totalVisits: 12, totalSpent: 8400, isVIP: true },
    { name: 'Sasuke Uchiha', phone: '9000000002', totalVisits: 8, totalSpent: 5600, isVIP: true },
    { name: 'Sakura Haruno', phone: '9000000003', totalVisits: 15, totalSpent: 10200, isVIP: true },
    { name: 'Hinata Hyuga', phone: '9000000004', totalVisits: 6, totalSpent: 3800 },
  ];
  await Client.insertMany(clients);
  console.log('Done! Admin: admin@konohacafe.com / admin123 | Chef: chef@konohacafe.com / chef123 | Counter: counter@konohacafe.com / counter123 (MPIN: 1234)');
  process.exit(0);
};
seed().catch(err => { console.error(err); process.exit(1); });
