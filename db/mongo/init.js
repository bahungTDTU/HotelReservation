// Author: Nguyen Bao Long (523K0014) - Module: Client Frontend & NoSQL Integration
const dbName = 'hotel_reservation';
const targetDb = db.getSiblingDB(dbName);

targetDb.HotelCatalog.drop();

targetDb.HotelCatalog.insertMany([
  {
    hotelId: 1,
    city: 'Nha Trang',
    description: 'Luxury beachfront resort with premium spa, private beach access and flexible room combinations for group travel.',
    tags: ['luxury', 'beachfront', 'multi-room'],
    amenities: ['pool', 'spa', 'gym'],
    images: [
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1400&q=80'
    ]
  },
  {
    hotelId: 2,
    city: 'Da Nang',
    description: 'Elegant seaside retreat with family-friendly services and larger suites suitable for multi-room bookings.',
    tags: ['resort', 'family-friendly', 'group-friendly'],
    amenities: ['pool', 'gym', 'family-room'],
    images: [
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?auto=format&fit=crop&w=1400&q=80'
    ]
  },
  {
    hotelId: 3,
    city: 'Ho Chi Minh City',
    description: 'Business hotel in the city center with polished amenities for short city breaks and executive stays.',
    tags: ['business', 'city-center', 'premium'],
    amenities: ['gym', 'wifi', 'restaurant'],
    images: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1400&q=80'
    ]
  }
]);

print('Seeded HotelCatalog collection in MongoDB');
