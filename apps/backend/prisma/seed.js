import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'MealRescue@2026';

// Deterministic UUIDs for idempotent seeding across repeated runs
const IDS = {
  users: {
    admin: '11111111-1111-4111-8111-111111111101',
    donorCanteen: '11111111-1111-4111-8111-111111111102',
    donorRestaurant: '11111111-1111-4111-8111-111111111103',
    ngoVerified1: '11111111-1111-4111-8111-111111111104',
    ngoVerified2: '11111111-1111-4111-8111-111111111105',
    ngoPending: '11111111-1111-4111-8111-111111111106',
    volunteer1: '11111111-1111-4111-8111-111111111107',
    volunteer2: '11111111-1111-4111-8111-111111111108',
  },
  orgs: {
    canteen: '22222222-2222-4222-8222-222222222201',
    restaurant: '22222222-2222-4222-8222-222222222202',
    ngo1: '22222222-2222-4222-8222-222222222203',
    ngo2: '22222222-2222-4222-8222-222222222204',
    ngo3: '22222222-2222-4222-8222-222222222205',
  },
  listings: {
    l1: '33333333-3333-4333-8333-333333333301',
    l2: '33333333-3333-4333-8333-333333333302',
    l3: '33333333-3333-4333-8333-333333333303',
    l4: '33333333-3333-4333-8333-333333333304',
  },
};

