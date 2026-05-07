db = db.getSiblingDB('hotel_reservation');

db.HotelCatalog.drop();

db.HotelCatalog.insertMany([
  {
    hotelId: 1,
    city: 'Nha Trang',
    description: 'Luxury beachfront resort with premium services, private beach access, infinity pools and fine dining for families or small groups.',
    tags: ['luxury', 'beachfront', 'family'],
    amenities: ['pool', 'spa', 'gym', 'private-beach', 'restaurant'],
    images: [
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1400&q=80'
    ]
  },
  {
    hotelId: 2,
    city: 'Da Nang',
    description: 'Elegant seaside stay with contemporary suites, family-focused services and wellness spaces for longer resort vacations.',
    tags: ['resort', 'family-friendly', 'wellness'],
    amenities: ['pool', 'gym', 'family-room', 'airport-shuttle'],
    images: [
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?auto=format&fit=crop&w=1400&q=80'
    ]
  },
  {
    hotelId: 3,
    city: 'Ho Chi Minh City',
    description: 'Central business hotel with fast access to downtown, flexible meeting spaces and polished city-stay comfort.',
    tags: ['business', 'city-center', 'premium'],
    amenities: ['gym', 'meeting-room', 'wifi', 'restaurant'],
    images: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1400&q=80'
    ]
  }
]);

print('MongoDB seed data inserted for hotel_reservation.HotelCatalog');
