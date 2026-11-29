import type { Database, StoredProfile, SwipeRecord } from './store';

/** The single logged-in user. Real auth would replace this (see session.ts). */
export const CURRENT_USER_ID = 'me';

const women = (n: number) => `https://randomuser.me/api/portraits/women/${n}.jpg`;
const men = (n: number) => `https://randomuser.me/api/portraits/men/${n}.jpg`;

const CURRENT_USER: StoredProfile = {
  id: CURRENT_USER_ID,
  name: 'Aarav',
  age: 22,
  photoUrl: men(32),
  bio: 'Just here to see who else is coy.',
  city: 'Bengaluru',
  college: 'RV College of Engineering',
  interests: ['Coffee', 'Football', 'Indie music'],
};

/** Mock profiles. Every one is an adult (18+), as Coy requires. */
export const SEED_PROFILES: StoredProfile[] = [
  { id: 'p01', name: 'Priya', age: 22, photoUrl: women(44), bio: 'Filter coffee loyalist. I will judge your bookshelf, kindly.', city: 'Bengaluru', college: 'Christ University', interests: ['Books', 'Coffee', 'Indie music', 'Trekking'] },
  { id: 'p02', name: 'Arjun', age: 23, photoUrl: men(22), bio: 'Building robots by day, bombing at open mics by night.', city: 'Mumbai', college: 'IIT Bombay', interests: ['Robotics', 'Stand-up', 'Football', 'Street food'] },
  { id: 'p03', name: 'Ananya', age: 21, photoUrl: women(65), bio: 'Carnatic vocals, competitive Scrabble, zero chill about rasam.', city: 'Chennai', college: 'IIT Madras', interests: ['Carnatic music', 'Scrabble', 'Baking', 'Beaches'] },
  { id: 'p04', name: 'Kabir', age: 24, photoUrl: men(41), bio: 'Product designer. I make apps prettier and my plants sadder.', city: 'Delhi', college: null, interests: ['Design', 'Plants', 'Photography', 'Cycling'] },
  { id: 'p05', name: 'Meera', age: 20, photoUrl: women(26), bio: "Backwaters, bad puns and a film camera that's older than me.", city: 'Kochi', college: "St. Teresa's College", interests: ['Film photography', 'Travel', 'Puns', 'Kathakali'] },
  { id: 'p06', name: 'Rohan', age: 22, photoUrl: men(52), bio: 'Weekend trekker, weekday debugger. Sinhagad at 5am, anyone?', city: 'Pune', college: 'COEP Technological University', interests: ['Trekking', 'Coding', 'Chai', 'Badminton'] },
  { id: 'p07', name: 'Ishita', age: 21, photoUrl: women(17), bio: 'Will debate anything, including who invented the rosogolla (Bengal did).', city: 'Kolkata', college: 'Jadavpur University', interests: ['Debate', 'Rabindra Sangeet', 'Food walks', 'Theatre'] },
  { id: 'p08', name: 'Vihaan', age: 23, photoUrl: men(75), bio: 'Biryani maximalist. Training for my first half marathon.', city: 'Hyderabad', college: 'IIIT Hyderabad', interests: ['Running', 'Biryani', 'Machine learning', 'Board games'] },
  { id: 'p09', name: 'Sanya', age: 22, photoUrl: women(57), bio: 'Startup marketer. Salsa on Thursdays, brunch every other day.', city: 'Gurugram', college: null, interests: ['Salsa', 'Brunch', 'Podcasts', 'Yoga'] },
  { id: 'p10', name: 'Aditya', age: 24, photoUrl: men(11), bio: "Backend engineer. I'll fix your printer, but I won't enjoy it.", city: 'Bengaluru', college: null, interests: ['Rock climbing', 'Coffee', 'Sci-fi', 'Guitar'] },
  { id: 'p11', name: 'Diya', age: 20, photoUrl: women(33), bio: "Architecture student. I will point at buildings and say 'look at that cantilever'.", city: 'Ahmedabad', college: 'CEPT University', interests: ['Architecture', 'Sketching', 'Garba', 'Thrifting'] },
  { id: 'p12', name: 'Karan', age: 25, photoUrl: men(64), bio: 'Physiotherapist and part-time golden retriever.', city: 'Chandigarh', college: null, interests: ['Fitness', 'Dogs', 'Road trips', 'Cricket'] },
  { id: 'p13', name: 'Nisha', age: 23, photoUrl: women(90), bio: 'Textile designer. Collector of block prints and rooftop sunsets.', city: 'Jaipur', college: null, interests: ['Textiles', 'Sunsets', 'Pottery', 'Folk music'] },
  { id: 'p14', name: 'Siddharth', age: 21, photoUrl: men(36), bio: 'Quiz club president. Ask me anything except my sleep schedule.', city: 'Manipal', college: 'Manipal Institute of Technology', interests: ['Quizzing', 'F1', 'Anime', 'Midnight Maggi'] },
  { id: 'p15', name: 'Tara', age: 22, photoUrl: women(8), bio: 'Law student who reads contracts for fun. Yes, really.', city: 'Bengaluru', college: 'NLSIU', interests: ['Law', 'Poetry', 'Cats', 'Jazz'] },
  { id: 'p16', name: 'Yash', age: 20, photoUrl: men(18), bio: 'Economics nerd with strong opinions about momos.', city: 'Delhi', college: 'SRCC', interests: ['Economics', 'Momos', 'Chess', 'Bollywood'] },
  { id: 'p17', name: 'Aisha', age: 23, photoUrl: women(72), bio: 'Content writer. Kebabs, ghazals and long walks through old Lucknow.', city: 'Lucknow', college: null, interests: ['Writing', 'Ghazals', 'Food walks', 'History'] },
  { id: 'p18', name: 'Nikhil', age: 22, photoUrl: men(85), bio: 'Poha enthusiast. Spreadsheets are my love language.', city: 'Indore', college: 'IIM Indore', interests: ['Finance', 'Poha', 'Tennis', 'Travel'] },
  { id: 'p19', name: 'Riya', age: 21, photoUrl: women(21), bio: 'Theatre kid who never grew out of it. Prithvi Café regular.', city: 'Mumbai', college: "St. Xavier's College", interests: ['Theatre', 'Writing', 'Sea-facing benches', 'Indie films'] },
  { id: 'p20', name: 'Aryan', age: 24, photoUrl: men(47), bio: "Illustrator. I'll draw you as a cat if this goes well.", city: 'Kolkata', college: null, interests: ['Illustration', 'Comics', 'Football', 'Fish curry'] },
  { id: 'p21', name: 'Kavya', age: 20, photoUrl: women(50), bio: 'Space nerd. Ask me about the next ISRO launch.', city: 'Thiruvananthapuram', college: 'College of Engineering Trivandrum', interests: ['Astronomy', 'Space', 'Swimming', 'Malayalam cinema'] },
  { id: 'p22', name: 'Dev', age: 23, photoUrl: men(29), bio: "Gym in the morning, gaming at night, mom's rajma all day.", city: 'Noida', college: 'Amity University', interests: ['Gaming', 'Gym', 'Rajma chawal', 'Esports'] },
  { id: 'p23', name: 'Pooja', age: 24, photoUrl: women(68), bio: 'Data analyst. Bad at Instagram, great at Pictionary.', city: 'Pune', college: null, interests: ['Data', 'Pictionary', 'Monsoon treks', 'Marathi theatre'] },
  { id: 'p24', name: 'Rahul', age: 22, photoUrl: men(55), bio: 'Lakeside sunsets and lo-fi playlists.', city: 'Bhopal', college: 'MANIT Bhopal', interests: ['Lo-fi', 'Lakes', 'Photography', 'Cricket'] },
  { id: 'p25', name: 'Zoya', age: 21, photoUrl: women(39), bio: 'Mooting, mehendi and making the perfect Irani chai.', city: 'Hyderabad', college: 'NALSAR', interests: ['Mooting', 'Mehendi', 'Irani chai', 'Sitcoms'] },
  { id: 'p26', name: 'Manav', age: 25, photoUrl: men(67), bio: 'Chef at a tiny café in Bandra. Will cook for compliments.', city: 'Mumbai', college: null, interests: ['Cooking', 'Vinyl', 'Cycling', 'Farmers markets'] },
  { id: 'p27', name: 'Shreya', age: 22, photoUrl: women(81), bio: 'Tea-garden kid, Bihu dancer, mountain person.', city: 'Guwahati', college: 'Cotton University', interests: ['Bihu', 'Hiking', 'Tea', 'Folk music'] },
  { id: 'p28', name: 'Varun', age: 23, photoUrl: men(91), bio: 'Marina beach runs and Ilaiyaraaja on loop.', city: 'Chennai', college: 'Anna University', interests: ['Running', 'Tamil music', 'Cricket', 'Startups'] },
  { id: 'p29', name: 'Tanvi', age: 20, photoUrl: women(12), bio: "Psych major. I'll psychoanalyse your Spotify Wrapped.", city: 'Delhi', college: 'Lady Shri Ram College', interests: ['Psychology', 'Painting', 'Volunteering', 'Pop music'] },
  { id: 'p30', name: 'Ayaan', age: 22, photoUrl: men(8), bio: 'Urdu poetry, old Hindi songs and terrible handwriting.', city: 'Aligarh', college: 'Aligarh Muslim University', interests: ['Poetry', 'Retro music', 'Calligraphy', 'Badminton'] },
  { id: 'p31', name: 'Neha', age: 24, photoUrl: women(3), bio: 'UX researcher. Kayaking, ceramics and very long voice notes.', city: 'Bengaluru', college: null, interests: ['Kayaking', 'Ceramics', 'UX', 'Podcasts'] },
  { id: 'p32', name: 'Ira', age: 21, photoUrl: women(95), bio: 'Horse riding, hill drives and parathas with too much butter.', city: 'Chandigarh', college: 'Panjab University', interests: ['Horse riding', 'Road trips', 'Parathas', 'Indie pop'] },
];

