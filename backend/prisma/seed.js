const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const salesPassword = await bcrypt.hash('Sales@123', 10);
  const userPassword = await bcrypt.hash('User@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  });

  const sales1 = await prisma.user.upsert({
    where: { email: 'sales@example.com' },
    update: {},
    create: {
      name: 'Alex Rivera (Seller)',
      email: 'sales@example.com',
      passwordHash: salesPassword,
      role: 'SALES_PERSON',
    },
  });

  const sales2 = await prisma.user.upsert({
    where: { email: 'sales2@example.com' },
    update: {},
    create: {
      name: 'Maya Lin (Seller)',
      email: 'sales2@example.com',
      passwordHash: salesPassword,
      role: 'SALES_PERSON',
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      name: 'Jordan Customer',
      email: 'user@example.com',
      passwordHash: userPassword,
      role: 'USER',
    },
  });

  const existingProducts = await prisma.product.count();
  if (existingProducts === 0) {
    await prisma.product.createMany({
      data: [
        {
          name: 'Sony WH-1000XM5 Wireless Headphones',
          description:
            'Industry-leading noise canceling wireless over-ear headphones with 30-hour battery life and crystal-clear hands-free calling.',
          price: 24990,
          category: 'Electronics',
          imageUrl:
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
          stock: 15,
          sellerId: sales1.id,
        },
        {
          name: 'Mechanical Keychron K2 Keyboard',
          description:
            'Compact 75% layout wireless mechanical keyboard with tactile brown switches, aluminum frame, and RGB backlight.',
          price: 8499,
          category: 'Electronics',
          imageUrl:
            'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
          stock: 20,
          sellerId: sales1.id,
        },
        {
          name: 'Minimalist Leather Chrono Watch',
          description:
            'Classic stainless steel case with genuine Italian leather strap, sapphire glass, and water resistance up to 50m.',
          price: 5499,
          category: 'Accessories',
          imageUrl:
            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
          stock: 12,
          sellerId: sales1.id,
        },
        {
          name: 'Urban Runner Knit Sneakers',
          description:
            'Breathable engineered mesh running sneakers with responsive dual-density cushioning for all-day comfort.',
          price: 3999,
          category: 'Fashion',
          imageUrl:
            'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
          stock: 25,
          sellerId: sales2.id,
        },
        {
          name: 'Nordic Ceramic Pour-Over Coffee Set',
          description:
            'Handcrafted matte stoneware dripper and carafe designed for balanced extraction and slow morning rituals.',
          price: 2299,
          category: 'Home & Living',
          imageUrl:
            'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80',
          stock: 18,
          sellerId: sales2.id,
        },
        {
          name: 'Canvas Everyday Laptop Backpack',
          description:
            'Water-resistant waxed canvas backpack with padded 16-inch laptop sleeve, hidden anti-theft pocket, and leather trim.',
          price: 3299,
          category: 'Accessories',
          imageUrl:
            'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
          stock: 14,
          sellerId: sales2.id,
        },
        {
          name: 'Warm Ambient Desk Lamp',
          description:
            'Dimmable brushed-aluminum architectural LED desk lamp with stepless color temperature control.',
          price: 2799,
          category: 'Home & Living',
          imageUrl:
            'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80',
          stock: 22,
          sellerId: admin.id,
        },
        {
          name: 'Classic Aviator Polarized Sunglasses',
          description:
            'Lightweight titanium frame with UV400 polarized lenses for glare-free clarity.',
          price: 1899,
          category: 'Fashion',
          imageUrl:
            'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
          stock: 30,
          sellerId: admin.id,
        },
      ],
    });
    console.log('Seeded 8 sample products.');
  }

  console.log('Seeded users:', {
    admin: admin.email,
    sales1: sales1.email,
    sales2: sales2.email,
    customer: customer.email,
  });
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
