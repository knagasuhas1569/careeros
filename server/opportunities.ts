import type { OpportunityItem } from '../src/types/career.ts';

/**
 * Curated student opportunities catalog.
 * Programs with verified official portals are marked 'Verified Program' with
 * transparent cycle notes instead of inventing unverified future deadlines.
 * Sample items are explicitly labeled 'Sample Demonstration'.
 */
export const CURATED_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: 'opp-gsoc',
    title: 'Google Summer of Code (GSoC)',
    organization: 'Google Open Source',
    category: 'Fellowship',
    eligibility: 'University students & open-source newcomers (18+ years)',
    requiredSkills: ['Git', 'Open Source', 'Python / C++ / JavaScript', 'Technical Writing'],
    deadlineNote: 'Annual cycle (typically March–April applications; verify current dates on official site)',
    officialUrl: 'https://summerofcode.withgoogle.com/',
    dataStatus: 'Verified Program',
    description:
      'Global mentoring program introducing contributors to open-source software development with vetted organizations.',
  },
  {
    id: 'opp-mlh',
    title: 'Major League Hacking (MLH) Global Hackathons',
    organization: 'Major League Hacking',
    category: 'Hackathon',
    eligibility: 'High school, undergraduate, and recent graduate student builders',
    requiredSkills: ['Rapid Prototyping', 'Web / App Development', 'Team Collaboration'],
    deadlineNote: 'Rolling weekend events year-round; check active event calendar',
    officialUrl: 'https://mlh.io/seasons/2026/events',
    dataStatus: 'Verified Program',
    description:
      'Student hackathon league offering weekend buildathons, workshops, and hardware/cloud sponsor tracks.',
  },
  {
    id: 'opp-sih',
    title: 'Smart India Hackathon (SIH)',
    organization: 'Ministry of Education Innovation Cell & AICTE',
    category: 'Hackathon',
    eligibility: 'Students enrolled in recognized Indian higher education & technical institutes',
    requiredSkills: ['Problem Solving', 'Full-Stack / IoT / AI', 'Pitching'],
    deadlineNote: 'Annual national schedule; verify institute SPOC nomination dates on portal',
    officialUrl: 'https://www.sih.gov.in/',
    dataStatus: 'Verified Program',
    description:
      'Nationwide hackathon solving real problem statements submitted by ministries, public agencies, and industry partners.',
  },
  {
    id: 'opp-github-campus',
    title: 'GitHub Campus Experts',
    organization: 'GitHub Education',
    category: 'Developer Event',
    eligibility: 'University students 18+ with GitHub Student Developer Pack',
    requiredSkills: ['Community Leadership', 'Git & GitHub', 'Public Speaking'],
    deadlineNote: 'Seasonal cohorts (typically February & August); verify open cohort status',
    officialUrl: 'https://education.github.com/experts',
    dataStatus: 'Verified Program',
    description:
      'Training program equipping student leaders to host workshops, hackathons, and technical communities on campus.',
  },
  {
    id: 'opp-kaggle',
    title: 'Kaggle Competitions & Playground Series',
    organization: 'Kaggle',
    category: 'Competition',
    eligibility: 'Open to learners, students, and data practitioners globally',
    requiredSkills: ['Python', 'Machine Learning', 'Data Analysis', 'SQL'],
    deadlineNote: 'Monthly Playground challenges & rolling featured competitions',
    officialUrl: 'https://www.kaggle.com/competitions',
    dataStatus: 'Verified Program',
    description:
      'Hands-on predictive modeling and data science competitions with public notebooks and reproducible leaderboards.',
  },
  {
    id: 'opp-leetcode',
    title: 'LeetCode Weekly & Biweekly Contests',
    organization: 'LeetCode',
    category: 'Competition',
    eligibility: 'Open to all students preparing for software engineering interviews',
    requiredSkills: ['Data Structures', 'Algorithms', 'C++ / Java / Python'],
    deadlineNote: 'Weekly every Sunday & Biweekly Saturdays; check local timezone on site',
    officialUrl: 'https://leetcode.com/contest/',
    dataStatus: 'Verified Program',
    description:
      'Timed 90-minute algorithmic coding rounds simulating technical screening assessments.',
  },
  {
    id: 'opp-sample-internship',
    title: 'Software Engineering Summer Intern Track (Sample Template)',
    organization: 'Sample Tech Employer Directory',
    category: 'Internship',
    eligibility: '2nd–4th year CS/IT/ECE undergraduates (sample eligibility criteria)',
    requiredSkills: ['Data Structures', 'Git', 'JavaScript / Python', 'SQL'],
    deadlineNote: 'Sample Demonstration — check company career portals (e.g. LinkedIn / official job boards) for live dates',
    officialUrl: 'https://www.linkedin.com/jobs/',
    dataStatus: 'Sample Demonstration',
    description:
      'Demonstration entry illustrating typical requirements for a 10–12 week software engineering student internship.',
  },
  {
    id: 'opp-sample-scholarship',
    title: 'Undergraduate STEM Merit Scholarship (Sample Template)',
    organization: 'Sample Academic Foundation',
    category: 'Scholarship',
    eligibility: 'Class 12 / 1st-year engineering & science students (sample criteria)',
    requiredSkills: ['Academic Transcript', 'Statement of Purpose', 'Community Impact'],
    deadlineNote: 'Sample Demonstration — verify official government or university scholarship portals for active grants',
    officialUrl: 'https://scholarships.gov.in/',
    dataStatus: 'Sample Demonstration',
    description:
      'Demonstration entry showing how merit and financial-aid STEM scholarships evaluate portfolios and essays.',
  },
];
