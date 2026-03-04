// Unified multi-media themes for club progress tracking
// Each theme includes targets for interviews, photos, and written content

export const THEMES = [
  {
    id: 'club_formation',
    title: 'Club Formation & Early Years',
    description: 'How the club started, founding members, early challenges and first years',
    defaults: {
      interview: 1, // interviews with founding members
      photo: 20,    // early team photos, founding documents, first facilities
      written: {
        count: 1,    // founding story, milestone timeline
        wordCount: 500
      }
    }
  },
  {
    id: 'golden_era',
    title: 'Golden Era/Best Period',
    description: 'The most successful period in club history',
    defaults: {
      interview: 1, // interviews about the peak years
      photo: 20,    // championship celebrations, team photos from golden era
      written: {
        count: 1,    // golden era overview, key match reports, player profiles
        wordCount: 400
      }
    }
  },
  {
    id: 'championships',
    title: 'Championship Victories',
    description: 'Major wins, tournament successes, memorable victories',
    defaults: {
      interview: 1, // interviews about championship moments
      photo: 20,    // victory celebrations, trophy presentations, winning teams
      written: {
        count: 1,    // match reports from key games, tournament histories
        wordCount: 400
      }
    }
  },
  {
    id: 'ladies_teams',
    title: 'Ladies/Women\'s Teams',
    description: 'Women\'s involvement, ladies teams, gender equality progress',
    defaults: {
      interview: 1, // interviews with women players/officials
      photo: 20,    // ladies team photos, women's events, youth development
      written: {
        count: 1,    // women's team evolution, key player profiles
        wordCount: 300
      }
    }
  },
  {
    id: 'youth_development',
    title: 'Youth Development',
    description: 'Juvenile teams, coaching programs, developing young players',
    defaults: {
      interview: 1, // interviews with youth coaches/coordinators
      photo: 20,    // youth team photos, training sessions, development programs
      written: {
        count: 1,    // coaching philosophy, youth success stories, development timeline
        wordCount: 300
      }
    }
  },
  {
    id: 'clubhouse_facilities',
    title: 'Clubhouse & Facilities',
    description: 'Building development, grounds improvement, infrastructure evolution',
    defaults: {
      interview: 1, // interviews about facility development
      photo: 20,    // buildings, grounds, infrastructure over time
      written: {
        count: 1,    // facilities timeline, major improvements
        wordCount: 500
      }
    }
  },
  {
    id: 'rivalries',
    title: 'Rivalries & Big Matches',
    description: 'Traditional rivals, memorable contests, derby matches and competitions',
    defaults: {
      interview: 1, // interviews about rival clubs and big games
      photo: 20,    // action shots from big matches, rivalry moments
      written: {
        count: 1,    // rivalry stories, memorable match reports
        wordCount: 300
      }
    }
  },
  {
    id: 'community_role',
    title: 'Social & Community Role',
    description: 'Community involvement, social events, local impact and partnerships',
    defaults: {
      interview: 1, // interviews about community involvement
      photo: 20,    // social events, community activities, fundraising events
      written: {
        count: 1,    // community impact stories, social event highlights
        wordCount: 250
      }
    }
  },
  {
    id: 'fundraising',
    title: 'Fundraising & Finance',
    description: 'Major fundraising efforts, financial challenges, sponsorship development',
    defaults: {
      interview: 1, // interview with key fundraising organizers
      photo: 20,    // fundraising events, sponsor recognition, major donations
      written: {
        count: 1,    // fundraising timeline, major sponsorship stories
        wordCount: 400
      }
    }
  },
  {
    id: 'coaching',
    title: 'Coaching & Management',
    description: 'Notable coaches, management changes, training methods and philosophy',
    defaults: {
      interview: 1, // interviews with former/current coaches
      photo: 20,    // coaches with teams, training sessions, management groups
      written: {
        count: 1,    // coaching philosophy, notable coach profiles, training evolution
        wordCount: 400
      }
    }
  },
  {
    id: 'volunteers',
    title: 'Volunteers & Officials',
    description: 'Dedicated volunteers, committee members, unsung heroes behind the scenes',
    defaults: {
      interview: 1, // interviews with long-serving volunteers
      photo: 20,    // volunteer recognition, committee photos, behind-scenes work
      written: {
        count: 1,    // volunteer appreciation stories, official recognition
        wordCount: 200
      }
    }
  },
  {
    id: 'future_vision',
    title: 'Future Vision & Plans',
    description: 'Aspirations, development plans, next generation goals and dreams',
    defaults: {
      interview: 1, // interview about future plans
      photo: 20,    // current young players, new facilities, vision boards
      written: {
        count: 1,    // future vision statement, development plans
        wordCount: 500
      }
    }
  }
] as const;

// Legacy exports for backward compatibility (deprecated - use THEMES instead)
export const INTERVIEW_THEMES = THEMES.map(theme => ({
  id: theme.id,
  title: theme.title,
  description: theme.description,
  defaultTarget: theme.defaults.interview
}));