export async function seedDatabase(client = prisma) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const now = new Date();
  const inHours = (h) => new Date(now.getTime() + h * 60 * 60 * 1000);
  const agoHours = (h) => new Date(now.getTime() - h * 60 * 60 * 1000);

  const usersData = [
    {
      id: IDS.users.admin,
      email: 'admin@mealrescue.org',
      name: 'Platform Admin',
      phone: '+91-9826000001',
      role: 'ADMIN',
    },
    {
      id: IDS.users.donorCanteen,
      email: 'canteen@manit.ac.in',
      name: 'Rajesh Tiwari',
      phone: '+91-9826000002',
      role: 'DONOR',
    },
    {
      id: IDS.users.donorRestaurant,
      email: 'kitchen@bhopalbistro.in',
      name: 'Meera Joshi',
      phone: '+91-9826000003',
      role: 'DONOR',
    },
    {
      id: IDS.users.ngoVerified1,
      email: 'coordinator@annadaanbhopal.org',
      name: 'Priya Deshmukh',
      phone: '+91-9826000004',
      role: 'NGO',
    },
    {
      id: IDS.users.ngoVerified2,
      email: 'ops@hopeservebhopal.org',
      name: 'Arjun Kulkarni',
      phone: '+91-9826000005',
      role: 'NGO',
    },
    {
      id: IDS.users.ngoPending,
      email: 'intake@nayasavera.org',
      name: 'Sunita Verma',
      phone: '+91-9826000006',
      role: 'NGO',
    },
    {
      id: IDS.users.volunteer1,
      email: 'rohan.volunteer@mealrescue.org',
      name: 'Rohan Verma',
      phone: '+91-9826000007',
      role: 'VOLUNTEER',
    },
    {
      id: IDS.users.volunteer2,
      email: 'ananya.volunteer@mealrescue.org',
      name: 'Ananya Sharma',
      phone: '+91-9826000008',
      role: 'VOLUNTEER',
    },
  ];

  for (const u of usersData) {
    await client.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        phone: u.phone,
        role: u.role,
        isActive: true,
        isSuspended: false,
      },
      create: {
        ...u,
        passwordHash,
      },
    });
  }

  const orgsData = [
    {
      id: IDS.orgs.canteen,
      name: 'MANIT Central Canteen',
      type: 'CANTEEN',
      description: 'Main campus dining hall serving students and faculty in Bhopal.',
      address: 'Link Road Number 3, Near Kali Mata Mandir, Bhopal',
      city: 'Bhopal',
      latitude: 23.2167,
      longitude: 77.4086,
      contactPhone: '+91-755-4051000',
      capacityMeals: null,
      isAvailable: true,
      verificationStatus: 'VERIFIED',
      verifiedById: IDS.users.admin,
      verifiedAt: now,
    },
    {
      id: IDS.orgs.restaurant,
      name: 'Bhopal Bistro & Kitchen',
      type: 'RESTAURANT',
      description: 'Family restaurant in MP Nagar donating daily unsold fresh meals.',
      address: 'Zone-II, MP Nagar, Bhopal',
      city: 'Bhopal',
      latitude: 23.2313,
      longitude: 77.4326,
      contactPhone: '+91-755-4202200',
      capacityMeals: null,
      isAvailable: true,
      verificationStatus: 'VERIFIED',
      verifiedById: IDS.users.admin,
      verifiedAt: now,
    },
    {
      id: IDS.orgs.ngo1,
      name: 'Bhopal Annadaan Foundation',
      type: 'NGO',
      description: 'Community meal distribution network serving Arera Colony & Habibganj.',
      address: 'E-4/112, Arera Colony, Bhopal',
      city: 'Bhopal',
      latitude: 23.2156,
      longitude: 77.4305,
      contactPhone: '+91-755-2461100',
      capacityMeals: 200,
      isAvailable: true,
      verificationStatus: 'VERIFIED',
      verifiedById: IDS.users.admin,
      verifiedAt: now,
    },
    {
      id: IDS.orgs.ngo2,
      name: 'HopeServe Community Kitchen',
      type: 'NGO',
      description: 'Evening shelter kitchen serving daily wage families near TT Nagar.',
      address: 'Plot 18, New Market Road, TT Nagar, Bhopal',
      city: 'Bhopal',
      latitude: 23.2358,
      longitude: 77.3991,
      contactPhone: '+91-755-2553300',
      capacityMeals: 120,
      isAvailable: true,
      verificationStatus: 'VERIFIED',
      verifiedById: IDS.users.admin,
      verifiedAt: now,
    },
    {
      id: IDS.orgs.ngo3,
      name: 'Naya Savera Shelter',
      type: 'NGO',
      description: 'Youth and transit shelter awaiting verification.',
      address: 'Sector B, Kolar Road, Bhopal',
      city: 'Bhopal',
      latitude: 23.1765,
      longitude: 77.4196,
      contactPhone: '+91-755-2794400',
      capacityMeals: 80,
      isAvailable: true,
      verificationStatus: 'PENDING',
      verifiedById: null,
      verifiedAt: null,
    },
  ];

  for (const org of orgsData) {
    await client.organization.upsert({
      where: { id: org.id },
      update: { ...org },
      create: { ...org },
    });
  }

  const memberships = [
    { userId: IDS.users.donorCanteen, organizationId: IDS.orgs.canteen, memberRole: 'OWNER' },
    { userId: IDS.users.donorRestaurant, organizationId: IDS.orgs.restaurant, memberRole: 'OWNER' },
    { userId: IDS.users.ngoVerified1, organizationId: IDS.orgs.ngo1, memberRole: 'OWNER' },
    { userId: IDS.users.ngoVerified2, organizationId: IDS.orgs.ngo2, memberRole: 'OWNER' },
    { userId: IDS.users.ngoPending, organizationId: IDS.orgs.ngo3, memberRole: 'OWNER' },
  ];

  for (const m of memberships) {
    await client.organizationMember.upsert({
      where: {
        userId_organizationId: {
          userId: m.userId,
          organizationId: m.organizationId,
        },
      },
      update: { memberRole: m.memberRole },
      create: m,
    });
  }

  const volunteers = [
    {
      userId: IDS.users.volunteer1,
      organizationId: IDS.orgs.ngo1,
      vehicleType: 'BIKE',
      maxCapacityKg: 25,
      isAvailable: true,
      currentLat: 23.233,
      currentLng: 77.43,
    },
    {
      userId: IDS.users.volunteer2,
      organizationId: IDS.orgs.ngo2,
      vehicleType: 'CAR',
      maxCapacityKg: 60,
      isAvailable: true,
      currentLat: 23.218,
      currentLng: 77.428,
    },
  ];

  for (const v of volunteers) {
    await client.volunteerProfile.upsert({
      where: { userId: v.userId },
      update: { ...v },
      create: { ...v },
    });
  }

  const listings = [
    {
      id: IDS.listings.l1,
      donorOrgId: IDS.orgs.canteen,
      createdById: IDS.users.donorCanteen,
      title: 'Fresh Dal Tadka, Jeera Rice & Rotis (Lunch Batch)',
      description: 'Surplus vegetarian lunch prepared hygienically in stainless steel hot-cases.',
      category: 'COOKED_MEALS',
      quantity: 28,
      unit: 'KG',
      estimatedMeals: 75,
      preparedAt: agoHours(1),
      pickupDeadline: inHours(5),
      storageInstructions: 'Keep in insulated hot-case above 60°C; reheat before serving.',
      allergenInfo: 'Contains wheat gluten and dairy (ghee).',
      donorConfirmedSafety: true,
      pickupAddress: 'MANIT Central Canteen, Link Road No. 3, Bhopal',
      latitude: 23.2167,
      longitude: 77.4086,
      status: 'AVAILABLE',
    },
    {
      id: IDS.listings.l2,
      donorOrgId: IDS.orgs.restaurant,
      createdById: IDS.users.donorRestaurant,
      title: 'Assorted Whole Wheat Bread Loaves & Sandwich Packs',
      description: 'Sealed same-day bakery loaves and vegetable sandwich boxes.',
      category: 'BAKERY',
      quantity: 45,
      unit: 'BOXES',
      estimatedMeals: 45,
      preparedAt: agoHours(2),
      pickupDeadline: inHours(6),
      storageInstructions: 'Store in cool dry containers away from direct sunlight.',
      allergenInfo: 'Contains wheat gluten and sesame.',
      donorConfirmedSafety: true,
      pickupAddress: 'Bhopal Bistro & Kitchen, Zone-II, MP Nagar, Bhopal',
      latitude: 23.2313,
      longitude: 77.4326,
      status: 'AVAILABLE',
    },
    {
      id: IDS.listings.l3,
      donorOrgId: IDS.orgs.canteen,
      createdById: IDS.users.donorCanteen,
      title: 'Sealed Fruit Juice Tetra Packs & Bananas',
      description: 'Unopened event refreshments and fresh fruit crates.',
      category: 'PRODUCE',
      quantity: 120,
      unit: 'PORTIONS',
      estimatedMeals: 120,
      preparedAt: agoHours(1),
      pickupDeadline: inHours(8),
      storageInstructions: 'Keep crates ventilated at room temperature.',
      allergenInfo: 'None declared.',
      donorConfirmedSafety: true,
      pickupAddress: 'MANIT Central Canteen, Link Road No. 3, Bhopal',
      latitude: 23.2167,
      longitude: 77.4086,
      status: 'AVAILABLE',
    },
    {
      id: IDS.listings.l4,
      donorOrgId: IDS.orgs.restaurant,
      createdById: IDS.users.donorRestaurant,
      title: 'Veg Pulao & Paneer Curry Trays',
      description: 'Event catering surplus packed in food-grade foil trays.',
      category: 'COOKED_MEALS',
      quantity: 6,
      unit: 'TRAYS',
      estimatedMeals: 90,
      preparedAt: agoHours(1),
      pickupDeadline: inHours(4),
      storageInstructions: 'Refrigerate below 5°C if not served within 2 hours.',
      allergenInfo: 'Contains dairy (paneer, butter) and cashews.',
      donorConfirmedSafety: true,
      pickupAddress: 'Bhopal Bistro & Kitchen, Zone-II, MP Nagar, Bhopal',
      latitude: 23.2313,
      longitude: 77.4326,
      status: 'AVAILABLE',
    },
  ];

  for (const l of listings) {
    await client.foodListing.upsert({
      where: { id: l.id },
      update: { ...l },
      create: { ...l },
    });
  }

  return {
    usersCount: usersData.length,
    orgsCount: orgsData.length,
    listingsCount: listings.length,
  };
}

const isDirectExecution =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectExecution) {
  seedDatabase()
    .then((summary) => {
      console.log('Seed completed successfully:', summary);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