/**
 * Seeded profiles that have already liked the current user, so a demo can
 * produce matches. Nothing the API returns reveals this list; the only way to
 * find one is to like them back.
 */
export const LIKED_CURRENT_USER = ['p02', 'p05', 'p09', 'p13', 'p17', 'p21', 'p24', 'p28', 'p31'];

/** Seeded profiles that passed on the current user: liking them must not match. */
export const PASSED_ON_CURRENT_USER = ['p06', 'p15', 'p26'];

export function createSeedDatabase(now: Date = new Date()): Database {
  const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();

  const inbound: SwipeRecord[] = [
    ...LIKED_CURRENT_USER.map((fromId, i) => ({
      fromId,
      toId: CURRENT_USER_ID,
      action: 'like' as const,
      createdAt: minutesAgo(60 * (i + 1)),
    })),
    ...PASSED_ON_CURRENT_USER.map((fromId, i) => ({
      fromId,
      toId: CURRENT_USER_ID,
      action: 'pass' as const,
      createdAt: minutesAgo(45 * (i + 1)),
    })),
  ];

  return {
    version: 1,
    profiles: [CURRENT_USER, ...SEED_PROFILES].map((p) => ({ ...p, interests: [...p.interests] })),
    swipes: inbound,
    matches: [],
  };
}