export const PHOTO_CATEGORIES = [
  {
    id: 'team_photos',
    title: 'Team Photos Annual',
    description: 'Official team photos by year, squad pictures',
    defaultTarget: 25
  },
  {
    id: 'celebrations',
    title: 'Championship Celebrations',
    description: 'Victory celebrations, trophy presentations, winning moments',
    defaultTarget: 15
  },
  {
    id: 'facilities',
    title: 'Clubhouse & Facilities',
    description: 'Buildings, grounds, dressing rooms, club infrastructure',
    defaultTarget: 12
  },
  {
    id: 'social_events',
    title: 'Social Events & Functions',
    description: 'Club dinners, award nights, social gatherings',
    defaultTarget: 20
  },
  {
    id: 'youth_teams',
    title: 'Youth Teams & Development',
    description: 'Juvenile teams, youth training, coaching sessions',
    defaultTarget: 18
  },
  {
    id: 'documents',
    title: 'Historical Documents/Programs',
    description: 'Match programs, newspapers, official documents',
    defaultTarget: 8
  },
  {
    id: 'action_shots',
    title: 'Training & Match Action',
    description: 'Game action, training sessions, players in action',
    defaultTarget: 15
  },
  {
    id: 'officials',
    title: 'Club Officials & Volunteers',
    description: 'Committee members, volunteers, behind-the-scenes people',
    defaultTarget: 10
  },
  {
    id: 'fundraising_events',
    title: 'Fundraising Events',
    description: 'Fundraising activities, sponsored events, community drives',
    defaultTarget: 12
  },
  {
    id: 'community_involvement',
    title: 'Community Involvement',
    description: 'Local events, community partnerships, outreach activities',
    defaultTarget: 15
  }
] as const;

export const WRITTEN_ELEMENTS = [
  {
    id: 'match_reports',
    title: 'Match Reports Key Games',
    description: 'Detailed reports of important matches and games',
    defaultTarget: 6,
    wordCount: 400
  },
  {
    id: 'player_profiles',
    title: 'Player Profiles Legends',
    description: 'Profiles of legendary players and club icons',
    defaultTarget: 5,
    wordCount: 300
  },
  {
    id: 'funny_stories',
    title: 'Funny Stories & Anecdotes',
    description: 'Humorous tales, memorable incidents, character stories',
    defaultTarget: 8,
    wordCount: 200
  },
  {
    id: 'milestones',
    title: 'Club Milestones Timeline',
    description: 'Major milestones and important dates in club history',
    defaultTarget: 1,
    wordCount: 1000
  },
  {
    id: 'volunteer_appreciation',
    title: 'Volunteer Appreciation',
    description: 'Recognizing dedicated volunteers and their contributions',
    defaultTarget: 4,
    wordCount: 150
  },
  {
    id: 'rivalry_stories',
    title: 'Rivalry Stories',
    description: 'Stories about traditional rivals and competitive relationships',
    defaultTarget: 5,
    wordCount: 300
  },
  {
    id: 'tournament_histories',
    title: 'Tournament Histories',
    description: 'History of participation in major tournaments and competitions',
    defaultTarget: 4,
    wordCount: 500
  },
  {
    id: 'coaching_philosophy',
    title: 'Coaching Philosophy',
    description: 'Approach to coaching, training methods, development philosophy',
    defaultTarget: 3,
    wordCount: 400
  }
] as const;

export const CLUB_PHASES = [
  {
    id: 'foundation',
    title: 'Foundation',
    description: 'Select themes and confirm targets',
    weeks: '1-2',
    color: 'blue'
  },
  {
    id: 'collection',
    title: 'Collection',
    description: 'Gather content and complete targets',
    weeks: '3-8',
    color: 'green'
  },
  {
    id: 'processing',
    title: 'Processing',
    description: 'AI processing and chapter generation',
    weeks: '9-12',
    color: 'orange'
  },
  {
    id: 'production',
    title: 'Production',
    description: 'Design finalization and printing',
    weeks: '13-16',
    color: 'purple'
  }
] as const;

export const COMMUNITY_EVENTS = [
  {
    id: 'members_night',
    title: 'Members\' Night',
    description: 'Content collection event with club members',
    defaultWeek: 4,
    phase: 'collection'
  },
  {
    id: 'preview_night',
    title: 'Preview Night',
    description: 'Show book progress to members',
    defaultWeek: 10,
    phase: 'processing'
  },
  {
    id: 'social_launch',
    title: 'Social Media Launch',
    description: 'Create buzz on social platforms',
    defaultWeek: 14,
    phase: 'production'
  },
  {
    id: 'book_launch',
    title: 'Book Launch',
    description: 'Official book launch celebration',
    defaultWeek: 16,
    phase: 'production'
  }
] as const;

// Type exports
export type Theme = typeof THEMES[number];
export type InterviewTheme = typeof INTERVIEW_THEMES[number];
export type PhotoCategory = typeof PHOTO_CATEGORIES[number];
export type WrittenElement = typeof WRITTEN_ELEMENTS[number];
export type ClubPhase = typeof CLUB_PHASES[number];
export type CommunityEventType = typeof COMMUNITY_EVENTS[number];